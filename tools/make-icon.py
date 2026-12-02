"""Render the marketplace tile (180x180 PNG) for dsh-piano-room.

The storefront only accepts raster icons, so this mirrors icon.svg:
an ivory keyboard frame, three black keys, and a gold note.
Run: python tools/make-icon.py
"""
from PIL import Image, ImageDraw
from pathlib import Path

S = 4                      # supersample factor
W = 180
canvas = Image.new("RGB", (W * S, W * S), "#141210")
d = ImageDraw.Draw(canvas)

BG = "#141210"
IVORY = "#e8dfcc"
GOLD = "#c9a227"
INK = "#1b1815"

def rr(box, radius, fill=None, outline=None, width=0):
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)

# subtle vignette panel
rr((6 * S, 6 * S, 174 * S, 174 * S), radius=38 * S, fill="#1b1815")

# keyboard frame
rr((26 * S, 44 * S, 154 * S, 132 * S), radius=12 * S, outline=IVORY, width=int(4.2 * S))

# key separators
for x in (72, 108):
    d.line((x * S, 46 * S, x * S, 130 * S), fill=IVORY, width=int(2.2 * S))

# black keys
for x in (52, 88, 124):
    rr((x * S, 44 * S, (x + 22) * S, 88 * S), radius=3 * S, fill=IVORY)

# gold note: head + stem + flag
d.ellipse((104 * S, 96 * S, 132 * S, 118 * S), fill=GOLD)
d.line((130 * S, 100 * S, 130 * S, 56 * S), fill=GOLD, width=int(4.6 * S))
d.line((130 * S, 56 * S, 146 * S, 66 * S), fill=GOLD, width=int(4.6 * S))

out = canvas.resize((W, W), Image.LANCZOS)
target = Path(__file__).resolve().parent.parent / "assets" / "icon-180.png"
target.parent.mkdir(parents=True, exist_ok=True)
out.save(target, "PNG", optimize=True)
print("wrote", target, out.size)
