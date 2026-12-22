#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# build only (one thread, no picture) in a folder of its own, then the piece check
W="$_ROOT"/upper; cd $W; python3 join.py; mkdir -p dry; cp *.py dry/; cd dry; export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
UP=$1 CITY=${CITY:-band,upper} nice python3 scene.py 2>&1 | tail -8; nice python3 check.py upper
