#!/usr/bin/env bash
# Pass an HTTP origin serving the build that contains viewport-probe.patch.
set -euo pipefail
repo="$(cd "${1:?pass patched game checkout}" && pwd)"
url="${2:?pass URL of the patched build}"
mode="${3:-coarse-only}"
out="${4:-$(pwd)/vista-pairs-$mode}"
if [[ -e "$out" ]]; then echo "Use a clean output directory: $out" >&2; exit 2; fi
mkdir -p "$out"
out="$(cd "$out" && pwd)"
here="$(cd -- "$(dirname -- "$0")" && pwd)"
shift "$(( $# < 4 ? $# : 4 ))"
shots=("$@"); if [[ ${#shots[@]} == 0 ]]; then shots=('zone/hanging-village' 'v3/canyon'); fi
case "$mode" in
  coarse-only|flat) view=d ;;
  phone) view=p ;;
  *) echo "mode must be coarse-only, flat or phone" >&2; exit 2 ;;
esac
shot() {
  local label="$1"; shift
  mkdir "$out/$label"
  (cd "$repo"; MEDIA_CAMERAS="$out/$label/cameras.json" node tools/media/shoot.mjs --view "$view" --no-same-stage --url "$url" --workers 1 --out "$out/$label" "$@" "${shots[@]}")
}
shot original
shot trial --q "fronts=$mode"
node "$here/compare-captures.mjs" "$mode" "$out/original/cameras.json" "$out/trial/cameras.json" "${shots[@]}" > "$out/validated-pair.json"
