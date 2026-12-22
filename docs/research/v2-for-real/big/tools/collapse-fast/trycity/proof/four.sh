#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# four.sh : the Gauge and the Drum with the New Tower, at normal and double load, side by side on the mini
cd "$_ROOT" || exit 1
L="$_ROOT"/city/proof
timeout 200 ./mini-job test city gauge load=1 -v > "$_ROOT"/city/proof/t_gauge1.log 2>&1 &
timeout 200 ./mini-job test city gauge load=2 -v > "$_ROOT"/city/proof/t_gauge2.log 2>&1 &
timeout 200 ./mini-job test city drum load=1 -v > "$_ROOT"/city/proof/t_drum1.log 2>&1 &
timeout 200 ./mini-job test city drum load=2 -v > "$_ROOT"/city/proof/t_drum2.log 2>&1 &
wait
for f in gauge1 gauge2 drum1 drum2; do echo "## $f"; grep -v "near miss\|r 1 \|input err" "$L/t_$f.log" | cut -c1-${W:-230} | tail -${N:-8}; done
