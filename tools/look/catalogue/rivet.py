"""The steel workers' things for Sparrow Town: how a rivet is heated, thrown, caught and driven, and how they eat and rest up there. One painted sheet.

  python3 -I tools/look/catalogue/rivet.py <painted> <out>    then make.mjs with rivet.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, chain, cross, flat, heap, kit, sub, unit, write, TAU, W
from bunks import FOLD
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['coals', 'forged', 'hood', 'leather', 'tin', 'hickory', 'bright', 'rivets', 'staves', 'lid', 'links', 'enamel', 'canvas', 'blanket', 'ticking', 'plates']
PARTS = {'nails': (770, 2, 1022, 34), 'hide': (790, 60, 1000, 240), 'red': (530, 410, 650, 500), 'rice': (548, 780, 584, 1010), 'cloth': (8, 920, 248, 1016), 'soot': (520, 6, 760, 60), 'blue': (530, 150, 640, 250), 'glassy': (556, 780, 580, 860)}
Rivet = kit(f'{PAINTED}/rivet/mockup.png', CELLS, PARTS, ('hickory', 'plates', 'nails'))
IRON = (1.5, 1.5, 1.5)


# ---- the heater ----
def rivet_forge(m):
    """a small forge on three legs, 1.4 high: its pan .74 across at .72 m, coals that glow, a hood behind them; the bellows' pipe goes in at -x"""
    Y = .72; m.turned('forged', (0, 0, 0), [(.08, Y - .13), (.3, Y - .08), (.365, Y), (.375, Y + .07), (.36, Y + .075), (.345, Y + .01)], 18, rep=3, tint=IRON); m.turned('soot', (0, 0, 0), [(.345, Y + .02), (0, Y + .0)], 18, tint=(1.2, 1.2, 1.2)); r = random.Random(4); heap(m, 'coals', (0, Y + .005, .03), .27, .1, r, 3, 12, .5, (.8, .74, .66))
    for i in range(9): a, q = r.uniform(0, TAU), r.uniform(.2, .31); m.stick('soot', *(lambda p, d: (sub(p, d), add(p, d)))((math.cos(a) * q, Y + .035, math.sin(a) * q + .02), (r.uniform(-.03, .03), .008, r.uniform(-.03, .03))), .045, .04, tint=(1.5, 1.5, 1.6))
    for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6): c, s = math.cos(a), math.sin(a); m.tube('forged', [(c * .27, Y - .07, s * .27), (c * .33, .35, s * .33), (c * .4, .0, s * .4)], .02, 6, .5, IRON, ends=True); m.turned('forged', (c * .4, 0, s * .4), [(.045, 0), (.045, .012), (.02, .016)], 7, tint=IRON)
    m.tube('forged', [(math.cos(i / 12 * TAU) * .345, .3, math.sin(i / 12 * TAU) * .345) for i in range(12)], .01, 5, .4, IRON, closed=True); m.tube('forged', smooth([(-.02, Y - .1, 0), (-.03, Y - .24, 0), (-.16, Y - .3, 0), (-.42, Y - .3, 0)], 2), .032, 8, .4, IRON, ends=True); m.turned('tin', (-.4, Y - .3, 0), [(.04, -.02), (.04, .02)], 8, 'x')
    n = 10; A = [math.pi * (1.0 + i / n) for i in range(n + 1)]; P = lambda a, R, y: (math.cos(a) * R, y, math.sin(a) * R)
    for i in range(n):
        for (R0, y0), (R1, y1) in (((.365, Y + .05), (.36, Y + .34)), ((.36, Y + .34), (.12, Y + .56))): u0, u1 = .02 + .96 * i / n, .02 + .96 * (i + 1) / n; v0, v1 = (.98, .5) if y1 < Y + .4 else (.5, .05); both(m, 'hood', P(A[i], R0, y0), P(A[i + 1], R0, y0), P(A[i + 1], R1, y1), P(A[i], R1, y1), uv=((u0, v0), (u1, v0), (u1, v1), (u0, v1)), tint=(1.1, 1.1, 1.1))
    both(m, 'hood', (-.36, Y + .34, 0), (.36, Y + .34, 0), (.12, Y + .56, 0), (-.12, Y + .56, 0), uv=((.02, .5), (.98, .5), (.7, .05), (.3, .05)), tint=(1.1, 1.1, 1.1)); m.turned('hood', (0, 0, 0), [(.12, Y + .55), (.075, Y + .6), (.075, Y + .68)], 12, tint=(.9, .9, .9)); m.tube('forged', [(-.36, Y + .34, .005), (.36, Y + .34, .005)], .008, 5, .4, IRON)
    m.turned('tin', (0, 0, 0), [(.0, Y + .66), (.075, Y + .66)], 12, tint=(.2, .2, .2)); [m.tube('bright', [add(p, (0, .0, 0)), add(p, d)], .011, 5, .1, t, ends=True) for p, d, t in (((.12, Y + .08, .16), (.05, .03, .09), (1.2, .75, .4)), ((-.09, Y + .09, .18), (-.02, .03, .1), (1.2, .7, .35)))]
