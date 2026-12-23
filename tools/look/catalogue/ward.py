"""What the clinics of the White Wards are made of, and mission 14's room: a bed, a breathing machine with its bellows apart, a hand bag, a drip stand,
a trolley, a wheelchair, batteries and their rack, bottles, a cloth screen, laundry and a wig. It wears one painted sheet of its own and some of the
bunkhouse's and the village's. Nothing in it is lettered and nothing wears a cross.

  python3 -I tools/look/catalogue/ward.py <painted> <out>    then make.mjs with white-wards.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bunks
from bunks import Bunk, FOLD, UP
from village import add, by, cross, sub, unit, W
PAINTED, OUT = sys.argv[1:3]
OWN = Image.open(f'{PAINTED}/ward/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
CELLS = ['white', 'pale', 'steel', 'chrome', 'sheet', 'oilcloth', 'rubber', 'hose', 'glass', 'amber', 'screen', 'red', 'battery', 'hair', 'sack', 'beige']


def cell(sheet, names, m): i = names.index(m); x, y = i % 4 * 256, i // 4 * 256; return sheet.crop((x + 7, y + 7, x + 249, y + 249)).resize((256, 256), Image.LANCZOS)
class Ward(Bunk):
    def save(self, path):
        name = lambda m: 'w_' + m if m in CELLS else 'b_' + m if m in bunks.CELLS else m
        own = {name(m): cell(OWN, CELLS, m) if m in CELLS else cell(bunks.SHEET, bunks.CELLS, m) for m in self.parts if name(m) != m}
        self.parts = {name(m): q for m, q in self.parts.items()}; self.pictures = {}; self.save_with(path, own)


def smooth(P, n=3):
    """a soft line through points"""
    Q = [P[0], *P, P[-1]]; at = lambda a, b, c, d, t: tuple(.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)); return [at(*Q[i:i + 4], k / n) for i in range(len(P) - 1) for k in range(n)] + [P[-1]]
def wheel(m, at, r, w, axis='x', hub='steel', sides=12): m.turned('rubber', at, [(r * .72, -w / 2), (r, -w / 2 + .004), (r, w / 2 - .004), (r * .72, w / 2)], sides, axis); m.turned(hub, at, [(0, -w * .4), (r * .74, -w * .4), (r * .74, w * .4), (0, w * .4)], sides, axis, (.8, .8, .8))
def castor(m, x, z, y=.13, r=.05): m.stick('steel', (x, r, z), (x, y, z), .035, .05, tint=(.7, .7, .7), skip='ab'); wheel(m, (x, r, z), r, .03, 'x', sides=9)
def rail(m, pts, r=.012, mat='chrome', sides=6, **k): m.tube(mat, pts, r, sides, .6, **k)
def dial(m, x, y, z, r, turn): m.turned('chrome', (x, y, z), [(r * 1.15, 0), (r * 1.15, .012), (r, .016), (r, .008)], 14, 'z'); m.turned('white', (x, y, z), [(r, .009), (0, .009)], 14, 'z', (1.02, 1, .94)); m.stick('rubber', (x, y, z + .012), (x + math.cos(turn) * r * .8, y + math.sin(turn) * r * .8, z + .012), .006, .003, (0, 0, 1), (.6, .3, .3)); [m.stick('rubber', (x + math.cos(a) * r * .75, y + math.sin(a) * r * .75, z + .0105), (x + math.cos(a) * r * .92, y + math.sin(a) * r * .92, z + .0105), .003, .002, (0, 0, 1), skip='ab') for a in [math.radians(210 - 30 * i) for i in range(9)]]


def ward_bed(m):
    """a hospital bed, 2 m long along x, .95 wide, its head at -x; the mattress is empty, its top at .68"""
    m.slab('pale', (-.96, .47, -.42), (.96, .52, .42), tint=(.9, .92, .9)); m.pillow('oilcloth', (0, .515, 0), (1.88, .17, .84), 5, 9, rep=2)
    for x, h in ((-1, 1.08), (1, .88)):
        rail(m, [(x, .12, -.42), (x, h - .07, -.42), (x, h, -.35), (x, h, .35), (x, h - .07, .42), (x, .12, .42)], .019, 'chrome', 7); m.slab('white', (x - .012, .55, -.4), (x + .012, h - .1, .4), 'x'); [castor(m, x, z, .14, .055) for z in (-.42, .42)]; m.stick('steel', (x, .3, -.42), (x, .3, .42), .03, .03, skip='ab')
    for s in (-1, 1):
        m.stick('white', (-1, .46, s * .43), (1, .46, s * .43), .05, .03, (0, 1, 0), skip='ab'); rail(m, [(-.62, .5, s * .465), (-.62, .9, s * .465), (-.56, .95, s * .465), (.36, .95, s * .465), (.42, .9, s * .465), (.42, .5, s * .465)], .012); rail(m, [(-.62, .74, s * .465), (.42, .74, s * .465)], .009, sides=5)
        for x in (-.36, -.1, .16): rail(m, [(x, .52, s * .465), (x, .95, s * .465)], .008, sides=5)
        m.stick('steel', (-.95, .3, s * .4), (.95, .46, s * .4), .03, .02, (0, 1, 0), (.7, .7, .7), skip='ab')
    rail(m, [(1.02, .42, .2), (1.1, .42, .2), (1.1, .34, .2), (1.16, .34, .2)], .009, 'steel', 5, ends=True)
def breath_machine(m):
    """a breathing machine, .5 wide, .45 deep, 1.2 high; its bellows are a piece of their own that stands on the plate at y .82 between the rods"""
    m.outside('beige', (-.25, .12, -.22), (.25, .78, .2), 'xXzZY'); m.slab('steel', (-.255, .1, -.225), (.255, .125, .205)); [castor(m, x, z, .11, .045) for x in (-.21, .21) for z in (-.18, .16)]; m.outside('steel', (-.225, .38, .2), (.225, .755, .208), 'xXyYZ')
    dial(m, -.115, .65, .208, .075, 2.3); dial(m, .115, .65, .208, .075, .9); [m.turned('rubber', (x, .49, .208), [(.026, 0), (.023, .022), (0, .024)], 10, 'z') for x in (-.16, -.08, 0)]; m.slab('red', (.09, .465, .208), (.15, .515, .222)); [m.turned(q, (x, .42, .208), [(.011, 0), (.009, .008), (0, .01)], 7, 'z', k) for q, x, k in (('amber', .1, (1.3, 1, .7)), ('pale', .14, (.7, 1.2, .8)), ('red', .18, W))]
    for y in (.18, .22, .26, .3): m.slab('rubber', (-.17, y, .2), (.17, y + .014, .203), tint=(.6, .6, .6), skip='z')
    m.turned('steel', (0, .78, 0), [(.17, 0), (.17, .03), (.155, .04), (0, .04)], 18); m.turned('chrome', (0, 1.165, 0), [(0, 0), (.165, 0), (.165, .022), (.05, .035), (0, .035)], 18); [rail(m, [(math.cos(a) * .148, .81, math.sin(a) * .148), (math.cos(a) * .148, 1.17, math.sin(a) * .148)], .007, sides=5) for a in (.79, 2.36, 3.93, 5.5)]
    m.tube('hose', smooth([(.12, .8, .12), (.2, .84, .2), (.29, .78, .26), (.33, .6, .3), (.32, .42, .3), (.37, .3, .3), (.45, .32, .29)]), .021, 8, .12, ends=True); m.turned('chrome', (.12, .78, .12), [(.028, 0), (.028, .03), (0, .03)], 9); rail(m, [(-.25, .7, -.24), (-.25, .82, -.28), (.25, .82, -.28), (.25, .7, -.24)], .012, sides=6)
def breath_bellows(m):
    """the bellows, .3 high when full; its foot is the origin: scale it in height with the breath, .35 to 1"""
    n = 9; line = [(.0, 0), (.115, 0)]
    for i in range(n): line += [(.118, .006 + i * .03), (.092, .021 + i * .03)]
    m.turned('rubber', (0, 0, 0), line + [(.116, .276)], 16, tint=(1.7, 1.75, 1.7), rep=3); m.turned('steel', (0, 0, 0), [(.12, .276), (.12, .292), (.03, .3), (0, .3)], 16)
def hand_bag(m):
    """a bag to breathe for somebody by hand, .46 long, its mask at +x"""
    m.pillow('rubber', (-.03, .01, 0), (.25, .125, .125), 5, 2.4, (1.5, 1.55, 1.5)); at = lambda x: (x, .072, 0); m.turned('chrome', at(0), [(.0, -.215), (.02, -.215), (.022, -.17), (.03, -.165), (.03, -.145)], 10, 'x'); m.turned('chrome', at(0), [(.03, .088), (.03, .11), (.02, .115), (.02, .155), (.026, .16)], 10, 'x'); m.turned('glass', at(0), [(.026, .16), (.055, .195), (.06, .2)], 12, 'x', (1.3, 1.35, 1.3)); m.turned('rubber', at(0), [(.056, .196), (.068, .2), (.07, .214), (.058, .22), (.045, .21)], 12, 'x', (1.2, 1.2, 1.2))
def drip_stand(m):
    """a drip on its stand, 2 m high, its line hanging free"""
    for i in range(5): a = i / 5 * math.tau + .3; x, z = math.cos(a) * .27, math.sin(a) * .27; m.stick('steel', (0, .12, 0), (x, .1, z), .035, .025, skip='a'); castor(m, x, z, .1, .032)
    rail(m, [(0, .1, 0), (0, 1.2, 0)], .015, 'steel', 8); rail(m, [(0, 1.15, 0), (0, 1.98, 0)], .01, 'chrome', 7); m.turned('rubber', (0, 1.13, 0), [(.022, 0), (.024, .05), (.015, .06)], 9)
    for s in (-1, 1): rail(m, [(0, 1.95, 0), (s * .1, 2.0, 0), (s * .15, 1.97, 0), (s * .16, 1.92, 0), (s * .13, 1.91, 0)], .006, 'chrome', 5, ends=True)
    m.pillow('glass', (.14, 1.6, 0), (.14, .27, .05), 4, 3.6, (1.35, 1.4, 1.35), foot=False); m.stick('rubber', (.14, 1.86, 0), (.14, 1.92, 0), .02, .004); m.tube('glass', [(.14, 1.62, 0), (.14, 1.51, 0)], .011, 7, .2, (1.3, 1.35, 1.3), ends=True); m.tube('chrome', smooth([(.14, 1.52, 0), (.15, 1.2, .02), (.2, .85, .06), (.13, .72, .1), (.04, .9, .06), (.03, 1.12, .03)]), .0045, 4, .5, (1.2, 1.25, 1.2))
def ward_trolley(m):
    """a trolley to push a patient on, 2 m along x, .65 wide, its pad at .83"""
    m.slab('steel', (-.98, .72, -.31), (.98, .765, .31)); m.pillow('oilcloth', (0, .76, 0), (1.92, .075, .6), 5, 12, (.95, .95, .95), 2); m.slab('steel', (-.8, .27, -.27), (.8, .29, .27)); m.slab('sheet', (-.62, .29, -.2), (-.2, .4, .18)); m.tube('steel', [(.2, .37, -.2), (.2, .37, .2)], .08, 9, .5, (.75, .8, .78), ends=True)
    for s in (-1, 1):
        for x in (-.82, .82): rail(m, [(x, .15, s * .28), (x, .73, s * .28)], .016, 'steel', 7); castor(m, x, s * .28, .17, .075)
        rail(m, [(s * .97, .74, -.26), (s * 1.05, .86, -.26), (s * 1.05, .86, .26), (s * .97, .74, .26)], .013); rail(m, [(-.7, .76, s * .33), (-.7, .96, s * .34), (-.64, 1.0, s * .34), (.6, 1.0, s * .34), (.66, .96, s * .34), (.66, .76, s * .33)], .011); [rail(m, [(x, .77, s * .335), (x, 1.0, s * .34)], .008, sides=5) for x in (-.3, .02, .34)]
        m.stick('red', (-.45 if s > 0 else .3, .845, -.3), (-.45 if s > 0 else .3, .845, .3), .05, .006, skip='ab', tint=(.8, .8, .8))
def wheelchair(m):
    """a folding wheelchair, .66 wide, .95 deep, .93 high, looking to +z"""
    m.slab('red', (-.21, .465, -.2), (.21, .5, .22), tint=(.85, .85, .85)); q = [(-.21, .52, -.2), (.21, .52, -.2), (.21, .9, -.27), (-.21, .9, -.27)]; m.quad('red', *q, tint=(.95, .95, .95)); m.quad('red', *[add(p, (0, 0, -.02)) for p in (q[1], q[0], q[3], q[2])], tint=(.7, .7, .7)); m.stick('red', (-.21, .9, -.28), (.21, .9, -.28), .025, .025)
    for s in (-1, 1):
        x = s * .225; rail(m, [(x, .32, -.2), (x, .5, -.21), (x, .93, -.28), (x, .95, -.36), (x, .94, -.42)], .013, 'chrome', 7); m.tube('rubber', [(x, .95, -.34), (x, .94, -.44)], .019, 7, .2, ends=True); rail(m, [(x, .48, -.2), (x, .48, .24), (x, .42, .29), (x, .16, .42)], .013, 'chrome', 7); rail(m, [(x, .7, -.23), (x, .7, .1), (x, .64, .15), (x, .48, .15)], .011); m.stick('rubber', (x, .72, -.2), (x, .72, .1), .045, .025); m.slab('steel', (min(x, x - s * .16), .12, .36), (max(x, x - s * .16), .135, .5)); rail(m, [(x, .48, .14), (x, .2, .2)], .011, sides=5); wheel(m, (x, .09, .2), .09, .028, 'x', sides=10); rail(m, [(-x, .34, -.12), (x, .46, .0)], .011, sides=5)
        X = s * .285; ring = lambda r, u: [(u, .305 + math.sin(a) * r, -.12 + math.cos(a) * r) for a in [k / 18 * math.tau for k in range(18)]]; m.tube('rubber', ring(.29, X), .016, 5, .3, closed=True); rail(m, ring(.262, X + s * .035), .006, 'chrome', 4, closed=True); m.turned('steel', (X, .305, -.12), [(0, -.03), (.03, -.03), (.03, .03), (0, .03)], 9, 'x'); [rail(m, [(X, .305, -.12), (X, .305 + math.sin(a) * .28, -.12 + math.cos(a) * .28)], .003, 'chrome', 3) for a in [k / 10 * math.tau for k in range(10)]]
def basin_jug(m):
    """an enamel basin and its jug, .6 wide"""
    m.turned('enamel', (-.1, 0, 0), [(.1, 0), (.13, .015), (.19, .11), (.205, .115), (.2, .108), (.18, .1), (.12, .022), (0, .02)], 18, tint=(1, 1, 1)); m.turned('enamel', (.22, 0, .02), [(.07, 0), (.09, .06), (.085, .14), (.055, .2), (.062, .26), (.052, .26), (.045, .2), (0, .18)], 14); m.tube('enamel', [(.275, .235, .02), (.345, .22, .02), (.35, .14, .02), (.305, .085, .02)], .009, 6, .3); m.stick('enamel', (.178, .225, .02), (.147, .264, .02), .045, .008, (0, 0, 1))
def battery_rack(m):
    """a steel rack for batteries, 1.2 wide, .4 deep, 1.8 high, empty: four boards at .1, .6, 1.1 and 1.6, each with three pairs of clamps"""
    for x in (-.58, .58):
        for z in (-.18, .18): m.stick('pale', (x, 0, z), (x, 1.8, z), .04, .04, tint=(.85, .87, .85))
        m.stick('pale', (x, .1, -.18), (x, .6, .18), .025, .006, (1, 0, 0)); m.stick('pale', (x, 1.1, -.18), (x, 1.6, .18), .025, .006, (1, 0, 0))
    for j, y in enumerate((.1, .6, 1.1, 1.6)):
        m.slab('steel', (-.58, y - .02, -.18), (.58, y, .18), tint=(.8, .8, .8)); m.stick('pale', (-.56, y, .19), (.56, y, .19), .05, .015, (0, 1, 0), (.95, .95, .95), skip='ab')
        if j < 3:
            m.stick('steel', (-.56, y + .3, -.185), (.56, y + .3, -.185), .06, .012, (0, 1, 0), (.7, .7, .7), skip='ab')
            for i in range(3):
                for d, q in ((-.05, 'red'), (.05, 'rubber')): x = -.37 + i * .37 + d; e = (x + d * .7, y + .06 + .02 * ((i + j) % 3), .02 + .05 * ((i * 2 + j) % 3)); m.tube(q, [(x, y + .3, -.17), (x, y + .27, -.12), add(e, (-d * .3, .09, -.03)), e], .008, 5, .3, (.75, .7, .7) if q == 'red' else (1.2, 1.2, 1.2)); m.stick('steel', e, add(e, (d * .25, -.055, .02)), .022, .014)
def ward_battery(m):
    """one battery, .28 by .19 by .2 high, with a strap to carry it by"""
    m.outside('battery', (-.135, 0, -.09), (.135, .16, .09), 'xXzZy'); m.outside('rubber', (-.14, .155, -.095), (.14, .182, .095), 'xXzZyY', (1.1, 1.1, 1.1)); [m.turned('steel', (x, .182, -.05), [(.014, 0), (.012, .02), (0, .02)], 8, tint=k) for x, k in ((-.1, (1.1, .5, .45)), (.1, W))]; [m.turned('rubber', (x, .182, .03), [(.016, 0), (.014, .006), (0, .006)], 8, tint=(1.6, 1.6, 1.6)) for x in (-.09, -.03, .03, .09)]; m.tube('red', [(-.142, .14, 0), (-.13, .21, 0), (0, .235, 0), (.13, .21, 0), (.142, .14, 0)], .008, 5, .3, (.8, .75, .75))
def queue_rail(m):
    """a rail to queue along, 1.8 m, with a box for number tickets on its end; the ticket that hangs out is blank"""
    for x in (-.85, .85): m.turned('steel', (x, 0, 0), [(.15, 0), (.15, .015), (.03, .035)], 14, tint=(.75, .75, .75)); rail(m, [(x, .02, 0), (x, .95, 0)], .02, 'chrome', 8); m.turned('chrome', (x, .95, 0), [(.028, 0), (.028, .03), (0, .045)], 9)
    rail(m, [(-.85, .9, 0), (.85, .9, 0)], .017, 'chrome', 7); rail(m, [(-.85, .5, 0), (.85, .5, 0)], .012, 'chrome', 6); m.slab('white', (.76, .98, -.06), (.94, 1.24, .07), 'z'); m.slab('pale', (.755, 1.2, -.065), (.945, 1.25, .075)); m.slab('rubber', (.8, 1.07, .07), (.9, 1.085, .074), tint=(.5, .5, .5)); m.stick('sheet', (.85, 1.08, .075), (.85, 1.01, .095), .05, .001, tint=(1.05, 1.04, 1)); m.turned('red', (.85, 1.15, .07), [(.02, 0), (.018, .014), (0, .017)], 10, 'z')
def bottle_cabinet(m):
    """a cabinet of bottles, .8 by .35, 1.75 high. Its doors have frames and no panes, so that the bottles show"""
    X, Z, H = .4, .17, 1.7; m.outside('white', (-X, .1, -Z), (X, H, Z - .02), 'xXzY'); m.inside('pale', (-X + .015, .62, -Z + .01), (X - .015, H - .02, Z - .02), 'xXzYy', (.62, .66, .64)); m.slab('white', (-X, .1, Z - .03), (X, .62, Z - .01)); [m.stick('steel', (x, 0, z), (x, .1, z), .035, .035, tint=(.7, .7, .7)) for x in (-.36, .36) for z in (-.13, .13)]
    for s in (-1, 1):
        a, b = sorted((s * .008, s * (X - .01))); m.quad('white', (a, .13, Z - .008), (b, .13, Z - .008), (b, .59, Z - .008), (a, .59, Z - .008), tint=(.95, .95, .95)); m.turned('chrome', (s * .05, .36, Z - .008), [(.014, 0), (.012, .016), (0, .018)], 8, 'z')
        for p, q in (((a + .018, .64), (a + .018, H - .02)), ((b - .018, .64), (b - .018, H - .02))): m.stick('white', (*p, Z - .01), (*q, Z - .01), .036, .02, skip='ab')
        for y in (.655, H - .035): m.stick('white', (a + .036, y, Z - .01), (b - .036, y, Z - .01), .036, .02, (0, 1, 0), skip='ab')
        m.turned('chrome', (s * .028, 1.15, Z), [(.011, 0), (.01, .014), (0, .016)], 7, 'z')
    r = random.Random(8)
    for y in (.98, 1.33): m.slab('steel', (-X + .015, y, -Z + .01), (X - .015, y + .012, Z - .05), tint=(.8, .85, .83), skip='abz')
    for y in (.625, .992, 1.342):
        x = -.34
        while x < .34:
            R, h = r.choice(((.024, .11), (.03, .15), (.036, .19), (.028, .22), (.04, .13))); q = r.choice(('amber', 'amber', 'amber', 'glass', 'white')); z = r.uniform(-.07, .03); m.turned(q, (x + R, y, z), [(R, 0), (R, h * .7), (R * .45, h * .82), (R * .45, h * .9)], 7, tint=(1.15, 1.1, 1.05)); m.turned('rubber' if q != 'white' else 'steel', (x + R, y, z), [(R * .55, h * .9), (R * .55, h), (0, h)], 6); x += R * 2 + r.uniform(.006, .035)
def cloth_screen(m):
    """a folding screen of cloth, three leaves, 1.9 wide, 1.75 high"""
    P = [(-.95, -.1), (-.32, .12), (.32, -.12), (.95, .1)]
    for (x0, z0), (x1, z1) in zip(P, P[1:]):
        d = unit((x1 - x0, 0, z1 - z0)); a, b = add((x0, 0, z0), by(d, .02)), add((x1, 0, z1), by(d, -.02)); up = lambda p, y: (p[0], y, p[2]); rail(m, [up(a, .06), up(a, 1.72), add(up(a, 1.75), by(d, .03)), add(up(b, 1.75), by(d, -.03)), up(b, 1.72), up(b, .06)], .012, 'white', 6); rail(m, [up(a, .28), up(b, .28)], .009, 'white', 5); n = 6; f = lambda t, y: add(up(a, y), by(sub(b, a), .03 + .94 * t), (0, 0, .02 * math.sin(t * 19)))
        for i in range(n): s, t = i / n, (i + 1) / n; m.quad('screen', f(s, .3), f(t, .3), f(t, 1.7), f(s, 1.7), ((s * .94 + .03, .98), (t * .94 + .03, .98), (t * .94 + .03, .02), (s * .94 + .03, .02)))
        [m.turned('rubber', up(p, 0), [(.018, 0), (.016, .06)], 7) for p in (a, b)]
def laundry_bin(m):
    """a sack in a frame on wheels, .6 by .5, .9 high, sheets over its edge"""
    for x in (-.27, .27):
        for z in (-.2, .2): rail(m, [(x, .1, z), (x, .84, z)], .012, 'chrome', 6); castor(m, x, z, .11, .04)
    q = [(-.27, .84, -.2), (.27, .84, -.2), (.27, .84, .2), (-.27, .84, .2)]; rail(m, q, .013, 'chrome', 6, closed=True); rail(m, [(x, .16, z) for x, _, z in q], .01, 'steel', 5, closed=True); n = 16; f = lambda i, y, k: (math.copysign(abs(math.cos(i / n * math.tau)) ** .45, math.cos(i / n * math.tau)) * .275 * k, y, math.copysign(abs(math.sin(i / n * math.tau)) ** .45, math.sin(i / n * math.tau)) * .205 * k)
    for (y0, k0), (y1, k1) in (((.2, .8), (.5, .98)), ((.5, .98), (.86, 1.02))):
        for i in range(n): m.quad('sack', f(i + 1, y0, k0), f(i, y0, k0), f(i, y1, k1), f(i + 1, y1, k1), ((FOLD((i + 1) / 4), 1 - y0), (FOLD(i / 4), 1 - y0), (FOLD(i / 4), 1 - y1), (FOLD((i + 1) / 4), 1 - y1)))
    m.pillow('sheet', (-.05, .72, 0), (.46, .24, .34), 4, 2.6, rep=1.4); m.quad('sheet', (.02, .5, .225), (.2, .46, .225), (.2, .87, .2), (.0, .88, .2)); m.quad('sheet', (.0, .88, .2), (.2, .87, .2), (.16, .92, .02), (.02, .93, .02))
def folded_sheets(m):
    """six folded sheets, .4 by .3, .26 high"""
    r = random.Random(3); y = 0
    for i in range(6): h = r.uniform(.036, .05); a, b = .2 + r.uniform(-.008, .008), .15 + r.uniform(-.006, .008); d = r.uniform(-.012, .012); m.slab('sheet' if i != 3 else 'screen', (-a + d, y + .002, -b), (a + d, y + h, b), tint=(1 - .03 * (i % 2),) * 3); m.stick('sheet', (-a + d, y + h * .5, b), (a + d, y + h * .5, b), h * .5, .012, (0, 1, 0), (.8, .8, .8), skip='ab'); y += h
def wig_stand(m):
    """a wig of long black hair on a cloth head without a face, .55 high"""
    m.turned('ply', (0, 0, 0), [(.085, 0), (.08, .018), (.022, .03), (.018, .1), (.05, .125)], 14, tint=(.7, .6, .5)); m.pillow('sheet', (0, .12, .005), (.15, .25, .185), 5, 2.2, (.95, .88, .78), foot=False)
    n = 11; e = lambda i: math.radians(-18 + i / n * 216); R = lambda i, k: (math.cos(e(i)) * .092 * k, -math.sin(e(i)) * .112 * k); ys = ((.395, .25), (.375, .72), (.32, 1.02), (.2, 1.06), (.04, 1.0), (-.0, .97))
    for (y0, k0), (y1, k1) in zip(ys, ys[1:]):
        for i in range(n):
            (a, b), (c, d) = R(i, k0), R(i + 1, k0); (p, q), (s, t) = R(i, k1), R(i + 1, k1); low = .03 * math.sin(i * 1.9) if y1 == 0 else 0; u = lambda j, y: (FOLD(j * .5), .02 + (.4 - y) * 1.8)
            m.quad('hair', (p, y1 + low + .02 * (y1 == 0), q), (s, y1 + low + .02 * (y1 == 0), t), (c, y0, d), (a, y0, b), (u(i, y1), u(i + 1, y1), u(i + 1, y0), u(i, y0)), (1.25, 1.2, 1.2), [unit((p, .02, q)), unit((s, .02, t)), unit((c, (y0 - .25) * .8, d)), unit((a, (y0 - .25) * .8, b))])
    m.pillow('hair', (0, .295, 0), (.172, .1, .2), 5, 2.1, (1.25, 1.2, 1.2), foot=False)


THINGS = [ward_bed, breath_machine, breath_bellows, hand_bag, drip_stand, ward_trolley, wheelchair, basin_jug, battery_rack, ward_battery, queue_rail, bottle_cabinet, cloth_screen, laundry_bin, folded_sheets, wig_stand]
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in THINGS:
        m = Ward(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); Q = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:16}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)), [round((max(p[k] for p in Q) + min(p[k] for p in Q)) / 2 if k != 1 else min(p[1] for p in Q), 3) for k in range(3)])
