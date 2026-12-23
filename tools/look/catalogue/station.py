"""What hangs on the piers and walls of the First Station: the coats of those who eat there, and what is left of the power house. Piers are 3.6 m wide and
stand by the dozen, so pieces are flat (.35 m at most at eye height) and the coat rail comes in two versions. One painted sheet of its own.

  python3 -I tools/look/catalogue/station.py <painted> <out>    then make.mjs with station.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bunks import Bunk, FOLD, UP
from ward import cell, smooth
from village import add, by, cross, sub, unit, W
from foundry import chain, hoop, rivets
import village
PAINTED, OUT = sys.argv[1:3]
OWN = Image.open(f'{PAINTED}/station/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
CELLS = ['navy', 'oilskin', 'wool', 'satchel', 'dial', 'porcelain', 'iron', 'tiles', 'locker', 'keys', 'cables', 'copper', 'banner', 'cream', 'basket', 'cover']
# plain parts of the same cells: sleeves, pipes, the backs of things
PARTS = {'navysleeve': (12, 20, 105, 165), 'oilsleeve': (268, 20, 370, 145), 'woolsleeve': (524, 40, 630, 240), 'canvasbag': (850, 120, 945, 235), 'paint': (530, 292, 700, 476), 'steelgrey': (185, 590, 222, 700), 'board': (262, 520, 286, 760), 'enamel': (280, 800, 470, 980)}
village.ACROSS.add('cables')
TAU = math.tau


class Station(Bunk):
    def save(self, path):
        calm = lambda m, p: Image.blend(Image.new('RGB', p.size, p.resize((1, 1), Image.BOX).getpixel((0, 0))), p, .5) if m == 'tiles' else p  # or its stains come again on every square
        own = {'s_' + m: calm(m, cell(OWN, CELLS, m)) if m in CELLS else OWN.crop(PARTS[m]).resize((256, 256), Image.LANCZOS) for m in self.parts if m in CELLS or m in PARTS}
        self.parts = {('s_' + m if m in CELLS or m in PARTS else m): q for m, q in self.parts.items()}; self.pictures = {}; self.save_with(path, own)


# ---- what hangs on hooks; `x` along the wall, `y` the hook's height, `z` the wall ----
def hook(m, x, y, z=.03): m.tube('paint', smooth([(x, y + .03, z), (x, y - .01, z + .06), (x, y + .025, z + .1)], 2), .008, 5, .3, (.6, .6, .6), ends=True)
def coat(m, x, y, mat, long=1.0, wide=.25, seed=1, sleeves=True, tint=(1.1, 1.1, 1.1)):
    """by its collar on a hook: narrow at the top, folds that grow downwards, sleeves hanging at its sides"""
    r = random.Random(seed); p1, p2 = r.uniform(0, TAU), r.uniform(0, TAU); sway = r.uniform(-.03, .03); n, k = 10, 8; line = [(0, .3), (.05, .42), (.12, .82), (.2, .95), (.45, .97), (.75, 1.04), (.9, 1.1), (.97, 1.12), (1, 1.12)]
    def w(v): i = max(q for q in range(len(line) - 1) if line[q][0] <= v); (a, b), (c, d) = line[i], line[i + 1]; return wide * (b + (d - b) * (v - a) / (c - a))
    def f(u, v): e = max(0, 1 - abs(u) ** 2.4); return (x + u * w(v) + sway * v, y - .02 - v * long + .012 * math.sin(u * 5 + p1) * v, .035 + e * (.055 + .09 * math.sin(math.pi * min(1, v * 1.3)) ** .7) + e * v * (.022 * math.sin(u * 8 + p1) + .012 * math.sin(u * 15 + p2)))
    N = lambda u, v: unit(cross(sub(f(min(1, u + .03), v), f(max(-1, u - .03), v)), sub(f(u, max(0, v - .02)), f(u, min(1, v + .02))))); V = [q[0] for q in line]
    for i in range(n):
        for j in range(k): a, b = i / n * 2 - 1, (i + 1) / n * 2 - 1; c, d = V[j], V[j + 1]; q = [(a, d), (b, d), (b, c), (a, c)]; m.quad(mat, *[f(*e) for e in q], [(.02 + .48 * (e[0] + 1), .02 + .96 * e[1]) for e in q], tint, [N(*e) for e in q])
    m.tube(mat, [(x - .05, y - .015, .05), (x - .03, y - .035, .1), (x + .03, y - .035, .1), (x + .05, y - .015, .05)], .02, 5, .3, by(tint, .75))
    if not sleeves: return
    s = {'navy': 'navysleeve', 'oilskin': 'oilsleeve', 'wool': 'woolsleeve'}[mat]
    for q in (-1, 1): b = r.uniform(-.02, .03); m.tube(s, smooth([(x + q * wide * .72, y - .13 * long, .07), (x + q * wide * 1.02, y - .3 * long, .085), (x + q * (wide * 1.12 + b), y - .52 * long, .095), (x + q * (wide * 1.1 + b), y - .74 * long, .085)], 3), lambda t: .052 + .012 * math.sin(math.pi * t) + .004 * math.sin(t * 19), 7, .5, by(tint, .92), ends=True)
def bag(m, x, y, drop=.42, s=1.0, tint=W):
    """a shoulder bag by its strap"""
    h, w, d, o = .3 * s, .17 * s, .1 * s, y - drop; m.outside('satchel', (x - w, o - h, .03), (x + w, o, .03 + d), 'Z', tint); m.outside('canvasbag', (x - w, o - h, .03), (x + w, o, .03 + d), 'xXyY', by(tint, .85)); [m.stick('canvasbag', (x + q * w * .92, o - .04, .03 + d / 2), (x + q * .012, y - .005, .075), .035, .008, (q * .2, 0, 1), by(tint, .8)) for q in (-1, 1)]
def cap(m, x, y, mat='navysleeve', tint=W):
    """a flat cap, its crown to the room"""
    m.turned(mat, (x, y - .09, .04), [(.115, 0), (.135, .03), (.125, .06), (.07, .085), (0, .09)], 10, 'z', tint); m.quad(mat, (x - .09, y - .19, .05), (x + .09, y - .19, .05), (x + .07, y - .225, .11), (x - .07, y - .225, .11), tint=by(tint, .7)); m.quad(mat, (x - .07, y - .225, .11), (x + .07, y - .225, .11), (x + .09, y - .185, .06), (x - .09, y - .185, .06), tint=by(tint, .9))
def hat(m, x, y): m.turned('basket', (x, y - .2, .035), [(.24, 0), (.22, .02), (.1, .1), (0, .15)], 14, 'z', (.95, .95, .95), 2)
def scarf(m, x, y, mat='banner', tint=(.9, .85, .85)):
    for q, l in ((-1, .72), (1, .55)): n = 6; [m.quad(mat, *(lambda a, b: [(x + q * .02 + (e - .5) * .13 * (1 + .1 * math.sin(v * 9)) + q * .035, y - .01 - v * l, .06 + .02 * math.sin(v * 8 + e * 3 + q)) for e, v in ((0, b), (1, b), (1, a), (0, a))])(i / n, (i + 1) / n), ((.1, FOLD((i + 1) / 4)), (.6, FOLD((i + 1) / 4)), (.6, FOLD(i / 4)), (.1, FOLD(i / 4))), tint) for i in range(n)]
def umbrella(m, x, y): m.tube('paint', smooth([(x + .06, y - .08, .07), (x + .05, y - .01, .08), (x, y + .01, .08), (x, y - .08, .07)], 2), .011, 6, .3, (.8, .6, .45)); m.turned('oilsleeve', (x, y - .82, .075), [(.008, -.06), (.012, 0), (.045, .45), (.05, .62), (.02, .7), (.012, .76)], 8, tint=(.6, .75, .85))
def board(m, long, hooks, tint=(1.35, 1.3, 1.25)): m.stick('board', (-long / 2, 0, .016), (long / 2, 0, .016), .13, .032, (0, 1, 0), tint, size=1); m.stick('board', (-long / 2, .075, .06), (long / 2, .075, .06), .12, .022, (0, 0, 1), by(tint, .9), size=1); [hook(m, x, -.015) for x in hooks]
def coat_rail_a(m):
    """a board of 2.5 m with eight hooks: indigo coat, cap, oilskin, bag, wool, straw hat, scarf"""
    X = [-1.08 + i * .31 for i in range(8)]; board(m, 2.5, X); coat(m, X[0] + .03, -.02, 'navy', 1.02, .25, 3); cap(m, X[1] + .03, -.02, 'woolsleeve'); coat(m, X[2] + .05, -.02, 'oilskin', 1.16, .26, 5); bag(m, X[4] - .1, -.02); coat(m, X[5] - .02, -.02, 'wool', .95, .24, 8); hat(m, X[6] + .08, -.02); scarf(m, X[7], -.02); [m.turned('enamel', (x, .087, .06), [(.045, 0), (.05, .11), (.03, .14), (.03, .17), (0, .18)], 8) for x in (-.9, .45)]
def coat_rail_b(m):
    """the other one: bag, two coats over each other, umbrella, wool, a small coat, cap; on it a parcel and a tin"""
    X = [-1.08 + i * .31 for i in range(8)]; board(m, 2.5, X, (1.2, 1.2, 1.25)); bag(m, X[0], -.02, .5, 1.1, (.85, .95, .85)); coat(m, X[1] + .14, -.02, 'wool', 1.06, .25, 13, tint=(.95, .95, 1.0)); umbrella(m, X[3] - .06, -.02); cap(m, X[3] + .17, -.02); coat(m, X[5] - .08, -.02, 'navy', 1.1, .26, 17, tint=(1.0, 1.1, 1.0)); coat(m, X[6] + .05, -.02, 'oilskin', .72, .18, 19, tint=(1.25, 1.15, .9)); cap(m, X[7] + .06, -.02, 'oilsleeve'); m.slab('canvasbag', (.3, .087, .012), (.62, .2, .115)); m.turned('copper', (-.55, .087, .06), [(.05, 0), (.05, .1), (.02, .115), (0, .115)], 9)
def coat_hook(m):
    """one coat on one hook, for the gaps"""
    m.stick('board', (-.09, 0, .012), (.09, 0, .012), .13, .024, (0, 1, 0), (1.3, 1.3, 1.3), size=1); hook(m, 0, -.015); coat(m, 0, -.02, 'navy', 1.08, .25, 23)


# ---- high up ----
def disc(m, mat, at, R, z, sides=24, tint=W, k=.462):
    for i in range(0, sides, 2): a = [(i + j) / sides * TAU for j in (0, 1, 2)]; p = [(at[0] + math.cos(e) * R, at[1] + math.sin(e) * R, z) for e in a]; u = [(.5 + math.cos(e) * k, .5 - math.sin(e) * k) for e in a]; m.quad(mat, (at[0], at[1], z), *p, ((.5, .5), *u), tint, [(0, 0, 1)] * 4)
def high_dial(m):
    """the power house's great dial, 2 m across, no hand on it: `dial-hand` turns before it"""
    disc(m, 'dial', (0, 1.05), 1.0, .1); m.turned('paint', (0, 1.05, 0), [(1.05, 0), (1.05, .14), (1.02, .17), (.96, .17), (.95, .1)], 24, 'z', (.8, .8, .8), 4); rivets(m, [(math.cos(i / 12 * TAU) * 1.0, 1.05 + math.sin(i / 12 * TAU) * 1.0, .165) for i in range(12)], 'z', .025, 'paint'); m.tube('paint', [(0, 2.1, .06), (0, 2.6, .06)], .035, 7, .8, (.7, .7, .7), ends=True)
