import { execFile } from "node:child_process";
import streamDeck from "@elgato/streamdeck";
import { printer, type Connection } from "./printer.js";
import { DialFan, DialSpeed, DialStatus, DialTemperature } from "./actions/dials.js";
import { Alerts, AmsSlot, ChamberLight, PauseResume, PrintSpeed, PrintStatus, StopPrint, Temperature } from "./actions/index.js";

type Globals = Connection & { notify?: boolean };
let globals: Globals = {};

streamDeck.logger.setLevel("info");

for (const a of [new PrintStatus(), new Temperature(), new AmsSlot(), new ChamberLight(), new PauseResume(), new StopPrint(), new PrintSpeed(), new Alerts(), new DialStatus(), new DialSpeed(), new DialTemperature(), new DialFan()]) {
	streamDeck.actions.registerAction(a);
}

function apply(g: Globals): void {
	globals = g ?? {};
	printer.configure(globals);
}

streamDeck.settings.onDidReceiveGlobalSettings<Globals>((ev) => apply(ev.settings));

/** Stato della connessione mostrato nel Property Inspector. */
function sendStatus(): void {
	const labels: Record<string, string> = {
		unconfigured: "Inserisci IP, numero di serie e codice di accesso",
		connecting: "Connessione in corso...",
		online: "Connessa",
		offline: "Non raggiungibile, nuovo tentativo ogni 5 secondi",
		error: "Errore",
	};
	const detail = printer.status === "error" && printer.lastError ? `: ${printer.lastError}` : "";
	const st = printer.print.gcode_state ? ` (${printer.print.gcode_state})` : "";
	streamDeck.ui.sendToPropertyInspector({ event: "status", status: printer.status, text: `${labels[printer.status]}${detail}${printer.status === "online" ? st : ""}` }).catch(() => undefined);
}
let lastStatus = "";
printer.on("update", () => {
	if (printer.status !== lastStatus) {
		lastStatus = printer.status;
		streamDeck.logger.info(`Stato connessione: ${printer.status}${printer.lastError ? ` (${printer.lastError})` : ""}`);
	}
	if (streamDeck.ui.action) sendStatus();
});
streamDeck.ui.onDidAppear(() => sendStatus());

printer.on("finished", ({ ok, name }: { ok: boolean; name?: string }) => {
	if (globals.notify === false || process.platform !== "darwin") return;
	const msg = ok ? `Stampa completata${name ? `: ${name}` : ""}` : `Stampa non riuscita${name ? `: ${name}` : ""}`;
	const script = `display notification ${JSON.stringify(msg)} with title "Bambu X1 Carbon" sound name "${ok ? "Glass" : "Basso"}"`;
	execFile("osascript", ["-e", script], () => undefined);
});

await streamDeck.connect();
apply(await streamDeck.settings.getGlobalSettings<Globals>());
