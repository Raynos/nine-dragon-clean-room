"""Temple Street's second set, for its workshops: where incense sticks are pasted, dried and carted off, where candles are cast, the porters' bier, and the bronze
bell by the rail. One painted sheet of its own. No words, no names on anything.

  python3 -I tools/look/catalogue/yard.py <painted> <out>    then make.mjs with yard.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, by, flat, heap, kit, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['table', 'paste', 'sticks', 'incense', 'ends', 'tray', 'timber', 'stave', 'beeswax', 'redwax', 'leaf', 'mould', 'wick', 'bronze', 'pole', 'strap']
Yard = kit(f'{PAINTED}/yard/mockup.png', CELLS, {'round': (22, 278, 234, 490), 'soot': (900, 560, 960, 590), 'powder': (190, 20, 250, 70)}, ('table', 'timber', 'wick', 'pole', 'strap'))
OLD = (.95, .92, .88)


def disc(m, mat, at, R, up, n, tint=W): flat(m, mat, [add(at, (math.cos(i / n * TAU) * R, 0, math.sin(i / n * TAU) * R)) for i in range(n)], at, up, tint, R * 2.02)
def bundle(m, R, L, bare=False, sides=8):
    """sticks tied together, standing on their red ends; `bare`: not dipped yet"""
    m.turned('sticks' if bare else 'incense', (0, 0, 0), [(R, 0), (R * .93, L * .3), (R, L)], sides, rep=1); disc(m, 'sticks' if bare else 'round', (0, 0, 0), R, (0, -1, 0), sides, (.8, .75, .7) if bare else W); disc(m, 'sticks' if bare else 'paste', (0, L, 0), R, (0, 1, 0), sides, (.9, .85, .8))
    m.turned('wick', (0, L * .3 - .012, 0), [(R * .95 + .004, 0), (R * .95 + .004, .024)], sides, tint=(1.05, .95, .8))
def bench(m, x, z, h, foot=.07):
    """a heavy table, its top at `h`"""
    m.stick('table', (-x, h - .03, 0), (x, h - .03, 0), z * 2, .06, (0, 0, 1), W, size=1.1); [m.stick('timber', (a * (x - .1), 0, b * (z - .07)), (a * (x - .1), h - .05, b * (z - .07)), foot, foot, tint=OLD, skip='ab') for a in (-1, 1) for b in (-1, 1)]
    [m.stick('timber', (-x + .1, h - .11, b * (z - .07)), (x - .1, h - .11, b * (z - .07)), .09, .03, (0, 1, 0), OLD, skip='ab') for b in (-1, 1)]; m.stick('timber', (-x + .1, .2, 0), (x - .1, .2, 0), z * 1.5, .03, (0, 0, 1), (.8, .77, .74))


def pasting_table(m):
    """the table where sticks get their paste: 1.8 x .7, .9 high; the tub at -x, a kneaded heap, sticks not dipped yet at +x, more under it"""
    r = random.Random(4); bench(m, .9, .35, .84); at = (-.58, .84, -.04)
    m.turned('stave', at, [(.19, 0), (.225, .2), (.2, .2)], 12, rep=2); m.turned('paste', at, [(.205, .175), (.12, .19), (0, .2)], 12, rep=1, tint=(.85, .85, .85)); m.stick('timber', add(at, (.02, .17, .05)), add(at, (.17, .42, .1)), .05, .018, (0, 0, 1), (1.1, 1, .9))
    heap(m, 'paste', (-.13, .84, .02), .19, .1, r, 3, 11, .4, (1.1, 1.08, 1.05)); heap(m, 'paste', (.09, .84, .2), .06, .035, r, 2, 7, .3)
    for x, z, a, n in ((.42, -.1, 84, 0), (.44, .1, 97, 0), (.43, 0, 90, 1)): m.set(lambda k: bundle(k, .062, .42, True, 7), (x + .21, .905 + n * .105, z), 0, a - 90, 90)
    m.outside('incense', (.06, .842, -.28), (.3, .858, .02), 'YZxX', W); m.turned('timber', (.72, .84, .22), [(.045, 0), (.075, .05), (.066, .05), (.05, .03)], 9, tint=(1.1, .9, .8)); disc(m, 'powder', (.72, .876, .22), .06, (0, 1, 0), 9)
    for x, a in ((-.5, 8), (-.3, -6), (.35, 4), (.52, -9)): m.set(lambda k: bundle(k, .07, .4, True, 7), (x, .287, -.2), 90, a)
    m.turned('stave', (.05, .215, .02), [(.12, 0), (.14, .16), (.125, .16)], 10, rep=2); disc(m, 'paste', (.05, .36, .02), .13, (0, 1, 0), 10, (.8, .8, .8))
def wheel(m, at, R, w):
    m.turned('timber', at, [(R - .05, -w), (R, -w), (R, w), (R - .05, w), (R - .05, -w)], 16, 'z', OLD, 3); m.turned('timber', at, [(0, -w * 1.8), (.05, -w * 1.6), (.05, w * 1.6), (0, w * 1.8)], 8, 'z', (.8, .77, .74))
    [m.stick('timber', add(at, (math.cos(a) * .04, math.sin(a) * .04, 0)), add(at, (math.cos(a) * (R - .04), math.sin(a) * (R - .04), 0)), .035, .025, (-math.sin(a), math.cos(a), 0), OLD, skip='ab') for a in [i / 6 * TAU + .3 for i in range(6)]]
def bundle_cart(m):
    """a handcart with red bundles of finished sticks, 1.65 long, .8 wide, 1.05 high; its handles to +x, the red ends to +z"""
    m.stick('timber', (-.62, .45, 0), (.5, .45, 0), .62, .05, (0, 0, 1), W, size=1.0); [m.stick('timber', (-.66, .4, z), (.98, .52, z), .06, .05, (0, 0, 1), OLD) for z in (-.27, .27)]; m.stick('pole', (.95, .52, -.3), (.95, .52, .3), .035, .035, (0, 1, 0)); [wheel(m, (-.12, .33, z), .33, .022) for z in (-.36, .36)]; m.stick('timber', (-.12, .33, -.34), (-.12, .33, .34), .05, .05, tint=OLD, skip='ab')
    [m.stick('timber', (.42, 0, z), (.42, .43, z), .05, .05, tint=OLD, skip='b') for z in (-.22, .22)]; [m.stick('timber', (x, .47, z), (x, .8, z), .04, .03, tint=OLD, skip='a') for x in (-.62, .5) for z in (-.24, .24)]
    r = random.Random(5); [m.set(lambda k: bundle(k, .098, .52 + r.uniform(-.03, .03)), (x, y, .27 + r.uniform(-.02, .03)), -90, r.uniform(-4, 4)) for y, X in ((.575, (-.48, -.28, -.08, .12, .32)), (.745, (-.38, -.18, .02, .22)), (.915, (-.28, -.07))) for x in X]
    m.stick('strap', (-.3, .985, .05), (.06, .985, .05), .06, .008, (0, 0, 1)); m.stick('strap', (-.62, .6, .05), (-.3, .985, .05), .06, .008, (0, 0, 1), skip='ab'); m.stick('strap', (.06, .985, .05), (.5, .6, .05), .06, .008, (0, 0, 1), skip='ab')
def drying_rack(m):
    """a low rack with six flat trays, incense drying on the upper ones, 1.6 x .65, .55 high"""
    for x in (-.78, 0, .78): [m.stick('pole', (x, 0, z), (x, .56 if z < 0 else .5, z), .045, .045, tint=OLD) for z in (-.3, .3)]; [m.stick('pole', (x, y + .02, -.31), (x, y - .01, .31), .035, .035, (0, 1, 0), OLD, skip='ab') for y in (.17, .46)]
    r = random.Random(8)
    for y, k in ((.2, 0), (.49, 1)):
        for x in (-.39, .39):
            def tray(q):
                q.stick('tray', (-.35, 0, 0), (.35, 0, 0), .6, .014, (0, 0, 1), (1.05, 1, .95), size=.35 if not k else .7); [q.stick('timber', (-.36, .015, z), (.36, .015, z), .03, .02, (0, 1, 0), (1.35, 1.1, .85)) for z in (-.3, .3)]; [q.stick('timber', (a, .015, -.3), (a, .015, .3), .03, .02, (0, 1, 0), (1.35, 1.1, .85), skip='ab') for a in (-.35, .35)]
                if k: [q.outside('incense', (a - .15, .008, -.25), (a + .15, .024, .24), 'YZXx', (1.05, 1.05, 1.05)) for a in (-.165, .165)]
                else: [q.outside('sticks', (a - .1, .008, -.2 + c), (a + .1, .02, .2 + c), 'YZXx', (.95, .95, .95)) for a, c in ((-.2, .02), (.06, -.03))]
            m.set(tray, (x, y + .025, 0), 3, r.uniform(-1.5, 1.5))


def candle(m, at, R, h, sides=7, leaf=False, mat='redwax'):
    m.turned(mat, at, [(R, 0), (R * .97, h), (R * .5, h + R * .3), (0, h + R * .22)], sides); m.stick('soot', add(at, (0, h, 0)), add(at, (.003, h + .03 + R * .3, 0)), .005, .005, skip='abwd')
    if leaf: m.turned('leaf', at, [(R * 1.03, h * .22), (R * 1.02, h * .8)], sides, tint=(1.1, 1.05, 1))
def candle_bench(m):
    """the candle caster's bench, 1.5 x .6, .95 high: two moulds, blocks of wax, three spools of wick, candles just out of the mould"""
    bench(m, .75, .3, .82)
    for x, a in ((-.45, 4), (-.03, -5)): m.set(lambda k: (k.outside('mould', (-.17, .1, -.13), (.17, .1, .13), 'Y'), k.outside('timber', (-.17, 0, -.13), (.17, .1, .13), 'xXzZ', (.8, .7, .62))), (x, .82, -.08), 0, a)
    for x, y, z, a in ((.36, 0, -.13, 6), (.6, 0, -.12, -8), (.47, .1, -.13, 20)): m.set(lambda k: k.outside('beeswax', (-.11, 0, -.085), (.11, .1, .085), 'xXzZY'), (x, .82 + y, z), 0, a)
    for x, z in ((.36, .14), (.5, .17), (.63, .13)): m.turned('wick', (x, .82, z), [(.045, .012), (.045, .09)], 9); [m.turned('timber', (x, .82 + y, z), [(.056, 0), (.056, .012), (0, .012)], 9, tint=(1.2, 1.05, .9)) for y in (0, .09)]
    for i, x in enumerate((-.58, -.5, -.42, -.33)): m.set(lambda k: candle(k, (0, 0, 0), .024, .2, 6), (x, .846, .26), -90, 5 - i * 4)
    m.turned('bronze', (.14, .82, .15), [(.05, 0), (.085, .09), (.075, .09)], 10); disc(m, 'redwax', (.14, .895, .15), .08, (0, 1, 0), 10, (.85, .85, .85)); m.stick('bronze', (.21, .9, .15), (.33, .95, .12), .02, .012, tint=OLD)
    m.outside('beeswax', (-.55, .215, -.16), (-.25, .4, .12), 'xXzZY', (.9, .9, .9)); m.outside('beeswax', (-.2, .215, -.14), (.05, .34, .14), 'xXzZY')
