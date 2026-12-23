"""Riverside's second set: the brick ferry house on the far bank with its neon fish, and what stands on the quay. One painted sheet of its own, and a
few surfaces of the bridge's, the keepers' and the Black Streets' sheets.

  python3 -I tools/look/catalogue/ferry.py <painted> <out>    then make.mjs with ferry.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, cross, flat, heap, kit, sub, unit, write, TAU, W
from bunks import FOLD
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['brick', 'warm', 'cold', 'roof', 'fish', 'ice', 'crate', 'dried', 'red_paper', 'cream_paper', 'coil', 'bamboo', 'jar', 'stove', 'oranges', 'shrine']
PARTS = {'plaster': (195, 72, 240, 112), 'frame': (262, 2, 505, 10), 'dark': (524, 10, 530, 240), 'clay': (290, 880, 330, 940), 'soot': (330, 840, 430, 860), 'wood': (822, 864, 968, 964), 'neon_red': (90, 540, 190, 720), 'neon_cream': (420, 580, 500, 660), 'pole': (842, 520, 872, 760), 'glaze': (20, 800, 230, 960), 'blue': (560, 30, 620, 80), 'grey_cloth': (560, 470, 700, 500)}
Ferry = kit(f'{PAINTED}/ferry/mockup.png', CELLS, PARTS, ('hemp', 'timber', 'wood', 'frame'), {'hemp': (f'{PAINTED}/keeper/mockup.png', (772, 283, 1020, 311)), 'timber': (f'{PAINTED}/black/mockup.png', (775, 578, 985, 638)), 'cloth': (f'{PAINTED}/bridge/mockup.png', (264, 400, 500, 505)), 'gold': (f'{PAINTED}/bridge/mockup.png', (540, 30, 740, 230)), 'neon_pink': Image.new('RGB', (64, 64), (255, 104, 158)), 'neon_dim': Image.new('RGB', (64, 64), (104, 20, 54))})


def face(m, mat, P, u, v, w, h, per, tint=W, n=(0, 0, 1)):
    """a wall `w` by `h` metres from P along u and v, its picture `per` metres wide, turning at the corners of a grid"""
    a = max(1, round(w / per)); b = max(1, round(h / per))
    for i in range(a):
        for j in range(b): q = [add(P, by(u, w * x / a), by(v, h * y / b)) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]; g = lambda t: FOLD(t); m.quad(mat, *q, [(g(x), 1 - g(y)) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))], tint, [n] * 4)
def ferry_house(m):
    """an old brick house 10 m wide, 5 m deep, 8 m high over its floor, on piles 3 m long under its front; seen from over the water: front (+z) and sides only"""
    F = 3.0; X, Z = 4.75, 2.1; E = 5.6; b = (1.25, 1.2, 1.18); r = random.Random(4)
    face(m, 'brick', (-X, F, Z), (1, 0, 0), (0, 1, 0), 2 * X, E, 1.9, b); face(m, 'brick', (X, F, Z), (0, 0, -1), (0, 1, 0), 2 * Z, E, 1.9, by(b, .9), (1, 0, 0)); face(m, 'brick', (-X, F, -Z), (0, 0, 1), (0, 1, 0), 2 * Z, E, 1.9, by(b, .9), (-1, 0, 0)); face(m, 'plaster', (X, F, -Z), (-1, 0, 0), (0, 1, 0), 2 * X, E, 3, (.8, .8, .8), (0, 0, -1)); T = F + 8 - .15
    for s in (-1, 1): q = [(s * X, F + E, Z), (s * X, F + E, -Z), (s * X, T, 0)]; q = q if s > 0 else [q[1], q[0], q[2]]; m.quad('brick', q[0], q[1], q[2], q[2], ((.02, .98), (.98, .98), (.5, .1), (.5, .1)), by(b, .85), [(s, 0, 0)] * 4)
    n, k = 6, 2; sag = lambda x: -.1 * math.cos(x / X * 1.4)
    for s in (-1, 1):
        for i in range(n):
            for j in range(k): f = lambda a, c: ((a / n * 2 - 1) * (X + .2), T + .08 + sag((a / n * 2 - 1) * X) * (c / k < 1) * 1.0 - (T - F - E + .3) * (1 - c / k), s * (Z + .35) * (1 - c / k)); c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; c = c if s > 0 else [c[1], c[0], c[3], c[2]]; m.quad('roof', *[f(*p) for p in c], [(FOLD(p[0]), 1 - FOLD(p[1])) for p in c], (1.15, 1.15, 1.2)); both(m, 'timber', *[add(f(a, 0), (0, y, 0)) for a, y in ((i, -.16), (i + 1, -.16), (i + 1, .02), (i, .02))], tint=(.7, .65, .6))
    m.stick('roof', (-X - .22, T + .06, 0), (X + .22, T + .06, 0), .26, .18, (0, 0, 1), (.9, .9, .95)); m.outside('brick', (2.6, F + 6.2, -1.1), (3.3, F + 8.0, -.5), 'xXzZY', (1, .95, .93)); m.turned('clay', (2.95, F + 8, -.8), [(.13, -.1), (.12, 0), (.1, 0)], 8)
    [m.outside('timber', (-X - .02, F + y, Z), (X + .02, F + y + .12, Z + .07), 'xXzZY', (.75, .7, .65)) for y in (2.72,)]; m.outside('timber', (-X - .1, F - .28, -Z), (X + .1, F, Z + .1), 'xXzZ', (.8, .76, .72)); m.quad('timber', (-X, F - .28, -Z), (X, F - .28, -Z), (X, F - .28, Z), (-X, F - .28, Z), tint=(.35, .33, .3))
    def window(x, y, w, h, lit, z=Z, tilt=0): c = math.sin(tilt) * h; [m.quad(lit, (x - w / 2 - c / 2, y, z + .06), (x + w / 2 - c / 2, y + c * .3, z + .06), (x + w / 2 + c / 2, y + h + c * .3, z + .06), (x - w / 2 + c / 2, y + h, z + .06), tint=(1.05, .95, .8) if lit == 'warm' else (.6, .72, .85))]; m.outside('plaster', (x - w / 2 - .1, y - .14, z), (x + w / 2 + .1, y - .02, z + .16), 'xXzZY', (.9, .88, .85)); m.outside('timber', (x - w / 2 - .08, y + h + .02, z), (x + w / 2 + .08, y + h + .16, z + .1), 'xXzZY', (.7, .62, .58))
    for x, y, w, h, lit, t in ((-3.75, .95, 1.05, 1.3, 'cold', .02), (.95, .9, 1.25, 1.35, 'warm', 0), (3.55, 1.05, 1.0, 1.2, 'cold', -.02), (-3.6, 3.65, 1.1, 1.35, 'warm', 0), (-1.7, 3.55, 1.0, 1.5, 'warm', .015), (3.75, 3.75, .95, 1.2, 'cold', 0)): window(x, F + y, w, h, lit, Z, t)
    for s, y, lit in ((1, 3.6, 'warm'), (-1, 3.5, 'cold')): q = [(s * (X + .05), F + y, .5 * s), (s * (X + .05), F + y, -.5 * s), (s * (X + .05), F + y + 1.3, -.5 * s), (s * (X + .05), F + y + 1.3, .5 * s)]; m.quad(lit, *q, tint=(1.05, .95, .8) if s > 0 else (.6, .72, .85)); m.outside('plaster', (min(s * X, s * (X + .12)), F + y - .14, -.6), (max(s * X, s * (X + .12)), F + y - .02, .6), 'xXzZY', (.9, .88, .85))
    m.outside('timber', (-2.5, F, Z), (-1.2, F + 2.3, Z + .05), 'xXzZY', (.55, .5, .45)); [m.stick('timber', (x, F, Z + .06), (x, F + 2.3, Z + .06), .12, .06, tint=(.8, .74, .7)) for x in (-2.5, -1.85, -1.2)]; m.stick('timber', (-2.6, F + 2.36, Z + .1), (-1.1, F + 2.36, Z + .1), .14, .16, (0, 1, 0), (.8, .74, .7)); m.quad('warm', (-2.4, F + 1.55, Z + .058), (-1.9, F + 1.55, Z + .058), (-1.9, F + 2.15, Z + .058), (-2.4, F + 2.15, Z + .058), tint=(1, .9, .75))
    B = F + 3.02; m.stick('timber', (.0, B, Z + .4), (2.9, B, Z + .4), .8, .1, (0, 0, 1), (.8, .75, .7)); [m.stick('timber', (x, B - .75, Z + .03), (x, B - .06, Z + .72), .09, .09, tint=(.7, .65, .6)) for x in (.15, 1.45, 2.75)]; [m.stick('timber', (x, B, Z + .75), (x, B + .95, Z + .75), .06, .06, tint=(.75, .7, .66), skip='ab') for x in (.04, .97, 1.93, 2.86)]; [m.stick('timber', a, c, .06, .05, (0, 1, 0), (.8, .75, .7)) for y in (.5, .95) for a, c in (((0, B + y, Z + .75), (2.9, B + y, Z + .75)), ((.04, B + y, Z), (.04, B + y, Z + .75)), ((2.86, B + y, Z), (2.86, B + y, Z + .75)))]; m.quad('warm', (.9, B + .06, Z + .055), (1.95, B + .06, Z + .055), (1.95, B + 2.05, Z + .055), (.9, B + 2.05, Z + .055), tint=(1.05, .95, .8)); m.stick('timber', (.85, B + 2.12, Z + .08), (2.0, B + 2.12, Z + .08), .14, .12, (0, 1, 0), (.75, .68, .62))
    m.tube('hemp', smooth([(.04, B + 1.62, Z + .72), (1.45, B + 1.52, Z + .74), (2.86, B + 1.62, Z + .72)], 2), .012, 4, .5); [m.stick('timber', (x, B + .9, Z + .74), (x, B + 1.66, Z + .74), .045, .045) for x in (.04, 2.86)]
    for x, w, h, mat, t in ((.3, .42, .62, 'cloth', (1.1, 1.05, 1)), (.78, .3, .5, 'blue', (.9, .95, 1.1)), (1.2, .5, .7, 'grey_cloth', (1.5, 1.5, 1.55)), (1.78, .34, .55, 'cloth', (1.2, .7, .6)), (2.2, .46, .66, 'blue', (.6, .7, .95))): y = B + 1.54; both(m, mat, (x, y - h, Z + .78), (x + w, y - h * .96, Z + .72), (x + w, y, Z + .74), (x, y, Z + .74), tint=t)
    m.outside('timber', (-2.75, F - .3, Z + .1), (-.95, F - .16, Z + .95), 'xXzZY', (.85, .8, .75)); [m.outside('timber', (-2.45, F - .62 - i * .34, Z + .95 + i * .26), (-1.25, F - .5 - i * .34, Z + 1.21 + i * .26), 'xXzZY', (.75, .7, .66)) for i in range(4)]; [m.stick('timber', (x, F - .3, Z + .9), (x, F - 1.75, Z + 1.95), .16, .07, (0, 1, .6), (.65, .6, .56)) for x in (-2.48, -1.22)]
    for x in (-4.4, -2.1, .15, 2.3, 4.4): w = r.uniform(-.06, .06); m.tube('timber', [(x + w, 0, Z - .25), (x, F - .2, Z - .22)], .17, 8, 1.5, (.72, .7, .68)); m.turned('soot', (x + w, 0, Z - .25), [(.178, .0), (.182, .55), (.17, .7)], 8, tint=(.8, .95, .8))
    [m.stick('timber', (a, .9, Z - .22), (c, F - .4, Z - .22), .11, .07, (0, 1, 0), (.65, .62, .6)) for a, c in ((-4.4, -2.1), (2.3, .15), (2.3, 4.4))]; m.tube('soot', [(4.45, F + 5.5, Z + .1), (4.45, F - .1, Z + .1)], .06, 6, 1.0, (1.5, 1.5, 1.6))
def neon_curve():
    """the fish, nose up: its outline, gill, eye, fins and tail as open lines, metres, middle at 0"""
    body = [(0, 1.02), (.2, .86), (.32, .55), (.33, .2), (.24, -.15), (.1, -.45), (.04, -.6)]; tail = [(.04, -.6), (.14, -.75), (.36, -1.0), (.3, -.96), (.0, -.82)]
    L = [smooth([(x, y, 0) for x, y in body], 3) + smooth([(x, y, 0) for x, y in tail], 2)[1:]]; L.append([(-x, y, z) for x, y, z in L[0]]); L.append(smooth([(-.27, .64, 0), (-.1, .53, 0), (.1, .53, 0), (.27, .64, 0)], 2)); L += [smooth([(s * .33, .32, 0), (s * .46, .2, 0), (s * .45, .02, 0), (s * .3, .06, 0)], 2) for s in (-1, 1)]; eye = [[(s * .13 + math.cos(a / 10 * TAU) * .04, .72 + math.sin(a / 10 * TAU) * .04, 0) for a in range(11)] for s in (-1, 1)]
    scale = [smooth([(-.2 + q, y, 0), (-.1 + q, y - .1, 0), (0 + q, y, 0), (.1 + q, y - .1, 0), (.2 + q, y, 0)], 2) for y, q in ((.32, 0), (.12, .0), (-.08, 0))]; return L, eye, scale
def corners(m, mat): [m.tube(mat, [(x, y, .001), (x, y + .002, .001)], .001, 3, 1) for x, y in ((-.48, -1.34), (.48, 1.27))]  # so that the three parts have the same bounds and lie on each other
def fish_bracket(m):
    """the iron that carries the fish: hang it on a wall; .9 wide, 2.5 high; the glass is a thing of its own"""
    m.stick('soot', (-.02, -1.22, .1), (-.02, 1.25, .1), .06, .05, tint=(1.8, 1.8, 1.9)); [m.stick('soot', (-.38, y, .1), (.38, y, .1), .045, .04, (0, 1, 0), (1.8, 1.8, 1.9)) for y in (-.72, .08, .62)]; [m.stick('soot', (0, y, 0), (0, y, .1), .05, .05, tint=(1.6, 1.6, 1.7)) for y in (-1.05, 1.1)]; [m.outside('soot', (-.09, y - .11, 0), (.09, y + .11, .02), 'xXzZY', (1.6, 1.6, 1.7)) for y in (-1.05, 1.1)]; m.outside('soot', (-.15, -1.25, .04), (.13, -1.05, .17), 'xXzZY', (1.4, 1.4, 1.5)); m.tube('soot', smooth([(.05, -1.24, .1), (.2, -1.3, .06), (.3, -1.2, .02), (.32, -.9, .02)], 2), .012, 5, .3, (1.2, 1.2, 1.2)); [m.turned('clay', (x, y, .12), [(.02, 0), (.014, .02), (.014, .05)], 6, 'z', (1.3, 1.3, 1.3)) for x, y in ((-.3, .62), (.3, .62), (-.3, .08), (.3, .08), (-.25, -.72), (.25, -.72), (0, -1.0), (0, 1.0))]; corners(m, 'soot')
def tubes(m, lines, mat): [m.tube(mat, [add(p, (0, 0, .175)) for p in l], .036 if mat == 'neon_pink' else .018, 6, .6, W if mat == 'neon_pink' else (1.1, 1, .9)) for l in lines]
def fish_glass(m):
    """the fish's outline in glass tube: the same origin as fish-bracket; it glows pink, and behind it lies the fish's body, a flat pane that glows darkly"""
    L, eye, scale = neon_curve(); tubes(m, L, 'neon_pink'); at = lambda x, y: (x, y, .136); up = [(0, 0, 1)] * 4
    for l in L[:2]:
        for (x, y, _), (X, Y, _) in zip(l, l[1:]): m.quad('neon_dim', at(x, y), at(X, Y), at(0, max(Y, -.82)), at(0, max(y, -.82)), n=up)
    for l in L[3:]:
        for (x, y, _), (X, Y, _) in zip(l, l[1:]): c = at(math.copysign(.32, x), .19); m.quad('neon_dim', at(x, y), at(X, Y), c, c, n=up)
    corners(m, 'neon_pink')
def fish_scales(m):
    """its eyes and scales, the same origin: they glow cream"""
    L, eye, scale = neon_curve(); tubes(m, eye + scale, 'neon_cream'); corners(m, 'neon_cream')


# ---- the quay ----
def rope_coil(m):
    """a neat coil of thick rope, .82 across, .2 high"""
    for i, (R, y) in enumerate(((.37, .035), (.36, .1), (.35, .163))): m.tube('hemp', [(math.cos(a / 20 * TAU) * R, y, math.sin(a / 20 * TAU) * R) for a in range(20)], .036, 7, .25, (1.1, 1.08, 1.02), closed=True)
    flat(m, 'coil', [(math.cos(a / 18 * TAU) * .345, .165, math.sin(a / 18 * TAU) * .345) for a in range(18)], (0, .13, 0), (0, 1, 0), (1.1, 1.08, 1.02), .69); m.tube('hemp', smooth([(.36, .19, .02), (.3, .215, .22), (.12, .2, .34), (.2, .1, .41), (.36, .036, .42)], 2), .033, 7, .25, (1.1, 1.08, 1.02), ends=True)
def rope_thrown(m):
    """the same rope, thrown down, .9 across"""
    r = random.Random(3); P = []
    for i in range(34): t = i / 33; a = t * TAU * 2.6; R = .16 + .2 * t + .05 * math.sin(a * 1.7 + 1); P.append((math.cos(a) * R * 1.1 + .05 * math.sin(a * .6), .036 + .05 * abs(math.sin(a * .8 + .5)) * (1 - t * .6), math.sin(a) * R * .95))
    m.tube('hemp', P + [add(P[-1], (.03, -.0, .09))], .033, 7, .25, (1.1, 1.08, 1.02), ends=True)
def fish_cart(m):
    """a flat hand cart with fish crates and a wet cloth, 1.85 long, .88 wide, 1 m high; its handle at -x"""
    [m.stick('timber', (-.62, .46, z), (.86, .46, z), .07, .05, (0, 1, 0), (.9, .88, .86)) for z in (-.3, .3)]; [m.stick('timber', (-.55 + i * .2, .505, -.36), (-.55 + i * .2, .505, .36), .185, .025, (1, 0, 0), (.95, .93, .92)) for i in range(8)]; [m.stick('timber', (-.6, .47, z), (-.95, .82, z), .05, .04, (0, 0, 1), (.85, .8, .76)) for z in (-.3, .3)]; m.tube('pole', [(-.95, .82, -.34), (-.95, .82, .34)], .02, 7, .4, ends=True); m.stick('timber', (.72, .0, .28), (.72, .45, .28), .05, .05); m.stick('timber', (.72, .0, -.28), (.72, .45, -.28), .05, .05); m.stick('soot', (-.12, .3, -.4), (-.12, .3, .4), .035, .035, tint=(1.6, 1.6, 1.7))
    for z in (-.4, .4): m.turned('timber', (-.12, .3, z), [(.255, -.022), (.3, -.022), (.3, .022), (.255, .022), (.255, -.022)], 16, 'z', (.8, .76, .72), 4); m.turned('soot', (-.12, .3, z), [(.045, -.05), (.05, .05), (0, .055)], 8, 'z', (1.6, 1.6, 1.7)); [m.stick('timber', (-.12 + math.cos(i / 8 * TAU) * .03, .3 + math.sin(i / 8 * TAU) * .03, z), (-.12 + math.cos(i / 8 * TAU) * .26, .3 + math.sin(i / 8 * TAU) * .26, z), .035, .025, (0, 0, 1), (.8, .76, .72), skip='ab') for i in range(8)]
    def crate(k, full=True):
        k.outside('crate', (-.27, 0, -.19), (.27, .2, .19), 'xXzZ', W, ((.02, .98), (.98, .98), (.98, .5), (.02, .5))); k.quad('fish' if full else 'ice', (-.26, .175, .18), (.26, .175, .18), (.26, .175, -.18), (-.26, .175, -.18), tint=(1.05, 1.05, 1.05)); [k.pillow('ice', (x, .15, z), (.12, .06, .1), 2, 3, (1.1, 1.1, 1.15)) for x, z in (((-.2, .12), (.19, -.11)) if full else ((-.12, .05), (.1, -.05), (.0, .1)))]
    m.set(lambda k: crate(k), (-.2, .52, -.0)); m.set(lambda k: crate(k), (.42, .52, .02), yaw=6); m.set(lambda k: crate(k, False), (.1, .72, -.01), yaw=-5)
    n = 4
    for i in range(n):  # the cloth over the first crate's corner
        for (y0, z0), (y1, z1) in (((.74, -.12), (.755, .2)), ((.755, .2), (.5, .27))): x = lambda t: -.5 + t * .34; w = lambda t: .012 * math.sin(t * 13); a, b = i / n, (i + 1) / n; q = [(x(a), y1 - (.05 * (i % 2) if y1 < .6 else 0), z1 + w(a)), (x(b), y1 - (.05 * ((i + 1) % 2) if y1 < .6 else 0), z1 + w(b)), (x(b), y0, z0 + w(b) * .3), (x(a), y0, z0 + w(a) * .3)]; both(m, 'cloth', *q, tint=(.95, .92, .86))
def fish_rack(m):
    """split fish drying on bamboo, 2.15 wide, 1.65 high"""
    for s in (-1, 1): [m.tube('pole', [(s * 1.0, 0, z), (s * .98, 1.6, -z * .12)], .022, 6, .8, ends=True) for z in (-.32, .32)]; m.tube('hemp', [(s * .985 + math.cos(a / 8 * TAU) * .035, 1.45, math.sin(a / 8 * TAU) * .05) for a in range(8)], .009, 4, .1, closed=True); m.tube('pole', [(s * .995, .45, -.27), (s * .995, .45, .27)], .015, 5, .5)
    R = [(1.47, 0), (.98, .1), (.98, -.1)]; [m.tube('pole', [(-1.07, y, z), (1.07, y, z)], .017, 6, .9, ends=True) for y, z in R]; r = random.Random(5)
    for k, (y, z) in enumerate(R[:2] + R[2:]):
        for i in range(8 if k == 0 else 7): x = -.86 + i * (1.72 / (7 if k == 0 else 6)) + r.uniform(-.02, .02); h = r.uniform(.36, .42); w = h * .56; t = r.uniform(-.05, .05); d = r.uniform(-.03, .03); q = [(x - w * .18 + t, y - h, z + d), (x + w * .18 + t, y - h, z + d), (x + w * .5 + t * .5, y - h * .45, z + d * .5 + .01), (x - w * .5 + t * .5, y - h * .45, z + d * .5 + .01)]; g = r.uniform(.9, 1.2); both(m, 'dried', *q, uv=((.4, .99), (.6, .99), (.82, .42), (.18, .42)), tint=(g, g, g)); both(m, 'dried', q[3], q[2], (x + w * .16, y - .01, z), (x - w * .16, y - .01, z), uv=((.18, .42), (.82, .42), (.62, .02), (.38, .02)), tint=(g, g, g)); m.tube('hemp', [(x, y - .02, z), (x, y + .02, z)], .012, 4, .1)
def tea_corner(m):
    """a low table with two stools, tea on it and a clay stove beside it, 1.55 wide, 1.2 deep, .78 high with the kettle"""
    m.stick('timber', (-.62, .4, -.05), (.18, .4, -.05), .6, .035, (0, 0, 1), (1.0, .95, .9)); [m.stick('timber', (x, 0, z), (x * .97 - .01, .385, z), .05, .05, tint=(.85, .8, .76), skip='ab') for x in (-.55, .11) for z in (-.28, .18)]; [m.stick('timber', (-.55, .33, z), (.11, .33, z), .06, .02, (0, 1, 0), (.85, .8, .76)) for z in (-.28, .18)]
    for x, z in ((-.42, .47), (.1, -.62)): m.stick('timber', (x - .15, .27, z), (x + .15, .27, z), .26, .03, (0, 0, 1), (.95, .9, .86)); [m.stick('timber', (x + a * .12, 0, z + b * .1), (x + a * .11, .26, z + b * .09), .035, .035, tint=(.8, .75, .7), skip='ab') for a in (-1, 1) for b in (-1, 1)]
    p = (-.3, .418, -.08); m.turned('jar', p, [(.05, 0), (.075, .04), (.07, .09), (.035, .115), (.03, .12), (.012, .125), (.014, .14), (0, .145)], 11); m.tube('jar', [add(p, (.06, .04, 0)), add(p, (.1, .07, 0)), add(p, (.115, .1, 0))], lambda t: .013 - .005 * t, 6, .2, ends=True); m.tube('soot', smooth([add(p, (.05, .1, 0)), add(p, (0, .2, 0)), add(p, (-.05, .1, 0))], 2), .005, 5, .2); [m.turned('clay', (x, .418, z), [(.02, 0), (.033, .035), (.028, .035), (0, .02)], 8, tint=(1.3, 1.3, 1.3)) for x, z in ((-.12, .06), (-.02, -.1), (-.45, .08))]; m.turned('clay', (-.03, .418, .1), [(.05, 0), (.085, .02), (.08, .02), (0, .01)], 10, tint=(1.2, 1.2, 1.2)); [m.turned('oranges', (-.03 + a, .43 + b, .1 + c), [(0, 0), (.026, .008), (.034, .03), (.024, .055), (0, .062)], 7, tint=(1.05, 1, 1)) for a, b, c in ((-.03, 0, .015), (.032, 0, .0), (.0, 0, -.035), (.0, .045, 0))]
    o = (.55, 0, .05); n = 14; m.turned('clay', o, [(.13, 0), (.15, .03), (.165, .26)], n, rep=2, tint=(1.1, 1.05, 1)); m.turned('soot', o, [(.166, .24), (.175, .29), (.13, .29), (.11, .22), (0, .2)], n, tint=(1.3, 1.3, 1.3)); m.quad('soot', (.55 - .06, .06, .05 + .162), (.55 + .06, .06, .05 + .162), (.55 + .055, .14, .05 + .167), (.55 - .055, .14, .05 + .167), tint=(.4, .4, .4)); m.turned('oranges', o, [(.105, .225), (0, .23)], 9, tint=(1.1, .55, .25)); k = add(o, (0, .3, 0)); m.turned('soot', k, [(.08, 0), (.12, .03), (.125, .1), (.08, .16), (.05, .17), (.045, .18), (.012, .19), (.015, .215), (0, .22)], 13, tint=(1.7, 1.7, 1.8)); m.tube('soot', [add(k, (-.1, .07, 0)), add(k, (-.16, .12, 0)), add(k, (-.18, .17, 0))], lambda t: .02 - .009 * t, 6, .2, (1.7, 1.7, 1.8), ends=True); m.tube('pole', smooth([add(k, (.09, .14, 0)), add(k, (.07, .27, 0)), add(k, (-.07, .27, 0)), add(k, (-.09, .14, 0))], 2), .009, 6, .2)
def water_jars(m):
    """two big jars, one with a lid, a yoke leaning on them and its two buckets, 1.5 wide, .95 high"""
    def jar(k, s, lid): k.turned('jar', (0, 0, 0), [(.15 * s, 0), (.26 * s, .2 * s), (.3 * s, .42 * s), (.25 * s, .62 * s), (.19 * s, .68 * s), (.215 * s, .71 * s), (.2 * s, .72 * s), (.18 * s, .66 * s)], 18, rep=2, tint=(1.1, 1.08, 1.05)); (k.turned('timber', (0, 0, 0), [(.225 * s, .72 * s), (.225 * s, .745 * s), (0, .75 * s)], 14) if lid else k.turned('blue', (0, 0, 0), [(.19 * s, .62 * s), (0, .62 * s)], 14, tint=(.35, .4, .45)))
    m.set(lambda k: jar(k, 1.15, True), (-.4, 0, -.05)); m.stick('timber', (-.52, .885, -.05), (-.28, .885, -.05), .05, .04, (0, 0, 1), (.8, .75, .7)); m.set(lambda k: jar(k, .95, False), (.2, 0, -.05), yaw=50)
    for x, z in ((.58, .1), (-.02, .28)): c = (x, 0, z); m.turned('bamboo', c, [(.105, 0), (.135, .24), (.122, .24)], 13, rep=2, tint=(.95, .92, .88)); m.turned('bamboo', c, [(.122, .24), (.115, .19)], 13, rep=2, tint=(.6, .58, .55)); m.turned('blue', c, [(.118, .18), (0, .18)], 13, tint=(.5, .58, .65)); [m.turned('soot', c, [(R, y), (R + .005, y + .004), (R + .004, y + .018)], 13, tint=(1.5, 1.5, 1.6)) for y, R in ((.05, .111), (.19, .129))]; m.tube('pole', smooth([(x - .13, .23, z), (x - .08, .37, z), (x + .08, .37, z), (x + .13, .23, z)], 1), .009, 5, .2)
    m.tube('pole', [(-.72, .02, .3), (-.1, .44, .3), (.52, .86, .3)], .021, 7, .8, (1.1, 1.05, 1), ends=True)
def river_shrine(m):
    """a little shrine for the river, on a stone foot, .66 wide, 1.45 high; incense and oranges, no writing"""
    m.outside('plaster', (-.26, 0, -.24), (.26, .5, .24), 'xXzZY', (.75, .75, .74)); m.outside('plaster', (-.32, .5, -.28), (.32, .57, .28), 'xXzZY', (.9, .9, .88)); X, Z, y0, y1 = .24, .2, .57, 1.12; [m.outside('wood', (s * X - .02, y0, -Z), (s * X + .02, y1, Z), 'xXzZ', (1.1, 1.05, 1.05)) for s in (-1, 1)]; m.quad('shrine', (-X, y0, -Z + .015), (X, y0, -Z + .015), (X, y1, -Z + .015), (-X, y1, -Z + .015), tint=(.95, .9, .9)); m.quad('wood', (X, y0, -Z), (-X, y0, -Z), (-X, y1, -Z), (X, y1, -Z), tint=(.8, .8, .8)); m.stick('gold', (-X, y1 - .03, Z), (X, y1 - .03, Z), .07, .02, (0, 1, 0), (1.3, 1.2, 1.1)); m.quad('wood', (-X, y0 + .002, Z), (X, y0 + .002, Z), (X, y0 + .002, -Z), (-X, y0 + .002, -Z), tint=(.8, .75, .75))
    n = 5
    for s in (-1, 1):
        for i in range(n):
            f = lambda t: (s * Z * 1.75 * (1 - t), y1 + .02 + .27 * t ** 1.5 + .03 * (1 - t) ** 6); a, b = i / n, (i + 1) / n; (za, ya), (zb, yb) = f(a), f(b); q = [(-.33, ya, za), (.33, ya, za), (.33, yb, zb), (-.33, yb, zb)]; q, v = (q, ((.02, 1 - a * .9), (.98, 1 - a * .9), (.98, 1 - b * .9), (.02, 1 - b * .9))) if s > 0 else ([q[1], q[0], q[3], q[2]], ((.98, 1 - a * .9), (.02, 1 - a * .9), (.02, 1 - b * .9), (.98, 1 - b * .9))); m.quad('roof', *q, v, (1.1, 1.1, 1.15)); m.quad('wood', *[add(p, (0, -.03, 0)) for p in (q[1], q[0], q[3], q[2])], tint=(.6, .55, .55))
    [m.quad('wood', *(q if s > 0 else [q[1], q[0], q[2], q[2]]), tint=(.9, .85, .85)) for s in (-1, 1) for q in ([(s * .25, y1, Z), (s * .25, y1, -Z), (s * .25, y1 + .25, 0), (s * .25, y1 + .25, 0)],)]; m.stick('gold', (-.34, y1 + .3, 0), (.34, y1 + .3, 0), .06, .05, (0, 1, 0), (1.2, 1.1, 1)); [m.stick('gold', (s * .34, y1 + .3, 0), (s * .37, y1 + .36, 0), .05, .045, (0, 0, 1), (1.2, 1.1, 1)) for s in (-1, 1)]
    m.turned('clay', (0, y0, .1), [(.045, 0), (.06, .03), (.065, .07), (.056, .07), (0, .055)], 11, tint=(1.1, 1.05, 1)); [m.tube('red_paper', [(x, y0 + .055, .1), (x * 2.2, y0 + h, .1 + x * .6)], .0025, 4, .1, (.8, .7, .6)) for x, h in ((0, .24), (.014, .2), (-.015, .22))]; [m.turned('red_paper', (s * .17, y0, .1), [(.022, 0), (.02, .1), (0, .1)], 8, tint=(.9, .85, .8)) for s in (-1, 1)]; m.turned('clay', (.0, y0, -.04), [(.05, 0), (.09, .025), (.085, .025), (0, .012)], 10, tint=(1.3, 1.3, 1.3)); [m.turned('oranges', (a, y0 + .015 + b, -.04 + c), [(0, 0), (.028, .008), (.036, .032), (.026, .058), (0, .066)], 7) for a, b, c in ((-.036, 0, .02), (.036, 0, .02), (0, 0, -.036), (0, .05, 0))]; m.tube('hemp', smooth([(-.2, y1 - .06, Z + .01), (0, y1 - .13, Z + .02), (.2, y1 - .06, Z + .01)], 2), .012, 5, .15)


THINGS = [ferry_house, fish_bracket, fish_glass, fish_scales, rope_coil, rope_thrown, fish_cart, fish_rack, tea_corner, water_jars, river_shrine]
if __name__ == '__main__': write(OUT, Ferry, THINGS)
