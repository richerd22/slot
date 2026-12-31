"""OG image + touch icon for The Slot: four reels, the last one not quite there."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("SLOT_OUT", "/home/claude/slot"); F = lambda n, s: ImageFont.truetype(f"{H}/ttf/{n}.ttf", int(s))
D = "ultra-latin-400-normal"
def reel(w, h, ch, dy, col, size):
    r = Image.new("RGB", (w, h), "#f5ecd8"); d = ImageDraw.Draw(r); d.text((w / 2, h / 2 + dy), ch, font=F(D, size), fill=col, anchor="mm")
    sh = Image.new("L", (1, h)); [sh.putpixel((0, y), int(165 * max(0, (abs(y - h / 2) / (h / 2) - .5) * 2))) for y in range(h)]
    r.paste(Image.new("RGB", (w, h), "#1c1410"), (0, 0), sh.resize((w, h))); return r
im = Image.new("RGB", (2400, 1260), "#8f1620"); d = ImageDraw.Draw(im)
for a in range(0, 360, 15): d.pieslice((-1200, -1770, 3600, 3030), a, a + 7.5, fill="#9c2622")
d.text((1200, 125), "THE", font=F(D, 130), fill="#ffc42e", anchor="mm")
d.rounded_rectangle((140, 215, 2260, 1055), 60, fill="#e0a526"); d.rounded_rectangle((175, 250, 2225, 1020), 40, fill="#1c1410")
for i, (ch, dy, col) in enumerate([("S", 0, "#1c1410"), ("L", 0, "#1c1410"), ("O", 0, "#1c1410"), ("T", -110, "#c8202b")]): im.paste(reel(478, 710, ch, dy, col, 540), (205 + i * 504, 280))
d.rectangle((175, 632, 205, 642), fill="#c8202b"); d.rectangle((2195, 632, 2225, 642), fill="#c8202b")
n = sys.argv[1] if len(sys.argv) > 1 else ""; d.text((140, 1155), "COLD.FYI DEEP DIVE NO. 50" + (f"  -  {n} SOURCES" if n else ""), font=F("ibm-plex-mono-latin-600-normal", 46), fill="#ffdf8a", anchor="lm")
im.resize((1200, 630), Image.LANCZOS).save(f"{OUT}/og.png")
ic = Image.new("RGB", (720, 720), "#8f1620"); d = ImageDraw.Draw(ic); d.rounded_rectangle((70, 70, 650, 650), 60, fill="#e0a526"); d.rounded_rectangle((100, 100, 620, 620), 40, fill="#1c1410"); ic.paste(reel(480, 480, "7", 0, "#c8202b", 430), (120, 120)); ic.resize((180, 180), Image.LANCZOS).save(f"{OUT}/apple-touch-icon.png"); print("og ok")
