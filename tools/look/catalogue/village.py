"""What a village that lives on ropes needs, for the Hanging Village: the rope maker's tools, what hangs under the floors, what stands in yards and on roofs.
All of it wears one painted sheet of sixteen surfaces.

  python3 -I tools/look/catalogue/village.py <painted> <out>    then make.mjs with hanging-village.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from own import Model
PAINTED, OUT = sys.argv[1:3]
SHEET = Image.open(f'{PAINTED}/village/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
CELLS = ['silver', 'tar', 'fibre', 'rope', 'tin', 'bone', 'rust', 'tarp', 'ends', 'bark', 'bamboo', 'stone', 'straw', 'mesh', 'weave', 'pebbles']
#: the pictures whose grain runs from left to right; how many whole ropes or poles lie in one, the middle of the first from the top, and from one to the next
ACROSS, ROWS = {'rope', 'bamboo', 'bark'}, {'rope': (7, .161, .126), 'bamboo': (6, .203, .121), 'bark': (5, .218, .165)}
W = (1, 1, 1)
add = lambda *v: [sum(q) for q in zip(*v)]
by = lambda v, k: [q * k for q in v]
sub = lambda a, b: [p - q for p, q in zip(a, b)]
dot = lambda a, b: sum(p * q for p, q in zip(a, b))
cross = lambda p, q: [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
def unit(v): l = math.hypot(*v) or 1; return [q / l for q in v]
FOLD = lambda v: .02 + .96 * abs((v + 1) % 2 - 1)


class Village(Model):
    def __init__(self): super().__init__(); self.r = random.Random(1)

    def stick(self, m, a, b, w, d, side=(1, 0, 0), tint=W, skip='', size=.8):
        """a squared timber from a to b, `w` along `side` and `d` across it, its grain along it. skip: 'a' and 'b' its ends, 'w' and 'd' the far one of each pair of sides"""
        t = unit(sub(b, a)); L = math.hypot(*sub(b, a)); s = unit(sub(side, by(t, dot(side, t)))); n = cross(s, t); off = self.r.random(); k = self.r.uniform(.86, 1.08); tint = by(tint, k)
        for f, e, wide, out, no in ((n, s, w, d, ''), (by(n, -1), by(s, -1), w, d, 'd'), (s, by(n, -1), d, w, ''), (by(s, -1), n, d, w, 'w')):
            if no and no in skip: continue
            q = [add(p, by(f, out / 2), by(e, x * wide / 2)) for p, x in ((a, -1), (a, 1), (b, 1), (b, -1))]; u0 = off * (1 - min(.9, wide / size)); u1 = u0 + min(.9, wide / size); v = min(1, L / size)
            uv = [(.02 + .96 * x, .02 + .96 * y) for x, y in ((u0, v), (u1, v), (u1, 0), (u0, 0))]; uv = [(y, x) for x, y in uv] if m in ACROSS else uv; self.quad(m, *q, uv, tint)
        for p, f, e, no in ((a, by(t, -1), by(s, -1), 'a'), (b, t, s, 'b')):
            if no not in skip: self.quad(m, *[add(p, by(e, x * w / 2), by(n, y * d / 2)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], ((.1, .3), (.25, .3), (.25, .2), (.1, .2)), by(tint, .8))

    def slab(self, m, lo, hi, grain='x', tint=W, skip='', size=.8):
        """a board that lies or stands square, its grain along one axis"""
        c = [(p + q) / 2 for p, q in zip(lo, hi)]; g = 'xyz'.index(grain); a, b = list(c), list(c); a[g], b[g] = lo[g], hi[g]; s = (g + 1) % 3; side = [0, 0, 0]; side[s] = 1; o = 3 - g - s; self.stick(m, a, b, hi[s] - lo[s], hi[o] - lo[o], side, tint, skip, size)

    def tube(self, m, pts, r, sides=6, per=.5, tint=W, closed=False, ends=False, row=None):
        """round, along a line of points: a rope, a pole, a pipe. `per` is how much of it one picture shows, in metres"""
        n = len(pts); tint = tuple(tint); per = per if m != 'rope' or callable(r) else 20 * r  # its strands keep their shape
        many, first, h = ROWS.get(m, (1, .5, 1)); mid = first + h * (self.r.randrange(many) if row is None else row % many); T = []
        for i in range(n): a, b = pts[(i - 1) % n if closed else max(0, i - 1)], pts[(i + 1) % n if closed else min(n - 1, i + 1)]; T.append(unit(sub(b, a)))
        u = unit(cross(T[0], (0, 1, 0) if abs(T[0][1]) < .9 else (1, 0, 0))); F = []
        for t in T: u = unit(sub(u, by(t, dot(u, t)))); F.append((u, cross(t, u)))
        R = r if callable(r) else lambda t: r; go = 0
        for i in range(n if closed else n - 1):
            j = (i + 1) % n; L = math.hypot(*sub(pts[j], pts[i])); f0, f1 = FOLD(go / per), FOLD((go + L) / per); go += L; r0, r1 = R(i / (n - 1)), R(j / (n - 1))
            for k in range(sides):
                a, b = k / sides * math.tau, (k + 1) / sides * math.tau; o = lambda q, e: add(by(F[q][0], math.cos(e)), by(F[q][1], math.sin(e))); half = sides // 2; s = lambda e: mid + h * .8 * ((lambda i: i / half if i <= half else (sides - i) / (sides - half))(round(e / math.tau * sides)) - .5)  # there and back, turning at a corner
                c = [(pts[i], i, a, r0, f0), (pts[i], i, b, r0, f0), (pts[j], j, b, r1, f1), (pts[j], j, a, r1, f1)]; uv = [(f, s(e)) if m in ACROSS else (s(e), f) for _, _, e, _, f in c]
                self.quad(m, *[add(p, by(o(q, e), z)) for p, q, e, z, _ in c], uv, tint, [o(q, e) for _, q, e, _, _ in c])
        if ends:
            for i, s in ((0, -1), (n - 1, 1)):
                for k in range(0, sides, 2): e = [(k + d) / sides * math.tau * s for d in (0, 1, 2)]; q = [add(pts[i], by(add(by(F[i][0], math.cos(x)), by(F[i][1], math.sin(x))), R(i / (n - 1)))) for x in e]; self.quad(m, pts[i], *q, ((.4, .5), (.45, .5), (.45, .55), (.4, .55)), by(tint, .55), [by(T[i], s)] * 4)

    def turned(self, m, at, line, sides=12, axis='y', tint=W, rep=1, v=(0, 1)):
        """turned on a lathe, the picture laid round it `rep` times"""
        L = [0]
        for p, q in zip(line, line[1:]): L.append(L[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
        def put(r, h, a): x, y, z = math.cos(a) * r, h, -math.sin(a) * r; return add(at, (y, -x, z) if axis == 'x' else (x, -z, y) if axis == 'z' else (x, y, z))
        turns = max(1, round(rep * 2)); at_corner = [round(k * sides / turns) for k in range(turns + 1)]  # the picture runs there and back, and turns at a corner
        def across(e): k = max(q for q in range(turns) if at_corner[q] <= e); t = (e - at_corner[k]) / max(1, at_corner[k + 1] - at_corner[k]); return .02 + .96 * (1 - t if k % 2 else t)
        for j in range(len(line) - 1):
            (r0, h0), (r1, h1) = line[j], line[j + 1]; l = math.hypot(r1 - r0, h1 - h0) or 1; nr, nh = (h1 - h0) / l, (r0 - r1) / l; f = [v[0] + (v[1] - v[0]) * (1 - q / (L[-1] or 1)) for q in (L[j], L[j + 1])]
            for i in range(sides):
                a, b = i / sides * math.tau, (i + 1) / sides * math.tau; n = [sub(put(nr, nh, t), at) for t in (a, b, b, a)]; g = [across(e) for e in (i, i + 1)]; uv = [(g[0], f[0]), (g[1], f[0]), (g[1], f[1]), (g[0], f[1])]; uv = [(x, .02 + .96 * y) for x, y in uv]
                self.quad(m, put(r0, h0, a), put(r0, h0, b), put(r1, h1, b), put(r1, h1, a), uv, tint, n)

    def pillow(self, m, at, size, n=4, soft=4, tint=W, rep=1, foot=True):
        """a full sack or a bale: a box with round edges, `at` the middle of its foot"""
        half = by(size, .5); mid = add(at, (0, half[1], 0))
        def put(p): l = sum(abs(q) ** soft for q in p) ** (1 / soft); return [q / l for q in p]
        for ax in range(3):
            for s in (-1, 1):
                if ax == 1 and s < 0 and not foot: continue
                e, f = [0, 0, 0], [0, 0, 0]; o = [0, 0, 0]; o[ax] = s; e[(ax + 1) % 3] = s; f[(ax + 2) % 3] = 1
                if ax == 0: e, f = [0, 0, -s], [0, 1, 0]
                if ax == 2: e, f = [s, 0, 0], [0, 1, 0]
                for i in range(n):
                    for j in range(n):
                        c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; P = [put(add(o, by(e, x / n * 2 - 1), by(f, y / n * 2 - 1))) for x, y in c]; N = [unit([(1 if q > 0 else -1) * abs(q) ** (soft - 1) / h for q, h in zip(p, half)]) for p in P]
                        self.quad(m, *[add(mid, [q * h for q, h in zip(p, half)]) for p in P], [(FOLD(x / n * rep), 1 - FOLD(y / n * rep)) for x, y in c], tint, N)

    def save(self, path): self.save_with(path, {})
    def save_with(self, path, own):
        """`own`: pictures that aren't the village's, by their material"""
        for m in self.parts:
            if m in CELLS: i = CELLS.index(m); x, y = i % 4 * 256, i // 4 * 256; self.pictures[m] = SHEET.crop((x + 5, y + 5, x + 251, y + 251)).resize((256, 256), Image.LANCZOS)
        self.parts = {('v_' + m if m in CELLS else m): q for m, q in self.parts.items()}; self.pictures = {'v_' + m: q for m, q in self.pictures.items()} | own; super().save(path)


def ring(m, at, R, r, row, sides=22, sect=6, tint=W, squash=1.0):
    """one turn of a rope, lying"""
    m.tube('rope', [add(at, (math.cos(i / sides * math.tau) * R, 0, math.sin(i / sides * math.tau) * R * squash)) for i in range(sides)], r, sect, .3, tint, closed=True, row=row)
def crank(m, at, x, long=.22, grip=.12):
    """a cranked iron handle at the end of an axle that lies along x (x: +1 or -1 is the way it looks out)"""
    m.stick('rust', at, add(at, (0, -long, 0)), .03, .016, (0, 0, 1)); m.tube('silver', [add(at, (x * .008, -long, 0)), add(at, (x * (grip + .008), -long, 0))], .018, 6, .4, ends=True)


# ---- the rope maker ----
def rope_wheel(m):
    """a wheel that twists rope: turned by hand, its cord drives three hooks on the head above it; .9 by .6 by 1.3 m"""
    for z in (-.24, .24): m.stick('silver', (-.45, .04, z), (.45, .04, z), .08, .08, (0, 0, 1))
    for x in (-.36, .36): m.stick('silver', (x, .1, -.3), (x, .1, .3), .07, .05)
    for z in (-.13, .13): m.stick('silver', (0, .08, z), (0, .72, z), .09, .05); m.stick('tar', (-.3, .1, z), (-.02, .5, z), .05, .035, (1, 1, 0)); m.stick('tar', (.3, .1, z), (.02, .5, z), .05, .035, (1, -1, 0))
    # the wheel stands in the middle and is seen from its side; hub, eight spokes, a felloe with an iron tyre
    c = (0, .6, 0); m.turned('silver', c, [(0, -.055), (.06, -.055), (.07, 0), (.06, .055), (0, .055)], 10, 'z')
    for i in range(8): a = i / 8 * math.tau + .2; m.stick('silver', add(c, (math.cos(a) * .05, math.sin(a) * .05, 0)), add(c, (math.cos(a) * .385, math.sin(a) * .385, 0)), .035, .026, (-math.sin(a), math.cos(a), 0), skip='ab')
    m.turned('tar', c, [(.37, -.03), (.42, -.03), (.42, .03), (.37, .03), (.37, -.03)], 24, 'z', rep=5); m.turned('rope', c, [(.424, -.012), (.434, 0), (.424, .012)], 24, 'z', rep=5, v=(.02, .11))
    m.tube('rust', [(0, .6, -.19), (0, .6, .22)], .016, 6, ends=True); m.stick('rust', (0, .6, .21), (.17, .47, .21), .035, .014, (1, 1, 0)); m.tube('silver', [(.17, .47, .215), (.17, .47, .33)], .019, 6, ends=True)
    # the head: two tall posts behind the wheel, a board with three hooks, the driving cord up to its whorl
    for x in (-.3, .3): m.stick('silver', (x, .1, -.2), (x, 1.24, -.2), .07, .05)
    m.stick('silver', (-.38, 1.16, -.2), (.38, 1.16, -.2), .2, .045, (0, 1, 0)); m.stick('tar', (-.42, 1.28, -.2), (.42, 1.28, -.2), .1, .035, (0, 0, 1))
    for x in (-.22, 0, .22):
        m.turned('rust', (x, 1.15, -.19), [(.04, 0), (.045, .02), (.03, .03), (.045, .04), (.04, .06), (0, .06)], 9, 'z'); m.tube('rust', [(x, 1.15, -.13), (x, 1.15, -.04), (x + .025, 1.13, -.015), (x, 1.105, -.02), (x - .02, 1.12, -.035)], .007, 5)
        m.tube('rope', [(x, 1.115, -.02), (x * .8, 1.0, .06), (x * .5, .92, .2), (x * .3, .93, .3)], .012, 5, .3)
    for s in (-1, 1): m.tube('fibre', [(s * .43, .62, 0), (s * .3, .9, -.06), (s * .045, 1.15, -.155)], .006, 4)


def rope_bench(m):
    """a low bench with two iron combs and a hank of hemp drawn through one, 1.4 by .45 by .9 m"""
    m.stick('silver', (-.7, .655, -.115), (.7, .655, -.115), .21, .05, (0, 0, 1)); m.stick('silver', (-.7, .655, .11), (.7, .655, .11), .21, .05, (0, 0, 1))
    for x in (-.56, .56):
        for z in (-1, 1): m.stick('tar', (x * 1.1, 0, z * .2), (x, .63, z * .13), .06, .06)
        m.stick('tar', (x, .6, -.2), (x, .6, .2), .06, .05); m.stick('tar', (x * 1.06, .22, -.17), (x * 1.06, .22, .17), .04, .03)
    m.stick('tar', (-.6, .22, 0), (.6, .22, 0), .05, .03, (0, 0, 1))
    for x, n in ((-.33, 4), (.3, 5)):
        m.slab('tar', (x - .15, .68, -.09), (x + .15, .725, .09)); m.slab('rust', (x - .12, .725, -.07), (x + .12, .732, .07))
        for i in range(6):
            for j in range(n):
                p = (x - .1 + i * .04, .73, -.052 + j * .104 / (n - 1)); q = [add(p, (math.cos(e) * .0055, 0, math.sin(e) * .0055)) for e in (0, 2.1, 4.2)]; t = add(p, (.004, .165, 0))
                for a, b in ((0, 1), (1, 2), (2, 0)): m.quad('rust', q[b], q[a], t, t, ((.4, .5), (.45, .5), (.45, .4), (.4, .4)), (1.2, 1.2, 1.2))
    # the hank: from the left comb over the end of the bench, combed out; loose tow on the bench
    def f(u, v):
        x = -.2 - u * .62; y = .8 - max(0, u - .22) * .05 if u < .72 else .775 - (u - .72) ** 1.4 * 1.9; z = (v - .5) * (.09 + .13 * math.sin(math.pi * min(1, u * .9 + .1))); return [x, y + .035 * math.cos((v - .5) * 3) + .008 * math.sin(v * 26 + u * 5), z]
    for i in range(9):
        for j in range(6): a, b, c, d = i / 9, (i + 1) / 9, j / 6, (j + 1) / 6; q = [f(a, d), f(b, d), f(b, c), f(a, c)]; uv = [(d, FOLD(a * 1.6)), (d, FOLD(b * 1.6)), (c, FOLD(b * 1.6)), (c, FOLD(a * 1.6))]; q = [q[1], q[0], q[3], q[2]]; uv = [uv[1], uv[0], uv[3], uv[2]]; m.quad('fibre', *q, uv); m.quad('fibre', q[1], q[0], q[3], q[2], [uv[1], uv[0], uv[3], uv[2]], (.6, .6, .6))
    m.tube('fibre', [(-.2, .8, 0), (-.05, .775, .02), (.12, .72, .05), (.16, .7, .12)], lambda t: .035 * (1 - t * .6), 6); m.pillow('fibre', (.54, .68, .05), (.2, .1, .17), 3, 2.4, rep=.7); ring(m, (.52, .7, -.12), .075, .014, 2, 12, 5); ring(m, (.52, .725, -.12), .07, .014, 4, 12, 5)


def rope_coil(m):
    """a thick rope laid down in a coil, .8 m across and .35 high"""
    r = .036
    for j in range(5): ring(m, (.006 * (-1) ** j, r + j * .064, .005 * (j % 3 - 1)), .36 - (j == 4) * .012, r, j % 8, 20, 5)
    for j, R in enumerate((.29, .222)): ring(m, (0, .245 - j * .03, 0), R, r, 5 + j, 16, 5)
    m.tube('rope', [(.285, .31, .19), (.36, .325, .06), (.405, .24, -.02), (.42, .1, .03), (.44, .036, .16), (.4, .036, .3)], r, 6, .3, ends=True, row=3)
    for a in (.4, 2.5, 4.6): c, s = math.cos(a), math.sin(a); m.tube('fibre', [(c * q, y, s * q) for q, y in ((.32, .36), (.39, .345), (.402, .2), (.402, .02))], .009, 4)


def rope_hank(m):
    """a hank of rope for a peg, .5 m long, bound in the middle; it hangs from its top"""
    r = random.Random(4)
    for i in range(6):
        w, z, l = r.uniform(.07, .115), (i - 2.5) * .021, r.uniform(.44, .5); p = []
        for k in range(14): a = k / 14 * math.tau; p.append((math.sin(a) * w * (1 - .25 * math.cos(a)), -l / 2 + math.cos(a) * (l / 2 - .012), z + .01 * math.sin(a * 2 + i)))
        m.tube('rope', p, .0125, 5, .3, closed=True, row=i)
    for j in range(5): m.tube('rope', [(math.cos(k / 10 * math.tau) * .088, -.2 - j * .023, math.sin(k / 10 * math.tau) * .072) for k in range(10)], .0125, 5, .3, closed=True, row=j)


def hemp_bale(m):
    """a bale of raw hemp, .8 by .5 by .5 m, tied with three ropes"""
    m.pillow('fibre', (0, 0, 0), (.78, .48, .48), 6, 5, rep=1.4)
    for x in (-.24, .02, .25): m.tube('rope', [(x + .01 * math.sin(k), .24 + math.sin(k / 16 * math.tau) * .245 / max(abs(math.sin(k / 16 * math.tau)), abs(math.cos(k / 16 * math.tau))) ** .8, math.cos(k / 16 * math.tau) * .245 / max(abs(math.sin(k / 16 * math.tau)), abs(math.cos(k / 16 * math.tau))) ** .8) for k in range(16)], .012, 5, .3, closed=True)
    r = random.Random(3)
    for s in (-1, 1):
        for _ in range(9): y, z = r.uniform(.08, .42), r.uniform(-.17, .17); m.tube('fibre', [(s * .36, y, z), (s * (.395 + r.uniform(0, .02)), y - .03, z + r.uniform(-.05, .05)), (s * .4, y - .09, z + r.uniform(-.07, .07))], lambda t: .013 * (1.1 - t), 4)


# ---- what hangs under the floors: from its top, finished below ----
def pulley_block(m):
    """a wooden block with its wheel, a ring above and an iron hook below, .25 by .15 by .5 m"""
    m.tube('rust', [(math.sin(a) * .032, -.04 + math.cos(a) * .032, 0) for a in [k / 9 * math.tau for k in range(9)]], .008, 5, closed=True); line = [(.03, -.09), (.075, -.1), (.115, -.16), (.12, -.22), (.1, -.29), (.05, -.34), (.02, -.345)]
    for s in (-1, 1):  # two cheeks, rounded
        z0, z1 = s * .03, s * .058; pts = [(x, y) for x, y in line] + [(-x, y) for x, y in line[::-1]]; n = len(pts); mid = (0, -.22)
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]; uv = [(.5 + (q[0]) * 2.4, .5 + (q[1] + .22) * 2.4) for q in (mid, a, b)]; o, w = (0, 0, s), z1; q = [(*mid, w), (*a, w), (*b, w), (*b, w)]; t = [uv[0], uv[1], uv[2], uv[2]]
            if s > 0: q, t = [q[0], q[2], q[1], q[1]], [t[0], t[2], t[1], t[1]]
            m.quad('silver', *q, t, W, [o] * 4); e = [(*a, z0), (*b, z0), (*b, z1), (*a, z1)]; e = e if s < 0 else [e[1], e[0], e[3], e[2]]; m.quad('silver', *e, ((.1, .2), (.2, .2), (.2, .4), (.1, .4)), (.85, .85, .85))
        m.turned('rust', (0, -.22, 0), [(.022, s * .058), (.022, s * .073), (0, s * .074)][::s], 8, 'z')
    m.turned('tar', (0, -.21, 0), [(.085, -.022), (.105, -.026), (.092, 0), (.105, .026), (.085, .022)], 14, 'z', rep=2); m.stick('rust', (0, -.075, 0), (0, -.11, 0), .04, .1, (1, 0, 0)); m.stick('rust', (0, -.33, 0), (0, -.37, 0), .035, .08, (1, 0, 0))
    m.tube('rust', [(0, -.365, 0), (0, -.4, 0), (.03, -.415, 0), (.048, -.445, 0), (.036, -.48, 0), (0, -.492, 0), (-.032, -.475, 0), (-.042, -.445, 0)], lambda t: .013 - t * .006, 6, ends=True)


def hand_winch(m):
    """a winch on two beams under a floor, rope on its drum, cranks at both ends, .9 by .5 by .6 m"""
    for x in (-.27, .27):
        m.stick('tar', (x, -.045, -.25), (x, -.045, .25), .08, .09)
        for z in (-.13, .13): m.stick('silver', (x, -.09, z), (x, -.44, z * .45), .055, .045, (1, 0, 0))
        m.stick('silver', (x, -.4, -.11), (x, -.4, .11), .06, .1); m.turned('rust', (x, -.38, 0), [(.045, -.036), (.045, .036)], 9, 'x')
    m.turned('silver', (0, -.38, 0), [(.0, -.235), (.15, -.235), (.15, -.205), (.075, -.2), (.075, .2), (.15, .205), (.15, .235), (0, .235)], 14, 'x', rep=2)
    m.turned('rope', (0, -.38, 0), [(.094, -.2), (.094, 0), (.094, .2)], 14, 'x', rep=2, v=(.02, .98))
    m.tube('rope', [(.124, -.38, .092), (.12, -.48, .1), (.12, -.6, .1)], .019, 5, .3, ends=True)
    m.tube('rust', [(-.36, -.38, 0), (.36, -.38, 0)], .016, 6, ends=True); crank(m, (.352, -.38, 0), 1, .17, .09); m.stick('rust', (-.352, -.38, 0), (-.352, -.21, 0), .03, .016, (0, 0, 1)); m.tube('silver', [(-.36, -.21, 0), (-.45, -.21, 0)], .018, 6, ends=True)
    # a toothed wheel and its pawl
    for i in range(9): a = i / 9 * math.tau; m.stick('rust', (.225, -.38 + math.sin(a) * .1, math.cos(a) * .1), (.225, -.38 + math.sin(a + .25) * .135, math.cos(a + .25) * .135), .02, .03, (1, 0, 0), skip='a')
    m.turned('rust', (.225, -.38, 0), [(.105, -.011), (.105, .011), (0, .012)], 12, 'x'); m.stick('rust', (.225, -.13, .05), (.225, -.25, .055), .02, .03)


def carry_basket(m):
    """a wide basket on four cords that meet in a ring, .6 by .6 by 1.1 m, its floor woven too"""
    y0, y1 = -1.1, -.76; m.turned('weave', (0, 0, 0), [(0, y0 + .02), (.2, y0), (.235, y0 + .02), (.285, y1)], 16, rep=3); m.turned('weave', (0, 0, 0), [(.275, y1), (.225, y0 + .04), (0, y0 + .035)], 16, tint=(.55, .55, .55), rep=3)
    m.tube('rope', [(math.cos(k / 16 * math.tau) * .284, y1, math.sin(k / 16 * math.tau) * .284) for k in range(16)], .015, 5, .3, closed=True); m.tube('rope', [(math.cos(k / 16 * math.tau) * .262, y0 + .16, math.sin(k / 16 * math.tau) * .262) for k in range(16)], .009, 4, .3, closed=True)
    for i in range(4): a = i / 4 * math.tau + .785; c, s = math.cos(a), math.sin(a); m.tube('rope', [(c * .24, y0 + .05, s * .24), (c * .286, y1 + .02, s * .286), (c * .16, -.4, s * .16), (c * .012, -.075, s * .012)], .009, 4, .3)
    m.tube('rust', [(math.sin(k / 9 * math.tau) * .03, -.04 + math.cos(k / 9 * math.tau) * .032, 0) for k in range(9)], .008, 5, closed=True); m.tube('rope', [(0, -.07, 0), (0, -.14, 0)], .02, 6, .3)


def food_safe(m):
    """a food safe of wood and wire mesh on four short irons, .6 by .45 by .6 m"""
    w, d, a, b = .3, .225, -.57, -.09; m.slab('silver', (-w, b, -d), (w, b + .02, d)); m.slab('silver', (-w, a - .02, -d), (w, a, d))
    for x in (-w + .02, w - .02):
        for z in (-d + .02, d - .02): m.stick('silver', (x, a, z), (x, b, z), .04, .04, skip='ab'); m.tube('rust', [(x, b + .02, z), (x, -.008, z)], .008, 5); m.turned('rust', (x, -.012, z), [(.022, 0), (.022, .012), (0, .012)], 7)
    k = lambda m_, *q: m.quad('mesh', *q, ((.02, .98), (.98, .98), (.98, .02), (.02, .02)), m_)
    k(W, (-w + .03, a, d - .02), (w - .03, a, d - .02), (w - .03, b, d - .02), (-w + .03, b, d - .02)); k((.8, .8, .8), (w - .03, a, -d + .02), (-w + .03, a, -d + .02), (-w + .03, b, -d + .02), (w - .03, b, -d + .02))
    for s in (-1, 1): q = [(s * (w - .02), a, s * d), (s * (w - .02), a, -s * d), (s * (w - .02), b, -s * d), (s * (w - .02), b, s * d)]; k((.9, .9, .9), *q)
    m.stick('silver', (0, a, d - .012), (0, b, d - .012), .04, .024, skip='ab'); m.stick('silver', (-w + .03, a + .24, d - .014), (w - .03, a + .24, d - .014), .03, .02, (0, 1, 0), skip='ab'); m.stick('silver', (-w + .03, a + .24, 1 - 1 - d + .014), (w - .03, a + .24, -d + .014), .03, .02, (0, 1, 0), skip='ab')
    m.turned('rust', (.045, a + .28, d), [(.012, 0), (.014, .012), (0, .02)], 7, 'z')
    for y in (a + .1, b - .1): m.slab('rust', (-w + .005, y, d - .002), (-w + .07, y + .025, d + .006))


# ---- the yards at the cliff's foot ----
def roof(m, mat, x0, x1, y0, y1, z0, z1, rep, tint=W, under='silver'):
    """a leaning roof's sheet: low before (z1, y0), high behind (z0, y1), with an underside"""
    n = rep
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; u = ((.02, .98), (.98, .98), (.98, .02), (.02, .02)) if i % 2 == 0 else ((.98, .98), (.02, .98), (.02, .02), (.98, .02)); m.quad(mat, (a, y0, z1), (b, y0, z1), (b, y1, z0), (a, y1, z0), u, tint); m.quad(under, (b, y0 - .02, z1), (a, y0 - .02, z1), (a, y1 - .02, z0), (b, y1 - .02, z0), tint=(.5, .5, .5))
    m.quad(mat, (x0, y0 - .02, z1), (x1, y0 - .02, z1), (x1, y0, z1), (x0, y0, z1), ((.02, .5), (.98, .5), (.98, .48), (.02, .48)), by(tint, .8))
    for s, x in ((-1, x0), (1, x1)): q = [(x, y0 - .02, z1), (x, y1 - .02, z0), (x, y1, z0), (x, y0, z1)]; q = q if s > 0 else [q[1], q[0], q[3], q[2]]; m.quad(mat, *q, ((.02, .5), (.98, .5), (.98, .48), (.02, .48)), by(tint, .8))


