import type { JsonObject } from "@elgato/utils";
import { SingletonAction, type KeyAction, type WillAppearEvent, type WillDisappearEvent, type DidReceiveSettingsEvent } from "@elgato/streamdeck";
import { printer } from "../printer.js";
import { C, fitText, linkKey, svg, text, toDataUri } from "../render.js";

export const STATE_LABEL: Record<string, string> = {
	IDLE: "PRONTA",
	PREPARE: "PREPARAZIONE",
	SLICING: "SLICING",
	RUNNING: "IN STAMPA",
	PAUSE: "IN PAUSA",
	FINISH: "FINITA",
	FAILED: "FALLITA",
};

/**
 * Base comune: tiene traccia dei tasti visibili e delle loro impostazioni, ridisegna a ogni aggiornamento
 * della stampante e invia l'immagine solo se è cambiata (niente traffico inutile verso lo Stream Deck).
 */
export abstract class PrinterAction<T extends JsonObject = JsonObject> extends SingletonAction<T> {
	private visible = new Map<string, { action: KeyAction<T>; settings: T; last?: string; note?: { text: string; color: string; until: number } }>();
	/** Se true, il tasto mostra lo stato di connessione quando la stampante non è raggiungibile. */
	protected needsLink = true;

	constructor() {
		super();
		printer.on("update", () => this.redrawAll());
	}

	protected abstract draw(settings: T): string;

	override onWillAppear(ev: WillAppearEvent<T>): void {
		if (!ev.action.isKey()) return;
		this.visible.set(ev.action.id, { action: ev.action, settings: ev.payload.settings });
		this.redraw(ev.action.id);
	}

	override onWillDisappear(ev: WillDisappearEvent<T>): void {
		this.visible.delete(ev.action.id);
	}

	override onDidReceiveSettings(ev: DidReceiveSettingsEvent<T>): void {
		const v = this.visible.get(ev.action.id);
		if (v) {
			v.settings = ev.payload.settings;
			v.last = undefined;
			this.redraw(ev.action.id);
		}
	}

	/** Aggiorna le impostazioni in cache e ridisegna subito (usato quando il tasto cambia le proprie impostazioni). */
	protected updateSettings(id: string, settings: T): void {
		const v = this.visible.get(id);
		if (!v) return;
		v.settings = settings;
		this.redraw(id);
	}

	protected settingsOf(id: string): T | undefined {
		return this.visible.get(id)?.settings;
	}

	protected redrawAll(): void {
		for (const id of this.visible.keys()) this.redraw(id);
	}

	protected redraw(id: string): void {
		const v = this.visible.get(id);
		if (!v) return;
		const hasData = printer.status === "online" && printer.state.print;
		const note = v.note && v.note.until > Date.now() ? v.note : undefined;
		const image = note
			? noteKey(note.text, note.color)
			: this.needsLink && !hasData ? linkKey(printer.status === "online" ? "connecting" : printer.status) : this.draw(v.settings);
		if (image === v.last) return;
		v.last = image;
		v.action.setImage(toDataUri(image)).catch(() => undefined);
	}

	/** Mostra un messaggio temporaneo sul tasto (per esempio un comando rifiutato). */
	protected note(id: string, text: string, color = "#ff4d4f", ms = 3000): void {
		const v = this.visible.get(id);
		if (!v) return;
		v.note = { text, color, until: Date.now() + ms };
		this.redraw(id);
		setTimeout(() => this.redraw(id), ms + 50);
	}

	/** Mostra per un attimo un esito sul tasto (spunta o triangolo di Stream Deck). */
	protected async feedback(action: KeyAction<T>, result: string): Promise<void> {
		if (result === "ok") {
			await action.showOk();
			return;
		}
		await action.showAlert();
		const msg: Record<string, string> = { rifiutato: "RIFIUTATO", timeout: "NESSUNA RISPOSTA", offline: "OFFLINE" };
		this.note(action.id, msg[result] ?? "ERRORE");
	}
}

function noteKey(msg: string, color: string): string {
	const words = msg.split(" ");
	const lines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : [msg];
	return svg(
		`<path d="M72 22 L112 92 L32 92 Z" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round"/>` +
			text(72, 84, "!", 40, color, 800) +
			lines.map((l, i) => fitText(72, 116 + i * 18, l, 17, 134, C.text, 700)).join(""),
	);
}
