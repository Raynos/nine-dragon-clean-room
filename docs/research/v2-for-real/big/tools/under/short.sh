#!/bin/bash
# the counts and the first few pieces to go, from what twice.sh prints: twice.sh ... | short.sh [how many]
grep "^==\|fell \|     r \|ON AIR\|WRONG\|no result\|not be tested\|Error\|lean on" | awk -v m="${1:-5}" '/^==/{n=0; print substr($0,1,70); next} {if($1=="r"){n++; if(n>m)next} print substr($0,1,170)}'
