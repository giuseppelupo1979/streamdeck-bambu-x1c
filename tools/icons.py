# Genera le icone PNG (elenco azioni 20/40 px, tasto 72/144 px, plugin e categoria) da SVG.
import os, subprocess, sys
SD = "it.giuseppelupo.bambux1c.sdPlugin/imgs"
W = "#ffffff"
glyph = {
 "status": f'<circle cx="72" cy="72" r="50" fill="none" stroke="#5b6470" stroke-width="12"/><path d="M72 22 A50 50 0 1 1 22 72" fill="none" stroke="{W}" stroke-width="12" stroke-linecap="round"/>',
 "temperature": f'<path d="M62 30 a10 10 0 0 1 20 0 v52 a22 22 0 1 1 -20 0 z" fill="none" stroke="{W}" stroke-width="10"/><circle cx="72" cy="100" r="12" fill="{W}"/>',
 "ams": f'<rect x="24" y="34" width="96" height="76" rx="14" fill="none" stroke="{W}" stroke-width="10"/><circle cx="52" cy="72" r="12" fill="{W}"/><circle cx="92" cy="72" r="12" fill="{W}"/>',
 "light": f'<path d="M72 22 a32 32 0 0 1 18 58 v14 h-36 v-14 a32 32 0 0 1 18 -58 z" fill="none" stroke="{W}" stroke-width="10" stroke-linejoin="round"/><path d="M58 112 h28" stroke="{W}" stroke-width="10" stroke-linecap="round"/>',
 "pause": f'<rect x="38" y="30" width="24" height="84" rx="6" fill="{W}"/><rect x="82" y="30" width="24" height="84" rx="6" fill="{W}"/>',
 "stop": f'<rect x="32" y="32" width="80" height="80" rx="12" fill="{W}"/>',
 "speed": f'<rect x="24" y="92" width="18" height="24" rx="4" fill="{W}"/><rect x="52" y="72" width="18" height="44" rx="4" fill="{W}"/><rect x="80" y="52" width="18" height="64" rx="4" fill="{W}"/><rect x="108" y="30" width="18" height="86" rx="4" fill="#5b6470"/>',
 "alerts": f'<path d="M72 22 L124 112 L20 112 Z" fill="none" stroke="{W}" stroke-width="10" stroke-linejoin="round"/><path d="M72 56 v28" stroke="{W}" stroke-width="10" stroke-linecap="round"/><circle cx="72" cy="98" r="6" fill="{W}"/>',
}
glyph["dial-status"] = glyph["status"]
glyph["dial-speed"] = glyph["speed"]
glyph["dial-temperature"] = glyph["temperature"]
glyph["dial-fan"] = f'<circle cx="72" cy="72" r="54" fill="none" stroke="{W}" stroke-width="10"/>' + "".join(f'<path d="M72 72 C 84 44, 104 44, 100 66 Z" fill="{W}" transform="rotate({a} 72 72)"/>' for a in (0, 120, 240))
def svg(body, bg=None):
    r = f'<rect width="144" height="144" rx="0" fill="{bg}"/>' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">{r}{body}</svg>'
def render(s, out, px):
    tmp = "/tmp/" + out.replace("/", "_") + ".svg"
    open(tmp, "w").write(s)
    subprocess.run(["convert", "-background", "none", "-density", str(max(72, px*72//144*2)), tmp, "-resize", f"{px}x{px}", out], check=True)
    os.remove(tmp)
for name, g in glyph.items():
    d = f"{SD}/actions/{name}"; os.makedirs(d, exist_ok=True)
    render(svg(g), f"{d}/icon.png", 20); render(svg(g), f"{d}/icon@2x.png", 40)
    key = svg(f'<g transform="translate(36 30) scale(0.5)" opacity="0.55">{g}</g><text x="72" y="128" font-family="Helvetica" font-size="15" font-weight="700" fill="#8b95a1" text-anchor="middle">X1C</text>', "#111418")
    render(key, f"{d}/key.png", 72); render(key, f"{d}/key@2x.png", 144)
printer = f'<rect x="26" y="20" width="92" height="104" rx="12" fill="none" stroke="{W}" stroke-width="10"/><path d="M40 44 h64" stroke="{W}" stroke-width="8" stroke-linecap="round"/><rect x="60" y="36" width="24" height="22" rx="4" fill="{W}"/><path d="M66 58 h12 l-6 10 z" fill="{W}"/><path d="M42 98 h60" stroke="{W}" stroke-width="8" stroke-linecap="round"/><rect x="58" y="78" width="28" height="14" rx="2" fill="{W}"/>'
os.makedirs(f"{SD}/plugin", exist_ok=True)
x1c = open("icone/X1C-controlli.svg").read()
render(x1c, f"{SD}/plugin/marketplace.png", 144); render(x1c, f"{SD}/plugin/marketplace@2x.png", 288)
render(svg(printer), f"{SD}/plugin/category-icon.png", 28); render(svg(printer), f"{SD}/plugin/category-icon@2x.png", 56)
print("icone ok")
