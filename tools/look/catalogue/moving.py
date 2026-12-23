"""The New Tower's letter walk: furniture that was wrapped for moving house and never carried up, the post trolley, and the letter writer's place. One painted
sheet of its own. No writing and no names on anything; no two letters are answers to each other.

  python3 -I tools/look/catalogue/moving.py <painted> <out>    then make.mjs with moving.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, by, cross, flat, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['sheet', 'creased', 'tick', 'tickside', 'paper', 'felt', 'bedwood', 'pale', 'letters', 'front', 'flap', 'mailbag', 'enamel', 'writing', 'rice', 'string']
Moving = kit(f'{PAINTED}/moving/mockup.png', CELLS, {'cord': (780, 850, 1010, 880), 'plain': (290, 600, 420, 720), 'iron': (40, 810, 210, 960), 'ink': (308, 786, 340, 806)}, ('bedwood', 'pale', 'cord', 'string', 'writing', 'letters', 'rice'))
FOLD = lambda t: .03 + .94 * abs((t + 1) % 2 - 1)


def drape(m, mat, X, Z, high, low, r, nx=8, nz=4, flare=.05, folds=7, tint=W, top=None):
    """a cloth over something X by Z (half): `high(x, z)` its top, `low(a)` how far down it hangs, in folds that open towards the hem"""
    at = lambda i, j: (-X + 2 * X * i / nx, -Z + 2 * Z * j / nz); T = {(i, j): (at(i, j)[0], high(*at(i, j)) + (r.uniform(-.006, .006) if 0 < i < nx and 0 < j < nz else 0), at(i, j)[1]) for i in range(nx + 1) for j in range(nz + 1)}; e = .02
    up = lambda p: unit((high(p[0] - e, p[2]) - high(p[0] + e, p[2]), 2 * e * 1.4, high(p[0], p[2] - e) - high(p[0], p[2] + e)))
    for i in range(nx):
        for j in range(nz): q = [T[i, j + 1], T[i + 1, j + 1], T[i + 1, j], T[i, j]]; m.quad(top or mat, *q, [(FOLD(p[0] / 1.1 + .5), FOLD(p[2] / 1.1 + .5)) for p in q], tint, [up(p) for p in q])
    ring = [(i, nz) for i in range(nx)] + [(nx, j) for j in range(nz, 0, -1)] + [(i, 0) for i in range(nx, 0, -1)] + [(0, j) for j in range(nz)]; n = len(ring); go, P = [0.0], []
    for a, b in zip(ring, ring[1:] + ring[:1]): go.append(go[-1] + math.dist(T[a], T[b]))
    c = [r.uniform(0, TAU) for _ in range(3)]
    for k, t in enumerate((0, .12, .5, 1)):
        row = []
        for q, s in zip(ring, go):
            p = T[q]; o = unit((p[0] / X if abs(p[0]) > X * .98 else 0, 0, p[2] / Z if abs(p[2]) > Z * .98 else 0)); w = s / go[-1] * TAU; f = math.sin(w * folds + c[0]) + .5 * math.sin(w * folds * 1.7 + c[1]); y = p[1] - (p[1] - low(w)) * t; d = .018 * min(1, k) + t * (flare + .5 * flare * f); row.append(((p[0] + o[0] * d, y, p[2] + o[2] * d), unit(add(o, (.55 * t * math.cos(w * folds + c[0]) * -o[2], .25 if k == 0 else .06, .55 * t * math.cos(w * folds + c[0]) * o[0]))), 1 - .16 * t * (f < -.3)))
        P.append(row)
    U, u, way = [], .03, 1  # the pattern turns back only where two pieces meet, so none is smeared
    for a, b in zip(go, go[1:]): d = min(.9, b - a); way = way if .02 < u + way * d < .98 else -way; e2 = min(.98, max(.02, u + way * d)); U.append((u, e2)); u = e2
    for a, b, v0, v1 in zip(P, P[1:], (0, .12, .5), (.12, .5, 1)):
        for i in range(n): j = (i + 1) % n; q = [b[i], b[j], a[j], a[i]]; u0, u1 = U[i]; m.quad(mat, *[p[0] for p in q], ((u0, .03 + .94 * v1), (u1, .03 + .94 * v1), (u1, .03 + .94 * v0), (u0, .03 + .94 * v0)), by(tint, min(p[2] for p in q)), [p[1] for p in q])
def hoop(m, X, Z, y, r=.011, n=5, sag=0, tint=W):
    """a rope tied round something X by Z (half) at height `y`"""
    L = [(-X, y, Z), (0, y - sag, Z + .012), (X, y, Z), (X + .01, y - sag, 0), (X, y, -Z), (0, y - sag, -Z - .012), (-X, y, -Z), (-X - .01, y - sag, 0)]; m.tube('cord', L, r, n, .12, tint, closed=True)
def knot(m, at, r=.011):
    m.turned('cord', add(at, (0, 0, -.01)), [(0, 0), (r * 2.4, .006), (r * 2.4, .022), (0, .03)], 6, 'z'); [m.tube('cord', [at, add(at, (s * .03, -.05, .012)), add(at, (s * .045, -.13, .006))], r * .8, 4, .12, ends=True) for s in (-1, 1)]


def wrapped_bed(m):
    """a bed that was never carried up: its head in a felt blanket, its middle under a sheet, roped; 2 x 1, its head (1.45 high) at -x"""
    r = random.Random(3)
    for z in (-.44, .44): m.stick('bedwood', (-.94, 0, z), (-.94, .5, z), .08, .08, skip='b'); m.stick('bedwood', (.94, 0, z), (.94, .86, z), .08, .08); m.turned('bedwood', (.94, .86, z), [(.045, 0), (.05, .03), (.03, .06), (0, .07)], 8)
    m.stick('bedwood', (.94, .62, -.42), (.94, .62, .42), .34, .035, (0, 1, 0), size=.5); [m.stick('bedwood', (-.92, .3, z), (.92, .3, z), .16, .035, (0, 1, 0), (.95, .95, .95)) for z in (-.46, .46)]
    m.set(lambda k: drape(k, 'felt', .075, .49, lambda x, z: 1.42 - .25 * (z / .49) ** 4 * .3, lambda w: .3, r, 2, 5, .025, 5), (-.94, 0, 0)); [m.set(lambda k: hoop(k, .118, .525, y), (-.94, 0, 0)) for y in (.72, 1.12)]
    lump = lambda x, z: .52 + .1 * math.exp(-((x + .3) ** 2 / .06 + (z - .1) ** 2 / .05)) + .06 * math.exp(-((x - .45) ** 2 / .05 + (z + .15) ** 2 / .06)) - .05 * (z / .5) ** 2; m.set(lambda k: drape(k, 'sheet', .84, .485, lump, lambda w: .17 + .05 * math.sin(w * 2 + 1), r, 8, 5, .035, 9, top='creased'), (.04, 0, 0))
    for x in (-.35, .42): y = lump(x - .04, 0) + .012; m.tube('cord', [(x, .2, .545), (x, .47, .515), (x, y - .03, .25), (x, y, 0), (x, y - .03, -.25), (x, .47, -.515), (x, .2, -.545), (x, .19, 0)], .012, 5, .12, closed=True); knot(m, (x, .4, .54))
def sheeted_wardrobe(m):
    """a wardrobe under a dust sheet, 1.9 x 1, 2.1 high; its pale feet and the lowest part of its doors show"""
    r = random.Random(8); top = lambda x, z: 2.08 - .035 * (x / .9) ** 2 + (.03 if z < -.3 else 0)
    m.outside('bedwood', (-.86, .1, -.42), (.86, .6, .42), 'xXzZ', (.9, .9, .9)); [m.stick('pale', (x, 0, z), (x, .11, z), .1, .1, tint=(.85, .8, .75), skip='b') for x in (-.8, .8) for z in (-.36, .36)]; m.stick('bedwood', (0, .1, .424), (0, .6, .424), .012, .01, tint=(.35, .35, .35), skip='abwd')
    drape(m, 'sheet', .88, .44, top, lambda w: .3 + .1 * math.sin(w + .6) + .05 * math.sin(w * 3), r, 9, 4, .045, 10)
    hoop(m, .925, .487, 1.28, .013, 6, .03); knot(m, (.28, 1.26, .505), .013)
def mattresses(m):
    """four striped mattresses in a pile, tied with rope, 1.95 x .95, .72 high"""
    r = random.Random(5); y = 0
    m.stick('pale', (-.8, .03, -.3), (.8, .03, -.3), .08, .06, (0, 0, 1), (.8, .75, .7)); m.stick('pale', (-.8, .03, .3), (.8, .03, .3), .08, .06, (0, 0, 1), (.8, .75, .7)); y = .06
    for q in range(4):
        X, Z, h = .95 + r.uniform(-.03, .02), .45 + r.uniform(-.01, .02), .16
        def one(k):
            n = 4; k.outside('tick', (-X, 0, -Z), (0, h, Z), 'Y', W); k.outside('tick', (0, 0, -Z), (X, h, Z), 'Y', W, ((.98, .98), (.02, .98), (.02, .02), (.98, .02)))
            for a, b, cnt in (((-X, Z), (X, Z), 5), ((X, Z), (X, -Z), 2), ((X, -Z), (-X, -Z), 5), ((-X, -Z), (-X, Z), 2)):
                o = unit((b[1] - a[1], 0, -(b[0] - a[0]))); o = by(o, -1) if o[0] * (a[0] + b[0]) + o[2] * (a[1] + b[1]) < 0 else o; p = lambda t, y, d: (a[0] + (b[0] - a[0]) * t + o[0] * d, y, a[1] + (b[1] - a[1]) * t + o[2] * d)
                for i in range(cnt):
                    t0, t1 = i / cnt, (i + 1) / cnt; u = ((.04, .96), (.96, .04))[i % 2]
                    for y0, y1, d0, d1, v0, v1 in ((0, h / 2, 0, .022, .98, .5), (h / 2, h, .022, 0, .5, .02)): k.quad('tickside', p(t0, y0, d0), p(t1, y0, d0), p(t1, y1, d1), p(t0, y1, d1), ((u[0], v0), (u[1], v0), (u[1], v1), (u[0], v1)), (1, 1, 1) if y0 else (.78, .78, .78), [unit(add(o, (0, -.35 if y0 == 0 else .35, 0)))] * 4)
        m.set(one, (r.uniform(-.02, .02), y, r.uniform(-.015, .015)), 0, r.uniform(-1.6, 1.6)); y += h
    for x in (-.45, .4): m.tube('cord', [(x, .06, .5), (x, .4, .505), (x, y - .01, .47), (x, y + .006, 0), (x, y - .01, -.47), (x, .4, -.505), (x, .06, -.5), (x, .04, 0)], .013, 5, .12, closed=True); knot(m, (x, .42, .51), .012)


def stack(m, at, w, d, h, turn=0, face='front', tint=W):
    """letters tied together with string"""
    def one(k): k.outside('letters', (-w / 2, 0, -d / 2), (w / 2, h, d / 2), 'xXzZ', tint); k.outside(face, (-w / 2, 0, -d / 2), (w / 2, h, d / 2), 'Y', by(tint, .96)); k.stick('cord', (0, h + .002, -d / 2 - .002), (0, h + .002, d / 2 + .002), .007, .005, (1, 0, 0), skip='ab'); k.stick('cord', (-w / 2, h + .002, 0), (w / 2, h + .002, 0), .007, .005, (0, 0, 1), skip='ab')
    m.set(one, at, 0, turn)
def post_trolley(m):
    """the post office's trolley: bundles of letters on two shelves and one sack; 1.2 x .6, 1.1 high, its handle to +x"""
    for x in (-.48, .48): [m.tube('iron', [(x, .1, z), (x, .92 if x < 0 else 1.02, z)], .017, 6, .4, ends=True) for z in (-.26, .26)]
    for y in (.2, .66): m.stick('enamel', (-.5, y, 0), (.5, y, 0), .56, .025, (0, 0, 1), size=1); [m.stick('iron', (-.5, y + .05, z), (.5, y + .05, z), .09, .012, (0, 1, 0)) for z in (-.275, .275)]; [m.stick('iron', (x, y + .05, -.27), (x, y + .05, .27), .09, .012, (0, 1, 0), skip='ab') for x in (-.495, .495)]
    m.tube('iron', smooth([(.48, 1.0, -.26), (.56, 1.08, -.26), (.64, 1.09, -.22), (.65, 1.09, 0), (.64, 1.09, .22), (.56, 1.08, .26), (.48, 1.0, .26)], 2), .017, 6, .4)
    for x in (-.42, .42):
        for z in (-.22, .22): m.stick('iron', (x, .07, z), (x, .19, z), .03, .04, tint=(.8, .8, .8), skip='ab'); m.turned('ink', (x, .055, z), [(0, -.018), (.055, -.016), (.055, .016), (0, .018)], 9, 'z', tint=(1.3, 1.3, 1.3))
    r = random.Random(4); T = ((1, 1, 1), (.92, .95, 1), (1, .96, .88), (.88, .86, .84))
    for i, (x, z, w, h, f) in enumerate(((-.36, -.13, .23, .13, 'front'), (-.36, .13, .22, .17, 'flap'), (-.1, -.14, .21, .1, 'plain'), (-.11, .12, .24, .12, 'front'), (.14, -.12, .22, .16, 'flap'), (.15, .14, .2, .08, 'plain'), (.37, .0, .2, .14, 'front'))): stack(m, (x, .673, z), w, .15, h, r.uniform(-9, 9), f, T[i % 4])
    stack(m, (-.35, .803, -.13), .2, .14, .08, 14, 'plain', T[2]); stack(m, (.14, .833, -.12), .2, .13, .07, -12, 'front', T[1]); [stack(m, (x, .213, z), .24, .16, h, a, f, T[int(h * 100) % 4]) for x, z, h, a, f in ((.32, -.1, .15, 5, 'plain'), (.31, .14, .12, -8, 'flap'), (.06, .13, .1, 3, 'front'))]
    sack(m, (-.24, .21, -.02), .19, .36)