def dial_hand(m):
    """its hand, hanging down from its axle"""
    m.turned('paint', (0, 0, 0), [(.075, 0), (.075, .03), (.05, .045), (0, .045)], 12, 'z', (.35, .3, .3)); m.quad('paint', (-.012, -.82, .02), (.012, -.82, .02), (.035, 0, .02), (-.035, 0, .02), tint=(.3, .26, .26)); m.quad('paint', (.012, -.82, .012), (-.012, -.82, .012), (-.035, 0, .012), (.035, 0, .012), tint=(.3, .26, .26))
def cable_tray(m):
    """4 m of iron tray on three brackets, thick cables on it, some hanging out; they go on into the next"""
    for z in (.06, .34): m.stick('paint', (-2, .2, z), (2, .2, z), .07, .012, (0, 1, 0), (.7, .7, .7), size=2)
    for x in (-1.6, 0, 1.6): m.stick('paint', (x, .16, 0), (x, .16, .36), .05, .02, (1, 0, 0), (.7, .7, .7)); m.stick('paint', (x, -.05, .02), (x, .15, .3), .04, .015, (1, 0, 0), (.65, .65, .65))
    r = random.Random(4); R = [(.1, .035), (.17, .03), (.235, .04), (.3, .025), (.14, .026), (.26, .028)]
    for i, (z, w) in enumerate(R): y = .195 + (.06 if i > 3 else 0); m.tube('cables', [(-2, y + .01, z), (-1.0, y + r.uniform(-.004, .02), z + r.uniform(-.01, .01)), (0, y + .01, z), (1, y + r.uniform(-.004, .02), z), (2, y + .01, z)], w, 6, 1.0, (1.1, 1.1, 1.1))
    m.tube('cables', smooth([(-.9, .21, .3), (-.6, .16, .39), (0, -.13, .4), (.6, .1, .39), (.85, .21, .3)], 3), .02, 5, .8, (1, 1, 1))
