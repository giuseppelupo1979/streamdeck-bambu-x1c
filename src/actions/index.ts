import { action, type KeyDownEvent, type KeyUpEvent } from "@elgato/streamdeck";
import { printer } from "../printer.js";
import { C, bar, fitText, formatDuration, formatEta, luminance, ring, svg, text, trayColor } from "../render.js";
import { PrinterAction, STATE_LABEL } from "./base.js";

const UUID = "it.giuseppelupo.bambux1c";

const stateColor = (s?: string): string =>
	({ RUNNING: C.green, PREPARE: C.amber, SLICING: C.amber, PAUSE: C.amber, FINISH: C.blue, FAILED: C.red })[s ?? ""] ?? C.grey;

/* ---------------------------------------------------------------- Stato stampa */

type StatusSettings = { mode?: "percent" | "remaining" | "eta" | "layer" };
const MODES: NonNullable<StatusSettings["mode"]>[] = ["percent", "remaining", "eta", "layer"];

@action({ UUID: `${UUID}.status` })
export class PrintStatus extends PrinterAction<StatusSettings> {
	protected draw(s: StatusSettings): string {
		const p = printer.print;
		const st = p.gcode_state as string | undefined;
		const color = stateColor(st);
		const label = STATE_LABEL[st ?? ""] ?? (st ?? "--");
		const pct = Number(p.mc_percent ?? 0);
		const rem = Number(p.mc_remaining_time ?? NaN);

		if (st === "FINISH" || st === "FAILED" || st === "IDLE" || !st) {
			const icon =
				st === "FINISH"
					? `<path d="M48 74 L65 91 L98 56" fill="none" stroke="${C.blue}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`
					: st === "FAILED"
						? `<path d="M52 52 L92 92 M92 52 L52 92" stroke="${C.red}" stroke-width="10" stroke-linecap="round"/>`
						: `<rect x="50" y="46" width="44" height="40" rx="6" fill="none" stroke="${C.grey}" stroke-width="6"/><path d="M58 86 L58 98 L86 98 L86 86" fill="none" stroke="${C.grey}" stroke-width="6"/>`;
			const name = (p.subtask_name as string | undefined) ?? "";
			return svg(ring(st === "FINISH" ? 100 : 0, color) + icon + text(72, 30, label, 13, color, 700) + (st && st !== "IDLE" && name ? fitText(72, 122, name, 13, 96, C.dim, 500) : ""));
		}

		const mode = s.mode ?? "percent";
		let big = "", small = "";
		if (mode === "percent") [big, small] = [`${pct}%`, formatDuration(rem)];
		else if (mode === "remaining") [big, small] = [formatDuration(rem), `fine ${formatEta(rem)}`];
		else if (mode === "eta") [big, small] = [formatEta(rem), "fine prevista"];
		else [big, small] = [`${p.layer_num ?? 0}/${p.total_layer_num ?? 0}`, "strato"];

		return svg(ring(pct, color) + text(72, 46, label, 12, color, 700) + fitText(72, 86, big, 34, 96, C.text, 700) + text(72, 108, small, 14, C.dim, 500));
	}

	override async onKeyDown(ev: KeyDownEvent<StatusSettings>): Promise<void> {
		const cur = ev.payload.settings.mode ?? "percent";
		const next = MODES[(MODES.indexOf(cur) + 1) % MODES.length];
		const settings = { ...ev.payload.settings, mode: next };
		await ev.action.setSettings(settings);
		this.updateSettings(ev.action.id, settings);
	}
}

/* ---------------------------------------------------------------- Temperature */

type TempSettings = { sensor?: "nozzle" | "bed" | "chamber" };

@action({ UUID: `${UUID}.temperature` })
export class Temperature extends PrinterAction<TempSettings> {
	protected draw(s: TempSettings): string {
		const p = printer.print;
		const sensor = s.sensor ?? "nozzle";
		const label = { nozzle: "UGELLO", bed: "PIATTO", chamber: "CAMERA" }[sensor];
		const cur = Number(sensor === "nozzle" ? p.nozzle_temper : sensor === "bed" ? p.bed_temper : p.chamber_temper);
		const target = Number(sensor === "nozzle" ? p.nozzle_target_temper : sensor === "bed" ? p.bed_target_temper : NaN);
		const hasTarget = Number.isFinite(target) && target > 0;
		const heating = hasTarget && cur < target - 3;
		const color = !hasTarget ? (sensor === "chamber" ? C.blue : C.grey) : heating ? C.amber : C.green;
		const max = sensor === "nozzle" ? 300 : sensor === "bed" ? 110 : 60;
		const value = Number.isFinite(cur) ? `${Math.round(cur)}°` : "--";
		const sub = hasTarget ? `obiettivo ${Math.round(target)}°` : sensor === "chamber" ? "ambiente" : "spento";
		return svg(text(72, 32, label, 15, C.dim, 700) + text(72, 82, value, 42, C.text, 700) + bar(20, 96, 104, 10, (cur / max) * 100, color) + text(72, 128, sub, 14, color, 600));
	}

