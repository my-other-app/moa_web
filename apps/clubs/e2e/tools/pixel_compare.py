"""Compare a built capture with its Figma reference (QUALITY_BAR_PIXEL).

Usage: ~/.pyenv/versions/3.11.11/bin/python3 -I pixel_compare.py REF.png CAP.png [--mask x0,y0,x1,y1 ...] [--crop x0,y0,x1,y1] [--run N] [--pills] [--json]
(plain python3 on this Mac is a silent no-op; use the pyenv one)

Both images are taken at 1x and the same size (the capture is cropped/padded to
the reference). Reports:
  mean   mean absolute RGB difference over the unmasked area (0-255); pass <= 2.0
  region the worst 64x64 tile's mean difference and where it is
  offset the shift (dx, dy in -3..3) that best aligns each 128x128 tile with
         content; any tile whose best shift is beyond +-1px is listed
  edges  (--edges) ref box edges -- straight runs of >= 48px across which the
         colour steps -- that have no capture edge within +-1px; text rarely
         makes such runs, so this checks boxes and ignores text-width drift
         (QUALITY_BAR_PIXEL section 5: pass = mean <= 2.0 and no unmatched edge)
Masks cover owner-approved differences (noted in SCREENS.md) and are drawn grey
on both images before comparing. Exit code 0 = pass, 1 = fail.
"""
import json, sys
from PIL import Image, ImageChops, ImageDraw, ImageStat

THRESH, TILE, BOX = 2.0, 64, 128

def load(p, size=None):
    im = Image.open(p).convert("RGB")
    if size and im.size != size:
        c = Image.new("RGB", size, (255, 255, 255)); c.paste(im.crop((0, 0, *size)), (0, 0)); im = c
    return im

