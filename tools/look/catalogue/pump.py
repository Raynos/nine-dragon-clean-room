"""The White Wards' second street: the great air pumps that breathe for the clinic, and the workshop for arms and legs beside them. No sheet of its own: it
wears the clinic's, and a few surfaces of the foundry's, the keepers', the bridge's and the Black Streets' sheets.

  python3 -I tools/look/catalogue/pump.py <painted> <out>    then make.mjs with pump.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, chain, cross, flat, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['white', 'pale', 'steel', 'chrome', 'sheet', 'oilcloth', 'rubber', 'hose', 'glass', 'amber', 'screen', 'red', 'battery', 'hair', 'sack', 'beige']
at = lambda sheet, i: (f'{PAINTED}/{sheet}/mockup.png', (i % 4 * 256 + 6, i // 4 * 256 + 6, i % 4 * 256 + 250, i // 4 * 256 + 250))
Pump = kit(f'{PAINTED}/ward/mockup.png', CELLS, {'mint': (270, 20, 490, 236)}, ('strap', 'timber', 'pine'), {'cast': at('foundry', 0), 'hide': at('foundry', 11), 'brass': at('keeper', 4), 'dial': at('keeper', 15), 'strap': (f'{PAINTED}/keeper/mockup.png', (530, 285, 750, 365)), 'timber': (f'{PAINTED}/black/mockup.png', (775, 578, 985, 638)), 'pine': (f'{PAINTED}/bridge/mockup.png', (520, 330, 690, 500))})
MINT, BRASS, COPPER, IRON = (1, 1.02, 1), (1.05, .95, .8), (1.15, .68, .5), (1.2, 1.2, 1.2)


def pipe(m, pts, r, tint=COPPER, sides=8, mat='brass', ends=True): m.tube(mat, pts, r, sides, .5, tint, ends=ends)
def bolts(m, spots, r=.022, axis='y', tint=IRON): [m.turned('steel', p, [(r, 0), (r * .8, r * .7), (0, r * .75)], 6, axis, tint) for p in spots]


# ---- the pump ----
def pump_frame(m):
    """the cast frame of a great air pump, 1.7 wide, 3.4 high, 1.4 deep; empty in the middle: `pump-bellows` stands on its foot plate at y .4"""
    X, Z = .7, .54; m.outside('cast', (-.85, 0, -.7), (.85, .14, .7), 'xXzZY', IRON); m.outside('mint', (-.8, .14, -.65), (.8, .34, .65), 'xXzZY', MINT); m.turned('cast', (0, .34, 0), [(.62, 0), (.62, .045), (.59, .06), (0, .06)], 22, tint=IRON); bolts(m, [(math.cos(a) * .605, .385, math.sin(a) * .605) for a in [i / 8 * TAU + .39 for i in range(8)]], .014)
    for x in (-X, X):
        for z in (-Z, Z): m.turned('mint', (x, .34, z), [(.12, 0), (.12, .06), (.085, .1), (.078, .16), (.07, 1.3), (.066, 2.46), (.085, 2.52), (.11, 2.56), (.11, 2.62)], 12, tint=MINT, rep=1); [m.turned('brass', (x, y, z), [(.082 - k, 0), (.092 - k, .012), (.092 - k, .05), (.082 - k, .062)], 12, tint=BRASS) for y, k in ((.52, 0), (1.62, .008), (2.72, .012))]
        m.outside('mint', (x - .1, 2.96, -.65), (x + .1, 3.14, .65), 'xXzZYy', MINT)
    for z in (-Z, Z): m.outside('mint', (-.8, 3.0, z - .08), (.8, 3.1, z + .08), 'zZYy', MINT)
    m.outside('mint', (-.62, 3.0, -.17), (.62, 3.26, .17), 'xXzZYy', MINT); [m.outside('cast', (-.62, y, s * .17 if s > 0 else -.19), (.62, y + .03, .19 if s > 0 else -.17), 'zZYy', IRON) for y in (3.0, 3.23) for s in (-1, 1)]; bolts(m, [(x, 3.14, z) for x in (-X, X) for z in (-Z, Z)], .04); bolts(m, [(x, 3.12, .175) for x in (-.45, -.15, .15, .45)], .024, 'z')
    for x in (-.655, .655): m.tube('chrome', [(x, .36, 0), (x, 3.0, 0)], .022, 8, .7); m.turned('brass', (x, .4, 0), [(.045, 0), (.045, .04), (.024, .06)], 8, tint=BRASS)
    m.turned('brass', (0, 2.76, 0), [(0, 0), (.13, 0), (.15, .03), (.15, .2), (.18, .24)], 14, tint=BRASS); m.turned('brass', (0, 3.26, 0), [(.1, 0), (.1, .04), (.07, .06), (.07, .1), (0, .14)], 12, tint=BRASS); pipe(m, smooth([(.07, 3.3, 0), (.3, 3.32, 0), (.46, 3.3, -.12), (.5, 3.2, -.4), (.5, 2.9, -.68)], 2) + [(.5, .2, -.68)], .035); [m.outside('cast', (.44, y, -.7), (.56, y + .04, -.6), 'xXzZYy', IRON) for y in (.24, 3.04)]
    m.turned('brass', (0, 3.13, .19), [(.095, 0), (.1, .03), (.085, .035)], 14, 'z', BRASS); m.quad('dial', (-.085, 3.045, .222), (.085, 3.045, .222), (.085, 3.215, .222), (-.085, 3.215, .222))
    [m.stick('cast', (s * .7, 1.9, -Z), (-s * .7, .5, -Z), .05, .025, (0, 1, 0), IRON, skip='ab') for s in (-1, 1)]; [m.tube('brass', [(x, .24, .68), (x, .24, .72)], .05, 10, .2, BRASS, ends=True) for x in (-.5, .5)]
def pump_bellows(m):
    """the bellows, 1.2 across, 2 m high when full; its foot is the origin: scale it in height with the breath, .35 to 1"""
    n = 9; line = [(0, 0), (.55, 0), (.57, .02), (.57, .07)]
    for i in range(n): y = .08 + i * .197; line += [(.5, y), (.585, y + .098)]
    line += [(.5, .08 + n * .197), (.56, 1.88)]; m.turned('hide', (0, 0, 0), line, 18, tint=(.75, .68, .64), rep=3, v=(0, 3)); m.turned('brass', (0, 0, 0), [(.572, .015), (.59, .025), (.59, .06), (.572, .07)], 18, tint=BRASS, rep=3)
    [m.turned('brass', (0, .08 + i * .197, 0), [(.505, -.028), (.535, -.018), (.535, .018), (.505, .028)], 18, tint=BRASS, rep=3) for i in (2, 4, 6, 8)]; m.turned('mint', (0, 0, 0), [(.5, 1.86), (.6, 1.87), (.6, 1.93), (.57, 1.945), (.12, 1.945)], 20, tint=MINT, rep=2); m.turned('brass', (0, 1.94, 0), [(.13, 0), (.13, .03), (.07, .04), (.06, .06), (0, .06)], 12, tint=BRASS); bolts(m, [(math.cos(a) * .5, 1.943, math.sin(a) * .5) for a in [i / 8 * TAU for i in range(8)]], .02)
def blades(k, R, n, tint, hub=.14):
    k.turned('brass', (0, 0, 0), [(0, -.05), (hub, -.05), (hub, .04), (hub * .6, .08), (0, .085)], 12, 'z', BRASS)
    for i in range(n):
        a = i / n * TAU + TAU / 4; d = lambda b: (math.cos(b), math.sin(b)); P = lambda r, b, z: (d(a + b)[0] * r, d(a + b)[1] * r, z); r1, r2 = hub * .9, R * .62
        both(k, 'steel', P(r1, -.22, -.035), P(r2, -.24, -.06), P(r2, .24, .06), P(r1, .22, .035), uv=((0.02, .98), (.5, .98), (.5, .02), (.02, .02)), tint=tint); both(k, 'steel', P(r2, -.24, -.06), P(R, -.12, -.05), P(R, .26, .05), P(r2, .24, .06), uv=((.5, .98), (.98, .9), (.98, .1), (.5, .02)), tint=tint)
def fan_ring(m):
    """the housing of a wall fan with its grille, 1.3 across, .4 deep; the axis lies .65 over its foot, `fan-blades` turn there"""
    c = (0, .65, 0); m.turned('mint', c, [(.55, .02), (.55, .32), (.57, .34), (.62, .34), (.65, .31), (.65, .27), (.6, .25), (.6, .05), (.65, .05), (.65, 0)], 24, 'z', MINT, 4); m.turned('cast', c, [(0, .012), (.56, .012)][::-1], 20, 'z', (.35, .36, .36)); [m.tube('chrome', [(math.cos(i / 20 * TAU) * R, .65 + math.sin(i / 20 * TAU) * R, .36 + .03 * (1 - R / .56)) for i in range(20)], .007, 4, .3, closed=True) for R in (.17, .3, .43)]
    [m.tube('chrome', [(math.cos(a) * .06, .65 + math.sin(a) * .06, .395), (math.cos(a) * .6, .65 + math.sin(a) * .6, .345)], .007, 4, .3) for a in [i / 12 * TAU for i in range(12)]]; m.turned('brass', c, [(.07, .37), (.07, .395), (.05, .4), (0, .4)], 12, 'z', BRASS); [m.stick('cast', (s * .5, .65, .06), (0, .65, .06), .05, .03, (0, 1, 0), IRON, skip='ab') for s in (-1, 1)]; m.turned('cast', c, [(.1, .02), (.1, .1), (0, .11)], 12, 'z', IRON); bolts(m, [(math.cos(a) * .625, .65 + math.sin(a) * .625, .338) for a in [i / 6 * TAU + .5 for i in range(6)]], .016, 'z')
def fan_blades(m):
    """its six blades, 1.06 across: they turn round z, .53 over their foot"""
    m.set(lambda k: blades(k, .53, 6, (1.05, 1.08, 1.05)), (0, .53, 0))


# ---- arms and legs ----
def leg(k, wood, worn=1.0):
    """a wooden leg, .82 long, its foot at 0 towards +z, plainly a thing: joints of brass, a leather cuff laced on top"""
    k.turned('pine', (0, .07, 0), [(.034, 0), (.036, .05), (.052, .2), (.056, .28), (.046, .335)], 10, tint=wood); k.turned('brass', (0, .405, 0), [(.047, 0), (.05, .01), (.05, .03), (.047, .04)], 10, tint=BRASS); [k.turned('brass', (s * .058, .45, 0), [(0, -.008), (.032, -.008), (.032, .008), (0, .008)], 9, 'x', BRASS) for s in (-1, 1)]; [k.stick('steel', (s * .056, .36, 0), (s * .062, .6, 0), .024, .008, (0, 0, 1)) for s in (-1, 1)]; k.turned('pine', (0, .455, 0), [(.0, -.012), (.045, .0), (.058, .06), (.066, .12)], 10, tint=wood); k.turned('strap', (0, .57, 0), [(.068, 0), (.08, .2), (.084, .25), (.074, .25), (.06, .05)], 10, tint=(worn, worn * .95, worn * .9))
    k.outside('pine', (-.038, .02, -.05), (.038, .075, .09), 'xXzZY', wood); k.outside('pine', (-.04, .0, -.055), (.04, .022, .19), 'xXzZYy', by(wood, .8)); q = [(-.038, .02, .19), (.038, .02, .19), (.038, .075, .09), (-.038, .075, .09)]; k.quad('pine', *q, tint=wood)
def hand(k, wood, curl=.5):
    """a wooden hand hanging down from 0, .19 long, its fingers jointed with brass pins"""
    k.stick('pine', (0, 0, 0), (0, -.09, 0), .075, .03, tint=wood)
    for i in range(4): x = -.028 + i * .0187; l = (.036, .042, .04, .032)[i]; a = (x, -.09, 0); b = add(a, (0, -l, l * curl * .5)); c = add(b, (0, -l * .8, l * curl)); k.stick('pine', a, b, .015, .016, tint=wood, skip='a'); k.stick('pine', b, c, .014, .014, tint=wood, skip='a')
    k.stick('pine', (.036, -.03, .004), (.066, -.075, .02), .017, .017, tint=wood, skip='a')
def arm(k, wood, worn=1.0, curl=.5):
    """an arm hanging down from 0, .72 long: leather cuff, brass elbow, wooden forearm and hand"""
    k.turned('strap', (0, -.24, 0), [(.046, 0), (.056, .1), (.062, .22), (.052, .22), (.04, .04)], 10, tint=(worn, worn * .95, worn * .9)); [k.stick('steel', (s * .05, -.12, 0), (s * .044, -.38, 0), .02, .007, (0, 0, 1)) for s in (-1, 1)]; [k.turned('brass', (s * .048, -.275, 0), [(0, -.007), (.026, -.007), (.026, .007), (0, .007)], 9, 'x', BRASS) for s in (-1, 1)]; k.turned('pine', (0, -.5, 0), [(.027, 0), (.034, .08), (.045, .18), (.04, .235), (0, .25)], 10, tint=wood); k.turned('brass', (0, -.525, 0), [(.024, 0), (.031, .004), (.031, .026), (.024, .03)], 9, tint=BRASS); k.set(lambda q: hand(q, wood, curl), (0, -.525, 0))
DARK, LIGHT, RAW = (.62, .5, .4), (.88, .78, .66), (1.1, 1.06, 1)
def limb_rack(m):
    """a wall board with arms and legs, finished and half finished, 1.8 wide, 1.9 high"""
    [m.stick('timber', (-.9, .11 + i * .21, .02), (.9, .11 + i * .21, .02), .205, .04 - .006 * (i % 2), (0, 1, 0), (.95 - .06 * (i % 3), .9 - .06 * (i % 3), .86 - .06 * (i % 3))) for i in range(9)]; [m.stick('timber', (x, 0, .012), (x, 1.9, .012), .09, .024, tint=(.7, .66, .62)) for x in (-.82, .82)]; m.stick('timber', (-.88, 1.72, .07), (.88, 1.72, .07), .07, .06, (0, 1, 0), (.8, .76, .72)); m.stick('timber', (-.88, .06, .17), (.88, .06, .17), .3, .035, (0, 0, 1), (1, .95, .9))
    for x, y, wood, worn, c, yaw in ((-.72, 1.66, DARK, .9, .5, 10), (-.46, 1.66, LIGHT, 1.15, .9, -8), (-.2, 1.66, DARK, .75, .2, 14)): m.tube('steel', [(x, 1.72, .08), (x, 1.72, .16), (x, 1.75, .17)], .008, 5, .1); m.set(lambda k: arm(k, wood, worn, c), (x, y, .165), yaw=yaw)
    for x, wood, worn, yaw in ((.12, LIGHT, 1.1, -12), (.42, DARK, .8, 8)): m.tube('steel', [(x, 1.72, .08), (x, 1.72, .16), (x, 1.75, .17)], .008, 5, .1); m.set(lambda k: leg(k, wood, worn), (x, .86, .15), yaw=yaw); m.tube('strap', [(x - .05, 1.66, .15), (x, 1.745, .165), (x + .05, 1.66, .15)], .008, 4, .1)
    m.set(lambda k: [k.turned('pine', (0, 0, 0), [(.034, 0), (.052, .15), (.056, .25), (.044, .32), (0, .32)], 9, tint=RAW)], (.7, 1.28, .12)); m.tube('steel', [(.7, 1.72, .08), (.7, 1.6, .12)], .005, 4, .1); m.set(lambda k: hand(k, RAW, .3), (.64, 1.16, .1)); m.set(lambda k: hand(k, RAW, .7), (.79, 1.16, .1), yaw=20)
    m.set(lambda k: leg(k, LIGHT, 1.0), (-.6, .08, .17), yaw=20); m.set(lambda k: k.turned('pine', (0, 0, 0), [(.0, 0), (.05, 0), (.058, .3), (0, .3)], 9, tint=RAW), (-.3, .08, .17)); m.set(lambda k: k.turned('pine', (0, 0, 0), [(.0, 0), (.045, 0), (.05, .42), (0, .42)], 9, tint=RAW), (-.16, .08, .2)); m.turned('strap', (.15, .08, .17), [(.07, 0), (.085, .12), (.075, .12), (.06, .01)], 10); m.turned('strap', (.36, .08, .18), [(.055, 0), (.065, .16), (.055, .16), (.05, .01)], 10, tint=(.8, .75, .7)); m.outside('timber', (.52, .08, .06), (.84, .24, .28), 'xXzZ', (.8, .76, .72)); m.quad('brass', (.53, .22, .27), (.83, .22, .27), (.83, .22, .07), (.53, .22, .07), tint=BRASS)
def limb_bench(m):
    """the bench where they are made, 1.6 wide, 1 m high with the vice, .7 deep"""
    m.stick('timber', (-.8, .77, 0), (.8, .77, 0), .68, .06, (0, 0, 1), (1.05, 1, .95)); [m.stick('timber', (x, 0, z), (x, .74, z), .08, .08, tint=(.8, .76, .72), skip='b') for x in (-.7, .7) for z in (-.26, .26)]; m.stick('timber', (-.7, .2, 0), (.7, .2, 0), .5, .035, (0, 0, 1), (.8, .76, .72)); m.outside('timber', (-.3, .6, .1), (.25, .74, .335), 'xXzZy', (.95, .9, .86)); m.turned('brass', (-.02, .67, .335), [(.02, 0), (.022, .015), (0, .025)], 8, 'z', BRASS)
    m.outside('cast', (-.62, .8, .0), (-.4, .84, .2), 'xXzZY', IRON); m.outside('cast', (-.6, .84, .04), (-.53, .96, .17), 'xXzZY', IRON); m.outside('cast', (-.45, .84, .04), (-.39, .96, .17), 'xXzZY', IRON); m.tube('steel', [(-.39, .88, .1), (-.24, .88, .1)], .014, 7, .2, ends=True); m.tube('steel', [(-.255, .8 + .02, .1), (-.255, .96, .1)], .007, 5, .2, ends=True)
    m.set(lambda k: arm(k, LIGHT, 1.05, .6), (-.49, .94, -.31), pitch=-88)
    m.set(lambda k: hand(k, RAW, .5), (.1, .82, .18), pitch=80, yaw=-50); [m.tube('strap', smooth([(x, .81, z), (x + .12, .815, z + .05), (x + .22, .81, z - .03), (x + .3, .812, z + .04)], 1), .014, 4, .2, t) for x, z, t in ((.28, -.2, W), (.34, -.1, (.8, .75, .7)))]; m.turned('strap', (.62, .8, -.16), [(.05, 0), (.062, .15), (.052, .15), (.045, .01)], 10)
    [(m.tube('pine', [(x, .815, z), add((x, .815, z), by(d, .1))], .012, 6, .2, DARK, ends=True), m.stick('steel', add((x, .815, z), by(d, .1)), add((x, .815, z), by(d, .2)), .018, .006, (0, 1, 0))) for x, z, d in ((.3, .2, (.96, 0, .28)), (.34, .12, (.99, 0, .1)), (.3, .04, (1, 0, -.05)))]; m.outside('cast', (-.02, .8, -.26), (.08, .86, -.18), 'xXzZY', IRON); m.tube('pine', [(.03, .83, -.18), (.03, .83, .06)], .013, 6, .3, DARK, ends=True)
    for x, z, y, r in ((-.45, -.05, .218, .06), (-.3, .05, .218, .055), (-.38, -.02, .32, .05)): m.set(lambda k: k.turned('pine', (0, 0, 0), [(0, -.2), (r, -.2), (r, .2), (0, .2)], 9, 'x', RAW), (x, y + r, z), yaw=8 * z / .05)
    m.outside('timber', (.15, .218, -.18), (.55, .4, .16), 'xXzZ', (.75, .7, .66)); m.quad('hide', (.16, .385, .15), (.54, .385, .15), (.54, .385, -.17), (.16, .385, -.17), tint=(.9, .85, .8)); [m.set(lambda k: k.turned('pine', (0, 0, 0), [(.0, 0), (.03, 0), (.036, .22), (0, .23)], 8, tint=w), (x, .3, z), roll=t) for x, z, t, w in ((.25, .02, 18, LIGHT), (.4, -.06, -14, DARK))]


# ---- air ----
def wheel(k, r, tint=(1.3, .45, .4)): k.tube('cast', [(math.cos(i / 12 * TAU) * r, math.sin(i / 12 * TAU) * r, 0) for i in range(12)], .011, 5, .2, tint, closed=True); [k.stick('cast', (0, 0, 0), (math.cos(a) * r, math.sin(a) * r, 0), .014, .012, (0, 0, 1), tint, skip='ab') for a in (.5, 2.6, 4.7)]; k.turned('brass', (0, 0, 0), [(.02, -.015), (.02, .012), (0, .018)], 7, 'z', BRASS)
def pressure_board(m):
    """a board with three dials without figures, valve wheels and copper pipes, 1.2 wide, 1.5 high"""
    [m.stick('timber', (-.6 + .1 + i * .2, 0, .025), (-.6 + .1 + i * .2, 1.5, .025), .195, .05 - .008 * (i % 2), (1, 0, 0), (.85, .8, .76)) for i in range(6)]; [m.stick('cast', (-.58, y, .058), (.58, y, .058), .05, .014, (0, 1, 0), IRON) for y in (.1, 1.4)]
    for x, y, r in ((-.33, 1.05, .16), (.08, 1.14, .2), (.42, 1.0, .13)): m.turned('brass', (x, y, .05), [(r, 0), (r + .012, .02), (r + .012, .055), (r - .006, .065)], 18, 'z', BRASS, 2); q = r * .99; flat(m, 'dial', [(x + math.cos(a / 16 * TAU) * q, y + math.sin(a / 16 * TAU) * q, .11) for a in range(16)], (x, y, .11), (0, 0, 1), box=q * 2)
    for x, y0, y1 in ((-.33, .3, .88), (.08, .22, .93), (.42, .3, .86)): pipe(m, [(x, y0, .1), (x, y1, .1)], .018); m.turned('brass', (x, .52, .1), [(.02, -.06), (.035, -.05), (.035, .05), (.02, .06)], 9, tint=BRASS); m.tube('brass', [(x, .52, .12), (x, .52, .2)], .012, 6, .1, BRASS); m.set(lambda k: wheel(k, .075), (x, .52, .21), roll=x * 90)
    pipe(m, [(-.62 + .03, .3, .1), (.33, .3, .1), (.42, .3, .1)], .022); pipe(m, smooth([(.08, .24, .1), (.09, .2, .1), (.16, .18, .1)], 1) + [(.56, .18, .1)], .018); [m.outside('cast', (x - .035, y - .015, .05), (x + .035, y + .015, .125), 'xXzZYy', IRON) for x, y in ((-.33, .74), (.08, .76), (.42, .74), (-.5, .3), (.45, .18))]
def copper_loot(m):
    """copper pipe in coils and a fan torn out, on a hand barrow ready to be carried off, 1.15 long, .75 deep, .75 high"""
    for z in (-.24, .24): m.stick('timber', (-.58, .2, z), (.58, .2, z), .05, .045, (0, 1, 0), (.95, .9, .86)); [m.stick('timber', (x, 0, z), (x, .19, z), .045, .045, tint=(.8, .76, .72)) for x in (-.3, .3)]
    [m.stick('timber', (x, .235, -.3), (x, .235, .3), .11, .022, (1, 0, 0), (1, .95, .9)) for x in (-.3, -.15, 0, .15, .3)]; r = random.Random(7)
    for x, z, y, R, n, r0 in ((-.17, .06, .27, .2, 4, .019), (.2, -.12, .27, .17, 3, .022)): m.tube('brass', [(x + math.cos(i / 16 * TAU) * (R + .008 * math.sin(i)), y + i / 16 * r0 * 2.1, z + math.sin(i / 16 * TAU) * (R + .008 * math.cos(i * 1.3))) for i in range(16 * n + 3)], r0, 5, .4, COPPER, ends=True)
    m.set(lambda k: (blades(k, .24, 4, (.95, .98, .95), .07), k.tube('mint', [(math.cos(i / 18 * TAU) * .27, math.sin(i / 18 * TAU) * .27, 0) for i in range(18)], .02, 5, .4, MINT, closed=True), [k.stick('steel', (0, 0, -.05), (math.cos(a) * .27, math.sin(a) * .27, -.02), .02, .01, (0, 0, 1), skip='ab') for a in (.8, 2.9, 5.0)]), (.12, .49, .1), pitch=-24, yaw=-15)
    for a, b, q in (((-.5, .31, -.2), (.42, .29, -.27), .017), ((-.46, .275, -.23), (.5, .33, .2), .014), ((-.42, .43, .12), (.36, .3, .27), .015)): pipe(m, smooth([a, add(by(add(a, b), .5), (0, .025, .02)), b], 1), q, sides=6)
def air_bottles(m):
    """five tall bottles in a rack with a chain, .9 wide, 1.5 high"""
    for i, (x, z) in enumerate(((-.31, -.1), (0, -.1), (.31, -.1), (-.16, .12), (.16, .12))):
        t = ((.62, .68, .66), (1, 1.02, 1), (.55, .6, .6), (1, 1.02, 1), (.62, .68, .66))[i]; c = (x, .05, z); m.turned('mint', c, [(.0, 0), (.09, 0), (.098, .02), (.098, 1.08), (.085, 1.17), (.045, 1.24), (.035, 1.26)], 13, tint=t, rep=1); m.turned('brass', c, [(.03, 1.26), (.03, 1.3), (.018, 1.31), (.018, 1.36)], 8, tint=BRASS); m.tube('brass', [(x, 1.36, z), (x, 1.36, z + .06)], .012, 6, .1, BRASS, ends=True); m.turned('cast', (x, 1.41, z), [(0, 0), (.032, 0), (.036, .012), (.032, .026), (0, .026)], 8, tint=(1.3, .5, .45))
    m.outside('cast', (-.44, 0, -.23), (.44, .05, .25), 'xXzZY', IRON); [m.stick('cast', (x, .05, -.215), (x, 1.12, -.215), .04, .025, tint=IRON) for x in (-.42, .42)]; [m.stick('cast', (-.44, y, -.215), (.44, y, -.215), .05, .02, (0, 1, 0), IRON) for y in (.5, 1.02)]; [m.stick('cast', (x, y, -.21), (x, y, .0), .03, .02, (0, 1, 0), IRON) for x in (-.425, .425) for y in (.5, 1.0)]
    P = [(-.42, .82, .02), (-.29, .8, .23), (-.16, .78, .26), (0, .73, .25), (.16, .78, .26), (.29, .8, .23), (.42, .82, .02)]; [chain(m, 'chrome', a, b, .028, (1.1, 1.1, 1.1)) for a, b in zip(P, P[1:])]


THINGS = [pump_frame, pump_bellows, fan_ring, fan_blades, limb_rack, limb_bench, pressure_board, copper_loot, air_bottles]
if __name__ == '__main__': write(OUT, Pump, THINGS)
