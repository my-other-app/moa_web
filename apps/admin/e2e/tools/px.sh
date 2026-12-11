#!/bin/sh
# Measure captures against their Figma refs, with the approved masks.
#
#   sh e2e/tools/px.sh '<frame regex>' [extra pixel_compare args, e.g. --pills]
#
# For every frame in e2e/pixel-frames.json matching the regex, and each theme
# whose capture exists in $PX_OUT (default /tmp/admin-px), runs pixel_compare.py
# --edges with that capture's masks from pixel_masks.txt (lines
# "<frame>-<theme> x0,y0,x1,y1 reason"). Uses the pyenv 3.11 python by path:
# plain python3 on this machine prints nothing and exits 0.
PY="${PX_PY:-$HOME/.pyenv/versions/3.11.11/bin/python3}"
D="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${PX_OUT:-/tmp/admin-px}"
RE="${1:-.}"
[ $# -gt 0 ] && shift
"$PY" -I -c 'import json,sys,re
for f in json.load(open(sys.argv[1]))["frames"]:
  if re.search(sys.argv[2], f["name"]): print(f["name"])' "$D/pixel-frames.json" "$RE" | while read -r name; do
  for theme in light dark; do
    cap="$OUT/$name-$theme.png"; ref="$D/figma-refs/$name-$theme.png"
    [ -f "$cap" ] && [ -f "$ref" ] || continue
    masks=$(awk -v k="$name-$theme" '$1 == k { printf " --mask %s", $2 }' "$D/tools/pixel_masks.txt")
    # shellcheck disable=SC2086
    printf '%-28s %s\n' "$name-$theme" "$("$PY" -I "$D/tools/pixel_compare.py" "$ref" "$cap" --edges $masks "$@")"
  done
done