def insulators(m):
    """a bar 2.4 m long with five brown insulators and the line that ran over them"""
    m.stick('paint', (-1.2, .1, .14), (1.2, .1, .14), .1, .08, (0, 1, 0), (.75, .75, .75), size=1.2); [m.stick('paint', (x, .1, 0), (x, .1, .12), .08, .08, (1, 0, 0), (.6, .6, .6)) for x in (-.8, .8)]; X = [-1 + i * .5 for i in range(5)]
    for x in X: m.turned('porcelain', (x, .15, .14), [(.05, 0), (.095, .03), (.055, .06), (.055, .09), (.095, .12), (.055, .15), (.055, .18), (.085, .21), (.05, .25), (.03, .28), (0, .285)], 10)
    P = []; [P.extend([(X[i], .44, .14), (X[i] + .25, .375 - .05 * (i == 2), .14)]) for i in range(4)]; m.tube('copper', smooth(P + [(X[4], .44, .14)], 2), .012, 5, .6); m.tube('copper', smooth([(X[4], .44, .14), (1.15, .3, .12), (1.18, -.25, .06)], 2), .012, 5, .6, ends=True)
def crane_hook(m):
    """a hoist's block and hook on 3 m of chain; hang it where the high dark is empty"""
    chain(m, (0, 0, 0), (0, -2.45, 0), .034, 'paint'); m.slab('paint', (-.13, -2.95, -.07), (.13, -2.45, .07), 'y', (1.1, 1.1, 1.1)); [m.turned('paint', (s * .13, -2.7, 0), [(.2, 0), (.2, s * .05), (.06, s * .07), (0, s * .07)][::s], 12, 'x', (.8, .8, .8)) for s in (-1, 1)]; m.tube('paint', smooth([(0, -2.93, 0), (0, -3.1, 0), (.13, -3.22, 0), (.13, -3.38, 0), (0, -3.47, 0), (-.13, -3.38, 0), (-.14, -3.28, 0)], 3), lambda t: .045 - .025 * max(0, t - .6) / .4, 8, .6, (.65, .6, .6), ends=True)