def hen_coop(m):
    """a coop on legs, slats before the run, a small door with a ladder, 1.3 by .8 by .9 m"""
    for x in (-.58, .58):
        for z in (-.33, .33): m.stick('tar', (x, 0, z), (x, .74 if z > 0 else .86, z), .06, .06, skip='ab')
    m.slab('silver', (-.6, .24, -.35), (.6, .28, .35)); m.slab('straw', (-.57, .28, -.3), (.57, .3, .32), skip='abd')
    m.quad('silver', (.6, .28, -.35), (-.6, .28, -.35), (-.6, .85, -.35), (.6, .85, -.35)); m.quad('silver', (-.58, .3, -.34), (.58, .3, -.34), (.58, .84, -.34), (-.58, .84, -.34), tint=(.3, .28, .25))
    for s in (-1, 1): q = [(s * .6, .28, s * .35), (s * .6, .28, -s * .35), (s * .6, .73 if s < 0 else .85, -s * .35), (s * .6, .85 if s < 0 else .73, s * .35)]; q = q; m.quad('silver', *q); i = [(s * .585, p[1], p[2]) for p in (q[1], q[0], q[3], q[2])]; m.quad('silver', *i, tint=(.35, .32, .3))
    m.slab('silver', (-.6, .28, .335), (-.06, .73, .355), 'y', skip='d'); m.slab('tar', (-.45, .3, .352), (-.2, .62, .362), 'y', (.35, .3, .28)); m.slab('silver', (-.06, .69, .335), (.6, .73, .355)); m.slab('silver', (-.06, .28, .335), (.6, .33, .355))
    for i in range(9): x = .0 + i * .07; m.stick('bamboo', (x, .32, .345), (x, .7, .345), .02, .02, skip='ab')
    m.stick('silver', (-.325, .29, .36), (-.325, .02, .62), .17, .02, skip='')
    for i in range(4): t = (i + .7) / 4.4; m.stick('tar', (-.41, .29 - t * .27 + .015, .36 + t * .26), (-.24, .29 - t * .27 + .015, .36 + t * .26), .02, .015, (0, 1, 1), skip='ab')
    roof(m, 'tin', -.65, .65, .74, .88, -.4, .4, 2)


