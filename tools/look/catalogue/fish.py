"""What is sold and hung up in the Drowned Market's hall: fish and shells on ice, dried fish, laden boats, lamps, a scale. Fish, shells and cloth wear one painted sheet.

  python3 -I tools/look/catalogue/fish.py <painted> <out>    then make.mjs with drowned-market.json"""
import math, os, random, sys
from collections import deque
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from own import Model
import things
PAINTED, OUT = sys.argv[1:3]
PAGE = Image.open(f'{PAINTED}/fish/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
BASS, GROUPER, MACKEREL, POMFRET, SALTED, THIN, SQUID_DRY, SQUID, CRAB, PRAWN, CLAMS, MUSSELS, ICE, SHRIMPS, WEAVE, CLOTH = range(16)
ROPE, WOOD, TIN = (.2, .15, .085), (.62, .5, .42), (.42, .43, .43)
add = lambda *v: [sum(q) for q in zip(*v)]
by = lambda v, k: [q * k for q in v]
def unit(v): l = math.hypot(*v) or 1; return [q / l for q in v]


CUT = {}
def cut(i):
    """a thing out of the sheet: its picture, with its colours drawn out over the black ground, and where it stands in it, column by column"""
    if i in CUT: return CUT[i]
    x, y = i % 4 * 256, i // 4 * 256; im = PAGE.crop((x + 3, y + 3, x + 253, y + 253)); px = im.load(); w, h = im.size
    inside = [[max(px[a, b]) > 40 for a in range(w)] for b in range(h)]; seen = [[False] * w for _ in range(h)]; best = []
    for b in range(0, h, 3):
        for a in range(0, w, 3):
            if inside[b][a] and not seen[b][a]:
                q, got = deque([(a, b)]), []; seen[b][a] = True
                while q:
                    c, d = q.popleft(); got.append((c, d))
                    for e, f in ((c + 1, d), (c - 1, d), (c, d + 1), (c, d - 1)):
                        if 0 <= e < w and 0 <= f < h and inside[f][e] and not seen[f][e]: seen[f][e] = True; q.append((e, f))
                if len(got) > len(best): best = got
    own = set(best); q = deque(best); done = set(best)
    while q:
        c, d = q.popleft()
        for e, f in ((c + 1, d), (c - 1, d), (c, d + 1), (c, d - 1)):
            if 0 <= e < w and 0 <= f < h and (e, f) not in done: px[e, f] = px[c, d]; done.add((e, f)); q.append((e, f))
    x0, x1, y0, y1 = min(p[0] for p in best), max(p[0] for p in best) + 1, min(p[1] for p in best), max(p[1] for p in best) + 1
    CUT[i] = (im.crop((x0, y0, x1, y1)), {(a - x0, b - y0) for a, b in own}, x1 - x0, y1 - y0); return CUT[i]


def fish(m, i, at, along, up, length, fat=.16, n=8, both=False, tint=(1, 1, 1)):
    """one that lies or hangs: `along` from head to tail, `up` to its back; it bulges to along x up"""
    if i == SQUID_DRY: tint = [a * b for a, b in zip(tint, (1, .9, .68))]
    im, own, w, h = cut(i); k = f'fish {i}'; m.pictures[k] = im; along, up = unit(along), unit(up); out = [along[1] * up[2] - along[2] * up[1], along[2] * up[0] - along[0] * up[2], along[0] * up[1] - along[1] * up[0]]
    rows = []
    for j in range(n + 1):
        c = min(w - 1, max(0, round(j / n * (w - 1)))); ys = [b for b in range(h) if any((a, b) in own for a in range(max(0, c - 3), min(w, c + 4)))] or [h // 2]; t = j / n
        rows.append((c / w, min(ys) / h, (max(ys) + 1) / h, fat * length * max(.04, math.sin(math.pi * min(1, .1 + t * 1.02)) ** .8 if t < .88 else .04)))
    for s in ((1, -1) if both else (1,)):
        put = lambda u, v, z: add(at, by(along, (u - .5) * length), by(up, (.5 - v) * length * h / w), by(out, z * s)); N = lambda e: unit(add(by(out, s), by(up, e)))
        for a, b in zip(rows, rows[1:]):
            for (f0, z0, e0), (f1, z1, e1) in (((1, 0, -1), (.52, 1, 0)), ((.52, 1, 0), (0, 0, 1))):
                q = [(r[0], r[1] + (r[2] - r[1]) * f, z * r[3], e) for r, f, z, e in ((a, f0, z0, e0), (b, f0, z0, e0), (b, f1, z1, e1), (a, f1, z1, e1))]
                if s < 0: q = [q[1], q[0], q[3], q[2]]
                m.quad(k, *[put(u, v, z) for u, v, z, _ in q], [(u, v) for u, v, _, _ in q], tint, [N(e) for *_, e in q])


def crab(m, at, right, up, wide, tint=(1, 1, 1)):
    """seen from above in its picture: legs and claws flat, its shell a dome over them; `up` is where it looks"""
    im, own, w, h = cut(CRAB); m.pictures['fish crab'] = im.point(lambda q: min(255, round((q / 255) ** .72 * 255))); right, up = unit(right), unit(up); out = [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]]
    put = lambda u, v, z: add(at, by(right, (u - .5) * wide), by(up, (.5 - v) * wide * h / w), by(out, z)); n = 9
    for a in range(n):  # (upright strips of the picture, each as high as the crab is there: legs and claws in pieces)
        c0, c1 = a / n, (a + 1) / n; runs = []; col = [sum((c, b) in own for c in range(int(c0 * w), int(c1 * w), 2)) * 2 > (c1 - c0) * w * .35 for b in range(h)] + [False]; start = None
        for b, f in enumerate(col):
            if f and start is None: start = b
            if not f and start is not None:
                if b - start > h * .05: runs.append((start / h, b / h))
                start = None
        for v0, v1 in runs: m.quad('fish crab', put(c0, v1, .03), put(c1, v1, .03), put(c1, v0, .03), put(c0, v0, .03), ((c0, v1), (c1, v1), (c1, v0), (c0, v0)), tint, [out] * 4)
    ring = lambda e, r, z: put(.5 + math.cos(e) * r * .29, .52 - math.sin(e) * r * .3, z); uv = lambda e, r: (.5 + math.cos(e) * r * .29, .52 - math.sin(e) * r * .3)
    for j in range(10):
        e, f = j / 10 * math.tau, (j + 1) / 10 * math.tau; o = lambda t, s: unit(add(by(out, 1), by(right, math.cos(t) * s), by(up, math.sin(t) * s)))
        m.quad('fish crab', ring(e, 1, .025), ring(f, 1, .025), ring(f, .6, wide * .12), ring(e, .6, wide * .12), (uv(e, 1), uv(f, 1), uv(f, .6), uv(e, .6)), tint, [o(e, 1.2), o(f, 1.2), o(f, .5), o(e, .5)]); c = put(.5, .52, wide * .15)
        m.quad('fish crab', ring(e, .6, wide * .12), ring(f, .6, wide * .12), c, c, (uv(e, .6), uv(f, .6), (.5, .52), (.5, .52)), tint, [o(e, .5), o(f, .5), out, out])


def cell(m, i): k = f'fish {i}'; m.pictures[k] = PAGE.crop((i % 4 * 256 + 5, i // 4 * 256 + 5, i % 4 * 256 + 251, i // 4 * 256 + 251)); return k
FOLD = lambda v: abs((v % 2) - 1) * .96 + .02
def spread(m, i, f, nu, nv, su, sv, tint=(1, 1, 1)):
    """a surface f(u, v), its picture laid over it again and again, `su` by `sv` times, every other one mirrored; smooth"""
    k = cell(m, i); d = 1e-3
    def n(u, v): a, b = [(q - p) for p, q in zip(f(u - d, v), f(u + d, v))], [(q - p) for p, q in zip(f(u, v - d), f(u, v + d))]; return unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]])
    for a in range(nu):
        for b in range(nv): q = [(a / nu, b / nv), ((a + 1) / nu, b / nv), ((a + 1) / nu, (b + 1) / nv), (a / nu, (b + 1) / nv)]; m.quad(k, *[f(*p) for p in q], [(FOLD(u * su), FOLD(v * sv)) for u, v in q], tint, [n(*p) for p in q])


