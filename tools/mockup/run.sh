#!/bin/bash
# Paint mockups of the NEW Nine Dragon City with the codex CLI's image tool.
#
#   tools/mockup/run.sh <view>-<p|l> [more...]      e.g. up-a-canyon-p
#   tools/mockup/run.sh all [--jobs 8]               every view, both shapes
#
# A view is tools/mockup/views/<view>.txt: line 1 "source: <zone still>",
# the rest describes the view. The source still (docs/media/zone/<still>-p.jpg
# or -l.jpg: the current build, with its touch HUD) is attached as a hint for
# the hero and the HUD; the world itself is painted from brief.txt, which
# carries the new zone description (ZONE-DESCRIPTION.md). Output:
# docs/mockups/<view>-<p|l>.jpg at the size the model painted (no crop).
# One image takes about four minutes. Scratch, with each codex log, goes under
# $MOCKUP_SCRATCH (default: a temp directory).
#
# Always look at each result before using it.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$(dirname "$HERE")")"
OUT="$ROOT/docs/mockups"
MEDIA="$ROOT/docs/media/zone"
JOBS=8
WANT=()
while [ $# -gt 0 ]; do
  case "$1" in
    --jobs) JOBS="$2"; shift 2 ;;
    -h|--help) sed -n '2,15p' "$0"; exit 0 ;;
    *) WANT+=("$1"); shift ;;
  esac
done
if [ ${#WANT[@]} -eq 0 ]; then sed -n '2,15p' "$0"; exit 1; fi
SCRATCH="${MOCKUP_SCRATCH:-${TMPDIR:-/tmp}/nine-dragon-mockup}"
mkdir -p "$OUT" "$SCRATCH"

if [ "${WANT[0]}" = "all" ]; then
  for v in "$HERE"/views/*.txt; do
    n="$(basename "$v" .txt)"; echo "$n-p"; echo "$n-l"
  done | xargs -P "$JOBS" -n 1 "$0"
  exit $?
fi

fail=0
for job in "${WANT[@]}"; do
  view="${job%-?}"; shape="${job##*-}"
  spec="$HERE/views/$view.txt"
  if [ ! -f "$spec" ]; then echo "no view: $spec" >&2; fail=1; continue; fi
  still="$(sed -n '1s/^source: *//p' "$spec")"
  src="$MEDIA/$still-$shape.jpg"
  if [ ! -f "$src" ]; then echo "no source still: $src" >&2; fail=1; continue; fi
  case "$shape" in p) shapeword="portrait" ;; l) shapeword="landscape" ;; *) echo "bad shape: $job" >&2; fail=1; continue ;; esac
  dir="$SCRATCH/$job.$$"
  mkdir -p "$dir"
  sips -s format png "$src" --out "$dir/source.png" >/dev/null
  python3 - "$HERE/brief.txt" "$spec" "$shapeword" > "$dir/prompt.txt" <<'EOF'
import sys
brief = open(sys.argv[1]).read()
view = open(sys.argv[2]).read().split('\n', 1)[1].strip()
sys.stdout.write(brief.replace('{SHAPE}', sys.argv[3]).replace('{VIEW}', view))
EOF
  codex exec --skip-git-repo-check -s workspace-write -C "$dir" -i "$dir/source.png" - < "$dir/prompt.txt" > "$dir/codex.log" 2>&1
  if [ ! -f "$dir/mockup.png" ]; then echo "FAILED $job (no mockup.png; see $dir/codex.log)" >&2; fail=1; continue; fi
  sips -s format jpeg -s formatOptions 85 "$dir/mockup.png" --out "$OUT/$job.jpg" >/dev/null
  dims="$(sips -g pixelWidth -g pixelHeight "$OUT/$job.jpg" | awk '/pixel/ { printf "%s ", $2 }')"
  echo "$OUT/$job.jpg  ($dims)"
done
exit $fail
