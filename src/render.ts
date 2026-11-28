/** Disegno dei tasti in SVG (144x144, nitido sugli schermi @2x). */

export const C = {
	bg: "#111418",
	panel: "#1c2128",
	text: "#f2f4f7",
	dim: "#8b95a1",
	green: "#3ddc84",
	amber: "#ffb020",
	red: "#ff4d4f",
	blue: "#4aa8ff",
	grey: "#5b6470",
	bambu: "#00ae42",
};

const FONT = "Helvetica Neue, Helvetica, Arial, sans-serif";

export function esc(s: string): string {
	return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
}

export function svg(body: string, bg = C.bg): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" fill="${bg}"/>${body}</svg>`;
}

export function toDataUri(s: string): string {
	return `data:image/svg+xml;base64,${Buffer.from(s, "utf8").toString("base64")}`;
}

export function text(x: number, y: number, value: string, size: number, color = C.text, weight = 600, anchor = "middle"): string {
	return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${esc(value)}</text>`;
}

/** Testo che si restringe per stare in una larghezza massima (stima grezza della larghezza dei caratteri). */
export function fitText(x: number, y: number, value: string, maxSize: number, maxWidth: number, color = C.text, weight = 600): string {
	const size = Math.max(11, Math.min(maxSize, Math.floor(maxWidth / (Math.max(1, value.length) * 0.58))));
	return text(x, y, value, size, color, weight);
}

/** Anello di avanzamento attorno al tasto. */
export function ring(pct: number, color: string, r = 60, width = 9): string {
	const cx = 72, cy = 72;
	const p = Math.max(0, Math.min(100, pct)) / 100;
	const circ = 2 * Math.PI * r;
	return (
		`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.panel}" stroke-width="${width}"/>` +
		`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ` +
		`stroke-dasharray="${(circ * p).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`
	);
}

export function bar(x: number, y: number, w: number, h: number, pct: number, color: string): string {
	const p = Math.max(0, Math.min(100, pct)) / 100;
	return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${C.panel}"/><rect x="${x}" y="${y}" width="${Math.max(h, w * p).toFixed(1)}" height="${h}" rx="${h / 2}" fill="${color}"/>`;
}

/** Tasto di stato di servizio: non configurato, offline, in connessione. */
export function linkKey(status: string, detail = ""): string {
	const map: Record<string, [string, string]> = {
		unconfigured: ["CONFIGURA", C.dim],
		connecting: ["CONNESSIONE", C.amber],
		offline: ["OFFLINE", C.red],
		error: ["ERRORE", C.red],
	};
	const [label, color] = map[status] ?? ["?", C.dim];
	return svg(
		`<g transform="translate(72 52)" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round">` +
			`<path d="M-26 -6 a37 37 0 0 1 52 0"/><path d="M-15 6 a21 21 0 0 1 30 0"/></g>` +
			`<circle cx="72" cy="70" r="6" fill="${color}"/>` +
			text(72, 108, label, 18, color, 700) +
			(detail ? fitText(72, 130, detail, 14, 130, C.dim, 500) : ""),
	);
}

/** Colore del filamento AMS: arriva come RRGGBBAA. */
export function trayColor(hex?: string): string {
	if (!hex || hex.length < 6) return "";
	return `#${hex.slice(0, 6)}`;
}

export function luminance(hex: string): number {
	const n = parseInt(hex.replace("#", ""), 16);
	const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
	return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function formatDuration(min: number): string {
	if (!Number.isFinite(min) || min < 0) return "--";
	const h = Math.floor(min / 60);
	const m = Math.round(min % 60);
	return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m} min`;
}

export function formatEta(min: number): string {
	if (!Number.isFinite(min) || min <= 0) return "--:--";
	const d = new Date(Date.now() + min * 60000);
	const hhmm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
	const days = Math.round((new Date(d.toDateString()).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
	if (days === 0) return hhmm;
	if (days === 1) return `domani ${hhmm}`;
	return `${["dom", "lun", "mar", "mer", "gio", "ven", "sab"][d.getDay()]} ${hhmm}`;
}
