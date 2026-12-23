"""What people leave on the landings of the long public stairs: letterboxes, a tap, a mended bench, a shrine on the wall, a caged bird, washing, a load that
was half carried up, herbs in tins. One painted sheet of its own, four cut-outs of older ones. No writing, names or numbers on anything.

  python3 -I tools/look/catalogue/landing.py <painted> <out>    then make.mjs with landing.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, cross, flat, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['green', 'cream', 'bench', 'pine', 'lacquer', 'lotus', 'tiles', 'zinc', 'quilt', 'trunk', 'bamboo', 'wicker', 'herbs', 'tin', 'plumes', 'brass']
OF = lambda sheet, box: (f'{PAINTED}/{sheet}/mockup.png', box)
flame = Image.new('RGB', (32, 32)); flame.putdata([(255, int(150 + 90 * y / 31), int(50 + 110 * y / 31)) for y in range(32) for _ in range(32)])
Landing = kit(f'{PAINTED}/landing/mockup.png', CELLS, {'soil': (530, 190, 750, 246)}, ('bench', 'pine', 'lacquer', 'cord', 'plumes'), {'flame': flame, 'cord': OF('moving', (780, 850, 1010, 880)), 'linen': OF('moving', (4, 4, 252, 252)), 'tick': OF('moving', (516, 4, 764, 252)), 'shirt': OF('keeper', (518, 774, 762, 1018))})
IRON, DARK = (.5, .45, .42), (.2, .17, .15)
UP = ((.02, .98), (.98, .98), (.98, .02), (.02, .02))


def wall_shrine(m):
    """a little house for a lamp, on two brackets; .5 wide, .72 high, .32 deep, its back to the wall"""
    X, d = .2, .24; [m.stick('lacquer', (x, .14, .0), (x, .14, .25), .035, .035, tint=(.8, .75, .7)) for x in (-.16, .16)]; [m.stick('lacquer', (x, .0, .015), (x, .14, .2), .03, .03, tint=(.7, .65, .6)) for x in (-.16, .16)]
    m.stick('lacquer', (-.23, .165, .135), (.23, .165, .135), .27, .025, (0, 0, 1)); m.quad('lotus', (-X, .178, .012), (X, .178, .012), (X, .56, .012), (-X, .56, .012), UP); [m.stick('lacquer', (x, .178, .11), (x, .56, .11), .19, .016, (0, 0, 1), (.85, .85, .85)) for x in (-X, X)]; [m.stick('lacquer', (x, .178, d), (x, .55, d), .026, .026, tint=(1.15, 1.1, 1.05)) for x in (-X, X)]
    m.stick('lacquer', (-.22, .55, d), (.22, .55, d), .04, .022, (0, 1, 0), (1.15, 1.1, 1.05)); m.stick('lacquer', (-.2, .2, d + .006), (.2, .2, d + .006), .035, .012, (0, 1, 0)); eave, top = .56, .7
    m.quad('tiles', (-.26, eave, .325), (.26, eave, .325), (.24, top, .02), (-.24, top, .02), ((.02, .7), (.98, .7), (.98, .02), (.02, .02))); m.quad('lacquer', (.26, eave - .012, .32), (-.26, eave - .012, .32), (-.24, top - .02, .0), (.24, top - .02, .0), tint=(.5, .5, .5)); m.stick('tiles', (-.255, top + .005, .02), (.255, top + .005, .02), .04, .035, (0, 0, 1), (.8, .85, .8)); m.stick('tiles', (-.265, eave - .004, .325), (.265, eave - .004, .325), .022, .016, (0, 1, 0), (.7, .75, .7))
    for s in (-1, 1): m.quad('lacquer', *[(s * .238, y, z) for y, z in (((.56, .02), (.56, .3), (.6, .24), (.69, .02)) if s < 0 else ((.56, .3), (.56, .02), (.69, .02), (.6, .24)))], tint=(.7, .7, .7))
    m.turned('brass', (0, .178, .15), [(.03, 0), (.05, .02), (.052, .045), (.044, .045), (0, .036)], 10); [m.tube('lacquer', [(x, .21, .15 + z), (x * 1.4, .32, .15 + z * 1.5)], .003, 3, .1, (.8, .6, .5)) for x, z in ((-.014, 0), (.004, .01), (.018, -.006))]
    [m.turned('cream', (x, .178, .19), [(.014, 0), (.02, .028), (.016, .028), (0, .02)], 7, tint=(1.1, 1.1, 1.1)) for x in (-.05, .0, .05)]
    for x in (-.13, .13): m.turned('brass', (x, .178, .12), [(.03, 0), (.012, .015), (.012, .05), (.03, .06)], 8); m.turned('flame', (x, .238, .12), [(.024, 0), (.034, .03), (.03, .075), (.016, .09), (0, .09)], 8)
    for q in ((.105, .025), (.085, .055)): m.pillow('plumes', (q[0], .178, .19 + q[1] * .3), (.036, .034, .036), 3, 2.2, (1.5, .8, .3))
def mended_bench(m):
    """an old bench with a new board, a new leg and rope round its crack; 1.35 x .36, .43 high"""
    Y, L = .43, .675; m.stick('bench', (-L, Y - .02, .09), (L, Y - .02, .09), .17, .04, (0, 0, 1), size=1.35); m.stick('pine', (-L + .02, Y - .018, -.09), (L - .05, Y - .018, -.09), .165, .036, (0, 0, 1), size=1.3)
    for x, z, mat, t in ((-.52, .12, 'bench', (.8, .78, .75)), (-.52, -.12, 'bench', (.8, .78, .75)), (.52, .12, 'pine', (.95, .93, .9)), (.52, -.12, 'bench', (.8, .78, .75))): m.stick(mat, (x * 1.06, 0, z * 1.15), (x, Y - .04, z), .055, .05, tint=t)
    [m.stick('bench', (x, Y - .07, -.15), (x, Y - .07, .15), .06, .03, (0, 1, 0), (.75, .72, .7)) for x in (-.52, .52)]; m.stick('bench', (-.53, .15, 0), (.53, .15, 0), .05, .035, (0, 1, 0), (.75, .72, .7)); m.stick('pine', (-.02, Y - .055, .015), (.02, Y - .055, .165), .22, .02, (1, 0, 0))
    for k in range(4): x = -.045 + k * .017; m.tube('cord', [(x, Y + .004, .0), (x, Y + .004, .178), (x, Y - .07, .18), (x, Y - .07, 0)], .008, 4, .12, closed=True)
def wall_tap(m):
    """a water pipe on the rock with a brass tap, a bucket full under it and an empty one; 1 wide, 1.15 high, .42 deep"""
    m.tube('zinc', [(.06, 0, .05), (.06, 1.12, .05)], .028, 8, .4, IRON, ends=True); m.tube('zinc', smooth([(.06, .8, .05), (.06, .8, .1), (.06, .8, .16)], 1), .021, 7, .3, (.6, .55, .5)); [m.outside('zinc', (.02, y, 0), (.1, y + .03, .072), 'xXzZY', (.55, .5, .48)) for y in (.3, 1.0)]; m.turned('zinc', (.06, .78, .05), [(.026, 0), (.03, .01), (.03, .035), (.026, .045)], 7, tint=IRON)
    m.turned('brass', (.06, .8, .13), [(.0, 0), (.024, 0), (.024, .05), (.018, .07), (0, .07)], 9, 'z', (1.25, 1.2, 1.1)); m.tube('brass', smooth([(.06, .8, .19), (.06, .795, .235), (.06, .745, .245)], 1), .013, 7, .2, (1.25, 1.2, 1.1), ends=True); m.tube('brass', [(.06, .81, .165), (.06, .86, .165)], .007, 5, .1); m.tube('brass', [(.015, .862, .165), (.105, .862, .165)], .008, 5, .1, (1.3, 1.2, 1.1), ends=True)
    m.tube('plumes', [(.06, .742, .245), (.06, .7, .245)], .003, 4, .1, (.9, 1.0, 1.1)); pail(m, (.05, 0, .24), .145, .27, .235); pail(m, (-.27, 0, .22), .13, .25, None)
    m.tube('zinc', [(.3, .92, .0), (.3, .92, .04), (.3, .945, .045)], .005, 4, .1, IRON); m.turned('cream', (.3, .81, .05), [(.036, 0), (.04, .075), (.036, .075), (.034, .01), (0, .008)], 9, tint=(1.05, 1.02, .95)); m.tube('cream', [(.3, .825, .09), (.3, .85, .112), (.3, .872, .09)], .006, 4, .1); m.stick('bench', (.16, .92, .012), (.4, .92, .012), .06, .024, (0, 1, 0), (.8, .75, .7))
def pail(m, at, R, h, water):
    m.turned('zinc', at, [(0, .008), (R * .74, .0), (R, h), (R + .008, h), (R + .008, h - .014), (R - .006, h - .01)], 14, tint=(1.0, 1.0, .98)); m.turned('zinc', add(at, (0, .01, 0)), [(R * .72, 0), (R - .004, h - .012)], 14, tint=(.55, .55, .55), v=(1, 0)); flat(m, 'zinc', [add(at, (math.cos(i / 10 * TAU) * R * .95, water or .02, math.sin(i / 10 * TAU) * R * .95) if water else (math.cos(i / 10 * TAU) * R * .74, .015, math.sin(i / 10 * TAU) * R * .74)) for i in range(10)], add(at, (0, water or .015, 0)), (0, 1, 0), (.32, .4, .42) if water else (.4, .4, .4))
    q = R * 1.02; m.tube('zinc', smooth([add(at, (-q, h - .02, 0)), add(at, (-q * .8, h - .03, q * .75)), add(at, (0, h - .035, q * 1.1)), add(at, (q * .8, h - .03, q * .75)), add(at, (q, h - .02, 0))], 1), .005, 4, .2, (.7, .68, .66))
def boxes(m, X, Z, y0, cols, rows, seed, odd):
    r = random.Random(seed); w, h = 2 * X / cols, .205; H = rows * h; m.outside('bench', (-X - .03, y0 - .03, 0), (X + .03, y0 + H + .03, Z - .02), 'xXyY', (.7, .67, .62)); m.quad('bench', (-X, y0, Z - .03), (X, y0, Z - .03), (X, y0 + H, Z - .03), (-X, y0 + H, Z - .03), tint=DARK)
    [m.stick('bench', (x, y0 - .03, Z - .015), (x, y0 + H + .03, Z - .015), .03, .035, tint=(.95, .9, .85)) for x in (-X - .015, X + .015)]; [m.stick('bench', (-X - .03, y, Z - .015), (X + .03, y, Z - .015), .03, .035, (0, 1, 0), (.95, .9, .85)) for y in (y0 - .015, y0 + H + .015)]
    for i in range(cols):
        for j in range(rows):
            x0, y = -X + i * w + .005, y0 + j * h + .005; x1, y1 = x0 + w - .01, y + h - .01; k = r.uniform(.8, 1.12); t = (k, k * r.uniform(.96, 1.04), k * r.uniform(.92, 1.02)); mat = 'cream' if r.random() < .4 else 'green'; what = odd.get((i, j))
            if what == 'gone': m.outside('cream', (x0 + .03, y + .004, Z - .029), (x1 - .05, y + .05, Z - .01), 'ZY', (.95, .92, .85)); continue
            if what == 'open': a = 1.9; d = (math.cos(a) * (x1 - x0), 0, math.sin(a) * (x1 - x0)); m.sheet3(mat, (x0, y, Z), add((x0, y, Z), d), add((x0, y1, Z), d), (x0, y1, Z), UP, t, .6); m.outside('linen', (x0 + .03, y + .004, Z - .029), (x1 - .03, y + .03, Z - .008), 'ZY', (.9, .88, .82)); continue
            z = Z + r.uniform(0, .005); m.quad(mat, (x0, y, z), (x1, y, z), (x1, y1, z), (x0, y1, z), UP, t); m.quad(mat, (x0, y1, z), (x1, y1, z), (x1, y1, Z - .02), (x0, y1, Z - .02), ((.02, .06), (.98, .06), (.98, .02), (.02, .02)), by(t, .8))
            if what == 'post': m.stick('linen', (x0 + w * .3, y + h * .69, z - .01), (x0 + w * .33, y + h * .72, z + .05), .1, .008, (1, 0, 0), (1.1, 1.07, 1))
def letter_wall(m):
    """twelve letterboxes in an old frame under a tin roof, one open, one without its door; 1.24 wide, .85 high, .3 deep with the roof"""
    boxes(m, .56, .13, .03, 4, 3, 5, {(1, 2): 'open', (3, 0): 'gone', (0, 1): 'post', (2, 0): 'post'}); m.quad('zinc', (-.64, .73, .25), (.64, .73, .25), (.64, .84, .0), (-.64, .84, .0), tint=(.8, .75, .7)); m.quad('zinc', (.64, .722, .25), (-.64, .722, .25), (-.64, .83, .0), (.64, .83, .0), tint=(.35, .33, .32)); [m.stick('bench', (x, .67, .1), (x, .735, .2), .025, .025, tint=(.7, .66, .6)) for x in (-.56, .56)]
def letter_row(m):
    """three letterboxes on a board, .88 wide, .27 high, .13 deep"""
    boxes(m, .41, .12, .03, 3, 1, 12, {(1, 0): 'post'})
def wall_cage(m):
    """a caged finch on a bamboo arm from the wall; .4 wide, .74 high, .46 deep"""
    C, R = .25, .17; at = (0, 0, C); m.stick('bench', (0, .5, .012), (0, .74, .012), .09, .024, tint=(.8, .76, .7)); m.tube('bamboo', [(0, .66, .02), (0, .705, C + .02)], .013, 6, .3, ends=True); m.tube('bamboo', [(0, .53, .02), (0, .675, .15)], .009, 5, .3, (.85, .8, .75)); m.tube('brass', [(0, .7, C), (0, .665, C + .012), (0, .635, C)], .005, 4, .1)
    m.turned('wicker', at, [(R - .012, .0), (R + .008, 0), (R + .008, .045), (R - .008, .045), (0, .022)], 14, rep=3, tint=(.85, .8, .72)); [m.turned('bamboo', add(at, (0, y, 0)), [(q + .001, 0), (q + .007, .005), (q + .001, .01)], 14, rep=2, tint=(.8, .7, .6)) for y, q in ((.2, R), (.4, R), (.525, .115))]
    for i in range(18): a = i / 18 * TAU; c, s = math.cos(a), math.sin(a); m.tube('bamboo', [add(at, p) for p in ((c * R, .04, s * R), (c * R, .41, s * R), (c * .115, .53, s * .115), (c * .012, .6, s * .012))], .0034, 3, .3, (1.1, 1.0, .9))
    m.turned('lacquer', add(at, (0, .59, 0)), [(.024, 0), (.024, .015), (.008, .03), (0, .05)], 8); m.tube('bamboo', [(-R, .17, C), (R, .17, C)], .007, 5, .3); m.turned('tin', add(at, (-.11, .035, .05)), [(.022, 0), (.026, .035), (.022, .035), (0, .025)], 7)
    b = (.035, .222, C); m.pillow('plumes', add(b, (0, -.04, 0)), (.09, .068, .058), 3, 2.2, (1.25, 1.15, .8)); m.pillow('plumes', add(b, (.036, .008, 0)), (.046, .044, .044), 3, 2.2, (1.35, 1.2, .8)); m.stick('brass', add(b, (.056, .03, 0)), add(b, (.071, .026, 0)), .008, .008, tint=(1.3, .8, .4)); both(m, 'plumes', add(b, (-.105, -.035, -.013)), add(b, (-.105, -.035, .013)), add(b, (-.03, .005, .015)), add(b, (-.03, .005, -.015)), tint=(.6, .55, .4)); [m.turned('brass', add(b, (.047, .034, z)), [(.004, -.002), (.004, .002), (0, .003)], 4, 'z', (.1, .1, .1)) for z in (-.021, .021)]
    cloth = [(-.15, .6, C - .06), (.02, .635, C - .09), (.14, .52, C - .13), (-.17, .42, C - .13)]; both(m, 'quilt', cloth[3], cloth[2], cloth[1], cloth[0], tint=(.95, .9, .9))
def lidded(m, w, h, d, tint=W):
    m.outside('trunk', (-w / 2, 0, -d / 2), (w / 2, h, d / 2), 'xXzZY', tint); [m.stick('bench', (-w / 2 - .006, y, s * d / 2), (w / 2 + .006, y, s * d / 2), .025, .014, (0, 1, 0), (.55, .5, .46)) for y in (.014, h - .012, h * .72) for s in (-1, 1)]; [m.tube('cord', [(s * (w / 2 + .004), h * .5, -.07), (s * (w / 2 + .03), h * .44, -.03), (s * (w / 2 + .03), h * .44, .03), (s * (w / 2 + .004), h * .5, .07)], .009, 5, .1) for s in (-1, 1)]
def rope(m, w, d, h, x, r=.009): m.tube('cord', [(x, 0.004, d / 2 + .008), (x, h, d / 2 + .008), (x, h + .008, d / 2 - .02), (x, h + .008, -d / 2 + .02), (x, h, -d / 2 - .008), (x, .004, -d / 2 - .008)], r, 4, .12)
def folded(m, w, h, d, n, mat, tint=W):
    """something folded, its folded edge to the front"""
    for k in range(n): m.pillow(mat, (0, h * k / n, 0), (w * (1 - .02 * (k % 2)), h / n * 1.06, d * (1 - .015 * k)), 3, 5, by(tint, 1 - .05 * (k % 2)))
def half_carried(m):
    """a trunk, a quilt and a basket roped together, set down on the way up with the carrying pole still in the ropes; .95 x .42, 1.02 high; its pole 1.5 long"""
    lidded(m, .82, .4, .4); m.set(lambda k: folded(k, .7, .2, .36, 3, 'quilt'), (.02, .4, 0), 0, 2); m.set(lambda k: (k.turned('wicker', (0, 0, 0), [(.12, 0), (.16, .2), (.168, .21), (.155, .21), (.12, .03), (0, .03)], 12, rep=2), k.set(lambda q: folded(q, .22, .1, .2, 2, 'linen', (.9, .87, .8)), (0, .13, 0), 0, 30)), (-.14, .6, 0)); m.set(lambda k: (k.turned('zinc', (0, 0, 0), [(.075, 0), (.08, .11), (.07, .12), (0, .125)], 10, tint=(.9, .85, .8)), k.turned('zinc', (0, .12, 0), [(.012, 0), (.014, .02), (0, .025)], 6)), (.2, .6, .03))
    [rope(m, .82, .4, .6, x) for x in (-.27, .3)]; m.tube('bamboo', [(-.72, .74, -.13), (0, .73, -.13), (.74, .7, -.13)], .02, 7, .4, ends=True); [m.tube('cord', [(x, .61, -.1), (x + .01, .71, -.108), (x, .757, -.13), (x - .01, .71, -.152), (x, .61, -.15)], .008, 4, .12) for x in (-.27, .3)]
def left_trunk(m):
    """what was to be fetched with the second walk: a small trunk with a rolled mat on it, .66 x .36, .52 high"""
    lidded(m, .62, .32, .34, (1.1, 1.05, 1)); m.turned('tick', (0, .42, .01), [(.0, -.33), (.094, -.325), (.1, -.3), (.1, .3), (.094, .325), (0, .33)], 11, 'x', (1, .95, .9), rep=2); [m.tube('cord', [(x, .42 + math.cos(a / 8 * TAU) * .1, .01 + math.sin(a / 8 * TAU) * .1) for a in range(8)], .007, 4, .12, closed=True) for x in (-.18, .19)]
def bush(m, at, R, h, seed, tint=W):
    """mint or coriander: pointed leaves all round a low dark bush"""
    r = random.Random(seed); m.pillow('herbs', at, (R * 1.75, h * .62, R * 1.75), 3, 2, by(tint, .62), 1); G = TAU * .381966; n = 44
    for i in range(n):
        t = (i + .5) / n; up = 1 - t * .95; a = i * G; c, s = math.cos(a), math.sin(a); f = math.sqrt(max(0, 1 - up * up)); o = (c * f, up, s * f); q = add(at, (c * f * R * .72, h * (.12 + .5 * up), s * f * R * .72)); l = R * r.uniform(.5, .8); d = unit(add(by(o, .8), (r.uniform(-.3, .3), .35, r.uniform(-.3, .3)))); w = by(unit(cross(d, o) if abs(cross(d, o)[0]) + abs(cross(d, o)[2]) > .05 else (s, 0, -c)), l * .3); k = add(q, by(d, l * .45)); u, v = r.uniform(.42, .8), r.uniform(.2, .8); both(m, 'herbs', q, add(k, w), add(q, by(d, l)), sub(k, w), uv=((u, v + .14), (u + .09, v), (u, v - .14), (u - .09, v)), tint=by(tint, r.uniform(.8, 1.3)), n=[unit(add(o, (0, .5, 0)))] * 4)
def onions(m, at, R, h, seed):
    """spring onions: thin blades that lean apart"""
    r = random.Random(seed)
    for i in range(20): a = i * TAU * .381966; k = math.sqrt((i + .5) / 20) * R * .75; c, s = math.cos(a) * k, math.sin(a) * k; l = h * r.uniform(.75, 1.25); g = r.uniform(.6, 1.5); m.tube('herbs', [add(at, (c, 0, s)), add(at, (c * (1 + g * .5), l * .6, s * (1 + g * .5))), add(at, (c * (1 + g * 1.5), l, s * (1 + g * 1.5)))], lambda t: .0062 * (1 - t * .85), 3, .3, by((1.0, 1.1, .85), r.uniform(.75, 1.25)))
def can(m, at, R, h, tint=W): m.turned('tin', at, [(R * .96, 0), (R, .01), (R, h), (R * .93, h), (R * .9, h - .03)], 11, rep=2, tint=tint); flat(m, 'soil', [add(at, (math.cos(i / 9 * TAU) * R * .92, h - .025, math.sin(i / 9 * TAU) * R * .92)) for i in range(9)], add(at, (0, h - .02, 0)), (0, 1, 0), (.35, .28, .22))
def herb_tins(m):
    """spring onions, mint and coriander in old tins on a plank over two bricks; .95 x .28, .55 high"""
    [m.outside('soil', (x - .06, 0, -.1), (x + .06, .12, .1), 'xXzZ', (.8, .45, .35)) for x in (-.33, .33)]; m.stick('bench', (-.47, .135, 0), (.47, .135, 0), .25, .03, (0, 0, 1), size=.95)
    for x, z, R, h, H, s in ((-.31, .0, .105, .2, .22, 3), (-.03, .01, .1, .15, .2, 4), (.2, -.02, .08, .17, .15, 7), (.38, .03, .07, .11, .17, 9)): can(m, (x, .15, z), R, h, {3: (1, .97, .95), 4: (.5, .72, .62), 7: (.95, .62, .5), 9: (.55, .66, .85)}[s]); (onions if s in (3, 9) else bush)(m, (x, .15 + h - .03, z), R, H, s)
def garment(m, x, w, h, mat, tint, sleeves, y0, z0, ph):
    P = lambda u, v: (x + (u - .5) * w * (1 + .06 * v), y0 - h * v, z0 + .028 * math.sin(u * 7 + ph) * (.3 + v) + .02 * v); n, k = 4, 2
    for i in range(n):
        for j in range(k): q = [(i / n, (j + 1) / k), ((i + 1) / n, (j + 1) / k), ((i + 1) / n, j / k), (i / n, j / k)]; both(m, mat, *[P(*p) for p in q], uv=[(.03 + .94 * u, .03 + (.62 if mat == 'quilt' else .94) * v) for u, v in q], tint=by(tint, 1 - .08 * (i % 2)))
    if sleeves: [both(m, mat, *[(x + s * (w / 2 + a), y0 - b, z0 + .01) for a, b in ((.1, .3), (.2, .25), (.0, .0), (-.01, .17))], uv=((.1, .6), (.3, .6), (.3, .1), (.1, .1)), tint=by(tint, .92)) for s in (-1, 1)]
    [m.stick('bench', (x + q * w * .4, y0 - .035, z0 + .006), (x + q * w * .4, y0 + .03, z0 + .004), .013, .02, tint=(1.3, 1.2, 1.0)) for q in (-1, 1)]
def stair_washing(m):
    """a bamboo pole on two arms from the wall with four pieces of washing; 1.9 wide, 1.05 high from the lowest hem to the arms, .36 deep"""
    Y, Z = 1.0, .28; [(m.stick('bench', (x, Y - .22, .012), (x, Y + .05, .012), .07, .024, tint=(.8, .75, .7)), m.stick('bench', (x, Y - .012, 0), (x, Y - .012, Z + .05), .03, .03, tint=(.85, .8, .75)), m.stick('bench', (x, Y - .2, .02), (x, Y - .02, .19), .022, .022, tint=(.8, .75, .7))) for x in (-.82, .82)]; m.tube('bamboo', [(-.95, Y + .018, Z), (0, Y + .008, Z), (.95, Y + .018, Z)], .015, 6, .4, ends=True)
    for x, w, h, mat, t, s in ((-.56, .44, .6, 'shirt', (.85, .95, 1.15), 1), (-.03, .5, .92, 'quilt', (1.1, 1.05, 1.0), 0), (.4, .26, .42, 'linen', (1.0, .72, .55), 0), (.67, .2, .5, 'tick', (1, 1, 1), 0)): garment(m, x, w, h, mat, t, s, Y + .006, Z + .004, x * 9)


def small_washing(m):
    """a short pole straight out of a narrow wall's face, two pieces on it; .86 wide, .95 high, .34 deep"""
    Y, Z = .9, .26; [(m.stick('bench', (x, Y - .2, .012), (x, Y + .05, .012), .06, .024, tint=(.8, .75, .7)), m.stick('bench', (x, Y - .012, 0), (x, Y - .012, Z + .04), .028, .028, tint=(.85, .8, .75))) for x in (-.36, .36)]; m.tube('bamboo', [(-.43, Y + .017, Z), (.43, Y + .015, Z)], .014, 6, .4, ends=True)
    garment(m, -.13, .4, .56, 'shirt', (1.1, .8, .68), 1, Y + .004, Z + .004, 2); garment(m, .25, .2, .7, 'tick', (1.05, .95, .85), 0, Y + .004, Z + .004, 5)


THINGS = [wall_shrine, mended_bench, wall_tap, letter_wall, letter_row, wall_cage, half_carried, left_trunk, herb_tins, stair_washing, small_washing]
if __name__ == '__main__': write(OUT, Landing, THINGS)