def hand_pump(m):
    """an iron hand pump on a stone trough, 1.1 by .6 by 1.2 m"""
    X, Z, h = .55, .3, .42
    for s in (-1, 1):
        q = [(-X, 0, Z), (X, 0, Z), (X, h, Z), (-X, h, Z)] if s > 0 else [(X, 0, -Z), (-X, 0, -Z), (-X, h, -Z), (X, h, -Z)]; m.quad('stone', *q); e = [(s * X, 0, s * Z), (s * X, 0, -s * Z), (s * X, h, -s * Z), (s * X, h, s * Z)]; m.quad('stone', *e, ((.02, .98), (.6, .98), (.6, .3), (.02, .3)))
        m.quad('stone', *[(p[0] * .82 if abs(p[0]) else 0, p[1], p[2] * .7) for p in (q[1], q[0], q[3], q[2])], tint=(.5, .52, .48)); m.quad('stone', *[(p[0] * .82, p[1], p[2] * .7) for p in (e[1], e[0], e[3], e[2])], tint=(.5, .52, .48))
        z0, z1 = sorted((s * Z, s * Z * .7)); m.quad('stone', (-X, h, z1), (X, h, z1), (X, h, z0), (-X, h, z0), ((.02, .4), (.98, .4), (.98, .2), (.02, .2)), (1.1, 1.1, 1.1)); x0, x1 = sorted((s * X, s * X * .82)); m.quad('stone', (x0, h, Z * .7), (x1, h, Z * .7), (x1, h, -Z * .7), (x0, h, -Z * .7), ((.02, .9), (.2, .9), (.2, .2), (.02, .2)), (1.1, 1.1, 1.1))
    m.quad('water', (-X * .82, h - .1, Z * .7), (X * .82, h - .1, Z * .7), (X * .82, h - .1, -Z * .7), (-X * .82, h - .1, -Z * .7), tint=(.035, .045, .04))
    c = (-.36, 0, -.24); m.turned('rust', (c[0], .42, c[2]), [(.1, 0), (.1, .025), (.045, .04), (.045, .3), (.075, .33), (.08, .52), (.095, .53), (.095, .56), (.03, .6), (0, .61)], 10); m.tube('rust', [(c[0], .8, c[2]), (c[0] + .1, .82, c[2] + .06), (c[0] + .2, .8, c[2] + .12), (c[0] + .23, .71, c[2] + .14)], .027, 7)
    m.tube('rust', [(c[0], 1.0, c[2]), (c[0], 1.16, c[2])], .012, 5); m.stick('rust', (c[0] - .07, .96, c[2]), (c[0] - .07, 1.12, c[2]), .04, .02); p = [(c[0] + .06, 1.17, c[2]), (c[0] - .07, 1.12, c[2]), (c[0] - .16, 1.0, c[2] + .02), (c[0] - .185, .78, c[2] + .03), (c[0] - .17, .62, c[2] + .03)]; m.tube('rust', p, .013, 6, ends=True)


