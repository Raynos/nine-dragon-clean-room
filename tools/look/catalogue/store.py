"""First Station's second set: the hoarder's rice in slumped sacks, a low lamp for its long tables, a mender's bench with her sewing machine, a platform scale. It
wears the opera house's sheet (ruin.py) and a little of the foundry's and the basket weaver's.

  python3 -I tools/look/catalogue/store.py <painted> <out>    then make.mjs with store.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, by, cross, flat, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['velvet', 'border', 'plush', 'plank', 'splinter', 'silk', 'mask_red', 'mask_jade', 'maskback', 'brass', 'jute', 'neck', 'enamel', 'japan', 'spools', 'folds']
PARTS = {'green': (10, 780, 240, 900), 'gild': (262, 778, 506, 1016), 'thread': (520, 795, 555, 835), 'indigo': (780, 790, 1010, 822), 'red': (780, 885, 1010, 915)}
OF = lambda sheet, i: (f'{PAINTED}/{sheet}/mockup.png', (i % 4 * 256 + 6, i // 4 * 256 + 6, i % 4 * 256 + 250, i // 4 * 256 + 250))
Store = kit(f'{PAINTED}/ruin/mockup.png', CELLS, PARTS, ('plank', 'splinter', 'indigo', 'red'), {'cast': OF('slag', 7), 'wicker': OF('slag', 0), 'rice': (f'{PAINTED}/pond/mockup.png', (540, 540, 740, 740))})
FOLD = lambda t: .03 + .94 * abs((t + 1) % 2 - 1)
IRON = (1.7, 1.65, 1.6)


def sack(m, size, r, tint=W, tie=1, sag=.0):
    """a full sack lying along x, its foot flat, its corners soft, tied at the `tie` end; `sag` how far its middle hangs down over what is under it"""
    L, H, D = size; nu, nv = 8, 8; c = r.uniform(0, 6)
    def f(u, a):
        e = 1 - abs(2 * u - 1) ** 3.2; w = .3 + .7 * e ** .55; y, z = math.sin(a), math.cos(a); k = lambda q: math.copysign(abs(q) ** .72, q); wob = 1 + .05 * math.sin(u * 7 + a * 2 + c); up = H / 2 + k(y) * H / 2 * w * wob; return ((u - .5) * L * (1 - .03 * math.cos(a) ** 2), max(0, up - (1 - w) * H * .12) - sag * (1 - (2 * u - 1) ** 2), k(z) * D / 2 * w * wob)
    def nn(u, a): p = f(u, a); q = unit(cross(sub(f(u, a + .05), f(u, a - .05)), sub(f(min(1, u + .03), a), f(max(0, u - .03), a)))); return q if q[1] * (p[1] - H / 2) + q[2] * p[2] >= 0 else by(q, -1)
    for i in range(nu):
        for j in range(nv):
            a, b = [-math.pi / 2 + q / nv * TAU for q in (j, j + 1)]; u0, u1 = i / nu, (i + 1) / nu; q = [(u0, a), (u0, b), (u1, b), (u1, a)]; P = [f(*p) for p in q]; low = sum(p[1] for p in P) / 4 / H; m.quad('jute', *P, [(FOLD(p[0] * 2), FOLD((p[1] + math.pi / 2) / TAU * 4)) for p in q], by(tint, .62 + .38 * min(1, max(0, low * 1.8))), [nn(*p) for p in q])
    x = tie * L * .485; m.turned('neck', (x, H * .46, 0), [(H * .2, -.02), (H * .1, .02), (H * .09, .035), (H * .2, .075), (H * .12, .085)] if tie > 0 else [(H * .12, -.085), (H * .2, -.075), (H * .09, -.035), (H * .1, -.02), (H * .2, .02)], 7, 'x', tint=tint)
def pile(seed, rows):
    """sacks laid crosswise and slumped against a wall at -z, 2.2 wide, .9 deep, 1.1 high; none like the next"""
    def make(m):
        r = random.Random(seed)
        for k, (y, L) in enumerate(rows):
            for x, z, yaw, roll in L: s = (.78 + r.uniform(-.04, .04), .27 + r.uniform(-.02, .02), .44 + r.uniform(-.02, .03)); t = by((1, r.uniform(.95, 1.0), r.uniform(.86, .98)), r.uniform(.86, 1.08)); q = r.choice((-1, 1)); m.set(lambda n: sack(n, s, r, t, q, .012 * k), (x, y, z), r.uniform(-4, 4), yaw, roll)
    make.__name__ = f'rice_pile_{"ab"[seed - 1]}'; return make
PILE_A = [(0, [(-.7, -.2, 4, 0), (.05, -.21, -3, 0), (.76, -.18, 5, 0), (-.4, .2, 6, 0), (.45, .2, -5, 0)]), (.255, [(-.62, -.17, -5, 0), (.12, -.18, 3, 0), (.72, -.1, 14, -6)]), (.5, [(-.45, -.18, 6, 0), (.28, -.16, -6, 0)]), (.745, [(-.18, -.17, -12, 3)])]
PILE_B = [(0, [(-.68, -.19, -5, 0), (.08, -.2, 3, 0), (.75, -.2, -4, 0), (.2, .2, -8, 0)]), (.255, [(-.3, -.18, 5, 0), (.46, -.17, -4, 0)]), (.5, [(.12, -.17, 10, 0)]), (.06, [(-.62, .16, 24, 14)])]
def rice_sack(m):
    """one sack that fell off, lying, .8 x .45 x .3, a little rice before its neck"""
    r = random.Random(5); sack(m, (.74, .29, .43), r)
    n = 9; flat(m, 'rice', [(.36 + math.cos(i / n * TAU) * .1 * r.uniform(.8, 1.2), .004, .1 + math.sin(i / n * TAU) * .09 * r.uniform(.8, 1.2)) for i in range(n)], (.36, .022, .1), (0, 1, 0), (1.35, 1.28, 1.12))


def low_lamp(m):
    """a green enamel shade, .45 across, on a cord 3 m long; its origin is the cord's upper end; the bulb is dead"""
    m.tube('cast', [(0, 0, 0), (0, -2.74, 0)], .006, 5, 1, (.9, .85, .8)); m.turned('cast', (0, -2.74, 0), [(.0, .012), (.022, .01), (.026, -.05), (.03, -.07)], 9, tint=IRON)
    m.turned('enamel', (0, -3.0, 0), [(.225, 0), (.215, .022), (.13, .13), (.06, .19), (.032, .205)], 18, tint=(1.15, 1.15, 1.1), rep=2); m.turned('green', (0, -3.0, 0), [(.225, 0), (.205, .02), (.12, .125), (.05, .18)], 18, tint=(1.6, 1.2, 1.35)); m.turned('neck', (0, -2.93, 0), [(0, -.045), (.02, -.035), (.03, -.01), (.018, .03), (.014, .06)], 9, tint=(1.4, 1.4, 1.3))
