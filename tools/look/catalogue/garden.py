"""The Cloud Gardens' set: the gardeners' tools, their tea, and what stands in pots and on stands in an old garden that is well kept.
One painted sheet of its own.

  python3 -I tools/look/catalogue/garden.py <painted> <out>    then make.mjs with garden.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, cross, flat, heap, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['ash', 'steel', 'twigs', 'basket', 'cuttings', 'zinc', 'blue', 'celadon', 'rose', 'bronze', 'needles', 'barky', 'peony', 'leaves', 'hat', 'indigo']
PARTS = {'edge': (262, 225, 506, 252), 'pale': (528, 262, 548, 300), 'petal': (24, 800, 84, 850), 'spoke': (548, 645, 598, 700), 'leaf': (300, 900, 345, 955), 'plain': (300, 380, 480, 440), 'dark': (300, 30, 480, 120), 'straw': (540, 800, 620, 880)}
Garden = kit(f'{PAINTED}/garden/mockup.png', CELLS, PARTS, ('ash', 'rose'))


# ---- tools ----
def shears_(m):
    """upright: handles below, points up, .74 long, a hand open"""
    for s in (-1, 1):
        m.tube('ash', [(s * .095, .0, 0), (s * .075, .18, 0), (s * .045, .34, 0)], lambda t: .017 - .004 * t, 8, .4, ends=True, tint=(1.1, 1.06, 1)); m.tube('steel', [(s * .045, .335, 0), (s * .036, .38, 0), (-s * .002, .45, s * .004)], lambda t: .014 - .002 * t, 7, .3, tint=(1.5, 1.5, 1.55), ends=True)
        q = [(-s * .000, .43, s * .005), (-s * .050, .455, s * .005), (-s * .05, .72, s * .005), (-s * .044, .745, s * .005)]
        for f in (1, -1): e = [add(p, (0, 0, f * .0035)) for p in q]; u = ((.05, .1), (.05, .9), (.9, .9), (.95, .1)); fl = cross(sub(e[1], e[0]), sub(e[2], e[0]))[2] * f > 0; m.quad('steel', *(e if fl else e[::-1]), u if fl else u[::-1], (1.35, 1.35, 1.4), [(0, 0, f)] * 4)
        m.stick('edge', (-s * .05, .455, s * .005), (-s * .05, .72, s * .005), .006, .008, tint=(1.2, 1.2, 1.2), skip='ab')
    m.turned('steel', (0, .445, 0), [(0, -.016), (.014, -.014), (.014, .014), (0, .016)], 8, 'z', (1.9, 1.85, 1.7))
def shears_lean(m):
    """leaning on a wall or a hedge's foot, points up, against -z"""
    m.set(shears_, pitch=-14)
def shears_lying(m):
    """lying on the grass or a stone, a little turned"""
    m.set(shears_, (0, .02, 0), pitch=88)
def broom_(m):
    m.tube('ash', [(0, .45, 0), (.004, 1.0, .003), (0, 1.6, 0)], .0145, 7, .6, ends=True, tint=(1.05, 1, .92)); r = random.Random(4)
    m.turned('twigs', (0, 0, 0), [(.17, .0), (.15, .12), (.085, .34), (.045, .5), (.02, .56)], 12, tint=(1.05, 1.0, .95), rep=2); m.turned('twigs', (0, 0, 0), [(0, .05), (.17, 0)], 12, tint=(.5, .5, .5)); [m.turned('basket', (0, y, 0), [(R, 0), (R + .007, .007), (R, .016)], 11, tint=(1.1, 1.05, 1), rep=2) for y, R in ((.33, .088), (.41, .068), (.49, .048))]
    for i in range(22): a = i / 22 * TAU + r.uniform(-.1, .1); c, s = math.cos(a), math.sin(a); k = r.uniform(.95, 1.28); w = .008; u = r.random() * .8; o, t = (c * .115, .23, s * .115), (c * .17 * k, r.uniform(-.0, .05), s * .17 * k); both(m, 'twigs', add(t, (-s * w, 0, c * w)), add(t, (s * w, 0, -c * w)), add(o, (s * w, 0, -c * w)), add(o, (-s * w, 0, c * w)), uv=((u, .95), (u + .12, .95), (u + .12, .1), (u, .1)))
def twig_broom(m):
    """leaning, against -z, 1.55 high"""
    m.set(broom_, (0, .0, 0), pitch=-10)
