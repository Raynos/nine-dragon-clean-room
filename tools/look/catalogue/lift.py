"""The moving pieces of Mrs Yiu's lift in the Well, for her fight (src/foes/bosses/yiu.ts): the lever, the stand it turns in, the counterweight that comes past, its
cables. They wear iron and brass of the foundry's, the hoist's and the opera house's sheets.

  python3 -I tools/look/catalogue/lift.py <painted> <out>    then make.mjs with lift.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, by, flat, kit, write, TAU
PAINTED, OUT = sys.argv[1:3]
CELLS = ['wicker', 'redtin', 'satchel', 'planks', 'straw', 'blue_rope', 'green', 'cast', 'slag', 'embers', 'riveted', 'sand', 'granite', 'bark', 'leaves', 'ribbon']
OF = lambda sheet, i: (f'{PAINTED}/{sheet}/mockup.png', (i % 4 * 256 + 6, i // 4 * 256 + 6, i % 4 * 256 + 250, i // 4 * 256 + 250))
Lift = kit(f'{PAINTED}/slag/mockup.png', CELLS, {}, (), {'forged': OF('foundry', 1), 'brass': OF('ruin', 9)})
IRON, RUST, WORN = (1.9, 1.82, 1.72), (1.95, 1.35, .95), (1.5, 1.4, 1.2)


def lever_handle(m):
    """a brass lever, its grip worn bright: it turns about z, .1 over its lowest point; the grip's middle is .55 above that"""
    y = .1; m.stick('brass', (0, y - .1, 0), (0, y + .06, 0), .075, .026, tint=(.8, .74, .66)); m.stick('brass', (0, y + .05, 0), (0, y + .47, 0), .046, .024, tint=(.95, .9, .8), skip='ab')
    m.turned('brass', (0, y + .455, 0), [(.0, 0), (.024, 0), (.03, .012), (.021, .024), (.0245, .07), (.0245, .13), (.02, .16), (.031, .18), (.026, .205), (0, .214)], 12, tint=WORN)
    m.turned('brass', (0, y, 0), [(0, -.03), (.05, -.03), (.052, -.02), (.052, .02), (.05, .03), (0, .03)], 14, 'z', tint=(.9, .84, .74)); m.turned('forged', (0, y, 0), [(0, -.044), (.02, -.044), (.02, .044), (0, .044)], 6, 'z', tint=IRON)
    m.stick('forged', (.036, y + .12, 0), (.036, y + .43, 0), .01, .01, tint=IRON); m.stick('forged', (.036, y + .42, 0), (.07, y + .52, 0), .02, .012, (0, 0, 1), IRON)
def lever_stand(m):
    """the cast stand with its toothed arc: .54 wide, .85 high; the lever's axis goes through it .5 over the floor, the arc stands behind the lever"""
    c = IRON; ax = (0, .5); f = lambda a, R, z: (ax[0] + math.sin(a) * R, ax[1] + math.cos(a) * R, z)
    m.slab('cast', (-.27, 0, -.17), (.27, .045, .17), tint=c, skip=''); m.slab('cast', (-.2, .045, -.12), (.2, .075, .12), tint=by(c, 1.1))
    for x in (-.225, .225):
        for z in (-.125, .125): m.turned('forged', (x, .045, z), [(.02, 0), (.02, .018), (0, .02)], 6, tint=RUST)
    for z0 in (-.082, .058): m.stick('cast', (-.13, .07, z0 + .012), (-.035, .5, z0 + .012), .06, .024, tint=c); m.stick('cast', (.13, .07, z0 + .012), (.035, .5, z0 + .012), .06, .024, tint=c); m.stick('cast', (-.1, .23, z0 + .012), (.1, .23, z0 + .012), .024, .04, (0, 0, 1), c); m.turned('cast', (0, .5, z0 + .012), [(0, -.016), (.062, -.016), (.062, .016), (0, .016)], 14, 'z', tint=by(c, 1.1))
    n, A, z0, z1 = 14, .72, -.082, -.058
    for i in range(n):
        a, b = -A + 2 * A * i / n, -A + 2 * A * (i + 1) / n; d = a + (b - a) * .55; r0, r1, r2 = .268, .318, .345
        for q in ((f(a, r0, z1), f(b, r0, z1), f(b, r1, z1), f(a, r1, z1)), (f(a, r1, z1), f(d, r1, z1), f(d, r2, z1), f(a, r2, z1)), (f(a, r1, z1), f(a, r2, z1), f(a, r2, z0), f(a, r1, z0)), (f(a, r2, z1), f(d, r2, z1), f(d, r2, z0), f(a, r2, z0)), (f(d, r2, z1), f(d, r1, z1), f(d, r1, z0), f(d, r2, z0)), (f(d, r1, z1), f(b, r1, z1), f(b, r1, z0), f(d, r1, z0)), (f(b, r0, z1), f(a, r0, z1), f(a, r0, z0), f(b, r0, z0)), (f(b, r0, z0), f(a, r0, z0), f(a, r1, z0), f(b, r1, z0))): m.quad('brass', *q, ((.1, .4), (.35, .4), (.35, .15), (.1, .15)), (.95, .9, .8))
    for s in (-1, 1): m.stick('cast', f(s * .2, .05, -.07), f(s * .62, .29, -.07), .03, .02, tint=c)