def firewood(m):
    """split wood stacked between four stakes, 1.6 by .45 by 1 m"""
    X, Z, h = .74, .2, .86; r = random.Random(6)
    for s in (-1, 1):
        for i in range(2): a, b = (-X, 0) if (i == 0) else (0, X); f = ((.02, .98), (.98, .98), (.98, .02), (.02, .02)) if (i == 0) == (s > 0) else ((.98, .98), (.02, .98), (.02, .02), (.98, .02)); q = [(a, .06, Z), (b, .06, Z), (b, h, Z), (a, h, Z)] if s > 0 else [(b, .06, -Z), (a, .06, -Z), (a, h, -Z), (b, h, -Z)]; m.quad('ends', *q, f)
        q = [(s * X, .06, s * Z), (s * X, .06, -s * Z), (s * X, h, -s * Z), (s * X, h, s * Z)]; m.quad('bark', *q, ((.02, .98), (.6, .98), (.6, .02), (.02, .02)), (.8, .8, .8))
        m.stick('silver', (-.8, .035, s * .14), (.8, .035, s * .14), .06, .07, (0, 0, 1))
        for x in (-.77, .77): m.stick('silver', (x, 0, s * .17), (x * 1.01, 1.0, s * .18), .045, .045)
    m.quad('bark', (-X, h, Z), (X, h, Z), (X, h, -Z), (-X, h, -Z), ((.02, .98), (.02, .02), (.6, .02), (.6, .98)), (.8, .8, .8))
    for i in range(11): x = -.67 + i * .134; R = r.uniform(.05, .075); y = h + R * .55 + (.055 if i % 4 == 1 else 0); z = r.uniform(-.02, .02); m.tube('bark', [(x, y, z - .215), (x + r.uniform(-.02, .02), y, z + .215)], R, 6, .45); [m.turned('ends', (x, y, z), [(R, s * .2155), (0, s * .217)][::s], 6, 'z', rep=.1, v=(.42, .52)) for s in (-1, 1)]


