#!/usr/bin/env bash
set -euo pipefail
src="$(cd "${1:?pass the pinned City 2 checkout}" && pwd)"
test "$(git -C "$src" rev-parse HEAD)" = "049726043ac62e634b1e81867733ae8253763554"
here="$(cd -- "$(dirname -- "$0")" && pwd)"
out="${2:-$(pwd)/well-ice-replay}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cp "$here/validate.mjs" "$here/compare.mjs" "$work/"
mkdir -p "$work/overlay/src/districts/the-well"
git -C "$src" show HEAD:src/districts/the-well/rooms-open.ts > "$work/overlay/src/districts/the-well/rooms-open.ts"
patch -d "$work/overlay" -p1 < "$here/well-ice.patch"
REFIT=0 node --experimental-transform-types "$work/validate.mjs" "$src" "$out/baseline"
REFIT=1 node --experimental-transform-types "$work/validate.mjs" "$src" "$out/after"
REFIT=1 node --experimental-transform-types "$work/validate.mjs" "$src" "$out/replay"
node "$work/compare.mjs" "$out/baseline" "$out/after" "$out/replay" > "$out/verification.json"
cmp "$out/after/counter.json" "$out/replay/counter.json"
