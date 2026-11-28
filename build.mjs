// Build: bundle del plugin con esbuild e generazione dei Property Inspector.
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";

const SD = "it.giuseppelupo.bambux1c.sdPlugin";

await build({
	entryPoints: ["src/plugin.ts"],
	bundle: true,
	platform: "node",
	target: "node24",
	supported: { decorators: false }, // trasforma i decoratori @action in codice standard
	format: "esm",
	outfile: `${SD}/bin/plugin.js`,
	banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
	logLevel: "info",
});
writeFileSync(`${SD}/bin/package.json`, `{ "type": "module" }\n`);

// ---------------------------------------------------------------- Property Inspector
const connection = `
		<details class="conn" open>
			<summary>Connessione alla stampante</summary>
			<sdpi-item label="Indirizzo IP"><sdpi-textfield setting="host" global placeholder="192.168.1.50"></sdpi-textfield></sdpi-item>
			<sdpi-item label="N. di serie"><sdpi-textfield setting="serial" global placeholder="00M00A..."></sdpi-textfield></sdpi-item>
			<sdpi-item label="Codice accesso"><sdpi-password setting="accessCode" global></sdpi-password></sdpi-item>
			<sdpi-item label="Notifiche"><sdpi-checkbox setting="notify" global default="true" label="Avvisami a fine stampa"></sdpi-checkbox></sdpi-item>
			<sdpi-item label="Stato"><span id="status" class="status">In attesa del plugin...</span></sdpi-item>
			<p class="hint">IP, numero di serie e codice di accesso LAN si trovano sul display della stampante in Impostazioni &gt; WLAN e Impostazioni &gt; Dispositivo. Valgono per tutti i tasti.</p>
		</details>`;

const pages = {
	connection: "",
	status: `
		<sdpi-item label="Vista"><sdpi-select setting="mode" default="percent">
			<option value="percent">Percentuale</option>
			<option value="remaining">Tempo residuo</option>
			<option value="eta">Ora di fine</option>
			<option value="layer">Strato</option>
		</sdpi-select></sdpi-item>
		<p class="hint">Premendo il tasto passi alla vista successiva.</p>`,
	temperature: `
		<sdpi-item label="Sensore"><sdpi-select setting="sensor" default="nozzle">
			<option value="nozzle">Ugello</option>
			<option value="bed">Piatto</option>
			<option value="chamber">Camera</option>
		</sdpi-select></sdpi-item>`,
	ams: `
		<sdpi-item label="Unità AMS"><sdpi-select setting="unit" default="1">
			<option value="1">AMS 1</option><option value="2">AMS 2</option><option value="3">AMS 3</option><option value="4">AMS 4</option>
			<option value="ext">Bobina esterna</option>
		</sdpi-select></sdpi-item>
		<sdpi-item label="Slot"><sdpi-select setting="slot" default="1">
			<option value="1">Slot 1</option><option value="2">Slot 2</option><option value="3">Slot 3</option><option value="4">Slot 4</option>
		</sdpi-select></sdpi-item>`,
};

pages["dial-status"] = `
		<sdpi-item label="Vista iniziale"><sdpi-select setting="view" default="progress">
			<option value="progress">Avanzamento</option>
			<option value="temps">Temperature</option>
			<option value="ams">AMS</option>
			<option value="job">Lavoro e strato</option>
		</sdpi-select></sdpi-item>
		<p class="hint">Gira la manopola o tocca il display per cambiare vista, premi per aggiornare i dati.</p>`;
pages["dial-temperature"] = `
		<sdpi-item label="Elemento"><sdpi-select setting="sensor" default="nozzle">
			<option value="nozzle">Ugello (max 300°)</option>
			<option value="bed">Piatto (max 110°)</option>
		</sdpi-select></sdpi-item>
		<p class="hint">Gira per scegliere l'obiettivo (±5°, oppure ±1° girando con la manopola premuta), poi premi o tocca il display per applicarlo. Senza conferma la scelta si annulla dopo 6 secondi. Portare l'obiettivo a 0 spegne il riscaldamento.</p>`;
pages["dial-fan"] = `
		<sdpi-item label="Ventola"><sdpi-select setting="fan" default="part">
			<option value="part">Raffreddamento pezzo</option>
			<option value="aux">Ausiliaria</option>
			<option value="chamber">Camera</option>
		</sdpi-select></sdpi-item>
		<p class="hint">Gira per scegliere la velocità a passi del 10%, poi premi o tocca il display per applicarla. Durante una stampa il G-code del lavoro può reimpostare la ventola.</p>`;

const html = (body) => `<!doctype html>
<html lang="it">
	<head>
		<meta charset="utf-8" />
		<title>Bambu X1 Carbon</title>
		<script src="https://sdpi-components.dev/releases/v4/sdpi-components.js"></script>
		<style>
			.hint { color: #9aa3ad; font-size: 11px; margin: 4px 12px 10px; line-height: 1.4; }
			.conn summary { cursor: pointer; padding: 6px 12px; color: #d0d5db; font-weight: 600; }
			.status { font-size: 12px; }
			.status.online { color: #3ddc84; } .status.error, .status.offline { color: #ff6b6b; } .status.connecting { color: #ffb020; }
		</style>
	</head>
	<body>${body}${connection}
		<script>
			const el = document.getElementById("status");
			SDPIComponents.streamDeckClient.sendToPropertyInspector.subscribe((ev) => {
				const p = (ev && ev.payload) || ev || {};
				if (p.event !== "status") return;
				el.textContent = p.text;
				el.className = "status " + p.status;
			});
		</script>
	</body>
</html>
`;
mkdirSync(`${SD}/ui`, { recursive: true });
for (const [name, body] of Object.entries(pages)) writeFileSync(`${SD}/ui/${name}.html`, html(body));
console.log("Property Inspector generati:", Object.keys(pages).join(", "));
