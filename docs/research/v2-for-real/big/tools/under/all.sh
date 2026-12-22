#!/bin/bash
# one build, then every group of groups.txt by itself, so that a group that is refused doesn't stop the rest: all.sh ["other script args" ...]. ONLY="Lid|Coffin" takes just the groups whose line matches
cd "$(dirname "$0")/.."; export STANDIN=${STANDIN-1} JT=$PWD/join; A=()
while IFS= read -r g; do A+=("teststand.py '$g' -v"); done < <(grep -E "${ONLY:-.}" under/groups.txt | cut -d'|' -f2)
LANE=${LANE:-under} THREADS=${THREADS:-5} MEM_GB=${MEM_GB:-8} ./mini-run.sh test under mini/out/un-all multi.py "${A[@]}" "$@" 2>&1
