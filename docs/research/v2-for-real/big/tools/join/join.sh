#!/bin/bash
# Join the three parts as they stand now into one city. JOIN_DIR says where (default ../mini/join).
H=$(cd "$(dirname "$0")" && pwd -P); export VECLIB_MAXIMUM_THREADS=4 OMP_NUM_THREADS=4 PYTHONDONTWRITEBYTECODE=1
exec "$H/../collapse/venv/bin/python" "$H/join.py" "$@"
