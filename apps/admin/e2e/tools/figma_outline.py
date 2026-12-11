"""Print a Figma node tree as an indented outline with frame-relative boxes.

Usage: ~/.pyenv/versions/3.11.11/bin/python3 -I figma_outline.py NODES.json [--below Y] [--above Y] [--depth N]

NODES.json is the body of GET /v1/files/<key>/nodes?ids=<frame>. Each line:
  type name x,y wxh  [fill] [radius] [stroke] [font size/weight] "text"
x,y are relative to the frame's top-left, so they read like capture pixels.
"""
import json, sys

def hexc(p):
    if not p or p.get("visible") is False or p.get("type") != "SOLID": return None
    c = p["color"]; a = p.get("opacity", 1) * c.get("a", 1)
    h = "#%02x%02x%02x" % tuple(round(c[k] * 255) for k in "rgb")
    return h if a >= 0.999 else f"{h}/{a:.2f}"

def main(argv):
    d = json.load(open(argv[0]))
    root = next(iter(d["nodes"].values()))["document"]
    arg = lambda k, dv: float(argv[argv.index(k) + 1]) if k in argv else dv
    lo, hi, depth = arg("--below", -1e9), arg("--above", 1e9), int(arg("--depth", 99))
    ox, oy = root["absoluteBoundingBox"]["x"], root["absoluteBoundingBox"]["y"]

    def walk(n, lvl):
        if n.get("visible") is False: return
        b = n.get("absoluteBoundingBox") or {}
        x, y = round(b.get("x", 0) - ox, 1), round(b.get("y", 0) - oy, 1)
        w, h = round(b.get("width", 0), 1), round(b.get("height", 0), 1)
        if lo <= y <= hi or lvl == 0 or (y < lo and y + h > lo):
            bits = [f"{'  ' * lvl}{n['type'][:4]} {n.get('name', '')[:40]} {x:g},{y:g} {w:g}x{h:g}"]
            f = [hexc(p) for p in n.get("fills", [])]; f = [c for c in f if c]
            if f and n["type"] != "TEXT": bits.append("fill " + ",".join(f))
            if n.get("cornerRadius"): bits.append(f"r{n['cornerRadius']:g}")
            s = [hexc(p) for p in n.get("strokes", [])]; s = [c for c in s if c]
            if s: bits.append(f"stroke {','.join(s)} {n.get('strokeWeight', 1):g}")
            if n.get("layoutMode"): bits.append(f"{n['layoutMode'][0]} gap{n.get('itemSpacing', 0):g} pad{n.get('paddingTop', 0):g},{n.get('paddingRight', 0):g},{n.get('paddingBottom', 0):g},{n.get('paddingLeft', 0):g}")
            if n["type"] == "TEXT":
                st = n.get("style", {})
                bits.append(f"{st.get('fontSize', 0):g}/{st.get('fontWeight', 0)} lh{st.get('lineHeightPx', 0):g} {','.join(c for c in (hexc(p) for p in n.get('fills', [])) if c)}")
                bits.append(json.dumps(n.get("characters", "")[:80], ensure_ascii=False))
            print(" ".join(bits))
        if lvl < depth:
            for c in n.get("children", []): walk(c, lvl + 1)

    walk(root, 0)

if __name__ == "__main__":
    main(sys.argv[1:])
