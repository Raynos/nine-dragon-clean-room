#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# fetch the shared files again, keep my own under.py and my additions to the test bridge
cd "$_ROOT"/under
for f in ground districts kit skeleton band city scene cams shot check measure sun support sight sheet teststand fill_mix fill_upper; do cp ../city/$f.py . ; done; rsync -a ../city/proof/tester2 proof/; cp ../city/look ../city/look.c .
sed -i '' "s|design-big/gentle'|design-big/gentle-pic'|" shot.py; grep -q "'tm','peg'" scene.py || sed -i '' "s/'truss','gap'/'truss','tm','peg','raw','tie','gap'/" scene.py; python3 patch_ts.py && echo synced
