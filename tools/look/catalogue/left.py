"""What somebody left who went in a hurry, for a door in the Black Streets: a wicker basket on its side, white bowls with a blue rim, one of them broken, a pair
of slippers, blank scraps of paper on a post. It wears the painted sheets of the Black Streets, the foundry and the keepers; the paper is made here.

  python3 -I tools/look/catalogue/left.py <painted> <out>    then make.mjs with left.json"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
PAINTED, OUT = sys.argv[1:3]
from kit import add, by, cross, flat, kit, sub, unit, write, TAU
OF = lambda sheet, box: (f'{PAINTED}/{sheet}/mockup.png', box)
CELLS = ['clothes', 'willow', 'bowl', 'tiles', 'mould', 'pipes', 'ends', 'fuses', 'meter', 'door', 'altar', 'boards', 'ticking', 'windmill', 'tin', 'sack']
PARTS = {'glaze': (530, 70, 750, 240), 'cobalt': (540, 18, 740, 32)}


def paper():
    """old paper with nothing on it: cream, browner at its edges, folded twice each way"""
    r = random.Random(7); q = Image.new('L', (256, 256), 128); q.putdata([128 + r.randrange(-26, 27) for _ in range(65536)]); fine = q.filter(ImageFilter.GaussianBlur(1)); wide = q.resize((16, 16)).resize((256, 256), Image.BICUBIC)
    fold = Image.new('L', (256, 256), 128); d = ImageDraw.Draw(fold)
    for k in (64, 192): d.line([(k, 0), (k + 3, 256)], 92, 2); d.line([(k + 2, 0), (k + 5, 256)], 158, 2); d.line([(0, k), (256, k - 3)], 92, 2); d.line([(0, k + 2), (256, k - 1)], 158, 2)
    fold = fold.filter(ImageFilter.GaussianBlur(1.1)); o = Image.new('RGB', (256, 256)); F, G, H = fine.load(), wide.load(), fold.load(); P = o.load()
    for y in range(256):
        for x in range(256):
            e = min(x % 128, 127 - x % 128, y % 128, 127 - y % 128); l = 1 + (F[x, y] - 128) / 300 + (G[x, y] - 128) / 160 + (H[x, y] - 128) / 260 - max(0, 14 - e) / 90
            P[x, y] = tuple(max(0, min(255, round(c * l ** g))) for c, g in ((214, .9), (199, 1), (166, 1.25)))
    return o


Left = kit(f'{PAINTED}/black/mockup.png', CELLS, PARTS, ('cobalt',), {'wicker': OF('slag', (6, 6, 250, 250)), 'leather': OF('keeper', (530, 285, 750, 365)), 'insole': OF('keeper', (75, 640, 145, 762)), 'paper': paper()})
ring = lambda r, z, n: [(math.cos(i / n * TAU) * r, math.sin(i / n * TAU) * r, z) for i in range(n)]


def left_basket(m):
    """a wicker basket on its side, empty, its opening to +z: .62 wide, .7 deep, .6 high"""
    n = 14; S = [(.2, -.34), (.268, -.2), (.298, .02), (.288, .2), (.272, .33)]; o = (0, .302, 0)
    m.turned('wicker', o, S, n, 'z', (1.2, 1.12, 1.0), 6); m.turned('wicker', o, [(0, -.335), (.2, -.34)][::-1], n, 'z', (.8, .74, .66), 4)
    I = [(r - .014, z) for r, z in S][::-1]
    for a, b, c, v in zip(I, I[1:], (.72, .55, .42, .32), ((.75, 1), (.5, .75), (.25, .5), (0, .25))): m.turned('wicker', o, [a, b], n, 'z', by((1.15, 1.02, .85), c), 6, v)
    m.turned('wicker', o, [(.187, -.325), (0, -.322)], n, 'z', (.34, .3, .25), 4)
    for i in range(n):
        a = i / n * TAU; put = lambda r, z: add(o, (math.cos(a) * r, math.sin(a) * r, z))
        m.tube('wicker', [put(r + .003, z) for r, z in S], .009, 3, .3, (1.35, 1.22, 1.05)); m.tube('wicker', [put(r - .02, z) for r, z in S[1:]], .009, 3, .3, (.8, .7, .56))
    for r, z, w, c in ((.274, .335, .019, 1.4), (.302, .02, .011, 1.25), (.21, -.335, .014, 1.05)): m.tube('wicker', [add(o, p) for p in ring(r, z, n)], w, 5 if w > .015 else 3, .25, by((.86, .78, .66), c), closed=True)


SHELL = [(.062, .012), (.112, .04), (.142, .086)]
def bowl(m):
    m.turned('glaze', (0, 0, 0), [(.055, 0), (.062, .012)], 14, tint=(.9, .92, .95)); m.turned('glaze', (0, 0, 0), SHELL, 14, tint=(1.22, 1.24, 1.26), rep=2)
    m.turned('glaze', (0, 0, 0), [(.137, .086), (.106, .042), (.055, .018), (0, .015)], 14, tint=(1.2, 1.22, 1.25), rep=2); m.tube('cobalt', [(x, .087, y) for x, y, z in ring(.14, 0, 14)], .0065, 4, .3, (1.1, 1.15, 1.35), closed=True)
def shard(a, low, r, over=0):
    """a piece of a bowl `a` radians wide, from `low` (0 at its foot, 1 at its rim) up to the rim, or a piece with no rim; `over`: its outside is the side that is seen"""
    def make(m):
        top = .82 if low == .25 else 1; prof = lambda t: tuple(p + (q - p) * (t * 2 % 1 if t < 1 else 1) for p, q in zip(*(SHELL[:2] if t < .5 else SHELL[1:]))); E = [0, r.uniform(.4, .6), 1]
        P = [[(math.cos((e - .5) * a) * R, h, math.sin((e - .5) * a) * R) for e in E for R, h in [prof(max(0, min(1, low + (top - low) * k / 2 + (r.uniform(-.1, .1) if k < 2 and e else 0))))]] for k in range(3)]
        for k in range(2):
            for i in range(2):
                q = [P[k][i], P[k][i + 1], P[k + 1][i + 1], P[k + 1][i]]; up = unit(cross(sub(q[1], q[0]), sub(q[3], q[0]))); up = by(up, (1 if up[1] > 0 else -1) * (-1 if over else 1)); m.quad('glaze', *q, ((i / 2, 1 - k / 2), (i / 2 + .5, 1 - k / 2), (i / 2 + .5, .5 - k / 2), (i / 2, .5 - k / 2)), (1.2, 1.22, 1.25), [up] * 4)
        if top == 1: m.tube('cobalt', P[2], .006, 3, .3, (1.1, 1.15, 1.35))
    return make
def left_bowls(m):
    """two whole bowls, one leaning on the other, and nine shards of a third, 1.3 x .7 m, flat on the ground"""
    r = random.Random(4); m.set(bowl, (-.42, 0, -.14)); m.set(bowl, (-.245, .052, .075), 24, 39)
    for i, (x, z, a, low, over) in enumerate(((.02, .1, 1.3, .1, 0), (.2, -.12, 1.0, .3, 1), (.3, .2, 1.2, .0, 0), (.42, -.02, .8, .5, 1), (.1, .3, .7, .4, 0), (.56, .16, .9, .2, 0), (.12, -.28, .6, .25, 1), (.5, -.24, .7, .25, 0), (.6, -.08, .5, .25, 1))):
        s = Left(); roll = -38 if over == 0 else 142; s.set(lambda q: q.set(shard(a, low, random.Random(i), over), (-.11, -.045, 0)), (0, 0, 0), 0, 0, roll)
        foot = min(p[1] for q in s.parts.values() for p in q[0]); m.set(lambda q: q.set(shard(a, low, random.Random(i), over), (-.11, -.045, 0)), (x, .001 - foot, z), 0, r.uniform(0, 360), roll)


def slipper(side):
    def make(m):
        """.255 long, its toe at +z"""
        L = [(-.036, -.1), (-.02, -.123), (.02, -.123), (.036, -.1), (.036, -.04), (.043, .04), (.044, .085), (.03, .12), (0, .132), (-.03, .118), (-.042, .08), (-.038, .02), (-.034, -.04)]; L = [(x * side, z) for x, z in L]; n = len(L)
        for (x, z), (X, Z) in zip(L, L[1:] + L[:1]): out = unit((x + X, 0, z + Z)); m.quad('leather', (x, 0, z), (X, 0, Z), (X * 1.04, .02, Z * 1.02), (x * 1.04, .02, z * 1.02), tint=(.36, .33, .31), n=[out] * 4)
        flat(m, 'insole', [(x * 1.04, .02, z * 1.02) for x, z in L], (0, .017, 0), (0, 1, 0), (.95, .72, .5), .26)
        rows = [(-.005, .05, .058), (.03, .052, .056), (.065, .0525, .05), (.1, .045, .04), (.126, .026, .027), (.137, .004, .019)]; K = 6
        P = [[(-math.cos(i / K * math.pi) * w, .012 + math.sin(i / K * math.pi) ** .8 * (h - .012), z - (.02 * abs(1 - i / K * 2) if j == 0 else 0)) for i in range(K + 1)] for j, (z, w, h) in enumerate(rows)]
        for j in range(len(rows) - 1):
            for i in range(K):
                q = [P[j + 1][i], P[j + 1][i + 1], P[j][i + 1], P[j][i]]; N = [unit((p[0] * 1.1, max(.012, p[1] - .012), .015 + max(0, p[2] - .06) * .5)) for p in q]; m.quad('leather', *q, [(c / K, 1 - .9 * d / 5) for c, d in ((i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j))], (.72, .69, .64), N)
        m.tube('leather', P[0], .0045, 3, .2, (.45, .42, .38))
    return make
def left_slippers(m):
    """a pair of worn slippers, one askew: .35 x .3 m"""
    m.set(slipper(1), (-.1, 0, -.01), 0, 8); m.set(slipper(-1), (.075, 0, .0), 0, -34)


def left_papers(m):
    """four blank scraps on a post, .45 wide, 1.1 high; each hangs by its top and curls away at a corner"""
    r = random.Random(11); n = 4
    for x, y, w, h, tip, corner in ((-.115, .93, .2, .3, 4, 0), (.115, .77, .19, .29, -6, 1), (-.1, .47, .19, .28, -3, 1), (.12, .17, .185, .3, 5, 0)):
        c, s = math.cos(math.radians(tip)), math.sin(math.radians(tip)); g = lambda i, j: (i / n - .5, j / n - .5); u0, v0 = r.choice((0, .5)), r.choice((0, .5)); G, F = [], []
        for j in range(n + 1):
            for i in range(n + 1):
                a, b = g(i, j); edge = i in (0, n) or j in (0, n); a += r.uniform(-.045, .045) * edge; b += r.uniform(-.045, .045) * edge
                if j == 0 and i == (n if corner else 0) and h > .29: a *= .72; b += .2
                far = max(0, (a if corner else -a) + .5 - b - .5 - .12); z = .004 + .03 * min(1, far / .75) ** 1.6 + .003 * (j % 2) * (.5 - b); G.append((x + a * w * c - b * h * s, y + a * w * s + b * h * c, z)); F.append((u0 + .5 * (a + .5), v0 + .5 * (.5 - b)))
        for j in range(n):
            for i in range(n):
                k = j * (n + 1) + i; q = [k, k + 1, k + n + 2, k + n + 1]; up = unit(cross(sub(G[q[1]], G[q[0]]), sub(G[q[3]], G[q[0]]))); m.quad('paper', *[G[e] for e in q], [tuple(max(.01, min(.99, t)) for t in F[e]) for e in q], (.72, .69, .64), [up] * 4)


write(OUT, Left, (left_basket, left_bowls, left_slippers, left_papers))
