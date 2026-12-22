#!/bin/bash
# the Red Door block with other walls: each argument is a set of settings, e.g. "BT=.62,.3 BP=2.4,2.4 BF=.18 WIND=.01"
cd "$(dirname "$0")/.."
for v in "$@"; do echo "-- $v"; env REAL=1 $v under/twice.sh "d.block*" | under/short.sh ${N:-3} | tail -n +2; done