def long_banner(m):
    """a faded red banner without a word on it, 1.1 m wide, 5 m long, two tails"""
    n, k = 6, 9; f = lambda u, v: ((u - .5) * 1.1 * (1 - .05 * math.sin(v * 3)), -v * 5, .1 + .045 * math.sin(u * 9 + v * 2.2) * min(1, v * 3 + .15) + .03 * math.sin(v * 7))
    N = lambda u, v: unit(cross(sub(f(u + .02, v), f(u - .02, v)), sub(f(u, v - .01), f(u, v + .01))))
    for i in range(n):
        for j in range(k): a, b, c, d = i / n, (i + 1) / n, j / k, (j + 1) / k; last = lambda u, v: v if v < 1 else 1 - .1 * (1 - abs(u - .5) * 2); q = [(a, last(a, d)), (b, last(b, d)), (b, c), (a, c)]; m.quad('banner', *[f(*e) for e in q], [(.02 + .96 * e[0], FOLD(e[1] * 3)) for e in q], (1.05, 1.05, 1.05), [N(*e) for e in q])
    m.tube('board', [(-.66, .02, .1), (.66, .02, .1)], .03, 7, .8, (1.3, 1.2, 1.1), ends=True); [m.stick('paint', (x, .02, 0), (x, .02, .1), .04, .03, (0, 1, 0), (.6, .6, .6)) for x in (-.6, .6)]


# ---- on the piers ----
def iron_band(m):
    """a riveted band, .32 high, 3.72 long: four of them go round a pier of 3.6 m"""
    n = 12; [m.quad('iron', (-1.86 + i * .31, 0, .05), (-1.55 + i * .31, 0, .05), (-1.55 + i * .31, .32, .05), (-1.86 + i * .31, .32, .05), ((.02, .98), (.98, .98), (.98, .02), (.02, .02)) if i % 2 else ((.98, .98), (.02, .98), (.02, .02), (.98, .02)), (1.1, 1.1, 1.1)) for i in range(n)]; m.outside('paint', (-1.86, 0, 0), (1.86, .32, .05), 'xXyY', (.7, .7, .7)); [m.stick('paint', (x, .02, .06), (x, .3, .06), .09, .03) for x in (-1.75, 0, 1.75)]
