#!/bin/bash
# paint2.sh <folder of folders> [jobs]: each holds prompt.txt, and may hold source.png and master.png
one() {
  cd "$1" || exit 1
  [ -f mockup.png ] && exit 0
  A=(); [ -f source.png ] && A+=(-i "$1/source.png"); [ -f master.png ] && A+=(-i "$1/master.png")
  codex exec --skip-git-repo-check -s workspace-write -C "$1" "${A[@]}" - < prompt.txt > codex.log 2>&1
  if [ -f mockup.png ]; then magick mockup.png -resize 1600x -quality 86 mockup.jpg; echo "ok $(basename "$1")"; else echo "FAILED $(basename "$1")"; fi
}
export -f one
find "$1" -mindepth 1 -maxdepth 1 -type d | sort | xargs -P "${2:-4}" -I{} bash -c 'one "$1"' _ {}
