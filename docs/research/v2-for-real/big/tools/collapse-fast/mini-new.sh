#!/bin/bash
# on the second machine: the new tool on the three big cities, one turn of its lock each
cd "$(dirname "$0")/.."; V=${1:-plain}; shift; export THREADS=4; F="--quiet --again --times"
O=mini/out/fast; ./mini-run.sh test collapse-fast $O/new-$V-blast stand blast in/frames-8x20-blast.json --at -12,5,-3 --radius 8 $F --state frames-8x20-blast.bin "$@" | tail -4
./mini-run.sh test collapse-fast $O/new-$V-rc stand check in/game-rc.json $F --state game-rc.bin "$@" | tail -4
./mini-run.sh test collapse-fast $O/new-$V-mega stand check in/game-mega.json $F --state game-mega.bin "$@" | tail -4
