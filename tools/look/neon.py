"""Bends neon tubes: turns the characters of the city's signs into the middle lines of their strokes (row L24b).

  uv run --with 'fonttools[woff]==4.69.1' --with brotli==1.2.1 --with pillow --with numpy tools/look/neon.py
  add --with scikit-image for the outlines of the great signs

Reads LXGW WenKai TC (SIL Open Font License, in node_modules), draws each character large, thins it to a line one pixel
wide, follows the line, and writes src/look/parts/neon.json: for each character its strokes as points in a unit square,
y up. The great signs, one character each, are bent round the edge of the bold letter instead, as in the approved pictures:
outline.json, closed rings in the same square. The words come from src/look/parts/words.json, so the Chinese is typed once and never painted.
"""
import json
import re
from pathlib import Path

import numpy as np
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / 'node_modules/@fontsource/lxgw-wenkai-tc'
SIZE = 220
GREAT = '麵茶藥酒押冰'  # all of them are in words.json too
DENSE = '麵藥'  # so many strokes that the bold letter's openings would close


class Flat(BasePen):
    """A glyph's outline as polygons."""

    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.rings = []

    def _moveTo(self, p): self.rings.append([p])
    def _lineTo(self, p): self.rings[-1].append(p)

    def _curveToOne(self, a, b, c):
        p = self.rings[-1][-1]
        for t in np.linspace(0, 1, 9)[1:]:
            self.rings[-1].append(tuple((1 - t) ** 3 * p[i] + 3 * (1 - t) ** 2 * t * a[i] + 3 * (1 - t) * t * t * b[i] + t ** 3 * c[i] for i in (0, 1)))


def faces(weight=400):
    css = (FONT / f'{weight}.css').read_text()
    for block in re.findall(r'@font-face \{.*?\}', css, re.S):
        name, codes = re.search(r'files/([^)]+\.woff2)', block)[1], re.search(r'unicode-range: ([^;]+)', block)
        spans = [tuple(int(v, 16) for v in (r[2:].split('-') * 2)[:2]) for r in codes[1].split(',')] if codes else []
        yield FONT / 'files' / name.split('files/')[-1], spans


def picture(char, weight=400, SIZE=SIZE):
    for file, spans in faces(weight):
        if not any(a <= ord(char) <= b for a, b in spans):
            continue
        font = TTFont(file)
        name = font.getBestCmap().get(ord(char))
        if not name:
            continue
        pen, unit = Flat(font.getGlyphSet()), font['head'].unitsPerEm
        font.getGlyphSet()[name].draw(pen)
        grid = np.zeros((SIZE, SIZE), int)
        for ring in pen.rings:
            to = [(x / unit * SIZE * .94 + SIZE * .03, SIZE - ((y / unit + .13) * SIZE * .94 + SIZE * .03)) for x, y in ring]
            area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(to, to[1:] + to[:1]))
            one = Image.new('1', (SIZE, SIZE))
            ImageDraw.Draw(one).polygon(to, fill=1)
            grid += np.asarray(one).astype(int) * (1 if area > 0 else -1)
        return grid != 0
    raise SystemExit(f'{char} is not in the font')


def outline(char):
    """The edge of the bold letter, a little fatter than printed so that two tubes fit side by side, as smooth closed rings."""
    from PIL import ImageFilter
    from skimage.measure import find_contours
    big = 660
    a = Image.fromarray((picture(char, 400 if char in DENSE else 700, big) * 255).astype(np.uint8))
    a = a.filter(ImageFilter.GaussianBlur(3)) if char in DENSE else a.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(5))
    rings = [r for r in find_contours(np.pad(np.asarray(a).astype(float), 1), 127) if len(r) > (36 if char in DENSE else 60)]
    out, slack = [], 1.2 if char in DENSE else 1.6
    for r in rings:
        # (a ring is cut in two halves, or the first and last point, which are one, hide all the rest)
        m = len(r) // 2
        run = simple([tuple(p) for p in r[:m + 1]], slack)[:-1] + simple([tuple(p) for p in r[m:]], slack)
        out.append([[round((x - 1) / big, 4), round(1 - (y - 1) / big, 4)] for y, x in run])
    return out


