import { action, SingletonAction, type DialAction, type DialDownEvent, type DialRotateEvent, type TouchTapEvent, type WillAppearEvent, type WillDisappearEvent, type DidReceiveSettingsEvent } from "@elgato/streamdeck";
import type { JsonObject } from "@elgato/utils";
import { printer, type CommandResult } from "../printer.js";
import { C, bar, esc, formatDuration, formatEta, luminance, toDataUri, trayColor } from "../render.js";
import { STATE_LABEL } from "./base.js";

/* Il display di ogni manopola dello Stream Deck + è 200x100: lo disegniamo per intero in SVG (layout $A0). */

const UUID = "it.giuseppelupo.bambux1c";
const FONT = "Helvetica Neue, Helvetica, Arial, sans-serif";

const strip = (body: string, bg = C.bg) =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100"><rect width="200" height="100" fill="${bg}"/>${body}</svg>`;
const t = (x: number, y: number, v: string, size: number, color = C.text, weight = 600, anchor = "middle") =>
	`<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${esc(v)}</text>`;

function linkStrip(): string {
	const label = { unconfigured: "DA CONFIGURARE", connecting: "CONNESSIONE...", offline: "STAMPANTE OFFLINE", error: "ERRORE CONNESSIONE", online: "IN ATTESA DATI" }[printer.status];
	const color = printer.status === "unconfigured" ? C.dim : printer.status === "offline" || printer.status === "error" ? C.red : C.amber;
	return strip(t(100, 46, "BAMBU X1C", 14, C.dim, 700) + t(100, 70, label, 16, color, 800));
}

function noteStrip(msg: string, color: string): string {
	return strip(`<path d="M24 30 L42 62 L6 62 Z" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round" transform="translate(4 4)"/>` + t(28, 62, "!", 20, color, 800) + t(118, 58, msg, 17, C.text, 800));
}

const MSG: Record<CommandResult, string> = { ok: "APPLICATO", rifiutato: "RIFIUTATO", timeout: "NESSUNA RISPOSTA", offline: "OFFLINE" };

type Slot<T> = { action: DialAction<T & JsonObject>; settings: T; last?: string; note?: { text: string; color: string; until: number }; pending?: number; pendingUntil?: number };

abstract class PrinterDial<T extends JsonObject = JsonObject> extends SingletonAction<T> {
	protected dials = new Map<string, Slot<T>>();
	protected triggers: { rotate?: string; push?: string; touch?: string } = {};

	constructor() {
		super();
		printer.on("update", () => this.redrawAll());
	}

	protected abstract draw(slot: Slot<T>): string;

	override onWillAppear(ev: WillAppearEvent<T>): void {
		if (!ev.action.isDial()) return;
		this.dials.set(ev.action.id, { action: ev.action as DialAction<T>, settings: ev.payload.settings });
		ev.action.setTriggerDescription(this.triggers).catch(() => undefined);
		this.redraw(ev.action.id);
	}
	override onWillDisappear(ev: WillDisappearEvent<T>): void {
		this.dials.delete(ev.action.id);
	}
	override onDidReceiveSettings(ev: DidReceiveSettingsEvent<T>): void {
		const d = this.dials.get(ev.action.id);
		if (!d) return;
		d.settings = ev.payload.settings;
		d.pending = undefined;
		this.redraw(ev.action.id);
	}

	protected redrawAll(): void {
		for (const id of this.dials.keys()) this.redraw(id);
	}

	protected redraw(id: string): void {
		const d = this.dials.get(id);
		if (!d) return;
		if (d.pending !== undefined && d.pendingUntil && d.pendingUntil < Date.now()) d.pending = undefined;
		const note = d.note && d.note.until > Date.now() ? d.note : undefined;
		const hasData = printer.status === "online" && printer.state.print;
		const s = note ? noteStrip(note.text, note.color) : !hasData ? linkStrip() : this.draw(d);
		if (s === d.last) return;
		d.last = s;
		d.action.setFeedback({ title: "", "full-canvas": toDataUri(s) } as any).catch(() => undefined);
	}

