"""The Black Streets' set: what people left behind in one night a year ago, and what thieves have pulled out of the walls since. One painted sheet of its own.

  python3 -I tools/look/catalogue/black.py <painted> <out>    then make.mjs with black.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, cross, flat, heap, kit, sub, unit, write, TAU, W
from bunks import FOLD
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['clothes', 'willow', 'bowl', 'tiles', 'mould', 'pipes', 'sawn', 'fuses', 'meter', 'door', 'altar', 'cart', 'ticking', 'paper', 'tin', 'sack']
PARTS = {'red': (400, 860, 500, 990), 'yellow': (266, 880, 330, 990), 'indigo': (60, 60, 150, 190), 'ochre': (165, 90, 250, 170), 'grey': (2, 8, 70, 74), 'lead': (264, 450, 390, 472), 'rusty': (264, 366, 420, 400), 'glaze': (530, 60, 750, 240), 'hole': (690, 372, 735, 412), 'mortar': (900, 60, 985, 190), 'cloth': (790, 930, 1010, 1010), 'iron': (790, 480, 830, 505)}
Black = kit(f'{PAINTED}/black/mockup.png', CELLS, PARTS, ('cart', 'lead', 'rusty'))
IRON = (1.2, 1.2, 1.2)


def rag(m, r, mat, at, w, d, h, tint=W, n=4, turn=0.0):
    """a piece of clothing that was dropped: a crumpled sheet, `h` high in its folds, its edges on the ground"""
    c, s = math.cos(turn), math.sin(turn); H = [[(r.uniform(.25, 1) if 0 < i < n and 0 < j < n else r.uniform(0, .25)) * h for j in range(n + 1)] for i in range(n + 1)]; J = [[(r.uniform(-.12, .12), r.uniform(-.12, .12)) for _ in range(n + 1)] for _ in range(n + 1)]
    def P(i, j): x, z = (i / n - .5 + J[i][j][0] * .8) * w, (j / n - .5 + J[i][j][1] * .8) * d; return add(at, (x * c - z * s, H[i][j] + .004, x * s + z * c))
    for i in range(n):
        for j in range(n): q = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)]; both(m, mat, *q, uv=((i / n, (j + 1) / n), ((i + 1) / n, (j + 1) / n), ((i + 1) / n, j / n), (i / n, j / n)), tint=tint)
def laundry_spill(m):
    """a willow basket on its side, clothes half out of it towards +x, .9 wide"""
    def basket(k): k.turned('willow', (0, 0, 0), [(.16, 0), (.2, .12), (.235, .34), (.245, .35), (.235, .36)], 14, rep=3, tint=(1.05, 1.02, 1)); k.turned('willow', (0, 0, 0), [(.23, .355), (.19, .12), (.15, .015), (0, .012)], 14, rep=3, tint=(.55, .53, .5)); k.turned('willow', (0, 0, 0), [(0, 0), (.16, 0)], 14, tint=(.8, .8, .8)); [k.tube('willow', smooth([(s * .235, .3, -.06), (s * .285, .37, -.05), (s * .285, .37, .05), (s * .235, .3, .06)], 1), .01, 5, .2) for s in (-1, 1)]
    m.set(basket, (-.42, .225, 0), roll=-83); r = random.Random(4); m.pillow('clothes', (-.2, .02, 0), (.42, .3, .38), 4, 2.6); m.pillow('clothes', (.1, 0, .02), (.44, .17, .44), 4, 2.6, (.95, .95, .95)); rag(m, r, 'indigo', (.24, 0, .13), .38, .34, .09, (1.1, 1.1, 1.1), 4, .5); rag(m, r, 'ochre', (.2, 0, -.18), .34, .28, .08, W, 4, -.4); rag(m, r, 'grey', (.02, .1, .1), .36, .3, .09, (1.05, 1.05, 1.05), 4, 1.0)
def bowl(k, R=.075, cut=1.0, n=12):
    """a rice bowl; `cut` of it is left"""
    A = [i / n * TAU for i in range(int(n * cut) + 1)]; L = [(R * .42, .012), (R * .72, .03), (R, .068)]
    for a, b in zip(A, A[1:]):
        for (r0, y0), (r1, y1), v0, v1 in ((*L[:2], .95, .5), (*L[1:], .5, .03)): P = lambda t, q, y: (math.cos(t) * q, y, math.sin(t) * q); u = (FOLD(a / 2), FOLD(b / 2)); u = u if abs(u[0] - u[1]) > .01 else (.2, .8); q = [P(b, r0, y0), P(a, r0, y0), P(a, r1, y1), P(b, r1, y1)]; k.quad('bowl', *q, ((u[1], v0), (u[0], v0), (u[0], v1), (u[1], v1))); k.quad('bowl', *[add(p, (0, .003, 0)) for p in (q[1], q[0], q[3], q[2])], ((u[0], v0), (u[1], v0), (u[1], v1), (u[0], v1)), (.85, .85, .85))
    k.turned('glaze', (0, 0, 0), [(R * .34, 0), (R * .4, .013)], n); k.turned('glaze', (0, 0, 0), [(R * .43, .015), (0, .012)], n, tint=(.85, .85, .85))
def broken_bowls(m):
    """two whole bowls and what is left of three more, flat on the floor, .68 wide"""
    r = random.Random(9); m.set(lambda k: bowl(k), (-.19, 0, -.1)); m.set(lambda k: bowl(k, .07), (.12, .066, .12), pitch=0, roll=112, yaw=30); m.set(lambda k: bowl(k, .078, .55), (.22, 0, -.13), yaw=140); m.set(lambda k: bowl(k, .074, .42), (-.05, 0, .1), yaw=250)
    for i in range(17):
        a, q = r.uniform(0, TAU), r.uniform(.05, .32); c = (math.cos(a) * q, .0, math.sin(a) * q * .7); s = r.uniform(.016, .045); e = r.uniform(0, TAU); n = 3 + i % 2; P = [add(c, (math.cos(e + t / n * TAU) * s * r.uniform(.5, 1.1), r.choice((.004, .005, .016)), math.sin(e + t / n * TAU) * s * r.uniform(.5, 1.1))) for t in range(n)]; P = P if n == 4 else P + [P[2]]; u = .02 + r.random() * .5; rim = i % 3 == 0; both(m, 'bowl', *P[::-1], uv=((u, .3 if rim else .9), (u + .4, .3 if rim else .9), (u + .4, .03 if rim else .5), (u, .03 if rim else .5)))
def paper_windmill(m):
    """a child's paper windmill on a stick, .28 across, .45 high; its wheel faces +z"""
    m.tube('cart', [(0, 0, 0), (0, .4, 0)], .0055, 5, .3, ends=True); c = (0, .31, .022)
    for i in range(4):
        a = i * TAU / 4 + .2; p = lambda t, R, z: add(c, (math.cos(a + t) * R, math.sin(a + t) * R, z)); mat = 'red' if i % 2 else 'yellow'; both(m, mat, p(0, .008, .0), p(-.1, .138, .002), p(.45, .15, .012), p(.62, .075, .03), tint=(1.05, 1, 1)); both(m, mat, p(.62, .075, .03), p(.45, .15, .012), p(.3, .06, .036), p(.0, .008, .03), tint=(.85, .82, .82))
    m.turned('red', add(c, (0, 0, .03)), [(.012, -.004), (.01, .004), (0, .007)], 7, 'z', (.8, .75, .75)); m.tube('lead', [(0, .31, -.008), (0, .31, .034)], .0025, 4, .1)
