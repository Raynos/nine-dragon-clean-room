#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# all my heavy work in one turn of the queue: job.sh "cams..." "test parts..."  (the city is rebuilt first if the layout changed)
cd "$_ROOT"/under/w; export PYTHONDONTWRITEBYTECODE=1 IN_GENTLE=1
date > job.log
if [ -n "$(find . -maxdepth 1 -name "*.py" -newer pieces.json 2>/dev/null)" ] || [ ! -f pieces.json ]; then python3 scene.py >> job.log 2>&1 || { echo BUILD FAILED >> job.log; exit 1; }; fi
[ -n "$1" ] && python3 cams.py $1 > cams.log 2>&1 && python3 sheet.py sheet.jpg $1
[ -n "$2" ] && ../../collapse/venv/bin/python trial.py $2 > trial.log 2>&1
date >> job.log
