#!/bin/bash
# on the second machine: why the whole city differs, and where both tools end
cd "$(dirname "$0")/.."; export OLD=old3; F="--again --times --threads 4"
./mini-run.sh test collapse-fast mini/out/fast/together-mega stand check in/game-mega.json $F --quiet --together --state game-mega.bin | tail -4
./mini-run.sh test collapse-fast mini/out/fast/end-new-mega stand check in/game-mega.json $F --rounds 400 --state game-mega.bin 2>&1 | tail -4
ROUNDS=400 ./mini-run.sh test collapse-fast mini/out/fast/end-old-mega refrun.py game-mega | tail -3
