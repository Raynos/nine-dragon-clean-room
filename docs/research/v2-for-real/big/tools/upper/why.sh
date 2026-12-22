#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
W="$_ROOT"/upper; T=$W/t/why$$; mkdir -p $T; cp $W/*.py $T/; ln -s $W/tester $T/tester; cd $T; export PYTHONDONTWRITEBYTECODE=1
UP=none CITY=band,upper OPENBLAS_NUM_THREADS=1 python3 scene.py > scene.log 2>&1 || { tail -5 scene.log; exit 1; }
P=$W/../collapse/venv/bin/python; $P archwhy.py; $P archwhy.py $W/../city/proof/tester2 ; rm -rf $T