def mean(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3

RUN, STEP = 48, 14

def edge_runs(im):
    """Horizontal and vertical edge segments: (axis, pos, a, b) where the colour steps along a straight run."""
    import numpy as np
    a = np.asarray(im.convert("L"), dtype=np.int16)
    out = []
    for axis, d in (("h", np.abs(a[1:, :] - a[:-1, :])), ("v", np.abs(a[:, 1:] - a[:, :-1]).T)):
        on = d > STEP
        for pos in range(on.shape[0]):
            row = on[pos]
            if row.sum() < RUN: continue
            x = 0; n = row.shape[0]
            while x < n:
                if row[x]:
                    y = x
                    while y < n and row[y]: y += 1
                    if y - x >= RUN: out.append((axis, pos + 1, x, y))
                    x = y
                else: x += 1
    return out

def unmatched_edges(ref, cap):
    cr = {}
    for ax, pos, a, b in edge_runs(cap): cr.setdefault((ax, pos), []).append((a, b))
    miss = []
    for ax, pos, a, b in edge_runs(ref):
        ok = False
        for p in (pos - 1, pos, pos + 1):
            for c0, c1 in cr.get((ax, p), []):
                if min(b, c1) - max(a, c0) >= 0.6 * (b - a): ok = True; break
            if ok: break
        if not ok: miss.append({"axis": ax, "at": pos, "from": a, "to": b})
    return miss

def edge_steps(g, axis, at, along):
    """Rows (h) or columns (v) within 3px of `at` where the colour steps, at one point along the edge."""
    if axis == "h": vals = [int(g[along, y]) - int(g[along, y - 1]) for y in range(at - 3, at + 4)]
    else: vals = [int(g[x, along]) - int(g[x - 1, along]) for x in range(at - 3, at + 4)]
    return [at - 3 + i for i, d in enumerate(vals) if abs(d) > 6]  # lower than STEP: faint borders (dark disabled buttons)

def pill_check(ref, cap, miss):
    """Owner, 11 Dec: a pill, tag or small button (edge run <= 120px) has little
    straight run once its corners are antialiased, so its edges can miss the 48px
    minimum on identical boxes. Each such flagged edge is re-checked at three
    points along it (25/50/75%): the capture must step within 1px of every step
    the reference makes there. Returns None when a flagged edge is longer
    (a real box edge: no second chance)."""
    gr, gc = ref.convert("L").load(), cap.convert("L").load()
    out = []
    for m in miss:
        if m["to"] - m["from"] > 120: return None
        ok = True
        for f in (0.25, 0.5, 0.75):
            along = int(m["from"] + f * (m["to"] - m["from"]))
            rs, cs = edge_steps(gr, m["axis"], m["at"], along), edge_steps(gc, m["axis"], m["at"], along)
            if not rs or any(min((abs(r - c) for c in cs), default=9) > 1 for r in rs): ok = False
        # ...and a pill's two sides (too short for any run): on the pill's middle row
        # (between this top/bottom edge and its partner), scan out from each end of the
        # straight run to the last pixel off the page colour; ref and capture within 1px.
        if m["axis"] == "h":
            mate = [n for n in miss if n["axis"] == "h" and abs(n["from"] - m["from"]) <= 3 and abs(n["to"] - m["to"]) <= 3 and 10 <= abs(n["at"] - m["at"]) <= 60]
            if mate:
                mid = (m["at"] + mate[0]["at"]) // 2
                top = min(m["at"], mate[0]["at"]) - 3
                for end, step in ((m["from"] - 1, -1), (m["to"], 1)):
                    sides = []
                    for im in (ref, cap):
                        px = im.load(); bg = px[end, top]
                        off = lambda x: sum(abs(u - v) for u, v in zip(px[x, mid], bg)) > 8
                        x, last, gap = end, None, 0
                        while 0 < x < im.size[0] - 1 and abs(x - end) <= 24 and gap < 3:
                            if off(x): last, gap = x, 0
                            elif last is not None: gap += 1
                            x += step
                        sides.append(last)
                    if None in sides or abs(sides[0] - sides[1]) > 1: ok = False
        out.append({**m, "ok": ok})
    return out

def main(argv):
    global RUN
    ref_p, cap_p = argv[0], argv[1]
    # --run N: shortest straight run counted as a box edge (default 48). 16 also
    # catches a 36-tall button's sides, which the default lets slide sideways.
    if "--run" in argv: RUN = int(argv[argv.index("--run") + 1])
    masks = [tuple(int(v) for v in argv[i + 1].split(",")) for i, a in enumerate(argv) if a == "--mask"]
    ref = load(ref_p); cap = load(cap_p, ref.size)
    for im in (ref, cap):
        d = ImageDraw.Draw(im)
        for m in masks: d.rectangle(m, fill=(128, 128, 128))
    # --crop x0,y0,x1,y1: compare one region only (a pill under ~75px wide, with --run 16)
    if "--crop" in argv:
        c = tuple(int(v) for v in argv[argv.index("--crop") + 1].split(","))
        ref, cap = ref.crop(c), cap.crop(c)
    W, H = ref.size
    m = mean(ref, cap)
    worst = (0.0, 0, 0)
    for y in range(0, H, TILE):
        for x in range(0, W, TILE):
            box = (x, y, min(x + TILE, W), min(y + TILE, H))
            v = mean(ref.crop(box), cap.crop(box))
            if v > worst[0]: worst = (v, x, y)
    offsets = []
    for y in range(0, H - BOX, BOX):
        for x in range(0, W - BOX, BOX):
            r = ref.crop((x, y, x + BOX, y + BOX))
            if ImageStat.Stat(r.convert("L")).stddev[0] < 8: continue  # flat: nothing to align
            best = min(((mean(r, cap.crop((x + dx, y + dy, x + dx + BOX, y + dy + BOX))), dx, dy)
                        for dx in range(-3, 4) for dy in range(-3, 4) if 0 <= x + dx and 0 <= y + dy and x + dx + BOX <= W and y + dy + BOX <= H))
            if (abs(best[1]) > 1 or abs(best[2]) > 1) and best[0] < mean(r, cap.crop((x, y, x + BOX, y + BOX))) - 1:
                offsets.append({"x": x, "y": y, "dx": best[1], "dy": best[2]})
    if "--edges" in argv:
        miss = unmatched_edges(ref, cap)
        ok = m <= THRESH and not miss
        out = {"mean": round(m, 2), "edges_unmatched": len(miss), "edges": miss[:6], "offsets": offsets[:6], "pass": ok}
        # --pills (owner, 11 Dec): flagged edges on short pills/tags/buttons (runs <= 120px)
        # re-checked at 3 points along each edge plus the pill's sides; the 48px rule stays.
        if "--pills" in argv and miss and m <= THRESH:
            pills = pill_check(ref, cap, miss)
            if pills is not None:
                out["pills"] = pills
                if all(p["ok"] for p in pills): out["pass"] = ok = True; out["pill_checked"] = len(pills)
                else: out["pills"] = [p for p in pills if not p["ok"]][:4]
        if "--json" in argv: print(json.dumps(out))
        elif out.get("pill_checked"): print(f"PASS mean {out['mean']} (pill edges checked: {out['pill_checked']} short edges, each within 1px at 3 points, pill sides too)")
        else: print(f"{'PASS' if ok else 'FAIL'} mean {out['mean']} edges-off {len(miss)} {miss[:4]}" + (f" pills {out['pills']}" if out.get("pills") else ""))
        return 0 if ok else 1
    ok = m <= THRESH and not offsets
    out = {"mean": round(m, 2), "worst_tile": {"mean": round(worst[0], 1), "x": worst[1], "y": worst[2]}, "offsets": offsets[:12], "pass": ok}
    if "--json" in argv: print(json.dumps(out))
    else: print(f"{'PASS' if ok else 'FAIL'} mean {out['mean']} worst {out['worst_tile']} offsets {len(offsets)} {offsets[:4]}")
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