def garden_ladder(m):
    """a gardener's ladder on three legs, 2.4 high, 1.15 wide at its foot: for the tops of hedges"""
    H = 2.36; f = lambda s, t: (s * (.5 - .36 * t), H * t, .5 - .47 * t)
    for s in (-1, 1): m.tube('ash', [f(s, 0), f(s, .5), f(s, 1)], lambda t: .034 - .008 * t, 8, .8, ends=True); m.turned('dark', add(f(s, 0), (0, .0, 0)), [(.036, 0), (.038, .05), (.034, .055)], 8, tint=(1.5, 1.5, 1.5))
    for i in range(8): t = .09 + i * .121; a, b = f(-1, t), f(1, t); m.tube('ash', [add(a, (-.02, 0, 0)), add(b, (.02, 0, 0))], .018, 7, .5, tint=(1.1, 1.05, 1), ends=True)
    m.stick('ash', add(f(-1, .985), (-.03, 0, 0)), add(f(1, .985), (.03, 0, 0)), .07, .04, (0, 1, 0)); m.tube('ash', [(0, H * .975, .0), (0, H * .5, -.3), (0, .0, -.62)], lambda t: .024 + .008 * t, 8, .8, ends=True); m.stick('dark', (-.05, H * .975, .02), (.05, H * .975, .02), .03, .03, (0, 1, 0), (1.6, 1.6, 1.6)); m.tube('basket', smooth([(0, .92, -.38), (0, .84, -.0), (0, .92, .315)], 2), .006, 5, .3)
def rake_hoe(m):
    """a bamboo rake and a hoe, leaning side by side against -z, 1.65 high"""
    def rake(k):
        k.tube('ash', [(0, .0, 0), (0, 1.62, 0)], .0135, 7, .6, ends=True); k.stick('basket', (-.1, 1.4, .004), (.1, 1.4, .004), .022, .012, (0, 1, 0)); k.stick('basket', (-.05, 1.28, .004), (.05, 1.28, .004), .02, .012, (0, 1, 0))
        for i in range(11): t = i / 10 * 2 - 1; k.tube('straw', [(t * .012, 1.12, 0), (t * .1, 1.4, .004), (t * .185, 1.58 - abs(t) * .03, .012), (t * .195, 1.615 - abs(t) * .035, .06)], .0055, 4, .2, (1.1, 1.05, .95))
    def hoe(k): k.tube('ash', [(0, 0, 0), (0, 1.6, 0)], .016, 7, .6, tint=(.95, .9, .85), ends=True); k.turned('steel', (0, 1.5, 0), [(.022, -.03), (.022, .05)], 8, tint=(1.4, 1.4, 1.4)); q = [(-.075, 1.4, .17), (.075, 1.4, .17), (.055, 1.53, .015), (-.055, 1.53, .015)]; both(k, 'steel', *q, tint=(1.5, 1.5, 1.55))
    m.set(rake, (-.12, 0, .0), pitch=-9); m.set(hoe, (.17, 0, .02), pitch=-8, roll=3)
def mower(m):
    """an old hand mower: a roller, a reel of blades, a long handle; .5 wide, 1.25 long, 1 high; it is pushed towards -z"""
    m.turned('steel', (0, .09, .14), [(0, -.19), (.09, -.19), (.09, .19), (0, .19)], 14, 'x', (1.3, 1.3, 1.3), 2)
    for s in (-1, 1): m.stick('zinc', (s * .215, .1, .2), (s * .215, .17, -.22), .15, .016, (0, 1, 0), (1.1, 1.1, 1.1)); m.turned('dark', (s * .232, .11, -.12), [(0, -.018), (.05, -.018), (.105, -.012), (.105, .012), (.05, .018), (0, .018)], 14, 'x', (1.7, 1.7, 1.7)); m.tube('dark', [(s * .235, .13, .1), (s * .2, .42, .38), (s * .1, .62, .57)], .011, 6, .4, (1.7, 1.7, 1.7))
    n = 5
    for i in range(n):
        for j in range(4): f = lambda t, R: ((t - .5) * .4, .125 + math.cos(i / n * TAU + t * 1.2) * R, -.13 + math.sin(i / n * TAU + t * 1.2) * R); a, b = j / 4, (j + 1) / 4; both(m, 'edge', f(a, .085), f(b, .085), f(b, .06), f(a, .06), tint=(1.1, 1.1, 1.15))
    m.tube('steel', [(-.21, .125, -.13), (.21, .125, -.13)], .012, 6, .3); m.stick('steel', (-.21, .04, -.1), (.21, .04, -.1), .07, .01, (0, 0, 1), (1.3, 1.3, 1.3)); m.stick('zinc', (-.215, .235, -.04), (.215, .235, -.04), .09, .014, (0, .5, 1), (1.1, 1.1, 1.1)); m.tube('ash', [(0, .5, .45), (0, .97, .93)], .019, 7, .6, ends=True); m.stick('dark', (-.11, .61, .565), (.11, .61, .565), .03, .02, (0, 1, 0), (1.7, 1.7, 1.7)); m.tube('ash', [(-.21, .985, .945), (.21, .985, .945)], .018, 8, .4, tint=(1.1, 1.05, 1), ends=True)