def pipes(m, valve):
    for x, r, mat, t in ((-.13, .075, 'paint', (1.1, 1.1, 1.1)), (.09, .05, 'copper', (.75, .75, .75))):
        m.tube(mat, [(x, 0, .13), (x, 2, .13), (x, 4, .13)], r, 9, 1.2, t); [m.tube('paint', [(x, y, .13), (x, y + .1, .13)], r * 1.35, 9, .5, (.7, .7, .7), ends=True) for y in (.02, 1.98)]
    for y in (.9, 3.0): m.stick('paint', (-.27, y, .07), (.2, y, .07), .07, .14, (0, 1, 0), (.6, .6, .6)); m.stick('paint', (-.27, y, .215), (.2, y, .215), .07, .014, (0, 1, 0), (.7, .7, .7))
    if valve: m.turned('paint', (-.13, 1.4, .13), [(.075, -.13), (.115, -.05), (.115, .05), (.075, .13)], 10, tint=(.9, .9, .9)); m.tube('paint', [(-.13, 1.4, .2), (-.13, 1.4, .31)], .02, 6, ends=True); hoop(m, (-.13, 1.4, .31), .14, .014, 'banner', 'z', 14, (1.2, 1.1, 1.1)); [m.stick('banner', (-.13 - math.cos(a) * .14, 1.4 - math.sin(a) * .14, .31), (-.13 + math.cos(a) * .14, 1.4 + math.sin(a) * .14, .31), .02, .012, (0, 0, 1), (1.1, 1, 1), skip='ab') for a in (0, TAU / 6, TAU / 3)]
def pipe_up(m): pipes(m, False)
def pipe_valve(m): pipes(m, True)
def dado(m):
    """sooty tiles to 2.4 m with a ledge on them, 3.6 m wide"""
    n, k = 4, 3; [m.quad('tiles', *[(-1.8 + 3.6 * x / n, 2.4 * y / k, .04) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))], [(.01 + .98 * x, .99 - .98 * y) for x, y in ((0, 0), (1, 0), (1, 1), (0, 1))], (lambda t: (t, t * .97, t * .92))((.68, .88, 1.02)[j])) for i in range(n) for j in range(k)]
    m.outside('tiles', (-1.8, 0, 0), (1.8, 2.4, .04), 'xX', (.5, .5, .5)); m.stick('board', (-1.8, 2.43, .07), (1.8, 2.43, .07), .15, .06, (0, 0, 1), (1.2, 1.15, 1.1), size=1.6); m.stick('paint', (-1.8, .08, .05), (1.8, .08, .05), .16, .03, (0, 1, 0), (.5, .5, .5), size=2)
def bracket_lamp(m):
    """a power house lamp on a bent arm, 1.1 m out, its glass glows but gives no light"""
    m.turned('paint', (0, .75, 0), [(.13, 0), (.13, .03), (.05, .05), (0, .05)], 10, 'z', (.8, .8, .8)); m.tube('paint', smooth([(0, .75, .04), (0, 1.0, .25), (0, 1.08, .6), (0, 1.0, .82), (0, .85, .85)], 3), .026, 7, .8, (.8, .8, .8)); m.stick('paint', (0, .62, .02), (0, .95, .33), .025, .025, tint=(.7, .7, .7))
    m.turned('paint', (0, .35, .85), [(.33, .06), (.3, .13), (.17, .27), (.08, .33), (.07, .48), (.04, .52)], 16, tint=(1.15, 1.15, 1.15)); m.turned('enamel', (0, .35, .85), [(.06, .32), (.16, .26), (.29, .12), (.325, .06)], 16, tint=(.95, .95, .95)); m.turned('glow', (0, .35, .85), [(0, .02), (.06, .05), (.085, .13), (.05, .23), (.03, .28)], 10, tint=(1, .78, .45))


