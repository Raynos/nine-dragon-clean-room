#!/bin/bash
_ROOT=$(cd "$(dirname "$0")" && pwd -P); while [ ! -e "$_ROOT/.city-root" ] && [ "$_ROOT" != / ]; do _ROOT=$(dirname "$_ROOT"); done   # the folder of the city tools
# every group of mine, in parts
cd "$_ROOT"/upper; export SOLID=1
W() { ./test.sh carp,duct,beach,village,crown "u.v*" "u.vplank*,u.vpath*" "u.carp,u.carphall,u.carpden*" "u.beach" "u.beachwall,u.beach.ledge*" "u.laststair,u.switchhouse" "u.engine*" "u.ledge*" "u.lastdoor*,u.shed*" "u.anchor"; }
E() { ./test.sh rich,kites,gardens,movers "u.rich*,u.engine*,u.gap*" "u.kite*,u.enginehouse,u.engine4" "u.tall*" "u.yard*" "u.kr*" "u.gardenA,u.teahouse,u.gardenstair" "u.footbridge*,u.gardenstair,u.gardenA,u.lastlawn" "u.cloudbridge,u.richA,u.gardenA" "u.villa*" "u.mover" "u.bridgehead"; }
B() { ./test.sh bridge "u.bridge*,u.stall*" "u.gate*" "u.studio"; }
N() { ./test.sh new "u.new"; }
for q in $1; do $q; done