def candle_shelf(m):
    """a rack of finished candles, 1.25 wide, 1.55 high, .4 deep: thick ones in gold leaf above, thin ones hanging in rows below"""
    for x in (-.6, .6): [m.stick('timber', (x, 0, z), (x, 1.2 if z > 0 else 1.32, z), .05, .05, tint=OLD, skip='a') for z in (-.16, .16)]
    for y in (.12, .66, 1.12): m.stick('timber', (-.62, y, 0), (.62, y, 0), .38, .03, (0, 0, 1), W, size=.9)
    r = random.Random(9)
    for i, x in enumerate((-.48, -.24, 0, .24, .48)): candle(m, (x, 1.135, r.uniform(-.03, .04)), (.062, .05, .072, .05, .062)[i], (.3, .24, .38, .26, .3)[i], 10, True)
    for i in range(9): candle(m, (-.5 + i * .125, .675, (-.07, .07)[i % 2]), .036, .22 + .03 * (i * 7 % 3), 7, i % 4 == 1)
    m.stick('pole', (-.6, .6, .1), (.6, .6, .1), .022, .022, (0, 1, 0), OLD, skip='ab')
    for i in range(12): x = -.52 + i * .0945; m.stick('wick', (x, .6, .1), (x, .53, .1), .006, .006, skip='abwd'); m.turned('redwax', (x, .25 + .02 * (i % 3), .1), [(0, 0), (.014, .004), (.011, .29 - .02 * (i % 3))], 5, tint=(.95, .95, .95))
    m.outside('beeswax', (-.45, .135, -.14), (-.12, .3, .04), 'xXzZY', OLD); m.outside('beeswax', (.1, .135, -.14), (.42, .24, .02), 'xXzZY')
