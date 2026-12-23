"""What lies on the open river and its bank, for Riverside: a ferry to stand on, a covered house boat, a rowing boat afloat and keel up, pens with floats
and nets, a flood door and its frame, the bundles of those who leave, a forge on planks. It wears the sheets of the village and of the bunkhouse.
Every boat floats at y 0 (its origin is its lowest point: DRAUGHT in riverside.ts says how deep that lies) and looks to +x.

  python3 -I tools/look/catalogue/river.py <painted> <out>    then make.mjs with riverside.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from village import add, by, cross, ring, sub, unit, W
from bunks import Bunk, FOLD, UP
OUT = sys.argv[2]


def hull(m, L, B, y0, sheer, rise, ends=.35, mat='planks', n=10, tint=W, inner=True, flat=.62, bow=.16):
    """a planked hull along x: `y0` its flat bottom, `sheer` the height of its edge amidships, `rise` how much higher at the ends"""
    def at(i):
        t = i / n * 2 - 1; e = abs(t) ** 2.6; w = B / 2 * (1 - (1 - (ends if t < 0 else bow)) * e); low = y0 + (sheer - y0) * .75 * abs(t) ** 5; return t * L / 2, w, sheer + rise * abs(t) ** 2.4, low
    S = [at(i) for i in range(n + 1)]; row = lambda s, k: {0: (s[0], s[3], s[1] * flat), 1: (s[0], s[3] + (s[2] - s[3]) * .45, s[1] * .93), 2: (s[0], s[2], s[1])}[k]
    for i in range(n):
        a, b = S[i], S[i + 1]; u0, u1 = FOLD(i / n * L / 1.2), FOLD((i + 1) / n * L / 1.2)
        for s in (-1, 1):
            z = lambda p, s=s: (p[0], p[1], p[2] * s)
            for k, v0, v1, c in ((0, .5, .02, .72), (1, .98, .5, 1)):
                q = [z(row(a, k)), z(row(b, k)), z(row(b, k + 1)), z(row(a, k + 1))]; uv = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]; q, uv = (q, uv) if s > 0 else ([q[1], q[0], q[3], q[2]], [uv[1], uv[0], uv[3], uv[2]]); m.quad(mat, *q, uv, by(tint, c))
                if inner: q = [add(p, (0, .03 if not k else 0, -.035 * s)) for p in (q[1], q[0], q[3], q[2])]; m.quad(mat, *q, [uv[1], uv[0], uv[3], uv[2]], by(tint, .62 if k else .5))
        l, r = row(a, 0), row(b, 0); m.quad('tar', (l[0], l[1], -l[2]), (r[0], r[1], -r[2]), (r[0], r[1], r[2]), (l[0], l[1], l[2]), tint=(.7, .7, .7))
        if inner: m.quad(mat, (l[0], l[1] + .035, l[2]), (r[0], r[1] + .035, r[2]), (r[0], r[1] + .035, -r[2]), (l[0], l[1] + .035, -l[2]), ((u0, .98), (u1, .98), (u1, .02), (u0, .02)), by(tint, .55))
    for s in (-1, 1): m.tube('tar', [(q[0], q[2], q[1] * s) for q in S], .035, 5, 1.2, (1.15, 1.1, 1.05))
    for i in (0, n): x, w, y, low = S[i]; e = 1 if i else -1; q = [(x, low, -w * flat * e), (x, low, w * flat * e), (x, y, w * e), (x, y, -w * e)]; q = [q[1], q[0], q[3], q[2]]; m.quad(mat, *q, tint=by(tint, .85)); m.quad(mat, *[add(p, (-.035 * e, 0, 0)) for p in (q[1], q[0], q[3], q[2])], tint=by(tint, .5)); m.stick('tar', (x, y, -w - .02), (x, y, w + .02), .1, .06, (1, 0, 0))
    return S
def thwart(m, S, x, y, d=.24):
    i = min(range(len(S)), key=lambda i: abs(S[i][0] - x)); w = S[i][1] * .93; m.stick('planks', (x, y, -w), (x, y, w), d, .035, (1, 0, 0), (1.05, 1, .95), skip='ab')
def oar(m, a, b):
    m.tube('silver', [a, add(a, by(sub(b, a), .72))], .021, 6, .9, (1.05, 1, .92), ends=True); t = unit(sub(b, a)); m.stick('silver', add(a, by(sub(b, a), .7)), b, .12, .018, unit(cross(t, (0, 1, 0))), (.92, .88, .82))


def river_ferry(m):
    """a flat ferry, 6.6 by 2.7 m: a deck of planks 6 by 2.4 with a low edge, a sweep at its stern, two tyres of rope, a lamp post without its lamp"""
    y, d = .52, .06
    for i in range(12): x = -2.75 + i * .5; m.stick('planks', (x, y - .03, -1.2), (x, y - .03, 1.2), .485, d, (1, 0, 0))
    for s in (-1, 1):
        q = [(-3.0, 0, s * 1.22), (3.0, 0, s * 1.22), (3.0, y - .06, s * 1.27), (-3.0, y - .06, s * 1.27)]; q = q if s > 0 else [q[1], q[0], q[3], q[2]]
        for k in range(4): a, b = k / 4, (k + 1) / 4; f = lambda t, h: add(by(q[0], (1 - t) * (1 - h)), by(q[1], t * (1 - h)), by(q[2], t * h), by(q[3], (1 - t) * h)); m.quad('planks', f(a, 0), f(b, 0), f(b, 1), f(a, 1), UP if k % 2 else ((.98, .98), (.02, .98), (.02, .02), (.98, .02)), (.72, .7, .66))
        m.stick('tar', (-3.05, y + .05, s * 1.26), (3.05, y + .05, s * 1.26), .1, .13, (0, 0, 1), (1.15, 1.1, 1.05)); m.stick('rust', (-3.0, .3, s * 1.29), (3.0, .3, s * 1.29), .05, .012, (0, 1, 0), skip='ab')
        r = [(s * 3.0, y - .06, -1.25), (s * 3.0, y - .06, 1.25), (s * 3.3, y - .02, 1.15), (s * 3.3, y - .02, -1.15)]; e = [(s * 3.0, 0, -1.2), (s * 3.0, 0, 1.2), (s * 3.3, y - .06, 1.15), (s * 3.3, y - .06, -1.15)]; e = e if s < 0 else [e[1], e[0], e[3], e[2]]; m.quad('planks', *e, tint=(.65, .62, .58)); m.stick('planks', (s * 3.15, y - .03, -1.17), (s * 3.15, y - .03, 1.17), .32, d, (1, 0, 0), (.95, .9, .85))
        for x in (-1.9, 1.7): m.tube('rope', [(x + math.cos(a) * .19, .3 + math.sin(a) * .19, s * 1.37) for a in [k / 12 * math.tau for k in range(12)]], .055, 6, .3, closed=True)
        for x in (-2.7, 2.7): m.turned('rust', (x, y + .11, s * 1.26), [(.06, 0), (.035, .03), (.035, .1), (.055, .12), (0, .13)], 8)
    m.quad('tar', (-3.0, 0, -1.22), (3.0, 0, -1.22), (3.0, 0, 1.22), (-3.0, 0, 1.22), tint=(.6, .6, .6)); m.stick('tar', (-2.62, y, 0), (-2.62, y + .95, 0), .11, .11); m.stick('tar', (-2.62, y + .95, -.16), (-2.62, y + .95, .16), .1, .08); oar(m, (-1.5, y + 1.42, .12), (-4.7, .02, -.1))
    m.stick('tar', (2.55, y, -1.05), (2.55, y + 1.9, -1.05), .08, .08); m.tube('rust', [(2.55, y + 1.85, -1.05), (2.55, y + 1.98, -.95), (2.55, y + 1.95, -.7), (2.55, y + 1.88, -.68)], .012, 5); m.tube('rope', [(2.7, y + .16, 1.26), (2.45, y + .05, 1.0), (2.2, y + .03, .95), (2.05, y + .03, .8), (2.2, y + .03, .66), (2.4, y + .03, .75)], .016, 5, .3)
def house_boat(m):
    """a covered boat one lives on, 7.4 by 2.2 m, 2.2 high: a bent mat roof on ribs, open at both ends, a mat floor, washing, a stove, a water jar"""
    S = hull(m, 7.2, 2.2, 0, .74, .42, .5, n=12, flat=.7, bow=.3); y = .5
    for i in range(12): x = -2.75 + i * .5; w = .93 if abs(x) < 2 else .78; m.stick('planks', (x, y, -w), (x, y, w), .485, .04, (1, 0, 0), skip='ab')
    n = 8; X0, X1 = -1.9, 1.5; arc = lambda e, r=1: (.7 + 1.32 * math.sin(e) ** .82 * r, 1.06 * math.cos(e) * r)
    for k in range(3):
        a, b = X0 + (X1 - X0) * k / 3 - (.05 if k else 0), X0 + (X1 - X0) * (k + 1) / 3; lift = .02 * (k % 2)
        for i in range(n):
            e, f = i / n * math.pi, (i + 1) / n * math.pi; (p, q), (r, s) = arc(e), arc(f); p, r = p + lift, r + lift; u = ((FOLD(i / 2), .98), (FOLD(i / 2), .02), (FOLD((i + 1) / 2), .02), (FOLD((i + 1) / 2), .98)); m.quad('weave', (a, p, q), (b, p, q), (b, r, s), (a, r, s), u, (1.1, 1.05, .95), [unit((0, math.sin(t), math.cos(t))) for t in (e, e, f, f)]); m.quad('weave', (b, p - .02, q * .98), (a, p - .02, q * .98), (a, r - .02, s * .98), (b, r - .02, s * .98), (u[1], u[0], u[3], u[2]), (.5, .47, .42))
    for x in (X0, X0 + 1.13, X0 + 2.27, X1): m.tube('bamboo', [(x, *arc(i / 8 * math.pi, 1.015)) for i in range(9)], .022, 5, .9)
    for s in (-1, 1): m.tube('bamboo', [(X0 - .1, .98, s * 1.08), (X1 + .1, .98, s * 1.08)], .02, 5, .9, ends=True)
    m.quad('mat', (X0 + .2, y + .03, .75), (X1 - .2, y + .03, .75), (X1 - .2, y + .03, -.75), (X0 + .2, y + .03, -.75)); m.pillow('quilt', (-1.2, y + .03, -.42), (.9, .22, .55), 4, 3); m.slab('silver', (.7, y + .02, -.8), (1.25, y + .42, -.4), skip='b')
    # before the roof: a clay stove with a pot, a jar; behind it a pole with washing
    m.turned('rust', (2.05, y + .02, .3), [(.13, 0), (.17, .1), (.16, .24), (.12, .25), (.1, .18), (0, .18)], 10, tint=(1.3, 1.1, 1)); m.turned('chipped', (2.05, y + .26, .3), [(.08, 0), (.13, .05), (.14, .12), (.12, .13), (0, .15)], 10, tint=(.35, .33, .32)); m.turned('stone', (2.1, y + .02, -.42), [(.12, 0), (.2, .12), (.2, .28), (.13, .4), (.14, .43), (.1, .42), (0, .4)], 10, tint=(.75, .6, .5))
    for x in (-2.9, -2.2): m.tube('bamboo', [(x, y, -.55), (x, y + 1.35, -.55)], .018, 5, .9, ends=True)
    m.tube('bamboo', [(-3.05, y + 1.3, -.55), (-2.0, y + 1.3, -.55)], .014, 5, .9, ends=True); [m.sheet3(q, (x, y + h, -.53), (x + w, y + h + .02, -.55), (x + w, y + 1.29, -.55), (x, y + 1.29, -.55), ((.1, .9), (.6, .9), (.6, .1), (.1, .1))) for q, x, w, h in (('indigo', -2.95, .34, .7), ('flowers', -2.56, .3, .82))]
    oar(m, (-2.4, 1.5, .45), (-5.0, -.0, .62)); m.stick('tar', (-3.1, .9, .5), (-3.1, 1.24, .5), .06, .06)
def row_boat(m):
    """a small rowing boat, 3.2 by 1.2 m, two oars laid in it, a bailer, a rope at its bow"""
    S = hull(m, 3.2, 1.2, 0, .46, .16, .62, n=8, tint=(1.05, 1.02, .98)); thwart(m, S, -.55, .34); thwart(m, S, .45, .34); oar(m, (-1.05, .4, .2), (1.15, .44, .32)); oar(m, (-1.0, .4, -.22), (1.2, .43, -.28))
    m.turned('chipped', (-.05, .04, .15), [(.07, 0), (.1, .12), (.092, .12), (.06, .012), (0, .012)], 9); m.tube('rope', [(1.62, .6, 0), (1.45, .4, .05), (1.2, .1, .1), (1.0, .06, -.1), (1.15, .06, -.2)], .014, 5, .3)
def row_boat_up(m):
    """the same, keel up on two logs, three planks new: it may lie half in water"""
    b = Bunk(); b.r = random.Random(5); hull(b, 3.2, 1.2, 0, .46, .16, .62, n=8, tint=(.86, .84, .8))
    for k, (P, N, T, C, I) in b.parts.items(): s = m.parts.setdefault(k, ([], [], [], [], [])); o = len(s[0]); s[0].extend([(p[0], .72 - p[1], -p[2]) for p in P]); s[1].extend([(q[0], -q[1], -q[2]) for q in N]); s[2].extend(T); s[3].extend(C); s[4].extend(o + i for i in I)
    m.stick('tar', (-1.2, .74, 0), (1.25, .74, 0), .06, .05, (0, 0, 1)); [m.tube('bark', [(x, .07, -.75), (x, .07, .75)], .07, 7, .6, ends=True) for x in (-.8, .85)]
    for x, z in ((-.5, .3), (.3, -.31), (.75, .28)): m.slab('silver', (x - .3, .705, z - .06), (x + .3, .727, z + .06), tint=(1.2, 1.12, 1))


def pen_side(m, L, tint=W):
    for y, z in ((.12, -.18), (.12, .18)): m.tube('bamboo', [(-L / 2, y, z), (L / 2, y, z)], .06, 6, 1.2, tint, ends=True)
def fish_pen(m):
    """a pen that floats: a square of walkways 3.6 m wide on drums, nets hung inside, a scoop net; its water is yours"""
    R = 1.8
    for s in (-1, 1):
        for z in (-.14, 0, .14): m.stick('planks', (-R - .22, .36, s * R + z), (R + .22, .36, s * R + z), .13, .035, (0, 0, 1)); m.stick('planks', (s * R + z, .355, -R + .22), (s * R + z, .355, R - .22), .13, .035, (1, 0, 0), (.92, .9, .86))
        for x in (-1.45, 0, 1.45): drum(m, x, s * R, 'tin' if x else 'rust')
        # the net falls inside, from the edge to below the water
        for k in range(3): a, b = -R + .2 + k * 1.067, -R + .2 + (k + 1) * 1.067; z = s * (R - .22); m.sheet3('mesh', (a, -.6, z * .93), (b, -.6, z * .93), (b, .4, z), (a, .4, z), tint=(.8, .85, .8), back=.8); m.sheet3('mesh', (z * .93, -.6, a), (z * .93, -.6, b), (z, .4, b), (z, .4, a), tint=(.8, .85, .8), back=.8)
        for x in (-R, R): m.stick('silver', (x, .1, s * R), (x, .95, s * R), .08, .08)
        m.tube('rope', [(-R, .85, s * R), (0, .66, s * R), (R, .85, s * R)], .014, 5, .3); m.tube('rope', [(s * R, .85, -R), (s * R, .68, 0), (s * R, .85, R)], .014, 5, .3)
    for i in range(10): a = i / 10 * math.tau; x, z = math.cos(a), math.sin(a); k = 1.45 / max(abs(x), abs(z)); m.turned('bone', (x * k, .1, z * k), [(0, -.05), (.05, 0), (0, .05)], 6, tint=(1, .55, .4))
    m.tube('bamboo', [(.4, .4, 1.86), (1.75, .52, 1.7)], .016, 5, .9, ends=True)
def drum(m, x, z, mat):
    m.turned(mat, (x, .17, z), [(0, -.36), (.17, -.36), (.18, -.12), (.17, 0), (.18, .12), (.17, .36), (0, .36)], 9, 'x', rep=2)
def broken_pen(m):
    """a corner of a pen the river threw up: a bent walkway, one drum, torn net, 2.6 by 2 m"""
    for z in (-.14, 0, .14): m.stick('planks', (-1.3, .42 + z * .2, z), (.35 + z, .24, z), .13, .035, (0, 0, 1), (.8, .8, .76)); m.stick('planks', (.5 + z, .2, .1), (.75 + z, .07, 1.35 + z), .13, .035, (1, 0, 0), (.75, .75, .72))
    drum(m, -.75, 0, 'rust'); m.stick('silver', (.45, -.05, -.1), (.62, .95, -.2), .08, .08); m.stick('silver', (-1.25, 0, .1), (-1.35, .8, .3), .08, .08)
    f = lambda u, v: (-1.1 + 1.6 * u, .52 * (1 - v) ** 1.6 + .04 + .05 * math.sin(u * 6 + v * 4), .15 + 1.1 * v + .15 * math.sin(u * 5))
    for i in range(4):
        for j in range(3): m.sheet3('mesh', f(i / 4, (j + 1) / 3), f((i + 1) / 4, (j + 1) / 3), f((i + 1) / 4, j / 3), f(i / 4, j / 3), tint=(.7, .75, .68), back=.8)
def driftwood(m):
    """a heap of what the river left, 2.4 by 1 m"""
    r = random.Random(17)
    for i in range(9): a, x, z = r.uniform(-.5, .5) + (1.3 if i % 4 == 3 else 0), r.uniform(-.5, .5), r.uniform(-.28, .28); l = r.uniform(.5, 1.15); y = .06 + .045 * (i % 5); d = (math.cos(a) * l, r.uniform(-.03, .1), math.sin(a) * l * .8); p = [add((x, y, z), by(d, -1)), add((x, y + .03, z), by(d, .1), (0, 0, .05)), add((x, y, z), d)]; m.tube('bark' if i % 3 else 'silver', p, lambda t, R=r.uniform(.045, .085): R * (1.1 - .5 * t), 6, .8, (.95, .95, .92), ends=True)
    m.stick('planks', (-.9, .1, .35), (.55, .22, .5), .2, .03, (0, 0, 1)); m.stick('jade', (.1, .2, -.4), (1.1, .1, -.2), .16, .025, (0, 0, 1)); m.pillow('straw', (.2, 0, .1), (1.3, .13, .7), 3, 2.4)


def flood_door(m):
    """one steel leaf that falls out of its frame: 3 m wide, 3 high, .16 thick, ribbed before, plain behind; it hangs from two eyes at its top"""
    X, H = 1.5, 3.0; m.quad('chipped', (-X, 0, .04), (X, 0, .04), (X, H, .04), (-X, H, .04), tint=(.62, .7, .66)); m.quad('rust', (X, 0, -.04), (-X, 0, -.04), (-X, H, -.04), (X, H, -.04), tint=(.95, .95, .95)); m.outside('rust', (-X, 0, -.04), (X, H, .04), 'xXyY', (.9, .9, .9))
    for y in (.08, .78, 1.5, 2.22, 2.92): m.stick('rust', (-X, y, .07), (X, y, .07), .12, .06, (0, 1, 0), (1.05, 1.02, 1))
    for x in (-1.42, -.72, 0, .72, 1.42): m.stick('rust', (x, 0, .06), (x, H, .06), .09, .045, (1, 0, 0), (1, .97, .95), skip='ab')
    for x in (-.9, .9): m.slab('rust', (x - .1, H, -.02), (x + .1, H + .12, .02)); m.tube('rust', [(x + math.cos(a) * .055, H + .17 + math.sin(a) * .055, 0) for a in [k / 9 * math.tau for k in range(9)]], .018, 5, closed=True)
    m.quad('chipped', (-X, 0, .101), (X, 0, .101), (X, .14, .101), (-X, .14, .101), ((.02, .5), (.98, .5), (.98, .4), (.02, .4)), (1, .62, .2)); m.stick('leather', (-X, -.03, 0), (X, -.03, 0), .09, .07, (0, 0, 1), (.4, .4, .4))
def flood_frame(m):
    """what it falls out of: two grooved posts 7 m high, a beam with two wheels and a drum; the leaf slides between x -1.5 and 1.5"""
    for s in (-1, 1): m.stick('rust', (s * 1.72, 0, 0), (s * 1.72, 7, 0), .22, .1, (1, 0, 0)); [m.stick('rust', (s * 1.56, 0, z), (s * 1.56, 7, z), .14, .05, (1, 0, 0), skip='ab') for z in (-.13, .15)]; [m.stick('rust', (s * 1.72, y, -.1), (s * 1.72, y - .9, -.62), .09, .07) for y in (3.4, 6.6)]; m.slab('stone', (s * 1.72 - .3, 0, -.32), (s * 1.72 + .3, .34, .32))
    m.stick('rust', (-1.95, 6.95, 0), (1.95, 6.95, 0), .36, .3, (0, 1, 0), (1.05, 1, .97)); m.stick('chipped', (-1.9, 6.95, .156), (1.9, 6.95, .156), .2, .006, (0, 1, 0), (1, .62, .2), skip='ab')
    for x in (-.9, .9): m.turned('tar', (x, 6.62, 0), [(.0, -.04), (.17, -.04), (.13, 0), (.17, .04), (0, .04)], 12, 'z', tint=(1.3, 1.2, 1.1)); m.tube('rope', [(x + .15, 6.62, 0), (x + .15, 6.15, 0)], .018, 5, .3)
    m.turned('rust', (0, 7.32, 0), [(.0, -.5), (.24, -.5), (.24, -.46), (.13, -.45), (.13, .45), (.24, .46), (.24, .5), (0, .5)], 12, 'x', rep=2); [m.stick('rust', (x, 7.1, 0), (x, 7.36, 0), .06, .24) for x in (-.58, .58)]


def packed_bundle(m):
    """a quilt with everything in it, its corners knotted, .7 across"""
    m.pillow('quilt', (0, 0, 0), (.68, .44, .62), 5, 2.7, rep=1.2); [m.tube('quilt', [(0, .4, 0), (math.cos(a) * .07, .5, math.sin(a) * .07), (math.cos(a) * .16, .52, math.sin(a) * .16), (math.cos(a) * .2, .46, math.sin(a) * .2)], lambda t: .03 + .035 * t * (1.4 - t), 5, .5, ends=True) for a in (.5, 2.2, 3.7, 5.2)]
def packed_bags(m):
    """what a family takes along, 1.5 by .8 m, 1 high: a trunk, a tied roll of bedding, a bundle, a pot, a stool on top"""
    m.outside('jade', (-.7, 0, -.3), (.2, .46, .25), 'xXzZY', (.9, .92, .88)); [m.stick('leather', (x, 0, .256), (x, .46, .256), .04, .006, skip='ab') for x in (-.5, 0)]; [m.stick('leather', (x, .463, .25), (x, .463, -.3), .04, .006, skip='ab') for x in (-.5, 0)]
    m.tube('mat', [(-.68, .62, -.03), (.16, .62, -.03)], .15, 9, .4, ends=True); [m.tube('rope', [(x, .62 + math.sin(a) * .16, -.03 + math.cos(a) * .16) for a in [k / 10 * math.tau for k in range(10)]], .01, 4, .3, closed=True) for x in (-.5, -.02)]
    m.pillow('flowers', (.52, 0, .02), (.6, .42, .56), 4, 2.7, rep=1.3); m.tube('flowers', [(.52, .38, .02), (.5, .47, .05), (.42, .52, .1)], lambda t: .03 + .05 * t, 5, .5, ends=True); m.pillow('canvas', (.45, .36, -.14), (.44, .24, .3), 3, 2.8, tint=(1.6, 1.5, 1.3))
    m.turned('chipped', (-.1, 0, .5), [(.11, 0), (.15, .05), (.15, .17), (.13, .18), (0, .2)], 10, tint=(.5, .48, .46)); m.stick('bamboo', (-.85, .05, .36), (.4, .95, -.34), .03, .03)
def river_anchor(m):
    """a four-armed iron anchor with a turn of rope, lying, .9 long"""
    m.tube('rust', [(-.42, .07, 0), (.4, .16, 0)], .024, 6, ends=True)
    for a in (.3, 1.87, 3.44, 5.0): c, s = math.cos(a), math.sin(a); f = lambda x, r: (x, .16 + (x - .4) * .1 + c * r * .8, s * r); m.tube('rust', [f(.4, 0), f(.38, .12), f(.28, .21), f(.14, .26)], lambda t: .021 - .008 * t, 5, ends=True)
    m.tube('rust', [(-.46 + math.cos(a) * .05, .07 + math.sin(a) * .05, 0) for a in [k / 9 * math.tau for k in range(9)]], .012, 5, closed=True); [ring(m, (-.62 + j * .03, .02 + j * .035, .12), .17 - j * .02, .017, j, 16, 5) for j in range(3)]
def oar_pair(m):
    """two oars leaning together, 2.4 m; lean them on a wall behind"""
    oar(m, (-.1, 2.35, -.02), (-.16, 0, .22)); oar(m, (.12, 2.3, -.02), (.2, 0, .3))
def plank_forge(m):
    """a small forge on a raft of planks, 1.5 by .9 m, .8 high: a clay hearth, a box bellows, an anvil on a log; the coals are a piece of their own"""
    for i in range(5): m.stick('planks', (-.75, .05, -.36 + i * .18), (.75, .05, -.36 + i * .18), .17, .05, (0, 0, 1))
    for x in (-.55, .55): m.stick('tar', (x, .012, -.44), (x, .012, .44), .09, .025)
    m.turned('rust', (-.3, .075, 0), [(.3, 0), (.32, .1), (.3, .32), (.33, .36), (.27, .36), (.2, .24), (0, .22)], 11, tint=(1.15, 1, .92), rep=2); m.quad('hole', (-.36, .13, .322), (-.24, .13, .322), (-.24, .22, .322), (-.36, .22, .322), tint=(.03, .025, .02))
    m.slab('silver', (.12, .075, -.4), (.72, .36, -.14), 'x'); m.tube('silver', [(.72, .22, -.27), (.95, .22, -.27)], .016, 5, ends=True); m.stick('silver', (.95, .13, -.27), (.95, .31, -.27), .03, .03); m.tube('rust', [(.12, .2, -.27), (-.06, .18, -.14)], .022, 6)
    m.turned('bark', (.42, .075, .2), [(.14, 0), (.13, .34)], 9, rep=2); m.turned('ends', (.42, .075, .2), [(.13, .34), (0, .34)], 9, rep=.5); m.slab('rust', (.34, .415, .14), (.5, .47, .26), tint=(.5, .5, .52)); m.slab('rust', (.27, .47, .13), (.6, .55, .27), tint=(.5, .5, .52)); m.tube('rust', [(.27, .515, .2), (.15, .53, .2)], lambda t: .034 * (1.05 - t), 6, tint=(.5, .5, .52))
    m.tube('silver', [(.05, .1, .36), (.36, .1, .4)], .013, 5, ends=True); m.slab('rust', (.33, .075, .36), (.42, .125, .44), tint=(1.4, 1.3, 1.3)); m.pillow('leather', (-.62, .075, .32), (.24, .22, .22), 3, 2.6, tint=(.6, .55, .5))
def forge_coals(m):
    """its coals: they glow, at COALS from the forge's origin"""
    r = random.Random(4)
    for i in range(15): a = i * 2.4; q = .17 * math.sqrt((i + .5) / 15); s = r.uniform(.028, .045); k = r.choice((1, .8, .45)); m.turned('ember', (math.cos(a) * q, .02 + r.uniform(0, .03), math.sin(a) * q), [(0, -s), (s, 0), (0, s)], 5, tint=(1 * k, .32 * k, .05 * k))


THINGS = [river_ferry, house_boat, row_boat, row_boat_up, fish_pen, broken_pen, driftwood, flood_door, flood_frame, packed_bundle, packed_bags, river_anchor, oar_pair, plank_forge, forge_coals]
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in THINGS:
        m = Bunk(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); Q = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:16}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)), [round((max(p[k] for p in Q) + min(p[k] for p in Q)) / 2 if k != 1 else min(p[1] for p in Q), 3) for k in range(3)])
