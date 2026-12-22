#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# tests, one group after another: try.sh "group+group+..."
cd "$_ROOT"/under/w; export PYTHONDONTWRITEBYTECODE=1
date > try.log; ../../collapse/venv/bin/python teststand.py "$1" $2 $3 $4 >> try.log 2>&1; date >> try.log