def mender_bench(m):
    """a narrow bench, 1.5 x .5 m, .8 high: an old sewing machine with cloth under its needle, spools on their rack, a basket of cloth beneath"""
    c = (1.15, 1.1, 1.05); [m.stick('plank', (-.75, .785, z), (.75, .785, z), .164, .03, (0, 0, 1), c) for z in (-.166, 0, .166)]
    for x in (-.69, .69):
        for z in (-.2, .2): m.stick('plank', (x, 0, z), (x, .77, z), .055, .055, tint=by(c, .9), skip='ab')
        m.stick('plank', (x, .7, -.2), (x, .7, .2), .07, .03, (0, 1, 0), by(c, .85), skip='ab')
    m.stick('plank', (-.69, .7, -.21), (.69, .7, -.21), .1, .025, (0, 1, 0), by(c, .85), skip='ab'); m.stick('plank', (-.69, .16, -.05), (.69, .16, -.05), .28, .02, (0, 0, 1), by(c, .8))
    def machine(k):
        k.slab('gild', (-.2, 0, -.085), (.2, .045, .085), tint=(1.3, 1.3, 1.3)); A = [(.15, .045, 0), (.155, .16, 0), (.12, .235, 0), (.02, .25, 0), (-.13, .24, 0)]; k.tube('gild', smooth(A, 2), lambda t: .046 - .014 * math.sin(math.pi * min(1, t * 1.2)), 9, .4, (1.35, 1.3, 1.3), ends=True)
        k.stick('gild', (-.13, .1, 0), (-.13, .27, 0), .06, .062, tint=(1.35, 1.3, 1.3)); k.stick('brass', (-.13, .055, 0), (-.13, .1, 0), .012, .012, tint=(1.5, 1.45, 1.4)); k.stick('brass', (-.13, .27, 0), (-.13, .3, 0), .012, .012); k.turned('brass', (.215, .185, 0), [(.0, -.012), (.07, -.012), (.078, 0), (.07, .012), (0, .012)], 14, 'x', tint=(.9, .85, .75)); k.turned('thread', (.05, .262, 0), [(.0, 0), (.022, 0), (.022, .008), (.014, .012), (.014, .04), (.022, .044), (.022, .052), (0, .052)], 9)
    m.set(machine, (-.12, .8, .02), 0, 0)
    X = [(-.13, .848), (-.3, .848), (-.36, .815), (-.55, .808), (-.63, .806)]
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(X, X[1:])): m.quad('red', (x1, y1, .2), (x0, y0, .2), (x0, y0, -.12), (x1, y1, -.12), ((i / 4, .97), ((i + 1) / 4, .97), ((i + 1) / 4, .03), (i / 4, .03)), n=[(0, 1, 0)] * 4)
    m.quad('red', (-.6, .56, .262), (-.2, .6, .262), (-.2, .806, .255), (-.6, .806, .255)); m.quad('red', (-.6, .806, .255), (-.2, .806, .255), (-.2, .83, .2), (-.6, .808, .2))
    m.outside('spools', (.28, .8, -.235), (.7, 1.12, -.17), 'Z'); m.outside('plank', (.28, .8, -.235), (.7, 1.12, -.17), 'xXY', c); m.outside('folds', (.3, .8, -.12), (.6, .96, .14), 'xXzZ', W, ((.02, .8), (.98, .8), (.98, .35), (.02, .35))); m.quad('indigo', (.3, .96, .14), (.6, .96, .14), (.6, .96, -.12), (.3, .96, -.12))
    m.turned('wicker', (.3, .17, .0), [(.15, 0), (.2, .12), (.205, .26), (.19, .26), (.18, .2)], 14, rep=3); m.pillow('folds', (.3, .3, .0), (.33, .2, .3), 3, 3, (.95, .95, .95), foot=False); m.turned('brass', (.02, .8, .17), [(0, 0), (.035, 0), (.035, .035), (0, .037)], 10)
