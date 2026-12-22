#!/bin/bash
# Join the three parts as they stand now into one city. JOIN_DIR says where (default ../mini/join).
H=$(cd "$(dirname "$0")" && pwd -P); export VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=4 PYTHONDONTWRITEBYTECODE=1
"$H/../collapse/venv/bin/python" "$H/join.py" "$@"; c=$?
# a finished city takes a fifth of the room once its large files are packed; every tool reads them as before
if [ $c = 0 ] && [ -n "$JOIN_DIR" ]; then PACK_QUIET=0 python3 "$H/../../../../../../tools/ship/pack.py" "$JOIN_DIR"; fi
exit $c
