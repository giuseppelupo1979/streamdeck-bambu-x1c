# Compone l'immagine del layout consigliato (Stream Deck 15 tasti) dai PNG dei singoli tasti.
from PIL import Image, ImageDraw
D = "docs/img/tasti/"
grid = [
    ["indietro", "stato-percentuale", "stato-ora-fine", "avvisi-ok", "luce-on"],
    ["temp-ugello", "temp-piatto-riscalda", "temp-camera", "velocita-standard", "pausa"],
    ["ams-slot1", "ams-slot2-in-uso", "ams-slot3-vuoto", "ams-slot4", "stop"],
]
K, G, PAD, R = 144, 26, 60, 22
W, H = PAD * 2 + 5 * K + 4 * G, PAD * 2 + 3 * K + 2 * G
img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([0, 0, W - 1, H - 1], radius=46, fill=(11, 13, 16, 255), outline=(42, 48, 56, 255), width=4)
mask = Image.new("L", (K, K), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, K - 1, K - 1], radius=R, fill=255)
for r, row in enumerate(grid):
    for c, name in enumerate(row):
        key = Image.open(D + name + ".png").convert("RGBA").resize((K, K))
        img.paste(key, (PAD + c * (K + G), PAD + r * (K + G)), mask)
img.save("docs/img/layout.png")
print(img.size)
