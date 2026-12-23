"""The lodging hall of Coffin Row where Chow is fought, to the measures of src/foes/bosses/chow.ts: stacks of three bunks for its four aisles, the hall's and the
washroom's shells, what hangs on the washroom's walls, and the curtain of a top bunk. One painted sheet of its own.

  python3 -I tools/look/catalogue/hall.py <painted> <out>    then make.mjs with hall.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, by, cross, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['board', 'post', 'blue', 'red', 'green', 'mat', 'quilt', 'bundles', 'tiles', 'hex', 'dado', 'glaze', 'pipework', 'mirror', 'shelf', 'plaster']
PARTS = {'pipe': (4, 870, 146, 914), 'glazed': (800, 560, 960, 700), 'ticking': (690, 300, 760, 360)}
Hall = kit(f'{PAINTED}/hall/mockup.png', CELLS, PARTS, ('board', 'pipe'), {'brass': (f'{PAINTED}/ruin/mockup.png', (262, 520, 506, 760)), 'wool': (f'{PAINTED}/ruin/mockup.png', (780, 850, 1010, 890))})
FOLD = lambda t: .03 + .94 * abs((t + 1) % 2 - 1)
AISLES, PITCH = (-4.8, -1.6, 1.6, 4.8), 3.2


def curtain(m, mat, x0, x1, y1, h, z, r, folds=9, deep=.012, tint=W):
    """thin cloth on a wire, folds from top to bottom; it swings a little wider below"""
    n = folds * 2; c = r.uniform(0, 6); f = lambda i, v: (x0 + (x1 - x0) * i / n + .008 * math.sin(i * 2 + c) * v, y1 - h * v - .008 * math.sin(i * 1.3 + c) * v, z + (deep if i % 2 else -deep) * (.6 + .5 * v))
    for i in range(n): s = 1 if i % 2 else -1; q = [f(i, 1), f(i + 1, 1), f(i + 1, 0), f(i, 0)]; a, b = FOLD(i / n * 2), FOLD((i + 1) / n * 2); m.quad(mat, *q, ((a, .98), (b, .98), (b, .02), (a, .02)), by(tint, .86 if s > 0 else 1), [unit((s * .35 * (-1 if e in (1, 2) else 1), 0, 1)) for e in range(4)])
def bedding(m, y, mat, side, r, D=.9):
    """a quilt thrown back over a sleeping mat, a pillow, `side` where the head lies"""
    m.quad('mat', (-.95, y, .38), (.95, y, .38), (.95, y, -.42), (-.95, y, -.42), ((.02, .98), (.98, .98), (.98, .5), (.02, .5)), (.85, .82, .75)); m.pillow('ticking', (side * .74, y, -.06), (.3, .1, .5), 2, 2.6, (.95, .93, .88), foot=False); n, k, c = 6, 3, r.uniform(0, 6)
    f = lambda u, v: (side * (.5 - 1.3 * u), y + .015 + (.09 + .05 * math.sin(u * 6 + c) + .03 * math.sin(v * 7 + u * 4)) * min(1, 5 * v, 5 * (1 - v), 6 * u + .35, 6 * (1 - u)), .34 - .7 * v)
    def nn(u, v): q = unit(cross(sub(f(u, v + .02), f(u, v - .02)), sub(f(u + .02, v), f(u - .02, v)))); return q if q[1] > 0 else by(q, -1)
    for i in range(n):
        for j in range(k): q = [(i / n, j / k), ((i + 1) / n, j / k), ((i + 1) / n, (j + 1) / k), (i / n, (j + 1) / k)]; m.quad(mat, *[f(*p) for p in q], [(FOLD(p[0] * 1.6), .97 - .94 * p[1]) for p in q], W, [nn(*p) for p in q])
def bundle(m, x, y, z, w, h, d, tint=W):
    """clothes and blankets pressed into a corner: a box that wears their picture"""
    m.outside('bundles', (x - w / 2, y, z - d / 2), (x + w / 2, y + h, z + d / 2), 'xXZ', tint); m.quad('wool', (x - w / 2, y + h, z + d / 2), (x + w / 2, y + h, z + d / 2), (x + w / 2, y + h, z - d / 2), (x - w / 2, y + h, z - d / 2), tint=by(tint, .8))
LEVEL = (.35, 1.05, 1.75)
def stack(seed, beds, cloths, things):
    """three bunks one over the other, 2 m along the aisle, .9 deep, 2.55 high, open to the aisle at +z; the top one's floor lies at 1.75 and has no curtain"""
    def make(m):
        r = random.Random(seed); dark = (.62, .58, .55)
        for s in (-1, 1):
            m.stick('post', (s * .955, 0, .405), (s * .955, 2.55, .405), .08, .08, tint=(1.05, 1, .95), skip='a')
            for y0, y1 in ((0, .85), (.85, 1.7), (1.7, 2.15)): m.quad('board', *[(s * .985, y, z) for y, z in ((y0, .37), (y0, -.44), (y1, -.44), (y1, .37))], ((.02, .98), (.98, .98), (.98, .02), (.02, .02)), dark if y0 < 1.7 else (.8, .76, .72), [(-s, 0, 0)] * 4)
        for y0, y1 in ((0, .85), (.85, 1.7), (1.7, 2.55)):
            for x0, x1 in ((-1, 0), (0, 1)): m.quad('board', (x0, y0, -.445), (x1, y0, -.445), (x1, y1, -.445), (x0, y1, -.445), ((FOLD(x0), .98), (FOLD(x1), .98), (FOLD(x1), .02), (FOLD(x0), .02)), dark)
        for i, y in enumerate(LEVEL):
            m.stick('board', (-.915, y - .03, .4), (.915, y - .03, .4), .035, .16, (0, 0, 1), (1.1, 1.05, 1), skip='ab'); m.quad('board', (-.98, y - .06, -.44), (.98, y - .06, -.44), (.98, y - .06, .38), (-.98, y - .06, .38), tint=(.4, .37, .35)); m.quad('board', (-.98, y - .005, .385), (.98, y - .005, .385), (.98, y - .005, -.44), (-.98, y - .005, -.44), tint=(.8, .75, .7))
            if beds[i]: bedding(m, y, beds[i][0], beds[i][1], r)
            if cloths[i]: mat, x0, x1 = cloths[i]; m.tube('pipe', [(-.92, y + .6, .425), (.92, y + .6, .425)], .005, 4, .5, (.7, .7, .7)); curtain(m, mat, x0, x1, y + .605, .56, .428, r, 4 + round((x1 - x0) * 4), .01)
        m.stick('board', (-.915, 2.5, .405), (.915, 2.5, .405), .035, .07, (0, 0, 1), (1.05, 1, .95), skip='ab')
        for kind, x, i in things:
            y = LEVEL[i] if i >= 0 else 0
            if kind == 'shelf': m.quad('shelf', (x - .32, y + .1, -.43), (x + .32, y + .1, -.43), (x + .32, y + .62, -.43), (x - .32, y + .62, -.43))
            if kind == 'bundle': bundle(m, x, y, -.12, .5, .42 if i >= 0 else .27, .5)
            if kind == 'under': bundle(m, x, y, .1, .62, .26, .44, (.8, .78, .76))
        for y in (.2, .52, .84, 1.16, 1.48, 1.8): m.stick('post', (.72 + .235, y, .447), (.74, y, .447), .03, .02, (0, 1, 0), (1.1, 1.05, 1), skip='a')
    make.__name__ = f'hall_bunk_{"abc"[seed - 1]}'; return make
