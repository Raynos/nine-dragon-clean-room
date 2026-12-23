"""The Cloud Gardens' second set: azaleas for the lawns' edges, and what stands in and round a still pool: lily pads, lotus, stepping stones, a stone basin with
its ladle, a low bamboo fence. One painted sheet of its own.

  python3 -I tools/look/catalogue/pond.py <painted> <out>    then make.mjs with pond.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, by, cross, flat, kit, small, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['large', 'large_pale', 'large_green', 'lily', 'pad', 'lotus', 'bud', 'stalk', 'stone', 'wet', 'granite', 'canes', 'rotten', 'net', 'clay', 'floats']
PARTS = {'cane': (868, 522, 902, 762), 'moss': (300, 616, 470, 660), 'heart': (846, 88, 946, 170), 'lichen': (30, 540, 220, 720)}
SHEET = f'{PAINTED}/pond/mockup.png'
Pond = kit(SHEET, CELLS, PARTS, (), {'azalea': small(SHEET, (6, 6, 250, 250)), 'azalea_pale': small(SHEET, (262, 6, 506, 250)), 'green': small(SHEET, (518, 6, 762, 250))})


# ---- azaleas: round low bushes, clipped by hand, uneven, in full flower ----
round_ = lambda f, low: .47 * (.35 * f / low + .65 * math.tan(f / 2) / math.tan(low / 2))  # so that the flowers keep their shape down the sides
def lump(m, mat, at, size, r, n=9, k=4, tint=W, low=1.75):
    """a mound of flowers: its picture laid from the top down over the sides, without a seam; `low` how far round it goes (radians from the top)"""
    c = [r.uniform(0, TAU) for _ in range(3)]; bump = lambda a, f: 1 + .07 * math.sin(3 * a + c[0]) * math.sin(f * 2) + .06 * math.sin(5 * a + c[1] + f * 3)
    J = [[r.uniform(-.045, .045) for _ in range(n)] for _ in range(k + 1)]
    def at_(j, i): f = j / k * low; a = (i % n) / n * TAU + (j % 2) * TAU / n / 2; e = bump(a, f) + (J[j][i % n] if j else 0); d = (math.sin(f) * math.cos(a), math.cos(f), math.sin(f) * math.sin(a)); return add(at, [d[q] * size[q] * e for q in range(3)]), unit([d[q] / size[q] for q in range(3)]), (.5 + round_(f, low) * math.cos(a), .5 + round_(f, low) * math.sin(a))
    for j in range(k):
        for i in range(n):
            o = j % 2; a, b = at_(j, i), at_(j, i + 1); c_, d = at_(j + 1, i), at_(j + 1, i + 1)
            for t in (((a, d, c_), (a, b, d)) if o == 0 else ((a, b, c_), (b, d, c_))):
                if j == 0 and t[0][0] == t[1][0]: continue
                p = [q[0] for q in t]; g = sum(x * y for x, y in zip(cross(sub(p[1], p[0]), sub(p[2], p[0])), t[2][1])); t = t if g > 0 else (t[0], t[2], t[1]); shade = .62 + .38 * min(1, max(0, (t[2][0][1] - at[1]) / size[1] + .35)); m.quad(mat, *[q[0] for q in t], t[2][0], [q[2] for q in t] + [t[2][2]], by(tint, shade), [q[1] for q in t] + [t[2][1]])
def sprigs(m, mat, at, size, r, n, l, tint=W):
    """small flowers and leaves that stick out of the round of it, or it looks cut out of foam"""
    for _ in range(n):
        a, f = r.uniform(0, TAU), math.acos(r.uniform(.05, .98)); d = (math.sin(f) * math.cos(a), math.cos(f), math.sin(f) * math.sin(a)); p = add(at, [d[q] * size[q] * .97 for q in range(3)]); s = unit(cross(d, (r.uniform(-1, 1), .3, r.uniform(-1, 1)))); t = unit(add(cross(s, d), by(d, r.uniform(.5, 1.1)))); u, v = r.uniform(.04, .84), r.uniform(.04, .84)
        m.quad(mat, add(p, by(s, -l * .5)), add(p, by(s, l * .5)), add(add(p, by(s, l * .32)), by(t, l * .95)), add(add(p, by(s, -l * .32)), by(t, l * .95)), ((u, v + .11), (u + .11, v + .11), (u + .11, v), (u, v)), tint, [unit(add(d, (0, .4, 0)))] * 4)
def bush(m, r, L, n, sprig, l):
    L = [(mat, (at[0], size[1] * .2 - .015, at[2]), (size[0], size[1] * 1.22, size[2]), a, b) for mat, at, size, a, b in L]  # every mound stands on the ground
    for mat, at, size, sides, rings in L: lump(m, mat, at, size, r, sides, rings)
    for mat, at, size, _, _ in L: sprigs(m, mat, at, size, r, sprig, l, (1.1, 1.1, 1.1)); sprigs(m, 'green', at, size, r, sprig // 3, l * .7, (1.9, 2.0, 1.7))
def azalea(m):
    """a low round azalea, .9 x .5 x .8, deep pink with some pale"""
    r = random.Random(7); L = [('azalea', (-.16, .17, .02), (.27, .31, .30), 11, 5), ('azalea', (.19, .14, .1), (.24, .27, .25), 10, 5), ('azalea_pale', (.13, .15, -.17), (.24, .25, .2), 10, 5), ('azalea', (-.12, .11, -.2), (.22, .22, .17), 9, 4)]; bush(m, r, L, 0, 24, .055)
def azalea_small(m):
    """the same, small, .5 x .35 x .5, pale with some deep pink"""
    r = random.Random(12); L = [('azalea_pale', (-.05, .11, .03), (.18, .215, .185), 9, 4), ('azalea', (.11, .09, -.06), (.13, .16, .155), 8, 4)]; bush(m, r, L, 0, 14, .05)


# ---- on the water ----
def leaf(m, mat, at, R, r, notch=.0, cup=0., sides=16, tilt=(0, 0), tint=W, wave=.03, rows=2):
    """a round leaf round its stalk; `cup` how much its rim stands over its middle; `notch` the cut of a lily's leaf (radians)"""
    a0 = r.uniform(0, TAU); c = r.uniform(0, TAU); ta, tb = tilt
    def p(j, i): e = j / rows; a = a0 + notch / 2 + (TAU - notch) * i / sides; q = R * e * (1 + .035 * math.sin(3 * a + c)); y = cup * e ** 1.7 + wave * e * e * math.sin(5 * a + c); x, z = q * math.cos(a), q * math.sin(a); return add(at, (x, y + x * ta + z * tb, z)), (.5 + .455 * e * math.cos(a), .485 + .455 * e * math.sin(a))
    nn = lambda q: unit((-(q[0] - at[0]) * cup * 1.6 / R / R - ta, 1, -(q[2] - at[2]) * cup * 1.6 / R / R - tb))
    for i in range(sides):
        for j in range(rows):
            q = [p(j, i), p(j + 1, i), p(j + 1, i + 1), p(j, i + 1)]; q = [q[0], q[3], q[2], q[1]]
            if j == 0: q = [q[0], q[2], q[3], q[3]]
            m.quad(mat, *[v[0] for v in q], [v[1] for v in q], by(tint, .82 + .18 * (j + 1) / rows), [nn(v[0]) for v in q])
