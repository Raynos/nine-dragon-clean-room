"""What lies on the heap of the fallen opera house in Red Door: its curtain, a row of its seats, a lantern, two masks. One painted sheet of its own; the rice
store's and the mender's things of First Station wear it too.

  python3 -I tools/look/catalogue/ruin.py <painted> <out>    then make.mjs with ruin.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, cross, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['velvet', 'border', 'plush', 'plank', 'splinter', 'silk', 'mask_red', 'mask_jade', 'maskback', 'brass', 'jute', 'neck', 'enamel', 'japan', 'spools', 'folds']
PARTS = {'red_face': (558, 258, 720, 510), 'jade_face': (802, 258, 966, 510), 'gold': (270, 100, 500, 180), 'fringe': (262, 180, 506, 248)}
Ruin = kit(f'{PAINTED}/ruin/mockup.png', CELLS, PARTS, ('plank', 'splinter'))
FOLD = lambda t: .03 + .94 * abs((t + 1) % 2 - 1)


def fallen_curtain(m):
    """the stage's red curtain, come down in folds: 2.6 x 1.8, up to .35 high, its gold border to the front, one corner torn off"""
    r = random.Random(6); nu, nv = 30, 14; c = [r.uniform(0, TAU) for _ in range(6)]
    def f(u, v):
        x = (u - .5) * (2.45 + .2 * math.sin(v * 4 + c[0])) + .09 * math.sin(v * 7 + c[1]); z = (v - .5) * (1.55 + .22 * math.sin(u * 5 + c[2])) + .06 * math.sin(u * 9 + c[3]); e = min(1, 7 * u, 7 * (1 - u), 6 * v, 6 * (1 - v))
        y = .105 * (1 + math.sin(u * 27 + 2.2 * math.sin(v * 3.4 + c[4]))) * (.55 + .45 * math.sin(v * 5 + u * 3 + c[5])) + .12 * math.exp(-((u - .36) ** 2 / .02 + (v - .4) ** 2 / .05)); return (x, .012 + max(0, y) * (.2 + .8 * e), z)
    def nn(u, v): h = .012; n = unit(cross(sub(f(u, v + h), f(u, v - h)), sub(f(u + h, v), f(u - h, v)))); return n if n[1] > 0 else by(n, -1)
    for i in range(nu):
        for j in range(nv):
            u0, u1, v0, v1 = i / nu, (i + 1) / nu, j / nv, (j + 1) / nv
            if u0 > .8 and v0 < .34 - (1 - u0) * .7 + .1 * (i % 2): continue
            q = [(u0, v1), (u1, v1), (u1, v0), (u0, v0)]; low = min(f(*p)[1] for p in q); t = .5 + .5 * min(1, low / .13); gold = j >= nv - 3; w = (j - nv + 3) / 3
            m.quad('border' if gold else 'velvet', *[f(*p) for p in q], [(FOLD(p[0] * 5), (.3 + .68 * (w + (p[1] == v1) / 3)) if gold else .03 + .94 * p[1] * 1.1 % 1.0 if p[1] * 1.1 < 1 else .97) for p in q], (t, t, t), [nn(*p) for p in q])