def spoked(k, R=.36):
    k.turned('cart', (0, 0, 0), [(R * .86, -.02), (R, -.02), (R, .02), (R * .86, .02), (R * .86, -.02)], 16, 'x', (.95, .92, .9), 4); k.turned('rusty', (0, 0, 0), [(R, -.022), (R + .008, -.022), (R + .008, .022), (R, .022)], 16, 'x', rep=4); k.turned('cart', (0, 0, 0), [(0, -.07), (.045, -.065), (.055, 0), (.045, .065), (0, .07)], 8, 'x', (.8, .78, .76)); [k.stick('cart', (0, math.cos(i / 8 * TAU) * .04, math.sin(i / 8 * TAU) * .04), (0, math.cos(i / 8 * TAU) * R * .88, math.sin(i / 8 * TAU) * R * .88), .03, .028, skip='ab') for i in range(8)]
def left_cart(m):
    """a handcart that lost a wheel, bundles still tied on, 1.6 wide, 1.1 high; it leans to +x, where the wheel lies"""
    def body(k):
        [k.stick('cart', (-.72, 0, z), (.72, 0, z), .06, .05, (0, 1, 0), (.9, .88, .86)) for z in (-.26, .26)]; [k.stick('cart', (-.62 + i * .155, .035, -.3), (-.62 + i * .155, .035, .3), .14, .02, (1, 0, 0)) for i in range(9)]; [k.stick('cart', (x, .02, z), (x, .24, z), .035, .035) for x in (-.62, .62) for z in (-.28, .28)]; [k.stick('cart', (-.64, y, z), (.64, y, z), .06, .02, (0, 1, 0)) for y in (.13, .22) for z in (-.28, .28)]; k.stick('rusty', (0, -.05, -.4), (0, -.05, .36), .035, .035)
        k.pillow('sack', (-.32, .05, .0), (.5, .34, .5), 4, 3); k.pillow('clothes', (.22, .05, .02), (.5, .27, .48), 4, 3.2, (.95, .95, .95)); k.pillow('ticking', (-.04, .3, 0), (.72, .2, .42), 4, 3.4, (.9, .9, .9)); k.pillow('cloth', (.05, .49, -.02), (.3, .16, .28), 3, 2.8, (1.1, 1.05, 1)); [k.tube('willow', smooth([(x, .04, .31), (x, .3, .26), (x + .02, .52, .1), (x + .02, .52, -.1), (x, .3, -.26), (x, .04, -.31)], 1), .008, 5, .2, (1.2, 1.15, 1.05)) for x in (-.3, .27)]
    m.set(body, (-.03, .4, 0), roll=-13, pitch=5); m.set(spoked, (-.02, .37, -.37), yaw=90); m.set(spoked, (.5, .035, .22), roll=84, yaw=20); m.stick('cart', (-.35, 0, .3), (-.3, .38, .27), .07, .05, tint=(.8, .78, .76))