def foot_bellows(m):
    """worked by a foot: two boards with leather between them, its pipe to +x, .7 wide, .33 high"""
    n = 9; B = lambda y, k=1.0: [((-.33 + .5 * t) if e == 0 else (-.33 + .5 * (1 - t)), y, 0) for e in (0, 1) for t in (0, 1)]; shape = [(-.3, .0), (-.29, .12), (-.2, .185), (-.05, .19), (.08, .13), (.17, .05), (.17, -.05), (.08, -.13), (-.05, -.19), (-.2, -.185), (-.29, -.12)]; tilt = lambda x, h: .06 + h * (.17 - x) / .47
    L = [[(x * k, (tilt(x, h) if h else .055), z * k) for x, z in shape] for h, k in ((0, 1), (.06, .9), (.12, 1.0), (.17, .9), (.215, 1.0))]; N = len(shape); go = [0]
    for i in range(N): go.append(go[-1] + math.dist(L[0][i], L[0][(i + 1) % N]))
    for a, b in zip(L, L[1:]):
        for i in range(N): j = (i + 1) % N; m.quad('hide', a[j], a[i], b[i], b[j], ((FOLD(go[i + 1] / .3), .95), (FOLD(go[i] / .3), .95), (FOLD(go[i] / .3), .1), (FOLD(go[i + 1] / .3), .1)), (1.25, 1.2, 1.15))
    for y0, y1, h in ((.025, .055, 0), (.0, .028, .215)):
        lo = [(x * 1.05, y0 if not h else tilt(x, h) + y0, z * 1.05) for x, z in shape]; hi = [(p[0], p[1] + y1 - y0, p[2]) for p in lo]; up = unit((h / .47, 1, 0)) if h else (0, 1, 0); mid = add(by(lo[2], .25), by(lo[8], .25), by(lo[5], .25), by(lo[6], .25)); flat(m, 'hickory', hi, add(mid, (0, y1 - y0, 0)), up, (.85, .8, .75)); flat(m, 'hickory', lo, mid, by(up, -1), (.5, .5, .5)); [m.quad('nails', lo[(i + 1) % N], lo[i], hi[i], hi[(i + 1) % N], ((.9, .95), (.1, .95), (.1, .05), (.9, .05)), (1, .95, .9)) for i in range(N)]
    m.stick('hide', (-.24, tilt(-.24, .215) + .035, 0), (-.06, tilt(-.06, .215) + .035, 0), .15, .016, (0, 0, 1), (.8, .75, .7)); [m.stick('forged', (x, 0, -.19), (x, 0.0125, .19), .05, .025, tint=IRON) for x in (-.22, .08)]; m.tube('forged', [(.15, .07, 0), (.24, .07, 0), (.36, .065, 0)], lambda t: .042 - .02 * min(1, t * 1.6), 8, .3, IRON, ends=True); m.turned('bright', (.17, .07, 0), [(.046, -.012), (.046, .012)], 9, 'x', (1.1, .9, .6))


# ---- thrown and caught ----
def catcher_cone(m):
    """the catcher's tin cone, mouth up, on its side handle, .34 across, .44 high"""
    m.turned('tin', (0, 0, 0), [(.03, .02), (.05, .03), (.165, .41), (.172, .42), (.165, .43)], 14, rep=2); m.turned('tin', (0, 0, 0), [(.16, .428), (.045, .04), (0, .035)], 14, rep=2, tint=(.55, .55, .55)); m.turned('forged', (0, 0, 0), [(0, 0), (.052, 0), (.055, .03), (.045, .035)], 10, tint=IRON); [m.turned('forged', (0, 0, 0), [(R + .001, y), (R + .006, y + .008), (R + .005, y + .02)], 14, tint=IRON) for y, R in ((.16, .092), (.3, .134))]
    m.tube('forged', smooth([(0, .36, .152), (0, .37, .2), (0, .3, .215), (0, .16, .19), (0, .1, .13), (0, .13, .085)], 2), .008, 6, .3, IRON); m.tube('hickory', [(0, .33, .213), (0, .2, .2)], .017, 7, .2, ends=True)
