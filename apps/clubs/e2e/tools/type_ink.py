"""Text-width calibration (QUALITY_BAR_PIXEL section 6): ink widths of the rows
type_calibrate.mjs shot at 8x, against Figma's (type-calibration.json).

Usage: python3 -E type_ink.py SHOTS_DIR
Prints, per style: each sample's browser and Figma ink width, the difference,
and the letter-spacing (px) that closes it: d / (characters - 1), fitted over
the style's samples by least squares.
"""
import json, os, sys
from PIL import Image

SCALE = 8
HERE = os.path.dirname(os.path.abspath(__file__))
CAL = json.load(open(os.path.join(HERE, "..", "..", "src", "dc", "preview", "type-calibration.json")))

def ink(path):
    im = Image.open(path).convert("L"); w, h = im.size; px = im.load()
    bg = px[0, 0]
    cols = [max(abs(px[x, y] - bg) for y in range(h)) / 255 for x in range(w)]
    on = [x for x, c in enumerate(cols) if c > 0.05]
    l, r = on[0], on[-1]
    # sub-pixel edges: a column's coverage says how much of it the ink fills
    return ((r + cols[r]) - (l + 1 - cols[l])) / SCALE

def main(d):
    for style, s in CAL["styles"].items():
        num = den = 0.0; rows = []
        for i, (text, fig) in enumerate(s["samples"]):
            p = os.path.join(d, f"{style}_{i}.png")
            if not os.path.exists(p): continue
            b = ink(p); n = len(text) - 1; diff = fig - b
            num += diff * n; den += n * n; rows.append((text, b, fig, diff))
        if not rows: continue
        fit = num / den
        worst = max(abs(r[3]) for r in rows)
        print(f"{style:13s} fit {fit:+.4f}px  worst {worst:.2f}px  " + "  ".join(f"{r[3]:+.2f}/{r[2]:.0f}" for r in rows))

if __name__ == "__main__":
    main(sys.argv[1])