def bamboo_bundle(m):
    """a bundle of long bamboo poles, 4 m by .4 by .35, tied three times; it lies along x"""
    r = random.Random(8); n = 0
    for j, k in enumerate((5, 6, 4, 2)):
        for i in range(k): z = (i - (k - 1) / 2) * .072 + r.uniform(-.006, .006); y = .036 + j * .063; R = r.uniform(.028, .036); a, b = -1.98 + r.uniform(0, .22), 1.98 - r.uniform(0, .3); m.tube('bamboo', [(a, y, z), (0, y + r.uniform(-.008, .008), z + r.uniform(-.008, .008)), (b, y, z)], lambda t, R=R: R * (1.1 - .25 * t), 5, 1.1, ends=True, row=n % 7, tint=by(W, r.uniform(.8, 1.1))); n += 1
    for x in (-1.3, .05, 1.35):
        m.tube('rope', [(x, y, z) for z, y in ((-.21, .03), (-.225, .1), (-.17, .185), (-.07, .27), (.07, .27), (.17, .185), (.225, .1), (.21, .03), (.12, .004), (-.12, .004))], .016, 4, .3, closed=True)


def wheelbarrow(m):
    """a wooden barrow with an iron-shod wheel, 1.4 by .6 by .6 m; its handles look to -x"""
    for s in (-1, 1):
        m.stick('silver', (.52, .27, s * .1), (-.7, .47, s * .27), .05, .045, (0, 0, 1)); m.stick('tar', (-.28, .4, s * .2), (-.34, 0, s * .23), .05, .045, (0, 0, 1)); m.stick('rust', (.55, .24, s * .1), (.4, .3, s * .1), .05, .02, (0, 1, 0))
    c = (.5, .2, 0); m.turned('tar', c, [(0, -.03), (.05, -.05), (.05, -.022), (.165, -.022), (.165, .022), (.05, .022), (.05, .05), (0, .03)], 14, 'z', rep=2); m.turned('rust', c, [(.165, -.03), (.2, -.03), (.2, .03), (.165, .03), (.165, -.03)], 16, 'z', rep=3); m.tube('rust', [(.5, .2, -.13), (.5, .2, .13)], .013, 5, ends=True)
    # its box, wider above
    f0, f1, t0, t1, y0, y1 = -.34, .26, -.42, .4, .38, .6
    lo = [(f0, y0 + .03, .2), (f1, y0 - .06, .2), (f1, y0 - .06, -.2), (f0, y0 + .03, -.2)]; hi = [(t0, y1, .29), (t1, y1 - .04, .29), (t1, y1 - .04, -.29), (t0, y1, -.29)]
    for i in range(4): j = (i + 1) % 4; q = [lo[i], lo[j], hi[j], hi[i]]; m.quad('silver', *q, ((.98, .02), (.98, .98), (.6, .98), (.6, .02))); k = [add(by(p, .96), (0, .02, 0)) for p in (lo[j], lo[i], hi[i], hi[j])]; m.quad('silver', *k, ((.98, .02), (.98, .98), (.6, .98), (.6, .02)), (.6, .6, .6))
    m.quad('silver', *lo, tint=(.6, .6, .6)); m.quad('silver', *[add(p, (0, .02, 0)) for p in lo], tint=(.7, .7, .7)); m.quad('silver', *[lo[i] for i in (3, 2, 1, 0)], tint=(.5, .5, .5))