def watering_can(m):
    """green zinc with a long spout to +x and a brass rose, .6 long, .42 high"""
    c = (-.12, 0, 0); m.turned('zinc', c, [(.105, 0), (.108, .012), (.105, .02), (.1, .235), (.106, .245), (.098, .25)], 16, rep=2, tint=(1.15, 1.15, 1.15)); m.turned('dark', c, [(.098, .25), (.09, .2), (0, .195)], 16, tint=(.8, .9, .8)); flat(m, 'zinc', [add(c, (math.cos(a) * .1, .25, math.sin(a) * .1)) for a in [math.pi * (.55 + .9 * i / 6) for i in range(7)]], add(c, (-.05, .252, 0)), (0, 1, 0), (1.1, 1.1, 1.1))
    m.tube('zinc', [(-.03, .05, 0), (.12, .16, 0), (.3, .335, 0)], lambda t: .026 - .012 * t, 8, .4, (1.1, 1.1, 1.1)); d = unit((.18, .175, 0)); m.tube('bronze', [(.295, .33, 0), add((.295, .33, 0), by(d, .035)), add((.295, .33, 0), by(d, .05))], lambda t: .014 + .034 * min(1, t * 1.4), 10, .3, (1.7, 1.5, 1.1), ends=True); m.tube('dark', [(.0, .235, 0), (.17, .215, 0)], .005, 5, .2, (1.6, 1.8, 1.6)); m.tube('zinc', smooth([(-.03, .24, 0), (-.05, .37, 0), (-.12, .41, 0), (-.2, .36, 0), (-.235, .22, 0), (-.222, .1, 0)], 2), .0095, 7, .3, (1.2, 1.2, 1.2)); m.tube('ash', smooth([(-.065, .39, 0), (-.12, .412, 0), (-.17, .392, 0)], 1), .0145, 7, .2, ends=True)
def pole_buckets(m):
    """a carrying pole laid across two wooden buckets of water, 1.65 wide"""
    for s in (-1, 1):
        c = (s * .58, 0, 0); m.turned('barky', c, [(.135, 0), (.165, .3), (.15, .3)], 14, rep=3, tint=(1.15, 1.05, .95)); m.turned('barky', c, [(.15, .3), (.143, .25)], 14, rep=3, tint=(.7, .65, .6)); m.turned('dark', c, [(.146, .235), (0, .235)], 14, tint=(1.0, 1.25, 1.45)); [m.turned('basket', c, [(R, y), (R + .006, y + .006), (R + .003, y + .022)], 14, rep=2) for y, R in ((.05, .141), (.21, .155))]
        for q in (-1, 1): m.stick('barky', add(c, (0, .2, q * .158)), add(c, (0, .37, q * .166)), .05, .016, (1, 0, 0), (1.1, 1, .9))
        m.stick('ash', add(c, (0, .35, -.18)), add(c, (0, .35, .18)), .032, .024, (0, 1, 0))
    m.stick('basket', (-.82, .378, .03), (0, .398, .0), .055, .024, (0, 0, 1), (1.1, 1.05, 1)); m.stick('basket', (0, .398, 0), (.82, .378, -.03), .055, .024, (0, 0, 1), (1.1, 1.05, 1)); [m.tube('straw', smooth([(s * .7, .39, s * -.03), (s * .73, .2, .2 * s), (s * .78, .02, .16 * s), (s * .72, .012, .05 * s)], 2), .006, 5, .2) for s in (-1, 1)]
def clippings_basket(m):
    """a round basket, heaped with cut hedge, .58 across, .55 high; some of it lies beside"""
    m.turned('basket', (0, 0, 0), [(.2, 0), (.23, .1), (.27, .36), (.285, .375), (.27, .39), (.25, .36)], 16, rep=4, tint=(1.05, 1.02, .98)); r = random.Random(2); heap(m, 'cuttings', (0, .34, 0), .262, .15, r); [m.tube('basket', smooth([(s * .265, .33, -.07), (s * .3, .43, -.05), (s * .3, .43, .05), (s * .265, .33, .07)], 1), .01, 6, .2) for s in (-1, 1)]
    for i in range(46): a, q = r.uniform(0, TAU), r.uniform(.05, .27) if i < 38 else r.uniform(.29, .31); y = .34 + .15 * (1 - (q / .262) ** 2) if i < 38 else .008; o = (math.cos(a) * q, max(y, .008), math.sin(a) * q); e = r.uniform(0, TAU); d = unit((math.cos(e), r.uniform(.1, .9) if i < 38 else .05, math.sin(e))); s = by(unit(cross(d, (0, 1, 0))), .013); t = add(o, by(d, r.uniform(.035, .06) if i < 38 else .04)); k = r.uniform(.8, 1.4); both(m, 'leaf', sub(o, s), add(o, s), add(t, by(s, .3)), sub(t, by(s, .3)), tint=(k, k, .9 * k), n=[unit((d[0], 1.2, d[2]))] * 4)