def sack(m, at, R, h):
    n = 11; r = random.Random(6); wob = [r.uniform(.9, 1.1) for _ in range(n)]; rows = ((0, .82), (.12, 1.05), (.42, 1.02), (.7, .82), (.84, .36), (.9, .3), (1, .5)); P = [[add(at, (math.cos(i / n * TAU) * R * 1.15 * k * (wob[i] if t < .8 else 1), h * t, math.sin(i / n * TAU) * R * k * (wob[(i + 4) % n] if t < .8 else 1))) for i in range(n)] for t, k in rows]
    for j in range(len(P) - 1):
        for i in range(n): k = (i + 1) % n; q = [P[j][k], P[j][i], P[j + 1][i], P[j + 1][k]]; u0, u1 = FOLD(i / n * 4), FOLD((i + 1) / n * 4); v0, v1 = .97 - .9 * rows[j][0], .97 - .9 * rows[j + 1][0]; m.quad('mailbag', *q, ((u1, v0), (u0, v0), (u0, v1), (u1, v1)), W if j != 4 else (.7, .7, .7), [unit((p[0] - at[0], .06 if j < 2 else .1 if j > 3 else .1, p[2] - at[2])) for p in q])
    flat(m, 'mailbag', P[-1], add(at, (0, h * .95, 0)), (0, 1, 0), (.45, .45, .45)); m.tube('cord', [add(at, (math.cos(a / 9 * TAU) * R * .4, h * .87, math.sin(a / 9 * TAU) * R * .36)) for a in range(9)], .011, 5, .12, closed=True)
