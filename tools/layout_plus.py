# Layout consigliato su Stream Deck + : 8 tasti, 4 display delle manopole e 4 manopole.
from PIL import Image, ImageDraw
T, M = "docs/img/tasti/", "docs/img/manopole/"
keys = [["stato-percentuale", "avvisi-ok", "luce-on", "pausa"], ["ams-slot1", "ams-slot2-in-uso", "ams-slot3-vuoto", "stop"]]
strips = ["stato-avanzamento", "velocita", "temperatura-ugello", "ventola-pezzo"]
K, G, PAD = 144, 30, 56
SW, SH = 200, 100
W = PAD * 2 + 4 * SW + 3 * 0
H = PAD + 2 * K + G + 40 + SH + 40 + 110 + PAD
img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([0, 0, W - 1, H - 1], radius=40, fill=(11, 13, 16, 255), outline=(42, 48, 56, 255), width=4)
mask = Image.new("L", (K, K), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, K - 1, K - 1], radius=22, fill=255)
gap = (4 * SW - 4 * K) / 3
for r, row in enumerate(keys):
    for c, n in enumerate(row):
        k = Image.open(T + n + ".png").convert("RGBA").resize((K, K))
        img.paste(k, (int(PAD + c * (K + gap)), PAD + r * (K + G)), mask)
y = PAD + 2 * K + G + 40
d.rounded_rectangle([PAD - 6, y - 6, PAD + 4 * SW + 6, y + SH + 6], radius=12, fill=(0, 0, 0, 255))
for i, n in enumerate(strips):
    s = Image.open(M + n + ".png").convert("RGBA").resize((SW, SH))
    img.paste(s, (PAD + i * SW, y))
    if i: d.line([PAD + i * SW, y, PAD + i * SW, y + SH], fill=(42, 48, 56, 255), width=2)
y2 = y + SH + 40 + 55
for i in range(4):
    cx = PAD + i * SW + SW // 2
    d.ellipse([cx - 50, y2 - 50, cx + 50, y2 + 50], fill=(30, 35, 42, 255), outline=(70, 78, 88, 255), width=4)
    for a in range(0, 360, 30):
        import math
        x1, y1 = cx + 42 * math.cos(math.radians(a)), y2 + 42 * math.sin(math.radians(a))
        x2, y2b = cx + 48 * math.cos(math.radians(a)), y2 + 48 * math.sin(math.radians(a))
        d.line([x1, y1, x2, y2b], fill=(90, 98, 108, 255), width=3)
img.save("docs/img/layout-plus.png"); print(img.size)