	override async onKeyDown(ev: KeyDownEvent<TempSettings>): Promise<void> {
		printer.pushAll();
		await ev.action.showOk();
	}
}

/* ---------------------------------------------------------------- Slot AMS */

type AmsSettings = { unit?: string; slot?: string };

@action({ UUID: `${UUID}.ams` })
export class AmsSlot extends PrinterAction<AmsSettings> {
	protected draw(s: AmsSettings): string {
		const p = printer.print;
		const external = s.unit === "ext";
		const unit = Math.max(1, Number(s.unit ?? 1)) - 1;
		const slot = Math.max(1, Number(s.slot ?? 1)) - 1;
		const tray = external ? p.vt_tray : p.ams?.ams?.[unit]?.tray?.[slot];
		const label = external ? "BOBINA EST." : `AMS ${unit + 1}  SLOT ${slot + 1}`;
		const active = external ? p.ams?.tray_now === "254" : p.ams?.tray_now === String(unit * 4 + slot);
		const color = trayColor(tray?.tray_color);
		const type = (tray?.tray_type as string | undefined) ?? "";

		if (!tray || !type || !color) {
			return svg(
				text(72, 26, label, 12, C.dim, 700) +
					`<rect x="26" y="38" width="92" height="70" rx="14" fill="none" stroke="${C.grey}" stroke-width="4" stroke-dasharray="10 8"/>` +
					text(72, 80, "VUOTO", 18, C.grey, 700),
			);
		}
		const ink = luminance(color) > 0.6 ? "#111418" : "#ffffff";
		const remain = Number(tray.remain);
		const remainTxt = Number.isFinite(remain) && remain >= 0 ? `${remain}%` : "";
		return svg(
			text(72, 26, label, 12, active ? C.text : C.dim, 700) +
				`<rect x="20" y="36" width="104" height="78" rx="16" fill="${color}" stroke="${active ? "#ffffff" : "#2a313a"}" stroke-width="${active ? 6 : 2}"/>` +
				fitText(72, 76, type, 26, 92, ink, 800) +
				(remainTxt ? text(72, 100, remainTxt, 15, ink, 600) : "") +
				(active ? text(72, 134, "IN USO", 14, C.green, 800) : fitText(72, 134, (tray.tray_sub_brands as string) || "", 12, 130, C.dim, 500)),
		);
	}

	override async onKeyDown(ev: KeyDownEvent<AmsSettings>): Promise<void> {
		printer.pushAll();
		await ev.action.showOk();
	}
}

/* ---------------------------------------------------------------- Luce camera */

@action({ UUID: `${UUID}.light` })
export class ChamberLight extends PrinterAction {
	protected draw(): string {
		const on = printer.chamberLightOn;
		const color = on ? "#ffd54a" : C.grey;
		return svg(
			(on ? `<circle cx="72" cy="58" r="40" fill="#ffd54a" opacity="0.18"/>` : "") +
				`<path d="M72 26 a28 28 0 0 1 16 51 v11 h-32 v-11 a28 28 0 0 1 16 -51 z" fill="${on ? color : "none"}" stroke="${color}" stroke-width="5" stroke-linejoin="round"/>` +
				`<path d="M60 96 h24 M63 104 h18" stroke="${color}" stroke-width="5" stroke-linecap="round"/>` +
				text(72, 132, on === undefined ? "LUCE" : on ? "LUCE ON" : "LUCE OFF", 15, on ? C.text : C.dim, 700),
		);
	}

	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		const r = await printer.setChamberLight(!printer.chamberLightOn);
		await this.feedback(ev.action, r);
	}
}

/* ---------------------------------------------------------------- Pausa / Riprendi */

@action({ UUID: `${UUID}.pause` })
export class PauseResume extends PrinterAction {
	protected draw(): string {
		const st = printer.print.gcode_state;
		if (st === "RUNNING")
			return svg(`<rect x="44" y="34" width="18" height="60" rx="5" fill="${C.amber}"/><rect x="82" y="34" width="18" height="60" rx="5" fill="${C.amber}"/>` + text(72, 126, "PAUSA", 16, C.text, 700));
		if (st === "PAUSE") return svg(`<path d="M52 32 L102 64 L52 96 Z" fill="${C.green}" stroke="${C.green}" stroke-width="6" stroke-linejoin="round"/>` + text(72, 126, "RIPRENDI", 16, C.text, 700));
		return svg(`<rect x="44" y="34" width="18" height="60" rx="5" fill="${C.panel}"/><rect x="82" y="34" width="18" height="60" rx="5" fill="${C.panel}"/>` + text(72, 126, "PAUSA", 16, C.grey, 700));
	}

	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		const st = printer.print.gcode_state;
		if (st === "RUNNING") await this.feedback(ev.action, await printer.pause());
		else if (st === "PAUSE") await this.feedback(ev.action, await printer.resume());
		else await ev.action.showAlert();
	}
}

