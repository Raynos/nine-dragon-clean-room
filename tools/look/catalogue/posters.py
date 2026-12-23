"""Torn posters of opera masks and faded wall paintings, without a letter, for every district's bare walls. Each is a ragged sheet a few triangles strong, so
that its torn edge is real and throws a shadow; its corners come off the wall. Two painted sheets of its own.

  python3 -I tools/look/catalogue/posters.py <painted> <out>    then make.mjs with posters.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bunks import Bunk
from village import sub, unit, cross
PAINTED, OUT = sys.argv[1:3]
MASKS, MURALS, RICE = [Image.open(f'{PAINTED}/posters/{n}.png').convert('RGB') for n in ('masks', 'murals', 'rice')]
NAMES = ['red', 'jade', 'pale', 'black', 'halves', 'monkey', 'old', 'demon']; WALLS = ['rice', 'tram', 'carp', 'crane']


class Posters(Bunk):
    def save(self, path):
        def picture(m):
            if m in NAMES: i = NAMES.index(m); x, y = i % 4 * 384, i // 4 * 512; return MASKS.crop((x + 7, y + 7, x + 377, y + 505)).resize((512, 512), Image.LANCZOS)
            if m == 'rice': return RICE.crop((6, 6, 1530, 1018)).resize((512, 512), Image.LANCZOS)
            i = WALLS.index(m); x, y = i % 2 * 768, i // 2 * 512; return MURALS.crop((x + 6, y + 6, x + 762, y + 506)).resize((512, 512), Image.LANCZOS)
        own = {'p_' + m: picture(m) for m in self.parts}; self.parts = {'p_' + m: q for m, q in self.parts.items()}; self.pictures = {}; self.save_with(path, own)


def sheet(m, mat, at, w, h, turn=0, seed=1, torn=.03, bite=.1, off=.05, rim=.012, tint=(1, 1, 1), gap=.014):
    """a ragged sheet: `torn` how rough its edge is (of its width), `bite` how much is gone at one or two corners, `off` how far those that are left come off"""
    r = random.Random(seed); n = 9; c, s = math.cos(turn), math.sin(turn); lost = r.sample(range(4), r.choice((1, 1, 2))); line = []; corners = ((0, 0), (1, 0), (1, 1), (0, 1))
    for side in range(4):
        for i in range(n):
            t = i / n + (r.uniform(-.03, .03) if i else 0); x, y = [(t, 0), (1, t), (1 - t, 1), (0, 1 - t)][side]; j = r.uniform(0, torn) * (2.2 if r.random() < .16 else 1); x += {1: -j, 3: j}.get(side, 0); y += {0: j * w / h, 2: -j * w / h}.get(side, 0)
            for k, (a, b) in enumerate(corners):
                d = math.hypot(x - a, y - b); g = bite * r.uniform(.75, 1.2)
                if k in lost and d < g: e = (g - d) * .75; x += e * (1 if a == 0 else -1); y += e * (1 if b == 0 else -1)
            line.append((x, y))
    N = len(line); bend = {corners[k]: r.uniform(.3, 1) * off for k in range(4) if k not in lost}
    def P(u, v): z = gap + sum(e * max(0, 1 - math.hypot(u - a, (v - b) * h / w) / .42) ** 2 for (a, b), e in bend.items()); x, y = (u - .5) * w, (v - .5) * h; return (at[0] + x * c - y * s, at[1] + x * s + y * c, at[2] + z)
    ring = lambda q: [(.5 + (x - .5) * q, .5 + (y - .5) * q) for x, y in line]; rings = [ring(.55), ring(.82), ring(1 - rim / w * 2), line]; uv = lambda p: (min(.995, max(.005, p[0])), min(.995, max(.005, 1 - p[1])))
    for i in range(0, N, 2): q = [rings[0][(i + k) % N] for k in (0, 1, 2)]; m.quad(mat, P(.5, .5), *[P(*p) for p in q], ((.5, .5), *[uv(p) for p in q]), tint)
    for k in range(3):
        t = tuple(min(1.5, v * 1.3) for v in tint) if k == 2 else tint  # the torn rim is paler
        for i in range(N): e = (i + 1) % N; p = (rings[k][i], rings[k + 1][i], rings[k + 1][e], rings[k][e]); q = [P(*a) for a in p]; f = unit(cross(sub(q[1], q[0]), sub(q[3], q[0]))); f = f if f[2] > .2 else (0, 0, 1); m.quad(mat, *q, [uv(a) for a in p], t, [f] * 4)

    for i in range(N): a, b = P(*line[i]), P(*line[(i + 1) % N]); m.quad(mat, (a[0], a[1], 0), (b[0], b[1], 0), b, a, [uv(line[i])] * 2 + [uv(line[(i + 1) % N])] * 2, tuple(v * .45 for v in tint))  # its edge, back to the wall: it holds the sheet off it, or the two would flicker


def one(name, w, seed, **k):
    def make(m): sheet(m, name, (0, w * .667, 0), w, w * 1.333, 0, seed, **k)
    make.__name__ = 'mask_' + name; return make
MASK = [one('red', .72, 1), one('jade', .66, 2, bite=.2), one('pale', .66, 3, torn=.045), one('black', .72, 4, bite=.24), one('halves', .84, 5), one('monkey', .66, 6, torn=.05), one('old', .9, 7, bite=.16), one('demon', 1.05, 8, bite=.12)]
def masks_column(m):
    """three under each other, 1 m wide, 2.6 high, their edges over one another"""
    for i, (n, x, y, w, a) in enumerate((('halves', -.03, .46, .7, .05), ('jade', .08, 1.28, .74, -.06), ('red', -.06, 2.08, .74, .03))): sheet(m, n, (x, y, .012 * i), w, w * 1.333, a, 20 + i, bite=.16)
def masks_wall(m):
    """six pasted over each other in years, 2.8 m wide, 1.9 high"""
    faded = (.8, .78, .74)
    for i, (n, x, y, w, a, t) in enumerate((('old', -1.0, .75, .74, -.05, faded), ('pale', .1, 1.3, .72, .06, faded), ('black', 1.0, .72, .74, .04, (.9, .88, .85)), ('red', -.52, 1.2, .76, .03, (1, 1, 1)), ('monkey', .55, .68, .7, -.07, (1, 1, 1)), ('demon', -.12, .62, .8, .02, (1.05, 1.05, 1.05)))): sheet(m, n, (x, y, .012 * i), w, w * 1.333, a, 40 + i, bite=.2, torn=.04)
def masks_scraps(m):
    """what is left of two, for a pier or a doorpost, .8 m wide"""
    sheet(m, 'jade', (-.05, .5, 0), .62, .83, -.04, 61, bite=.55, torn=.07); sheet(m, 'black', (.1, 1.05, .012), .6, .8, .07, 64, bite=.5, torn=.07)
def painted(name, seed):
    def make(m): sheet(m, name, (0, 1.4, 0), 4.2, 2.8, 0, seed, torn=.013, bite=.09, off=0, rim=.03, tint=(1.05, 1.05, 1.05), gap=.022)
    make.__name__ = 'painting_' + name; return make


THINGS = MASK + [masks_column, masks_wall, masks_scraps] + [painted(n, 80 + i) for i, n in enumerate(WALLS)]
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in THINGS:
        m = Posters(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); Q = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:16}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)))