# ---- at eye height ----
def wall_clock(m):
    """a station clock, .7 m, ten past seven, no maker"""
    disc(m, 'dial', (0, .4), .33, .08, 20); m.turned('paint', (0, .4, 0), [(.36, 0), (.36, .1), (.34, .12), (.315, .12), (.31, .08)], 20, 'z', (.9, .9, .9), 2)
    for a, l, w in ((.5 - 7.17 / 12, .17, .018), (.5 - 10 / 60, .26, .012)): e = TAU * a - TAU / 4; d = (math.cos(e), math.sin(e), 0); s = (-d[1] * w, d[0] * w, 0); o = add((0, .4, .09), by(d, -.05)); t = add((0, .4, .09), by(d, l)); m.quad('paint', add(o, by(s, -1)), add(t, by(s, -.4)), add(t, by(s, .4)), add(o, s), tint=(.25, .22, .22))
    m.turned('paint', (0, .4, .085), [(.025, 0), (.02, .015), (0, .018)], 8, 'z', (.3, .25, .25))
def locker_row(m):
    """eight shift lockers in two rows, 1.8 wide, 1.95 high, .33 deep; one door ajar"""
    X, H, D, B = .9, 1.95, .33, .12; m.outside('steelgrey', (-X, B, 0), (X, H, D - .012), 'xXY', (.9, .95, .9)); m.outside('steelgrey', (-X, B, 0), (X, H, D - .012), 'Z', (.18, .18, .18)); m.slab('steelgrey', (-X, 0, .02), (X, B, D - .05), tint=(.4, .4, .4)); r = random.Random(7); h = (H - B) / 2
    for i in range(4):
        for j in range(2):
            a, b, c, d = -X + i * .45 + .008, -X + (i + 1) * .45 - .008, B + j * h + .01, B + (j + 1) * h - .01; k = r.uniform(.88, 1.1); t = (k, k, k)
            if (i, j) == (2, 1): z = D + .18; x1 = a + .39; m.quad('locker', (a, c, D), (x1, c, z), (x1, d, z), (a, d, D), tint=t); m.quad('steelgrey', (x1, c, z), (a, c, D), (a, d, D), (x1, d, z), tint=by(t, .6)); m.quad('navy', (a + .08, c + .1, D - .008), (b - .08, c + .1, D - .008), (b - .1, d - .12, D - .008), (a + .1, d - .12, D - .008), tint=(.6, .6, .6))
            else: m.quad('locker', (a, c, D), (b, c, D), (b, d, D), (a, d, D), tint=t)
    m.pillow('canvasbag', (-.45, H, .17), (.55, .2, .26), 3); m.slab('basket', (.25, H, .05), (.7, H + .24, .3))
def key_board(m):
    """the keys of every door that is gone, 1 m wide"""
    m.quad('keys', (-.5, .05, .03), (.5, .05, .03), (.5, .75, .03), (-.5, .75, .03), tint=(1.25, 1.2, 1.15)); [m.stick('board', a, b, .06, .05, s, (1.1, 1, .95), size=1) for a, b, s in (((-.55, .025, .025), (.55, .025, .025), (0, 1, 0)), ((-.55, .775, .025), (.55, .775, .025), (0, 1, 0)), ((-.525, .05, .025), (-.525, .75, .025), (1, 0, 0)), ((.525, .05, .025), (.525, .75, .025), (1, 0, 0)))]
def pot_rail(m):
    """2.4 m of rail with pans, pots, lids and ladles"""
    m.tube('copper', [(-1.2, 0, .12), (1.2, 0, .12)], .014, 6, .8, (.8, .8, .8), ends=True); [m.stick('paint', (x, 0, 0), (x, 0, .12), .03, .03, (0, 1, 0), (.6, .6, .6)) for x in (-1.1, 0, 1.1)]
    def pan(x, R, mat, t=W): m.tube('paint', smooth([(x, .012, .12), (x, -.03, .135), (x, -.07, .12)], 1), .005, 4, .2, (.6, .6, .6)); m.stick(mat, (x, -.06, .12), (x, -.27, .1), .028, .012, tint=by(t, .8)); m.turned(mat, (x, -.27 - R, .05), [(0, 0), (R * .8, 0), (R, .05), (R, .06), (R * .78, .015), (0, .012)], 14, 'z', t)
    def ladle(x, mat='copper'): m.stick(mat, (x, 0, .13), (x, -.42, .12), .016, .008); m.turned(mat, (x, -.46, .12), [(0, -.04), (.04, -.025), (.055, .02), (.045, .02), (0, -.02)], 9)
    def lid(x, R, t): m.turned('enamel', (x, -.05 - R, .05), [(R, 0), (R, .012), (R * .5, .035), (0, .04)], 14, 'z', t); m.turned('paint', (x, -.05 - R, .09), [(.012, 0), (.022, .02), (0, .03)], 7, 'z', (.5, .5, .5))
    pan(-1.0, .17, 'copper'); ladle(-.74); pan(-.5, .14, 'copper', (.85, .85, .85)); lid(-.18, .15, W); ladle(.06); ladle(.16, 'paint'); pan(.42, .19, 'paint', (.5, .5, .5)); lid(.76, .12, (.75, .95, .95)); pan(1.04, .13, 'copper', (.95, .95, .95))
