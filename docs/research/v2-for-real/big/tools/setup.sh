#!/bin/bash
# Makes the Python environment and compiles the C programs, all inside this folder.
# Safe to run again. Run it again when the folder has moved or the sources are newer.
set -eu -o pipefail
cd "$(dirname "$0")"; R=$(pwd -P); PY=collapse/venv/bin/python
[ "$(uname)" = Darwin ] || { echo "This needs a Mac."; exit 1; }
clang --version > /dev/null 2>&1 || { echo "This needs Apple's command line tools: xcode-select --install"; exit 1; }
if ! "$PY" -c 'import numpy, scipy, PIL' 2> /dev/null; then
  UV=$(command -v uv || true)
  for u in /opt/homebrew/bin/uv /usr/local/bin/uv "$HOME/.local/bin/uv" "$HOME/.cargo/bin/uv"; do [ -n "$UV" ] || { [ -x "$u" ] && UV=$u; } || true; done
  [ -n "$UV" ] || { echo "This needs uv: brew install uv"; exit 1; }
  export UV_PYTHON_INSTALL_DIR=$R/mini/python UV_NO_CACHE=1
  "$UV" python install --no-bin 3.13
  "$UV" venv --clear --managed-python --python 3.13 collapse/venv
  "$UV" pip install --python "$PY" numpy==2.5.5 scipy==1.18.1 pillow==13.0.0
fi
find city upper under -name look.c | while IFS= read -r f; do echo "renderer ${f%.c}"; clang -O3 -mcpu=native -o "${f%.c}" "$f"; done
find city upper under collapse collapse-fast -name fast.c | while IFS= read -r f; do echo "tester ${f%.c}.dylib"; clang -O3 -march=native -ffp-contract=fast -shared -fPIC -o "${f%.c}.dylib" "$f" -framework Accelerate; done
echo "tester collapse-fast/stand"; ./collapse-fast/build.sh
find collapse collapse-fast -name test_collapse.py -not -path '*/venv/*' | while IFS= read -r f; do mkdir -p "$(dirname "$f")/out"; done
[ ! -f upper/join.py ] || (cd upper && PYTHONDONTWRITEBYTECODE=1 ../collapse/venv/bin/python join.py > /dev/null)   # upper.py, from its parts
[ ! -f upper/base.sh ] || mkdir -p upper/t/base                       # it copies into this and does not make it
# films only: where rapier is, if a folder above has it
d=$R; while [ "$d" != / ] && [ ! -d "$d/node_modules/@dimforge/rapier3d-compat" ]; do d=$(dirname "$d"); done
if [ "$d" != / ]; then grep -rl --include=film.py "'rapier.path'" city upper under collapse collapse-fast | while IFS= read -r f; do echo "$d/node_modules/@dimforge/rapier3d-compat" > "$(dirname "$f")/rapier.path"; done; fi
echo "Ready. Try: ./mini-run.sh pic city mini/out/start start"