def tongs_(bent):
    def make(m):
        for s in (-1, 1): P = [(-.44, .02, s * .055), (-.2, .02, s * .04), (.18, .02, s * .014), (.225, .02, 0), (.27, .02, -s * .018), (.33, .02, -s * .024)] + ([(.38, .02, -s * .012), (.4, .02 + .03, -s * .007), (.405, .02 + .07, -s * .007)] if bent else [(.4, .02, -s * .016), (.45, .02, -s * .006)]); P = [add(p, (0, .009 * s * (1 if p[0] < .225 else -1 if p[0] > .225 else 0) * .6, 0)) for p in P]; m.tube('forged', P, lambda t: .0085 + .004 * math.exp(-((t - .5) * 6) ** 2), 6, .3, by(IRON, 1.05), ends=True)
        m.turned('bright', (.225, .02, 0), [(0, -.019), (.014, -.017), (.014, .017), (0, .019)], 8); m.tube('bright', [(.428 if not bent else .403, .02 if not bent else .088, 0), (.475 if not bent else .403, .02 if not bent else .135, 0)], .009, 6, .1, (1.0, .7, .5), ends=True)
    make.__name__ = 'tongs_bent' if bent else 'tongs_flat'; make.__doc__ = 'long tongs, lying, a rivet in their jaws'; return make
def head(m, at, l, w, tint=(1.1, 1.1, 1.1)): a, b = add(at, (0, 0, -l / 2)), add(at, (0, 0, l / 2)); m.turned('forged', at, [(w * .43, -l * .3), (w * .5, -l * .12), (w * .5, l * .12), (w * .43, l * .3)], 8, 'z', IRON); [m.turned('bright', at, [(0, s * l / 2), (w * .46, s * l / 2), (w * .5, s * l * .42), (w * .43, s * l * .28)][::s], 8, 'z', tint) for s in (-1, 1)]
def sledge(m):
    """a long hammer, lying, .86 long"""
    m.tube('hickory', smooth([(-.42, .034, 0), (-.1, .036, 0), (.2, .038, 0), (.44, .038, 0)], 1), lambda t: .017 + .004 * math.cos(t * 7), 7, .45, (1.1, 1.05, 1), ends=True); head(m, (.4, .038, 0), .19, .076)
def tap_hammer(m):
    """a small hammer to tap a rivet and hear whether it sits, lying, .4 long"""
    m.tube('hickory', [(-.2, .02, 0), (0, .02, 0), (.18, .021, 0)], lambda t: .013 - .003 * t, 7, .3, (1.1, 1.05, 1), ends=True); head(m, (.17, .022, 0), .11, .042); m.turned('bright', (.17, .022, -.05), [(.0, -.03), (.018, -.012), (.02, 0)], 8, 'z')
def keg(m, open_):
    L = [(.185, 0), (.205, .1), (.215, .22), (.21, .34), (.19, .46)]; m.turned('staves', (0, 0, 0), L, 16, rep=4, tint=(1.15, 1.1, 1.05)); [m.turned('forged', (0, 0, 0), [(R, y), (R + .006, y + .003), (R + .006, y + .03), (R, y + .033)], 16, rep=2, tint=IRON) for y, R in ((.02, .19), (.12, .207), (.31, .212), (.41, .199))]
    if open_: m.turned('staves', (0, 0, 0), [(.19, .46), (.172, .46), (.175, .36)], 16, rep=4, tint=(.7, .7, .7))
    else: m.turned('staves', (0, 0, 0), [(.19, .46), (.176, .46), (.176, .445)], 16, rep=4)
