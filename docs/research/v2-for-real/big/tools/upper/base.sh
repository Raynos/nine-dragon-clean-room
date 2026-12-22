#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# base.sh "parts": a build kept in t/base for studies
cd "$_ROOT"/upper; python3 join.py; cp *.py t/base/; [ -e t/base/tester ] || ln -s "$PWD/tester" t/base/tester; [ -e t/base/proof ] || ln -s "$PWD/proof" t/base/proof; cd t/base; export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
UP=$1 CITY=band,upper nice python3 scene.py 2>&1 | tail -1
