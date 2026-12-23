"""Four things for the middle of Dragon Gate Square: an old tree in its stone seat, the temple's dragon board, a flower seller's tiers and a lion dancer's place.
square.json takes them, so that the square stays one draw. Four painted pictures: lion, flowers, the board's dragon, and the hoist's sheet for stone and bark.

  python3 -I tools/look/catalogue/gate.py <painted> <out>    then make.mjs with square.json"""
import math, os, random, sys
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, cross, flat, heap, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['stems', 'zinc', 'boards', 'hide', 'lacquer', 'lion', 'fringe', 'scales', 'mat', 'coins', 'lantern', 'crimson', 'silk', 'bamboo', 'glaze', 'incense']
def clear_dragon(sheet):
    """the board is read from 45 m: the dragon larger on it, its body filled with gold between the scales, the red twice as bright"""
    q = Image.open(sheet).convert('RGB').resize((1536, 1024), Image.LANCZOS).crop((24, 236, 1512, 748)).resize((1024, 512), Image.LANCZOS); gold = q.getchannel('G').point(lambda v: 255 if v > 62 else 0)
    body = gold.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(.8)); red = q.point([min(255, round(v * 1.37)) for v in range(256)] + [min(255, round(v * 1.5)) for v in range(256)] * 2)
    lit = Image.blend(q.point([min(255, round(v * 1.18)) for v in range(256)] * 3), Image.new('RGB', q.size, (238, 172, 66)), .5); return Image.composite(lit, red, body)