def thin(a):
    """Zhang and Suen's thinning."""
    a = a.copy()
    while True:
        gone = 0
        for step in (0, 1):
            p = [np.roll(a, s, (0, 1)) for s in ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))]
            around = sum(q.astype(int) for q in p)
            turns = sum((~p[i] & p[(i + 1) % 8]).astype(int) for i in range(8))
            n, e, s, w = p[0], p[2], p[4], p[6]
            free = ~(n & e & s) & ~(e & s & w) if step == 0 else ~(n & e & w) & ~(n & s & w)
            drop = a & (around >= 2) & (around <= 6) & (turns == 1) & free
            a &= ~drop
            gone += int(drop.sum())
        if not gone:
            return a


def follow(line):
    """The line's pixels as runs, from ends and crossings outwards."""
    dots = {tuple(p) for p in np.argwhere(line)}
    near = lambda p: [q for q in ((p[0] + i, p[1] + j) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j) if q in dots]
    # beside a straight neighbour a slanted one adds nothing
    links = {p: [q for q in near(p) if abs(p[0] - q[0]) + abs(p[1] - q[1]) == 1 or not ((p[0], q[1]) in dots or (q[0], p[1]) in dots)] for p in dots}
    used, runs = set(), []
    def run(p, q):
        out = [p, q]
        used.add(frozenset((p, q)))
        while len(links[out[-1]]) == 2:
            go = [r for r in links[out[-1]] if frozenset((out[-1], r)) not in used]
            if not go:
                break
            used.add(frozenset((out[-1], go[0])))
            out.append(go[0])
        return out
    for p in sorted(dots, key=lambda p: (len(links[p]) == 2, p)):
        for q in links[p]:
            if frozenset((p, q)) not in used:
                runs.append(run(p, q))
    return runs


def simple(run, slack):
    """Douglas and Peucker: drop points that are nearly on the line."""
    if len(run) < 3:
        return run
    a, b, p = np.array(run[0], float), np.array(run[-1], float), np.array(run, float)
    d, l = b - a, np.linalg.norm(b - a)
    off = np.abs(d[0] * (p[:, 1] - a[1]) - d[1] * (p[:, 0] - a[0])) / l if l > 1e-6 else np.linalg.norm(p - a, axis=1)
    i = int(off.argmax())
    return simple(run[:i + 1], slack)[:-1] + simple(run[i:], slack) if off[i] > slack else [run[0], run[-1]]


def join(runs):
    """Two runs that meet end to end and go straight on are one stroke."""
    runs = [list(r) for r in runs]
    while True:
        best = None
        for i, a in enumerate(runs):
            for j, b in enumerate(runs):
                if i == j:
                    continue
                for x in (a, a[::-1]):
                    for y in (b, b[::-1]):
                        if max(abs(x[-1][0] - y[0][0]), abs(x[-1][1] - y[0][1])) > 1:
                            continue
                        u, v = np.subtract(x[-1], x[-min(len(x), 9)]), np.subtract(y[min(len(y), 9) - 1], y[0])
                        c = float(u @ v) / max(np.linalg.norm(u) * np.linalg.norm(v), 1e-6)
                        if c > .82 and (best is None or c > best[0]):
                            best = (c, i, j, x + y[1:])
        if not best:
            return runs
        _, i, j, both = best
        runs = [r for k, r in enumerate(runs) if k not in (i, j)] + [both]


if __name__ == '__main__':
    words = json.loads((ROOT / 'src/look/parts/words.json').read_text())['words']
    out = {}
    for char in sorted({c for w in words if w['style'] == 'neon' for c in w['text']}):
        runs = join(follow(thin(picture(char))))
        out[char] = [[[round(x / SIZE, 3), round(1 - y / SIZE, 3)] for y, x in simple(r, 1.1)] for r in runs if len(r) > 7]
        print(char, len(out[char]), 'strokes', sum(len(r) for r in out[char]), 'points')
    keep = lambda name, what: (ROOT / 'src/look/parts' / name).write_text('{\n' + ',\n'.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, separators=(",", ":"))}' for k, v in what.items()) + '\n}\n')
    keep('neon.json', out)
    great = {char: outline(char) for char in GREAT}
    keep('outline.json', great)
    print('outlines', {k: (len(v), sum(len(r) for r in v)) for k, v in great.items()})
