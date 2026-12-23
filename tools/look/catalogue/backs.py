"""For every district: what one sees past the edge. Waste ground with relief, banks that hide the foot of a block, weeds, roofs and parapets, tanks,
tarpaulins, and backs of houses in panels of 4 by 3.5 m that stand side by side and on top of each other. All of it is large, cheap and meant for 8 m and
more. It wears one painted sheet of its own.

  python3 -I tools/look/catalogue/backs.py <painted> <out>    then make.mjs with backs.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bunks import Bunk, FOLD, UP
from ward import cell, smooth
from village import add, by, cross, sub, unit, W
PAINTED, OUT = sys.argv[1:3]
OWN = Image.open(f'{PAINTED}/backs/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
CELLS = ['rusty', 'green', 'streaks', 'fallen', 'rubble', 'earth', 'weeds', 'felt', 'stripes', 'waxed', 'riveted', 'windows', 'blocks', 'pipes', 'blades', 'nailed']


class Backs(Bunk):
    def save(self, path):
        for q in self.parts.values(): q[0][:] = [(x, max(y, -.05), z) for x, y, z in q[0]]
        own = {'g_' + m: cell(OWN, CELLS, m) for m in self.parts if m in CELLS}
        self.parts = {('g_' + m if m in CELLS else m): q for m, q in self.parts.items()}; self.pictures = {}; self.save_with(path, own)


# ---- helpers ----
def wall(m, mat, x0, x1, y0, y1, z, per=2.0, high=None, tint=W, back=False):
    """an upright piece, its picture `per` metres wide and `high` metres high (the whole height if not said), there and back"""
    n = max(1, round((x1 - x0) / per)); k = max(1, round((y1 - y0) / high)) if high else 1
    for i in range(n):
        for j in range(k):
            a, b, c, d = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * j / k, y0 + (y1 - y0) * (j + 1) / k; u = (.02, .98) if i % 2 == 0 else (.98, .02); v = (.98, .02) if j % 2 == 0 else (.02, .98); q = [(a, c, z), (b, c, z), (b, d, z), (a, d, z)]; uv = [(u[0], v[0]), (u[1], v[0]), (u[1], v[1]), (u[0], v[1])]
            if back: q, uv = [q[1], q[0], q[3], q[2]], [uv[1], uv[0], uv[3], uv[2]]
            m.quad(mat, *q, uv, tint)
def field(m, mat, f, nx, nz, sx, sz, per=1.5, tint=lambda x, z: W):
    """ground: `f` gives the height"""
    P = lambda i, j: (lambda x, z: (x, f(x, z), z))((i / nx - .5) * sx, (j / nz - .5) * sz); e = .1; N = lambda x, z: unit((f(x - e, z) - f(x + e, z), 2 * e, f(x, z - e) - f(x, z + e)))
    for i in range(nx):
        for j in range(nz):
            c = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)]
            m.quad(mat, *c, [(FOLD((x + sx / 2) / per), FOLD((z + sz / 2) / per)) for x, _, z in c], tint(c[0][0], c[2][2]), [N(x, z) for x, _, z in c])
def lumpy(seed, size, n=5):
    """a slow noise, -1 to 1"""
    r = random.Random(seed); w = [(r.uniform(.6, 2.2) / size, r.uniform(0, math.tau), r.uniform(0, math.tau)) for _ in range(n)]; return lambda x, z: sum(math.sin((x * math.cos(a) + z * math.sin(a)) * k * math.tau + p) for k, a, p in w) / n * 1.4
def patch(R, seed):
    """how far in a point lies from a ragged round edge: 1 in the middle, 0 at the edge; and that edge"""
    r = random.Random(seed); w = [(k, r.uniform(.03, .08), r.uniform(0, math.tau)) for k in (2, 3, 5, 9)]; edge = lambda a: R * (.84 + sum(q * math.sin(k * a + p) for k, q, p in w))
    return (lambda x, z: max(0, 1 - math.hypot(x, z) / edge(math.atan2(z, x)))), edge
def round_field(m, mat, f, edge, n, size, per):
    """ground on a square grid, whose outermost points are drawn in to a ragged edge: no steps, and the picture never folds within a square"""
    def P(i, j):
        x, z = (i / n - .5) * size, (j / n - .5) * size; d = math.hypot(x, z); e = edge(math.atan2(z, x)); k = e / d if d > e else 1; return (x * k, f(x * k, z * k) if k == 1 else -.05, z * k), (FOLD(i * size / n / per), FOLD(j * size / n / per)), d < e
    e = .1; N = lambda x, z: unit((f(x - e, z) - f(x + e, z), 2 * e, f(x, z - e) - f(x, z + e)))
    for i in range(n):
        for j in range(n):
            c = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)]
            if any(q[2] for q in c): m.quad(mat, *[q[0] for q in c], [q[1] for q in c], W, [N(q[0][0], q[0][2]) for q in c])
def lump(m, r, at, s, mat='streaks', tint=W):
    """a broken piece of wall"""
    a, l = r.uniform(0, math.tau), r.uniform(-.35, .35); d = (math.cos(a) * s, l * s, math.sin(a) * s); m.stick(mat, sub(at, by(d, .5)), add(at, by(d, .5)), s * r.uniform(.5, .8), s * r.uniform(.25, .5), unit((r.uniform(-.4, .4), 1, r.uniform(-.4, .4))), tint, size=1.6)
def spikes(m, r, at, n, high, wide=.02, lean=.45, tint=(1.7, 1.7, 1.5)):
    """a tuft of grass: twice `n` narrow blades that bend outwards"""
    for i in range(n * 2):
        a = i / n * math.pi + r.uniform(-.5, .5); h = high * r.uniform(.45, 1); c, s = math.cos(a), math.sin(a); w = wide * r.uniform(.8, 1.4) * (1 + high * .5); q = r.uniform(.01, .09); o = add(at, (c * q, -.03, s * q)); e = h * lean * r.uniform(.3, 1.5); t = add(o, (c * e, h, s * e)); side = (s * w, 0, -c * w); u = r.uniform(.03, .85); k = r.uniform(.75, 1.2)
        mid = add(o, (c * e * .35, h * .6, s * e * .35)); N = [unit((c * .8, .55, s * .8))] * 4; m.quad('blades', sub(o, side), add(o, side), add(mid, by(side, .8)), sub(mid, by(side, .8)), ((u, .5), (u + .1, .5), (u + .1, .3), (u, .3)), by(tint, k * 1.15), N); m.quad('blades', sub(mid, by(side, .8)), add(mid, by(side, .8)), add(t, by(side, .1)), sub(t, by(side, .1)), ((u, .3), (u + .1, .3), (u + .06, .04), (u + .04, .04)), by(tint, k * 1.1), N)
def pipe(m, x, y0, y1, z, r=.06, tint=W, foot=True):
    m.tube('riveted', [(x, y0, z), (x, y1, z)], r, 7, 1.0, tint, ends=True); [m.tube('riveted', [(x, y, z), (x, y + .09, z)], r * 1.35, 7, .5, by(tint, .85), ends=True) for y in [y0 + .25 + i * 1.6 for i in range(int((y1 - y0 - .2) / 1.6) + 1)]]
    if foot: m.tube('riveted', smooth([(x, y0 + .02, z), (x, y0 - .1, z + .03), (x, y0 - .14, z + .16)], 2), r, 7, .6, tint, ends=True)


# ---- ground: sink it 6 cm in, or its edge shows ----
def ground_rubble(m):
    """waste ground full of rubble, 6 m across, .8 high in its middle"""
    (I, edge), n, r = patch(3, 3), lumpy(3, 3), random.Random(3); f = lambda x, z: min(1, I(x, z) * 3.2) * (.32 + .16 * n(x, z) + .3 * I(x, z)); round_field(m, 'rubble', f, edge, 12, 6, 1.5)
    for i in range(16): a, q = r.uniform(0, math.tau), r.uniform(.3, 2.3); x, z = math.cos(a) * q, math.sin(a) * q; lump(m, r, (x, f(x, z) + .05, z), r.uniform(.25, .75), r.choice(('streaks', 'fallen', 'streaks')))
    for i in range(5): a, q = r.uniform(0, math.tau), r.uniform(.4, 1.8); x, z = math.cos(a) * q, math.sin(a) * q; m.tube('pipes', smooth([(x, f(x, z) - .05, z), (x + .1, f(x, z) + .4, z + .05), (x + r.uniform(-.5, .5), f(x, z) + .65, z + r.uniform(-.5, .5))], 2), .016, 4, .8, ends=True)
    for i in range(6): a = r.uniform(0, math.tau); x, z = math.cos(a) * 2.1, math.sin(a) * 2.1; spikes(m, r, (x, f(x, z), z), 6, .5)
def ground_earth(m):
    """trodden earth and gravel with weeds at its rim, 6 m across, .3 high"""
    (I, edge), n, r = patch(3, 7), lumpy(8, 3.5), random.Random(7); f = lambda x, z: min(1, I(x, z) * 4) * (.16 + .1 * n(x, z)); round_field(m, 'earth', f, edge, 12, 6, 1.5)
    for i in range(13): a = i / 13 * math.tau + r.uniform(-.15, .15); q = r.uniform(1.6, 2.4); x, z = math.cos(a) * q, math.sin(a) * q; spikes(m, r, (x, f(x, z), z), 7, r.uniform(.35, .8))
    for i in range(4): a, q = r.uniform(0, math.tau), r.uniform(.4, 1.8); x, z = math.cos(a) * q, math.sin(a) * q; lump(m, r, (x, f(x, z) + .03, z), r.uniform(.2, .4))
def ground_weeds(m):
    """a patch grown over, 5 m across, .5 high, tall grass standing out of it"""
    (I, edge), n, r = patch(2.5, 11), lumpy(12, 2.4), random.Random(11); f = lambda x, z: min(1, I(x, z) * 3) * (.3 + .16 * n(x, z)); round_field(m, 'weeds', f, edge, 10, 5, 1.0)
    for i in range(20): a, q = r.uniform(0, math.tau), r.uniform(.2, 2.1); x, z = math.cos(a) * q, math.sin(a) * q; spikes(m, r, (x, f(x, z), z), 7, r.uniform(.4, 1.0))
def bank(m, mat, seed, high, grown):
    """it lies against a wall at z 0 and runs out to z 3, 6 m wide: it hides where a block meets the ground"""
    n, r = lumpy(seed, 3), random.Random(seed); f = lambda x, z: max(0, (1 - (z + 1.5) / 3 / (.8 + .16 * n(x, 5)))) ** 1.25 * high * (.82 + .22 * n(x, z)) * min(1, (3.05 - abs(x)) * 1.3); g = lambda x, z: f(x, z); field(m, mat, g, 12, 6, 6, 3, 1.5)
    for i in range(12): x, z = r.uniform(-2.5, 2.5), r.uniform(-1.3, .8); y = f(x, z); (spikes(m, r, (x, y, z), 7, r.uniform(.4, .95)) if grown or i % 3 == 0 else lump(m, r, (x, y + .05, z), r.uniform(.25, .7), r.choice(('streaks', 'fallen'))))
def bank_rubble(m): bank(m, 'rubble', 21, 1.7, False)
def bank_weeds(m): bank(m, 'weeds', 24, 1.3, True)
def weed_row(m):
    """weeds along the foot of a wall, 3 m long, .9 high"""
    r = random.Random(31); [spikes(m, r, (-1.4 + i * .28 + r.uniform(-.08, .08), 0, .1 + r.uniform(0, .18)), 7, r.uniform(.3, .9)) for i in range(11)]
def weed_tuft(m):
    """one tuft, .9 high"""
    r = random.Random(33); spikes(m, r, (0, 0, 0), 14, .95); spikes(m, r, (.14, 0, .08), 8, .55, .02, .8)


# ---- the top of a block ----
def roof_felt(m):
    """a piece of flat roof, 4 by 4 m, .05 thick, its tar strips and patches on it; lay them side by side"""
    r = random.Random(41); field(m, 'felt', lambda x, z: .05, 4, 4, 4, 4, 2.0); m.outside('felt', (-2, 0, -2), (2, .05, 2), 'xXzZ', (.7, .7, .7)); [m.stick('felt', (-2, .056, z), (2, .056, z), .22, .014, (0, 0, 1), (.65, .65, .65), skip='ab') for z in (-1, 1)]
    m.slab('rusty', (.5, .05, -.7), (1.5, .075, .35), tint=(.85, .85, .85)); m.tube('riveted', [(-1.3, .05, .9), (-1.3, .6, .9)], .06, 7, .8, ends=True); m.turned('riveted', (-1.3, .6, .9), [(.12, 0), (.03, .1), (0, .11)], 8); [lump(m, r, (r.uniform(-1.6, 1.6), .1, r.uniform(-1.6, 1.6)), .2, 'fallen') for _ in range(4)]
def parapet(m):
    """the edge of a roof, 4 m long, .95 high, .28 thick, a capped wall with a mouth for the rain; its outside looks to +z"""
    wall(m, 'streaks', -2, 2, 0, .86, .12, 2, tint=(.95, .95, .95)); wall(m, 'streaks', -2, 2, 0, .86, -.12, 2, tint=(.85, .85, .85), back=True); m.outside('streaks', (-2, 0, -.12), (2, .86, .12), 'xX', (.8, .8, .8)); m.stick('blocks', (-2, .905, 0), (2, .905, 0), .34, .09, (0, 0, 1), (1.05, 1.05, 1.05), size=2)
    m.slab('riveted', (.9, .06, .12), (1.2, .2, .34)); m.quad('blocks', (.93, -.02, .345), (1.17, -.02, .345), (1.17, .17, .345), (.93, .17, .345), tint=(.05, .05, .05)); m.stick('weeds', (-1.5, .86, .14), (-.7, .83, .15), .2, .05, (0, 1, 0))
def tin_roof(m):
    """a pitched roof of patched iron sheets, 4.4 by 3 m, .9 high at its back: over anything bare"""
    for i in range(4):
        x0, x1 = -2.2 + i * 1.1 - (.04 if i else 0), -2.2 + (i + 1) * 1.1; mat = ('rusty', 'green', 'rusty', 'rusty')[i]; k = (1, 1, .85, 1.1)[i]; y = .03 * (i % 2)
        for a, b in ((-1.5, 0), (0, 1.5)): h = lambda z: .9 - (z + 1.5) / 3 * .75; q = [(x0, h(b) + y, b), (x1, h(b) + y, b), (x1, h(a) + y, a), (x0, h(a) + y, a)]; m.quad(mat, *q, UP if a < 0 else ((.02, .02), (.98, .02), (.98, .98), (.02, .98)), (k,) * 3); m.quad(mat, *[add(p, (0, -.025, 0)) for p in (q[1], q[0], q[3], q[2])], tint=(.35, .35, .35))
    for z, h in ((-1.42, .82), (0, .47), (1.4, .12)): m.stick('nailed', (-2.2, h, z), (2.2, h, z), .08, .07, tint=(.7, .7, .7))
    m.quad('green', (-1.4, .56, .35), (-.5, .56, .35), (-.55, .8, -.62), (-1.35, .8, -.62), tint=(1.05, 1.05, 1.05)); r = random.Random(5); [lump(m, r, (x, .97 - (z + 1.5) / 3 * .75, z), .28, 'blocks') for x, z in ((-1.9, .9), (.2, 1.1), (1.7, .4), (1.2, -1.1), (-.2, -.8))]
def shack(m):
    """a hut of sheets and boards on a roof or on waste ground, 3 by 2.4 m, 2.5 high, its door shut"""
    X, Z, H = 1.5, 1.2, 2.1; wall(m, 'nailed', -X, X, 0, H, Z, 1.5); wall(m, 'rusty', -X, X, 0, H, -Z, 1.5, back=True)
    for s in (-1, 1): a, b = ((s * X, 0, Z), (s * X, 0, -Z)) if s > 0 else ((s * X, 0, -Z), (s * X, 0, Z)); up = lambda p: (p[0], H + .35 * (-p[2] / Z + 1) / 2, p[2]); m.quad('green' if s > 0 else 'rusty', a, b, up(b), up(a), tint=(.95, .95, .95))
    m.quad('rusty', (X, H, -Z), (-X, H, -Z), (-X, H + .35, -Z), (X, H + .35, -Z), ((.02, .3), (.98, .3), (.98, .02), (.02, .02)))
    q = [(-X - .2, H - .04, Z + .3), (X + .2, H - .04, Z + .3), (X + .2, H + .44, -Z - .2), (-X - .2, H + .44, -Z - .2)]; m.quad('rusty', *q, tint=(1.05, 1.05, 1.05)); m.quad('rusty', *[add(p, (0, -.03, 0)) for p in (q[1], q[0], q[3], q[2])], tint=(.3, .3, .3)); m.slab('green', (-.95, .02, Z), (-.1, 1.85, Z + .04), tint=(.85, .85, .85)); m.slab('nailed', (.35, 1.0, Z), (1.15, 1.65, Z + .03), tint=(.5, .5, .5)); [m.stick('pipes', (x, 1.0, Z + .05), (x, 1.65, Z + .05), .02, .02) for x in (.5, .75, 1.0)]
    r = random.Random(6); [lump(m, r, (x, H + .24 + z * -.17, z), .26, 'blocks') for x, z in ((-1.2, .6), (1.1, .8), (.2, -.7))]


# ---- water, cloth ----
def tank_tower(m):
    """a round tank on an iron frame, 2 m across, 3.8 high, with its pipe"""
    m.turned('riveted', (0, 1.5, 0), [(0, 0), (.95, 0), (1, .03), (1, 1.95), (.95, 2.0), (.2, 2.25), (0, 2.27)], 14, rep=2); [m.turned('riveted', (0, y, 0), [(1.0, 0), (1.03, .02), (1.03, .07), (1.0, .09)], 14, tint=(.75, .7, .7)) for y in (1.6, 2.4, 3.3)]
    for s in (-1, 1):
        for t in (-1, 1): m.stick('pipes', (s * .75, 0, t * .75), (s * .68, 1.5, t * .68), .1, .1, tint=(.85, .85, .85))
        m.stick('pipes', (s * .74, .15, -.72), (s * .7, 1.4, .68), .05, .05); m.stick('pipes', (-.72, .15, s * .74), (.68, 1.4, s * .7), .05, .05); m.stick('pipes', (-.95, 1.45, s * .68), (.95, 1.45, s * .68), .1, .12)
    m.tube('riveted', smooth([(.5, 1.5, .5), (.55, 1.0, .75), (.6, .1, .8)], 2), .05, 6, ends=True); m.stick('weeds', (-.4, 1.52, .98), (.1, 1.5, 1.0), .3, .04, (0, 1, 0))
def tank_box(m):
    """a square tank on blocks, 1.8 by 1.4 m, 1.6 high, its lid tied down"""
    m.outside('riveted', (-.9, .25, -.7), (.9, 1.5, .7), 'xXzZ'); m.quad('rusty', (-.95, 1.55, .75), (.95, 1.55, .75), (.95, 1.55, -.75), (-.95, 1.55, -.75), tint=(.95, .95, .95)); m.outside('rusty', (-.95, 1.5, -.75), (.95, 1.55, .75), 'xXzZ', (.7, .7, .7)); [m.slab('blocks', (x - .15, 0, -.65), (x + .15, .25, .65)) for x in (-.65, 0, .65)]; pipe(m, .98, .1, 1.3, .45, .045, foot=False); r = random.Random(4); lump(m, r, (.2, 1.6, 0), .3, 'blocks')
def tarp_lean(m):
    """a striped tarpaulin on poles against a wall at its back, 4 m wide, 2.5 deep, 2.6 high; it sags with rain"""
    f = lambda u, v: (-2 + 4 * u, 2.55 - .75 * v - .22 * math.sin(math.pi * u * 2) ** 2 * math.sin(math.pi * v) - .05 * math.sin(math.pi * v), -1.25 + 2.5 * v); n, k = 8, 3
    for i in range(n):
        for j in range(k): c = [(i / n, (j + 1) / k), ((i + 1) / n, (j + 1) / k), ((i + 1) / n, j / k), (i / n, j / k)]; g = lambda u, v: unit(cross(sub(f(u, v + .02), f(u, v - .02)), sub(f(u + .02, v), f(u - .02, v)))); m.quad('stripes', *[f(*q) for q in c], [(FOLD(u * 2), .02 + .96 * v) for u, v in c], W, [g(*q) for q in c])
    for x in (-1.95, 0, 1.95): m.tube('nailed', [(x, 0, 1.2), (x, 1.85, 1.2)], .035, 6, .8, ends=True)
    for i in range(n): a, b = f(i / n, 1), f((i + 1) / n, 1); m.quad('stripes', add(a, (0, -.2, .01)), add(b, (0, -.2 - .03 * (i % 2), .01)), b, a, ((FOLD(i / 4), .98), (FOLD((i + 1) / 4), .98), (FOLD((i + 1) / 4), .85), (FOLD(i / 4), .85)), (.9, .9, .9))
def tarp_heap(m):
    """something large under a green tarpaulin, tied with rope, 3 by 2 m, 1.4 high"""
    n = lumpy(17, 1.6); s = lambda x, z: (1 - min(1, abs(x) / 1.5) ** 5) * (1 - min(1, abs(z)) ** 5); f = lambda x, z: 1.35 * s(x, z) ** .55 * (.86 + .15 * n(x, z)) * (1 - .22 * (x > .3)); field(m, 'waxed', f, 12, 8, 3, 2, 1.5); [m.tube('rope', [(x, f(x, z) + .02, z) for z in (-1, -.85, -.5, 0, .5, .85, 1)], .02, 4, .3) for x in (-.9, 0, .85)]
    r = random.Random(8); [lump(m, r, (x, .08, z), .28, 'blocks') for x, z in ((-1.4, 1.0), (.1, 1.08), (1.4, .95), (1.55, -.4))]


# ---- backs: panels 4 m wide and 3.5 high, their back on a wall ----
def back_windows(m):
    """a poor house from behind: tiled wall, barred windows, a drain, an air conditioner, a cable"""
    for i in range(2): a = -2 + i * 2; m.quad('windows', (a, .1, .06), (a + 2, .1, .06), (a + 2, 3.5, .06), (a, 3.5, .06), UP if i == 0 else ((.98, .98), (.02, .98), (.02, .02), (.98, .02)), (1, 1, 1) if i == 0 else (.88, .88, .88))
    m.outside('windows', (-2, 0, 0), (2, 3.5, .06), 'xX', (.6, .6, .6)); m.stick('blocks', (-2, .05, .08), (2, .05, .08), .1, .16, (0, 1, 0), size=2); pipe(m, 0, .25, 3.5, .13, .06); m.slab('riveted', (.55, .5, .06), (1.25, 1.0, .42), tint=(1.2, 1.2, 1.15)); m.quad('blocks', (.6, .55, .425), (1.0, .55, .425), (1.0, .95, .425), (.6, .95, .425), tint=(.12, .12, .12)); m.stick('rusty', (-1.8, 2.75, .32), (-.25, 2.75, .32), .55, .02, unit((0, -.45, 1)), (.9, .9, .9)); m.tube('pipes', smooth([(-2, 3.2, .1), (-1, 3.05, .12), (.1, 3.2, .12), (1, 3.02, .12), (2, 3.2, .1)], 2), .014, 4)
def back_brick(m):
    """bricks with the plaster gone, two pipes, a small shut hatch"""
    wall(m, 'fallen', -2, 2, 0, 3.5, .06, 2, 1.75); m.outside('fallen', (-2, 0, 0), (2, 3.5, .06), 'xX', (.6, .6, .6)); pipe(m, -1.5, .3, 3.5, .13, .07); pipe(m, -1.25, .3, 3.5, .12, .045, foot=False); m.tube('riveted', smooth([(-1.25, 1.9, .12), (.2, 1.85, .12), (1.98, 1.8, .12)], 1), .045, 6, 1); m.slab('rusty', (.55, .35, .06), (1.35, 1.35, .11), tint=(.85, .85, .85)); m.stick('blocks', (.45, .3, .1), (1.45, .3, .1), .1, .14, (0, 1, 0)); m.slab('riveted', (.6, 2.35, .06), (1.2, 2.75, .3)); r = random.Random(3); spikes(m, r, (1.7, 0, .15), 6, .6)
def back_concrete(m):
    """bare concrete with rain streaks, ledges at the floors, a mouth that has dripped for years"""
    wall(m, 'streaks', -2, 2, 0, 3.5, .06, 2, tint=(1, 1, 1)); m.outside('streaks', (-2, 0, 0), (2, 3.5, .06), 'xX', (.6, .6, .6)); m.stick('streaks', (-2, 3.42, .13), (2, 3.42, .13), .16, .16, (0, 1, 0), (.85, .85, .85), size=2); m.tube('riveted', [(.9, 2.2, .05), (.9, 2.2, .34)], .09, 8, .5, ends=True); m.stick('weeds', (.9, 2.1, .075), (.93, .6, .07), .26, .02, (1, 0, 0), (.75, .8, .7), skip='ab'); m.slab('blocks', (-1.3, 1.2, .06), (-.5, 1.75, .09), tint=(.35, .35, .35)); [m.stick('pipes', (x, 1.2, .1), (x, 1.75, .1), .02, .02) for x in (-1.15, -.9, -.65)]; pipe(m, .02, .3, 3.5, .13, .075); pipe(m, .24, .3, 3.5, .12, .045, foot=False)
def back_sheets(m):
    """a wall patched with iron sheets and boards, over two floors, a stair of light between them"""
    for i, (mat, k) in enumerate((('rusty', 1), ('green', 1), ('nailed', 1), ('rusty', .85))): m.outside(mat, (-2 + i, 0, 0), (-1 + i, 1.8, .06 + .03 * (i % 2)), 'xXZ', (k,) * 3)
    for i, (mat, k) in enumerate((('nailed', .9), ('rusty', 1.05), ('green', .9))): m.outside(mat, (-2 + i * 4 / 3, 1.75, 0), (-2 + (i + 1) * 4 / 3, 3.5, .08 + .03 * (i % 2)), 'xXZy', (k,) * 3)
    m.stick('nailed', (-2, 1.78, .14), (2, 1.78, .14), .1, .06, (0, 1, 0), (.7, .7, .7)); m.slab('rusty', (.75, 2.3, .1), (1.6, 3.0, .15), tint=(1.1, 1.1, 1.1)); m.stick('rusty', (-1.75, 2.95, .4), (-.75, 2.95, .4), .6, .02, unit((0, -.4, 1)), (.8, .8, .8)); m.slab('blocks', (-1.65, 2.15, .08), (-.85, 2.8, .095), tint=(.2, .2, .2))
def retaining_wall(m):
    """wet blocks that hold a slope, 4 m wide, 3.5 high, leaning back; a drain mouth low down"""
    lean = lambda y: .42 - .3 * y / 3.5
    for i in range(2):
        for j in range(2): a, b, c, d = -2 + i * 2, i * 2, j * 1.75, (j + 1) * 1.75; u = (.02, .98) if i == 0 else (.98, .02); v = (.98, .02) if j == 0 else (.02, .98); m.quad('blocks', (a, c, lean(c)), (b, c, lean(c)), (b, d, lean(d)), (a, d, lean(d)), ((u[0], v[0]), (u[1], v[0]), (u[1], v[1]), (u[0], v[1])))
    for s in (-1, 1): q = [(s * 2, 0, lean(0)), (s * 2, 0, 0), (s * 2, 3.5, 0), (s * 2, 3.5, lean(3.5))]; m.quad('blocks', *(q if s > 0 else [q[1], q[0], q[3], q[2]]), tint=(.7, .7, .7))
    m.stick('streaks', (-2, 3.56, .1), (2, 3.56, .1), .34, .12, (0, 0, 1), size=2); drain(m, .8, .75, lean(.75) + .02, .34); r = random.Random(9); m.quad('weeds', (-.34, 1.3, lean(1.3) + .03), (.22, 1.15, lean(1.15) + .03), (.42, 3.55, lean(3.5) + .05), (-.5, 3.55, lean(3.5) + .05), ((.2, .98), (.6, .98), (.7, .02), (.1, .02)), (.8, .85, .75)); [spikes(m, r, (x, y, lean(y) + .02), 6, .45, .02, .9) for x, y in ((-1.4, 2.2), (-.3, 1.2), (1.6, 2.8), (-1.7, .1), (-.9, .05))]
def drain(m, x, y, z, R):
    m.turned('streaks', (x, y, z), [(R * 1.3, -.05), (R * 1.3, .14), (R, .16), (R, .0)], 14, 'z', (.9, .9, .9)); m.turned('blocks', (x, y, z), [(R, .03), (0, .03)], 14, 'z', (.05, .05, .05)); m.quad('weeds', (x - R * .7, 0, z + .2), (x + R * .7, 0, z + .2), (x + R * .5, y - R * .95, z + .17), (x - R * .5, y - R * .95, z + .17), tint=(.55, .6, .5))
def drain_mouth(m):
    """a drain that comes out of a wall or a bank, 2.2 m wide, 1.8 high, bars before it, slime below"""
    m.outside('streaks', (-1.1, 0, 0), (1.1, 1.8, .3), 'xXZY'); drain(m, 0, 1.0, .3, .62); [m.stick('pipes', (x, 1.0 - math.sqrt(max(0, .36 - x * x)), .44), (x, 1.0 + math.sqrt(max(0, .36 - x * x)), .44), .03, .03) for x in (-.4, -.2, 0, .2, .4)]; r = random.Random(2); [spikes(m, r, (x, 0, .4), 6, .5) for x in (-.95, .9)]
def sheet_fence(m):
    """a fence of iron sheets and boards, 4 m long, 2.2 high: where one must not look or go"""
    for i in range(5): x = -2 + i * .8; mat = ('rusty', 'green', 'rusty', 'nailed', 'green')[i]; h = (2.1, 2.2, 1.95, 2.05, 2.15)[i]; z = .02 * (i % 2); k = (1, .95, .85, 1, 1.05)[i]; m.quad(mat, (x, 0, z + .03), (x + .82, 0, z + .03), (x + .82, h, z + .03), (x, h, z + .03), ((.02, .98), (.75, .98), (.75, .02), (.02, .02)), (k,) * 3); m.quad(mat, (x + .82, 0, z - .01), (x, 0, z - .01), (x, h, z - .01), (x + .82, h, z - .01), ((.75, .98), (.02, .98), (.02, .02), (.75, .02)), (k * .8,) * 3)
    for y in (.5, 1.65): m.stick('nailed', (-2, y, -.05), (2, y, -.05), .09, .06, (0, 1, 0), (.75, .75, .75))
    for x in (-1.9, 0, 1.9): m.stick('nailed', (x, 0, -.12), (x, 2.0, -.12), .09, .09, tint=(.7, .7, .7))
def pipe_run(m):
    """three pipes on blocks along the ground or a roof, 4 m long, .5 high"""
    for z, r, y in ((-.28, .13, .32), (.05, .1, .29), (.3, .06, .25)): m.tube('riveted', [(-2, y, z), (0, y, z), (2, y, z)], r, 8, 2.0, ends=True); [m.tube('riveted', [(x, y, z), (x + .09, y, z)], r * 1.3, 8, .5, (.8, .75, .75), ends=True) for x in (-1.9, 0, 1.8)]
    [m.slab('blocks', (x - .12, 0, -.45), (x + .12, .19, .42)) for x in (-1.4, .1, 1.4)]


THINGS = [ground_rubble, ground_earth, ground_weeds, bank_rubble, bank_weeds, weed_row, weed_tuft, roof_felt, parapet, tin_roof, shack, tank_tower, tank_box, tarp_lean, tarp_heap, back_windows, back_brick, back_concrete, back_sheets, retaining_wall, drain_mouth, sheet_fence, pipe_run]
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in THINGS:
        m = Backs(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); Q = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:16}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)), [round((max(p[k] for p in Q) + min(p[k] for p in Q)) / 2 if k != 1 else min(p[1] for p in Q), 3) for k in range(3)])
