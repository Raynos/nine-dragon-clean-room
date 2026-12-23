"""Sparrow Town's own set: what a strip crew cuts off the high steel and carts away, and what everybody up there is clipped on with. One painted sheet of its own.
No words, no numbers, nothing new.

  python3 -I tools/look/catalogue/haul.py <painted> <out>    then make.mjs with haul.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, by, cross, flat, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['beam', 'cut', 'rust', 'green', 'rivets', 'chequer', 'ochre', 'slate', 'brass', 'hose', 'wire', 'sack', 'leather', 'hemp', 'glove', 'scorch']
Haul = kit(f'{PAINTED}/haul/mockup.png', CELLS, {'bright': (262, 40, 506, 150), 'bronze': (30, 590, 92, 640), 'rubber': (270, 580, 500, 606), 'strand': (290, 776, 490, 836), 'cable': (520, 640, 760, 680), 'face': (4, 40, 250, 216)}, ('leather', 'scorch', 'rubber', 'strand', 'cable', 'beam', 'face'))
IRON = (1.05, 1.02, 1)


def ibeam(m, L, h=.2, w=.16, t=.024, tint=W, cuts=(True, True)):
    """a piece of steel beam along x on its lower flange, its ends cut bright by a flame"""
    m.stick('face', (-L / 2, h / 2, 0), (L / 2, h / 2, 0), h - 2 * t, t, (0, 1, 0), by(tint, .62), skip='ab', size=.5)
    for y in (t / 2, h - t / 2): m.stick('rust' if y < h / 2 else 'face', (-L / 2, y, 0), (L / 2, y, 0), w, t, (0, 0, 1), tint, skip='ab', size=.5)
    for s, own in ((-1, cuts[0]), (1, cuts[1])):
        x = s * L / 2; mat = 'bright' if own else 'rust'
        for y0, y1, z in ((0, t, w / 2), (t, h - t, t / 2), (h - t, h, w / 2)): q = [(x, y0, s * z), (x, y0, -s * z), (x, y1, -s * z), (x, y1, s * z)]; k = min(1, (y1 - y0) / .2); m.quad(mat, *q, ((.02, .5 + k / 2.1), (.02 + min(.96, 5 * z), .5 + k / 2.1), (.02 + min(.96, 5 * z), .5 - k / 2.1), (.02, .5 - k / 2.1)), (1.25, 1.25, 1.3) if own else W, [(s, 0, 0)] * 4)
def wheel(m, at, R, w, sides=11, axis='z'): m.turned('rubber', at, [(R * .8, -w), (R, -w * .8), (R, w * .8), (R * .8, w)], sides, axis, tint=(1.2, 1.2, 1.2)); [m.turned('rust', at, L, sides, axis) for L in ([(R * .8, w * .5), (R * .25, w * .9), (0, w * .9)], [(0, -w * .9), (R * .25, -w * .9), (R * .8, -w * .5)])]


def beam_cart(m):
    """a low hand cart loaded with cut beam ends, 1.75 long, .8 wide, .95 high; its handle to +x"""
    m.stick('chequer', (-.72, .3, 0), (.62, .3, 0), .72, .03, (0, 0, 1), W, size=.72); [m.stick('rust', (-.74, .265, z), (.64, .265, z), .06, .05, (0, 0, 1), IRON) for z in (-.34, .34)]; [m.stick('rust', (x, .265, -.34), (x, .265, .34), .06, .05, (1, 0, 0), IRON, skip='ab') for x in (-.7, .6)]
    [wheel(m, (x, .13, z), .13, .035) for x in (-.52, .44) for z in (-.29, .29)]; m.tube('green', smooth([(.62, .28, -.26), (.8, .55, -.26), (.95, .86, -.24), (.98, .92, -.14), (.98, .92, .14), (.95, .86, .24), (.8, .55, .26), (.62, .28, .26)], 2), .019, 6, .4)
    for L, x, y, z, a, p, tone in ((1.25, -.08, .315, -.2, 1, 0, 1), (.95, -.14, .315, .02, -3, 0, .9), (1.1, .0, .315, .22, 2, 0, 1.08), (.8, -.2, .516, -.12, 5, 0, .95), (.98, .02, .516, .12, -6, 0, 1.05), (.55, -.12, .717, .0, 24, 0, 1)): m.set(lambda k: ibeam(k, L, tint=(tone,) * 3), (x, y, z), p, a)
    m.set(lambda k: ibeam(k, .42, .16, .12), (-.52, .33, .25), 0, 80, 74)
    for x in (-.4, .26): m.tube('strand', [(x, .29, -.36), (x, .5, -.335), (x, .74, -.18), (x, .75, .16), (x, .52, .335), (x, .29, .36)], .014, 5, .12)
def railing(m, L, bars, cut):
    """a length of iron railing lying flat along x: two rails, bars between them, some sawn short"""
    m.tube('green', [(-L / 2, 0, -.42), (L / 2, 0, -.42)], .02, 6, .5); m.tube('green', [(-L / 2 + .08, 0, .4), (L / 2 - .1, 0, .4)], .016, 6, .5)
    for s in (-1, 1): flat(m, 'bright', [(s * L / 2, math.sin(a / 6 * TAU) * .02, -.42 + math.cos(a / 6 * TAU) * .02) for a in range(6)], (s * L / 2, 0, -.42), (s, 0, 0), (1.3, 1.3, 1.35))
    for i in range(bars): x = -L / 2 + .1 + (L - .2) * i / (bars - 1); e = cut.get(i, .4); m.tube('green', [(x, 0, -.42), (x + (.03 if i in cut else 0), 0, e)], .0095, 4, .5); i in cut and m.stick('bright', (x + .03, 0, e), (x + .031, 0, e + .012), .019, .019, tint=(1.4, 1.4, 1.45), skip='')
def railing_pile(m):
    """sawn-off railing and rivet plates thrown on a heap, 1.4 wide, 1 deep, .5 high"""
    for w, d, x, y, z, p, a, r in ((.5, .36, -.3, .012, .14, 0, 14, 0), (.44, .34, .3, .012, .1, 0, -22, 0), (.46, .34, -.05, .05, .0, 4, 40, 3), (.4, .3, .36, .16, .24, -48, -12, 0)): m.set(lambda k: k.stick('rivets', (-w / 2, 0, 0), (w / 2, 0, 0), d, .016, (0, 0, 1), W, size=max(w, d)), (x, y, z), p, a, r)
    m.set(lambda k: railing(k, 1.25, 9, {2: -.02, 6: .15}), (-.02, .11, -.03), 7, 6, 3); m.set(lambda k: railing(k, 1.02, 8, {1: .2, 4: -.15, 5: .0}), (.06, .21, .0), -10, -17, -6); m.set(lambda k: railing(k, .8, 6, {3: .1}), (-.16, .33, -.06), 14, 31, 9)
    for a, b, r in (((-.62, .015, .42), (-.05, .02, .5), .016), ((.1, .02, .47), (.62, .016, .33), .013), ((-.68, .015, -.1), (-.5, .02, .36), .013)): m.tube('green', [a, b], r, 5, .5, ends=True)
    m.set(lambda k: ibeam(k, .4, .16, .12), (.48, .0, -.3), 0, 62)


def bottle(m, at, R, h, mat):
    m.turned(mat, at, [(R * .93, 0), (R, .02), (R, h * .84), (R * .72, h * .93), (R * .3, h * .96), (R * .3, h)], 12, rep=1); y = at[1] + h; m.turned('bronze', (at[0], y - .005, at[2]), [(.018, 0), (.018, .07), (.036, .075), (.036, .095), (0, .1)], 7, tint=(1.2, 1.1, .95)); m.stick('bronze', (at[0], y + .035, at[2]), (at[0], y + .035, at[2] + .09), .03, .03, tint=(1.2, 1.1, .95))
    for x in (-.035, .04): m.turned('bronze', (at[0] + x, y + .05, at[2] + .1), [(0, -.012), (.03, -.012), (.03, .012), (0, .012)], 8, 'z', tint=(1.15, 1.05, .9)); flat(m, 'sack', [(at[0] + x + math.cos(i / 8 * TAU) * .024, y + .05 + math.sin(i / 8 * TAU) * .024, at[2] + .114) for i in range(8)], (at[0] + x, y + .05, at[2] + .114), (0, 0, 1), (1.35, 1.35, 1.3))
def cutting_torch(m):
    """a cutting torch on its barrow: an ochre and a slate gas bottle with their gauges, hose and torch; .62 wide, 1.25 high, leaning back to -z"""
    def load(k):
        bottle(k, (-.14, .06, 0), .118, .98, 'ochre'); bottle(k, (.14, .06, 0), .118, .88, 'slate'); k.stick('rust', (-.29, .045, 0), (.29, .045, 0), .3, .025, (0, 0, 1), IRON)
        for x in (-.285, .285): k.tube('green', smooth([(x, .03, -.15), (x, .7, -.15), (x, 1.05, -.17), (x * .98, 1.14, -.27)], 2), .016, 5, .4, ends=True)
        k.stick('green', (-.285, 1.02, -.17), (.285, 1.02, -.17), .03, .02, (0, 1, 0)); [(k.stick('leather', (-.28, y, .121), (.28, y, .121), .045, .006, (0, 1, 0)), [k.stick('leather', (s * .28, y, .12), (s * .285, y, -.15), .045, .006, (0, 1, 0), skip='ab') for s in (-1, 1)]) for y in (.3, .68)]
        for x, c in ((-.14, .02), (.14, -.02)): k.tube('rubber', smooth([(x, (1.04, .94)[x > 0] + .035, .1), (x * .6, .86, .2), (.0 + c, .5, .18), (.18 + c, .34, .17), (.33, .5, .1 + c), (.34, .78, -.02 + c)], 2), .012, 4, .1, tint=(1.15, 1.15, 1.15))
        for i in range(3): k.tube('rubber', [(.335 + .012 * i, .74 + math.sin(a / 12 * TAU) * (.15 + .01 * i), -.04 + math.cos(a / 12 * TAU) * (.1 + .008 * i)) for a in range(12)], .013, 4, .1, tint=(1.2, 1.2, 1.2), closed=True)
        k.stick('rust', (.28, .88, -.05), (.4, .885, -.05), .02, .02, tint=IRON)
    m.set(load, (0, .04, .06), -11); [wheel(m, (x, .11, -.1), .11, .028, axis='x') for x in (-.33, .33)]; m.stick('rust', (-.33, .11, -.1), (.33, .11, -.1), .025, .025, tint=IRON, skip='ab'); [m.stick('rust', (x, 0, .16), (x, .08, .13), .03, .03, tint=IRON) for x in (-.2, .2)]
    m.tube('bronze', [(-.34, .97, .1), (-.34, .7, .12)], .016, 6, .2, (1.25, 1.15, 1), ends=True); m.tube('bronze', smooth([(-.34, .7, .12), (-.34, .5, .135), (-.335, .45, .15), (-.33, .42, .2)], 2), .008, 5, .1, (1.25, 1.15, 1)); m.turned('bronze', (-.33, .42, .2), [(.014, -.03), (.02, .01), (.006, .03)], 7, 'z', tint=(1, .9, .8)); m.stick('rust', (-.27, .9, .07), (-.36, .9, .1), .02, .014, tint=IRON)
    m.tube('rubber', smooth([(-.34, .97, .1), (-.35, 1.1, .1), (-.28, 1.12, .14), (-.2, .85, .2), (-.05, .6, .24), (.05, .48, .24)], 2), .013, 4, .1, tint=(1.15, 1.15, 1.15))


def snap(m, at, size=1.0):
    """a snap hook round a bar that runs along x: `at` the bar's middle; its eye hangs .1 below"""
    L = [(0, math.sin(a) * .043 * size + .0, math.cos(a) * .036 * size) for a in [(-.2 + i / 9 * 1.18) * math.pi for i in range(10)]]; m.tube('bright', [add(at, p) for p in L], .0085 * size, 5, .1, (1.1, 1.08, 1.05), ends=True); m.tube('bright', [add(at, (0, -.03 * size, .034 * size)), add(at, (0, -.028 * size, -.03 * size))], .006 * size, 4, .1, (.9, .88, .85)); m.tube('bright', [add(at, (math.cos(a / 8 * TAU) * .02 * size, (-.062 + math.sin(a / 8 * TAU) * .02) * size, .004)) for a in range(8)], .0065 * size, 4, .1, (1.1, 1.08, 1.05), closed=True)