# ---- tea ----
def cup(m, x, y, z): m.turned('celadon', (x, y, z), [(.016, 0), (.018, .006), (.032, .04), (.029, .04), (.018, .02)], 9, tint=(1.05, 1.1, 1.05)); m.turned('ash', (x, y, z), [(.026, .031), (0, .031)], 9, tint=(.85, .62, .25))
def tea_table(m):
    """a low rosewood table with a pot and four cups on a tray, .9 x .58, .5 high in all"""
    H = .34; m.stick('rose', (-.45, H - .015, 0), (.45, H - .015, 0), .58, .03, (0, 0, 1), (1.5, 1.4, 1.35)); [m.stick('rose', (-.4, H - .06, z), (.4, H - .06, z), .06, .02, (0, 1, 0), (1.3, 1.2, 1.2)) for z in (-.24, .24)]; [m.stick('rose', (x, H - .06, -.24), (x, H - .06, .24), .06, .02, (0, 1, 0), (1.3, 1.2, 1.2)) for x in (-.4, .4)]
    for x in (-1, 1):
        for z in (-1, 1): m.stick('rose', (x * .405, H - .03, z * .245), (x * .415, .05, z * .252), .05, .05, tint=(1.35, 1.25, 1.2), skip='ab'); m.stick('rose', (x * .415, .06, z * .252), (x * .385, .0, z * .235), .055, .05, tint=(1.35, 1.25, 1.2), skip='a'); m.stick('rose', (x * .385, H - .09, z * .24), (x * .3, H - .075, z * .24), .035, .018, (0, 1, 0), (1.3, 1.2, 1.2))
    m.stick('basket', (-.27, H + .012, 0), (.25, H + .012, 0), .36, .02, (0, 0, 1), (.8, .72, .66)); p = (-.13, H + .022, -.03); m.turned('celadon', p, [(.045, 0), (.06, .008), (.078, .05), (.066, .095), (.036, .112), (.036, .117)], 14, tint=(1, 1.05, 1)); m.turned('celadon', p, [(.038, .117), (.03, .126), (.008, .131), (.013, .143), (0, .15)], 10, tint=(1.1, 1.12, 1.1)); m.tube('celadon', [add(p, (.066, .045, 0)), add(p, (.1, .07, 0)), add(p, (.122, .11, 0))], lambda t: .015 - .007 * t, 7, .1, ends=True); m.tube('basket', smooth([add(p, (.05, .1, 0)), add(p, (.045, .17, 0)), add(p, (-.045, .17, 0)), add(p, (-.05, .1, 0))], 2), .006, 6, .15)
    for x, z in ((.06, .08), (.15, .02), (.05, -.09), (.17, -.1)): cup(m, x, H + .022, z)
def drum_stool(m):
    """a blue and white porcelain drum to sit on, .37 across, .47 high"""
    m.turned('blue', (0, 0, 0), [(.135, .015), (.165, .09), (.183, .2), (.183, .27), (.165, .38), (.135, .455)], 20, rep=2, tint=(1.08, 1.08, 1.05)); m.turned('pale', (0, 0, 0), [(.12, 0), (.14, 0), (.141, .018), (.135, .02)], 20, tint=(1.05, 1.05, 1.02)); m.turned('pale', (0, 0, 0), [(.135, .45), (.143, .455), (.14, .468), (.1, .474)], 20, tint=(1.05, 1.05, 1.02)); R = [(math.cos(i / 20 * TAU) * .115, .474, math.sin(i / 20 * TAU) * .115) for i in range(20)]; flat(m, 'blue', R, (0, .476, 0), (0, 1, 0))
    for y in (.052, .418): [m.turned('steel', (math.cos(a) * (.148 if y < .2 else .1475), y, math.sin(a) * (.148 if y < .2 else .1475)), [(.009, -.004), (0, .007)], 4, tint=(1.0, 1.2, 1.8)) for a in [i / 14 * TAU for i in range(14)]]