def flower(m, mat, at, R, r, rows=((9, 1, .1), (8, .72, .55), (6, .46, 1.0)), H=.08):
    """open petals in rings round a yellow heart; one ring: how many, how long, how steep"""
    for w, (n, l, up) in enumerate(rows):
        for i in range(n):
            a = (i + w * .5) / n * TAU + r.uniform(-.08, .08); d, s = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a)); f = lambda e, b: add(at, ((d[0] * e * l * math.cos(up * e) + s[0] * b) * R, H * w * .12 + e * l * math.sin(up * min(1, e * 1.25)) * R * .8, (d[1] * e * l * math.cos(up * e) + s[1] * b) * R)); B = .3 * l; uv = lambda e, b: (.5 + (.12 + .35 * e) * math.cos(a) + b * .3 * s[0], .5 + (.12 + .35 * e) * math.sin(a) + b * .3 * s[1])
            P = [(.08, -B * .3), (.08, B * .3), (.6, B), (.6, -B)]; T = [(.6, -B), (.6, B), (1, 0), (1, 0)]
            for q in (P, T): m.quad(mat, *[f(*v) for v in q], [uv(*v) for v in q], by(W, 1.0 - .06 * w), [unit((-d[0] * .3, 1, -d[1] * .3))] * 4)
    m.turned('heart', add(at, (0, H * .1, 0)), [(R * .24, 0), (R * .26, R * .2), (R * .12, R * .27), (0, R * .24)], 9, tint=(1.1, 1.1, 1.0))
def lily_pads(m):
    """a group of water-lily leaves lying flat, 1.4 x .06 x 1.1, one flower open, one shut; its foot is the water"""
    r = random.Random(3); L = [(-.42, -.18, .25), (.02, -.3, .22), (.4, -.12, .27), (-.14, .13, .2), (.22, .27, .23), (-.47, .27, .19), (.55, .3, .13), (-.2, -.43, .11)]
    for i, (x, z, R) in enumerate(L): leaf(m, 'pad', (x, .004 + (i % 4) * .004, z), R, r, .3, .008, 14, (0, 0), ((1, 1, 1), (.88, .98, .85), (1.05, 1.0, .85), (.9, .95, .9))[i % 4], .005, 2)
    flower(m, 'lily', (.13, .012, .02), .1, r, H=.05); m.turned('bud', (-.27, .0, -.12), [(.0, 0), (.024, .008), (.03, .028), (.018, .05), (0, .062)], 8, rep=1)
