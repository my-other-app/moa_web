"""Dump a Figma frame's node tree (positions relative to the frame, auto-layout, type, fills).

Usage: ~/.pyenv/versions/3.11.11/bin/python3 -I figdump.py NODE_ID [--depth N] [--json OUT.json] [--from saved.json]
Reads the token from ~/.config/moa/figma.token at run time (never printed). File: HWxdE3fIrxxKkVdZvjIqLF.
Each line: indent name [TYPE] x,y wxh  layout(pad t/r/b/l gap)  text(size/weight/lh 'chars')  fill/stroke.
"""
import json, os, sys, urllib.request

FILE = "HWxdE3fIrxxKkVdZvjIqLF"

def fetch(node):
    tok = open(os.path.expanduser("~/.config/moa/figma.token")).read().strip()
    req = urllib.request.Request(f"https://api.figma.com/v1/files/{FILE}/nodes?ids={node}&geometry=paths", headers={"X-Figma-Token": tok})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)["nodes"][node]["document"]

def hexc(p):
    if p.get("type") != "SOLID" or p.get("visible") is False: return p.get("type", "?").lower()
    c = p["color"]; a = p.get("opacity", 1) * c.get("a", 1)
    s = "#%02x%02x%02x" % tuple(round(c[k] * 255) for k in "rgb")
    return s + (f"@{a:.2f}" if a < 1 else "")

def walk(n, ox, oy, d, maxd, out):
    b = n.get("absoluteBoundingBox") or {}
    x, y = round(b.get("x", 0) - ox), round(b.get("y", 0) - oy)
    bits = [f"{'  ' * d}{n.get('name')} [{n['type']}] {x},{y} {round(b.get('width', 0))}x{round(b.get('height', 0))}"]
    if n.get("visible") is False: bits.append("HIDDEN")
    if n.get("layoutMode") and n["layoutMode"] != "NONE":
        bits.append(f"{n['layoutMode'][0]} pad {n.get('paddingTop',0)}/{n.get('paddingRight',0)}/{n.get('paddingBottom',0)}/{n.get('paddingLeft',0)} gap {n.get('itemSpacing',0)}")
    if n.get("cornerRadius"): bits.append(f"r{n['cornerRadius']}")
    if n["type"] == "TEXT":
        st = n.get("style", {})
        bits.append(f"{st.get('fontFamily','')} {st.get('fontSize')}/{st.get('fontWeight')}/lh{round(st.get('lineHeightPx',0),1)} ls{round(st.get('letterSpacing',0),2)} '{n.get('characters','')[:80]}'")
    fills = [hexc(p) for p in n.get("fills", []) if p.get("visible", True)]
    if fills: bits.append("fill " + ",".join(fills))
    strokes = [hexc(p) for p in n.get("strokes", []) if p.get("visible", True)]
    if strokes: bits.append(f"stroke {','.join(strokes)} w{n.get('strokeWeight')} {n.get('strokeAlign','')}")
    out.append("  ".join(bits))
    if d < maxd:
        for c in n.get("children", []): walk(c, ox, oy, d + 1, maxd, out)

def main(a):
    node = a[0]
    maxd = int(a[a.index("--depth") + 1]) if "--depth" in a else 99
    doc = json.load(open(a[a.index("--from") + 1])) if "--from" in a else fetch(node)
    if "--json" in a: json.dump(doc, open(a[a.index("--json") + 1], "w"))
    b = doc["absoluteBoundingBox"]; out = []
    walk(doc, b["x"], b["y"], 0, maxd, out)
    print("\n".join(out))

if __name__ == "__main__":
    main(sys.argv[1:])