def broken_seats(m):
    """three theatre seats still joined, 1.6 wide, .9 high: the middle one's seat hangs down, the right one's back is off; splintered feet"""
    k, d = (1.1, 1.0, .95), .05
    for i in range(4):
        x = -.78 + i * .52; h = (.62, .62, .62, .5)[i]; m.stick('plank', (x, 0, -.02), (x, h, -.02), d, .42, (1, 0, 0), k); m.stick('plank', (x, h, .02), (x, h + .03, .02), d + .02, .5, (1, 0, 0), by(k, .85))
        if i < 3: m.stick('plank', (x, .5, -.2), (x, .9 if i < 2 else .6, -.27), d, .05, (1, 0, 0), k, skip='a')
    for i in range(2):
        a, b = -.755 + i * .52, -.285 + i * .52; m.stick('plank', ((a + b) / 2, .42, -.205), ((a + b) / 2, .9, -.29), b - a, .03, (1, 0, 0), by(k, .9)); p = [(a + .04, .47, -.186), (b - .04, .47, -.186), (b - .04, .85, -.254), (a + .04, .85, -.254)]; bow(m, 'plush', p, .05)
    flap(m, -.52, .34, 12, True); flap(m, 0, .365, 62, True); flap(m, .52, .34, -72, True)
    for x, y0, y1, z in ((.32, .55, .62, -.24), (.45, .5, .6, -.22), (.62, .52, .57, -.23)): m.stick('splinter', (x, .42, -.2), (x + .02, y1 + .06, z), .09, .02, (1, 0, 0), (1.05, 1, .92))
    for x, z, a in ((-.78, .1, .2), (.26, -.1, -.3), (.78, .05, .4)): m.stick('splinter', (x, .0, z), (x + .12 * a, .16, z + .02), .056, .06, (1, 0, 0), (1.05, 1, .92))
    m.stick('plank', (.15, .035, .28), (.8, .03, .38), .1, .025, (0, 0, 1), k); m.stick('splinter', (.78, .03, .377), (.93, .035, .395), .07, .018, (0, 0, 1))
def bow(m, mat, p, up):
    """a stuffed cloth over four corners, `up` its height in the middle"""
    n = 4; w = unit(cross(sub(p[1], p[0]), sub(p[3], p[0])))
    def f(u, v): a = [p[0][q] * (1 - u) * (1 - v) + p[1][q] * u * (1 - v) + p[2][q] * u * v + p[3][q] * (1 - u) * v for q in range(3)]; return add(a, by(w, up * (max(0, math.sin(math.pi * u)) * max(0, math.sin(math.pi * v))) ** .5))
    def nn(u, v): return unit(add(w, add(by(unit(sub(p[1], p[0])), (u - .5) * .9), by(unit(sub(p[3], p[0])), (v - .5) * .9))))
    for i in range(n):
        for j in range(n): q = [(i / n, j / n), ((i + 1) / n, j / n), ((i + 1) / n, (j + 1) / n), (i / n, (j + 1) / n)]; m.quad(mat, *[f(*c) for c in q], [(.02 + .96 * c[0], .98 - .96 * c[1]) for c in q], W, [nn(*c) for c in q])
def flap(m, x, y, deg, plush):
    """a seat, hinged at the back; `deg` how far its front hangs down"""
    a = math.radians(deg); w, l = .225, .4; o = lambda z, h: (0, y - math.sin(a) * z + math.cos(a) * h, -.17 + math.cos(a) * z + math.sin(a) * h); at = lambda sx, z, h: add((x + sx * w, 0, 0), o(z, h))
    m.stick('plank', add((x, 0, 0), o(0, 0)), add((x, 0, 0), o(l, 0)), 2 * w, .03, (1, 0, 0), (.9, .8, .75)); bow(m, 'plush', [at(-1, l - .01, .016), at(1, l - .01, .016), at(1, .02, .016), at(-1, .02, .016)], .055)