/* ---------------------------------------------------------------- Stop (con pressione prolungata) */

const HOLD_MS = 2000;

@action({ UUID: `${UUID}.stop` })
export class StopPrint extends PrinterAction {
	private holding = new Map<string, NodeJS.Timeout>();
	private armed = new Set<string>();

	protected draw(): string {
		const st = printer.print.gcode_state;
		const enabled = st === "RUNNING" || st === "PAUSE";
		const c = enabled ? C.red : C.panel;
		return svg(`<rect x="44" y="28" width="56" height="56" rx="10" fill="${c}"/>` + text(72, 112, "STOP", 18, enabled ? C.text : C.grey, 800) + text(72, 132, "tieni premuto 2s", 12, C.dim, 500));
	}

	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		const st = printer.print.gcode_state;
		if (st !== "RUNNING" && st !== "PAUSE") {
			await ev.action.showAlert();
			return;
		}
		const id = ev.action.id;
		this.note(id, "TIENI PREMUTO", C.amber, HOLD_MS);
		this.holding.set(
			id,
			setTimeout(async () => {
				this.holding.delete(id);
				this.armed.add(id);
				await this.feedback(ev.action, await printer.stop());
			}, HOLD_MS),
		);
	}

	override async onKeyUp(ev: KeyUpEvent): Promise<void> {
		const id = ev.action.id;
		const t = this.holding.get(id);
		if (t) {
			clearTimeout(t);
			this.holding.delete(id);
			this.note(id, "ANNULLATO", C.dim, 1200);
		}
		this.armed.delete(id);
	}
}

/* ---------------------------------------------------------------- Velocità */

const SPEEDS = [
	{ lvl: 1, name: "SILENZIOSA", color: C.blue },
	{ lvl: 2, name: "STANDARD", color: C.green },
	{ lvl: 3, name: "SPORT", color: C.amber },
	{ lvl: 4, name: "LUDICROUS", color: C.red },
] as const;

@action({ UUID: `${UUID}.speed` })
export class PrintSpeed extends PrinterAction {
	protected draw(): string {
		const lvl = Number(printer.print.spd_lvl ?? 2);
		const s = SPEEDS.find((x) => x.lvl === lvl) ?? SPEEDS[1];
		const bars = SPEEDS.map((x, i) => `<rect x="${30 + i * 22}" y="${84 - i * 14}" width="16" height="${18 + i * 14}" rx="4" fill="${x.lvl <= lvl ? s.color : C.panel}"/>`).join("");
		return svg(text(72, 26, "VELOCITÀ", 13, C.dim, 700) + bars + fitText(72, 128, s.name, 17, 130, C.text, 800));
	}

	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		if (printer.print.gcode_state !== "RUNNING" && printer.print.gcode_state !== "PAUSE") {
			await ev.action.showAlert();
			return;
		}
		const lvl = Number(printer.print.spd_lvl ?? 2);
		const next = ((lvl % 4) + 1) as 1 | 2 | 3 | 4;
		await this.feedback(ev.action, await printer.setSpeed(next));
	}
}

/* ---------------------------------------------------------------- Avvisi HMS */

function hmsCode(h: { attr?: number; code?: number }): string {
	const a = (h.attr ?? 0).toString(16).toUpperCase().padStart(8, "0");
	const c = (h.code ?? 0).toString(16).toUpperCase().padStart(8, "0");
	return `${a.slice(0, 4)}_${a.slice(4)}_${c.slice(0, 4)}_${c.slice(4)}`;
}

@action({ UUID: `${UUID}.alerts` })
export class Alerts extends PrinterAction {
	protected draw(): string {
		const p = printer.print;
		const hms = (p.hms as { attr?: number; code?: number }[] | undefined) ?? [];
		const err = Number(p.print_error ?? 0);
		const count = hms.length + (err ? 1 : 0);
		if (!count)
			return svg(`<circle cx="72" cy="60" r="32" fill="none" stroke="${C.green}" stroke-width="7"/><path d="M57 61 L68 72 L88 50" fill="none" stroke="${C.green}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` + text(72, 124, "NESSUN AVVISO", 14, C.dim, 700));
		const first = hms[0] ? hmsCode(hms[0]) : `errore ${err.toString(16).toUpperCase()}`;
		return svg(
			`<path d="M72 20 L114 92 L30 92 Z" fill="${C.red}" stroke="${C.red}" stroke-width="6" stroke-linejoin="round"/>` +
				text(72, 84, String(count), 34, "#ffffff", 800) +
				text(72, 114, count === 1 ? "AVVISO" : "AVVISI", 15, C.text, 700) +
				fitText(72, 134, first, 12, 136, C.dim, 500),
			"#2a1214",
		);
	}

	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		printer.pushAll();
		await ev.action.showOk();
	}
}