def curtain_top(mat, seed):
    """the curtain of a top bunk, 1.9 wide, .75 high, its wire at its top"""
    def make(m): curtain(m, mat, -.95, .95, 0, .75, 0, random.Random(seed), 12, .016)
    make.__name__ = f'top_curtain_{mat}'; return make
def post_end(m):
    """the upper end of a bunk's post, .5 long, hacked and splintered where an iron went in"""
    m.stick('post', (0, -.5, 0), (0, -.13, 0), .085, .085, tint=(1.1, 1.05, 1)); m.stick('post', (-.008, -.13, 0), (-.014, 0, .004), .062, .08, tint=(1.05, 1, .95)); m.stick('board', (.028, -.13, 0), (.05, -.03, .004), .02, .07, tint=(1.7, 1.5, 1.25)); m.stick('board', (.03, -.135, .02), (.075, -.09, .03), .012, .03, tint=(1.8, 1.6, 1.3))


# ---- the shells: walls and floors seen from within ----
def wall(m, a, b, y0, y1, mat, per, tint=W, up=None):
    """a stretch of wall from a to b (x, z), its picture there and back every `per` metres; `up` its height in pictures"""
    L = math.dist(a, b); n = max(1, math.ceil(L / per - 1e-6)); k = max(1, round((y1 - y0) / (up or per))); at = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); inn = unit((-(b[1] - a[1]), 0, b[0] - a[0]))
    for i in range(n):
        for j in range(k): p, q = at(i / n), at((i + 1) / n); v0, v1 = y0 + (y1 - y0) * j / k, y0 + (y1 - y0) * (j + 1) / k; u0, u1 = FOLD(i), FOLD(i + 1); w0, w1 = ((.97, .03) if k == 1 or not j % 2 else (.03, .97)); m.quad(mat, (p[0], v0, p[1]), (q[0], v0, q[1]), (q[0], v1, q[1]), (p[0], v1, p[1]), ((u0, w0), (u1, w0), (u1, w1), (u0, w1)), tint, [inn] * 4)