def rivet_keg(m):
    """an open keg, full of rivets, its lid leaning on it, .49 high"""
    keg(m, True); r = random.Random(6); heap(m, 'rivets', (0, .4, 0), .176, .07, r, 2, 12, .3, (1.2, 1.2, 1.2))
    for i in range(7): a, q = r.uniform(0, TAU), r.uniform(.0, .13); p = (math.cos(a) * q, .475 - q * .3, math.sin(a) * q); d = unit((r.uniform(-1, 1), r.uniform(.2, 1), r.uniform(-1, 1))); m.tube('bright', [p, add(p, by(d, .05))], .009, 5, .1, (.7, .65, .6)); m.tube('bright', [add(p, by(d, .046)), add(p, by(d, .053)), add(p, by(d, .062))], lambda t: .019 - .009 * t, 6, .1, (.75, .7, .65), ends=True)
    a = math.radians(68); n = (0, math.cos(a), math.sin(a)); c = (.03, .17, .262); s, t = (1, 0, 0), (0, math.sin(a), -math.cos(a)); R = [add(c, by(s, math.cos(i / 14 * TAU) * .178), by(t, math.sin(i / 14 * TAU) * .178)) for i in range(14)]; flat(m, 'lid', R, c, n, (1.15, 1.1, 1.05), .356); flat(m, 'lid', [add(p, by(n, -.018)) for p in R], add(c, by(n, -.018)), by(n, -1), (.6, .6, .6), .356); [m.quad('staves', R[i], R[(i + 1) % 14], add(R[(i + 1) % 14], by(n, -.018)), add(R[i], by(n, -.018))) for i in range(14)]
def rivet_keg_shut(m):
    """a keg with its lid nailed on, .46 high"""
    keg(m, False); flat(m, 'lid', [(math.cos(i / 16 * TAU) * .177, .448, math.sin(i / 16 * TAU) * .177) for i in range(16)], (0, .448, 0), (0, 1, 0), (1.15, 1.1, 1.05), .354)


# ---- lifted, laid by ----
def hoist(m):
    """a chain hoist: hang it from a beam by its upper hook; 1.6 long, its hand chain in a loop beside it"""
    def hook(c, s, k): m.tube('forged', smooth([add(c, by(p, s)) for p in ((0, 1.0 * k, 0), (0, .45 * k, 0), (.38, .12 * k, 0), (.42, -.32 * k, 0), (0, -.62 * k, 0), (-.4, -.32 * k, 0), (-.42, .0, 0))], 2), lambda t: s * (.17 - .1 * max(0, t - .55) / .45), 7, .3, IRON, ends=True)
    hook((0, -.085, 0), .09, -1); m.turned('red', (0, -.31, 0), [(0, -.075), (.1, -.07), (.13, -.05), (.13, .05), (.1, .07), (0, .075)], 16, 'z', (1.25, .3, .22), 2); m.stick('forged', (0, -.15, 0), (0, -.47, 0), .07, .17, tint=IRON); m.turned('forged', (0, -.31, .075), [(.05, 0), (.045, .02), (0, .025)], 10, 'z', IRON); m.turned('bright', (0, -.31, -.095), [(.0, -.03), (.115, -.028), (.12, -.02), (.105, 0), (.12, .02), (.115, .028)], 16, 'z')
    chain(m, 'bright', (-.055, -.4, 0), (-.012, -1.32, 0), .017); chain(m, 'bright', (.055, -.4, 0), (.012, -1.32, 0), .017); m.stick('forged', (0, -1.3, 0), (0, -1.41, 0), .07, .06, tint=IRON); hook((0, -1.5, 0), .085, 1)
    [chain(m, 'forged', (s * .115, -.31, -.095), (s * .105, -1.1, -.1), .011, IRON) for s in (-1, 1)]; pts = [(math.cos(math.pi * (1 + i / 4)) * .105, -1.1 + math.sin(math.pi * (1 + i / 4)) * .105, -.1) for i in range(5)]; [chain(m, 'forged', a, b, .011, IRON) for a, b in zip(pts, pts[1:])]