def bowl_shelf(m):
    """two boards of 1.8 m with stacks of bowls, flasks and tins"""
    r = random.Random(12)
    for y in (.02, .42): m.stick('board', (-.9, y, .14), (.9, y, .14), .26, .03, (0, 0, 1), (1.3, 1.25, 1.2), size=1.2); [m.stick('paint', (x, y - .16 if y > .1 else y - .02, .015), (x, y, .22), .025, .02, tint=(.6, .6, .6)) for x in (-.75, .75)]
    def bowls(x, y, n): [m.turned('enamel', (x + r.uniform(-.004, .004), y + i * .026, .13), [(.032, 0), (.065, .035), (.078, .062), (.07, .058), (.03, .012)][: 5 if i == n - 1 else 3], 9, tint=((.8, .92, .95) if r.random() < .4 else (1, .98, .92))) for i in range(n)]
    def flask(x, y, t): m.turned('enamel', (x, y, .13), [(.055, 0), (.055, .24), (.035, .28), (.035, .33), (0, .335)], 10, tint=t); m.tube('paint', smooth([(x + .05, y + .06, .13), (x + .1, y + .1, .13), (x + .1, y + .19, .13), (x + .05, y + .23, .13)], 1), .007, 4, .3, (.5, .5, .5))
    for x, n in ((-.8, 5), (-.62, 4), (-.44, 6), (.1, 3), (.3, 5)): bowls(x, .035, n)
    for x, t in ((.55, (1, .5, .42)), (.76, (.5, .75, .72))): flask(x, .035, t)
    for x, t in ((-.76, (.55, .78, .74)), (-.55, (1, .97, .9)), (.72, (1, .52, .44))): flask(x, .435, t)
    bowls(-.25, .435, 4); bowls(.0, .435, 6); m.slab('basket', (.22, .435, .03), (.55, .6, .25)); m.turned('copper', (-.2, .035, .13), [(.06, 0), (.07, .08), (.03, .12), (0, .13)], 9)


# ---- on the floor ----
def soup_trolley(m):
    """two drums of soup on a trolley, a ladle over one rim; 1.4 long, 1.05 high"""
    m.stick('board', (-.6, .3, 0), (.6, .3, 0), .6, .04, (0, 0, 1), (1.3, 1.25, 1.2)); [m.tube('paint', [(x, .3, z), (x, .3 + .42, z)], .014, 5, .6) for x in (-.58, .58) for z in (-.27, .27)]; [m.tube('paint', [(-.58, .72, z), (.58, .72, z)], .012, 5, .8) for z in (-.27, .27)]; m.tube('paint', smooth([(-.6, .32, -.22), (-.76, .9, -.22), (-.78, .95, 0), (-.76, .9, .22), (-.6, .32, .22)], 2), .016, 6, .8); [m.turned('paint', (x, .12, z), [(0, -.025), (.08, -.025), (.12, -.018), (.12, .018), (.08, .025), (0, .025)], 12, 'z', (.45, .42, .42)) for x in (-.42, .42) for z in (-.25, .25)]; [m.stick('paint', (x, .12, z), (x, .3, z), .05, .03) for x in (-.42, .42) for z in (-.2, .2)]
    for x, t in ((-.28, W), (.28, (.8, .95, .92))): m.turned('enamel', (x, .32, 0), [(.23, 0), (.245, .03), (.245, .5), (.26, .52), (.24, .54), (.225, .5), (.215, .42), (0, .42)], 16, tint=t, rep=2); [m.tube('paint', smooth([(x + s * .245, .7, -.05), (x + s * .3, .69, 0), (x + s * .245, .7, .05)], 1), .01, 5, .3, (.6, .6, .6)) for s in (-1, 1)]
    m.turned('enamel', (-.28, .865, 0), [(.255, 0), (.2, .035), (.04, .05), (.03, .08), (0, .085)], 16); m.tube('copper', [(.36, .8, .05), (.5, 1.12, .1)], .01, 5, .3, ends=True); m.turned('banner', (.28, .738, 0), [(.218, 0), (0, .003)], 16, tint=(1.1, .75, .4))
