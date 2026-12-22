#!/bin/bash
# dev.sh PARTS [script.py arguments]: a quick build in t/dev, one thread, no picture, then any script there. PARTS "" builds all of mine
W=$(cd "$(dirname "$0")" && pwd -P); D=$W/t/${DEV:-dev}; mkdir -p "$D"; cd "$W" && python3 join.py > /dev/null; cp *.py "$D"/; [ -e "$D"/tester ] || ln -s "$W"/tester "$D"/tester; [ -e "$D"/proof ] || ln -s "$W"/proof "$D"/proof
python3 needs.py "$D" || exit 1; rm -f "$D"/pieces.json "$D"/fixed.json      # no old city left behind to be tested by mistake
cd "$D"; export PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=2 VECLIB_MAXIMUM_THREADS=2 PATH="$W/../collapse/venv/bin:$PATH"
UP=$1 CITY=${CITY:-band,upper} python3 scene.py > scene.log 2>&1 || { tail -5 scene.log; exit 1; }; shift; [ $# -gt 0 ] && python3 "$@" || tail -1 scene.log