def plate_stack(m):
    """steel plates and angles on two sleepers, tied with wire, 1.8 long, .5 high"""
    [m.stick('staves', (x, .05, -.39), (x, .05, .39), .1, .1, tint=(.8, .75, .7)) for x in (-.6, .6)]; r = random.Random(3); y = .1
    for i, (l, d, h) in enumerate(((1.76, .74, .1), (1.7, .7, .085), (1.55, .66, .06))):
        x, z = r.uniform(-.02, .02), r.uniform(-.02, .02); lo, hi = (x - l / 2, y, z - d / 2), (x + l / 2, y + h, z + d / 2); v = .1 + i * .25; k = lambda L: ((.02, v + h * 3.6), (min(.98, L / 1.0), v + h * 3.6), (min(.98, L / 1.0), v), (.02, v))
        for q, L in (([(lo[0], lo[1], hi[2]), (hi[0], lo[1], hi[2]), hi, (lo[0], hi[1], hi[2])], l), ([(hi[0], lo[1], lo[2]), lo, (lo[0], hi[1], lo[2]), (hi[0], hi[1], lo[2])], l), ([(hi[0], lo[1], hi[2]), (hi[0], lo[1], lo[2]), (hi[0], hi[1], lo[2]), hi], d), ([lo, (lo[0], lo[1], hi[2]), (lo[0], hi[1], hi[2]), (lo[0], hi[1], lo[2])], d)): m.quad('plates', *q, k(L), (1.1, 1.05, 1.05))
        m.quad('blue', (lo[0], hi[1], hi[2]), (hi[0], hi[1], hi[2]), (hi[0], hi[1], lo[2]), (lo[0], hi[1], lo[2]), tint=(.8, .72, .7)); y += h
    for i, (z, w) in enumerate(((-.2, .1), (-.06, .1), (.1, .09), (.23, .09))): l = r.uniform(.76, .88); x = r.uniform(-.03, .03); a, b = (x - l, y, z), (x + l, y, z); m.stick('red' if i % 2 else 'forged', add(a, (0, .006, 0)), add(b, (0, .006, 0)), w, .012, (0, 0, 1), (1.1, .4, .3) if i % 2 else IRON); m.stick('red' if i % 2 else 'forged', add(a, (0, w / 2, -w / 2)), add(b, (0, w / 2, -w / 2)), w, .012, (0, 1, 0), (1.1, .4, .3) if i % 2 else IRON)
    [m.tube('bright', [(x, .09, .385), (x + .02, y + .02, .38), (x + .02, y + .1, .16), (x, y + .1, -.24), (x - .01, y + .01, -.38), (x, .09, -.385)], .007, 5, .3) for x in (-.36, .4)]
def work_lamp(m):
    """the Company's lamp on three legs, 2.15 high: cold and hard; its glass glows, the light is yours to set"""
    for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6): c, s = math.cos(a), math.sin(a); m.tube('forged', [(c * .02, 1.05, s * .02), (c * .43, 0, s * .43)], .015, 6, .6, IRON, ends=True); m.tube('forged', [(c * .02, .45, s * .02), (c * .26, .42, s * .26)], .008, 5, .4, IRON)
    m.tube('bright', [(0, .4, 0), (0, 1.8, 0)], .016, 7, .5); m.turned('forged', (0, 0, 0), [(.0, .98), (.04, .98), (.04, 1.1), (.022, 1.12)], 8, tint=IRON); m.turned('red', (0, 1.38, 0), [(.026, -.03), (.03, 0), (.026, .03)], 8, tint=(1.25, .3, .22))
    m.tube('forged', [(-.21, 1.96, 0), (-.21, 1.8, 0), (.21, 1.8, 0), (.21, 1.96, 0)], .012, 6, .4, IRON); a = math.radians(12)
    def lamp(k): k.turned('enamel', (0, 0, 0), [(.05, -.15), (.11, -.12), (.17, .0), (.19, .06), (.195, .06), (.195, .075), (.175, .075)], 16, 'z', (.8, .9, .85), 2); k.turned('bright', (0, 0, 0), [(.178, .072), (.1, .01), (0, -.01)], 16, 'z', (1.3, 1.3, 1.35)); k.turned('glassy', (0, 0, 0), [(.12, .03), (.07, .05), (0, .056)], 12, 'z', (.8, .92, 1)); [k.tube('forged', [(x, -math.sqrt(.185 ** 2 - x * x), .085), (x, math.sqrt(.185 ** 2 - x * x), .085)], .004, 4, .3, IRON) for x in (-.09, 0, .09)]; [k.turned('enamel', (0, 0, z), [(.075 - .1 * (-.1 - z), -.006), (.09, 0), (.075, .006)], 10, 'z') for z in (-.13, -.115)]
    m.set(lamp, (0, 1.97, 0), pitch=12); m.tube('cloth', smooth([(0, 1.95, -.15), (.03, 1.6, -.16), (.03, 1.2, -.05), (.1, .6, -.1), (.16, .05, -.26), (.3, .012, -.3)], 2), .009, 5, .3, (.4, .4, .4))