def ground(m, mat, x0, x1, z0, z1, y, per, tint=W, down=False):
    n, k = math.ceil((x1 - x0) / per - 1e-6), math.ceil((z1 - z0) / per - 1e-6); s = -1 if down else 1; f = lambda i, j: (x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * j / k)
    for i in range(n):
        for j in range(k): c = [(i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j)]; m.quad(mat, *[f(*p) for p in c], [(FOLD(p[0]), FOLD(p[1])) for p in c], tint, [(0, s, 0)] * 4)
X, Z, DOOR = 6.6, 6.5, 1.6
def hall_shell(m):
    """the hall round the bunks from within, 13.2 x 13 m, 6 high: boards below, damp plaster over them, beams; the washroom's door is open at x 1.6 in +z"""
    ground(m, 'board', -X, X, -Z, Z, .004, 1.32, (.72, .68, .64)); ground(m, 'plaster', -X, X, -Z, Z, 6, 2.7, (.4, .39, .38), True)
    for a, b in (((-X, -Z), (X, -Z)), ((X, -Z), (X, Z)), ((X, Z), (DOOR + .8, Z)), ((DOOR - .8, Z), (-X, Z)), ((-X, Z), (-X, -Z))): wall(m, a, b, 0, 1.3, 'board', 1.4, (.7, .64, .6)); wall(m, a, b, 1.3, 6, 'plaster', 2.3, (.72, .7, .68), 2.35)
    wall(m, (DOOR + .8, Z), (DOOR - .8, Z), 2.2, 6, 'plaster', 1.6, (.72, .7, .68), 1.9)
    for z in (-4.3, 0, 4.3): m.stick('post', (-X, 5.8, z), (X, 5.8, z), .22, .3, (0, 0, 1), (.6, .56, .52), skip='abd', size=2)
    for z in (-4.3, 0, 4.3):
        for x in (-PITCH, 0, PITCH): m.stick('post', (x, 2.55, z), (x, 5.66, z), .14, .14, tint=(.7, .66, .62), skip='ab', size=2)
    for s in (-1, 1): m.stick('post', (DOOR + s * .84, 0, Z - .03), (DOOR + s * .84, 2.24, Z - .03), .1, .08, tint=(.95, .9, .85), skip='a')
    m.stick('post', (DOOR - .89, 2.26, Z - .03), (DOOR + .89, 2.26, Z - .03), .08, .1, (0, 0, 1), (.95, .9, .85))
def wash_shell(m):
    """the washroom from within, 6.4 x 6 m, 6 high, tiled to 2.6; its floor is empty; open to the hall in -z, 1.6 wide, 2.2 high"""
    x, z, f = 3.2, 3.0, -2.8; ground(m, 'hex', -x, x, f, z, .008, .8, (.95, .95, .95)); ground(m, 'plaster', -x, x, f, z, 6, 3.2, (.4, .4, .4), True)
    for a, b in (((-x, f), (-.8, f)), ((x, z), (-x, z)), ((x, f), (x, z)), ((-x, z), (-x, f)), ((.8, f), (x, f))): wall(m, a, b, 0, 1.0, 'dado', 1.0); wall(m, a, b, 1.0, 2.6, 'tiles', .8, (.92, .92, .9), .8); wall(m, a, b, 2.6, 6, 'plaster', 1.8, (.6, .6, .58), 1.7)
    wall(m, (-.8, f), (.8, f), 2.2, 6, 'plaster', 1.6, (.6, .6, .58), 1.9); wall(m, (-.8, -z), (-.8, f), 0, 2.2, 'plaster', 1.2, (.6, .58, .55)); wall(m, (.8, f), (.8, -z), 0, 2.2, 'plaster', 1.2, (.6, .58, .55)); ground(m, 'board', -.8, .8, -z, f, .012, 1.6, (.9, .85, .8)); ground(m, 'board', -.8, .8, -z, f, 2.2, 1.6, (.6, .55, .5), True); m.turned('pipe', (0, .009, .3), [(.13, 0), (.125, .006), (0, .004)], 10, tint=(.5, .5, .5))