# ---- in pots and on stands ----
def bird_stand(m):
    """a bamboo cage with a little yellow bird, hung from a rosewood stand, .45 across, 1.78 high"""
    m.turned('rose', (0, 0, -.17), [(0, .03), (.02, .03), (.02, 1.6), (.028, 1.62), (0, 1.66)], 9, tint=(1.4, 1.3, 1.25)); [m.tube('rose', smooth([(0, .24, -.17), (math.sin(a) * .1, .07, -.17 + math.cos(a) * .1), (math.sin(a) * .21, .015, -.17 + math.cos(a) * .21 + (.05 if math.cos(a) > 0 else 0))], 2), .015, 6, .3, (1.3, 1.2, 1.2), ends=True) for a in (.0, 2.2, 4.08)]
    m.tube('rose', smooth([(0, 1.55, -.17), (0, 1.74, -.13), (0, 1.76, -.04), (0, 1.71, .0)], 2), .012, 7, .3, (1.4, 1.3, 1.25), ends=True); R, y0, y1 = .19, 1.05, 1.42; m.turned('basket', (0, y0, 0), [(R - .01, 0), (R + .01, 0), (R + .01, .045), (R - .008, .045), (0, .02)], 16, rep=3); m.turned('basket', (0, y0, 0), [(0, 0), (R, 0)], 16, tint=(.7, .7, .7)); [m.turned('basket', (0, y, 0), [(q + .002, 0), (q + .007, .005), (q + .002, .01)], 16, rep=2, tint=(.95, .85, .75)) for y, q in ((y0 + .2, R), (y1, R), (y1 + .135, .13))]
    for i in range(20): a = i / 20 * TAU; c, s = math.cos(a), math.sin(a); m.tube('straw', [(c * R, y0 + .04, s * R), (c * R, y1, s * R), (c * R * .86, y1 + .09, s * R * .86), (c * .1, y1 + .165, s * .1), (c * .012, y1 + .2, s * .012)], .0032, 3, .3, (1.15, 1.05, .9))
    m.turned('rose', (0, y1 + .19, 0), [(.022, 0), (.024, .015), (.01, .025), (.008, .05), (0, .055)], 9, tint=(1.6, 1.5, 1.4)); m.tube('dark', smooth([(0, y1 + .24, 0), (.018, y1 + .27, 0), (0, y1 + .295, 0)], 1), .004, 5, .1, (1.8, 1.8, 1.7)); m.tube('ash', [(-R, y0 + .16, .0), (R, y0 + .16, .0)], .007, 6, .3); m.turned('blue', (-.13, y0 + .05, .06), [(.02, 0), (.028, .03), (.024, .03), (0, .02)], 8)
    b = (.03, y0 + .205, 0); m.pillow('straw', add(b, (0, -.037, 0)), (.085, .065, .055), 3, 2.2, (1.7, 1.35, .35)); m.pillow('straw', add(b, (.036, .008, 0)), (.044, .042, .042), 3, 2.2, (1.7, 1.4, .4)); m.stick('ash', add(b, (.055, .028, 0)), add(b, (.069, .025, 0)), .008, .008, tint=(1.1, .6, .3)); both(m, 'straw', add(b, (-.1, -.03, -.012)), add(b, (-.1, -.03, .012)), add(b, (-.03, .005, .015)), add(b, (-.03, .005, -.015)), tint=(1.0, .85, .3)); [m.turned('dark', add(b, (.045, .032, z)), [(.004, -.002), (.004, .002), (0, .003)], 5, 'z', (.3, .3, .3)) for z in (-.02, .02)]
def tray(m, w, d, h, y=0):
    m.outside('celadon', (-w / 2, y + .015, -d / 2), (w / 2, y + h, d / 2), 'xXzZ', (.95, 1, .95)); m.inside('celadon', (-w / 2 + .015, y + .0, -d / 2 + .015), (w / 2 - .015, y + h, d / 2 - .015), 'xXz', (.7, .75, .7)); m.quad('celadon', (w / 2, y, d / 2 - .015), (-w / 2, y, d / 2 - .015), (-w / 2, y + h, d / 2 - .015), (w / 2, y + h, d / 2 - .015), tint=(.7, .75, .7)); [m.stick('celadon', a, b, .024, .014, (0, 1, 0), (1.1, 1.15, 1.1)) for a, b in (((-w / 2 - .003, y + h, d / 2 - .006), (w / 2 + .003, y + h, d / 2 - .006)), ((-w / 2 - .003, y + h, -d / 2 + .006), (w / 2 + .003, y + h, -d / 2 + .006)), ((-w / 2 + .006, y + h, -d / 2), (-w / 2 + .006, y + h, d / 2)), ((w / 2 - .006, y + h, -d / 2), (w / 2 - .006, y + h, d / 2)))]; [m.slab('celadon', (x - .03, y, z - .02), (x + .03, y + .016, z + .02), tint=(.8, .85, .8)) for x in (-w * .38, w * .38) for z in (-d * .34, d * .34)]
def pad(m, r, at, w, d, h, k=1.0):
    """a flat cloud of pine needles"""
    n = 9; t = by((1.25, 1.3, 1.15), k); rim = [add(at, (math.cos(i / n * TAU) * w / 2 * r.uniform(.85, 1.12), r.uniform(-.008, .01), math.sin(i / n * TAU) * d / 2 * r.uniform(.85, 1.12))) for i in range(n)]; top = [add(at, by(sub(p, at), .62)) for p in rim]; top = [add(p, (0, h * r.uniform(.7, .95), 0)) for p in top]; c = add(at, (0, h, 0)); z = .84 / max(w, d) / 1.12; o = r.choice((-1, 1)); uv = lambda p: (.5 + (p[0] - at[0]) * z * o, .5 + (p[2] - at[2]) * z)
    for i in range(n): j = (i + 1) % n; m.quad('needles', rim[j], rim[i], top[i], top[j], [uv(p) for p in (rim[j], rim[i], top[i], top[j])], t, [unit(add(sub(p, at), (0, .12, 0))) for p in (rim[j], rim[i], top[i], top[j])]); m.quad('needles', top[j], top[i], c, c, [uv(p) for p in (top[j], top[i], c, c)], by(t, 1.1), [(0, 1, 0)] * 4); m.quad('needles', rim[i], rim[j], add(at, (0, .012, 0)), add(at, (0, .012, 0)), [uv(p) for p in (rim[i], rim[j], at, at)], by(t, .55), [(0, -1, 0)] * 4)
    for i in range(16): a = i / 16 * TAU + r.uniform(-.1, .1); q = add(at, (math.cos(a) * w * .43, h * .2, math.sin(a) * d * .43)); e = add(q, (math.cos(a) * .035, r.uniform(-.005, .03), math.sin(a) * .035)); s = (-math.sin(a) * .016, 0, math.cos(a) * .016); both(m, 'spoke', sub(q, s), add(q, s), add(e, by(s, 1.5)), sub(e, by(s, 1.5)), tint=t, n=[unit((math.cos(a) * .5, 1, math.sin(a) * .5))] * 4)