	protected note(id: string, text: string, color: string, ms = 2500): void {
		const d = this.dials.get(id);
		if (!d) return;
		d.note = { text, color, until: Date.now() + ms };
		this.redraw(id);
		setTimeout(() => this.redraw(id), ms + 50);
	}

	/** Valore scelto girando la manopola, in attesa di conferma con la pressione (scade dopo 6 secondi). */
	protected setPending(id: string, value: number): void {
		const d = this.dials.get(id);
		if (!d) return;
		d.pending = value;
		d.pendingUntil = Date.now() + 6000;
		this.redraw(id);
		setTimeout(() => this.redraw(id), 6100);
	}

	protected async report(id: string, r: CommandResult): Promise<void> {
		const d = this.dials.get(id);
		if (!d) return;
		d.pending = undefined;
		if (r !== "ok") await d.action.showAlert();
		this.note(id, MSG[r], r === "ok" ? C.green : C.red, r === "ok" ? 1200 : 3000);
	}

	protected hasData(): boolean {
		return printer.status === "online" && !!printer.state.print;
	}
}

/** Riga di conferma mostrata in basso quando c'è un valore in attesa. */
const pendingBar = (label: string) =>
	`<rect x="0" y="76" width="200" height="24" fill="${C.amber}"/>` + t(100, 93, `${label}: PREMI PER APPLICARE`, 12, "#111418", 800);

/* ---------------------------------------------------------------- Manopola Stato */

type StatusView = "progress" | "temps" | "ams" | "job";
const VIEWS: StatusView[] = ["progress", "temps", "ams", "job"];
type DialStatusSettings = { view?: StatusView };

@action({ UUID: `${UUID}.dial-status` })
export class DialStatus extends PrinterDial<DialStatusSettings> {
	protected override triggers = { rotate: "Cambia vista", push: "Aggiorna", touch: "Vista successiva" };

	protected draw(d: Slot<DialStatusSettings>): string {
		const p = printer.print;
		const view = d.settings.view ?? "progress";
		const st = p.gcode_state as string | undefined;
		const color = ({ RUNNING: C.green, PAUSE: C.amber, PREPARE: C.amber, FINISH: C.blue, FAILED: C.red } as Record<string, string>)[st ?? ""] ?? C.grey;
		const label = STATE_LABEL[st ?? ""] ?? "--";
		const dots = VIEWS.map((v, i) => `<circle cx="${88 + i * 8}" cy="94" r="2.5" fill="${v === view ? C.text : C.grey}"/>`).join("");

		if (view === "progress") {
			const pct = Number(p.mc_percent ?? 0);
			const rem = Number(p.mc_remaining_time ?? NaN);
			const active = st === "RUNNING" || st === "PAUSE" || st === "PREPARE";
			return strip(
				t(10, 20, label, 12, color, 800, "start") +
					(active ? t(190, 20, `fine ${formatEta(rem)}`, 12, C.dim, 600, "end") : "") +
					t(10, 58, active || st === "FINISH" ? `${pct}%` : "--", 34, C.text, 800, "start") +
					(active ? t(190, 56, formatDuration(rem), 18, C.text, 700, "end") : "") +
					bar(10, 70, 180, 10, pct, color) +
					dots,
			);
		}
		if (view === "temps") {
			const col = (x: number, name: string, cur: unknown, target: unknown) => {
				const c = Number(cur), tg = Number(target);
				const has = Number.isFinite(tg) && tg > 0;
				const clr = !has ? C.dim : c < tg - 3 ? C.amber : C.green;
				return t(x, 22, name, 11, C.dim, 700) + t(x, 52, Number.isFinite(c) ? `${Math.round(c)}°` : "--", 24, C.text, 800) + t(x, 72, has ? `> ${Math.round(tg)}°` : "", 12, clr, 700);
			};
			return strip(col(36, "UGELLO", p.nozzle_temper, p.nozzle_target_temper) + col(100, "PIATTO", p.bed_temper, p.bed_target_temper) + col(164, "CAMERA", p.chamber_temper, undefined) + dots);
		}
		if (view === "ams") {
			const trays: any[] = p.ams?.ams?.[0]?.tray ?? [];
			let body = t(10, 18, "AMS 1", 11, C.dim, 700, "start");
			for (let i = 0; i < 4; i++) {
				const tr = trays[i] ?? {};
				const clr = trayColor(tr.tray_color);
				const x = 8 + i * 47;
				const active = p.ams?.tray_now === String(i);
				if (!clr || !tr.tray_type) {
					body += `<rect x="${x}" y="26" width="42" height="48" rx="8" fill="none" stroke="${C.grey}" stroke-width="2" stroke-dasharray="5 4"/>`;
					continue;
				}
				const ink = luminance(clr) > 0.6 ? "#111418" : "#ffffff";
				body += `<rect x="${x}" y="26" width="42" height="48" rx="8" fill="${clr}" stroke="${active ? "#ffffff" : "#2a313a"}" stroke-width="${active ? 3 : 1}"/>`;
				body += t(x + 21, 47, String(tr.tray_type).slice(0, 6), String(tr.tray_type).length > 4 ? 9 : 11, ink, 800);
				const rem = Number(tr.remain);
				if (Number.isFinite(rem) && rem >= 0) body += t(x + 21, 63, `${rem}%`, 10, ink, 600);
			}
			return strip(body + dots);
		}
		const name = (p.subtask_name as string) || "nessun lavoro";
		return strip(
			t(10, 20, "LAVORO", 11, C.dim, 700, "start") +
				t(10, 44, name.length > 22 ? `${name.slice(0, 21)}...` : name, 15, C.text, 700, "start") +
				t(10, 70, `strato ${p.layer_num ?? 0} / ${p.total_layer_num ?? 0}`, 13, C.dim, 600, "start") +
				dots,
		);
	}