def pipe_heap(m):
    """sawn pipes, bound with wire, 2.2 long, .56 deep, .38 high"""
    r = random.Random(2); rows = [(.05, (-.2, -.1, 0, .1, .2)), (.137, (-.15, -.05, .05, .15)), (.224, (-.1, 0, .1)), (.305, (-.03,))]
    for y, zs in rows:
        for z in zs:
            l0, l1 = -r.uniform(.72, 1.1), r.uniform(.72, 1.1); R = r.uniform(.036, .048); mat = r.choice(('lead', 'rusty', 'lead')); t = r.uniform(-.02, .02); a, b = (l0, y, z - t), (l1, y + r.uniform(-.004, .004), z + t); m.tube(mat, [a, b], R, 7, .5, (.8, .79, .78))
            for p, s in ((a, -1), (b, 1)): d = (s, 0, 0); F = [add(p, (0, math.cos(i / 7 * TAU) * R, math.sin(i / 7 * TAU) * R)) for i in range(7)]; flat(m, 'hole', F, add(p, by(d, -.0)), d, (1.1, 1.1, 1.1), R * 2)
    for x in (-.45, .5): m.tube('rusty', [(x, .0, -.255), (x, .1, -.255), (x, .3, -.13), (x, .36, -.03), (x, .3, .13), (x, .1, .255), (x, .0, .255)], .007, 4, .3)
    m.tube('lead', [(-.9, .035, .33), (-.25, .035, .28)], .033, 7, .5); m.tube('rusty', smooth([(.2, .03, .29), (.55, .03, .33), (.68, .03, .3), (.7, .03, .21)], 1), .028, 7, .4)
