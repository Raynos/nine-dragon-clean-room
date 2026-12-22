#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# small.sh "parts" "cams": build only those parts of mine on the skeleton, and draw small pictures (run it through gentle-pic)
cd "$_ROOT"/upper; export PYTHONDONTWRITEBYTECODE=1 IN_GENTLE=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python3 join.py && UP=$1 CITY=${CITY:-band,upper} python3 scene.py > scene.log 2>&1 || { tail -5 scene.log; exit 1; }
tail -1 scene.log; [ -n "$2" ] && python3 mycams.py $2 > cams.log 2>&1 && python3 sheet.py sheet.jpg $2; tail -3 cams.log
