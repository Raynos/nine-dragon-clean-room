#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# fetch the shared files again, keep my own under.py and my additions to the test bridge
cd "$_ROOT"
mkdir -p mini/under-head; git archive HEAD city | tar -x -C mini/under-head || exit 1; echo "from commit $(git log -1 --format='%h %s' -- city)"      # what is committed, never somebody's unfinished work
cd under
for f in ../mini/under-head/city/*.py; do case $f in */upper.py|*/why.py) ;; *) cp $f . ;; esac; done; rsync -a ../city/proof/tester2 proof/; cp ../city/look . ; cp ../mini/under-head/city/look.c .
sed -i '' "s|'/gentle')|'/gentle-pic')|" shot.py; grep -q "'tm','peg','raw','tie','pend'" scene.py || sed -i '' "s/'truss',\('tm','peg','raw','tie',\)*'gap'/'truss','tm','peg','raw','tie','pend','cut','gap'/" scene.py; grep -q "'pend','cut'" scene.py || { echo "THE EXPORT LIST IS SHORT: tests would measure the wrong thing"; exit 1; }; python3 patch_ts.py && echo synced
