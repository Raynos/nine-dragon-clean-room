#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# last.sh : the last test of each part, one line of result for each, into last.log
cd "$_ROOT"/city || exit 1
export PIECES=$PWD/proof/sk
run(){ echo "## $*"; ../gentle-test timeout 60 ../collapse/venv/bin/python teststand.py "$@" 2>&1 | grep -E "fell|fallen|over the|rror" | sed 's/input errors.*//' | cut -c1-230; }
{ for p in drum gauge lantern well arch; do run $p load=2; done
  for w in 1.25 1.5 2 3; do run drum wind=$w; done
  for p in drum gauge lantern well arch; do run $p; done
  for p in prow rail dam roads land; do run $p; done; echo done; } > "$_ROOT"/city/proof/last.log 2>&1
