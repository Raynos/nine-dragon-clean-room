#!/bin/bash
# every wall of streets, at normal and at double load:  LOADS="1 2" twice.sh ["groups+groups"]
cd "$(dirname "$0")/.."; W=${1:-$(cat under/walls.txt)}
for L in ${LOADS:-1 2}; do LOAD=$L N=${N:-3} LANE=under THREADS=5 ./mini-run.sh test under mini/out/un-w$L fast.py "$W" 2>&1 | cut -c1-${W_:-250}; done