def crushed_lantern(m):
    """a big round silk lantern, unlit, lying on its side with one flank pressed in, .5 across; its tassel beside it"""
    r = random.Random(2); n, k = 14, 7; R = .24
    def f(i, j):
        t = j / k; a = i % n / n * TAU; q = R * (.36 + .64 * math.sin(math.pi * (.08 + .84 * t)) ** .8); x = (t - .5) * .44; y, z = q * math.sin(a), q * math.cos(a); d = max(0, 1 - ((a - 1.1) ** 2 / .9 + (t - .55) ** 2 / .09)); s = 1 - .62 * d; y, z = y * s, z * s; y = max(y, -.17 - .01 * math.sin(j * 2.1)); return (x + .02 * math.sin(a * 3 + 1), y + .18, z)
    for i in range(n):
        for j in range(k):
            q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; P = [f(*c) for c in q]; g = [unit(sub(p, (p[0] * .6, .18, 0))) for p in P]; dent = .72 if min(math.dist(p, (p[0], .18, 0)) for p in P) < .11 and 1 < j < 5 else 1
            m.quad('silk', *P, [(FOLD(c[0] / n * 4), .03 + .94 * c[1] / k) for c in q], by(W, dent), g)
    for s in (-1, 1): m.turned('plank', (s * .225, .18, 0), [(.0, -.012), (.1, -.012), (.105, .012), (.085, .03 * s), (0, .02 * s)], 12, 'x', (.55, .5, .5))
    m.tube('brass', smooth([(-.24, .2, .02), (-.33, .22, .05), (-.36, .1, .09), (-.33, .015, .13)], 2), .006, 5, .3); m.turned('brass', (.27, .16, .0), [(.02, 0), (.028, .02), (.02, .045), (0, .045)], 8, 'x')
    for i in range(5): a = -.5 + i * .25; both(m, 'fringe', (.31, .15, -.012 + i * .006), (.31, .14, .012 + i * .006), (.47 + .02 * i % 3, .012 + i * .002, .06 * a + .05), (.47, .012 + i * .002, .06 * a - .03), uv=((.1 + i * .15, .02), (.25 + i * .15, .02), (.25 + i * .15, .98), (.1 + i * .15, .98)), tint=(1.1, .35, .3))
def face(m, mat, side=0, cut=()):
    """a bowed mask, .3 high, lying on its back edge, its face up and forward; `side` -1 or 1 only that half, broken along `cut`"""
    n, k = 10, 10; H, B = .15, .1
    def f(u, v):
        w = math.sqrt(max(0, 1 - abs(v) ** 2.4)) * (1 - .18 * max(0, -v)); x = u * w * B; nose = .02 * math.exp(-(u * 4) ** 2 - ((v + .08) * 3.2) ** 2); brow = .006 * math.exp(-((v - .32) * 6) ** 2); return (x, v * H, .062 * (1 - (u * u * .85 + v * v * .5)) + nose + brow)
    for i in range(n):
        for j in range(k):
            u = lambda q: q / n * 2 - 1; v = lambda q: q / k * 2 - 1; e = lambda q: cut[q] if cut else 0; c = [[u(i), v(j)], [u(i + 1), v(j)], [u(i + 1), v(j + 1)], [u(i), v(j + 1)]]
            if side: c = [[max(p[0], e(j + (q > 1))) if side > 0 else min(p[0], e(j + (q > 1))), p[1]] for q, p in enumerate(c)]
            if abs(c[0][0] - c[1][0]) < 1e-6 and abs(c[2][0] - c[3][0]) < 1e-6: continue
            P = [f(*p) for p in c]; N = [unit((p[0] * 9, p[1] * 3.4, 1)) for p in P]; sq = lambda p: math.sqrt(max(0, 1 - abs(p[1]) ** 2.4)) * (1 - .18 * max(0, -p[1])); uv = [(.5 + .46 * p[0] * sq(p), .5 - .47 * p[1]) for p in c]; m.quad(mat, *P, uv, W, N)
            m.quad('maskback', *[add(p, (0, 0, -.011)) for p in (P[1], P[0], P[3], P[2])], [(.5 + .42 * c[q][0] * sq(c[q]), .5 - .44 * c[q][1]) for q in (1, 0, 3, 2)], (.62, .6, .57), [by(N[q], -1) for q in (1, 0, 3, 2)])
def lost_mask(m):
    """the general's red mask, lying whole on its back, tipped a little, .3 long"""
    m.set(lambda k: face(k, 'red_face'), (0, .063, 0), -78, 14, 4)
def split_mask(m):
    """the jade mask, broken from brow to chin; its halves lie .06 apart, one of them turned"""
    cut = [.05, -.12, .08, -.02, .16, 0, .14, -.06, .1, -.1, .02]; m.set(lambda k: face(k, 'jade_face', -1, cut), (-.035, .058, 0), -80, 12, 5); m.set(lambda k: face(k, 'jade_face', 1, cut), (.05, .054, .035), -84, -22, -9)


if __name__ == '__main__': write(OUT, Ruin, [fallen_curtain, broken_seats, crushed_lantern, lost_mask, split_mask])