	private async step(id: string, dir: number): Promise<void> {
		const d = this.dials.get(id);
		if (!d) return;
		const cur = VIEWS.indexOf(d.settings.view ?? "progress");
		const view = VIEWS[(cur + dir + VIEWS.length * 10) % VIEWS.length];
		d.settings = { ...d.settings, view };
		await d.action.setSettings(d.settings);
		this.redraw(id);
	}

	override async onDialRotate(ev: DialRotateEvent<DialStatusSettings>): Promise<void> {
		await this.step(ev.action.id, ev.payload.ticks > 0 ? 1 : -1);
	}
	override async onTouchTap(ev: TouchTapEvent<DialStatusSettings>): Promise<void> {
		await this.step(ev.action.id, 1);
	}
	override onDialDown(ev: DialDownEvent<DialStatusSettings>): void {
		printer.pushAll();
		this.note(ev.action.id, "AGGIORNATO", C.green, 900);
	}
}

/* ---------------------------------------------------------------- Manopola Velocità */

const SPEED_NAMES = ["", "SILENZIOSA", "STANDARD", "SPORT", "LUDICROUS"];
const SPEED_COLORS = ["", C.blue, C.green, C.amber, C.red];

@action({ UUID: `${UUID}.dial-speed` })
export class DialSpeed extends PrinterDial {
	protected override triggers = { rotate: "Scegli velocità", push: "Applica", touch: "Applica" };

	protected draw(d: Slot<JsonObject>): string {
		const cur = Number(printer.print.spd_lvl ?? 2);
		const lvl = d.pending ?? cur;
		const segs = [1, 2, 3, 4].map((i) => `<rect x="${10 + (i - 1) * 46}" y="50" width="42" height="14" rx="4" fill="${i <= lvl ? SPEED_COLORS[lvl] : C.panel}"/>`).join("");
		return strip(
			t(10, 20, "VELOCITÀ", 12, C.dim, 800, "start") +
				(d.pending !== undefined ? t(190, 20, `ora ${SPEED_NAMES[cur]}`, 11, C.dim, 600, "end") : "") +
				t(10, 42, SPEED_NAMES[lvl] ?? "--", 20, C.text, 800, "start") +
				segs +
				(d.pending !== undefined && d.pending !== cur ? pendingBar(SPEED_NAMES[lvl]) : ""),
		);
	}

