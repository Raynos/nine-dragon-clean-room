#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# loc.sh "part load=2" "part load=1" ... : rebuild the light data and test those parts here, short output
cd "$_ROOT"/city || exit 1
[ -n "$NOBUILD" ] || { python3 sight.py | grep -i -m1 "error"; cp pieces.json fixed.json proof/sk/; }
export PIECES=$PWD/proof/sk
for j in "$@"; do ../gentle-test timeout 90 ../collapse/venv/bin/python teststand.py $j -v 2>&1 | grep -E "^==|fell|fallen|over the|r 0 " | awk '/ r 0 /{if(n++>3)next}{print}' | cut -c1-250; done
