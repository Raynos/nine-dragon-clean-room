#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# runtall.sh LETTERS LOAD: build a copy in t/tall and test groups there
W="$_ROOT"/upper; mkdir -p $W/t/tall; cd $W; python3 join.py; cp $W/*.py $W/t/tall/; [ -e $W/t/tall/proof ] || ln -s $W/proof $W/t/tall/proof; cd $W/t/tall; export PYTHONDONTWRITEBYTECODE=1
CITY=band,upper OPENBLAS_NUM_THREADS=1 python3 scene.py > scene.log 2>&1; for l in $2; do ../../../collapse/venv/bin/python tall.py $1 $l; done