def wax_crate(m):
    """an open crate of raw wax, .66 x .46, .45 high; one block lies on top, one beside it"""
    for y in (.06, .17, .28): [m.stick('timber', (-.33, y, z), (.33, y, z), .09, .018, (0, 1, 0), (1.15, 1.05, .95)) for z in (-.22, .22)]; [m.stick('timber', (x, y, -.21), (x, y, .21), .09, .018, (0, 1, 0), (1.1, 1, .9), skip='ab') for x in (-.32, .32)]
    [m.stick('timber', (x, 0, z), (x, .34, z), .04, .04, tint=OLD, skip='a') for x in (-.295, .295) for z in (-.195, .195)]; r = random.Random(3)
    for x, z in ((-.15, -.09), (.15, -.1), (-.14, .1), (.15, .1)): m.set(lambda k: k.outside('beeswax', (-.135, 0, -.09), (.135, .27, .09), 'xXzZY'), (x, .02 + r.uniform(0, .05), z), 0, r.uniform(-4, 4))
    m.set(lambda k: k.outside('beeswax', (-.12, 0, -.09), (.12, .11, .09), 'xXzZY', (1.08, 1.05, 1)), (.04, .345, 0), 0, 24); m.set(lambda k: k.outside('beeswax', (-.12, 0, -.08), (.12, .13, .08), 'xXzZY'), (.46, 0, .16), 0, -32)