# ---- dinner and rest ----
def tier(m, y, full): m.turned('enamel', (0, 0, 0), [(.078, y), (.085, y + .008), (.085, y + .062), (.088, y + .066), (.085, y + .07)], 14, rep=2, tint=(1.05, 1.08, 1.05)); m.turned('enamel', (0, 0, 0), [(.085, y + .07), (.078, y + .066), (.078, y + .045)], 14, tint=(.8, .85, .8)) if full else None; flat(m, 'rice', [(math.cos(i / 12 * TAU) * .078, y + .046, math.sin(i / 12 * TAU) * .078) for i in range(12)], (0, y + .056, 0), (0, 1, 0), (1.3, 1.3, 1.25)) if full else None
def handle(m, top): m.stick('bright', (-.092, .0, 0), (-.092, top, 0), .018, .004, (0, 0, 1)); m.stick('bright', (.092, .0, 0), (.092, top, 0), .018, .004, (0, 0, 1)); m.tube('bright', smooth([(-.092, top, 0), (-.06, top + .06, 0), (.06, top + .06, 0), (.092, top, 0)], 2), .005, 5, .2); m.tube('hickory', [(-.045, top + .062, 0), (.045, top + .062, 0)], .011, 7, .2, ends=True)
def dinner_tins(m):
    """three tins on each other, with a handle, .32 high"""
    [tier(m, i * .07, False) for i in range(3)]; m.turned('enamel', (0, 0, 0), [(.089, .208), (.09, .222), (.06, .234), (0, .238)], 14, tint=(1.1, 1.12, 1.1)); handle(m, .235)
def dinner_open(m):
    """the same, opened: two tins with rice and greens beside each other, the lid with chopsticks before them, .4 wide"""
    m.set(lambda k: (tier(k, 0, False), tier(k, .07, True), handle(k, .16)), (-.1, 0, -.03)); m.set(lambda k: (tier(k, 0, True), [k.pillow('canvas', (math.cos(i * 1.3) * .04, .045, math.sin(i * 1.3) * .04), (.045, .03, .035), 2, 3, ((.7, 1.2, .5) if i % 2 else (1.6, .8, .5))) for i in range(5)]), (.1, 0, -.01)); m.set(lambda k: k.turned('enamel', (0, 0, 0), [(0, .003), (.06, .004), (.09, .014), (.092, .022), (.085, .02), (.06, .009), (0, .008)], 14), (.03, 0, .13)); [m.tube('hickory', [(-.1, .026 + .002 * i, .12 + i * .012), (.14, .027, .125 + i * .016)], .0035, 5, .3, ends=True) for i in (0, 1)]
def tool_bag(m):
    """a canvas bag, open, with drift pins, spanners and a hammer's handle in it, .5 wide, .35 high"""
    X, Z, H = .23, .12, .2; n = 5; f = lambda s, t, h: ((t * 2 - 1) * X * (1 - .06 * h), H * h, s * Z * (1 + .25 * math.sin(math.pi * t) * (1 - .3 * h)))
    for s in (-1, 1):
        for i in range(n):
            for h0, h1 in ((0, .5), (.5, 1)): q = [f(s, i / n, h0), f(s, (i + 1) / n, h0), f(s, (i + 1) / n, h1), f(s, i / n, h1)]; u = [(.02 + .96 * a, .98 - .9 * b) for a, b in ((i / n, h0), ((i + 1) / n, h0), ((i + 1) / n, h1), (i / n, h1))]; q, u = (q, u) if s > 0 else ([q[1], q[0], q[3], q[2]], [u[1], u[0], u[3], u[2]]); m.quad('canvas', *q, u, (1.2, 1.18, 1.12)); m.quad('canvas', *[add(q[k], (0, 0, -s * .006)) for k in (1, 0, 3, 2)], [u[k] for k in (1, 0, 3, 2)], (.6, .6, .55))
        m.quad('canvas', *([f(1, 1, 0), f(-1, 1, 0), f(-1, 1, 1), f(1, 1, 1)] if s > 0 else [f(-1, 0, 0), f(1, 0, 0), f(1, 0, 1), f(-1, 0, 1)]), tint=(1.05, 1.02, .98)); m.tube('hide', smooth([(-.11, .13, s * .142), (-.1, .24, s * .13), (-.06, .3 - .06 * (s < 0), s * (.09 + .07 * (s < 0))), (.06, .3 - .06 * (s < 0), s * (.09 + .07 * (s < 0))), (.1, .24, s * .13), (.11, .13, s * .142)], 2), .011, 5, .3, (1.1, 1.05, 1)); m.stick('hide', (-X * .97, H - .005, s * .118), (X * .97, H - .005, s * .118), .03, .012, (0, 1, 0))
    m.quad('cloth', (-X, .1, Z), (X, .1, Z), (X, .1, -Z), (-X, .1, -Z), tint=(.3, .3, .3)); [m.tube('bright', [(x, .08, z), (x + dx, h, z + dz)], lambda t: .013 - .006 * t, 6, .2, (1.05, 1, 1), ends=True) for x, z, dx, dz, h in ((-.15, .03, -.04, .02, .31), (-.1, -.04, -.01, -.03, .29), (-.05, .05, .02, .03, .27))]; m.tube('hickory', [(.1, .05, -.02), (.19, .35, -.05)], .015, 7, .3, ends=True)
    for x, z, h, w in ((.03, -.02, .32, .034), (.09, .05, .29, .028)): m.stick('forged', (x, .06, z), (x + .02, h - .02, z), .022, .008, tint=(1.9, 1.9, 1.9)); [m.stick('forged', (x + .02 + s * w * .55, h - .03, z), (x + .022 + s * w * .6, h + .022, z), w * .5, .01, tint=(1.9, 1.9, 1.9)) for s in (-1, 1)]
