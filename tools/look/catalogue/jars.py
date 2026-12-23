"""The kitchen of the side story The Other Pot: twenty jars of dried goods, told apart by what is in them and never by a label, and what stands round them: the
small blue pot, the big black one with its lid, a ladle, the flour tin with the paper under it, the board with the bells. It wears one painted sheet of its own
(sixteen dried goods), and tin, iron, wood and paper from other sets.

The game's paint knows no glass. So a jar is what lies in it, with a real shape, and the glass is told by its thick foot, its rim and two streaks of light.

  python3 -I tools/look/catalogue/jars.py <painted> <out>    then make.mjs with jars.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
PAINTED, OUT = sys.argv[1:3]
from kit import add, by, cross, flat, kit, report, sub, unit, TAU
OF = lambda sheet, i: (f'{PAINTED}/{sheet}/mockup.png', (i % 4 * 256 + 6, i // 4 * 256 + 6, i % 4 * 256 + 250, i // 4 * 256 + 250))
CELLS = ['mushroom', 'peel', 'beans', 'bark', 'root', 'pepper', 'lily', 'date', 'chilli', 'lotus', 'peanut', 'ginger', 'liquorice', 'goji', 'mint', 'seaweed']
plain = lambda c: Image.new('RGB', (64, 64), c)


def grains(c, wide, seed):
    """fine grains of one colour"""
    r = random.Random(seed); q = Image.new('RGB', (128, 128)); q.putdata([tuple(max(0, min(255, round(v + g))) for v in c) for g in (r.randrange(-wide, wide + 1) for _ in range(16384))]); return q.resize((256, 256), Image.BICUBIC)


Jars = kit(f'{PAINTED}/jars/mockup.png', CELLS, {'cap': (72, 70, 186, 178), 'twig': (930, 4, 962, 252), 'skin': (4, 268, 250, 306), 'petal': (640, 330, 740, 440), 'datum': (826, 346, 962, 440), 'pod': (30, 590, 150, 690), 'wheel': (380, 562, 510, 692), 'nut': (616, 576, 756, 636), 'knob': (890, 560, 990, 660), 'slab': (10, 830, 180, 960), 'berry': (384, 860, 460, 960), 'leaf': (584, 898, 700, 966), 'weed': (900, 800, 1000, 900)}, ('twig',), {
    'glass': plain((150, 178, 172)), 'light': plain((236, 244, 240)), 'dark': plain((30, 30, 28)), 'salt': grains((226, 224, 214), 14, 3), 'button': plain((104, 98, 92)), 'anise': grains((112, 62, 32), 26, 5), 'clove': grains((62, 38, 28), 18, 6),
    'wood': OF('black', 11), 'tin': OF('rivet', 6), 'iron': OF('slag', 7), 'blue': grains((34, 66, 134), 7, 8), 'white': grains((222, 220, 210), 6, 9), 'brass': OF('keeper', 4), 'paper': grains((206, 192, 158), 9, 11), 'cork': grains((168, 124, 78), 22, 12)})

# four forms of jar: the line of the glass from foot to neck (radius, height), and how high the lid sits
FORMS = {'tall': [(.06, .012), (.066, .03), (.066, .2), (.055, .222)], 'round': [(.056, .012), (.078, .05), (.08, .12), (.07, .172), (.05, .196)], 'wide': [(.074, .012), (.079, .025), (.079, .16), (.068, .18)], 'waist': [(.074, .012), (.076, .04), (.058, .1), (.062, .17), (.056, .212)]}


def jar(m, form, lid, what, fill, sides=10, dark=1.12):
    """the jar round its goods: thick foot, two streaks of light, rim and lid. `what` paints the mass of the goods, `fill` how far up it goes"""
    F = FORMS[form]; top = F[-1]; m.turned('glass', (0, 0, 0), [(F[0][0] * .97, 0), (F[0][0] + .003, .014)], sides, tint=(1.15, 1.15, 1.15)); at = lambda h: next((a[0] + (b[0] - a[0]) * (h - a[1]) / (b[1] - a[1]) for a, b in zip(F, F[1:]) if a[1] <= h <= b[1]), F[0][0] if h < F[0][1] else top[0])
    if what:
        L = [(at(h) - .004, h) for h in sorted({.012, *(p[1] for p in F if .012 < p[1] < fill), fill})]; m.turned(what, (0, 0, 0), L, sides, rep=2, tint=(dark, dark, dark), v=(0, min(1, fill / .2))); m.turned(what, (0, 0, 0), [(L[-1][0], fill), (0, fill + .002)], sides, rep=2, tint=(dark, dark, dark))
    else: m.turned('glass', (0, 0, 0), [(F[0][0] + .002, .012), (0, .012)], sides, tint=(.7, .7, .7))
    # over the goods one looks through empty glass: only its two edges and the light on it are there
    for a, w, c in ((-.92, .05, .8), (-.7, .016, .6), (1.02, .026, .5)):
        P = [[(math.sin(a + s * w) * (at(h) + .0015), h, math.cos(a + s * w) * (at(h) + .0015)) for s in (-1, 1)] for h in (.03, F[len(F) // 2][1], top[1] - .008)]
        for p, q in zip(P, P[1:]): n = [unit((x, 0, z)) for x, _, z in (p[0], p[1], q[1], q[0])]; m.quad('light', p[0], p[1], q[1], q[0], tint=(c, c, c), n=n)
    m.turned('glass', (0, 0, 0), [(top[0] + .001, top[1] - .006), (top[0] + .006, top[1]), (top[0] + .001, top[1] + .006)], sides, tint=(1.3, 1.3, 1.3)); y = top[1] + .004; R = top[0]
    if lid == 'wood': m.turned('wood', (0, y, 0), [(R - .004, 0), (R + .009, .002), (R + .007, .022), (.013, .025), (.017, .042), (0, .047)], sides, tint=(1.0, .8, .6))
    elif lid == 'tin': m.turned('tin', (0, y - .012, 0), [(R + .008, 0), (R + .009, .026), (R + .004, .03), (0, .031)], sides, tint=(.95, .95, .9))
    else: m.turned('cork', (0, y - .004, 0), [(R - .003, 0), (R + .002, .034), (R - .004, .038), (0, .038)], sides)
    return at


def ball(m, mat, at, size, turn, r, n=5, tint=(1.15, 1.15, 1.15), bend=0, waist=False, small=False):
    """a small rounded piece, `size` its three half lengths, long along its own x, bent by `bend`"""
    a, b = turn; ex = (math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b)); ez = unit(cross(ex, (.05, 1, .02))); ey = cross(ez, ex); R = [(-1, .04), (-.58, 1), (.05, .74), (.62, .94), (1, .04)] if waist else [(-1, .1), (.1, 1), (1, .1)] if small else [(-1, .06), (-.45, .92), (.5, .9), (1, .06)]; K = len(R) - 1
    P = [[add(at, by(ex, t * size[0]), by(ey, math.cos(i / n * TAU) * w * size[1] + bend * (1 - t * t)), by(ez, math.sin(i / n * TAU) * w * size[2])) for i in range(n + 1)] for t, w in R]; g = r.uniform(.88, 1.1); mid = lambda t: add(at, by(ex, t * size[0] * .8), by(ey, bend * (1 - t * t)))
    for j in range(K):
        for i in range(n): q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]]; m.quad(mat, *q, [(j / K, i / n), (j / K, (i + 1) / n), ((j + 1) / K, (i + 1) / n), ((j + 1) / K, i / n)], by(tint, g), [unit(sub(p, mid(R[k][0]))) for p, k in zip(q, (j, j, j + 1, j + 1))])
def disc(m, mat, at, R, up, n=10, thick=.006, tint=(1.12, 1.12, 1.12), box=None):
    """a slice, its picture on its face"""
    s = unit(cross((0, .2, 1), up)); t = cross(up, s); P = [add(at, by(s, math.cos(i / n * TAU) * R), by(t, math.sin(i / n * TAU) * R)) for i in range(n)]; w = box or R * 2.05; uv = lambda p: tuple(.5 + .96 * sum(a * b for a, b in zip(sub(p, at), q)) / w for q in (s, t)); [m.quad(mat, at, P[i], P[(i + 1) % n], P[(i + 2) % n], [uv(p) for p in (at, P[i], P[(i + 1) % n], P[(i + 2) % n])], tint, [up] * 4) for i in range(0, n, 2)]
    for i in range(n if thick else 0): a, b = P[i], P[(i + 1) % n]; o = unit(sub(add(a, b), by(at, 2))); m.quad(mat, sub(a, by(up, thick)), sub(b, by(up, thick)), b, a, ((.45, .1), (.55, .1), (.55, .05), (.45, .05)), by(tint, .8), [o] * 4)
def blade(m, mat, foot, tip, wide, r, tint=(1.15, 1.15, 1.15), curl=.01):
    """a leaf, a petal or a strip from foot to tip, seen from both sides"""
    d = sub(tip, foot); out = unit((foot[0] + tip[0] + 1e-6, 0, foot[2] + tip[2] + .001)); s = unit(cross(d, out)); mid = [add(foot, by(d, t), by(out, curl * math.sin(t * math.pi))) for t in (0, .33, .7, 1)]; W = (.3, 1, .85, .08); g = r.uniform(.85, 1.12)
    P = [(sub(c, by(s, wide / 2 * w)), add(c, by(s, wide / 2 * w))) for c, w in zip(mid, W)]
    for j, (p, q) in enumerate(zip(P, P[1:])): m.quad(mat, p[0], p[1], q[1], q[0], ((j / 3, .95), (j / 3, .05), (j / 3 + .333, .05), (j / 3 + .333, .95)), by(tint, g), [unit(add(out, (0, .5, 0)))] * 4)
def crown(m, piece, at, h, count, r, spread=.8):
    """`count` pieces over the top of what is in the jar: one in the middle, the others round it"""
    R = at(h) - .006
    for i in range(count): a = i / max(1, count - 1) * TAU + r.uniform(-.2, .2); d = 0 if i == count - 1 else R * spread * r.uniform(.72, 1); piece((math.cos(a) * d, h + r.uniform(-.002, .006) + (.008 if d == 0 else 0), math.sin(a) * d), a)
def against(m, piece, at, rows, r):
    """pieces that press against the glass from inside: (height, how many) row by row"""
    for k, (h, n) in enumerate(rows):
        for i in range(n): a = (i + k % 2 * .5) / n * TAU + r.uniform(-.1, .1); q = at(h); math.cos(a) > -.25 and piece((math.sin(a) * q, h, math.cos(a) * q), a, q)  # (nobody sees the back of a jar on its shelf)


def made(name, form, lid, fill, mass, more, dark=1.12):
    def make(m): r = random.Random(name); at = jar(m, form, lid, mass, fill, dark=dark); more(m, r, at, fill)
    make.__name__ = 'jar_' + name.replace('-', '_'); return make


def mushroom(m, r, at, h):
    cap = lambda R: lambda p, a, q=0: m.set(lambda k: (k.turned('mushroom', (0, 0, 0), [(R, -.004), (R * .96, .005)], 9, tint=(.7, .7, .7)), flat(k, 'cap', [(math.cos(i / 9 * TAU) * R * .96, .005, math.sin(i / 9 * TAU) * R * .96) for i in range(9)], (0, .017, 0), (0, 1, 0), (1.2, 1.15, 1.1), R * 2)), p, r.uniform(-22, 22), 0, r.uniform(-22, 22))
    crown(m, cap(.027), at, h, 5, r)
def peel(m, r, at, h):
    def curl(p, a, q=0):
        b = r.uniform(0, TAU); pts = [add(p, (math.cos(b + t * 4.4) * .02, .004 + t * .03, math.sin(b + t * 4.4) * .02)) for t in (0, .25, .5, .75, 1)]
        for p0, p1 in zip(pts, pts[1:]):  # its outside, and its paler inside
            o = lambda q, k: unit(((q[0] - p[0]) * 50 * k, .7, (q[2] - p[2]) * 50 * k)); hi0, hi1 = add(p0, (0, .014, 0)), add(p1, (0, .014, 0)); uv = ((.1, .9), (.3, .9), (.3, .7), (.1, .7))
            m.quad('peel', p0, p1, hi1, hi0, uv, (1.25, 1.1, 1.0), [o(p0, 1), o(p1, 1), o(p1, 1), o(p0, 1)]); m.quad('peel', p1, p0, hi0, hi1, uv, (1.4, 1.35, 1.2), [o(p1, -1), o(p0, -1), o(p0, -1), o(p1, -1)])
    crown(m, curl, at, h, 7, r)
def level(mat, n=26, size=.0052, tint=(1.15, 1.15, 1.15)):
    """seeds: they lie level, a few loose ones stand out"""
    def more(m, r, at, h): m.turned(mat, (0, 0, 0), [(at(h) - .004, h), (at(h) * .5, h + .008), (0, h + .011)], 12, tint=tint, rep=2); [ball(m, mat, (math.cos(a) * d, h + .008 * (1 - d / .08) + .002, math.sin(a) * d), (size * 1.25, size, size), (a * 3, 0), r, 4, tint, small=True) for a, d in ((r.uniform(0, TAU), at(h) * r.uniform(.15, .85)) for _ in range(n // 3))]
    return more
def bark(m, r, at, h):
    for i in range(9): a = i / 9 * TAU; d = .012 if i % 3 == 0 else at(.1) * .62; x, z = math.cos(a) * d, math.sin(a) * d; m.tube('twig', [(x, .014, z), (x * 1.08 + r.uniform(-.006, .006), h + r.uniform(-.03, .035), z * 1.08)], r.uniform(.0085, .013), 5, .2, by((1.15, 1.1, 1.05), r.uniform(.8, 1.15)), ends=True)
def ginseng(m, r, at, h):
    c = (1.2, 1.15, 1.05); m.tube('skin', [(.004, .185, 0), (0, .16, .004), (.002, .12, .006), (-.002, .09, .004)], lambda t: (.015, .031, .034, .026)[min(3, round(t * 3))], 8, .06, c, ends=True); m.tube('skin', [(.004, .182, 0), (.01, .197, .004)], .006, 5, .05, (.9, .75, .55), ends=True)
    for A in ([(-.006, .095, .006), (-.02, .06, .016), (-.014, .02, .03)], [(.006, .095, .004), (.022, .062, .006), (.034, .026, -.006)], [(-.016, .14, .006), (-.036, .118, .014), (-.04, .085, .022)], [(.018, .145, .004), (.037, .128, .012), (.044, .1, .016)], [(0, .09, -.004), (.004, .05, -.014), (-.01, .018, -.022)]): m.tube('skin', A, lambda t: .0165 * (1 - t * .72), 5, .06, c)
def lily(m, r, at, h):
    against(m, lambda p, a, q: blade(m, 'petal', (p[0] * .93, p[1] - .02, p[2] * .93), (p[0] * 1.0, p[1] + .02, p[2] * 1.0), .034, r, (1.2, 1.2, 1.15), .004), at, ((.05, 7), (.09, 8)), r); crown(m, lambda p, a, q=0: blade(m, 'petal', p, (p[0] * .7, p[1] + .034, p[2] * .7), .034, r, (1.25, 1.25, 1.2), .012), at, h - .004, 9, r)
def dates(m, r, at, h):
    against(m, lambda p, a, q: ball(m, 'datum', (p[0] * .86, p[1], p[2] * .86), (.021, .0135, .013), (-a + r.uniform(-.5, .5), r.uniform(-.5, .5)), r), at, ((.04, 6), (.08, 6)), r); crown(m, lambda p, a: ball(m, 'datum', add(p, (0, .006, 0)), (.021, .0135, .014), (a + 1.2, r.uniform(-.2, .3)), r), at, h, 5, r)
def chilli(m, r, at, h):
    def pod(p, a, q=0): b = r.uniform(0, TAU); L = r.uniform(.03, .04); m.tube('pod', [add(p, (math.cos(b) * L * t, .006 + .016 * t * t + (.004 if t < 0 else 0), math.sin(b) * L * t)) for t in (-1, -.3, .4, 1)], lambda t: .0075 * (1 - t * .85), 5, .08, (1.2, 1.1, 1.1)); e = add(p, (-math.cos(b) * L, .026, -math.sin(b) * L)); m.tube('mint', [e, add(e, (-math.cos(b) * .008, .006, -math.sin(b) * .008))], .0025, 3, .05)
    crown(m, pod, at, h, 9, r, .55)
def lotus(m, r, at, h):
    for i, y in enumerate((.026, .048, .07, .092, .114)): m.set(lambda k: disc(k, 'wheel', (0, 0, 0), .058, (0, 1, 0), 12, .01), (r.uniform(-.005, .005), y, r.uniform(-.005, .005)), r.uniform(-5, 5), r.uniform(0, 360))
    for a, x, y in ((-.35, -.03, .155), (.3, .028, .158)): disc(m, 'wheel', (x, y, .012 + abs(x) * .2), .034, unit((a, .28, 1)), 12, .008)
def nuts(m, r, at, h):
    def nut(p, a, q=0):
        ball(m, 'nut', add(p, (0, .006, 0)), (.022, .0105, .0105), (r.uniform(0, TAU), r.uniform(-.2, .3)), r, waist=True)
    crown(m, nut, at, h, 7, r); against(m, lambda p, a, q: ball(m, 'nut', (p[0] * .9, p[1], p[2] * .9), (.022, .0105, .0105), (-a, r.uniform(-1.4, 1.4)), r, waist=True), at, ((.05, 5), (.095, 5)), r)
def ginger(m, r, at, h):
    def knob(p, a, q=0): b = r.uniform(0, TAU); c = add(p, (0, .008, 0)); ball(m, 'knob', c, (.026, .015, .016), (b, .1), r); [ball(m, 'knob', add(c, (math.cos(b + s) * .016, .01, math.sin(b + s) * .016)), (.013, .009, .01), (b + s, .8), r, 5) for s in (1.1, -1.4)]
    crown(m, knob, at, h, 4, r, .62); against(m, lambda p, a, q: ball(m, 'knob', (p[0] * .84, p[1], p[2] * .84), (.022, .017, .014), (-a, r.uniform(-.6, .6)), r), at, ((.04, 5), (.085, 5)), r)
def buttons(m, r, at, h):
    def one(p, up, R): disc(m, 'button', p, R, up, 8, .005, by((1.25, 1.25, 1.27), r.uniform(.8, 1.4))); s = unit(cross((0, .2, 1), up)); t = cross(up, s); [disc(m, 'dark', add(p, by(up, .0007), by(s, x * R * .27), by(t, y * R * .27)), R * .15, up, 4, 0) for x, y in ((1, 1), (-1, 1), (1, -1), (-1, -1))]
    [one((math.sin(a) * at(y) * .985, y, math.cos(a) * at(y) * .985), unit((math.sin(a), .1, math.cos(a))), .0195) for y, o in ((.034, 0), (.069, .3), (.104, 0)) for a in (-.95 + o, -.35 + o, .25 + o, .85 + o)]
    crown(m, lambda p, a: one(add(p, (0, .004, 0)), unit((r.uniform(-.3, .3), 1, r.uniform(0, .4))), .0175), at, h, 5, r)
def liquorice(m, r, at, h):
    for i in range(11):
        a = i / 11 * TAU; d = at(.08) * (.72 if i % 3 else .3); x, z = math.cos(a) * d, math.sin(a) * d; o = unit((x, .0, z + .001)); s = (o[2], 0, -o[0]); lean = r.uniform(-.018, .018); y = h + r.uniform(-.035, .03); w = .013; q = [(x - s[0] * w, .014, z - s[2] * w), (x + s[0] * w, .014, z + s[2] * w), (x + s[0] * (w + lean), y, z + s[2] * (w + lean)), (x - s[0] * (w - lean), y + .01, z - s[2] * (w - lean))]; g = by((1.2, 1.15, 1), r.uniform(.85, 1.1)); m.quad('slab', *q, ((.1, .95), (.1, .5), (.9, .1), (.9, .6)), g, [o] * 4); m.quad('slab', *[sub(p, by(o, .004)) for p in (q[1], q[0], q[3], q[2])], ((.1, .95), (.1, .5), (.9, .1), (.9, .6)), by(g, .8), [by(o, -1)] * 4)
def anise(m, r, at, h):
    def star(p, a, up=None, R=.021):
        up = up or unit((r.uniform(-.3, .3), 1, r.uniform(0, .5))); s = unit(cross((0, .2, 1), up)); t = cross(up, s); b = r.uniform(0, 1)
        for i in range(8): e = add(by(s, math.cos(b + i / 8 * TAU)), by(t, math.sin(b + i / 8 * TAU))); f = cross(up, e); tip, l, k, c = add(p, by(e, R), by(up, .002)), add(p, by(e, R * .5), by(f, R * .2)), add(p, by(e, R * .5), by(f, -R * .2)), add(p, by(e, R * .5), by(up, .006)); m.quad('anise', p, l, tip, c, tint=(2.0, 1.75, 1.5), n=[unit(add(up, by(f, .7)))] * 4); m.quad('anise', p, c, tip, k, tint=(1.25, 1.1, .95), n=[unit(sub(up, by(f, .7)))] * 4)
    for y, o in ((.05, 0), (.092, .35), (.134, 0)):
        for a in (-1.0 + o, -.33 + o, .33 + o, 1.0 + o): q = at(y) * 1.01; star((math.sin(a) * q, y, math.cos(a) * q), 0, unit((math.sin(a), .1, math.cos(a))), .0245)
    crown(m, star, at, h, 5, r)
def cloves(m, r, at, h):
    def nail(p, a, q=0): b, e = r.uniform(0, TAU), r.uniform(.5, 1.3); d = (math.cos(b) * math.cos(e), math.sin(e), math.sin(b) * math.cos(e)); tip = add(p, by(d, .024)); m.tube('clove', [p, tip], .0026, 4, .05, (2.0, 1.7, 1.45)); ball(m, 'clove', tip, (.0055, .0055, .0055), (b, e), r, 3, (2.9, 2.4, 2.0), small=True)
    crown(m, nail, at, h, 13, r, .9); against(m, lambda p, a, q: (m.tube('clove', [(p[0] * .97, p[1] - .012, p[2] * .97), (p[0] * .98 + r.uniform(-.008, .008), p[1] + .012, p[2] * .98)], .003, 3, .05, (2.3, 1.9, 1.6)), ball(m, 'clove', (p[0] * .985, p[1] + .013, p[2] * .985), (.005, .005, .005), (0, 1), r, 3, (2.9, 2.4, 2.0), small=True)), at, ((.03, 11), (.058, 11), (.086, 11)), r)
def leaves(mat, mass, wide, long, count, rows, tint):
    def more(m, r, at, h):
        against(m, lambda p, a, q: blade(m, mat, (p[0] * .95, p[1] - long * .45, p[2] * .95), (p[0] * .98 + r.uniform(-.012, .012), p[1] + long * .45, p[2] * .98), wide, r, tint, .004), at, rows, r)
        crown(m, lambda p, a: blade(m, mat, p, (p[0] * r.uniform(.6, 1), p[1] + long * r.uniform(.7, 1.05), p[2] * r.uniform(.6, 1)), wide, r, tint, .014), at, h - .006, count, r, .75)
    return more
def salt(m, r, at, h): m.turned('salt', (0, 0, 0), [(at(h) - .004, h), (at(h) * .55, h + .02), (.008, h + .034), (0, h + .035)], 12, tint=(1.2, 1.2, 1.2))


# the reds stand in four forms, and so do the pale ones; what is alike in colour is never alike in form or height
TWENTY = [made(*q) for q in (
    ('mushroom', 'wide', 'wood', .118, 'mushroom', mushroom), ('orange-peel', 'round', 'wood', .125, 'peel', peel), ('red-beans', 'tall', 'tin', .165, 'beans', level('beans')), ('bark', 'tall', 'cork', .19, None, bark),
    ('ginseng', 'waist', 'wood', .0, None, ginseng), ('pepper', 'round', 'tin', .1, 'pepper', level('pepper')), ('lily', 'round', 'cork', .115, 'lily', lily), ('dates', 'wide', 'wood', .11, 'date', dates),
    ('chilli', 'waist', 'cork', .15, 'chilli', chilli), ('lotus', 'wide', 'tin', .0, None, lotus), ('peanuts', 'tall', 'wood', .14, 'peanut', nuts, 1.25), ('ginger', 'round', 'tin', .112, 'ginger', ginger, .95),
    ('buttons', 'wide', 'tin', .118, 'button', buttons, .32), ('liquorice', 'tall', 'wood', .185, None, liquorice), ('star-anise', 'wide', 'cork', .15, 'anise', anise, .3), ('salt', 'tall', 'cork', .1, 'salt', salt),
    ('goji', 'round', 'wood', .085, 'goji', level('goji', 30, .0065)), ('cloves', 'waist', 'tin', .1, 'clove', cloves, .55), ('mint', 'waist', 'wood', .14, 'mint', leaves('leaf', 'mint', .034, .05, 8, ((.05, 7), (.1, 7)), (1.25, 1.25, 1.1))), ('seaweed', 'tall', 'tin', .12, 'seaweed', leaves('weed', 'seaweed', .042, .075, 7, ((.06, 6),), (1.5, 1.6, 1.5))))]


def ears(m, mat, R, y, tint, w=.05):
    for s in (-1, 1): m.tube(mat, [(s * (R - .004), y, -w), (s * (R + .03), y + .008, -w * .7), (s * (R + .03), y + .008, w * .7), (s * (R - .004), y, w)], .007, 5, .2, tint)
def poison_pot(m):
    """a small pot of blue enamel, .2 wide, .14 high, chipped, its rim black; empty of light inside"""
    m.turned('blue', (0, 0, 0), [(.08, 0), (.092, .012), (.098, .13), (.102, .134)], 18, tint=(1.15, 1.15, 1.15)); m.turned('dark', (0, 0, 0), [(.102, .134), (.1, .14), (.094, .136)], 18); m.turned('white', (0, 0, 0), [(.094, .136), (.09, .06)], 18, tint=(.8, .8, .8)); m.turned('dark', (0, 0, 0), [(.091, .062), (0, .064)], 18, tint=(1.4, 1.1, .8)); ears(m, 'blue', .098, .1, (.9, .9, .9), .035)
def poison_lid(m):
    """its lid, by itself: set it at y .138 on the pot"""
    m.turned('dark', (0, 0, 0), [(.1, 0), (.105, .003), (.103, .007)], 18); m.turned('blue', (0, 0, 0), [(.103, .007), (.07, .02), (.02, .028), (0, .029)], 18, tint=(1.15, 1.15, 1.15)); m.turned('dark', (0, .027, 0), [(.008, 0), (.007, .01), (.016, .018), (.014, .026), (0, .028)], 9)
def black_pot(m):
    """a big pot of black iron, .46 wide, .3 high, dark soup in it with red dates and a slice of ginger floating"""
    r = random.Random(5); m.turned('iron', (0, 0, 0), [(.13, 0), (.19, .03), (.222, .12), (.215, .24), (.205, .27), (.225, .285), (.225, .297), (.206, .297)], 20, rep=4, tint=(1.05, 1.05, 1.05)); m.turned('iron', (0, 0, 0), [(.206, .297), (.196, .235)], 20, rep=4, tint=(.6, .6, .6)); m.turned('anise', (0, 0, 0), [(.198, .24), (0, .241)], 20, tint=(.5, .42, .36)); ears(m, 'iron', .22, .22, (1.3, 1.3, 1.3), .06)
    for i in range(9): a, d = i / 9 * TAU + r.uniform(-.2, .2), r.uniform(.05, .15); ball(m, 'datum', (math.cos(a) * d, .243, math.sin(a) * d), (.021, .013, .014), (r.uniform(0, 3), 0), r)
    disc(m, 'knob', (.03, .246, .05), .024, unit((.05, 1, .1)), 8, .003); disc(m, 'knob', (-.07, .246, -.02), .02, unit((-.05, 1, .05)), 8, .003)
def black_pot_lid(m):
    """its lid of wood, .44 wide, lying flat: on the pot at y .295"""
    m.turned('wood', (0, 0, 0), [(.21, 0), (.218, .004), (.218, .022), (.21, .026)], 20, rep=6, tint=(.7, .58, .46)); flat(m, 'wood', [(math.cos(i / 20 * TAU) * .21, .026, math.sin(i / 20 * TAU) * .21) for i in range(20)], (0, .026, 0), (0, 1, 0), (.85, .7, .55), .44); m.stick('wood', (-.08, .044, 0), (.08, .044, 0), .03, .036, tint=(.62, .5, .4))
def soup_ladle(m):
    """a ladle of tin, .36 long, lying with its bowl at +x"""
    m.turned('tin', (.13, 0, 0), [(.02, 0), (.042, .014), (.05, .036)], 12, tint=(1.1, 1.1, 1.1)); m.turned('tin', (.13, 0, 0), [(.047, .036), (.038, .016), (0, .006)], 12, tint=(.75, .75, .75)); m.tube('tin', [(.084, .034, 0), (.05, .046, 0), (-.08, .03, 0), (-.18, .008, 0), (-.2, .012, 0)], .006, 6, .3, (1.15, 1.15, 1.15), ends=True)
def flour_tin(m):
    """a flour tin, .22 wide, .28 high, white enamel with a blue band, dusted, its lid on; nothing written"""
    m.turned('white', (0, 0, 0), [(.106, 0), (.11, .006), (.11, .19)], 18, tint=(1.1, 1.08, 1.02)); m.turned('blue', (0, 0, 0), [(.1105, .05), (.1115, .054), (.1115, .078), (.1105, .082)], 18, tint=(1.1, 1.1, 1.1)); m.turned('white', (0, 0, 0), [(.11, .19), (.114, .192), (.114, .232), (.1, .246), (0, .25)], 18, tint=(1.02, 1.0, .95)); m.turned('blue', (0, .248, 0), [(.01, 0), (.009, .012), (.019, .02), (.016, .03), (0, .032)], 9)
def flour_paper(m):
    """a sheet of paper, .21 x .28, folded once, blank; it lies flat and sticks out from under the tin towards +z"""
    r = random.Random(2); X = (-.105, -.035, .035, .105); Z = (-.14, -.05, .003, .06, .14); y = lambda i, j: .0015 + (.005 if j == 2 else 0) + (.02 if i == 3 and j == 4 else .004 if j == 4 else 0); P = [[(x + r.uniform(-.001, .001), y(i, j), z) for i, x in enumerate(X)] for j, z in enumerate(Z)]
    for j in range(4):
        for i in range(3): m.quad('paper', P[j + 1][i], P[j + 1][i + 1], P[j][i + 1], P[j][i], ((i / 3, (j + 1) / 4), (i / 3 + .33, (j + 1) / 4), (i / 3 + .33, j / 4), (i / 3, j / 4)), by((1.12, 1.1, 1.05), .9 if j == 2 else 1), [(0, 1, .1 if j < 2 else -.1)] * 4)
def bell_board(m):
    """a board with five small brass bells on springs, .9 wide, .3 high, for the wall over a door; a wire runs off at each end"""
    m.outside('wood', (-.45, .12, 0), (.45, .28, .022), 'xXzZyY', (.72, .5, .36)); m.stick('wood', (-.46, .288, .02), (.46, .288, .02), .03, .045, (0, 1, 0), (.6, .42, .3))
    for i in range(5):
        x = (i - 2) * .17; m.tube('iron', [(x, .235, .02), (x, .245, .05), (x, .225, .07), (x, .195, .066)], .004, 5, .1, (1.4, 1.4, 1.4)); m.turned('brass', (x, .115, .066), [(.036, 0), (.032, .008), (.024, .03), (.02, .06), (.01, .076), (0, .08)], 12, rep=2, tint=(1.25, 1.2, 1.1)); m.turned('dark', (x, .115, .066), [(0, .012), (.033, .002)], 12); ball(m, 'iron', (x, .108, .066), (.008, .008, .008), (0, 0), random.Random(i), 5)
    for s in (-1, 1): m.tube('iron', [(s * .45, .2, .012), (s * .47, .2, .01), (s * .47, .0, .01)], .0025, 3, .1)


os.makedirs(f'{OUT}/things', exist_ok=True)
for make in (*TWENTY, poison_pot, poison_lid, black_pot, black_pot_lid, soup_ladle, flour_tin, flour_paper, bell_board): m = Jars(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); report(make, m)