def heap(m, i, at, r, h, tint=(1, 1, 1), sides=12):
    """a round heap, its picture seen from above"""
    k = cell(m, i); R = ((1, 0), (.72, .62), (.36, .93), (0, 1)); rnd = random.Random(i + int(at[0] * 100)); bump = [[1 + rnd.uniform(-.09, .09) for _ in range(sides)] for _ in R]
    p = lambda j, a: (math.cos(a / sides * math.tau) * R[j][0], math.sin(a / sides * math.tau) * R[j][0])
    put = lambda j, a: (at[0] + p(j, a)[0] * r, at[1] + R[j][1] * h * (bump[j][a % sides] if j else 1), at[2] - p(j, a)[1] * r); up = lambda j, a: unit((p(j, a)[0] * h * 1.6, r * .9, -p(j, a)[1] * h * 1.6))
    for j in range(3):
        for a in range(sides): c = [(j, a), (j, a + 1), (j + 1, a + 1), (j + 1, a)]; m.quad(k, *[put(*q) for q in c], [(.5 + p(*q)[0] * .47, .5 - p(*q)[1] * .47) for q in c], tint, [up(*q) for q in c])


def basket(m, at, r, h, fill=None, tint=(1, 1, 1)):
    """round, woven, wider above; with a heap in it, or empty"""
    k = cell(m, WEAVE); n = 14; f = .78
    for a in range(n):
        e, g = a / n * math.tau, (a + 1) / n * math.tau; P = lambda t, R, y: (at[0] + math.cos(t) * R, at[1] + y, at[2] - math.sin(t) * R); u0, u1 = FOLD(a / n * 6), FOLD((a + 1) / n * 6); N = [(math.cos(t), -.2, -math.sin(t)) for t in (e, g, g, e)]
        m.quad(k, P(e, r * f, 0), P(g, r * f, 0), P(g, r, h), P(e, r, h), ((u0, .9), (u1, .9), (u1, .35), (u0, .35)), tint, N)
        if not fill: m.quad(k, P(g, r * f * .94, .02), P(e, r * f * .94, .02), P(e, r * .95, h), P(g, r * .95, h), ((u1, .9), (u0, .9), (u0, .35), (u1, .35)), by(tint, .5), [by(q, -1) for q in (N[1], N[0], N[0], N[1])])
    m.lathe('plain', at, [(r * 1.0, h - .02), (r * 1.05, h), (r * 1.0, h + .018), (r * .93, h + .01)], by((.15, .095, .04), tint[0]), n)
    if fill: heap(m, fill[0], (at[0], at[1] + h * .82, at[2]), r * .95, fill[1])
    else: m.lathe('plain', add(at, (0, .02, 0)), [(r * f * .94, 0), (0, .001)], (.1, .07, .035), n)