def counterweight(m):
    """four tonnes of iron: eighteen plates in a riveted frame, .62 x 2.1 x 1.7, rust on their edges, two eyes for the cables at z -.45 and .45"""
    r = random.Random(8); X, Z, H = .31, .85, 2.1; n = 18; y0, y1 = .12, 1.84
    for i in range(n):
        h = (y1 - y0) / n; y = y0 + i * h; dx, dz = r.uniform(-.012, .012), r.uniform(-.012, .012); t = by(RUST if r.random() < .3 else IRON, r.uniform(.75, 1.1)); m.outside('cast', (-.265 + dx, y + .004, -.76 + dz), (.265 + dx, y + h - .004, .76 + dz), 'xXzZY', t, ((FOLD_(i), .3 + .3 * (i % 2)), (1 - FOLD_(i), .3 + .3 * (i % 2)), (1 - FOLD_(i), .18 + .3 * (i % 2)), (FOLD_(i), .18 + .3 * (i % 2))))
    for s in (-1, 1):
        m.outside('riveted', (-X, 0, s * Z - (.09 if s > 0 else 0)), (X, H - .1, s * Z + (.09 if s < 0 else 0)), 'xXzZ', IRON, ((.02, .98), (.98, .98), (.98, .02), (.02, .02)))
        m.outside('riveted', (s * X - (.03 if s > 0 else 0), .84, -Z + .09), (s * X + (.03 if s < 0 else 0), .98, Z - .09), 'xXyY', IRON, ((.02, .4), (.98, .4), (.98, .15), (.02, .15)))
    m.outside('riveted', (-X, 0, -Z + .09), (X, .12, Z - .09), 'xXyY', IRON, ((.02, .4), (.98, .4), (.98, .15), (.02, .15))); m.outside('riveted', (-X, 1.85, -Z + .09), (X, 2.0, Z - .09), 'xXyY', IRON, ((.02, .4), (.98, .4), (.98, .15), (.02, .15)))
    for z in (-.45, .45): m.slab('forged', (-.09, 2.0, z - .09), (.09, 2.03, z + .09), tint=IRON); m.tube('forged', [(math.cos(a) * .05, 2.045 + math.sin(a) * .042, z) for a in (i / 8 * TAU for i in range(8))], .013, 5, .3, IRON, closed=True)
    for s in (-1, 1):
        for y in (.3, 1.65): m.stick('brass', (0, y, s * .845), (0, y + .2, s * .845), .16, .02, (1, 0, 0), (.8, .72, .6))
def weight_cable(m):
    """one steel cable, 4 m, greasy, twisted; its foot in the counterweight's eye, the next on top of it"""
    for k in range(3): m.tube('forged', [(math.cos(a) * .012, y, math.sin(a) * .012) for y, a in ((i / 16 * 4, i / 16 * TAU * 2 + k * TAU / 3) for i in range(17))], .014, 4, .5, (1.3, 1.25, 1.2))
FOLD_ = lambda i: .03 + (i % 3) * .05


if __name__ == '__main__': write(OUT, Lift, [lever_handle, lever_stand, counterweight, weight_cable])