	override onDialRotate(ev: DialRotateEvent): void {
		const d = this.dials.get(ev.action.id);
		if (!d) return;
		const base = d.pending ?? Number(printer.print.spd_lvl ?? 2);
		this.setPending(ev.action.id, Math.max(1, Math.min(4, base + Math.sign(ev.payload.ticks))));
	}
	private async apply(id: string): Promise<void> {
		const d = this.dials.get(id);
		if (!d || d.pending === undefined) return;
		const st = printer.print.gcode_state;
		if (st !== "RUNNING" && st !== "PAUSE") {
			d.pending = undefined;
			this.note(id, "NESSUNA STAMPA", C.amber);
			return;
		}
		await this.report(id, await printer.setSpeed(d.pending as 1 | 2 | 3 | 4));
	}
	override async onDialDown(ev: DialDownEvent): Promise<void> {
		await this.apply(ev.action.id);
	}
	override async onTouchTap(ev: TouchTapEvent): Promise<void> {
		await this.apply(ev.action.id);
	}
}

/* ---------------------------------------------------------------- Manopola Temperatura */

type DialTempSettings = { sensor?: "nozzle" | "bed" };
const TEMP = {
	nozzle: { label: "UGELLO", max: 300, cmd: "M104", cur: "nozzle_temper", target: "nozzle_target_temper" },
	bed: { label: "PIATTO", max: 110, cmd: "M140", cur: "bed_temper", target: "bed_target_temper" },
} as const;

@action({ UUID: `${UUID}.dial-temperature` })
export class DialTemperature extends PrinterDial<DialTempSettings> {
	protected override triggers = { rotate: "Obiettivo ±5° (premuta ±1°)", push: "Applica", touch: "Applica" };

	protected draw(d: Slot<DialTempSettings>): string {
		const cfg = TEMP[d.settings.sensor ?? "nozzle"];
		const p = printer.print;
		const cur = Number(p[cfg.cur]);
		const target = Number(p[cfg.target] ?? 0);
		const shown = d.pending ?? target;
		const heating = target > 0 && cur < target - 3;
		const color = target <= 0 ? C.grey : heating ? C.amber : C.green;
		return strip(
			t(10, 20, cfg.label, 12, C.dim, 800, "start") +
				t(190, 20, shown > 0 ? `obiettivo ${Math.round(shown)}°` : "spento", 12, d.pending !== undefined ? C.amber : color, 700, "end") +
				t(10, 56, Number.isFinite(cur) ? `${Math.round(cur)}°` : "--", 32, C.text, 800, "start") +
				bar(96, 40, 94, 10, (cur / cfg.max) * 100, color) +
				(d.pending !== undefined && d.pending !== target ? pendingBar(d.pending > 0 ? `${d.pending}°` : "SPEGNI") : bar(10, 70, 180, 6, (shown / cfg.max) * 100, C.panel)),
		);
	}

