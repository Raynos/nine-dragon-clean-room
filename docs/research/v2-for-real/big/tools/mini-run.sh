#!/bin/bash
# Draw or test the city on this machine. One picture job and one test job at a time; more wait their turn.
#   mini-run.sh pic  FOLDER OUT camera [camera...]          PX=1600 SPP=16 for a bigger, cleaner picture
#   mini-run.sh test FOLDER OUT part[,part] [-v] [--blast x,y,z,r]
#   mini-run.sh test FOLDER OUT script.py [arguments]       any test script in that folder
#   mini-run.sh test collapse-fast OUT stand check in/case-arch-stands.json
# FOLDER is city, upper, under/w, city/proof, under/tests, collapse ... OUT gets the pictures or answers and log.txt.
# LANE=name gives a lane its own queue, so lanes do not wait for each other: use THREADS=5 with it.
# THREADS=1..12 (12 if unset). UP and CITY mean what they mean to city.py. The job works on a copy, never in FOLDER.
# On the build Mac a job first waits until it fits into memory beside the others (tools/ship/room.py): it asks for 4 GB, a
# picture for 3, NEED_GB= for another number. ROOM_KIND=whole for a run on the whole city: that goes first.
# NEED_GB=1.5 or less is a small test: it may go in beside the whole city's run, and is ended above 2 GB.
# MEM_GB=14 is the most memory a job may take, all it starts together. Above it the job says "stopped at N GB" and ends with 99.
set -u -o pipefail
R=$(cd "$(dirname "$0")" && pwd -P); M=$R/mini; PY=$R/collapse/venv/bin/python; CAP=$R/cap.h; [ -f "$CAP" ] || CAP=$M/cap.h
use() { sed -n '2,13s/^# \{0,1\}//p' "$0"; exit 2; }
[ $# -ge 4 ] || use
kind=$1; lane=${2%/}; case $kind in pic|test) ;; *) use ;; esac
case "$lane" in ''|/*|*..*|mini*) echo "FOLDER is a folder inside $R"; exit 2 ;; esac
[ -d "$R/$lane" ] || { echo "no folder $lane in $R"; exit 2; }
[ -x "$PY" ] || { echo "no Python here: run setup.sh, or see MINI.md"; exit 2; }
if [ -z "${MINI_LOCKED:-}" ]; then
  mkdir -p "$3" "$M/work" "$M/bin" "$M/cache" || exit 2; out=$(cd "$3" && pwd -P); shift 3
  MINI_LOCKED=1 exec lockf -k "$M/$kind-${LANE:-any}.lock" /bin/bash "$R/mini-run.sh" "$kind" "$lane" "$out" "$@"
fi
out=$3; shift 3; T=${THREADS:-12}; case $T in [1-9]|1[0-2]) ;; *) T=12 ;; esac
export MINI_THREADS=$T LOOK_THREADS=$T OMP_NUM_THREADS=$T OPENBLAS_NUM_THREADS=$T
export VECLIB_MAXIMUM_THREADS=1      # with more, Apple's solver gives other last digits from run to run
export PYTHONDONTWRITEBYTECODE=1 IN_GENTLE=1 PATH=$(dirname "$PY"):$PATH
[ "$lane" = upper ] && export CITY=${CITY:-band,upper}      # what upper/small.sh and upper/test.sh do
limit=${MEM_GB:-14}; small=
[ $kind = test ] && awk -v n="${NEED_GB:-0}" 'BEGIN { exit !(n+0 > 0 && n+0 <= 1.5) }' && { small=--small; limit=2; }
L=${ROOM_PY:-$R/../../../../../tools/ship/room.py}
if [ -z "${ROOM_PLACE:-}" ] && [ -f "$L" ]; then
  G=$([ $kind = pic ] && echo 3 || echo 4); most=${MEM_GB:-14}; [ "${most%%.*}" -gt 14 ] && G=$most      # (a lower limit is no need)
  K=$([ $kind = pic ] && echo pages || echo strength); case "$*" in *causes.py*) K=whole ;; esac
  /usr/bin/python3 -I "$L" take $small --with-starter --pid $$ --gb "${NEED_GB:-$G}" --kind "${ROOM_KIND:-$K}" --what "$kind $lane $(for w in "$@"; do printf '%s ' "${w##*/}"; done)"
  case $? in 0) ;; 3) exit 130 ;; *) echo "the line for memory did not answer: going on without it" ;; esac
  export ROOM_PLACE=$$
fi
J=$(mktemp -d "$M/work/$kind.XXXXXX") || exit 1; watch=; trap 'kill $watch 2>/dev/null; rm -rf "$J"' EXIT; trap 'exit 130' INT TERM; log=$out/log.txt; start=$SECONDS
say() { echo "$*" | tee -a "$log"; }
stopped() { [ ! -f "$J/.stopped" ] || {
  [ -z "$small" ] || { say "stopped at $(cat "$J/.stopped") GB while $1: it said it needs $NEED_GB GB (NEED_GB=), and such a small run may not go over 2. This is not a result. Start it again with what it needs, NEED_GB=4 for example"; exit 99; }
  say "stopped at $(cat "$J/.stopped") GB while $1 (limit ${MEM_GB:-14}, MEM_GB=): this is not a result. It may be an honest run: ask for MEM_GB=24"; exit 99; }; }