def stool_stack(m):
    """low stools stacked four high, one beside it"""
    def stool(x, y, z, a, s=1): c, q = math.cos(a), math.sin(a); p = lambda u, h, v: (x + u * c + v * q, y + h, z - u * q + v * c); m.stick('board', p(-.17, .3, 0), p(.17, .3, 0), .26, .028, (q, 0, c), (1.6, 1.4, 1.2)); [m.stick('board', p(u * .15, 0, v * .11), p(u * .12, .29, v * .09), .035, .03, tint=(1.35, 1.2, 1.05)) for u in (-1, 1) for v in (-1, 1)]; [m.stick('board', p(-.14, .12, v * .1), p(.14, .12, v * .1), .025, .018, (0, 1, 0), (1.2, 1.1, 1), skip='ab') for v in (-1, 1)]
    r = random.Random(3); [stool(-.18 + r.uniform(-.02, .02), i * .115, r.uniform(-.02, .02), r.uniform(-.12, .12) + (.0 if i % 2 else .08)) for i in range(5)]; stool(.35, 0, .12, .6)
def sacks_baskets(m):
    """sacks, baskets and a covered tub against a wall, 1.7 m wide"""
    m.pillow('canvasbag', (-.5, 0, .3), (.62, .42, .5), 4); m.pillow('canvasbag', (-.42, .38, .28), (.58, .36, .44), 4, tint=(.9, .92, .88)); m.pillow('cover', (.02, 0, .34), (.46, .62, .42), 4, tint=(1.1, 1.05, 1.0))
    for x, z, R, y, h in ((.5, .36, .26, 0, .3), (.5, .36, .25, .26, .28)): m.turned('basket', (x, y, z), [(R * .78, 0), (R, h * .9), (R * 1.04, h), (R * .94, h), (R * .8, h * .75), (0, h * .75)], 14, rep=3, tint=(.95, .92, .88) if y else (.75, .72, .7))
    m.pillow('cover', (.5, .46, .36), (.4, .14, .4), 3, tint=(.9, .6, .5))
def generator_cover(m):
    """a machine under a grey cover, tied down, 2.4 x 1.6 m, 1.4 high; its iron feet show"""
    m.slab('paint', (-1.15, 0, -.7), (1.15, .16, .7), tint=(.55, .55, .55)); f = lambda x, z: (1 - min(1, abs(x) / 1.2) ** 7) * (1 - min(1, abs(z) / .8) ** 7); lump = lambda x, z: .14 + (1.02 + .22 * math.exp(-((x + .45) / .4) ** 4) - .2 * (x > .55) + .02 * math.sin(x * 9 + z * 5)) * max(0, f(x, z)) ** .4; n, k = 12, 8
    P = lambda i, j: (lambda u, v: (1.2 * u, 0, .8 * v))(math.copysign(abs(i / n * 2 - 1) ** .7, i / n * 2 - 1), math.copysign(abs(j / k * 2 - 1) ** .7, j / k * 2 - 1)); H = lambda q: (q[0], lump(q[0], q[2]), q[2]); e = .04; N = lambda q: unit((lump(max(-1.2, q[0] - e), q[2]) - lump(min(1.2, q[0] + e), q[2]), 2 * e, lump(q[0], max(-.8, q[2] - e)) - lump(q[0], min(.8, q[2] + e))))
    for i in range(n):
        for j in range(k): c = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)]; m.quad('cover', *[H(q) for q in c], [(FOLD((q[0] + 1.2) / 1.1 + H(q)[1] * .3), FOLD((q[2] + .8) / 1.1 + H(q)[1] * .5)) for q in c], (1.05, 1.05, 1.05), [N(q) for q in c])
    [m.tube('rope', [(x, lump(x, z) + .012, z) for z in (-.8, -.76, -.6, 0, .6, .76, .8)], .012, 4, .3) for x in (-.8, .15, .85)]


THINGS = [coat_rail_a, coat_rail_b, coat_hook, high_dial, dial_hand, cable_tray, insulators, crane_hook, long_banner, bracket_lamp, iron_band, pipe_up, pipe_valve, dado, wall_clock, locker_row, key_board, pot_rail, bowl_shelf, soup_trolley, stool_stack, sacks_baskets, generator_cover]
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in THINGS:
        m = Station(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); Q = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:16}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)), [round((max(p[k] for p in Q) + min(p[k] for p in Q)) / 2 if k == 0 else (max if k == 1 else min)(p[k] for p in Q), 3) for k in range(3)])
