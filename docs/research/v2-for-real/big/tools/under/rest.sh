#!/bin/bash
# the groups of groups.txt from line N on, each in a job of its own, so that one that can't be tested doesn't stop the rest: rest.sh N [how many first pieces]
cd "$(dirname "$0")/.."; tail -n +${1:-1} under/groups.txt | cut -d'|' -f2 | while IFS= read -r g; do under/twice.sh "$g" < /dev/null | under/short.sh ${2:-4}; done