# ---- on the stalls ----
FRONT, BACK, HIGH = .06, .3, .9
top = lambda z: FRONT + (BACK - FRONT) * (.45 - z) / HIGH
SLOPE = unit((0, HIGH, BACK - FRONT)); DOWN = unit((0, -(BACK - FRONT), HIGH))
def tray(m, seed):
    """a tin tray 1.6 by .9 m that slants to the front, filled with crushed ice"""
    c = TIN; W, D = .8, .45
    for s in (-1, 1):
        q = [(s * W, 0, D), (s * W, 0, -D), (s * W, BACK + .05, -D), (s * W, FRONT + .05, D)]; q = q if s > 0 else [q[1], q[0], q[3], q[2]]; m.quad('steel', *q, tint=c); i = [(s * (W - .02), p[1], p[2]) for p in (q[1], q[0], q[3], q[2])]; m.quad('steel', *i, tint=by(c, .6)); r = [(s * (W - .02), FRONT + .05, D), (s * W, FRONT + .05, D), (s * W, BACK + .05, -D), (s * (W - .02), BACK + .05, -D)]; m.quad('steel', *(r if s > 0 else [r[1], r[0], r[3], r[2]]), tint=by(c, 1.2))
    m.box('steel', (-W, 0, D - .02), (W, FRONT + .045, D), c, skip='yxXz', size=.8); m.box('steel', (-W, .0, -D), (W, BACK + .05, -D + .02), c, skip='yxXz', size=.8)
    rnd = random.Random(seed); g = [[rnd.uniform(-.012, .02) for _ in range(8)] for _ in range(13)]
    def f(u, v):
        a, b = min(11.999, max(0, u * 12)), min(6.999, max(0, v * 7)); i, j = int(a), int(b); a -= i; b -= j; e = (g[i][j] * (1 - a) + g[i + 1][j] * a) * (1 - b) + (g[i][j + 1] * (1 - a) + g[i + 1][j + 1] * a) * b; z = D - .02 - v * (HIGH - .04); return ((u - .5) * (2 * W - .04), top(z) + .012 + e, z)
    spread(m, ICE, f, 12, 7, 4, 2.2, (.78, .8, .82))
    for _ in range(26): x, z = rnd.uniform(-.74, .74), rnd.uniform(-.4, .41); s = rnd.uniform(.008, .016); y = top(z) + .02; m.lathe('plain', (x, y - .004, z), [(s, 0), (s * .9, s), (0, s * 1.3)], (.3, .33, .35), 4)


