#!/usr/bin/env bash
# Baseline and replacement both go through the game's RoomCard -> thing() -> Shape.
set -euo pipefail
src="$(cd "${1:?pass the pinned Nine Dragon City checkout}" && pwd)"
test "$(git -C "$src" rev-parse HEAD)" = "049726043ac62e634b1e81867733ae8253763554"
here="$(cd -- "$(dirname -- "$0")" && pwd)"
out="${2:-$(pwd)/west-market-replay}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cp "$here/check.mjs" "$here/compare.mjs" "$work/"
mkdir -p "$work/overlay/src/districts/west-market" "$work/overlay/src/zone/rooms"
git -C "$src" show HEAD:src/districts/west-market/indoors.ts > "$work/overlay/src/districts/west-market/indoors.ts"
patch -d "$work/overlay" -p1 < "$here/west-market-darkroom.patch"
REFIT=0 node --experimental-transform-types "$work/check.mjs" "$src" "$out/baseline"
REFIT=1 node --experimental-transform-types "$work/check.mjs" "$src" "$out/after"
REFIT=1 node --experimental-transform-types "$work/check.mjs" "$src" "$out/replay"
node "$work/compare.mjs" "$out/baseline" "$out/after" "$out/replay"
cmp "$out/after/line-6.json" "$out/replay/line-6.json"
cmp "$out/after/line-7.json" "$out/replay/line-7.json"