def torn_wall(m):
    """a flat panel: a kitchen wall whose pipes were torn out, 1.6 x 1.6"""
    n = 4; X = .8
    for i in range(n):
        for j in range(n): x0, x1, y0, y1 = -X + i * .4, -X + (i + 1) * .4, j * .4, (j + 1) * .4; low = j < 3; f = (lambda x: FOLD((x + X) / .8)); g = lambda y: 1 - FOLD(y / .8) if low else 1 - FOLD((y - 1.2) / .8); m.quad('tiles' if low else 'mould', (x0, y0, .02), (x1, y0, .02), (x1, y1, .02), (x0, y1, .02), ((f(x0), g(y0)), (f(x1), g(y0)), (f(x1), g(y1)), (f(x0), g(y1))))
    m.outside('mortar', (-X, 0, 0), (X, 1.6, .02), 'xXY'); r = random.Random(5)
    def gash(P, w):  # where a pipe lay: bare broken mortar, a dark groove in it
        for a, b in zip(P, P[1:]):
            d = unit(sub(b, a)); s = (-d[1], d[0], 0); l = math.dist(a, b); k = max(2, round(l / .16)); E = [[add(a, by(d, l * i / k), by(s, q * w * r.uniform(.7, 1.35)), (0, 0, .024)) for i in range(k + 1)] for q in (-1, 1)]
            for i in range(k): m.quad('mortar', E[0][i], E[0][i + 1], E[1][i + 1], E[1][i], tint=(.72, .7, .68), n=[(0, 0, 1)] * 4)
            m.quad('iron', *[add(p, by(s, q * w * .3), (0, 0, .027)) for p, q in ((a, -1), (b, -1), (b, 1), (a, 1))], tint=(.35, .33, .32), n=[(0, 0, 1)] * 4)
    gash([(-.5, .0, 0), (-.5, .98, 0)], .06); gash([(-.5, .95, 0), (.42, .95, 0)], .055); gash([(.4, .97, 0), (.4, .3, 0)], .055)
    for p, d in (((-.5, .03, .02), (0, .14, .05)), ((.4, .3, .02), (0, .0, .1)), ((.42, .95, .02), (.1, .02, .07))): m.tube('lead', smooth([p, add(p, by(d, .5), (0, 0, .015)), add(p, d)], 1), .021, 7, .2, ends=True)
    for x, y in ((-.5, .62), (-.12, .95), (.4, .62)): m.stick('rusty', (x - .045, y, .035), (x + .05, y + r.uniform(-.03, .03), .05), .03, .006, (0, 1, 0)); m.turned('rusty', (x - .05, y, .03), [(.012, 0), (.01, .012), (0, .014)], 5, 'z')
    m.turned('glaze', (.4, .24, .02), [(.05, 0), (.05, .012), (.03, .016), (0, .004)], 10, 'z', (.8, .8, .78)); m.stick('cart', (-.36, 1.28, .07), (.6, 1.25, .07), .1, .022, (0, 0, 1)); [m.stick('rusty', (x, 1.12, .03), (x, 1.24, .1), .02, .012) for x in (-.25, .5)]; m.set(lambda k: bowl(k, .06), (.32, 1.268, .075))
