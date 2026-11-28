import { EventEmitter } from "node:events";
import mqtt, { type MqttClient } from "mqtt";

/** Dati di connessione inseriti dall'utente nel Property Inspector. */
export type Connection = {
	host?: string;
	serial?: string;
	accessCode?: string;
};

export type LinkStatus = "unconfigured" | "connecting" | "online" | "offline" | "error";

export type CommandResult = "ok" | "rifiutato" | "timeout" | "offline";

type AnyObj = Record<string, any>;

/**
 * Client unico verso la stampante: una sola connessione MQTT locale (porta 8883, TLS, utente "bblp")
 * condivisa da tutti i tasti. La X1C invia aggiornamenti incrementali: li fondiamo in uno stato completo.
 */
class BambuPrinter extends EventEmitter {
	state: AnyObj = {};
	status: LinkStatus = "unconfigured";
	lastError = "";
	lastMessageAt = 0;
	private conn: Connection = {};
	private client?: MqttClient;
	private seq = 1;
	private pending = new Map<string, (r: CommandResult) => void>();
	private prevGcodeState?: string;

	configure(conn: Connection): void {
		const next = {
			host: conn.host?.trim(),
			serial: conn.serial?.trim().toUpperCase(),
			accessCode: conn.accessCode?.trim(),
		};
		if (next.host === this.conn.host && next.serial === this.conn.serial && next.accessCode === this.conn.accessCode) return;
		this.conn = next;
		this.connect();
	}

	get print(): AnyObj {
		return this.state.print ?? {};
	}

	private setStatus(s: LinkStatus): void {
		this.status = s;
		this.emit("update");
	}

	private connect(): void {
		this.client?.end(true);
		this.client = undefined;
		this.state = {};
		const { host, serial, accessCode } = this.conn;
		if (!host || !serial || !accessCode) {
			this.setStatus("unconfigured");
			return;
		}
		this.setStatus("connecting");
		const client = mqtt.connect(`mqtts://${host}:8883`, {
			username: "bblp",
			password: accessCode,
			rejectUnauthorized: false, // la stampante usa un certificato autofirmato
			protocolVersion: 4,
			clientId: `sd-bambu-${Math.random().toString(16).slice(2, 10)}`,
			reconnectPeriod: 5000,
			connectTimeout: 10000,
			keepalive: 30,
		});
		this.client = client;

		client.on("connect", () => {
			this.lastError = "";
			client.subscribe(`device/${serial}/report`);
			this.setStatus("online");
			this.pushAll();
		});
		client.on("message", (_topic, buf) => {
			try {
				this.handle(JSON.parse(buf.toString()));
			} catch {
				/* messaggio non JSON, ignorato */
			}
		});
		client.on("error", (err) => {
			this.lastError = err.message;
			this.setStatus("error");
		});
		client.on("close", () => {
			if (this.status === "online") this.setStatus("offline");
		});
		client.on("offline", () => this.setStatus("offline"));
	}

	private handle(msg: AnyObj): void {
		this.lastMessageAt = Date.now();
		for (const section of ["print", "system", "info"]) {
			const part = msg[section];
			if (!part) continue;
			const seq = part.sequence_id != null ? String(part.sequence_id) : undefined;
			if (seq && this.pending.has(seq) && part.command !== "push_status") {
				const ok = part.result === undefined || String(part.result).toLowerCase() === "success";
				this.pending.get(seq)!(ok ? "ok" : "rifiutato");
				this.pending.delete(seq);
			}
			if (section === "print") this.state.print = merge(this.state.print ?? {}, part);
		}
		this.detectFinish();
		this.emit("update");
	}

	private detectFinish(): void {
		const now = this.print.gcode_state as string | undefined;
		const prev = this.prevGcodeState;
		this.prevGcodeState = now;
		if (!now || !prev || now === prev) return;
		if ((prev === "RUNNING" || prev === "PAUSE") && (now === "FINISH" || now === "FAILED")) {
			this.emit("finished", { ok: now === "FINISH", name: this.print.subtask_name as string | undefined });
		}
	}

	pushAll(): void {
		this.publish({ pushing: { sequence_id: "0", command: "pushall", version: 1, push_target: 1 } });
	}

	private publish(payload: AnyObj): boolean {
		if (!this.client || this.status !== "online" || !this.conn.serial) return false;
		this.client.publish(`device/${this.conn.serial}/request`, JSON.stringify(payload));
		return true;
	}

	/** Invia un comando e attende l'esito. In modalità cloud la stampante può rifiutare i comandi. */
	command(section: "print" | "system", body: AnyObj, timeoutMs = 4000): Promise<CommandResult> {
		const seq = String(this.seq++);
		if (!this.publish({ [section]: { sequence_id: seq, ...body } })) return Promise.resolve("offline");
		return new Promise((resolve) => {
			this.pending.set(seq, resolve);
			setTimeout(() => {
				if (this.pending.delete(seq)) resolve("timeout");
			}, timeoutMs);
		});
	}

	pause() {
		return this.command("print", { command: "pause", param: "" });
	}
	resume() {
		return this.command("print", { command: "resume", param: "" });
	}
	stop() {
		return this.command("print", { command: "stop", param: "" });
	}
	setChamberLight(on: boolean) {
		return this.command("system", {
			command: "ledctrl",
			led_node: "chamber_light",
			led_mode: on ? "on" : "off",
			led_on_time: 500,
			led_off_time: 500,
			loop_times: 0,
			interval_time: 0,
		});
	}
	setSpeed(level: 1 | 2 | 3 | 4) {
		return this.command("print", { command: "print_speed", param: String(level) });
	}

	/** Invia una riga G-code (temperature, ventole). */
	gcode(line: string) {
		return this.command("print", { command: "gcode_line", param: `${line} \n` });
	}

	get chamberLightOn(): boolean | undefined {
		const lights = this.print.lights_report as AnyObj[] | undefined;
		const l = lights?.find((x) => x.node === "chamber_light");
		return l ? l.mode !== "off" : undefined;
	}
}

/** Fusione profonda: gli oggetti si fondono, array e valori semplici si sostituiscono. */
function merge(target: AnyObj, src: AnyObj): AnyObj {
	for (const [k, v] of Object.entries(src)) {
		if (v && typeof v === "object" && !Array.isArray(v) && target[k] && typeof target[k] === "object" && !Array.isArray(target[k])) {
			target[k] = merge(target[k], v);
		} else {
			target[k] = v;
		}
	}
	return target;
}

export const printer = new BambuPrinter();
printer.setMaxListeners(50);