def loop_belt(m, at, wide, high, w=.075, turn=0.0):
    """a wide belt that hangs shut from above, its buckle low in front; it lies in the plane of x and y"""
    n = 18; P = [(math.sin(a) * wide * (1 - .18 * math.cos(a)), -high * (1 - math.cos(a)), .012 * math.sin(a * 2 + turn)) for a in [i / n * TAU for i in range(n)]]; mid = (0, -high, 0)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; o, q = unit(sub(a, mid)), unit(sub(b, mid)); e = (0, 0, w / 2); u0, u1 = (.03, .5) if i % 2 == 0 else (.5, .97)
        for s in (1, -1): A, B = [add(at, add(p, by(v, .004 * s))) for p, v in ((a, o), (b, q))]; m.quad('leather', sub(A, e), add(A, e), add(B, e), sub(B, e), ((u0, .97), (u0, .03), (u1, .03), (u1, .97)), by((1.15, 1.1, 1.05), 1 if s > 0 else .6), [by(o, s), by(o, s), by(q, s), by(q, s)])
    y = at[1] - 2 * high; m.outside('bright', (at[0] - .04, y - .012, at[2] - .048), (at[0] + .04, y + .008, at[2] + .05), 'xXzZyY', (1.15, 1.1, 1)); m.tube('bright', [add(at, (wide * 1.12 + math.cos(a / 8 * TAU) * .022, -high * 1.05 + math.sin(a / 8 * TAU) * .028, 0)) for a in range(8)], .006, 4, .1, closed=True)
