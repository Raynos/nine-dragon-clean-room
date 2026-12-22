#!/bin/bash
# allgroups.sh BUILD NAME : every group of groups.txt from the finished build in t/BUILD, one run each, answers in t/NAME.txt. COLLAPSE: the folder of the tester agreed on, if it isn't the one in the tree. WIND (1), LOAD (1) and FINE as set; ONLY="village gold" for some of them
cd "$(dirname "$0")"; o=t/$2.txt; : > "$o"; T=$PWD/..; REPO=$(git rev-parse --show-toplevel)
cd "t/$1" && cp ../../groups.py ../../careful.py ../../teststand.py ../../wind.py . && cd ../..
while IFS='|' read -r n g; do [ -n "${ONLY:-}" ] && case " $ONLY " in *" $n "*) ;; *) continue ;; esac
  case $n in cliff*|walks|walls) gb=7 ;; village) gb=6 ;; new|white|bridge|arch|rich|ways|links) gb=4 ;; *) gb=2 ;; esac      # one place in the machine's memory line for each group
  until [ -s "t/$1/pieces.json" ]; do sleep 5; done; echo "### $n" >> "$o"; (cd "t/$1" && G="$g" WIND=${WIND:-1} COLLAPSE=${COLLAPSE:-$T/collapse} FASTDIR=$T/collapse-fast VECLIB_MAXIMUM_THREADS=1 python3 "$REPO/tools/ship/room.py" run --gb $gb --kind strength --what "${PRE}upper: $n" -- "$T/collapse/venv/bin/python" groups.py "$n" < /dev/null 2>&1) | grep -v "drawn in the same" | cut -c1-${W:-900} >> "$o"
done < groups.txt; echo DONE >> "$o"; grep "^###\|^VERDICT\|NOT PINS\|^     r\|rror\|DONE" "$o" | cut -c1-240