def small_pine(m, r, S=1.0, lean=1):
    P = smooth([by(p, S) for p in ((-.1 * lean, 0, 0), (-.07 * lean, .1, .01), (.05 * lean, .2, .02), (.09 * lean, .3, -.01), (-.01 * lean, .4, -.02), (.02 * lean, .5, 0))], 2); m.tube('barky', P, lambda t: S * (.042 - .03 * t), 8, .3); [m.tube('barky', [by(p, S) for p in q], lambda t: S * (.012 - .004 * t), 5, .2) for q in (((.03 * lean, .19, .02), (.18 * lean, .215, .05), (.24 * lean, .22, .05)), ((.09 * lean, .3, 0), (-.06 * lean, .33, .05), (-.17 * lean, .32, .06)), ((-.07 * lean, .1, 0), (-.19 * lean, .15, -.02)))]; [m.tube('barky', [by(a, S), by(b, S)], .011 * S, 5, .2) for a, b in (((-.1 * lean, .02, 0), (-.18 * lean, -.005, .05)), ((-.1 * lean, .02, 0), (-.03 * lean, -.005, .07)), ((-.1 * lean, .02, 0), (-.13 * lean, -.005, -.07)))]
    for x, y, z, w, d, h, k in ((.25, .225, .05, .27, .22, .055, .95), (-.18, .325, .06, .27, .21, .055, 1.0), (-.21, .16, -.02, .16, .14, .04, .85), (.03, .4, -.03, .24, .2, .05, 1.05), (.02, .5, 0, .2, .18, .065, 1.15)): pad(m, r, by((x * lean, y, z), S), w * S, d * S, h * S, k)
def tray_pine(m):
    """a miniature pine in a flat celadon tray, .78 wide, .66 high"""
    tray(m, .72, .42, .09); m.quad('cuttings', (-.345, .078, .195), (.345, .078, .195), (.345, .078, -.195), (-.345, .078, -.195), tint=(.55, .65, .4)); m.set(lambda k: small_pine(k, random.Random(3)), (-.03, .08, 0)); m.pillow('barky', (.22, .06, .1), (.13, .09, .09), 3, 3, (1.2, 1.25, 1.3)); m.pillow('barky', (-.27, .06, .11), (.08, .05, .07), 2, 3, (1.1, 1.15, 1.2))
def tray_stand(m):
    """a rosewood stand of three steps with three small trees and a stone on it, 1.8 wide, .68 deep, 1.55 high with the trees"""
    for i, y in enumerate((.32, .66, 1.0)):
        z = .22 - i * .22; m.stick('rose', (-.88, y, z), (.88, y, z), .23, .028, (0, 0, 1), (1.45, 1.35, 1.3)); m.stick('rose', (-.86, y - .045, z + .1), (.86, y - .045, z + .1), .06, .018, (0, 1, 0), (1.25, 1.15, 1.1)); [m.stick('rose', (x, 0, z + .085), (x, y - .01, z + .085), .04, .04, tint=(1.3, 1.2, 1.15), skip='ab') for x in (-.84, .84)]
    for x in (-.84, .84): m.stick('rose', (x, 0, -.31), (x, 1.0, -.31), .04, .04, tint=(1.3, 1.2, 1.15), skip='ab'); [m.stick('rose', (x, y, -.31), (x, y, z), .03, .025, (0, 1, 0), (1.2, 1.1, 1.05)) for y, z in ((.12, .3), (.6, .08))]
    r = random.Random(8)
    def little(k, s, lean, q): tray(k, .34, .19, .06); k.quad('cuttings', (-.16, .05, .085), (.16, .05, .085), (.16, .05, -.085), (-.16, .05, -.085), tint=(.55, .65, .4)); k.set(lambda g: small_pine(g, random.Random(q), s, lean), (0, .05, 0))
    m.set(lambda k: little(k, .72, 1, 5), (.42, 1.014, -.22)); m.set(lambda k: little(k, .55, -1, 6), (-.5, .674, 0)); m.set(lambda k: little(k, .6, -1, 7), (.36, .334, .22)); m.turned('blue', (-.4, 1.014, -.22), [(.06, 0), (.08, .03), (.095, .12), (.1, .125), (.088, .125), (.08, .1), (0, .1)], 14, rep=2); heap(m, 'cuttings', (-.4, 1.12, -.22), .1, .1, r, 2, 9, .4, (1.1, 1.2, 1)); m.turned('blue', (.55, .674, 0), [(.05, 0), (.07, .05), (.075, .14), (.05, .2), (.035, .22), (.042, .24), (.03, .24), (0, .2)], 14, rep=2); m.pillow('barky', (-.45, .334, .22), (.3, .17, .14), 4, 2.6, (1.3, 1.35, 1.45))