# ---- roofs over the gap: seen from far, and from above ----
def pigeon_loft(m):
    """a loft on stilts with two rows of holes and a landing board, 1.5 by 1 by 1.6 m"""
    for x in (-.62, .62):
        for z in (-.36, .36): m.stick('tar', (x, 0, z), (x, .5, z), .08, .08, skip='ab')
    a, b0, b1, w, d = .5, 1.32, 1.52, .7, .42; m.quad('silver', (-w, a, d), (w, a, d), (w, b0, d), (-w, b0, d)); m.quad('silver', (w, a, -d), (-w, a, -d), (-w, b1, -d), (w, b1, -d)); m.quad('silver', (-w, a, -d), (w, a, -d), (w, a, d), (-w, a, d), tint=(.5, .5, .5))
    for s in (-1, 1): m.quad('silver', (s * w, a, s * d), (s * w, a, -s * d), (s * w, b1 if s > 0 else b0, -s * d), (s * w, b0 if s > 0 else b1, s * d), tint=(.9, .9, .9))
    for j, y in enumerate((.72, 1.04)):
        for i in range(4): x = -.5 + i * .23; m.quad('hole', (x - .06, y, d + .004), (x + .06, y, d + .004), (x + .06, y + .15, d + .004), (x - .06, y + .15, d + .004), tint=(.02, .017, .014))
        m.slab('bone', (-.64, y - .05, d), (.36, y - .025, d + .14), skip='')
    m.quad('mesh', (.4, .6, d + .006), (.64, .6, d + .006), (.64, 1.24, d + .006), (.4, 1.24, d + .006), ((.02, .98), (.5, .98), (.5, .02), (.02, .02)))
    for x in (.39, .65): m.stick('bone', (x, .58, d + .01), (x, 1.26, d + .01), .03, .02, skip='abd')
    roof(m, 'tin', -.75, .75, 1.35, 1.58, -.5, .5, 2)


