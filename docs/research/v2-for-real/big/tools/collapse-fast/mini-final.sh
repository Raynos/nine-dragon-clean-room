#!/bin/bash
# on the second machine: the final comparison
cd "$(dirname "$0")/.."; O=mini/out/fast; export OLD=old3; j() { t=$1; shift; o=$1; shift; for k in 1 2 3; do THREADS=$t ./mini-run.sh test collapse-fast $O/$o "$@" > $O/$o.txt 2>&1; grep -q "COPY FAILED" $O/$o.txt || break; sleep 5; done; }
F="--quiet --again --times --report o.json"
j 4 f-new-blast stand blast in/frames-8x20-blast.json --at -12,5,-3 --radius 8 $F --state frames-8x20-blast.bin
j 4 f-new-rc stand check in/game-rc.json $F --state game-rc.bin
j 4 f-new-mega stand check in/game-mega.json $F --state game-mega.bin
j 4 f-real realcity.py lantern well prow dam 'u*' 'd*' all
ROUNDS=400 j 4 f-old-end refrun.py game-mega
j 4 f-new-end stand check in/game-mega.json $F --rounds 400 --state game-mega.bin
j 4 f-together stand check in/game-mega.json $F --together --state game-mega.bin
j 4 f-old4-blast refrun.py frames-8x20-blast
echo done > $O/f-done.txt
