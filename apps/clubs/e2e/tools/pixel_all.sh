#!/bin/bash
# Captures every Figma-mapped frame (or those matching $1) and compares both themes.
# Needs `npm run dev` on :3002. Masks: e2e/tools/pixel_masks.txt ("<frame> <theme|both> x0,y0,x1,y1 ...").
set -u
E=$(cd "$(dirname "$0")/.." && pwd); OUT=${PX_OUT:-/tmp/dc-px}; mkdir -p "$OUT"
PY=${PY:-/usr/bin/python3}  # needs Pillow; -E (not -I) so a user-site Pillow loads
(cd "$E/.." && PX_OUT="$OUT" PX_ONLY="${1:-}" DC_BASE_URL=${DC_BASE_URL:-http://localhost:3002} npx playwright test e2e/pixel.spec.ts --reporter=dot >/dev/null 2>&1)
for f in "$OUT"/[A-Z][0-9]*-light.png "$OUT"/[A-Z][0-9]*-dark.png; do
  b=$(basename "$f" .png); name=${b%-*}; theme=${b##*-}
  [ -f "$E/figma-refs/$b.png" ] || continue
  masks=$(awk -v n="$name" -v t="$theme" '$1==n && ($2==t || $2=="both") { for (i=3;i<=NF;i++) printf "--mask %s ", $i }' "$E/tools/pixel_masks.txt" 2>/dev/null)
  printf "%-28s %-5s " "$name" "$theme"; $PY -E "$E/tools/pixel_compare.py" "$E/figma-refs/$b.png" "$f" $masks ${PX_EDGES:+--edges} | cut -c1-140
done
