#!/bin/bash
# on the second machine: the present tool on the same three, one turn each
cd "$(dirname "$0")/.."; export OLD=old3
for n in frames-8x20-blast game-rc game-mega; do ./mini-run.sh test collapse-fast mini/out/fast/old-$n refrun.py $n | tail -3; done