def peg(m, x, y): m.turned('rust', (x, y, 0), [(.012, 0), (.011, .1), (.017, .105), (0, .115)], 6, 'z', tint=IRON)
def belt_peg(m):
    """a steel worker's belt on its peg, the short rope and the hook hanging from it; .34 wide, .92 high, its back on a wall"""
    m.stick('scorch', (-.13, .84, .012), (.13, .84, .012), .12, .024, (0, 1, 0), W, size=.3); peg(m, 0, .85); m.set(lambda k: loop_belt(k, (0, 0, 0), .13, .17), (0, .86, .075), 0, 5)
    m.tube('strand', smooth([(.145, .67, .085), (.17, .5, .09), (.15, .3, .07), (.165, .14, .06)], 3), .013, 6, .1); m.set(lambda k: snap(k, (0, 0, 0)), (.165, .075, .06), 180); m.tube('strand', [(.165, .15, .06), (.165, .19, .063)], .02, 6, .08, (.9, .85, .8))
def belt_clipped(m):
    """a hook clipped to a rail of 5 cm that runs along x, its rope hanging down with the belt on its end: .95 high. The rail's middle is .052 below the top"""
    snap(m, (0, .895, 0), 1.2); m.tube('strand', smooth([(0, .81, .004), (.01, .66, .01), (-.008, .5, .0), (.006, .38, .004)], 3), .013, 6, .1); m.tube('strand', [(0, .8, .004), (0, .755, .006)], .02, 6, .08, (.9, .85, .8)); m.set(lambda k: loop_belt(k, (0, 0, 0), .12, .17, turn=1), (0, .375, 0), 0, 24)

