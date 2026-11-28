// Anteprima dei tasti con uno stato di stampa simulato (non serve la stampante).
import { writeFileSync, mkdirSync } from "node:fs";
import { printer } from "../src/printer.js";
import * as A from "../src/actions/index.js";
const p: any = printer;
p.status = "online";
p.state = { print: { gcode_state: "RUNNING", mc_percent: 62, mc_remaining_time: 83, layer_num: 210, total_layer_num: 340, subtask_name: "Custodia XPro",
  nozzle_temper: 219.6, nozzle_target_temper: 220, bed_temper: 54, bed_target_temper: 65, chamber_temper: 31, spd_lvl: 2,
  lights_report: [{ node: "chamber_light", mode: "on" }], hms: [{ attr: 0x03000100, code: 0x00010007 }], print_error: 0,
  ams: { tray_now: "1", ams: [{ tray: [ { tray_color: "FFFFFFFF", tray_type: "PLA", remain: 80, tray_sub_brands: "PLA Basic" }, { tray_color: "E8212BFF", tray_type: "PETG", remain: 35, tray_sub_brands: "PETG HF" }, {}, { tray_color: "161616FF", tray_type: "PLA-CF", remain: -1 } ] }] } } };
const out: [string, string][] = [];
const d = (n: string, a: any, s: any = {}) => out.push([n, a.draw(s)]);
d("stato_pct", new A.PrintStatus(), { mode: "percent" });
d("stato_eta", new A.PrintStatus(), { mode: "remaining" });
d("ugello", new A.Temperature(), { sensor: "nozzle" });
d("piatto", new A.Temperature(), { sensor: "bed" });
d("ams1", new A.AmsSlot(), { unit: "1", slot: "1" });
d("ams2", new A.AmsSlot(), { unit: "1", slot: "2" });
d("ams3", new A.AmsSlot(), { unit: "1", slot: "3" });
d("luce", new A.ChamberLight());
d("pausa", new A.PauseResume());
d("stop", new A.StopPrint());
d("velocita", new A.PrintSpeed());
d("avvisi", new A.Alerts());
mkdirSync("tools/preview", { recursive: true });
for (const [n, s] of out) writeFileSync(`tools/preview/${n}.svg`, s);
console.log(out.map((o) => o[0]).join(" "));