	override onDialRotate(ev: DialRotateEvent<DialTempSettings>): void {
		const d = this.dials.get(ev.action.id);
		if (!d) return;
		const cfg = TEMP[d.settings.sensor ?? "nozzle"];
		const base = d.pending ?? Math.round(Number(printer.print[cfg.target] ?? 0));
		const step = ev.payload.pressed ? 1 : 5;
		let next = base + ev.payload.ticks * step;
		if (!ev.payload.pressed) next = Math.round(next / 5) * 5;
		this.setPending(ev.action.id, Math.max(0, Math.min(cfg.max, next)));
	}
	private async apply(id: string): Promise<void> {
		const d = this.dials.get(id);
		if (!d || d.pending === undefined) return;
		const cfg = TEMP[d.settings.sensor ?? "nozzle"];
		await this.report(id, await printer.gcode(`${cfg.cmd} S${d.pending}`));
	}
	override async onDialDown(ev: DialDownEvent<DialTempSettings>): Promise<void> {
		// La pressione serve anche per la regolazione fine: si applica al rilascio solo se non si è girato.
		this.pressedAt.set(ev.action.id, this.dials.get(ev.action.id)?.pending);
	}
	private pressedAt = new Map<string, number | undefined>();
	override async onDialUp(ev: any): Promise<void> {
		const id = ev.action.id;
		const before = this.pressedAt.get(id);
		this.pressedAt.delete(id);
		if (before === this.dials.get(id)?.pending) await this.apply(id);
	}
	override async onTouchTap(ev: TouchTapEvent<DialTempSettings>): Promise<void> {
		await this.apply(ev.action.id);
	}
}

/* ---------------------------------------------------------------- Manopola Ventole */

type DialFanSettings = { fan?: "part" | "aux" | "chamber" };
const FANS = {
	part: { label: "VENTOLA PEZZO", p: 1, key: "cooling_fan_speed" },
	aux: { label: "VENTOLA AUSILIARIA", p: 2, key: "big_fan1_speed" },
	chamber: { label: "VENTOLA CAMERA", p: 3, key: "big_fan2_speed" },
} as const;

@action({ UUID: `${UUID}.dial-fan` })
export class DialFan extends PrinterDial<DialFanSettings> {
	protected override triggers = { rotate: "Velocità ±10%", push: "Applica", touch: "Applica" };

	private current(fan: keyof typeof FANS): number {
		const raw = Number(printer.print[FANS[fan].key] ?? 0); // la stampante riporta un livello 0-15
		return Math.round(((Number.isFinite(raw) ? raw : 0) / 15) * 10) * 10;
	}

	protected draw(d: Slot<DialFanSettings>): string {
		const fan = d.settings.fan ?? "part";
		const cur = this.current(fan);
		const shown = d.pending ?? cur;
		const spin = shown > 0 ? C.blue : C.grey;
		// Pale come cerchi in coordinate assolute: niente trasformazioni, resa identica ovunque.
		const blades = [0, 120, 240]
			.map((deg) => {
				const r = (deg * Math.PI) / 180;
				return `<circle cx="${(30 + 10 * Math.sin(r)).toFixed(1)}" cy="${(52 - 10 * Math.cos(r)).toFixed(1)}" r="7" fill="${spin}"/>`;
			})
			.join("");
		return strip(
			t(10, 20, FANS[fan].label, 12, C.dim, 800, "start") +
				`<circle cx="30" cy="52" r="21" fill="none" stroke="${spin}" stroke-width="3"/>${blades}<circle cx="30" cy="52" r="4" fill="${spin}"/>` +
				t(120, 60, `${cur}%`, 30, C.text, 800) +
				bar(64, 66, 126, 6, cur, spin) +
				(d.pending !== undefined && d.pending !== cur ? pendingBar(`${d.pending}%`) : ""),
		);
	}

	override onDialRotate(ev: DialRotateEvent<DialFanSettings>): void {
		const d = this.dials.get(ev.action.id);
		if (!d) return;
		const base = d.pending ?? this.current(d.settings.fan ?? "part");
		this.setPending(ev.action.id, Math.max(0, Math.min(100, base + ev.payload.ticks * 10)));
	}
	private async apply(id: string): Promise<void> {
		const d = this.dials.get(id);
		if (!d || d.pending === undefined) return;
		const f = FANS[d.settings.fan ?? "part"];
		await this.report(id, await printer.gcode(`M106 P${f.p} S${Math.round(d.pending * 2.55)}`));
	}
	override async onDialDown(ev: DialDownEvent<DialFanSettings>): Promise<void> {
		await this.apply(ev.action.id);
	}
	override async onTouchTap(ev: TouchTapEvent<DialFanSettings>): Promise<void> {
		await this.apply(ev.action.id);
	}
}
