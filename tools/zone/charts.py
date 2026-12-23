"""The outline of each of the 24 districts for the map of the whole city (src/mmo/hud/city-map.ts), out of the city's own pieces.

    python tools/zone/charts.py <the city's .city.gz>        with numpy; the file as in .vite/films

Writes `outline` and `up` into src/districts/<id>/chart.json and touches nothing else in it: name, levels, floor, places and drawings are
written there by hand. Run it again when a new city is out. Which point belongs to which district is said in one place only:
docs/research/v2-for-real/big/tools/city/districts.py. The game's metres: x east, z south; `up` counts from the start square's floor."""
import glob, gzip, json, math, os, sys
sys.dont_write_bytecode = True
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
sys.path.insert(0, os.path.join(ROOT, 'docs/research/v2-for-real/big/tools/city'))
import numpy as np
from districts import DIST, where

SIDE, N, START = 5, 100, 250                                # metres of a square, squares in a row, the start square's height in the game
LEAST = 26                                                  # an island of fewer squares is left out, if there is a larger one


def smooth(P, n=2):
    P = np.array(P, float)
    for _ in range(n):
        Q = np.roll(P, -1, 0); P = np.stack([.75 * P + .25 * Q, .25 * P + .75 * Q], 1).reshape(-1, 2)
    return P


def thin(P, by=1.6):
    """the same line with fewer points: none lies further than `by` metres from it"""
    if len(P) < 3:
        return P
    a, b = P[0], P[-1]; d = b - a; l = math.hypot(*d); off = np.abs(np.cross(np.c_[np.tile(d, (len(P), 1)), np.zeros(len(P))], np.c_[P - a, np.zeros(len(P))])[:, 2]) / l if l else np.hypot(*(P - a).T); i = int(off.argmax())
    return np.vstack([thin(P[:i + 1], by)[:-1], thin(P[i:], by)]) if off[i] > by else np.array([a, b])


def rings(mask):
    """the edges of all that is set, each a closed line round it; holes run the other way round"""
    E, inside = {}, lambda i, k: 0 <= i < N and 0 <= k < N and mask[i, k]
    for i, k in zip(*np.nonzero(mask)):
        for a, b, next_ in (((i, k), (i + 1, k), inside(i, k - 1)), ((i + 1, k), (i + 1, k + 1), inside(i + 1, k)), ((i + 1, k + 1), (i, k + 1), inside(i, k + 1)), ((i, k + 1), (i, k), inside(i - 1, k))):
            if not next_:
                E.setdefault(a, []).append(b)
    while E:
        first = next(iter(E)); ring = [first]; at = first
        while True:
            n = E[at].pop()
            if not E[at]:
                del E[at]
            if n == first:
                break
            ring.append(n); at = n
        yield ring


def islands(mask):
    left, out = {tuple(c) for c in np.argwhere(mask)}, []
    while left:
        todo = [left.pop()]; one = []
        while todo:
            i, k = todo.pop(); one.append((i, k))
            for q in ((i + 1, k), (i - 1, k), (i, k + 1), (i, k - 1)):
                if q in left:
                    left.discard(q); todo.append(q)
        out.append(one)
    return sorted(out, key=len, reverse=True)


def main(path):
    files = {f: json.load(open(f)) for f in sorted(glob.glob(os.path.join(ROOT, 'src/districts/*/chart.json')))}
    if len(files) != 24:
        raise SystemExit(f'{len(files)} districts have a chart.json, not 24')
    number = {c['name']: DIST.index(c['name']) for c in files.values()}
    count = {d: np.zeros((N, N)) for d in number.values()}; tops = {d: [] for d in count}
    for p in json.load(gzip.open(path))['city']['pieces']:
        (x, y, z), (sx, sy, sz) = p['c'], p['size']
        if p['shape'] != 'box' or min(sx, sz) < 1.5 or sx * sz < 6:
            continue
        a = math.radians(p.get('yaw') or 0); c, s = math.cos(a), math.sin(a); up = y + sy / 2 - START; nx, nz = max(1, int(sx / 3)), max(1, int(sz / 3))
        for i in range(nx):
            for k in range(nz):
                u, v = (i + .5) / nx * sx - sx / 2, (k + .5) / nz * sz - sz / 2; px, pz = x + u * c + v * s, z - u * s + v * c
                if max(abs(px), abs(pz)) >= 250:
                    continue
                d = where(px, up, pz)
                if d in count:
                    count[d][int((px + 250) // SIDE), int((pz + 250) // SIDE)] += 1
                    if p['kind'] == 'slab':
                        tops[d].append((up, sx * sz / nx / nz))
    for floor in sorted({c['floor'] for c in files.values()}):
        here = [f for f, c in files.items() if c['floor'] == floor]; weight = []
        for f in here:
            m = (count[number[files[f]['name']]] > 0).astype(float); n = m.sum(); near = sum(np.roll(np.roll(m, a, 0), b, 1) for a in (-1, 0, 1) for b in (-1, 0, 1))
            weight.append(np.where(near >= (4 if n > 200 else 2), 1 + near / 20 + m * .3, 0) * (1 + 100 / n) * files[f].get('over', 1))
        W = np.stack(weight); best, some = W.argmax(0), W.max(0) > 0
        for j, f in enumerate(here):
            c = files[f]; mask = np.zeros((N, N), bool); parts = islands(some & (best == j))
            for one in [q for i, q in enumerate(parts) if i == 0 or len(q) >= LEAST]:
                for q in one:
                    mask[q] = True
            out = []
            for r in rings(mask):
                if len(r) < 12:
                    continue
                P = smooth(np.array(r) * SIDE - 250.); half = len(P) // 2; P = np.vstack([thin(P[:half + 1])[:-1], thin(np.vstack([P[half:], P[:1]]))[:-1]]); out.append([[int(round(v)) for v in q] for q in P])
            h = np.array(sorted(tops[number[c['name']]])); w = h[:, 1].cumsum() / h[:, 1].sum()
            c['up'] = [int(round(h[min(len(h) - 1, np.searchsorted(w, q)), 0])) for q in (.05, .95)]; c['outline'] = sorted(out, key=len, reverse=True)
            rows = [f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False, separators=(",", ":") if k in ("outline", "drawn") else (", ", ": "))}' for k, v in c.items()]
            with open(f, 'w') as to:
                to.write('{\n' + ',\n'.join(rows) + '\n}\n')
            print(f'{c["name"]:20s} {len(out):2d} lines, {sum(map(len, out)):4d} points, {c["up"][0]} to {c["up"][1]} m')


if len(sys.argv) != 2:
    raise SystemExit(__doc__)
main(sys.argv[1])
