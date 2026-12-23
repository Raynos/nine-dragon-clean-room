"""Goodnight Bridge's second set, what an old film and opera stage leaves on a bridge people live on: a basket hoist, a rack of wooden weapons, a paper pine, a
hollow stone lion, a camera on its rail car with the rail, a folding chair, a lion dancer's costume laid to dry. One painted sheet of its own.

  python3 -I tools/look/catalogue/stage.py <painted> <out>    then make.mjs with stage.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, cross, flat, kit, small, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['blade', 'lacquer', 'tassel', 'papier', 'raw', 'large', 'bark', 'wire', 'black', 'lens', 'steel', 'canvas', 'scales', 'fur', 'greens', 'horn']
PARTS = {'rail': (520, 606, 760, 650), 'lath': (642, 262, 664, 506), 'shaft': (300, 10, 328, 250), 'gold': (90, 800, 170, 850), 'cloth': (780, 530, 890, 610)}
Stage = kit(f'{PAINTED}/stage/mockup.png', CELLS, PARTS, ('blade', 'rail'), {'needles': small(f'{PAINTED}/stage/mockup.png', (262, 262, 506, 506)), 'wood': (f'{PAINTED}/hall/mockup.png', (14, 14, 240, 76)), 'wicker': (f'{PAINTED}/slag/mockup.png', (6, 6, 250, 250)), 'hemp': (f'{PAINTED}/keeper/mockup.png', (772, 283, 1020, 311)), 'red': (f'{PAINTED}/ruin/mockup.png', (280, 270, 500, 290)), 'cast': (f'{PAINTED}/slag/mockup.png', (774, 262, 1018, 506))})
import village; village.ACROSS |= {'wood', 'hemp'}
FOLD = lambda t: .03 + .94 * abs((t + 1) % 2 - 1)
IRON, OAK = (1.7, 1.65, 1.6), (1.35, 1.25, 1.12)


def basket_hoist(m):
    """an arm over the railing with a pulley, a rope and a big basket of vegetables: its foot on the deck at -z, the basket hangs 1.2 out from it over +z"""
    z = -.66; m.stick('wood', (-.5, .04, z), (.5, .04, z), .12, .08, (0, 0, 1), OAK); m.stick('wood', (0, .03, z - .2), (0, .03, z + .3), .1, .06, (1, 0, 0), OAK); m.stick('wood', (0, .06, z), (0, 2.5, z), .1, .1, tint=OAK)
    for s in (-1, 1): m.stick('wood', (s * .42, .08, z), (s * .04, .95, z), .06, .05, (0, 0, 1), OAK)
    m.stick('wood', (0, 2.38, z - .2), (0, 2.52, z + 1.32), .08, .1, (1, 0, 0), OAK); m.stick('wood', (0, 1.7, z), (0, 2.42, z + .72), .06, .06, (1, 0, 0), OAK); e = z + 1.2
    m.turned('cast', (0, 2.37, e), [(0, -.02), (.075, -.02), (.06, 0), (.075, .02), (0, .02)], 14, 'x', tint=IRON); [m.stick('cast', (s * .03, 2.36, e), (s * .03, 2.5, e), .012, .03, tint=IRON) for s in (-1, 1)]
    m.tube('hemp', [(0, 2.37, e + .07), (0, 1.86, e + .02)], .014, 5, .3); m.tube('hemp', smooth([(0, 2.42, e - .06), (.02, 2.3, z + .5), (.05, 1.2, z + .1), (.05, 1.06, z + .08)], 1), .014, 5, .3); m.stick('wood', (-.12, 1.05, z + .07), (.12, 1.05, z + .07), .03, .03, (0, 0, 1), (1.6, 1.5, 1.3)); m.tube('hemp', [(.05 + .05 * math.cos(a) * (-1) ** k, 1.05 + .12 * math.sin(a), z + .1) for k, a in ((q, q / 9 * TAU * 2) for q in range(10))], .013, 4, .3)
    b = 1.18; m.turned('wicker', (0, b, e), [(.0, .012), (.24, 0), (.31, .14), (.34, .3), (.355, .31), (.33, .325), (.3, .28)], 16, rep=4)
    for i in range(3): a = i / 3 * TAU + .4; m.tube('hemp', [(math.cos(a) * .34, b + .31, e + math.sin(a) * .34), (0, b + .7, e + .01)], .01, 4, .3)
    flat(m, 'greens', [(math.cos(i / 14 * TAU) * .315, b + .27, e + math.sin(i / 14 * TAU) * .315) for i in range(14)], (0, b + .36, e), (0, 1, 0)); m.turned('red', (.17, b + .28, e - .1), [(.05, 0), (.052, .17), (.035, .2), (.035, .23), (0, .235)], 9); m.pillow('greens', (-.1, b + .28, e + .04), (.24, .15, .22), 3, 2.3, rep=.6)
def weapon_rack(m):
    """wooden weapons of the stage in their rack, 1.8 x 1.8 x .5: spears with red tassels, broad knives, two swords; paint for steel"""
    for s in (-1, 1):
        m.stick('lacquer', (s * .85, 0, -.22), (s * .85, 1.3, -.02), .07, .05, tint=(.75, .7, .7)); m.stick('lacquer', (s * .85, 0, .22), (s * .85, 1.0, .02), .07, .05, tint=(.75, .7, .7), skip='b'); m.stick('lacquer', (s * .85, .2, -.2), (s * .85, .2, .2), .05, .05, (1, 0, 0), (.7, .65, .65), skip='ab')
    for y, z in ((1.12, .0), (.3, .1)): m.stick('wood', (-.9, y, z), (.9, y, z), .09, .04, (0, 1, 0), (1.5, .9, .75))
    for i, x in enumerate((-.7, -.46, -.22, .02)):
        t = .05 - .08 * (i % 2); f = lambda y: (x + t * y / 1.8, y, .17 - .1 * y); h = (1.42, 1.5, 1.38, 1.46)[i]; m.tube('shaft', [f(.02), f(h)], .016, 7, 1.6, ends=True); y = h; a = unit(sub(f(1), f(0)))
        if i % 2 == 0: w = ((0, .0), (.035, .08), (.028, .2), (0, .32))
        else: w = ((.02, 0), (.13, .1), (.12, .22), (0, .33))
        for (w0, h0), (w1, h1) in zip(w, w[1:]):
            for s in (-1, 1): m.quad('blade', *[add(f(y + q), (d, 0, s * k)) for d, q, k in ((-w0 * (.4 if i % 2 else 1), h0, .004), (w0, h0, .001), (w1, h1, .001), (-w1 * (.4 if i % 2 else 1), h1, .004))][::s], ((h0 * 2.8, .1), (h0 * 2.8, .9), (h1 * 2.8, .9), (h1 * 2.8, .1)), n=[(0, .1, s)] * 4)
        m.turned('gold', f(y - .02), [(.02, 0), (.028, .02), (.018, .05)], 8); m.turned('tassel', f(y - .17), [(.062, 0), (.05, .06), (.018, .15)], 8, rep=1)
    for i, x in enumerate((.28, .52, .74)):
        f = lambda y, d=0: (x + d, y, .13 - .1 * y); w = .1 if i < 2 else .035; pts = [(.3, w * .4, w * .4), (.62, w * .5, w * .75), (.9, w * .55, w), (1.0, w * .5, w * .5)] if i < 2 else [(.26, .01, .01), (.36, w, w), (.98, w, w)]
        for (y0, a0, b0), (y1, a1, b1) in zip(pts, pts[1:]):
            for s in (-1, 1): m.quad('blade', *[add(f(y, d), (0, 0, s * .006)) for y, d in ((y0, -a0), (y0, b0), (y1, b1), (y1, -a1))][::s], ((y0, .1), (y0, .9), (y1, .9), (y1, .1)), n=[(0, .1, s)] * 4)
        m.stick('gold', f(1.0, -.09), f(1.0, .09), .03, .035, (0, 1, 0)); m.tube('lacquer', [f(1.02), f(1.26)], .017, 7, .5, ends=True); m.turned('tassel', f(1.12), [(.04, 0), (.036, .08), (.012, .16)], 7)
def stage_pine(m):
    """a pine for the stage, 1.8 wide, 2.6 high: bark of painted paper over wire; its right side was never finished and shows laths and wire"""
    r = random.Random(11); m.slab('wood', (-.45, 0, -.35), (.45, .05, .35), tint=OAK); T = smooth([(0, .04, 0), (.1, .5, .02), (-.05, 1.0, 0), (.06, 1.5, -.02), (-.04, 2.0, .02), (.02, 2.35, 0)], 2); m.tube('bark', T, lambda t: .13 - .085 * t, 9, .9, (1.1, 1.05, 1.0))
    for a in range(5): q = a / 5 * TAU + .3; m.tube('bark', [(math.cos(q) * .06, .22, math.sin(q) * .06), (math.cos(q) * .28, .055, math.sin(q) * .24)], lambda t: .06 - .035 * t, 5, .6)
    def cloud(at, R, h):
        n = 11; w = [1 + r.uniform(-.14, .12) for _ in range(n)]; P = [add(at, (math.cos(i / n * TAU) * R * w[i], 0, math.sin(i / n * TAU) * R * .72 * w[i])) for i in range(n)]; top = add(at, (0, h, 0)); M = [add(at, by(add(sub(p, at), (0, h * 1.35, 0)), .62)) for p in P]
        for i in range(n):
            j = (i + 1) % n; uv = lambda p: (.5 + (p[0] - at[0]) / R * .46, .5 + (p[2] - at[2]) / R * .6); N = lambda p: unit(add(by(sub(p, at), 1 / R), (0, .8, 0))); q = [P[j], P[i], M[i], M[j]]; m.quad('needles', *q, [uv(p) for p in q], (.72, .74, .7), [N(p) for p in q]); m.quad('needles', M[j], M[i], top, top, [uv(M[j]), uv(M[i]), uv(top), uv(top)], (1.1, 1.12, 1.05), [N(M[j]), N(M[i]), (0, 1, 0), (0, 1, 0)])
            a = unit(sub(P[i], at)); s = (-a[2], 0, a[0]); both(m, 'needles', add(P[i], by(s, -.09)), add(P[i], by(s, .09)), add(add(P[i], by(a, .11)), add(by(s, .07), (0, .05 * (-1) ** i, 0))), add(add(P[i], by(a, .11)), add(by(s, -.07), (0, .05 * (-1) ** i, 0))), uv=((.2, .5), (.5, .5), (.5, .2), (.2, .2)))
        flat(m, 'needles', P, at, (0, -1, 0), (.32, .35, .3))
    def limb(a, b, t=.04): m.tube('bark', smooth([a, add(by(add(a, b), .5), (0, -.05, 0)), b], 1), lambda q: t * (1 - .5 * q), 6, .6)
    limb((-.02, .95, 0), (-.5, 1.12, .1)); cloud((-.52, 1.1, .1), .44, .25); limb((.03, 1.45, 0), (-.38, 1.72, -.12)); cloud((-.36, 1.7, -.12), .42, .24); limb((-.02, 1.8, 0), (.22, 2.0, .22)); cloud((.16, 2.0, .2), .36, .22); cloud((0, 2.32, 0), .4, .28)
    limb((.04, 1.35, 0), (.5, 1.38, .05), .035); w = [(.5 + math.cos(i / 8 * TAU) * .34, 1.4 + .02 * math.cos(i * 2), .05 + math.sin(i / 8 * TAU) * .26) for i in range(8)]; c = (.5, 1.52, .05)
    for i in range(8): a, b = w[i], w[(i + 1) % 8]; m.quad('wire', a, b, c, c, ((.05, .95), (.95, .95), (.5, .05), (.5, .05)), (1.1, 1.1, 1.1)) if i in (0, 1, 7) else None; m.tube('steel', [a, b], .006, 3, .4); m.tube('steel', [a, c], .005, 3, .4) if i % 2 else None
    both(m, 'needles', w[3], w[4], c, c, uv=((.1, .9), (.9, .9), (.5, .1), (.5, .1))); both(m, 'needles', w[4], w[5], c, c, uv=((.1, .9), (.9, .9), (.5, .1), (.5, .1))); m.stick('lath', (.62, .04, .08), (.52, 1.42, .06), .03, .02, tint=OAK)
def paper_lion(m):
    """a stone lion of paper and paste, hollow, .8 x 1.2 x .8: it sits on its base and looks to +z; a hole in its right flank shows what it is"""
    g = (1.2, 1.2, 1.2); m.slab('papier', (-.36, 0, -.38), (.36, .16, .38), tint=g, size=.7); m.slab('papier', (-.31, .16, -.33), (.31, .2, .33), tint=by(g, .9), size=.7)
    n, k = 14, 8; at = lambda i, j: (lambda a, f: (math.sin(f) * math.cos(a) * (.25 + .03 * math.sin(f)), .5 - math.cos(f) * .32, -.1 + math.sin(f) * math.sin(a) * .27 + .16 * (.5 - math.cos(f) * .5) - .02))(i / n * TAU, .3 + (math.pi - .5) * j / k); mid = (0, .5, -.02); hole = {(0, 3), (0, 4), (1, 3), (1, 4), (13, 4), (0, 5), (13, 3)}
    for i in range(n):
        for j in range(k):
            q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; uv = [(FOLD(c / n * 4), FOLD(e / k * 2)) for c, e in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))]; N = [unit(sub(p, mid)) for p in q]
            if (i, j) in hole: continue
            m.quad('papier', *q, uv, by(g, .8 + .05 * j), N)
            if min(i, n - i) < 5 and 1 < j < 7: m.quad('raw', *[add(mid, by(sub(p, mid), .93)) for p in q][::-1], uv[::-1], (.7, .68, .65), [by(v, -1) for v in N])
    for c, e, d in ((-.02, .5, .02), (.05, .66, .0)): m.quad('raw', add(at(0, 3), (.012, 0, 0)), add(at(1, 3), (.05, .05 * c, .03)), at(1, 4), at(0, 4), tint=(1.1, 1.05, 1)) if d else None
    m.quad('raw', at(2, 3), at(2, 4), add(at(2, 4), (.09, .01, -.05)), add(at(2, 3), (.07, -.03, -.05)), tint=(1.1, 1.05, 1)); m.quad('raw', at(13, 6), at(1, 6), add(at(1, 6), (.08, -.05, 0)), add(at(13, 6), (.07, -.06, 0)), tint=(1.1, 1.05, 1))
    for s in (-1, 1): m.tube('papier', smooth([(s * .13, .62, .12), (s * .15, .4, .24), (s * .15, .22, .22)], 1), lambda t: .085 - .02 * t, 8, .5, g); m.pillow('papier', (s * .15, .19, .24), (.17, .1, .2), 2, 2.6, g); m.pillow('papier', (s * .2, .19, -.12), (.22, .26, .36), 3, 2.4, by(g, .9))
    m.pillow('papier', (0, .7, .06), (.46, .44, .44), 4, 2.4, g); m.pillow('papier', (0, .76, .24), (.27, .2, .2), 3, 2.8, by(g, 1.1)); m.slab('raw', (-.1, .795, .335), (.1, .815, .345), tint=(.2, .15, .12)); m.pillow('papier', (0, .9, .31), (.1, .06, .07), 2, 2.4, by(g, .8))
    for s in (-1, 1):
        m.turned('cast', (s * .09, .965, .278), [(.03, 0), (.022, .014), (0, .018)], 7, 'z', tint=(.5, .5, .5)); m.pillow('papier', (s * .19, 1.06, .06), (.09, .11, .07), 2, 2.6, by(g, .9))
        for y, z in ((.78, .1), (.92, .02), (.74, -.06), (1.04, -.06), (.88, -.12)): m.turned('papier', (s * (.215 - .05 * (y > 1)), y, z), [(.07, -.02 * s), (.062, .02 * s), (.03, .03 * s), (.03, .015 * s), (0, .02 * s)], 7, 'x', tint=g)
def film_camera(m):
    """an old film camera on its rail car, 1.2 x 1.8 x .9: two drums of film on top, the lens to +x, a seat board, four wheels .56 apart"""
    b = (1.7, 1.65, 1.6)
    for s in (-1, 1): m.stick('steel', (-.55, .17, s * .28), (.55, .17, s * .28), .07, .05, (0, 1, 0)); [m.turned('cast', (x, .1, s * .28), [(0, -.03), (.1, -.03), (.1, .012), (.12, .014), (.12, .03), (0, .03)], 14, 'z', tint=IRON) for x in (-.38, .38)]
    m.slab('wood', (-.58, .2, -.36), (.58, .235, .36), tint=OAK); C = (.1, 1.2, 0)
    for a in range(3): q = a / 3 * TAU + .5; m.stick('wood', (.1 + math.cos(q) * .3, .235, math.sin(q) * .28), (.1 + math.cos(q) * .05, 1.12, math.sin(q) * .05), .05, .035, tint=(1.6, 1.5, 1.3)); m.stick('steel', (.1 + math.cos(q) * .18, .66, math.sin(q) * .17), (.1, .62, 0), .02, .02)
    m.turned('steel', (.1, 1.1, 0), [(.0, 0), (.09, 0), (.09, .04), (.05, .06), (.05, .1)], 12); m.outside('black', (-.2, 1.2, -.13), (.34, 1.5, .13), 'xXyYzZ', b); m.outside('black', (.34, 1.24, -.09), (.42, 1.44, .09), 'XyYzZ', by(b, .9))
    m.turned('steel', (.42, 1.34, 0), [(.085, 0), (.085, .05), (.07, .055), (.07, .11), (.085, .115), (.085, .15)], 14, 'x', tint=(.7, .7, .7)); flat(m, 'lens', [(.565, 1.34 + math.cos(i / 14 * TAU) * .083, math.sin(i / 14 * TAU) * .083) for i in range(14)], (.565, 1.34, 0), (1, 0, 0), (1.3, 1.3, 1.3)); m.quad('black', (.55, 1.46, -.12), (.55, 1.46, .12), (.42, 1.47, .1), (.42, 1.47, -.1), tint=b)
    for x, y in ((-.08, 1.65), (.23, 1.65)): m.turned('black', (x, y, 0), [(0, -.05), (.14, -.05), (.15, -.04), (.15, .04), (.14, .05), (0, .05)], 16, 'z', tint=b); m.turned('steel', (x, y, .05), [(.04, 0), (.035, .012), (0, .014)], 9, 'z')
    m.turned('steel', (-.05, 1.33, .13), [(.03, 0), (.03, .05), (0, .055)], 9, 'z'); m.stick('steel', (-.05, 1.33, .18), (.03, 1.25, .18), .018, .012, (0, 0, 1)); m.turned('wood', (.03, 1.25, .18), [(.014, 0), (.014, .07), (0, .072)], 7, 'z', tint=OAK); m.turned('black', (-.2, 1.4, .06), [(.02, 0), (.03, -.1), (.0, -.1)], 9, 'x', tint=b)
    m.stick('steel', (-.42, .235, 0), (-.42, .62, 0), .04, .04); m.pillow('cloth', (-.42, .62, 0), (.32, .06, .32), 2, 3.2); m.tube('steel', smooth([(-.56, .2, .2), (-.6, .9, .2), (-.6, .9, -.2), (-.56, .2, -.2)], 0) if False else [(-.56, .2, .3), (-.59, .95, .3), (-.59, .95, -.3), (-.56, .2, -.3)], .014, 6, .5)
def rail_piece(m):
    """a straight piece of its rail, 3 m, .56 from rail to rail; the next begins where this one ends"""
    for s in (-1, 1): m.stick('rail', (-1.5, .09, s * .28), (1.5, .09, s * .28), .035, .06, (0, 0, 1), (1.2, 1.2, 1.2), skip='', size=1.5); m.stick('rail', (-1.5, .055, s * .28), (1.5, .055, s * .28), .09, .012, (0, 0, 1), (.8, .8, .8), size=1.5)
    for i in range(5): x = -1.2 + i * .6; m.stick('wood', (x, .025, -.35), (x, .025, .35), .13, .05, (1, 0, 0), by(OAK, .9 + .1 * (i % 2)))
def folding_chair(m):
    """a canvas chair that folds, .6 x .95 x .55, a brass speaking horn lies on its seat; nothing is written on its back"""
    for z in (-.2, .2):
        for s in (-1, 1): m.stick('wood', (s * .25, .02, z), (-s * .25, .46, z), .035, .025, (1, 0, 0), (1.9, 1.7, 1.4))
        m.stick('wood', (-.27, .015, z), (.27, .015, z), .03, .03, (0, 0, 1), (1.7, 1.5, 1.3))
    for s in (-1, 1): m.stick('wood', (s * .27, .46, -.24), (s * .27, .46, .24), .03, .03, (1, 0, 0), (1.9, 1.7, 1.4)); m.stick('wood', (s * .27, .45, -.21), (s * .27, .95, -.24), .035, .028, (1, 0, 0), (1.9, 1.7, 1.4)); m.stick('wood', (s * .27, .45, .19), (s * .27, .66, .19), .03, .028, (1, 0, 0), (1.9, 1.7, 1.4)); m.stick('wood', (s * .27, .67, -.24), (s * .27, .67, .24), .05, .022, (1, 0, 0), (1.9, 1.7, 1.4))
    n = 4; f = lambda i, z: (-.265 + .53 * i / n, .465 - .05 * math.sin(math.pi * i / n), z); [both(m, 'canvas', f(i, .21), f(i + 1, .21), f(i + 1, -.2), f(i, -.2), uv=((i / n, .95), ((i + 1) / n, .95), ((i + 1) / n, .05), (i / n, .05)), n=[(0, 1, 0)] * 4) for i in range(n)]
    g = lambda i, y: (-.265 + .53 * i / n, y, -.225 - .035 * math.sin(math.pi * i / n)); [both(m, 'canvas', g(i, .74), g(i + 1, .74), g(i + 1, .93), g(i, .93), uv=((i / n, .45), ((i + 1) / n, .45), ((i + 1) / n, .05), (i / n, .05)), n=[(0, 0, 1)] * 4) for i in range(n)]
    m.set(lambda k: k.turned('horn', (0, 0, 0), [(.022, -.2), (.03, -.19), (.028, -.12), (.055, .06), (.11, .2), (.115, .2), (.055, .05), (.02, -.1)], 14, 'x', rep=1), (.0, .535, .0), 0, 28, 8)
def lion_costume(m):
    """a long lion dancer's costume laid over a trestle to dry, 2.4 x 1.3 x .9: scales of red and gold cloth, fringes, the head at +x on its own stand"""
    for x in (-1.0, .25):
        for s in (-1, 1): m.stick('wood', (x - .0, 0, s * .32), (x, .95, s * .03), .06, .04, (1, 0, 0), OAK)
        m.stick('wood', (x, .35, -.23), (x, .35, .23), .05, .03, (1, 0, 0), OAK, skip='ab')
    m.stick('wood', (-1.15, .97, 0), (.45, .97, 0), .07, .07, (0, 0, 1), OAK); r = random.Random(3); nu, nv = 12, 10; c = r.uniform(0, 6)
    def f(i, j):
        x = -1.18 + 1.66 * i / nu; t = j / nv * 2 - 1; a = abs(t); s = 1 if t > 0 else -1; d = .62 + .05 * math.sin(i * 1.7 + c); z = (.06 + .3 * a ** .8) * a ** .5 + .035 * math.sin(i * 2.1 + s) * a; return (x, 1.03 - .025 * (i % 2) - d * a ** 1.35, s * z)
    for i in range(nu):
        for j in range(nv):
            q = [f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), f(i, j)]; t = (j + .5) / nv * 2 - 1; s = 1 if t > 0 else -1; m.quad('scales', *q, [(FOLD(i_ / 3), FOLD(abs(e / nv * 2 - 1) * 1.5)) for i_, e in ((i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j))], by((1.15, 1.1, 1.05), .85 + .15 * (i % 2)), [unit((0, .9 - abs(t) * .7, s * (.2 + abs(t))))] * 4)
        for j, s in ((0, -1), (nv, 1)): a, b = f(i, j), f(i + 1, j); both(m, 'fur', add(a, (0, -.13, .02 * s)), add(b, (0, -.13, .02 * s)), b, a, uv=((FOLD(i / 3), .98), (FOLD((i + 1) / 3), .98), (FOLD((i + 1) / 3), .3), (FOLD(i / 3), .3)), n=[(0, .2, s)] * 4)
    m.stick('wood', (.82, 0, 0), (.82, .75, 0), .07, .07, tint=OAK); m.slab('wood', (.6, 0, -.22), (1.04, .04, .22), tint=OAK); H = (.82, .62, 0)
    m.pillow('scales', H, (.62, .52, .72), 4, 2.5, (1.15, 1.1, 1.05), rep=1); m.pillow('fur', (.78, 1.05, 0), (.5, .16, .62), 3, 2.2, rep=1); m.turned('gold', (.86, 1.17, 0), [(.07, 0), (.05, .06), (.03, .13), (0, .16)], 8, tint=(1.3, 1.25, 1.1))
    m.stick('red', (1.02, .68, -.3), (1.02, .68, .3), .3, .06, (1, 0, 0), (1.2, 1.1, 1.1)); m.stick('red', (1.0, .84, -.28), (1.0, .84, .28), .24, .05, (1, 0, 0), (1.2, 1.1, 1.1)); m.quad('raw', (1.1, .7, -.27), (1.1, .7, .27), (1.09, .82, .27), (1.09, .82, -.27), tint=(.12, .06, .06)); m.pillow('gold', (1.1, .87, 0), (.12, .1, .16), 2, 2.4, (1.3, 1.2, 1.1))
    for s in (-1, 1):
        both(m, 'fur', (1.14, .5, s * .02), (1.14, .5, s * .3), (1.14, .68, s * .3), (1.14, .68, s * .02), uv=((.05, .95), (.6, .95), (.6, .3), (.05, .3))); m.turned('fur', (1.06, 1.0, s * .19), [(.115, 0), (.1, .03), (.07, .035)], 10, 'x', tint=(1.1, 1.1, 1.1)); m.turned('lens', (1.09, 1.0, s * .19), [(.075, 0), (.05, .035), (0, .045)], 10, 'x', tint=(.5, .45, .45)); m.turned('gold', (1.12, 1.0, s * .19), [(.03, 0), (0, .018)], 7, 'x', tint=(1.4, 1.35, 1.2))
        m.set(lambda k: (k.pillow('scales', (0, 0, 0), (.06, .2, .16), 2, 2.4), k.pillow('fur', (.02, .03, 0), (.05, .13, .1), 2, 2.4)), (.78, .98, s * .38), s * 40, 0)
        both(m, 'fur', (.56, .5, s * .37), (1.04, .5, s * .37), (1.04, .7, s * .355), (.56, .7, s * .355), uv=((.05, .98), (.95, .98), (.95, .3), (.05, .3)), n=[(0, .2, s)] * 4)


if __name__ == '__main__': write(OUT, Stage, [basket_hoist, weapon_rack, stage_pine, paper_lion, film_camera, rail_piece, folding_chair, lion_costume])