OF = lambda sheet, i: (f'{PAINTED}/{sheet}/mockup.png', (i % 4 * 256 + 6, i // 4 * 256 + 6, i % 4 * 256 + 250, i // 4 * 256 + 250))
Gate = kit(f'{PAINTED}/lion/mockup.png', CELLS, {'redcloth': (860, 262, 1016, 300), 'fur': (520, 420, 760, 500), 'gold': (10, 800, 250, 1000)}, ('boards', 'timber'), {'granite': OF('slag', 12), 'bark': OF('slag', 13), 'leaves': OF('slag', 14), 'ribbon': OF('slag', 15), 'peony': OF('market', 0), 'marigold': OF('market', 1), 'aster': OF('market', 2), 'rose': OF('market', 3), 'dragon': clear_dragon(f'{PAINTED}/dragon/mockup.png'), 'timber': (f'{PAINTED}/black/mockup.png', (775, 578, 985, 638))})


# ---- the tree ----
def star(m, at, n, R, r, tint, points=6):
    """a spray of leaves: a star of the leaves' picture, its middle raised a little, seen from both sides"""
    s = unit(cross((.3, 1, .2), n)); t = cross(n, s); a0 = r.uniform(0, TAU); u0, v0 = r.uniform(.34, .66), r.uniform(.34, .66); k = points * 2
    P = [add(at, by(s, math.cos(a0 + i / k * TAU) * R * (1 if i % 2 == 0 else .5)), by(t, math.sin(a0 + i / k * TAU) * R * (1 if i % 2 == 0 else .5)), by(n, -R * (.32 if i % 2 == 0 else .1) * r.uniform(.6, 1.3))) for i in range(k)]; U = [(u0 + math.cos(i / k * TAU) * (.32 if i % 2 == 0 else .16), v0 + math.sin(i / k * TAU) * (.32 if i % 2 == 0 else .16)) for i in range(k)]
    up = unit(add(by(n, .7), (0, .6, 0))); [m.quad('leaves', at, P[i], P[(i + 1) % k], P[(i + 1) % k], ((u0, v0), U[i], U[(i + 1) % k], U[(i + 1) % k]), tint, [up] * 4) for i in range(k)]
def old_tree(m):
    """an old fig in a round stone seat 3.2 across, its crown 5 wide and 5.5 high, nothing under 3.2 but ribbons; five paper lanterns glow in it"""
    r = random.Random(21); g = (1.05, 1.03, 1.0); m.turned('granite', (0, 0, 0), [(1.5, 0), (1.5, .36), (1.6, .38), (1.6, .47), (1.12, .48), (1.1, .4), (1.02, .38)], 20, tint=g, rep=7); m.turned('bark', (0, .37, 0), [(1.04, 0), (.6, .09), (0, .16)], 14, tint=(.5, .45, .4), rep=4)
    for i in range(10): a = i / 10 * TAU + .15; q = [(math.cos(b) * R, y, math.sin(b) * R) for R, b, y in ((1.503, a + .012, .02), (1.503, a - .012, .02), (1.503, a - .012, .35), (1.503, a + .012, .35))]; m.quad('granite', *q, tint=(.3, .3, .3))
    T = [(0, .35, 0), (.04, .9, .03), (-.05, 1.5, .02), (.03, 2.1, -.05), (.02, 2.6, 0)]; m.tube('bark', smooth(T, 2), lambda t: .44 - .17 * min(1, t * 1.6) + .06 * max(0, t - .7), 11, 2.5, (1.15, 1.1, 1.05), row=None)
    for i in range(7): a = i / 7 * TAU + .3; R = r.uniform(.62, .95); m.tube('bark', smooth([(math.cos(a) * .22, 1.05 + r.uniform(-.1, .25), math.sin(a) * .22), (math.cos(a) * .4, .72, math.sin(a) * .4), (math.cos(a + .2) * R, .4, math.sin(a + .2) * R)], 1), lambda t: .15 - .08 * t, 6, 1.6, (1.05, 1, .95))
    tips = []
    for i in range(6):
        a = i / 6 * TAU + r.uniform(-.2, .2); R = r.uniform(1.35, 1.75); y = r.uniform(3.7, 4.2); e = (math.cos(a) * R, y, math.sin(a) * R); mid = (math.cos(a) * R * .42, 3.05, math.sin(a) * R * .42); m.tube('bark', smooth([(math.cos(a) * .06, 2.4, math.sin(a) * .06), mid, e], 2), lambda t: .19 - .13 * t, 7, 2.6, (1.05, 1, .95)); tips.append(e); f = (math.cos(a + .55) * R * .75, y + .45, math.sin(a + .55) * R * .75); m.tube('bark', [mid, f], lambda t: .1 - .06 * t, 5, 2, (1, .95, .9)); tips.append(f)
    tips += [(0, 4.75, 0), (.5, 4.6, -.4), (-.5, 4.65, .35)]; m.tube('bark', [(0, 2.5, 0), (.05, 3.5, 0), (0, 4.6, 0)], lambda t: .2 - .14 * t, 7, 2.5)
    def ok(p): return p[1] > 3.42 and p[1] < 5.42 and math.hypot(p[0], p[2]) < 2.4
    for x, y, z in tips:
        R = r.uniform(.62, .78); y = max(y, 3.95); m.pillow('leaves', (x, y - R * .55, z), (R * 1.75, R * 1.05, R * 1.75), 2, 2.2, (.38, .42, .36), rep=2)
        for _ in range(19):
            d = unit((r.gauss(0, 1), r.gauss(.25, .8), r.gauss(0, 1))); p = add((x, y, z), (d[0] * R * 1.08, d[1] * R * .8, d[2] * R * 1.08)); s = r.uniform(.78, 1.12) * (.72 + .28 * (d[1] + 1) / 2 * 1.3)
            if ok(p): star(m, p, d, r.uniform(.3, .42), r, (s * r.uniform(1.0, 1.25), s * 1.2, s * .95))
    for i in range(16):  # ribbons that people have tied in
        a = i / 16 * TAU + r.uniform(-.1, .1); R = r.uniform(1.0, 2.15); y = r.uniform(3.45, 3.7); l = r.uniform(.45, 1.0); w = .035; d = (-math.sin(a) * w, 0, math.cos(a) * w); u = r.choice((.12, .4, .62)); o = (math.cos(a) * R, y, math.sin(a) * R); q = add(o, (r.uniform(-.06, .06), -l * .55, r.uniform(-.06, .06))); e = add(o, (r.uniform(-.1, .1), -l, r.uniform(-.1, .1))); both(m, 'ribbon', add(q, d), sub(q, d), sub(o, d), add(o, d), uv=((u + .1, .5), (u, .5), (u, .02), (u + .1, .02))); both(m, 'ribbon', add(e, by(d, .6)), sub(e, by(d, 1.2)), sub(q, d), add(q, d), uv=((u + .1, .98), (u, .98), (u, .5), (u + .1, .5)))
    m.turned('ribbon', (-.02, 1.52, .02), [(.318, 0), (.335, .03), (.332, .14), (.315, .17)], 12, rep=3); [both(m, 'ribbon', (x + .05, 1.0 + j, .4), (x - .04, 1.02 + j, .39), (x - .03, 1.58, .34), (x + .05, 1.58, .34)) for x, j in ((.02, 0), (.11, .14))]
    for x, y, z in ((1.25, 3.24, .75), (-1.1, 3.3, 1.05), (.2, 3.22, 1.7), (-1.35, 3.28, -.75), (.85, 3.26, -1.3)): m.turned('lantern', (x, y, z), [(.07, 0), (.15, .06), (.185, .16), (.15, .26), (.07, .32)], 10, tint=(.85, .8, .75), rep=2); [m.turned('crimson', (x, y + k, z), [(.0, 0), (.075, 0), (.075, .025), (0, .025)], 8) for k in (-.02, .315)]; m.tube('bamboo', [(x, y + .33, z), (x, y + .75, z)], .006, 3, .2)


# ---- the temple ----
def dragon_board(m):
    """the temple's board, 2.6 x 1.2, a drawn golden dragon on dark red, no letters; its middle lies .6 over its foot"""
    X, H = 1.3, 1.2; m.quad('dragon', (-X + .06, .06, .06), (X - .06, .06, .06), (X - .06, H - .06, .06), (-X + .06, H - .06, .06), tint=(1.2, 1.2, 1.2)); t = (1.15, 1.05, .9)
    [m.outside('gold', a, b, 'xXzZyY', t) for a, b in (((-X, 0, .0), (X, .05, .1)), ((-X, H - .05, 0), (X, H, .1)), ((-X, .05, 0), (-X + .05, H - .05, .1)), ((X - .05, .05, 0), (X, H - .05, .1)))]; [m.outside('crimson', a, b, 'xXzZyY', (1.1, 1.1, 1.1)) for a, b in (((-X + .05, .05, .04), (X - .05, .08, .085)), ((-X + .05, H - .08, .04), (X - .05, H - .05, .085)))]


# ---- the flower seller ----
def bucket(k, r, flower, tint, R=.15, H=.26, up=.2, wide=1.0):
    k.turned('zinc', (0, 0, 0), [(R * .78, 0), (R, H), (R + .008, H + .004), (R - .012, H - .02)], 11, rep=2, tint=(1.05, 1.05, 1.08)); k.turned('stems', (0, H - .04, 0), [(R * .7, 0), (R * wide * 1.05, up)], 9, rep=2, tint=(.85, .9, .8))
    heap(k, flower, (0, H + up - .07, 0), R * wide * 1.42, .15, r, 3, 9, .34, tint); n = 9; k.turned('stems', (0, H + up - .1, 0), [(R * wide * .9, .0), (R * wide * 1.42, .03)], n, rep=3, tint=(.5, .55, .48))
def flower_tiers(m):
    """a flower seller's three steps with thirteen buckets and jars, 2 wide, 1.2 deep, 1.35 high"""
    r = random.Random(12)
    for z, y in ((-.42, .56), (-.02, .3), (.34, .06)): m.stick('boards', (-.98, y - .02, z), (.98, y - .02, z), .4, .035, (0, 0, 1), (1.05, 1.02, .98)); m.outside('boards', (-.96, max(0, y - .24), z + .16), (.96, y - .037, z + .185), 'Zz', (.8, .78, .75)) if y > .1 else None
    [m.stick('timber', (x, 0, z), (x, y - .037, z), .06, .06, tint=(.9, .86, .82)) for x in (-.93, 0, .93) for z, y in ((-.56, .56), (-.15, .3))]; [m.stick('boards', (x, .02, .5), (x, .5, -.55), .1, .03, (0, 1, .5), (.8, .78, .75)) for x in (-.975, .975)]; F = [('rose', W), ('aster', W), ('peony', W), ('marigold', W), ('peony', (1.15, 1.0, 1.0)), ('aster', (1.05, 1.0, .8)), ('marigold', (1.1, 1.05, .8)), ('rose', (1.15, 1.05, 1.05)), ('aster', W), ('peony', W), ('rose', W), ('marigold', W), ('aster', W)]; i = 0
    for z, y, xs, up in ((-.42, .56, (-.74, -.25, .24, .73), .3), (-.02, .3, (-.76, -.38, .02, .4, .77), .2), (.36, .06, (-.7, -.24, .22, .68), .14)):
        for x in xs: f, t = F[i]; i += 1; m.set(lambda k: bucket(k, r, f, t, .135 if len(xs) > 4 else .15, .24, up, 1.0 if len(xs) > 4 else 1.1), (x, y, z + r.uniform(-.02, .02)), yaw=r.uniform(0, 90))
def lion_front(k):
    """the lion's face, bulging: .92 wide, .84 high, its foot at 0, front to +z"""
    n = 8; P = lambda i, j: ((i / n * 2 - 1) * .46 * (1 - .1 * (j / n) ** 3 - .06 * (1 - j / n) ** 2), j / n * .84, .3 * (1 - abs(i / n * 2 - 1) ** 2.4) * (1 - abs(j / n * 2 - 1) ** 3 * .75) + .08 * math.exp(-((i / n - .5) / .16) ** 2 - ((j / n - .62) / .12) ** 2) - .1 * math.exp(-((i / n - .5) / .2) ** 2 - ((j / n - .18) / .1) ** 2)); U = lambda i, j: (.01 + .98 * i / n, .99 - .98 * j / n)
    def nn(i, j): e = .5; a, b, c, d = P(min(n, i + e), j), P(max(0, i - e), j), P(i, min(n, j + e)), P(i, max(0, j - e)); return unit(cross(sub(a, b), sub(c, d)))
    for i in range(n):
        for j in range(n): c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; k.quad('lion', *[P(*q) for q in c], [U(*q) for q in c], (1.1, 1.1, 1.1), [nn(*q) for q in c])
    back = [(0, .84, -.42), (0, .4, -.55)]; E = [P(i, n) for i in range(n + 1)]; S = [[P(0 if s < 0 else n, j) for j in range(n + 1)] for s in (-1, 1)]
    for i in range(n): a, b = E[i], E[i + 1]; f = lambda p: (p[0] * .8, .78, -.42); k.quad('scales', a, b, f(b), f(a), ((i / n, .98), ((i + 1) / n, .98), ((i + 1) / n, .1), (i / n, .1)), tint=W)
    for s, L in zip((-1, 1), S):
        for j in range(0, n, 2): a, b = L[j], L[j + 2]; f = lambda p: (p[0] * .8, p[1] * .93, -.42); q = [f(a), a, b, f(b)] if s < 0 else [a, f(a), f(b), b]; k.quad('fringe', *q, ((0.02, .98 - j / n * .9), (.98, .98 - j / n * .9), (.98, .75 - j / n * .9), (.02, .75 - j / n * .9)), tint=(1.05, 1.05, 1.05))
    k.quad('scales', (.37, 0, -.42), (-.37, 0, -.42), (-.37, .78, -.42), (.37, .78, -.42))
def performer_place(m):
    """a lion dancer's place: a mat, the lion's head on its stand with the cape behind it, the great drum, a basket for coins; 2.4 wide, 1.9 deep, 1.5 high"""
    r = random.Random(8); m.quad('mat', (-1.15, .012, .9), (.75, .012, .9), (.75, .012, -.5), (-1.15, .012, -.5)); [m.quad('mat', *q, ((.02, .99), (.98, .99), (.98, .97), (.02, .97))) for q in (((-1.15, 0, .902), (.75, 0, .902), (.75, .012, .9), (-1.15, .012, .9)), ((.752, 0, .9), (.752, 0, -.5), (.75, .012, -.5), (.75, .012, .9)))]
    o = (-.5, .56, -.1); [m.tube('bamboo', [(o[0] + x, .0, o[2] + z), (o[0] + x * .8, .6, o[2] + z * .8)], .026, 6, .4, (1.05, 1, .95)) for x in (-.36, .36) for z in (-.3, .22)]; [m.tube('bamboo', [(o[0] - .36, .52, o[2] + z), (o[0] + .36, .52, o[2] + z)], .022, 6, .4) for z in (-.26, .19)]; m.set(lion_front, o, yaw=8, pitch=-4)
    for s in (-1, 1): m.set(lambda k: (k.pillow('fur', (0, 0, 0), (.2, .26, .09), 2, 2.5, (1.05, 1.05, 1.05)), k.pillow('redcloth', (0, .04, .045), (.11, .16, .03), 2, 2.5)), add(o, (s * .37 - .02, .7, -.1)), roll=-s * 28)
    m.turned('gold', add(o, (.0, .84, -.02)), [(.075, 0), (.06, .07), (.03, .14), (0, .18)], 9, tint=(1.15, 1.1, 1)); [m.pillow('ribbon', add(o, (s * .1, .84, 0)), (.1, .08, .08), 2, 2.4) for s in (-1, 1)]
    n, k = 6, 5; C = lambda i, j: (o[0] + (i / n - .5) * (.78 + .5 * j / k) + .03 * math.sin(i * 2.3 + j), max(.02 + .012 * (i % 2), 1.32 - 1.28 * (j / k) ** .75 + .035 * math.sin(i * 1.9 + j * 1.1)), -.5 - .42 * (j / k) ** 1.6 + .04 * math.sin(i * 2.1 + j))
    for i in range(n):
        for j in range(k): both(m, 'scales', C(i + 1, j + 1), C(i, j + 1), C(i, j), C(i + 1, j), uv=((.98 if i % 2 else .02, .98 if j % 2 == 0 else .02), (.02 if i % 2 else .98, .98 if j % 2 == 0 else .02), (.02 if i % 2 else .98, .02 if j % 2 == 0 else .98), (.98 if i % 2 else .02, .02 if j % 2 == 0 else .98)), n=[(0, .5, -.85)] * 4)
        a, b = C(i, k), C(i + 1, k); both(m, 'fringe', (b[0], .015, b[2] - .1), (a[0], .015, a[2] - .1), (a[0], a[1] + .01, a[2]), (b[0], b[1] + .01, b[2]), uv=((.98, .5), (.02, .5), (.02, .02), (.98, .02)))
    d = (.78, .42, -.3); m.turned('lacquer', d, [(.31, 0), (.37, .1), (.39, .26), (.37, .42), (.31, .52)], 18, rep=3, tint=(1.1, 1.1, 1.1)); flat(m, 'hide', [(d[0] + math.cos(a / 18 * TAU) * .312, d[1] + .522, d[2] + math.sin(a / 18 * TAU) * .312) for a in range(18)], (d[0], d[1] + .522, d[2]), (0, 1, 0), box=.66); [m.stick('crimson', (d[0] + math.cos(a) * .42, 0, d[2] + math.sin(a) * .42), (d[0] + math.cos(a) * .33, .62, d[2] + math.sin(a) * .33), .06, .05, tint=(1.2, 1.2, 1.2)) for a in (.8, 2.37, 3.94, 5.5)]; [m.stick('crimson', (d[0] + math.cos(a) * .37, .36, d[2] + math.sin(a) * .37), (d[0] + math.cos(a + math.pi) * .37, .36, d[2] + math.sin(a + math.pi) * .37), .05, .04, (0, 1, 0), (1.1, 1.1, 1.1)) for a in (.8, 2.37)]
    [m.tube('bamboo', [add(d, (x, .54, z)), add(d, (x + .16, .55, z + .3))], .013, 6, .3, ends=True) for x, z in ((-.12, -.12), (.02, -.16))]; b = (.18, .012, .62); m.turned('bamboo', b, [(.0, 0), (.12, 0), (.17, .1), (.16, .1), (.13, .03)], 14, rep=4); heap(m, 'coins', add(b, (0, .035, 0)), .145, .03, r, 2, 10, .3); m.turned('glaze', (-1.0, 0, .62), [(.06, 0), (.1, .05), (.1, .12), (.085, .14), (.08, .1), (0, .1)], 12); [m.tube('incense', [(-1.0 + x * .3, .1, .62), (-1.0 + x, .36, .62 + z)], .004, 3, .1, (1.1, .9, .8)) for x, z in ((0, 0), (.03, .02), (-.03, .01))]


THINGS = [old_tree, dragon_board, flower_tiers, performer_place]
if __name__ == '__main__': write(OUT, Gate, THINGS)