def lotus(m):
    """three lotus leaves and a bud on their stalks out of the water, .7 x .75 x .6"""
    r = random.Random(9); S = lambda a, b, t=.012: m.tube('stalk', smooth([(a[0], 0, a[1]), ((a[0] * 1.3 + b[0]) / 2.3, b[1] * .5, (a[1] * 1.3 + b[2]) / 2.3), b], 2), t, 6, 1.6)
    for a, b, R, t in (((.02, .02), (-.14, .55, .05), .21, (-.18, .1)), ((.05, -.02), (.17, .42, -.1), .19, (.22, -.16)), ((0, .05), (.1, .27, .16), .14, (.1, .28))): S(a, b); leaf(m, 'lotus', b, R, r, 0, .05, 16, t, (1.12, 1.12, 1.1), .022, 3)
    S((-.02, -.03), (-.02, .63, -.13)); m.turned('bud', (-.02, .62, -.13), [(.012, 0), (.04, .02), (.048, .05), (.032, .095), (.008, .125), (0, .13)], 9, rep=1.5, tint=(1.08, 1.05, 1.05))
def stone(seed, sx, sz):
    def make(m):
        r = random.Random(seed); n = 11; R = [1 + r.uniform(-.13, .1) for _ in range(n)]; p = lambda k, y, i, f: (math.cos(i / n * TAU) * sx / 2 * R[i % n] * f, y, math.sin(i / n * TAU) * sz / 2 * R[i % n] * f); flat(m, 'lichen', [p(0, .2, i, .84) for i in range(n)], (0, .204, 0), (0, 1, 0), (1.02, 1.02, 1.0))
        L = [(.2, .84), (.178, .95), (.1, 1.0), (0, .93)]
        for (y0, f0), (y1, f1), mat, t in zip(L, L[1:], ('stone', 'wet', 'wet'), (.95, .8, .55)):
            for i in range(n): u0, u1 = [.04 + .92 * abs((e / n * 3 + 1) % 2 - 1) for e in (i, i + 1)]; o = lambda e: unit((math.cos(e / n * TAU), .9 if y1 > .15 else .15, math.sin(e / n * TAU))); m.quad(mat, p(0, y1, i + 1, f1), p(0, y1, i, f1), p(0, y0, i, f0), p(0, y0, i + 1, f0), ((u1, .6 - y1 * 2), (u0, .6 - y1 * 2), (u0, .55 - y0 * 2), (u1, .55 - y0 * 2)), (t,) * 3, [o(i + 1), o(i), o(i), o(i + 1)])
    make.__name__ = f'step_stone_{"abc"[seed - 1]}'; return make


# ---- beside it ----
def stone_basin(m):
    """a hewn stone basin full of water with a bamboo ladle across it, .6 x .5 x .6"""
    g = (.95, .95, .93); m.turned('granite', (0, 0, 0), [(.24, 0), (.29, .05), (.3, .2), (.295, .36), (.28, .4), (.235, .405), (.215, .385), (.2, .34)], 18, tint=g, rep=3); flat(m, 'wet', [(math.cos(i / 18 * TAU) * .206, .355, math.sin(i / 18 * TAU) * .206) for i in range(18)], (0, .355, 0), (0, 1, 0), (.3, .4, .42)); m.turned('moss', (0, 0, 0), [(.262, 0), (.293, .05), (.296, .075)], 18, tint=(.8, .85, .7), rep=3)
    a, b = (-.29, .44, .12), (.17, .425, -.05); m.tube('cane', [a, b], .011, 7, .6, (1.1, 1.05, .95), ends=True); m.turned('cane', (.2, .395, -.061), [(.0, .006), (.04, 0), (.045, .075), (.038, .075), (.035, .02), (0, .02)], 11, tint=(1.05, .98, .85), rep=2); [m.tube('canes', [(x, .408 + .012, z - .06), (x, .408 + .012, z + .06)], .009, 5, .3, (.8, .75, .6), ends=True) for x, z in ((-.2, .09),)]
def bamboo_fence(m):
    """a low fence of split bamboo, 1.2 x .5 x .06; the next piece begins where this one ends"""
    c = (1.05, 1.0, .92); [m.tube('cane', [(-.6, y, 0), (.6, y, 0)], .014, 7, 1.21, c) for y in (.13, .43)]; m.tube('cane', [(-.6, .462, 0), (.6, .462, 0)], .018, 7, 1.21, (1.12, 1.05, .95))
    for x in (-.3, .3): m.tube('cane', [(x, 0, 0), (x, .5, 0)], .024, 8, .51, (.92, .86, .78), ends=True); [m.tube('stalk', [(x + .03 * math.cos(e / 6 * TAU), y + .012 * math.sin(e / 6 * TAU * 2), .03 * math.sin(e / 6 * TAU)) for e in range(6)], .005, 4, .3, (.12, .1, .08), closed=True) for y in (.13, .445)]
    for i in range(6): x = -.6 + i * .2; m.stick('cane', (x, .02, .02), (x + .2, .45, .02), .02, .008, (0, 0, 1), c, skip='ab'); m.stick('cane', (x + .2, .02, -.02), (x, .45, -.02), .02, .008, (0, 0, 1), by(c, .92), skip='ab')


if __name__ == '__main__': write(OUT, Pond, [azalea, azalea_small, lily_pads, lotus, stone(1, .62, .5), stone(2, .54, .5), stone(3, .5, .42), stone_basin, bamboo_fence])