def incense_burner(m):
    """bronze on three feet, two ears, three thin sticks burning in it, .55 across, .88 high"""
    m.turned('bronze', (0, 0, 0), [(.12, .24), (.21, .3), (.235, .4), (.22, .52), (.19, .56), (.225, .6), (.225, .615), (.2, .615), (.19, .57)], 18, rep=3, tint=(1.35, 1.3, 1.2)); m.turned('ash', (0, 0, 0), [(.195, .578), (0, .59)], 18, tint=(.75, .75, .75)); m.turned('bronze', (0, 0, 0), [(0, .235), (.125, .245)], 14, tint=(.7, .7, .7))
    for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6): c, s = math.cos(a), math.sin(a); m.tube('bronze', smooth([(c * .15, .3, s * .15), (c * .21, .22, s * .21), (c * .18, .09, s * .18), (c * .21, .0, s * .21)], 2), lambda t: .045 - .02 * math.sin(t * 2.4) + .008 * t, 8, .4, (1.25, 1.2, 1.1), ends=True)
    for s in (-1, 1): m.tube('bronze', smooth([(s * .21, .56, -.055), (s * .25, .66, -.055), (s * .262, .74, -.05), (s * .262, .74, .05), (s * .25, .66, .055), (s * .21, .56, .055)], 1), .016, 6, .4, (1.35, 1.3, 1.2))
    for x, z, t in ((0, .02, 0), (.045, -.02, .03), (-.04, -.02, -.03)): m.tube('petal', [(x, .575, z), (x + t, .86, z)], .0035, 4, .4, (.75, .4, .3)); m.tube('peony', [(x + t, .858, z), (x + t * 1.05, .868, z)], .0045, 4, .1, (1.6, .7, .3), ends=True)
def bloom(m, at, R, up, r, k=1.0):
    """an open peony: a shallow bowl with a loose skirt of petals"""
    up = unit(up); s = unit(cross((0, 0, 1) if abs(up[2]) < .9 else (0, 1, 0), up)); t = cross(up, s); n = 9; P = lambda a, q, h: add(at, by(s, math.cos(a) * q * R), by(t, math.sin(a) * q * R), by(up, h * R)); U = lambda a, q: (.5 + math.cos(a) * q * .47, .5 + math.sin(a) * q * .47); A = [i / n * TAU for i in range(n)]; w = [r.uniform(.9, 1.1) for _ in A]; c = (k, k, k)
    for i in range(n):
        j = (i + 1) % n; a, b = A[i], A[i] + TAU / n; q = [P(a, .55, .18), P(b, .55, .18), P(b, 0, .1), P(a, 0, .1)]; m.quad('peony', *q, (U(a, .55), U(b, .55), (.5, .5), (.5, .5)), c, [up] * 4); q = [P(a, w[i], .02 + .2 * (w[i] - .9)), P(b, w[j], .02 + .2 * (w[j] - .9)), P(b, .55, .18), P(a, .55, .18)]; m.quad('peony', *q, (U(a, .98), U(b, .98), U(b, .55), U(a, .55)), c, [unit(add(up, by(sub(p, at), .8 / R))) for p in q]); m.quad('petal', P(b, .3, -.38), P(a, .3, -.38), P(a, w[i], .02 + .2 * (w[i] - .9)), P(b, w[j], .02 + .2 * (w[j] - .9)), tint=by(c, .8), n=[unit(add(sub(p, at), by(up, -.2 * R))) for p in (P(b, .8, 0), P(a, .8, 0), P(a, 1, 0), P(b, 1, 0))])
