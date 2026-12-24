"""Traces the signs of elephant chess for the lanterns over the chess yard, in the way neon.py bends a sign's tubes.

  uv run --with 'fonttools[woff]==4.69.1' --with brotli==1.2.1 --with pillow --with numpy tools/look/chess.py

Writes src/districts/chess-yard/signs.json: for each sign its strokes as points in a unit square, y up. A file of its own,
for only that yard loads it. The same open font as the city's signs.
"""
import json

from neon import ROOT, SIZE, follow, join, picture, simple, thin

SIGNS = '帥仕相傌俥炮兵將士象馬車砲卒楚河漢界'

if __name__ == '__main__':
    out = {c: [[[round(x / SIZE, 3), round(1 - y / SIZE, 3)] for y, x in simple(r, 1.3)] for r in join(follow(thin(picture(c)))) if len(r) > 7] for c in SIGNS}
    to = ROOT / 'src/districts/chess-yard/signs.json'
    to.write_text('{\n' + ',\n'.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, separators=(",", ":"))}' for k, v in out.items()) + '\n}\n')
    print(len(out), 'signs,', sum(len(r) for v in out.values() for r in v), 'points,', to.stat().st_size, 'bytes')
