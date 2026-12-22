#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# build a copy in t/st2 and run st2.py there
W="$_ROOT"/upper; mkdir -p $W/t/st2; cd $W; python3 join.py; cp $W/*.py $W/t/st2/; [ -e $W/t/st2/proof ] || ln -s $W/proof $W/t/st2/proof; cd $W/t/st2; export PYTHONDONTWRITEBYTECODE=1
CITY=band,upper OPENBLAS_NUM_THREADS=1 python3 scene.py > scene.log 2>&1; ../../../collapse/venv/bin/python st2.py
