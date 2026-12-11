"""Print colour steps along a row or a column of a PNG (for measuring Figma refs).

Usage: ~/.pyenv/versions/3.11.11/bin/python3 -I px_scan.py IMG.png row|col N [from to] [--min 12]
Prints each position where the colour changes by more than --min (sum of |dR|+|dG|+|dB|),
with the colour after the step, so box edges and fills can be read off a frame.
"""
import sys
from PIL import Image

def main(a):
    im = Image.open(a[0]).convert("RGB"); px = im.load(); W, H = im.size
    axis, n = a[1], int(a[2])
    lo = int(a[3]) if len(a) > 3 and not a[3].startswith("--") else 0
    hi = int(a[4]) if len(a) > 4 and not a[4].startswith("--") else (W if axis == "row" else H)
    th = int(a[a.index("--min") + 1]) if "--min" in a else 12
    get = (lambda i: px[i, n]) if axis == "row" else (lambda i: px[n, i])
    prev = get(lo); out = []
    for i in range(lo + 1, hi):
        c = get(i)
        if sum(abs(x - y) for x, y in zip(c, prev)) > th: out.append(f"{i}:#{c[0]:02x}{c[1]:02x}{c[2]:02x}")
        prev = c
    print(" ".join(out))

if __name__ == "__main__":
    main(sys.argv[1:])