def lay(m, i, x, z, length, turn=0, fat=.15, lift=.02, **k):
    """a fish on its side on the ice, head to the front, turned by so many degrees"""
    t = math.radians(turn); a = add(by(DOWN, -math.cos(t)), (math.sin(t), 0, 0)); u = add((-math.cos(t), 0, 0), by(DOWN, -math.sin(t))); fish(m, i, add((x, top(z), z), by(SLOPE, lift)), a, u, length, fat, **k)


def ice_fish(m):
    """whole fish in rows on crushed ice, 1.6 by .9 m, for a block of .9 m"""
    tray(m, 3); r = random.Random(5)
    for j in range(4): lay(m, BASS, -.62 + j * .135, .14 + r.uniform(-.02, .02), .5, r.uniform(-7, 7) - 8, .13, .03 + j * .006, n=9)
    lay(m, GROUPER, .02, .16, .5, 6, .17, .035, n=9); lay(m, GROUPER, .2, .13, .46, 12, .17, .04, n=9)
    for j in range(4): lay(m, POMFRET, .42 + j % 2 * .22, .27 - j // 2 * .23, .27, r.uniform(-14, 14), .1, .025, n=6)
    for j in range(9): lay(m, MACKEREL, -.66 + j * .095, -.27 + r.uniform(-.015, .015), .33, r.uniform(-6, 6), .12, .03 + j % 2 * .012, n=6)
    for j in range(3): lay(m, SQUID, .36 + j * .15, -.27, .33, r.uniform(-9, 9), .09, .03, n=6, tint=(.8, .85, .78))


def ice_shells(m):
    """crabs, prawns and baskets of shells on crushed ice, 1.6 by .9 m, for a block of .9 m"""
    tray(m, 8); r = random.Random(4)
    for x, z, w, t in ((-.6, .24, .3, 8), (-.27, .27, .28, -14), (-.62, -.02, .28, -20), (-.3, 0, .31, 12), (-.58, -.28, .29, 5), (-.25, -.27, .27, 25)): t = math.radians(t); crab(m, add((x, top(z), z), by(SLOPE, .02)), add((math.cos(t), 0, 0), by(DOWN, math.sin(t))), add(by(DOWN, -math.cos(t)), (math.sin(t), 0, 0)), w, by((1, 1, 1), r.uniform(.85, 1.1)))
    for j in range(13): lay(m, PRAWN, -.02 + j * .06, .31 + r.uniform(-.02, .02), .19, r.uniform(-12, 12) + 90 * 0, .1, .02 + j % 2 * .008, n=5)
    for x, z, R, i in ((.18, .05, .17, CLAMS), (.55, .06, .18, MUSSELS), (.3, -.25, .16, MUSSELS), (.62, -.27, .14, CLAMS)): basket(m, (x, top(z) - .01, z), R, .11, (i, .07))


def dried_stall(m):
    """dried fish and squid on a bar 1.7 m up, some lying below, 1.6 by .9 m, for a block of .9 m"""
    m.box('teak', (-.8, 0, -.45), (.8, .035, .45), WOOD, skip='yz', size=.8); r = random.Random(9)
    for s in (-1, 1): m.rod('teak', (s * .76, .03, -.2), (s * .76, 1.74, -.2), .02, WOOD, 6)
    m.rod('teak', (-.8, 1.7, -.2), (.8, 1.7, -.2), .016, (.7, .6, .45), 6); hung(m, 1.7, -.2, .7, r, (SALTED, THIN, SQUID_DRY, SALTED, SALTED, THIN, SQUID_DRY, THIN, SALTED))
    basket(m, (-.52, .035, .17), .22, .13, (SHRIMPS, .09)); basket(m, (.0, .035, .2), .2, .13, (SHRIMPS, .07), (.8, .8, .8))
    for j in range(7): fish(m, (SALTED, THIN)[j % 2], (.33 + j * .058, .05 + j * .006, .17), (.12, 0, -1), (-1, .16, 0), .42, .05, n=5)
    for j in range(5): fish(m, SQUID_DRY, (-.45 + j * .2, .045 + j % 2 * .01, -.22), (1, 0, .3 * (-1) ** j), (0, .04, -1), .3, .04, n=5)


def hung(m, y, z, half, r, kinds):
    for j, i in enumerate(kinds):
        x = -half + 2 * half * (j + .5) / len(kinds); l = {SQUID_DRY: .34}.get(i, r.uniform(.32, .4)); t = r.uniform(-.5, .5); d = r.uniform(.04, .1); m.rod('plain', (x, y + .012, z), (x, y - d - .02, z), .004, ROPE, 3)
        fish(m, i, (x, y - d - l / 2, z), (r.uniform(-.05, .05), -1, 0), (math.cos(t), 0, math.sin(t)), l, .05, n=6, both=True, tint=by((1, 1, 1), r.uniform(.8, 1.05)))


# ---- hung up ----
def dried_fish_bar(m):
    """1.2 m of bamboo with dried fish; it hangs by the bar's middle"""
    m.rod('plain', (-.6, 0, 0), (.6, 0, 0), .017, (.22, .15, .06), 7)
    for x in (-.35, .02, .4): m.lathe('plain', (x, 0, 0), [(.017, -.012), (.022, 0), (.017, .012)], (.14, .09, .035), 7, axis='x')
    hung(m, 0, 0, .54, random.Random(2), (SALTED, THIN, SALTED, THIN, THIN, SALTED, THIN))


def squid_bundle(m):
    """dried squid tied in tiers, .3 by .6 m; it hangs by its string"""
    r = random.Random(7); m.rod('plain', (0, 0, 0), (0, -.5, 0), .006, ROPE, 4)
    for j in range(9): a = j * 2.4; y = -.04 - j // 3 * .13; o = (math.cos(a) * .05, 0, math.sin(a) * .05); fish(m, SQUID_DRY, (o[0], y - .16, o[2]), (math.cos(a) * .3, -1, math.sin(a) * .3), (-math.sin(a), 0, math.cos(a)), .3, .05, n=5, both=True, tint=by((1, 1, 1), r.uniform(.75, 1.05)))
    for y in (-.05, -.18, -.31): m.lathe('plain', (0, y, 0), [(.03, -.012), (.036, 0), (.03, .012)], ROPE, 7)


SHADE = [(.225, -.235), (.215, -.215), (.15, -.15), (.075, -.115), (.05, -.1)]
def shade_lamp(m):
    """a lamp's shade, dull green enamel outside, cream inside, .45 m wide; its cable begins at its top"""
    g, rust = (.2, .27, .17), (.26, .13, .06); m.lathe('steel', (0, 0, 0), SHADE, g, 16, tints=[rust, g, by(g, .92), by(g, .8)]); m.lathe('steel', (0, 0, 0), [(r - .004, y - .002) for r, y in SHADE[::-1]], (.8, .74, .58), 16, tints=[(.6, .54, .4), (.8, .74, .58), (.8, .74, .58), (.4, .26, .14)])
    m.lathe('plain', (0, 0, 0), [(.05, -.1), (.05, -.05), (.034, -.035), (.02, 0), (0, 0)], (.05, .05, .048), 10); m.lathe('plain', (0, 0, 0), [(0, -.165), (.022, -.165), (.024, -.1)], (.05, .05, .048), 8)


def shade_bulb(m):
    """its bulb, a piece of its own with the same origin (a thin stem inside the lamp keeps it there)"""
    m.rod('plain', (0, -.001, 0), (0, -.16, 0), .004, (.03, .03, .03), 3); m.lathe('bulb_glow', (0, 0, 0), [(0, -.262), (.026, -.252), (.036, -.225), (.03, -.195), (.016, -.165)], (1, .74, .42), 10)


def lamp_cable(m): m.rod('plain', (0, -1.2, 0), (0, 0, 0), .007, (.02, .02, .02), 5)


def market_scale(m):
    """a hanging dial with a pan on three chains, .35 m wide and .9 high; it hangs by its hook"""
    im = Image.new('RGB', (256, 256), (178, 166, 136)); d = ImageDraw.Draw(im); d.ellipse((6, 6, 250, 250), outline=(60, 44, 30), width=6)
    for k in range(40): a = k / 40 * math.tau; q = 88 if k % 5 == 0 else 98; d.line([(128 + math.cos(a) * q, 128 + math.sin(a) * q), (128 + math.cos(a) * 110, 128 + math.sin(a) * 110)], fill=(40, 32, 26), width=6 if k % 5 == 0 else 3)
    for x, y, s in ((60, 190, 26), (190, 70, 18), (120, 226, 22)): d.ellipse((x - s, y - s / 2, x + s, y + s / 2), fill=(146, 112, 74))
    d.line([(128, 150), (110, 44)], fill=(110, 30, 18), width=9); d.ellipse((114, 114, 142, 142), fill=(50, 40, 30)); m.pictures['dial'] = im
    for a, b in (((0, -.02, 0), (0, -.1, 0)), ((0, 0, 0), (.02, -.02, 0)), ((0, 0, 0), (-.02, -.015, 0)), ((-.02, -.015, 0), (-.022, -.04, 0)), ((.02, -.02, 0), (0, -.045, 0))): m.rod('steel', a, b, .006, (.3, .3, .3), 5)
    c = (0, -.21, 0); m.lathe('steel', c, [(.115, -.035), (.12, -.03), (.12, .03), (.115, .035)], (.25, .3, .24), 16, axis='z')
    for s in (-1, 1):
        for k in range(16): a, b = k / 16 * math.tau, (k + 1) / 16 * math.tau; P = lambda t: (math.cos(t) * .115 * s, c[1] + math.sin(t) * .115, s * .034); U = lambda t: (.5 + math.cos(t) * .48, .5 - math.sin(t) * .48); m.quad('dial', (0, c[1], s * .034), P(a), P(b), P(b), ((.5, .5), U(a), U(b), U(b)), (1, 1, 1), [[0, 0, s]] * 4)
    m.rod('steel', (0, -.32, 0), (0, -.42, 0), .008, (.3, .3, .3), 5); m.lathe('steel', (0, -.42, 0), [(.03, -.01), (.03, .005)], (.3, .3, .3), 8)
    for k in range(3): a = k / 3 * math.tau + .5; m.rod('steel', (math.cos(a) * .025, -.42, math.sin(a) * .025), (math.cos(a) * .165, -.85, math.sin(a) * .165), .0045, (.32, .3, .27), 4)
    m.lathe('brass', (0, -.9, 0), [(0, 0), (.1, .008), (.155, .03), (.175, .055)], (.55, .45, .32), 16); m.lathe('brass', (0, -.9, 0), [(.17, .055), (.15, .034), (.1, .014), (0, .008)], (.7, .58, .4), 16)


def price_board(m):
    """a slate in a wooden frame on two cords, .5 by .35 m, with worn strokes of chalk that say nothing"""
    r = random.Random(12); im = Image.new('RGB', (256, 180), (34, 37, 36)); d = ImageDraw.Draw(im)
    for _ in range(60): x, y = r.uniform(0, 256), r.uniform(0, 180); d.line([(x, y), (x + r.uniform(-50, 50), y + r.uniform(-8, 8))], fill=(44, 47, 45), width=r.randint(3, 9))
    for row in range(4):
        y = 28 + row * 40
        for part in ((24, 110), (170, 226)):
            x = part[0]
            while x < part[1] - 8: w = r.uniform(9, 17); g = r.randint(105, 165); d.line([(x, y + r.uniform(-9, 9)), (x + w * .5, y + r.uniform(-10, 10)), (x + w, y + r.uniform(-9, 9))], fill=(g, g, g - 14), width=3, joint='curve'); x += w + 5
    d.line([(20, 150), (232, 144)], fill=(100, 100, 92), width=2); m.pictures['slate'] = im; y0, y1 = -.62, -.27
    m.box('teak', (-.25, y0, -.012), (.25, y1, .012), WOOD, skip='', size=.5)
    for s in (-1, 1): q = [(-.225 * s, y0 + .025, .0135 * s), (.225 * s, y0 + .025, .0135 * s), (.225 * s, y1 - .025, .0135 * s), (-.225 * s, y1 - .025, .0135 * s)]; m.quad('slate', *q, ((.01, .99), (.99, .99), (.99, .01), (.01, .01))); m.rod('plain', (s * .2, 0, 0), (s * .2, y1, 0), .005, ROPE, 4)


def mooring_post(m):
    """a post 1.3 m high with a rope round it, its foot dark with water"""
    m.lathe('teak', (0, 0, 0), [(.115, 0), (.118, .3)], (.3, .27, .24), 10); m.lathe('teak', (0, 0, 0), [(.118, .3), (.11, 1.2), (.09, 1.29), (0, 1.3)], (.62, .54, .46), 10); m.lathe('steel', (0, 1.13, 0), [(.114, 0), (.12, .005), (.12, .05), (.114, .055)], (.3, .19, .12), 10)
    line = []
    for j in range(5): line += [(.112, .72 + j * .038), (.142, .728 + j * .038), (.142, .75 + j * .038)]
    m.lathe('plain', (0, 0, 0), line + [(.112, .915)], ROPE, 12); p = [(.13, .9, .04), (.17, .8, .06), (.16, .62, .08), (.14, .4, .1), (.17, .33, .1)]
    for a, b in zip(p, p[1:]): m.rod('plain', a, b, .015, ROPE, 5)


# ---- boats, with the hull of things.py ----
def tub(m, at, r, h, fill):
    m.lathe('teak', at, [(r * .9, 0), (r, h), (r * .93, h), (r * .9, h - .05)], WOOD, 14); m.lathe('plain', add(at, (0, h - .05, 0)), [(r * .92, 0), (0, .001)], fill, 14)
    for y in (h * .2, h * .75): m.lathe('steel', add(at, (0, y, 0)), [(r * .925, -.014), (r * .955, -.012), (r * .965, .012), (r * .94, .014)], (.3, .24, .18), 14)


def goods_boat(m):
    """a market boat with baskets, a tub, crates, a folded net and a heap under sackcloth"""
    things.boat(m); f = .07; r = random.Random(3)
    def heaped(u, v): a, b = abs(u * 2 - 1), abs(v * 2 - 1); h = max(0, 1 - a ** 4) * max(0, 1 - b ** 4); return ((u - .5) * (.84 - .2 * v) * (1 + .04 * math.sin(v * 17)), f + .56 * h ** .55 * (.9 + .1 * math.sin(u * 9 + v * 6)) + .012 * math.sin(u * 31 + v * 11), -1.2 - (v - .5) * .86 * (1 + .03 * math.sin(u * 13)))
    spread(m, CLOTH, heaped, 12, 12, 2, 2, (.8, .8, .74))
    for v in (.3, .68):
        for k in range(10): m.rod('plain', add(heaped(k / 10, v), (0, .008, 0)), add(heaped((k + 1) / 10, v), (0, .008, 0)), .009, ROPE, 4)
    basket(m, (-.24, f, -.3), .22, .3, (CLAMS, .1)); basket(m, (.25, f, -.42), .21, .28, (MUSSELS, .09), (.85, .85, .85)); basket(m, (.27, f, .06), .2, .26); tub(m, (-.17, f, .42), .25, .3, (.012, .016, .016))
    def netted(u, v): h = max(0, 1 - abs(u * 2 - 1) ** 3) * max(0, 1 - abs(v * 2 - 1) ** 3); return ((u - .5) * .74, f + .2 * h ** .6 + .02 * math.sin(u * 23 + v * 9) * h, 1.38 - (v - .5) * .62)
    m.sheet('plain', netted, 9, 7, (.1, .11, .08), (.07, .08, .06), both=False)
    for k in range(9): u, v = r.uniform(.15, .85), r.uniform(.15, .85); p = netted(u, v); m.lathe('plain', add(p, (-.03, .015, 0)), [(0, 0), (.024, .01), (.024, .06), (0, .07)], (.36, .15, .06), 6, axis='x')
    for k in range(5): m.rod('plain', add(netted(.2 + k * .14, .1), (0, .012, 0)), add(netted(.3 + k * .12, .9), (0, .012, 0)), .008, ROPE, 4)


def noodle_boat(m):
    """a market boat that sells noodles: a clay stove with a pot, a board with bowls, a tub to wash them"""
    things.boat(m); f = .07; z = -.55
    m.lathe('plain', (0, f, z), [(.27, 0), (.29, .05), (.29, .4), (.25, .44), (.2, .44)], (.13, .075, .05), 14, tints=[(.07, .05, .04), (.13, .075, .05), (.15, .085, .055), (.05, .04, .035)]); m.box('plain', (-.09, f + .08, z + .24), (.09, f + .24, z + .3), (.03, .02, .015), skip='yz'); m.box('ember_glow', (-.065, f + .1, z + .3), (.065, f + .17, z + .303), (.8, .2, .04), skip='xXyYz')
    m.lathe('steel', (0, f + .44, z), [(.2, 0), (.245, .03), (.25, .25), (.262, .26), (.262, .275), (.24, .275), (.235, .2)], (.36, .36, .36), 16); m.lathe('plain', (0, f + .66, z), [(.235, 0), (.12, .004), (0, .002)], (.36, .25, .12), 14); m.rod('steel', (.08, f + .66, z), (.24, f + .92, z + .1), .008, (.5, .5, .5), 5)
    m.box('teak', (-.56, .43, .1), (.56, .465, .5), WOOD, skip='', size=.6); m.box('teak', (-.5, f, .16), (-.46, .43, .44), WOOD); m.box('teak', (.46, f, .16), (.5, .43, .44), WOOD, skip='')
    for x, w, n in ((-.4, .3, 5), (-.23, .24, 4), (-.4, .2, 3)):
        for k in range(n): m.lathe('plain', (x, .465 + k * .022, w), [(.035, 0), (.072, .045), (.066, .045), (.03, .008)], (.52, .5, .43) if k % 2 else (.42, .43, .42), 10)
    for x, w in ((.02, .33), (.2, .22)): m.lathe('plain', (x, .465, w), [(.04, 0), (.085, .06), (.078, .06), (.07, .045)], (.52, .5, .43), 12); m.lathe('plain', (x, .465 + .045, w), [(.075, 0), (.04, .012), (0, .012)], (.45, .32, .13), 10)
    for x, c in ((.34, (.09, .035, .015)), (.42, (.16, .04, .015))): m.lathe('plain', (x, .465, .2), [(.03, 0), (.032, .1), (.012, .14), (.012, .17), (0, .172)], c, 8)
    m.lathe('plain', (.4, .465, .38), [(.035, 0), (.04, .1), (.034, .1)], (.33, .24, .11), 9)
    for k in range(6): a = k * 1.05; m.rod('plain', (.4, .5, .38), (.4 + math.cos(a) * .04, .68, .38 + math.sin(a) * .04), .0035, (.45, .33, .16), 3)
    tub(m, (-.12, f, 1.12), .24, .24, (.02, .024, .022)); basket(m, (.2, f, -1.32), .23, .26, None); basket(m, (-.22, f, -1.2), .2, .22, (SHRIMPS, .06), (.85, .85, .85)); m.box('teak', (-.16, f, .66), (.16, f + .2, .84), (.5, .42, .35), skip='y')
    def sack(u, v): h = max(0, 1 - abs(u * 2 - 1) ** 3) * max(0, 1 - abs(v * 2 - 1) ** 3); return ((u - .5) * .5, f + .3 * h ** .5, -1.72 - (v - .5) * .42)
    spread(m, CLOTH, sack, 7, 6, 1, 1, (.95, .88, .74))


if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in (ice_fish, ice_shells, dried_stall, goods_boat, noodle_boat, shade_lamp, shade_bulb, lamp_cable, mooring_post, dried_fish_bar, market_scale, price_board, squid_bundle):
        m = Model(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); print(make.__name__, sum(len(q[4]) for q in m.parts.values()) // 3, 'triangles')
