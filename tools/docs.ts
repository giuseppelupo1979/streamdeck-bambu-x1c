// Genera le immagini della documentazione: ogni tasto in più stati e il layout consigliato.
import { writeFileSync, mkdirSync } from "node:fs";
import { printer } from "../src/printer.js";
import * as A from "../src/actions/index.js";
import * as M from "../src/actions/dials.js";
import { linkKey, svg, text, C } from "../src/render.js";

const p: any = printer;
p.status = "online";
const base = () => ({
	gcode_state: "RUNNING", mc_percent: 62, mc_remaining_time: 83, layer_num: 210, total_layer_num: 340, subtask_name: "Custodia XPro",
	nozzle_temper: 219.6, nozzle_target_temper: 220, bed_temper: 54, bed_target_temper: 65, chamber_temper: 31, spd_lvl: 2,
	lights_report: [{ node: "chamber_light", mode: "on" }], hms: [], print_error: 0,
	vt_tray: { tray_color: "FFB020FF", tray_type: "TPU", remain: -1 },
	ams: { tray_now: "1", ams: [{ tray: [
		{ tray_color: "FFFFFFFF", tray_type: "PLA", remain: 80, tray_sub_brands: "PLA Basic" },
		{ tray_color: "E8212BFF", tray_type: "PETG", remain: 35, tray_sub_brands: "PETG HF" },
		{},
		{ tray_color: "161616FF", tray_type: "PLA-CF", remain: 60, tray_sub_brands: "PLA-CF" } ] }] },
});
const set = (patch: any = {}) => (p.state = { print: { ...base(), ...patch } });

const keys: Record<string, string> = {};
const k = (name: string, act: any, s: any = {}, patch: any = {}) => { set(patch); keys[name] = act.draw(s); };

const st = new A.PrintStatus(), te = new A.Temperature(), am = new A.AmsSlot(), li = new A.ChamberLight(),
	pa = new A.PauseResume(), sp = new A.StopPrint(), ve = new A.PrintSpeed(), al = new A.Alerts();

k("stato-percentuale", st, { mode: "percent" });
k("stato-residuo", st, { mode: "remaining" });
k("stato-ora-fine", st, { mode: "eta" });
k("stato-strato", st, { mode: "layer" });
k("stato-pausa", st, { mode: "percent" }, { gcode_state: "PAUSE" });
k("stato-pronta", st, {}, { gcode_state: "IDLE" });
k("stato-finita", st, {}, { gcode_state: "FINISH", mc_percent: 100 });
k("stato-fallita", st, {}, { gcode_state: "FAILED" });
k("temp-ugello", te, { sensor: "nozzle" });
k("temp-piatto-riscalda", te, { sensor: "bed" });
k("temp-camera", te, { sensor: "chamber" });
k("temp-spento", te, { sensor: "nozzle" }, { gcode_state: "IDLE", nozzle_temper: 28, nozzle_target_temper: 0 });
k("ams-slot1", am, { unit: "1", slot: "1" });
k("ams-slot2-in-uso", am, { unit: "1", slot: "2" });
k("ams-slot3-vuoto", am, { unit: "1", slot: "3" });
k("ams-slot4", am, { unit: "1", slot: "4" });
k("ams-esterna", am, { unit: "ext" });
k("luce-on", li);
k("luce-off", li, {}, { lights_report: [{ node: "chamber_light", mode: "off" }] });
k("pausa", pa);
k("riprendi", pa, {}, { gcode_state: "PAUSE" });
k("pausa-disattivo", pa, {}, { gcode_state: "IDLE" });
k("stop", sp);
k("stop-disattivo", sp, {}, { gcode_state: "IDLE" });
for (const [lvl, n] of [[1, "silenziosa"], [2, "standard"], [3, "sport"], [4, "ludicrous"]] as const) k(`velocita-${n}`, ve, {}, { spd_lvl: lvl });
k("avvisi-ok", al);
k("avvisi-allarme", al, {}, { hms: [{ attr: 0x07008000, code: 0x00020001 }, { attr: 0x03000100, code: 0x00010007 }] });
keys["conn-configura"] = linkKey("unconfigured");
keys["conn-connessione"] = linkKey("connecting");
keys["conn-offline"] = linkKey("offline");
keys["note-rifiutato"] = (st as any).constructor && svg(
	`<path d="M72 22 L112 92 L32 92 Z" fill="none" stroke="${C.red}" stroke-width="7" stroke-linejoin="round"/>` + text(72, 84, "!", 40, C.red, 800) + text(72, 120, "RIFIUTATO", 17, C.text, 700));