# ---- on the washroom's walls: no deeper than .35, their backs at z 0 ----
def tap(m, x, y, z): m.tube('brass', smooth([(x, y, z), (x, y + .05, z + .06), (x, y + .01, z + .11)], 1), .012, 6, .3); m.stick('brass', (x - .035, y + .06, z + .03), (x + .035, y + .06, z + .03), .014, .014)
def wash_trough(m):
    """a long earthenware trough for three with taps, a pipe, a board and three blind mirrors: 2 m wide, 1.75 high, .34 deep"""
    y, h = .62, .2; m.outside('glazed', (-1, y, 0), (1, y + h, .34), 'xXZ', (.98, .97, .94)); m.quad('glazed', (-1, y, 0), (1, y, 0), (1, y, .34), (-1, y, .34), tint=(.4, .4, .4))
    for a, b, c, d in ((-1, 1, .3, .34), (-1, 1, 0, .05), (-1, -.96, .05, .3), (.96, 1, .05, .3)): m.quad('glazed', (a, y + h, d), (b, y + h, d), (b, y + h, c), (a, y + h, c), ((.1, .9), (.9, .9), (.9, .8), (.1, .8)))
    m.inside('glazed', (-.96, y + .06, .05), (.96, y + h, .3), 'xXzy', (.62, .62, .6)); m.quad('glazed', (.96, y + .06, .3), (-.96, y + .06, .3), (-.96, y + h, .3), (.96, y + h, .3), tint=(.55, .55, .53), n=[(0, 0, -1)] * 4)
    for x in (-.8, .8): m.stick('glazed', (x, 0, .17), (x, y, .17), .1, .2, tint=(.85, .84, .8), skip='ab')
    m.tube('pipe', [(-1, 1.02, .035), (1, 1.02, .035)], .018, 7, .5, ends=True); m.tube('pipe', smooth([(.35, .62, .17), (.35, .4, .17), (.35, .3, .1), (.35, .3, 0)], 1), .028, 7, .4)
    for x in (-.62, 0, .62): tap(m, x, 1.0, .04); m.stick('board', (x, 1.2, .008), (x, 1.74, .008), .42, .016, (1, 0, 0), (.9, .85, .8), skip='d'); m.quad('mirror', (x - .18, 1.23, .018), (x + .18, 1.23, .018), (x + .18, 1.71, .018), (x - .18, 1.71, .018), tint=(.8, .85, .85)); m.stick('board', (x - .2, 1.15, .06), (x + .2, 1.15, .06), .1, .018, (0, 0, 1))
def wash_pipes(m):
    """pipes for four showers down a wall, 2 m wide, 2.6 high, .3 deep, one of them bent"""
    for y in (.95, 1.12): m.tube('pipe', [(-1, y, .05), (1, y, .05)], .024, 7, .5, ends=True)
    for i, x in enumerate((-.75, -.25, .25, .75)):
        b = .05 if i == 2 else 0; m.tube('pipe', smooth([(x, .95, .05), (x + b, 1.6, .05 + b), (x, 2.15, .05), (x + b, 2.28, .12), (x + b * 2, 2.24, .24)], 1), .015, 6, .4); m.turned('brass', (x + b * 2, 2.17, .245), [(.0, 0), (.055, 0), (.05, .02), (.015, .06)], 9); m.turned('brass', (x, 1.04, .075), [(.03, 0), (.034, .02), (.02, .03), (0, .03)], 7, 'z')
    m.stick('board', (-.98, .8, .06), (.98, .8, .06), .12, .025, (0, 0, 1), (.9, .86, .8)); m.quad('wool', (.1, .5, .125), (.45, .5, .125), (.45, .82, .125), (.1, .82, .125), ((.02, .98), (.5, .98), (.5, .02), (.02, .02)), (1.1, 1.1, 1.1))


THINGS = [stack(1, (('quilt', 1), None, ('wool', -1)), (('blue', -.9, -.1), ('green', -.9, .75), None), (('under', -.4, -1), ('shelf', -.5, 2), ('bundle', -.6, 1), ('shelf', .3, 0))),
          stack(2, (None, ('quilt', -1), ('quilt', 1)), (('red', -.85, .9), ('blue', .35, .9), None), (('under', .35, -1), ('under', -.45, -1), ('shelf', .3, 1), ('bundle', -.7, 2))),
          stack(3, (('wool', -1), ('wool', 1), None), (None, ('red', -.9, -.35), None), (('bundle', .68, 0), ('shelf', -.2, 0), ('shelf', -.1, 1), ('bundle', .65, 2), ('shelf', -.35, 2), ('under', 0, -1))),
          curtain_top('blue', 1), curtain_top('red', 2), curtain_top('green', 3), post_end, hall_shell, wash_shell, wash_trough, wash_pipes]
if __name__ == '__main__': write(OUT, Hall, THINGS)
