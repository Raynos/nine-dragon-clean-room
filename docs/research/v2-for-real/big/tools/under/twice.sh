#!/bin/bash
# every part of the under city, one after another, in the repaired tester with the one wind (city/wind.py). Only this one decides:
#   LOADS="1 2" twice.sh ["groups+groups"]     without groups it runs every line of groups.txt and keeps the answers in under/results/
#   QUICK=1 FINE=.6 twice.sh "d.hum*"          a first look with the fast tester. It decides nothing
export STANDIN=${STANDIN-1}; cd "$(dirname "$0")/.."; W=${1:-$(cut -d'|' -f2 under/groups.txt | paste -sd+ -)}; mkdir -p under/results
for L in ${LOADS:-1}; do
  if [ -n "${1:-}${QUICK:-}" ]; then O=/dev/null; else O=under/results/load$L.txt; fi
  if [ -n "${QUICK:-}" ]; then LOAD=$L N=${N:-3} LANE=${LANE:-under} THREADS=5 python3 under/capped.py ./mini-run.sh test under mini/out/un-w$L fast.py "$W" 2>&1 | cut -c1-${W_:-250} | tee "$O"
  else LOAD=$L LANE=${LANE:-under} THREADS=5 python3 under/capped.py ./mini-run.sh test under mini/out/${OUT_:-un-j}$L teststand.py "$W" -v 2>&1 | cut -c1-${W_:-330} | tee "$O"; fi
done