def dead_meters(m):
    """a board of dead meters and fuse boxes, their doors open, 1.4 wide, 1.1 high"""
    m.stick('cart', (-.7, .6, .012), (.7, .6, .012), .92, .024, (0, 1, 0), (.72, .7, .68), size=1.0)
    for i, x in enumerate((-.52, -.2, .12)): z = .024; m.outside('iron', (x - .115, .72, z), (x + .115, .98, z + .09), 'xXzZY', IRON); m.quad('meter', (x - .11, .735, z + .093), (x + .11, .735, z + .093), (x + .11, .965, z + .093), (x - .11, .965, z + .093)); m.tube('lead', smooth([(x, .73, .06), (x + .01, .64, .05), (x + (.05 - i * .03), .56, .05)], 1), .009, 5, .2)
    for x, a in ((-.4, 105), (.08, 62)):
        w, h, z = .3, .33, .024; y = .2; m.outside('door', (x - w / 2, y, z), (x + w / 2, y + h, z + .1), 'xXY', (.8, .8, .8)); m.quad('fuses', (x - w / 2 + .012, y + .012, z + .03), (x + w / 2 - .012, y + .012, z + .03), (x + w / 2 - .012, y + h - .012, z + .03), (x - w / 2 + .012, y + h - .012, z + .03)); [m.quad('iron', *q, tint=(.8, .8, .8)) for q in (((x - w / 2 + .012, y, z + .1), (x - w / 2 + .012, y, z + .03), (x - w / 2 + .012, y + h, z + .03), (x - w / 2 + .012, y + h, z + .1)), ((x + w / 2 - .012, y, z + .03), (x + w / 2 - .012, y, z + .1), (x + w / 2 - .012, y + h, z + .1), (x + w / 2 - .012, y + h, z + .03)))]
        t = math.radians(a); o = (x + w / 2, y, z + .1); e = (-math.cos(t) * w, 0, math.sin(t) * w); q = [add(o, e), o, add(o, (0, h, 0)), add(o, e, (0, h, 0))]; both(m, 'door', *q)
    m.outside('door', (.4, .24, .024), (.64, .94, .12), 'xXY', (.8, .8, .8)); m.quad('mortar', (.415, .25, .03), (.625, .25, .03), (.625, .93, .03), (.415, .93, .03), tint=(.4, .38, .37)); [m.tube('sack', smooth([(.46 + i * .04, .9, .05), (.45 + i * .045, .7, .1), (.5 + i * .02, .5 - i * .08, .13 + i * .015), (.48 + i * .05, .34 - i * .1, .15)], 1), .006, 5, .2, ((1.2, .55, .5), (.6, .6, .6), (1.1, 1, .8), (.6, .75, 1.0))[i]) for i in range(4)]
    both(m, 'door', (.64, .2, .125), (.7, .17, .235), (.685, .86, .235), (.64, .94, .125)); [m.tube('lead', [(x, .98, .06), (x, 1.12, .06)], .014, 6, .3) for x in (-.52, -.2, .12, .52)]; m.tube('sack', smooth([(-.4, .2, .06), (-.38, .1, .07), (-.42, .0, .05)], 1), .008, 5, .2, (.7, .65, .6))
def cold_altar(m):
    """a small household altar, cold and dusty, nothing written on it, .48 wide, .6 high"""
    X, Z = .22, .13; m.slab('altar', (-X - .02, 0, -Z - .02), (X + .02, .05, Z + .03), tint=(.9, .9, .9)); [m.outside('altar', (s * X - .012, .05, -Z), (s * X + .012, .47, Z), 'xXZ') for s in (-1, 1)]; m.quad('altar', (-X, .05, -Z + .01), (X, .05, -Z + .01), (X, .47, -Z + .01), (-X, .47, -Z + .01), tint=(.55, .5, .5)); m.quad('altar', (X, .0, -Z - .002), (-X, .0, -Z - .002), (-X, .47, -Z - .002), (X, .47, -Z - .002), tint=(.7, .65, .65)); m.slab('altar', (-X, .16, -Z), (X, .18, -.02), tint=(1.05, 1, 1))
    for y, d, h in ((.47, .035, .03), (.5, .015, .025), (.525, -.02, .06)): m.slab('altar', (-X - d, y, -Z - max(d, 0)), (X + d, y + h, Z + d), tint=(1.05, 1, 1))
    m.stick('altar', (-X, .44, Z), (X, .44, Z), .05, .015, (0, 1, 0), (1.2, 1.15, 1.1)); m.outside('mortar', (-.055, .18, -.105), (.055, .36, -.09), 'xXZY', (.8, .74, .62)); m.turned('glaze', (0, .05, .055), [(.03, 0), (.045, .02), (.05, .055), (.044, .055), (.038, .04), (0, .042)], 11, tint=(.85, .85, .82)); [m.tube('red', [(x, .085, .055), (x * 2.4, h, .055 + x)], .002, 4, .1, (.6, .5, .45)) for x, h in ((.0, .15), (.012, .12), (-.014, .135))]
    [m.turned('tin', (s * .13, .05, .06), [(.028, 0), (.022, .01), (.008, .02), (.008, .07), (.02, .08), (0, .08)], 8, tint=(.8, .8, .8)) for s in (-1, 1)]; m.turned('red', (-.13, .13, .06), [(.009, 0), (.008, .022), (0, .02)], 7, tint=(.8, .7, .7)); m.set(lambda k: bowl(k, .04, 1, 9), (.09, .05, -.06)); [m.turned('sack', (.0 + .02 * i, .052, .1 + .008 * (i % 2)), [(.008, 0), (0, .006)], 5, tint=(.6, .55, .5)) for i in range(3)]
