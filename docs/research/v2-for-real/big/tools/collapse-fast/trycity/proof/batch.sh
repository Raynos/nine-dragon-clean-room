#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# batch.sh file.py case case ...   one turn of the test queue: the Drum with the New Tower on it. Writes batch.log
cd "$_ROOT"/city/proof; export VECLIB_MAXIMUM_THREADS=2
f=$1; shift; rm -f batch.log
for c in "$@"; do timeout 240 ../../collapse/venv/bin/python "$f" "$c" full >> batch.log 2>&1; done