def peony_pot(m):
    """seven peonies in a blue and white pot, .7 across, .88 high"""
    m.turned('blue', (0, 0, 0), [(.13, 0), (.15, .02), (.2, .16), (.205, .26), (.19, .31), (.215, .325), (.215, .345), (.185, .345), (.175, .3)], 18, rep=2, tint=(1.08, 1.08, 1.05)); m.turned('barky', (0, 0, 0), [(.18, .31), (0, .32)], 14, tint=(.45, .4, .35)); r = random.Random(12); T = []
    for i, (a, q, y, R) in enumerate(((.4, .2, .66, .105), (1.7, .22, .6, .1), (2.8, .2, .7, .1), (4.0, .22, .62, .105), (5.2, .21, .68, .095), (.9, .05, .82, .11), (4.2, .07, .78, .09))):
        p = (math.cos(a) * q, y, math.sin(a) * q); up = (math.cos(a) * q * 3.2, 1, math.sin(a) * q * 3.2); m.tube('leaf', smooth([(p[0] * .2, .31, p[2] * .2), (p[0] * .7, .31 + (y - .31) * .55, p[2] * .7), add(p, (0, -.03, 0))], 1), .006, 4, .3, (.9, .95, .7)); bloom(m, p, R, up, r, r.uniform(.9, 1.12))
    for i in range(46):
        a = i * 2.4 + r.uniform(-.2, .2); y = .36 + .4 * (i / 46) + r.uniform(-.03, .03); q0 = .06 + .02 * r.random(); L = r.uniform(.15, .23) * (1.1 - .45 * i / 46); c, s = math.cos(a), math.sin(a); o = (c * q0, y, s * q0); d = (c, r.uniform(-.15, .3), s); mid = add(o, by(d, L * .55)); e = add(o, by(d, L), (0, -.05, 0)); w = (-s * .055, 0, c * .055); k = r.uniform(.85, 1.3); N = [unit((c * .6, 1, s * .6))] * 4; u = r.choice(((.04, .4), (.5, .45), (.1, .02))); f = lambda x, z: (u[0] + x * .44, u[1] + z * .5); both(m, 'leaves', sub(mid, w), add(mid, w), o, o, uv=(f(0, .5), f(1, .5), f(.5, 1), f(.5, 1)), tint=(k, k, k), n=N); both(m, 'leaves', e, e, add(mid, w), sub(mid, w), uv=(f(.5, 0), f(.5, 0), f(1, .5), f(0, .5)), tint=(k, k, k), n=N)
def coat_pegs(m):
    """a board with four pegs: a gardener's straw hat and his folded coat; .8 wide, .62 high"""
    m.stick('ash', (-.4, .55, .012), (.4, .55, .012), .1, .024, (0, 1, 0), (.8, .74, .66)); [m.tube('ash', [(x, .55, .02), (x, .565, .1)], .012, 7, .1, ends=True) for x in (-.3, -.1, .1, .3)]
    def hat(g): n = 18; rings = [(.215, 0), (.12, .045), (.1, .055), (.085, .115), (.05, .14), (0, .145)]; F = lambda i, R, h: (math.cos(i / n * TAU) * R, h, math.sin(i / n * TAU) * R); U = lambda p: (.5 + p[0] / .215 * .47, .5 + p[2] / .215 * .47); [g.quad('hat', F(i + 1, *rings[j]), F(i, *rings[j]), F(i, *rings[j + 1]), F(i + 1, *rings[j + 1]), [U(F(i + 1, *rings[j])), U(F(i, *rings[j])), U(F(i, *rings[j + 1])), U(F(i + 1, *rings[j + 1]))], (1.05, 1.02, .95)) for i in range(n) for j in range(5)]; g.turned('hat', (0, 0, 0), [(0, -.004), (.215, -.004)], 18, tint=(.6, .58, .5)); g.turned('indigo', (0, 0, 0), [(.104, .053), (.1, .075)], 18, tint=(.9, .9, 1), rep=2)
    m.set(hat, (-.18, .4, .06), pitch=82)
    X = [.08, .14, .2, .26, .32]; Z = [.05, .1, .075, .11, .05]
    for i in range(4): u = lambda t: .04 + t * .23; a, b = X[i], X[i + 1]; za, zb = Z[i], Z[i + 1]; y0, y1 = .08 + (i % 2) * .015, .08 + ((i + 1) % 2) * .015; m.quad('indigo', (a - .02, y0, za + .02), (b - .02 + .03 * (i == 3), y1, zb + .02), (b, .56, zb * .75), (a, .56, za * .75), ((u(i), .98), (u(i + 1), .98), (u(i + 1), .02), (u(i), .02)), (1.15, 1.15, 1.15)); m.quad('indigo', (b, .56, zb * .75), (a, .56, za * .75), (a, .57, .01), (b, .57, .01), tint=(1.2, 1.2, 1.2))
    m.quad('indigo', (.06, .08, .0), (.06, .08, .07), (.08, .56, .0375), (.08, .56, .0), tint=(.8, .8, .8)); m.quad('indigo', (.33, .08, .07), (.33, .08, 0), (.32, .56, 0), (.32, .56, .0375), tint=(.8, .8, .8)); m.quad('indigo', (.06, .085, 0), (.33, .085, 0), (.33, .085, .07), (.06, .085, .07), tint=(.4, .4, .4))


THINGS = [shears_lean, shears_lying, twig_broom, garden_ladder, rake_hoe, mower, watering_can, pole_buckets, clippings_basket, tea_table, drum_stool, bird_stand, tray_pine, tray_stand, incense_burner, peony_pot, coat_pegs]
if __name__ == '__main__': write(OUT, Garden, THINGS)
