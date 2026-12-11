"""List the 32x32 tiles where a capture differs most from its Figma ref.

Usage: ~/.pyenv/versions/3.11.11/bin/python3 -I px_tiles.py REF.png CAP.png [N=12] [--diff OUT.png]

Prints the N worst tiles (mean RGB difference, x, y) so a failing or
borderline screen shows where to look; --diff writes the difference x4.
"""
import sys
from PIL import Image, ImageChops, ImageStat

def main(argv):
    ref = Image.open(argv[0]).convert("RGB")
    cap = Image.open(argv[1]).convert("RGB")
    if cap.size != ref.size:
        c = Image.new("RGB", ref.size, cap.getpixel((cap.width // 2, cap.height - 1))); c.paste(cap.crop((0, 0, *ref.size)), (0, 0)); cap = c
    n = int(argv[2]) if len(argv) > 2 and argv[2].isdigit() else 12
    d = ImageChops.difference(ref, cap)
    tiles = []
    for y in range(0, ref.height, 32):
        for x in range(0, ref.width, 32):
            v = sum(ImageStat.Stat(d.crop((x, y, x + 32, y + 32))).mean) / 3
            if v > 0.5: tiles.append((round(v, 1), x, y))
    for t in sorted(tiles, reverse=True)[:n]: print(*t)
    if "--diff" in argv: d.point(lambda v: min(255, v * 4)).save(argv[argv.index("--diff") + 1])

if __name__ == "__main__":
    main(sys.argv[1:])