def beam_hammock(m):
    """striped cloth slung between two hooks 3.1 m from each other, a blanket hanging over its side; the hooks are its highest points, .7 over its lowest"""
    L, D, n, k = 1.5, .62, 12, 6; r = random.Random(1)
    def f(t, v): x = (t * 2 - 1) * 1.12; e = abs(t * 2 - 1); w = .36 * (1 - .75 * e ** 3); y = .08 + .34 * e ** 2; a = (v * 2 - 1); return (x, y + .2 * a * a * (1 - .7 * e), a * w)
    for i in range(n):
        for j in range(k): c = [(i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j)]; q = [f(a / n, b / k) for a, b in c]; u = [(.02 + .96 * b / k, FOLD(a / n * 2.5)) for a, b in c]; m.quad('ticking', *q, u, (1.15, 1.12, 1.08)); m.quad('ticking', *[add(p, (0, -.006, 0)) for p in (q[1], q[0], q[3], q[2])], [u[1], u[0], u[3], u[2]], (.85, .82, .8))
    for s in (-1, 1): t = (s + 1) / 2; hook = (s * L, .7, 0); [m.tube('rice', [f(t, j / k), add(hook, (-s * .06, -.02, 0))], .005, 4, .3) for j in range(k + 1)]; m.tube('forged', smooth([add(hook, (-s * .08, -.03, 0)), add(hook, (-s * .03, -.05, 0)), hook, add(hook, (s * .045, 0, 0))], 1), .01, 6, .2, IRON, ends=True)
    for i in range(3, 8):
        for (v0, d0), (v1, d1) in (((.35, 0), (.65, 0)), ((.65, 0), (1.0, 0)), ((1.0, 0), (1.0, .34))): g = lambda a, v, d: add(f(a / n, v), (0, .022 - d, .012 + (.03 * math.sin(a * 2.1) + .01 if d else 0))); e = {.35: .02, .65: .3, 1.0: .62}; u = lambda a, v, d: (.02 + .96 * (a - 3) / 5, .98 if d else e[v]); q = [g(i, v1, d1), g(i + 1, v1, d1), g(i + 1, v0, d0), g(i, v0, d0)]; both(m, 'blanket', *q, uv=(u(i, v1, d1), u(i + 1, v1, d1), u(i + 1, v0, d0), u(i, v0, d0)), tint=(1.15, 1.1, 1.1))
    m.pillow('cloth', (-.78, .245, 0), (.3, .1, .36), 3, 3, (1.3, 1.25, 1.15))


THINGS = [rivet_forge, foot_bellows, catcher_cone, tongs_(False), tongs_(True), sledge, tap_hammer, rivet_keg, rivet_keg_shut, hoist, dinner_tins, dinner_open, tool_bag, beam_hammock, plate_stack, work_lamp]
if __name__ == '__main__': write(OUT, Rivet, THINGS)