def weighed_tarp(m):
    """a faded tarpaulin over something low, held by stones, 2 by 1.5 by .3 m"""
    r = random.Random(2); f = lambda u, v: [(u - .5) * 1.96 + .02 * math.sin(v * 9), .012 + .2 * max(0, math.sin(math.pi * u)) ** .7 * max(0, math.sin(math.pi * v)) ** .6 * (.75 + .25 * math.sin(u * 7 + v * 4)), (.5 - v) * 1.46 + .02 * math.sin(u * 8)]; n, k = 7, 5
    g = lambda u, v: unit(cross(sub(f(u + .01, v), f(u - .01, v)), sub(f(u, v + .01), f(u, v - .01))))
    for i in range(n):
        for j in range(k): c = [(i / n, j / k), ((i + 1) / n, j / k), ((i + 1) / n, (j + 1) / k), (i / n, (j + 1) / k)]; m.quad('tarp', *[f(*p) for p in c], [(.02 + .96 * u, .98 - .96 * v) for u, v in c], W, [g(*p) for p in c])
    for u, v in ((.05, .06), (.5, .05), (.95, .07), (.96, .5), (.94, .94), (.45, .95), (.05, .93), (.04, .45)): p = f(u, v); s = r.uniform(.07, .1); m.turned('stone', (p[0], p[1] - .01, p[2]), [(s, 0), (s * .85, s * .85), (0, s * 1.15)], 5, rep=.5)


