"""What the Foundry is worked with: a ladle on wheels and a hanging crucible, their melt apart, a drop hammer with its head apart, an anvil, tongs, a
chain hoist, raw swords, a blower, bed frames, scrap and pigs of iron, woks and a bell. The street is dark and lit from below by running melt, so what
counts is what a side light catches: rims, hoops, rivets. It wears one painted sheet of its own and some of the village's.

  python3 -I tools/look/catalogue/foundry.py <painted> <out>    then make.mjs with foundry.json"""
import math, os, random, sys
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bunks import Bunk, FOLD, UP
from ward import cell, smooth
from village import add, by, cross, sub, unit, W
import village
PAINTED, OUT = sys.argv[1:3]
OWN = Image.open(f'{PAINTED}/foundry/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
CELLS = ['cast', 'forged', 'burnt', 'ladle', 'sand', 'charred', 'brick', 'clay', 'slag', 'ground', 'belt', 'apron', 'bronze', 'machine', 'scrap', 'stump']
village.ACROSS.update(('charred', 'belt', 'ground'))
TAU = math.tau


CALM = {'cast': .5, 'ground': .55, 'forged': .7, 'ladle': .75}
def calm(p, k):
    """less grain in what is seen from many metres: it would only flicker there"""
    return Image.blend(p.filter(ImageFilter.GaussianBlur(14)), p.filter(ImageFilter.GaussianBlur(.8)), k) if k < 1 else p


class Foundry(Bunk):
    def save(self, path):
        own = {'f_' + m: calm(cell(OWN, CELLS, m), CALM.get(m, 1)) for m in self.parts if m in CELLS}
        self.parts = {('f_' + m if m in CELLS else m): q for m, q in self.parts.items()}; self.pictures = {}; self.save_with(path, own)


def hoop(m, at, R, r=.012, mat='forged', axis='y', n=16, tint=W, sect=5):
    put = {'y': lambda a: (math.cos(a) * R, 0, math.sin(a) * R), 'x': lambda a: (0, math.cos(a) * R, math.sin(a) * R), 'z': lambda a: (math.cos(a) * R, math.sin(a) * R, 0)}[axis]; m.tube(mat, [add(at, put(k / n * TAU)) for k in range(n)], r, sect, .3, tint, closed=True)
def rivets(m, spots, d='z', r=.012, mat='forged', tint=(1.3, 1.3, 1.3)): [m.turned(mat, p, [(r, 0), (r * .7, r * .6), (0, r * .8)], 5, d, tint) for p in spots]
def belt_wheel(m, at, R, w, axis='x', mat='cast', spokes=5):
    m.turned(mat, at, [(R * .88, -w / 2), (R, -w / 2), (R, w / 2), (R * .88, w / 2), (R * .88, -w / 2)], 20, axis, (1.1, 1.1, 1.1), 3); m.turned(mat, at, [(0, -w * .6), (R * .2, -w * .6), (R * .2, w * .6), (0, w * .6)], 10, axis)
    for i in range(spokes): a = i / spokes * TAU; c, s = math.cos(a), math.sin(a); e = (0, c * R * .9, s * R * .9) if axis == 'x' else (c * R * .9, s * R * .9, 0); m.stick(mat, at, add(at, e), R * .13, w * .4, (1, 0, 0) if axis == 'x' else (0, 0, 1), skip='ab')
def chain(m, a, b, r=.018, mat='forged'):
    """links, each turned a quarter to the one before it"""
    l = math.dist(a, b); n = max(2, round(l / (r * 3.4))); d = by(sub(b, a), 1 / n); u = unit(d); s = unit(cross(u, (.3, .1, 1))); t = cross(u, s)
    for i in range(n): c = add(a, by(d, i + .5)); q = s if i % 2 else t; m.tube(mat, [add(c, by(q, r * x), by(u, r * y)) for x, y in ((1, -1.1), (1, 1.1), (0, 2.1), (-1, 1.1), (-1, -1.1), (0, -2.1))], r * .33, 4, .2, (1.15, 1.15, 1.15), closed=True)


def pour_ladle(m):
    """a ladle on two wheels that one man tips, 1.6 long, 1.3 high, .9 wide: the pot hangs between them, its lip at +z, the bar at -z"""
    pot = (0, .42, .25); m.turned('ladle', pot, [(0, 0), (.2, 0), (.25, .05), (.31, .5), (.335, .52), (.335, .56), (.27, .56), (.255, .48), (.2, .1), (0, .1)], 18, rep=2, tint=(.95, .9, .9)); [hoop(m, add(pot, (0, y, 0)), R, .017, 'forged') for y, R in ((.12, .268), (.36, .298))]
    m.quad('ladle', (-.1, .95, .55), (.1, .95, .55), (.06, 1.0, .68), (-.06, 1.0, .68)); m.quad('ladle', (.1, .955, .55), (-.1, .955, .55), (-.06, 1.01, .68), (.06, 1.01, .68), tint=(.6, .6, .6)); [m.quad('ladle', *q) for q in (((.1, .95, .55), (.12, .99, .5), (.08, 1.05, .68), (.06, 1.0, .68)), ((-.12, .99, .5), (-.1, .95, .55), (-.06, 1.0, .68), (-.08, 1.05, .68)))]
    rivets(m, [(math.cos(a) * .3, .8, .25 + math.sin(a) * .3) for a in (.6, 1.1, 2.0, 2.5)], 'z', .015)
    for s in (-1, 1):
        x = s * .4; belt_wheel(m, (x, .36, .1), .36, .055, 'x', 'forged', 6); m.stick('forged', (x * .92, .36, .1), (x * .92, .86, .25), .06, .03); m.turned('ground', (s * .3, .84, .25), [(.035, 0), (.035, s * .1)][::s], 10, 'x', (.7, .7, .7)); m.stick('forged', (x * .92, .86, .25), (x * .92, .9, -.32), .05, .028); m.tube('forged', smooth([(x * .92, .9, -.3), (x * .92, .98, -.6), (x * .8, 1.02, -.82), (x * .5, 1.03, -.9)]), .02, 6)
    m.tube('forged', [(-.4, .36, .1), (.4, .36, .1)], .028, 7); m.tube('ground', [(-.21, 1.03, -.9), (.21, 1.03, -.9)], .024, 7, tint=(.75, .75, .75), ends=True); m.stick('forged', (-.36, .9, -.28), (.36, .9, -.28), .045, .02, (0, 1, 0)); m.tube('forged', [(0, .9, -.28), (0, .3, -.4), (0, .02, -.42)], .02, 6, ends=True)
    m.quad('burnt', (.3, .62, -.1), (-.3, .62, -.1), (-.3, 1.2, -.14), (.3, 1.2, -.14)); m.quad('burnt', (-.3, .62, -.09), (.3, .62, -.09), (.3, 1.2, -.13), (-.3, 1.2, -.13)); rivets(m, [(x, y, -.1) for x in (-.26, 0, .26) for y in (.68, 1.15)], 'z', .012)
def melt(m, R, wave):
    n = 14; f = lambda i, k: (math.cos((i := i % n) / n * TAU) * R * k, .01 + wave * math.sin(i * 2.3 + k * 4) * k, math.sin(i / n * TAU) * R * k); g = lambda k, q: tuple(c * q for c in ((1, .5, .12), (1, .34, .05), (.6, .1, .015))[k])
    for i in range(n): m.quad('ember', f(i, .55), (0, .012, 0), (0, .012, 0), f(i + 1, .55), tint=g(0, 1)); m.quad('ember', f(i, .9), f(i, .55), f(i + 1, .55), f(i + 1, .9), tint=g(1, 1)); m.quad('ember', f(i, 1), f(i, .9), f(i + 1, .9), f(i + 1, 1), tint=g(2, 1))
def ladle_melt(m):
    """what is in the ladle, .52 across: it glows"""
    melt(m, .262, .004)
def crucible_melt(m):
    """what is in the crucible, .6 across"""
    melt(m, .305, .005)
def crucible(m):
    """a crucible that hangs from its hook, .9 across, 1.4 high; the top of the hook is y 1.4"""
    m.turned('cast', (0, 0, 0), [(0, .0), (.2, 0), (.3, .06), (.38, .3), (.385, .62), (.41, .64), (.41, .69), (.33, .69), (.315, .6), (.3, .3), (0, .2)], 20, rep=3); [hoop(m, (0, y, 0), R, .02) for y, R in ((.2, .355), (.5, .392))]; rivets(m, [(math.cos(a) * .39, .5, math.sin(a) * .39) for a in [k / 12 * TAU for k in range(12)]], 'y', .017)
    for s in (-1, 1): m.turned('forged', (s * .38, .5, 0), [(.06, 0), (.06, s * .045), (.035, s * .045), (.035, s * .08), (0, s * .08)][::s], 10, 'x'); m.stick('forged', (s * .435, .47, 0), (s * .435, 1.12, 0), .07, .022, (0, 0, 1)); m.stick('forged', (s * .435, 1.1, 0), (0, 1.2, 0), .07, .03, (0, 0, 1))
    m.turned('forged', (0, 1.12, 0), [(.0, 0), (.07, 0), (.07, .12), (0, .14)], 10); hoop(m, (0, 1.31, 0), .068, .022, 'forged', 'z', 12, (1.2, 1.2, 1.2)); m.stick('clay', (.2, .66, .33), (.27, .4, .315), .09, .02, tint=(.8, .75, .7)); m.stick('slag', (-.12, .68, .385), (-.16, .3, .39), .07, .03, tint=(1.1, 1, 1))


def anvil(m):
    """an anvil on a stump, .7 long, .85 high; its face is bright"""
    m.turned('charred', (0, 0, 0), [(.24, 0), (.22, .1), (.21, .5)], 12, rep=3); m.turned('stump', (0, 0, 0), [(.21, .5), (0, .5)], 12); [hoop(m, (0, y, 0), R, .014) for y, R in ((.1, .226), (.43, .216))]
    m.slab('forged', (-.17, .5, -.12), (.17, .56, .12)); m.stick('forged', (0, .56, 0), (0, .69, 0), .2, .11, skip='ab'); m.slab('forged', (-.2, .68, -.065), (.17, .8, .065)); m.outside('ground', (-.2, .8, -.066), (.17, .83, .066), 'xXzZY', (1.1, 1.1, 1.1)); m.outside('ground', (.17, .72, -.05), (.215, .8, .05), 'XzZY', (.8, .8, .8))
    m.tube('ground', [(.2, .765, 0), (.27, .775, 0), (.33, .79, 0), (.385, .805, 0)], lambda t: .055 * (1 - t) ** .7 + .006, 9, .3, (.95, .95, .95), ends=True)
    m.stick('forged', (-.13, .831, .0), (-.13, .8315, .02), .022, .022); [m.tube('forged', [(s * .12, .515, .12), (s * .15, .5, .17), (s * .15, .42, .2)], .01, 5) for s in (-1, 1)]; m.tube('charred', [(-.02, .845, .03), (-.34, .85, .1)], .014, 6, tint=(1.4, 1.3, 1.2), ends=True); m.slab('cast', (-.05, .832, -.02), (.02, .885, .08), 'z', (1.2, 1.2, 1.2))
def drop_hammer(m):
    """a drop hammer driven by a belt, 1.6 wide, 3.4 high, 1.4 deep; its head is a piece of its own that runs between the rails, over the block at y .78"""
    m.slab('cast', (-.8, 0, -.7), (.8, .14, .7)); m.slab('cast', (-.5, .14, -.45), (.5, .42, .45)); m.turned('cast', (0, .42, 0), [(.33, 0), (.3, .06), (.26, .24), (.28, .3), (0, .3)], 14, rep=2); m.outside('ground', (-.2, .72, -.17), (.2, .78, .17), 'xXzZY'); rivets(m, [(x, .14, z) for x in (-.7, 0, .7) for z in (-.6, .6)], 'y', .035)
    for s in (-1, 1):
        x = s * .42; m.stick('machine', (x, .42, 0), (x, 3.0, 0), .16, .34); m.stick('ground', (s * .325, .85, 0), (s * .325, 2.95, 0), .03, .1, tint=(.85, .85, .85), skip='ab'); m.stick('machine', (x, 1.9, -.12), (x, .14, -.62), .12, .1, tint=(.9, .9, .9)); rivets(m, [(x, .6 + i * .3, .17) for i in range(8)], 'z', .02); m.stick('machine', (x + s * .08, .16, .1), (x + s * .3, .16, .1), .2, .05, (0, 0, 1)); m.stick('machine', (x + s * .06, .9, .1), (x + s * .3, .14, .1), .06, .16, skip='ab')
    m.stick('machine', (-.62, 3.02, 0), (.62, 3.02, 0), .26, .4, (0, 1, 0)); rivets(m, [(-.5 + i * .2, y, .2) for i in range(6) for y in (2.94, 3.1)], 'z', .017); m.tube('forged', [(-.78, 3.2, 0), (.8, 3.2, 0)], .035, 8, ends=True); [m.slab('machine', (x - .07, 3.12, -.13), (x + .07, 3.28, .13)) for x in (-.45, .45)]
    belt_wheel(m, (0, 3.2, 0), .2, .2, 'x', 'cast', 4); belt_wheel(m, (.72, 3.2, 0), .2, .12, 'x', 'cast', 4)
    for z in (-.2, .2): m.stick('apron', (.72, 3.2, z), (.72, 1.2, -.5 + z * .7), .1, .008, tint=(1.1, 1.05, 1), skip='ab')
    belt_wheel(m, (.72, 1.15, -.5), .15, .12, 'x', 'cast', 4); m.slab('machine', (.62, .14, -.68), (.8, 1.05, -.34)); m.stick('belt', (.0, 3.0, .205), (.0, 2.75, .205), .16, .008, skip='ab')
    m.tube('forged', [(-.62, .95, .32), (-.62, 1.5, .36), (-.62, 1.62, .4)], .016, 6, ends=True); m.turned('belt', (-.62, 1.6, .4), [(0, -.01), (.03, 0), (.03, .1), (0, .11)], 8); m.stick('forged', (-.62, .95, .32), (-.42, .95, .15), .04, .04); m.slab('scrap', (-.78, .14, .3), (-.52, .2, .68))
def hammer_head(m):
    """its head, .45 by .6 by .45, struck bright below"""
    m.outside('cast', (-.225, .1, -.2), (.225, .52, .2), 'xXzZY', (1.05, 1.05, 1.05)); m.outside('ground', (-.17, 0, -.15), (.17, .1, .15), 'xXzZy'); m.outside('cast', (-.225, .1, -.2), (.225, .1, .2), 'y'); [m.stick('forged', (-.23, y, s * .205), (.23, y, s * .205), .05, .02, (0, 1, 0)) for y in (.2, .44) for s in (-1, 1)]; [rivets(m, [(x, y, .215) for x in (-.17, 0, .17) for y in (.2, .44)], 'z', .016)]; [m.slab('forged', (s * .225 - .012, .14, .055 * q - .02), (s * .225 + .012, .5, .055 * q + .02)) for s in (-1, 1) for q in (-1, 1)]; hoop(m, (0, .55, 0), .045, .017, 'forged', 'z', 10); m.stick('belt', (0, .5, 0), (0, .6, 0), .12, .012)


def tongs(m, x, L, w=.05, tilt=.0):
    for s in (-1, 1): m.tube('forged', [(x + s * w + tilt * L, 1.36 - L, .1), (x + s * w * .7 + tilt * L * .4, 1.36 - L * .5, .1), (x - s * .008, 1.42, .1 + s * .006), (x - s * .035, 1.48, .1), (x - s * .012, 1.55, .1)], .0085, 5, .5, (1.1, 1.1, 1.1), ends=True)
def tongs_rack(m):
    """what hangs on the wall: four tongs, a long ladle, a rake and a hook, 1.2 wide, 1.6 high, its back on the wall"""
    m.stick('charred', (-.6, 1.4, .02), (.6, 1.4, .02), .11, .04, (0, 1, 0)); m.stick('forged', (-.58, 1.4, .075), (.58, 1.4, .075), .035, .012, (0, 1, 0), (1.2, 1.2, 1.2)); [m.stick('forged', (x, 1.4, .04), (x, 1.4, .075), .03, .03) for x in (-.55, -.18, .18, .55)]
    for x, L, w in ((-.5, .8, .05), (-.36, .65, .04), (-.21, .95, .055), (-.05, .7, .045)): tongs(m, x, L, w)
    m.tube('forged', [(.12, 1.56, .1), (.13, .28, .1), (.13, .2, .11)], .011, 6, ends=True); m.turned('ladle', (.13, .09, .16), [(0, 0), (.05, .01), (.085, .06), (.09, .1), (.08, .1), (.07, .06), (0, .03)], 11); m.tube('forged', [(.29, 1.57, .1), (.3, .12, .1)], .011, 6, ends=True); m.stick('forged', (.2, .1, .1), (.41, .1, .1), .05, .012, (0, 1, 0)); [m.stick('forged', (.215 + i * .045, .1, .1), (.215 + i * .045, .035, .13), .012, .008) for i in range(5)]
    m.tube('forged', smooth([(.48, 1.55, .1), (.48, .3, .1), (.5, .16, .1), (.55, .14, .1), (.57, .2, .1)], 2), .01, 5, ends=True); [m.tube('forged', [(x, 1.4, .08), (x, 1.36, .12), (x, 1.4, .135)], .007, 4, ends=True) for x in (-.5, -.36, -.21, -.05, .12, .29, .48)]
def chain_hoist(m):
    """a chain hoist that hangs from its hook, .4 wide, 1.2 long; the hook of its load at the foot, the hand chain in a loop beside it"""
    m.tube('forged', smooth([(.03, 1.05, 0), (.045, 1.13, 0), (0, 1.19, 0), (-.045, 1.14, 0), (-.03, 1.1, 0)], 2), .012, 6, ends=True); m.turned('machine', (0, .93, 0), [(0, -.08), (.11, -.08), (.125, -.055), (.125, .055), (.11, .08), (0, .08)], 16, 'z'); hoop(m, (0, .93, .06), .105, .009, 'forged', 'z', 14, (1.3, 1.3, 1.3)); rivets(m, [(math.cos(a) * .075, .93 + math.sin(a) * .075, .08) for a in [k / 6 * TAU for k in range(6)]], 'z', .011); m.slab('forged', (-.035, 1.0, -.03), (.035, 1.07, .03))
    m.turned('cast', (0, .93, -.115), [(.13, -.018), (.15, -.018), (.13, 0), (.15, .018), (.13, .018), (0, .018)], 14, 'z') ; chain(m, (.03, .85, 0), (.03, .24, 0), .016); chain(m, (.14, .92, -.115), (.15, .2, -.115), .012); chain(m, (-.14, .92, -.115), (-.12, .2, -.115), .012); chain(m, (-.12, .2, -.115), (.02, .1, -.115), .012); chain(m, (.02, .1, -.115), (.15, .2, -.115), .012)
    m.turned('forged', (.03, .17, 0), [(0, 0), (.03, 0), (.035, .05), (0, .07)], 8); m.tube('forged', smooth([(.03, .18, 0), (.03, .13, 0), (.075, .08, 0), (.05, .02, 0), (0, .02, 0), (-.02, .06, 0)], 2), lambda t: .015 - .006 * t, 6, ends=True)


def raw_blade(m, at, up, wide, L=.98, tint=W):
    """a blade in the rough: black, a bare tang, no edge yet, thicker in its middle"""
    n = cross(unit(up), unit(wide)); p = lambda h, w, t: add(at, by(unit(up), h), by(unit(wide), w), by(n, t)); S = [(0, .008, .004), (.17, .008, .004), (.171, .022, .005), (L - .09, .019, .0045), (L, .001, .001)]
    for (a, w0, t0), (b, w1, t1) in zip(S, S[1:]):
        mat = 'ground' if a == 0 else 'forged'
        for s in (-1, 1):
            for e in (-1, 1): q = [p(a, 0, s * t0), p(a, e * w0, 0), p(b, e * w1, 0), p(b, 0, s * t1)]; q = q if s * e > 0 else [q[1], q[0], q[3], q[2]]; m.quad(mat, *q, ((.5, .9 - a * .8), (.5 + e * .2, .9 - a * .8), (.5 + e * .2, .9 - b * .8), (.5, .9 - b * .8)) if s * e > 0 else ((.5 + e * .2, .9 - a * .8), (.5, .9 - a * .8), (.5, .9 - b * .8), (.5 + e * .2, .9 - b * .8)), by(tint, 1.15 if s * e > 0 else .9))
def sword_rough(m):
    """a sword before its hilt, 1 m, lying along x with its tang at -x"""
    raw_blade(m, (-.49, .012, 0), (1, 0, 0), (0, 0, 1))
def sword_rack(m):
    """ten of them upright in a rack, 1.4 wide, 1.3 high"""
    for x in (-.68, .68): m.stick('charred', (x, 0, 0), (x, 1.2, -.05), .06, .06); m.stick('charred', (x, .03, -.2), (x, .03, .2), .06, .06); m.stick('charred', (x, .05, .16), (x, .55, -.01), .04, .04)
    for y, z, w in ((.16, .06, .16), (.95, -.02, .05)): m.stick('charred', (-.68, y, z), (.68, y, z), w, .035, (0, 0, 1))
    m.stick('forged', (-.66, 1.0, .02), (.66, 1.0, .02), .03, .008, (0, 1, 0), (1.2, 1.2, 1.2)); r = random.Random(2); [raw_blade(m, (-.585 + i * .13, .18, .09), (r.uniform(-.012, .012), 1, -.09), (1, 0, .12 * r.uniform(-1, 1)), 1.08 + r.uniform(-.03, .03)) for i in range(10)]
def blower(m):
    """a blower with a belt wheel, 1.2 long, 1.3 high, .9 deep; its mouth looks to +x"""
    m.turned('machine', (0, .68, 0), [(0, -.17), (.48, -.17), (.5, -.15), (.5, .15), (.48, .17), (0, .17)], 22, 'z', rep=3); [hoop(m, (0, .68, z), .49, .016, 'forged', 'z', 22, (1.2, 1.2, 1.2)) for z in (-.16, .16)]; rivets(m, [(math.cos(a) * .44, .68 + math.sin(a) * .44, .17) for a in [k / 14 * TAU for k in range(14)]], 'z', .014); m.turned('cast', (0, .68, .17), [(.2, 0), (.19, .03), (.14, .04), (.13, 0)], 16, 'z'); m.turned('hole', (0, .68, .172), [(.14, 0), (0, 0)], 16, 'z', (.03, .03, .03))
    m.slab('machine', (.1, 1.0, -.15), (.6, 1.18, .15)); m.slab('forged', (.58, .97, -.18), (.62, 1.21, .18), tint=(1.2, 1.2, 1.2)); m.quad('hole', (.621, 1.02, .13), (.621, 1.02, -.13), (.621, 1.16, -.13), (.621, 1.16, .13), tint=(.02, .02, .02)); m.slab('cast', (-.5, 0, -.4), (.5, .07, .4))
    for s in (-1, 1): m.stick('cast', (s * .34, .07, 0), (s * .24, .3, 0), .1, .3); m.stick('cast', (s * .14, .07, -.32), (0, .68, -.32), .07, .06)
    m.tube('ground', [(0, .68, -.17), (0, .68, -.45)], .025, 8, tint=(.8, .8, .8), ends=True); belt_wheel(m, (0, .68, -.4), .22, .09, 'z', 'cast', 4); [m.stick('belt', (s * .21, .72, -.4), (s * .3, 1.3, -.4), .08, .008, (0, 0, 1), skip='ab') for s in (-1, 1)]


def bed_frames(m):
    """iron bed frames stacked flat, 2 m by .9, 1.2 high: the big order"""
    r = random.Random(6); [m.stick('charred', (x, .04, -.45), (x, .04, .45), .09, .08) for x in (-.7, .7)]
    for i in range(9):
        y = .1 + i * .12; o = (r.uniform(-.03, .03), 0, r.uniform(-.02, .02)); q = [add(o, p) for p in ((-.96, y, -.42), (.96, y, -.42), (.96, y, .42), (-.96, y, .42))]; k = r.uniform(.85, 1.15); [m.stick('forged', a, b, .045, .045, (0, 1, 0), (k,) * 3) for a, b in zip(q, q[1:] + q[:1])]
        for x in (-.96, .96): m.tube('forged', [add(o, (x, y, -.42)), add(o, (x, y + .1, -.42)), add(o, (x, y + .1, .42)), add(o, (x, y, .42))], .014, 5, .5, (k,) * 3)
        if i in (0, 4, 8): [m.stick('forged', add(o, (-.94 + j * .235, y, -.4)), add(o, (-.94 + j * .235, y, .4)), .03, .005, (1, 0, 0), (k * 1.1,) * 3, skip='ab') for j in range(1, 8)]
def heap(m, mat, size, seed, tint=W):
    n, k = 9, 7; r = random.Random(seed); H = [[(math.sin(math.pi * i / n) * math.sin(math.pi * j / k)) ** .6 * size[1] * r.uniform(.7, 1.05) for i in range(n + 1)] for j in range(k + 1)]; f = lambda i, j: ((i / n - .5) * size[0] * (1 - .25 * abs(j / k - .5)), H[j][i], (j / k - .5) * size[2] * (1 - .25 * abs(i / n - .5)))
    N = lambda i, j: unit(cross(sub(f(i, min(k, j + 1)), f(i, max(0, j - 1))), sub(f(min(n, i + 1), j), f(max(0, i - 1), j)))); u = lambda i, j: (FOLD(i / n * size[0] * 1.6), FOLD(j / k * size[2] * 1.6))
    for i in range(n):
        for j in range(k): c = [(i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j)]; m.quad(mat, *[f(*q) for q in c], [u(*q) for q in c], tint, [N(*q) for q in c])
def scrap_heap(m):
    """a heap of scrap iron, 1.6 by 1.2, .8 high: what it is made of is painted on, and some of it sticks out"""
    heap(m, 'scrap', (1.6, .62, 1.2), 5); r = random.Random(12)
    for i in range(15): x, z = r.uniform(-.55, .55), r.uniform(-.4, .4); y = .6 * (1 - (x / .85) ** 2) * (1 - (z / .65) ** 2) - .02; a = r.uniform(0, TAU); l = r.uniform(.15, .3); m.stick('forged' if i % 3 else 'burnt', (x, y, z), (x + math.cos(a) * l, y + r.uniform(.03, .2), z + math.sin(a) * l), r.uniform(.03, .09), r.uniform(.008, .03), tint=(1.15, 1.1, 1.1))
    hoop(m, (.2, .62, .1), .15, .014, 'forged', 'x', 14); hoop(m, (-.35, .5, .22), .12, .02, 'cast', 'z', 12); belt_wheel(m, (-.12, .5, -.2), .19, .05, 'x', 'cast', 5); m.tube('forged', smooth([(.5, .2, .4), (.62, .5, .3), (.45, .7, .1), (.3, .55, 0)], 2), .014, 5, ends=True)
def pig_iron(m):
    """pigs of raw iron in layers, 1 m by .6, .5 high"""
    r = random.Random(4)
    for j in range(5):
        n = (5, 4, 5, 4, 3)[j]; along = j % 2
        for i in range(n):
            y = .05 + j * .1; t = (i - (n - 1) / 2) * (.115 if not along else .2) + r.uniform(-.008, .008); L = .48 if not along else .28; k = r.uniform(.8, 1.2); a, b = ((-L, y, t), (L, y, t)) if not along else ((t, y, -L), (t, y, L)); m.stick('cast' if (i + j) % 4 else 'burnt', a, b, .1 if not along else .15, .094, (0, 0, 1) if not along else (1, 0, 0), (k,) * 3)
def wok(m, at, R=.29, tint=W, mat='forged', lugs=True):
    m.turned(mat, at, [(0, 0), (R * .4, .02), (R * .78, .08), (R, .16), (R * 1.015, .165), (R * .985, .165), (R * .76, .09), (R * .38, .032), (0, .014)], 16, tint=tint, rep=2)
    if lugs: [m.tube('cast', [add(at, p) for p in ((s * R * .99, .15, -.05), (s * (R + .035), .165, -.03), (s * (R + .035), .165, .03), (s * R * .99, .15, .05))], .009, 5) for s in (-1, 1)]
def raw_woks(m):
    """nine woks as they come out of the sand, .6 across, .5 high"""
    r = random.Random(9); [wok(m, (r.uniform(-.008, .008), i * .037, r.uniform(-.008, .008)), .285, (r.uniform(.85, 1.2),) * 3, 'cast' if i % 3 else 'forged', i in (0, 4, 8)) for i in range(9)]
def wok_mould(m):
    """a wok in the open half of its mould, .8 by .8, .3 high"""
    X, h = .4, .24; [m.stick('charred', (-X, h / 2, s * (X - .025)), (X, h / 2, s * (X - .025)), h, .05, (0, 1, 0)) for s in (-1, 1)]; [m.stick('charred', (s * (X - .025), h / 2, -X + .05), (s * (X - .025), h / 2, X - .05), h, .05, (0, 1, 0), skip='ab') for s in (-1, 1)]; n = 16; e = X - .05
    for i in range(n):
        a, b = i / n * TAU, (i + 1) / n * TAU; q = lambda t: (math.cos(t) * .31, h - .015, math.sin(t) * .31); w = lambda t: (math.cos(t) * e / max(abs(math.cos(t)), abs(math.sin(t))), h - .02, math.sin(t) * e / max(abs(math.cos(t)), abs(math.sin(t)))); u = lambda p: (p[0] / .8 + .5, p[2] / .8 + .5); m.quad('sand', w(a), q(a), q(b), w(b), (u(w(a)), u(q(a)), u(q(b)), u(w(b))), (1.2, 1.15, 1.1))
    wok(m, (0, h - .14, 0), .29, (1.25, 1.2, 1.2), 'burnt'); m.turned('slag', (.24, h - .02, .27), [(.05, 0), (.04, .05), (0, .06)], 8, tint=(1.3, 1.2, 1.2)); [m.tube('forged', [(s * X, .15, -.08), (s * (X + .05), .16, -.05), (s * (X + .05), .16, .05), (s * X, .15, .08)], .01, 5) for s in (-1, 1)]
def raw_bell(m):
    """a bronze bell without its clapper, .6 across, .8 high, unpolished, on two battens"""
    [m.stick('charred', (-.34, .025, z), (.34, .025, z), .08, .05, (0, 0, 1)) for z in (-.16, .16)]; m.turned('bronze', (0, .05, 0), [(.23, .0), (.3, 0), (.305, .03), (.285, .06), (.262, .2), (.255, .38), (.235, .5), (.17, .585), (.0, .61)], 22, rep=2); m.turned('hole', (0, .055, 0), [(0, 0), (.23, 0)], 14, tint=(.04, .035, .03)); [hoop(m, (0, y, 0), R, .008, 'bronze', 'y', 22, (1.3, 1.25, 1.15), 4) for y, R in ((.17, .27), (.2, .267), (.42, .257), (.52, .24))]
    for i in range(4): a = i / 4 * TAU + .785; [m.turned('bronze', (math.cos(a + d) * .262, .47 - k * .035, math.sin(a + d) * .262), [(.014, -.012), (.02, 0), (.014, .012), (0, .016)], 6, tint=(1.3, 1.25, 1.1)) for d in (-.16, 0, .16) for k in (0, 1)]
    m.tube('bronze', smooth([(-.09, .64, 0), (-.08, .74, 0), (0, .78, 0), (.08, .74, 0), (.09, .64, 0)], 2), .025, 7, tint=(1.15, 1.1, 1.05)); m.stick('bronze', (.29, .32, .06), (.33, .32, .07), .03, .012, tint=(1.3, 1.2, 1.1))


THINGS = [pour_ladle, ladle_melt, crucible, crucible_melt, anvil, drop_hammer, hammer_head, tongs_rack, chain_hoist, sword_rough, sword_rack, blower, bed_frames, scrap_heap, pig_iron, raw_woks, wok_mould, raw_bell]
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in THINGS:
        m = Foundry(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); Q = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:16}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)), [round((max(p[k] for p in Q) + min(p[k] for p in Q)) / 2 if k != 1 else min(p[1] for p in Q), 3) for k in range(3)])