def letter_table(m):
    """the letter writer's small table, 1.2 x .6, its top at .75: brushes in a pot, ink stone, blank paper, string, a few letters. One writes from -z"""
    m.stick('writing', (-.6, .735, 0), (.6, .735, 0), .6, .03, (0, 0, 1), size=.75); [m.stick('pale', (x, 0, z), (x * .98, .72, z * .98), .05, .05, tint=(.75, .68, .6), skip='ab') for x in (-.55, .55) for z in (-.25, .25)]
    [m.stick('pale', (-.54, .68, z), (.54, .68, z), .08, .02, (0, 1, 0), (.8, .73, .65), skip='ab') for z in (-.25, .25)]; [m.stick('pale', (x, .68, -.24), (x, .68, .24), .08, .02, (0, 1, 0), (.8, .73, .65), skip='ab') for x in (-.55, .55)]; m.stick('pale', (-.54, .16, 0), (.54, .16, 0), .04, .03, (0, 0, 1), (.7, .64, .57), skip='ab')
    m.set(lambda k: (k.outside('rice', (-.15, 0, -.105), (.15, .055, .105), 'xXzZ'), k.outside('plain', (-.15, 0, -.105), (.15, .055, .105), 'Y', (1.08, 1.06, 1.04))), (-.06, .75, -.06), 0, 4); m.set(lambda k: k.outside('plain', (-.14, 0, -.1), (.14, .004, .1), 'YzZxX', (1.12, 1.1, 1.08)), (.0, .806, -.05), 0, -7)
    at = (.44, .75, -.14); m.turned('iron', at, [(.045, 0), (.05, .02), (.044, .12), (.038, .12), (.036, .06)], 10, tint=(1.1, 1.05, 1)); m.turned('ink', add(at, (0, .06, 0)), [(.037, 0), (0, 0)], 10)
    for a, l, c in ((.3, .25, 1), (1.9, .23, .8), (3.4, .27, 1.15), (4.9, .22, .95)): o = (math.cos(a), 0, math.sin(a)); f, t = add(at, add(by(o, -.02), (0, .03, 0))), add(at, add(by(o, .055), (0, l - .03, 0))); d = unit(sub(t, f)); m.tube('pale', [f, t], .0055, 5, .2, (c, c * .92, c * .8)); m.tube('ink', [t, add(t, by(d, .022)), add(t, by(d, .05))], lambda q: (.007, .0085, .001)[min(2, round(q * 2))], 5, .1, (1.4, 1.3, 1.2))
    m.outside('ink', (.2, .75, -.2), (.33, .774, -.02), 'xXzZY', (1.5, 1.5, 1.6)); m.outside('ink', (.215, .7745, -.12), (.315, .775, -.035), 'Y', (.5, .5, .6)); m.stick('pale', (.18, .782, -.23), (.36, .782, -.17), .012, .012, tint=(.9, .8, .7))
    m.turned('string', (-.43, .75, -.13), [(.0, 0), (.05, 0), (.058, .02), (.058, .075), (.05, .09), (.018, .09), (.018, .06)], 10); m.tube('cord', [(-.375, .757, -.13), (-.33, .755, -.03), (-.4, .755, .06), (-.3, .755, .14)], .0035, 4, .1)
    stack(m, (-.42, .75, .12), .2, .13, .06, 10); [m.set(lambda k: k.outside(f, (-.1, 0, -.065), (.1, .004, .065), 'YzZxX', t), (x, .751 + y, z), 0, a) for x, y, z, a, f, t in ((.32, 0, .16, -12, 'flap', W), (.41, .004, .13, 21, 'front', (1, .97, .92)), (.12, 0, .2, 6, 'plain', (.92, .95, 1)))]
def letter_stool(m):
    """the stool that goes with it, .38 x .28, .45 high"""
    m.stick('pale', (-.19, .435, 0), (.19, .435, 0), .28, .03, (0, 0, 1), (.9, .83, .75), size=.45); [m.stick('pale', (x * 1.1, 0, z * 1.1), (x * .92, .42, z * .9), .038, .038, tint=(.75, .68, .6), skip='ab') for x in (-.15, .15) for z in (-.1, .1)]; [m.stick('pale', (x, .16, -.1), (x, .16, .1), .03, .02, (0, 1, 0), (.7, .64, .57), skip='ab') for x in (-.155, .155)]; m.stick('pale', (-.15, .17, 0), (.15, .17, 0), .03, .02, (0, 1, 0), (.7, .64, .57), skip='ab')


THINGS = [wrapped_bed, sheeted_wardrobe, mattresses, post_trolley, letter_table, letter_stool]
if __name__ == '__main__': write(OUT, Moving, THINGS)
