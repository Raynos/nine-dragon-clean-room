#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# test.sh "parts to build" "group list" [more group lists]: a build of its own in t/, so that pictures and tests never write over each other
# SOLID=1 puts solid rock under the bridge's deck, so that what stands on it is tested without the arch
W="$_ROOT"/upper; T=$W/t/$$; mkdir -p $T; cp $W/*.py $T/; ln -s $W/tester $T/tester; ln -s $W/look $T/look; ln -s $W/proof $T/proof; cd $T; export PYTHONDONTWRITEBYTECODE=1
UP=$1 CITY=${CITY:-band,upper} OPENBLAS_NUM_THREADS=1 python3 scene.py > scene.log 2>&1 || { tail -5 scene.log; exit 1; }
rm -f prims.npy; shift; "$_ROOT"/collapse/venv/bin/python mytest.py "$@"; rm -rf $T
