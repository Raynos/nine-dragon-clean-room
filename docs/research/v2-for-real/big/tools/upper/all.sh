#!/bin/bash
# ./all.sh OUT [names from groups.txt, or nothing for all] -- [load=2] [crowd=x+]: every upper group through careful.py, in the fenced machine
cd "$(dirname "$0")/.."; out=$1; shift; want=(); while [ $# -gt 0 ] && [ "$1" != "--" ]; do want+=("$1"); shift; done; shift
g=(); while IFS='|' read -r n list; do if [ ${#want[@]} -eq 0 ] || [[ " ${want[*]} " == *" $n "* ]]; then g+=("$list"); fi; done < upper/groups.txt
FASTDIR=$PWD/collapse-fast LANE=upper THREADS=5 ./mini-run.sh test upper "$out" careful.py "${g[@]}" "$@"
