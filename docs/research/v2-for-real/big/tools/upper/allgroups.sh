#!/bin/bash
# allgroups.sh BUILD NAME : every group of groups.txt from the finished build in t/BUILD, one run each, answers in t/NAME.txt. WIND (1), LOAD (1) and FINE as set; ONLY="village gold" for some of them
cd "$(dirname "$0")"; o=t/$2.txt; : > "$o"; T=$PWD/..
cd "t/$1" && cp ../../groups.py ../../careful.py ../../teststand.py ../../wind.py . && cd ../..
while IFS='|' read -r n g; do [ -n "${ONLY:-}" ] && case " $ONLY " in *" $n "*) ;; *) continue ;; esac
  echo "### $n" >> "$o"; (cd "t/$1" && G="$g" WIND=${WIND:-1} COLLAPSE=$T/collapse FASTDIR=$T/collapse-fast VECLIB_MAXIMUM_THREADS=4 "$T/collapse/venv/bin/python" groups.py "$n" < /dev/null 2>&1) | grep -v "drawn in the same" | cut -c1-${W:-900} >> "$o"
done < groups.txt; echo DONE >> "$o"; grep "^###\|^VERDICT\|NOT PINS\|^     r\|rror\|DONE" "$o" | cut -c1-240
