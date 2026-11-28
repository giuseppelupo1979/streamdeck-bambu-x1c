# Galleria delle icone del plugin per il README: icone dell'elenco azioni, icone predefinite dei tasti, icona plugin e cartella.
import os
from PIL import Image, ImageDraw, ImageFont
SD = "it.giuseppelupo.bambux1c.sdPlugin/imgs"
FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
f_lab, f_sub = ImageFont.truetype(FB, 15), ImageFont.truetype(FR, 12)
acts = [("status", "Stato stampa"), ("temperature", "Temperatura"), ("ams", "Slot AMS"), ("alerts", "Avvisi"),
        ("light", "Luce camera"), ("pause", "Pausa / Riprendi"), ("speed", "Velocità"), ("stop", "Stop stampa"),
        ("dial-status", "Stato"), ("dial-speed", "Velocità"), ("dial-temperature", "Temperatura"), ("dial-fan", "Ventole")]
BG, CARD, TXT, DIM = (13, 17, 22, 255), (28, 33, 40, 255), (242, 244, 247, 255), (139, 149, 161, 255)

def tile(img, x, y, w, h):
    ImageDraw.Draw(img).rounded_rectangle([x, y, x + w, y + h], radius=14, fill=CARD)

# 1) Icone delle azioni (elenco a destra nell'app) e immagini predefinite dei tasti
CW, CH, COLS = 190, 200, 4
rows = (len(acts) + COLS - 1) // COLS
W, H = 40 + COLS * CW + (COLS - 1) * 16, 40 + rows * CH + (rows - 1) * 16
img = Image.new("RGBA", (W, H), BG); d = ImageDraw.Draw(img)
for i, (n, label) in enumerate(acts):
    x, y = 20 + (i % COLS) * (CW + 16), 20 + (i // COLS) * (CH + 16)
    tile(img, x, y, CW, CH)
    key = Image.open(f"{SD}/actions/{n}/key@2x.png").convert("RGBA").resize((96, 96))
    m = Image.new("L", (96, 96), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 95, 95], radius=16, fill=255)
    img.paste(key, (x + 16, y + 18), m)
    ic = Image.open(f"{SD}/actions/{n}/icon@2x.png").convert("RGBA").resize((40, 40))
    img.alpha_composite(ic, (x + CW - 56, y + 46))
    d.text((x + CW - 36, y + 92), "elenco", font=f_sub, fill=DIM, anchor="mm")
    d.text((x + CW / 2, y + 140), label, font=f_lab, fill=TXT, anchor="mm")
    d.text((x + CW / 2, y + 166), "manopola" if n.startswith("dial-") else "tasto", font=f_sub, fill=DIM, anchor="mm")
img.save("docs/img/icone-azioni.png")

# 2) Icona del plugin, icona della categoria e icona della cartella
W2, H2 = 640, 230
img = Image.new("RGBA", (W2, H2), BG); d = ImageDraw.Draw(img)
items = [(f"{SD}/plugin/marketplace@2x.png", 128, "Icona del plugin", "marketplace"),
         (f"{SD}/plugin/category-icon@2x.png", 56, "Categoria", "elenco azioni"),
         ("icone/X1C-controlli.png", 128, "Cartella X1C", "icone/X1C-controlli.png")]
for i, (p, s, a, b) in enumerate(items):
    x = 20 + i * 205
    tile(img, x, 20, 190, 190)
    im = Image.open(p).convert("RGBA").resize((s, s))
    img.alpha_composite(im, (int(x + 95 - s / 2), int(20 + 76 - s / 2)))
    d.text((x + 95, 168), a, font=f_lab, fill=TXT, anchor="mm")
    d.text((x + 95, 190), b, font=f_sub, fill=DIM, anchor="mm")
img.save("docs/img/icone-plugin.png")
print("ok")