def stove_pipe(m):
    """a bent stove pipe with a hat, .3 by .3 by 1.4 m"""
    m.turned('rust', (0, 0, 0), [(.12, 0), (.12, .015), (.075, .05)], 9); m.tube('bone', [(0, 0, 0), (0, .5, 0), (.012, .6, 0), (.06, .74, 0), (.072, .84, 0), (.072, 1.25, 0)], .062, 7, .8)
    for y, x in ((.32, 0), (.95, .072)): m.turned('rust', (x, y, 0), [(.063, 0), (.071, .004), (.071, .03), (.063, .034)], 7)
    for i in range(3): a = i / 3 * math.tau; m.stick('rust', (.072 + math.cos(a) * .055, 1.22, math.sin(a) * .055), (.072 + math.cos(a) * .075, 1.33, math.sin(a) * .075), .014, .006, skip='ab')
    m.turned('rust', (.072, 1.31, 0), [(.0, .0), (.115, 0), (.115, .008), (.03, .08), (0, .09)], 9)


if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in (rope_wheel, rope_bench, rope_coil, rope_hank, hemp_bale, pulley_block, hand_winch, carry_basket, food_safe, hen_coop, hand_pump, firewood, bamboo_bundle, wheelbarrow, pigeon_loft, weighed_tarp, stove_pipe):
        m = Village(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); P = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:15}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in P) - min(p[k] for p in P):.2f}' for k in range(3)))