def platform_scale(m):
    """a platform scale for sacks, .5 x .7, 1.2 high, its beam with a sliding weight; a tin scoop lies on it"""
    m.slab('cast', (-.25, .05, -.2), (.25, .16, .35), 'x', IRON); m.slab('plank', (-.235, .16, -.185), (.235, .185, .335), 'x', (1.2, 1.1, 1))
    for x in (-.2, .2): [m.turned('cast', (x, .05, z), [(0, -.02), (.05, -.02), (.05, .02), (0, .02)], 10, 'x', tint=IRON) for z in (-.14, .28)]
    m.slab('cast', (-.1, .05, -.35), (.1, .13, -.19), 'x', IRON); m.stick('green', (0, .1, -.27), (0, 1.1, -.27), .11, .085, tint=(1.1, 1.1, 1.05)); m.stick('cast', (0, 1.09, -.27), (0, 1.18, -.27), .05, .06, tint=IRON)
    m.stick('brass', (-.24, 1.13, -.225), (.27, 1.13, -.225), .035, .014, (0, 1, 0), (1.3, 1.25, 1.1)); m.stick('brass', (-.24, 1.075, -.225), (.27, 1.075, -.225), .014, .012, (0, 1, 0), (1.1, 1.05, .95)); m.slab('cast', (.05, 1.085, -.245), (.12, 1.18, -.2), 'y', IRON); [m.stick('cast', (x, 1.06, -.225), (x, 1.15, -.225), .014, .02, tint=IRON) for x in (-.23, .26)]
    m.tube('cast', [(-.235, 1.06, -.225), (-.235, .78, -.225)], .005, 4, .3, IRON); m.turned('cast', (-.235, .7, -.225), [(0, 0), (.045, 0), (.045, .06), (.02, .08), (0, .082)], 10, tint=IRON)
    n = 8; f = lambda i, x: (x, .19 + .07 - math.cos((i / n - .5) * 2.5) * .068, .12 + math.sin((i / n - .5) * 2.5) * .075)
    for i in range(n): m.quad('brass', f(i, -.12), f(i, .1 - .03 * abs(i - 4) / 4), f(i + 1, .1 - .03 * abs(i - 3) / 4), f(i + 1, -.12), ((.1, i / n), (.8, i / n), (.8, (i + 1) / n), (.1, (i + 1) / n)), (.75, .8, .85))
    flat(m, 'brass', [f(i, -.12) for i in range(n + 1)], (-.12, .23, .12), (-1, 0, 0), (.7, .75, .8)); m.stick('plank', (-.12, .23, .12), (-.22, .235, .12), .026, .026, (0, 0, 1), (1.3, 1.2, 1.1))


if __name__ == '__main__': write(OUT, Store, [pile(1, PILE_A), pile(2, PILE_B), rice_sack, low_lamp, mender_bench, platform_scale])