def lamp_oil(m):
    """a dented oil can and a funnel, .38 wide, .42 high"""
    m.outside('tin', (-.18, 0, -.1), (.05, .3, .1), 'xXzZ', (1.05, 1.05, 1.05)); m.quad('tin', (-.18, .3, .1), (.05, .3, .1), (.05, .3, -.1), (-.18, .3, -.1), tint=(.9, .9, .9)); m.stick('tin', (-.18, .3, .1), (.05, .3, .1), .012, .012); m.turned('iron', (-.01, .3, .05), [(.024, 0), (.024, .03), (0, .032)], 8, tint=IRON); m.tube('tin', smooth([(-.15, .3, 0), (-.14, .37, 0), (-.03, .37, 0), (-.02, .3, 0)], 1), .009, 6, .2)
    m.set(lambda k: (k.turned('tin', (0, 0, 0), [(.012, 0), (.014, .09), (.075, .17), (.08, .185)], 12, tint=(.95, .95, .95)), k.turned('tin', (0, 0, 0), [(.077, .183), (.013, .09)], 12, tint=(.5, .5, .5))), (.1, .078, .02), roll=-112, yaw=-35)
def slack_mattress(m):
    """a mattress against a wall, tied with cord, 1.35 wide, 1.85 high; it leans to -z"""
    n, k = 6, 6; X, H, T = .65, 1.86, .15; r = random.Random(8); bend = lambda y: .16 * (1 - y / H) ** 1.3 + .02 * math.sin(y * 5); slump = lambda x, y: .025 * math.sin(x * 7 + y * 4) - (.05 if abs(y - .6) < .1 or abs(y - 1.3) < .1 else 0) * .6
    def P(i, j, s): x, y = (i / n * 2 - 1) * X, j / k * H; e = min(1, 1.5 * min(i, n - i) / n + .55, 1.6 * min(j, k - j) / k + .5); return (x * (1 - .03 * math.sin(math.pi * y / H)), y * .985 + .005, bend(y) + s * (T / 2 * e + (slump(x, y) if 0 < i < n else 0)))
    for s in (-1, 1):
        for i in range(n):
            for j in range(k): c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; c = c if s > 0 else [c[1], c[0], c[3], c[2]]; m.quad('ticking', *[P(a, b, s) for a, b in c], [(FOLD(a / n * 2), FOLD(b / k * 3)) for a, b in c], (1, 1, 1) if s > 0 else (.7, .7, .7))
    for j in range(k): [m.quad('ticking', *(q if e else [q[1], q[0], q[3], q[2]]), ((.02, .3), (.2, .3), (.2, .1), (.02, .1)), (.85, .85, .85)) for e, i in ((1, n), (0, 0)) for q in ([P(i, j, 1), P(i, j, -1), P(i, j + 1, -1), P(i, j + 1, 1)],)]
    for i in range(n): m.quad('ticking', P(i, k, 1), P(i + 1, k, 1), P(i + 1, k, -1), P(i, k, -1), ((.02, .3), (.4, .3), (.4, .1), (.02, .1)), (.9, .9, .9))
    for y in (.6, 1.3): z = bend(y); m.tube('willow', [(-X - .0, y, z), (-X * .8, y, z + .065), (0, y - .02, z + .085), (X * .8, y, z + .065), (X, y, z), (X * .8, y, z - .07), (-X * .8, y, z - .07)], .009, 5, .2, (1.3, 1.25, 1.15), closed=True)
    m.pillow('willow', (.05, .575, bend(.6) + .07), (.06, .05, .035), 2, 2.4, (1.3, 1.25, 1.15))


THINGS = [laundry_spill, broken_bowls, paper_windmill, left_cart, pipe_heap, torn_wall, dead_meters, cold_altar, lamp_oil, slack_mattress]
if __name__ == '__main__': write(OUT, Black, THINGS)