echo "$(date '+%F %T') $kind $lane $* (up to $T threads)" > "$log"
"$PY" -I "$R/mini-watch.py" $$ "$limit" "$J" > /dev/null 2>> "$log" & watch=$!; disown $watch

# a copy to work in, with the paths written in the scripts pointed at it. Old pictures stay behind, so none can pass for a new one
top=${lane%%/*}; skip=(--exclude venv --exclude __pycache__ --exclude 'light_*.bin' --exclude '_*.bin' --exclude '*.ppm' --exclude '/collapse/out/*')
[ $kind = pic ] && skip+=(--exclude '*.jpg')
for d in $(printf '%s\n' "$top" collapse | sort -u); do rsync -a "${skip[@]}" "$R/$d" "$J/" || { say "COPY FAILED"; exit 1; }; done
grep -rlF --include='*.py' --include='*.mjs' --include='*.sh' "$R" "$J" | while IFS= read -r f; do sed -i '' "s#$R#$J#g" "$f"; done

touch "$J/.city-root"; mkdir -p "$J/collapse/out"      # scripts that look for their own root must find the copy, not the folder it came from

# C programs, built here once for each version of their source
made() { # made SOURCE COMMAND... : prints the kept program, building it if this source is new
  local src=$1 k; shift; k=$M/bin/$(cat "$src" "$CAP" "$R/mini-run.sh" | shasum | cut -c1-16)
  [ -f "$k" ] || { "$@" -o "$k.$$" >> "$log" 2>&1 && mv "$k.$$" "$k"; } || { say "C BUILD FAILED: ${src#"$J"/}"; return 1; }
  echo "$k"
}
W=$J/$lane; cd "$W" || exit 1
if [ $kind = pic ]; then
  [ -f look.c ] && [ -f cams.py ] || { say "$lane has no look.c and cams.py, so it cannot draw"; exit 1; }
  sed -i '' 's/static void APPLY4(/static void APPLY4_as_written(/' look.c
  b=$(made look.c clang -O3 -mcpu=native -include "$CAP" -Wno-unused-function look.c) || { echo "$b"; exit 1; }
  cp -f "$b" look
else
  while IFS= read -r c; do
    b=$(made "$c" clang -O3 -march=native -ffp-contract=fast -shared -fPIC -include "$CAP" "$c" -framework Accelerate) || { echo "$b"; exit 1; }
    cp -f "$b" "${c%.c}.dylib"; touch "${c%.c}.dylib"
  done < <(find "$J" -name fast.c)
  if [ "$top" = collapse-fast ]; then
    cat "$J"/collapse-fast/src/* > "$J/all-src"
    b=$(made "$J/all-src" clang++ -std=c++17 -O3 -mcpu=native -DACCELERATE_NEW_LAPACK "$J/collapse-fast/src/main.cpp" -framework Accelerate) || { echo "$b"; exit 1; }
    cp -f "$b" "$J/collapse-fast/stand"
  fi
fi

# the city's data, always made afresh from its source, so it can never be out of step
if [ -f scene.py ]; then
  s=$SECONDS; { [ ! -f join.py ] || python3 join.py; } >> "$log" 2>&1 && python3 scene.py >> "$log" 2>&1 || { stopped building; tail -5 "$log"; say "CITY BUILD FAILED"; exit 1; }
  say "city built in $((SECONDS-s)) s"
fi

s=$SECONDS; touch "$J/.start"
if [ $kind = pic ]; then
  python3 - "$out" "$@" <<'P' 2>&1 | tee -a "$log"
import sys, os, shutil, numpy as np
sys.path.insert(0, os.getcwd())
from PIL import Image
try: import mycams as cams
except ModuleNotFoundError as e:
    if e.name != 'mycams': raise
    import cams
from shot import shoot
out, bad = sys.argv[1], 0
for k in sys.argv[2:]:
    if k not in cams.J: print('no camera', k, '- there are:', *cams.J); bad = 1; continue
    f = k+'.jpg'
    if 'PX' in os.environ or 'SPP' in os.environ:
        e, l, fov, mode, kw, w, h = cams.J[k]; q = int(os.environ.get('PX', 640)); shoot(f, e, l, fov, mode, q, q*h//w, int(os.environ.get('SPP', 4)), 3 if q >= 1600 else 2, **kw)
    else: cams.go(k)
    a = np.asarray(Image.open(f).convert('L'), float); shutil.copy(f, out)
    print(f'{out}/{f} {a.shape[1]} x {a.shape[0]}, brightness {a.mean():.0f} of 255' + ('  LOOKS EMPTY' if a.std() < 4 else ''))
sys.exit(bad)
P
else
  case $1 in
    *.py) python3 "$@" ;;
    stand) shift; HOME=$M/cache ./stand "$@" --threads "$T" --foreground ;;
    *) python3 teststand.py "$@" ;;
  esac 2>&1 | tee -a "$log"
fi
code=$?
stopped "$([ $kind = pic ] && echo drawing || echo testing)"
if [ $kind = test ]; then find "$W" -type f -newer "$J/.start" ! -name '*.py' ! -name '*.dylib' ! -name '*.pyc' -exec cp {} "$out/" \; ; fi
say "exit $code, $((SECONDS-s)) s of work, $((SECONDS-start)) s in all, at most $(cat "$J/.peak" 2>/dev/null || echo '?') GB of memory"
exit $code