const back = svg(`<path d="M86 44 L58 72 L86 100" fill="none" stroke="${C.text}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` + text(72, 132, "INDIETRO", 13, C.dim, 700));

mkdirSync("docs/img/tasti", { recursive: true });
for (const [n, s] of Object.entries(keys)) writeFileSync(`docs/img/tasti/${n}.svg`, s);

// Layout consigliato su Stream Deck MK.2 (5x3) dentro una cartella
const inner = (s: string) => s.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
const grid = [
	[back, keys["stato-percentuale"], keys["stato-ora-fine"], keys["avvisi-ok"], keys["luce-on"]],
	[keys["temp-ugello"], keys["temp-piatto-riscalda"], keys["temp-camera"], keys["velocita-standard"], keys["pausa"]],
	[keys["ams-slot1"], keys["ams-slot2-in-uso"], keys["ams-slot3-vuoto"], keys["ams-slot4"], keys["stop"]],
];
const K = 144, G = 26, PAD = 60;
const W = PAD * 2 + 5 * K + 4 * G, H = PAD * 2 + 3 * K + 2 * G;
let body = `<rect width="${W + 40}" height="${H + 40}" fill="#ffffff00"/><rect x="20" y="20" width="${W}" height="${H}" rx="46" fill="#0b0d10" stroke="#2a3038" stroke-width="4"/>`;
grid.forEach((row, r) => row.forEach((s, c) => {
	const x = 20 + PAD + c * (K + G), y = 20 + PAD + r * (K + G);
	body += `<svg x="${x}" y="${y}" width="${K}" height="${K}" viewBox="0 0 144 144"><clipPath id="c${r}${c}"><rect width="144" height="144" rx="22"/></clipPath><g clip-path="url(#c${r}${c})">${inner(s)}</g></svg>`;
}));
writeFileSync("docs/img/layout.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${W + 40}" height="${H + 40}" viewBox="0 0 ${W + 40} ${H + 40}">${body}</svg>`);

// Display delle manopole (Stream Deck +)
const dials: Record<string, string> = {};
const dl = (name: string, act: any, settings: any = {}, pending?: number, patch: any = {}) => { set(patch); dials[name] = act.draw({ settings, pending }); };
const ds = new M.DialStatus(), dsp = new M.DialSpeed(), dt = new M.DialTemperature(), df = new M.DialFan();
dl("stato-avanzamento", ds, { view: "progress" });
dl("stato-temperature", ds, { view: "temps" });
dl("stato-ams", ds, { view: "ams" });
dl("stato-lavoro", ds, { view: "job" });
dl("velocita", dsp, {});
dl("velocita-scelta", dsp, {}, 3);
dl("temperatura-ugello", dt, { sensor: "nozzle" });
dl("temperatura-piatto-scelta", dt, { sensor: "bed" }, 70);
dl("ventola-pezzo", df, { fan: "part" }, undefined, { cooling_fan_speed: "12" });
dl("ventola-camera-scelta", df, { fan: "chamber" }, 60, { big_fan2_speed: "3" });
mkdirSync("docs/img/manopole", { recursive: true });
for (const [n, s] of Object.entries(dials)) writeFileSync(`docs/img/manopole/${n}.svg`, s);

// Icona della cartella su una pagina principale
writeFileSync("docs/img/tasti/indietro.svg", back);
console.log(Object.keys(keys).length, "tasti");