def coffin_bier(m):
    """the porters' bier, for a coffin and four men: two lacquered poles 2.2 long, bars, feet, two wide straps laid over; .72 wide, .36 high"""
    for z in (-.29, .29): m.tube('pole', [(-1.1, .33, z), (-.4, .315, z), (.4, .315, z), (1.1, .33, z)], .032, 8, .6, ends=True)
    for x in (-.62, 0, .62): m.stick('timber', (x, .27, -.34), (x, .27, .34), .08, .05, (1, 0, 0), OLD)
    for x in (-.62, .62): [m.stick('timber', (x, 0, z), (x, .25, z), .06, .06, tint=OLD, skip='ab') for z in (-.27, .27)]; m.stick('timber', (x, .06, -.27), (x, .06, .27), .05, .03, (0, 1, 0), OLD, skip='ab')
    for x in (-.32, .34):
        L = [(x, .12, -.37), (x, .3, -.345), (x, .355, -.29), (x, .32, -.2), (x + .01, .3, 0), (x, .32, .2), (x, .355, .29), (x, .3, .345), (x + .02, .07, .375)]
        for a, b in zip(L, L[1:]): m.stick('strap', a, b, .11, .008, (1, 0, 0), (1.1, 1.05, 1), skip='ab', size=.12)
    coil = [(.93 + math.cos(a / 14 * TAU) * .1, .365 + .006 * (a % 2), .29 + math.sin(a / 14 * TAU) * .05) for a in range(14)]; m.tube('strap', coil, .016, 5, .1, closed=True)
def bell_frame(m):
    """an old bronze bell in its frame, 1.2 wide, 1.55 high, with the log that strikes it on two cords; nothing is written on it. It rings to +x"""
    for x in (-.52, .52): m.stick('timber', (x, .04, -.3), (x, .04, .3), .1, .08, (1, 0, 0), OLD); m.stick('timber', (x, .06, 0), (x * .94, 1.42, 0), .09, .09, tint=OLD, skip='ab'); [m.stick('timber', (x, .07, s * .26), (x * .97, .45, s * .02), .05, .05, tint=(.85, .82, .78), skip='ab') for s in (-1, 1)]
    m.stick('timber', (-.66, 1.44, 0), (.66, 1.44, 0), .11, .12, (0, 0, 1), W); m.stick('timber', (-.5, .3, 0), (.5, .3, 0), .07, .04, (0, 1, 0), OLD, skip='ab')
    at = (.06, .62, 0); m.turned('bronze', at, [(.25, .0), (.262, .02), (.25, .06), (.222, .2), (.21, .38), (.185, .5), (.12, .57), (0, .59)], 18, rep=2, tint=(1.25, 1.15, 1)); m.turned('bronze', at, [(0, .5), (.17, .46), (.215, .06), (.25, 0)], 14, rep=2, tint=(.35, .33, .3))
    m.tube('bronze', smooth([(.0, 1.19, 0), (.0, 1.29, 0), (.06, 1.33, 0), (.12, 1.29, 0), (.12, 1.19, 0)], 2), .02, 6, .3, (1.2, 1.1, 1)); [m.tube('strap', [(.06 + s * .015, 1.3, 0), (.06 + s * .05, 1.36, .064), (.06 + s * .05, 1.51, .064), (.06 + s * .05, 1.51, -.064), (.06 + s * .05, 1.36, -.064), (.06 + s * .015, 1.3, 0)], .011, 5, .1) for s in (-1, 1)]
    m.tube('pole', [(-.86, .74, 0), (-.27, .74, 0)], .05, 9, .6, ends=True); [m.tube('strap', [(x, .79, 0), (x + .04, 1.4, 0)], .008, 4, .1) for x in (-.7, -.4)]; m.stick('timber', (-.84, 1.44, 0), (-.6, 1.44, 0), .06, .06, tint=OLD)


THINGS = [pasting_table, bundle_cart, drying_rack, candle_bench, candle_shelf, wax_crate, coffin_bier, bell_frame]
if __name__ == '__main__': write(OUT, Yard, THINGS)