def beam_sling(m):
    """three short beams in two wire slings, 1.6 long, 1.05 high; it hangs from the ring at its top"""
    top = (0, 1.03, 0); m.tube('rust', [(0, 1.0 + math.sin(a / 10 * TAU) * .05, math.cos(a / 10 * TAU) * .042) for a in range(10)], .012, 5, .1, IRON, closed=True)
    for L, y, z, a in ((1.6, .0, -.085, 1), (1.5, .0, .085, -1.5), (1.36, .2, .0, 3)): m.set(lambda k: ibeam(k, L), (0, y, z), 0, a)
    for x in (-.42, .42):
        m.tube('cable', [(x * .04, .96, 0), (x, .41, .075), (x, .2, .165), (x, .0, .165), (x, -.012, 0), (x, .0, -.165), (x, .2, -.165), (x, .41, -.075), (x * .04, .96, 0)], .011, 5, .15, (1.15, 1.15, 1.15)); m.stick('rust', (x * .5, .69, -.055), (x * .5, .69, .055), .03, .03, tint=IRON)
def carry_frame(m):
    """a carrying frame for the back, set down: steel wrapped in sacking, roped on; .5 wide, .42 deep, 1.1 high. Its straps are at -z"""
    for x in (-.17, .17): m.stick('scorch', (x, 0, -.1), (x * .9, 1.04, -.14), .045, .04, tint=(1.1, 1.05, 1)); m.stick('scorch', (x, .16, -.1), (x, .13, .2), .045, .035, tint=(1.05, 1, .95)); m.stick('scorch', (x, .0, .16), (x, .14, .17), .035, .035, tint=(1, .95, .9))
    [m.stick('scorch', (-.2, y, -.115 - .02 * y), (.2, y, -.115 - .02 * y), .05, .025, (0, 1, 0)) for y in (.3, .62, .94)]; m.stick('scorch', (-.2, .15, .17), (.2, .15, .17), .04, .03, (0, 1, 0))
    n, rows = 12, ((.17, .84, .7), (.2, 1.05, .95), (.42, 1, 1.05), (.6, 1.08, .98), (.8, .96, 1.02), (.93, .8, .8), (.98, .45, .45)); r = random.Random(7); wob = [r.uniform(.93, 1.08) for _ in range(n)]; P = [[(math.cos(i / n * TAU) * .19 * a * wob[i], y, .045 + math.sin(i / n * TAU) * .135 * b * wob[(i + 3) % n]) for i in range(n)] for y, a, b in rows]
    for j in range(len(P) - 1):
        for i in range(n): k = (i + 1) % n; q = [P[j][k], P[j][i], P[j + 1][i], P[j + 1][k]]; u = lambda i: .04 + .92 * abs((i / n * 4 + 1) % 2 - 1); m.quad('sack', *q, ((u(i + 1), .97 - j * .15), (u(i), .97 - j * .15), (u(i), .82 - j * .15), (u(i + 1), .82 - j * .15)), (1.05, 1.03, 1), [unit((p[0], .12 if j < 4 else .7, (p[2] - .045) * 1.4)) for p in q])
    for x, z, h, a in ((-.05, .03, .17, 8), (.05, .08, .1, -14), (.03, .0, .13, 30)): m.set(lambda k: ibeam(k, h, .1, .075, .014, cuts=(False, True)), (x + .05, .97 + h / 2 - .03, z), 0, a, 90)
    for y, s in ((.36, 1.04), (.68, 1.08)): m.tube('strand', [(math.cos(i / 12 * TAU) * .205 * s, y + .012 * math.sin(i), .03 + math.sin(i / 12 * TAU) * .16 * s) for i in range(12)], .013, 5, .12, closed=True)
    for x in (-.1, .1): m.tube('leather', smooth([(x, .92, -.15), (x * 1.3, .84, -.24), (x * 1.5, .6, -.25), (x * 1.5, .4, -.18), (x * 1.4, .33, -.13)], 2), .016, 4, .2, (1.1, 1.05, 1))


THINGS = [beam_cart, railing_pile, cutting_torch, belt_peg, belt_clipped, beam_sling, carry_frame]
if __name__ == '__main__': write(OUT, Haul, THINGS)
