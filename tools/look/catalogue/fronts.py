"""Six shop fronts of our own, as models for make.mjs. They stand flat before a wall: nothing on the ground sticks out more than .34 m, and no step.
Behind each opening glows a wall that was painted for it, so they are lit by themselves at night.

  python3 -I tools/look/catalogue/fronts.py <painted> <out>    then make.mjs tools/look/catalogue/fronts.json <out>

<painted> holds a folder for each shop, and `surfaces` (three by three materials), each with mockup.png. Lengths are metres, +z is the street."""
import math, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from own import Model, board

PAINTED, OUT = sys.argv[1:3]


def shell(m, W, o):
    """What all have: posts, a base, the glowing wall behind the opening, a door with a lit pane, small panes over it, the board. Gives back the window's ends."""
    post, base, H, door = o['post'], o['base'], 2.62, o.get('door', -1); w = W / 2; P = .2
    a, b = (-w + P + .98, w - P) if door < 0 else (-w + P, w - P - .98)
    for s in (-1, 1):
        x0, x1 = (-w, -w + P) if s < 0 else (w - P, w); m.box(post, (x0, 0, 0), (x1, H, .24), o['tint']); m.box(post, (x0 - .025, 0, 0), (x1 + .025, .22, .275), tuple(v * .7 for v in o['tint'])); m.box(post, (x0 - .02, H - .16, 0), (x1 + .02, H - .06, .27), o['tint'])
    foot = o.get('foot', .78); m.pictures['inside'] = Image.open(f"{PAINTED}/{o['id']}/mockup.png").convert('RGB')
    low = min(.99, .01 + 1.5 * (2.18 - foot) / (b - a))  # as much of the painting as keeps its shape, from above
    m.quad('inside', (a, foot, .03), (b, foot, .03), (b, 2.18, .03), (a, 2.18, .03), ((.01, low), (.99, low), (.99, .01), (.01, .01))); m.box('steel', (a, 2.18, 0), (b, 2.24, .2), (.25, .25, .25))
    m.box(base, (a, 0, 0), (b, foot - .05, .2), o['basetint'], size=.8); m.box('teak', (a - .02, foot - .05, 0), (b + .02, foot, .32), o.get('sill', (.8, .7, .6)))
    n = o.get('fields', 3)
    for i in range(n):  # raised fields on the base
        x0, x1 = a + (b - a) * i / n + .07, a + (b - a) * (i + 1) / n - .07; m.box(o.get('field', base), (x0, .12, .2), (x1, foot - .16, .222), tuple(v * .82 for v in o['basetint']), size=.8)
    # the panes over it, and the beam
    n = o.get('panes', 6); X0, X1, t, tt = -w + P, w - P, o['wood'], o['woodtint']
    for i in range(n):
        x0, x1 = X0 + (X1 - X0) * i / n + .035, X0 + (X1 - X0) * (i + 1) / n - .035; k = (.62, .74, .9)[i * 5 % 3]; m.quad('lamp', (x0, 2.29, .07), (x1, 2.29, .07), (x1, 2.5, .07), (x0, 2.5, .07), tint=tuple(v * k for v in o.get('glass', (1, .62, .28)))); m.box(t, (x0 - .035, 2.24, 0), (x0, 2.55, .15), tt, skip='zyY')
    m.box(t, (X1 - .035, 2.24, 0), (X1, 2.55, .15), tt, skip='zyY'); m.box(t, (X0, 2.5, 0), (X1, H, .2), tt); m.box(t, (X0, 2.2, 0), (X1, 2.29, .17), tt)
    # the door
    d0, d1 = (-w + P, -w + P + .98) if door < 0 else (w - P - .98, w - P)
    m.box(t, (d0, 0, 0), (d0 + .06, 2.2, .16), tt); m.box(t, (d1 - .06, 0, 0), (d1, 2.2, .16), tt); m.box(t, (d0 + .06, .02, 0), (d1 - .06, .95, .07), tuple(v * .85 for v in tt)); m.box(t, (d0 + .14, .14, .07), (d1 - .14, .82, .085), tt); m.box('brass', (d0 + .06, .02, .07), (d1 - .06, .1, .078), (.7, .7, .7))
    for x in (d0 + .06, d1 - .14): m.box(t, (x, .95, 0), (x + .08, 2.2, .07), tt, skip='zyY')
    m.box(t, (d0 + .14, 2.08, 0), (d1 - .14, 2.2, .07), tt); cut = o.get('look', (.3, .62)); m.quad('inside', (d0 + .14, .95, .04), (d1 - .14, .95, .04), (d1 - .14, 2.08, .04), (d0 + .14, 2.08, .04), ((cut[0], .9), (cut[1], .9), (cut[1], .12), (cut[0], .12)), (.72, .72, .72))
    m.box(t, (d0 + .14, 1.5, .03), (d1 - .14, 1.535, .065), tt); hx = d1 - .1 if door < 0 else d0 + .1; m.rod('brass', (hx, .98, .115), (hx, 1.28, .115), .013); m.box('brass', (hx - .02, .98, .07), (hx + .02, 1.02, .115)); m.box('brass', (hx - .02, 1.24, .07), (hx + .02, 1.28, .115))
    # the board, in its frame, with a lamp or two bent over it
    m.pictures['sign'] = board(*o['says'], o['ink'], o['ground']); s = W / 2 - .15; y0, y1 = 2.7, 2.7 + 2 * s * 160 / 768; m.box(post, (-w, H, 0), (w, 2.7, .3), o['tint']); m.box(post, (-w, y1, 0), (w, y1 + .1, .3), o['tint']); m.box('teak', (-w + .03, 2.7, 0), (w - .03, y1, .1), (.4, .34, .3), skip='zyY')
    m.quad('sign', (-s, y0 + .02, .135), (s, y0 + .02, .135), (s, y1 - .02, .135), (-s, y1 - .02, .135)); m.box('brass', (-s - .04, y0, .1), (-s, y1, .16), (.75, .7, .6)); m.box('brass', (s, y0, .1), (s + .04, y1, .16), (.75, .7, .6))
    n = o.get('lamps', 2)
    for i in range(n):
        x = (i + .5) / n * 2 * s - s; m.rod('steel', (x, y1 + .06, .28), (x, y1 + .2, .4), .011, (.3, .3, .3)); m.rod('steel', (x, y1 + .2, .4), (x, y1 + .12, .52), .011, (.3, .3, .3)); m.lathe('green', (x, y1 + .02, .54), [(.1, 0), (.07, .06), (.025, .11), (0, .115)], (.5, .5, .5), 10); m.lathe('lamp', (x, y1 + .012, .54), [(0, 0), (.055, .004), (.03, .04)], (1, .8, .5), 8)
    return a, b, foot, (d0, d1), y1


def awning(m, W, y, out, one, two, drop=.42):
    n = round(W / .28); m.sheet('plain', lambda u, v: [(u - .5) * W, y - (1 - v) * drop, .16 + (1 - v) * out], n, 1, one, two); m.sheet('plain', lambda u, v: [(u - .5) * W, y - drop - (1 - v) * (.13 + .03 * math.cos(u * n * math.pi * 2)), .165 + out], n * 2, 1, one)
    for x in (-W / 2 + .06, W / 2 - .06): m.rod('steel', (x, y - .75, .2), (x, y - drop, .14 + out), .011, (.4, .4, .4))


def noren(m, d, c, drop=.5):
    w = d[1] - d[0]; m.rod('teak', (d[0] + .02, 2.17, .2), (d[1] - .02, 2.17, .2), .014)
    for i in range(3): x0 = d[0] + .05 + (w - .1) * i / 3; m.sheet('plain', lambda u, v, x0=x0, i=i: [x0 + u * (w - .14) / 3, 2.17 - (1 - v) * drop, .2 + math.sin(u * 5 + i) * .02 * (1 - v)], 3, 2, c)


def upright(m, x, y, text, ink, ground, high=1.5, off=.12):
    """a lit box that stands out over the street, read from both sides; it hangs over 2.6 m"""
    m.pictures['upright'] = board(text, '', ink, ground, 640, 200, True); w = high * 200 / 640; z0 = off + .04; z1 = z0 + w; m.box('steel', (x - .07, y, z0), (x + .07, y + high, z1), (.3, .3, .32), skip='')
    for e, (p, q) in ((x + .075, (z1 - .02, z0 + .02)), (x - .075, (z0 + .02, z1 - .02))): m.quad('upright', (e, y + .02, p), (e, y + .02, q), (e, y + high - .02, q), (e, y + high - .02, p))
    for v in (y + .12, y + high - .12): m.box('steel', (x - .02, v, 0), (x + .02, v + .035, z0), (.4, .4, .4))


def jars(m, x0, x1, y, z, kinds, step=.17):
    n = int((x1 - x0) / step)
    for i in range(n):
        x = x0 + (x1 - x0) * (i + .5) / n; c, r, h, lid = kinds[i * 5 % len(kinds)]; m.lathe('plain', (x, y, z), [(r * .8, 0), (r, .02), (r, h * .72), (r * .6, h), (r * .62, h + .005)], c, 10); m.lathe('plain', (x, y + h, z), [(r * .66, 0), (r * .6, .03), (0, .045)], lid, 10)


def tailor(m):
    a, b, y, d, top = shell(m, 3.9, dict(id='tailor', post='teak', tint=(.75, .6, .5), base='teak', basetint=(.62, .4, .32), wood='red', woodtint=(.8, .75, .7), says=('洋服', 'TAILOR'), ink=(238, 200, 120), ground=(70, 18, 20)))
    awning(m, 3.86, 2.66, .55, (.23, .03, .035), (.6, .5, .34)); noren(m, d, (.035, .06, .14))
    body = [(0, 0), (.1, 0), (.03, .03), (.022, .3), (.13, .32), (.15, .45), (.125, .58), (.17, .76), (.16, .84), (.06, .9), (.05, .95), (0, .96)]
    for x, c in ((a + .45, (.28, .035, .045)), (b - .5, (.05, .08, .16))):  # two dress forms with jackets
        m.lathe('plain', (x, y, .19), body, c, 14, flat=.6, tints=[(.1, .06, .03)] * 4 + [c] * 5 + [(.5, .42, .3)] * 2); m.lathe('brass', (x, y + .955, .19), [(.02, 0), (.028, .03), (0, .06)], sides=8)
        for k in range(4): m.lathe('brass', (x + .02, y + .42 + k * .09, .28), [(.011, 0), (0, .006)], sides=6, axis='z')
        for s in (-1, 1): m.sheet('plain', lambda u, v, s=s, x=x: [x + s * (.02 + u * .05 * (.4 + v)), y + .5 + v * .34, .285 + .012 * v - u * .012], 1, 2, tuple(q * 1.7 for q in c))
    for i in range(6):  # bolts of cloth, stacked
        c = [(.4, .06, .05), (.06, .13, .22), (.5, .42, .28), (.1, .2, .13), (.34, .2, .06), (.2, .08, .16)][i]; at = ((a + b) / 2 - .3 + i % 3 * .02, y + .05 + i // 2 * .093, .11 + i % 2 * .1); m.lathe('plain', at, [(0, 0), (.046, 0), (.046, .6), (0, .6)], c, 9, axis='x'); m.lathe('plain', (at[0] - .002, *at[1:]), [(0, 0), (.016, 0), (.016, .604), (0, .604)], (.4, .3, .2), 6, axis='x')


def chemist(m):
    a, b, y, d, top = shell(m, 3.7, dict(id='chemist', door=1, post='cream', tint=(.86, .9, .84), base='mosaic', basetint=(.6, .85, .7), field='green', wood='green', woodtint=(.8, .95, .85), says=('藥房', 'MEDICINE'), ink=(226, 246, 214), ground=(14, 70, 48), glass=(.75, 1, .72), look=(.36, .62)))
    jars(m, a + .1, b - .75, y, .2, [((.5, .55, .5), .062, .2, (.3, .06, .05)), ((.2, .09, .02), .05, .17, (.04, .04, .04)), ((.06, .16, .2), .058, .22, (.45, .36, .15)), ((.42, .3, .12), .065, .15, (.2, .1, .04))])
    X = b - .38; m.lathe('brass', (X, y, .2), [(.1, 0), (.1, .015), (.02, .03), (.014, .42), (.02, .44), (0, .45)], sides=10); m.rod('brass', (X - .22, y + .41, .2), (X + .22, y + .43, .2), .009)  # the scale in the window
    for s, h in ((-1, .41), (1, .43)):
        for q in (-.05, .05): m.rod('brass', (X + s * .21, y + h, .2), (X + s * .21 + q, y + h - .22, .2), .003, sides=3)
        m.lathe('brass', (X + s * .21, y + h - .235, .2), [(0, 0), (.05, .004), (.075, .02), (.07, .022), (0, .008)], sides=10)
    upright(m, -1.72, 2.72, '藥房', (150, 255, 190), (8, 46, 34)); m.box('steel', (a + .02, 2.12, .2), (b - .02, 2.16, .25), (.4, .4, .4)); m.box('lamp', (a + .06, 2.09, .21), (b - .06, 2.12, .24), (.85, 1, .85))


def teahouse(m):
    a, b, y, d, top = shell(m, 4.3, dict(id='teahouse', post='red', tint=(.9, .8, .75), base='teak', basetint=(.7, .5, .38), wood='red', woodtint=(.75, .7, .65), says=('茶樓', 'TEA HOUSE'), ink=(250, 214, 130), ground=(66, 16, 12), lamps=0, panes=8, look=(.36, .64)))
    e, Y, n = 2.16, top + .1, 22; lift = lambda u: .05 * abs(u) ** 4  # small eaves of round tiles over the board
    m.sheet('plain', lambda u, v: [(u - .5) * 2 * e, Y + .02 + v * .3 + lift(2 * u - 1), .5 - v * .42], 10, 2, (.035, .07, .055))
    for i in range(n + 1): x = -e + 2 * e * i / n; q = Y + .035 + lift(2 * i / n - 1); m.rod('plain', (x, q, .52), (x, q + .3, .09), .032, (.05, .11, .085), 5); m.lathe('plain', (x, q, .515), [(.036, 0), (0, .012)], (.4, .28, .1), 7, axis='z')
    m.box('red', (-e, Y + .3, 0), (e, Y + .42, .14), (.7, .6, .55))
    cx, cy, R = (a + b) / 2, 1.45, .56; hole = lambda k: math.sqrt(max(0, (R + .03) ** 2 - k * k))  # lattice round a round opening
    for i in range(28): t, s = i / 28 * math.tau, (i + 1) / 28 * math.tau; f = lambda q, r, z: (cx + math.cos(q) * r, cy + math.sin(q) * r, z); m.quad('red', f(t, R, .2), f(t, R + .07, .2), f(s, R + .07, .2), f(s, R, .2), ((.1, .5), (.1, .3), (.4, .3), (.4, .5)), (1, .9, .8), [[0, 0, 1]] * 4); m.quad('red', f(t, R, .12), f(t, R, .2), f(s, R, .2), f(s, R, .12), tint=(.5, .4, .35))
    for i in range(int((b - a - .05) / .16) + 1):
        x = a + .06 + i * .16; h = hole(x - cx)
        for y0, y1 in (((y, cy - h), (cy + h, 2.18)) if h > 0 else ((y, 2.18),)):
            if y1 - y0 > .03: m.box('teak', (x - .011, y0, .13), (x + .011, y1, .155), (.7, .4, .3), skip='zyY')
    for v in (.98, 1.22, 1.46, 1.7, 1.94):
        for x0, x1 in ((a, cx - hole(v - cy)), (cx + hole(v - cy), b)): m.box('teak', (x0, v - .011, .13), (x1, v + .011, .157), (.7, .4, .3), skip='zxX')
    for x in (-1.98, 1.98):  # paper lanterns on arms
        m.rod('steel', (x, 2.56, .2), (x, 2.58, .5), .012, (.3, .3, .3)); m.lathe('lamp', (x, 2.02, .46), [(.06, 0), (.13, .06), (.165, .18), (.165, .28), (.13, .4), (.06, .46)], sides=14, tints=[(.75, .09, .03), (1, .17, .05), (1, .24, .08), (1, .17, .05), (.75, .09, .03)])
        for h in (1.99, 2.475): m.lathe('brass', (x, h, .46), [(0, 0), (.065, 0), (.065, .035), (0, .035)], sides=10)
        m.rod('plain', (x, 1.99, .46), (x, 1.76, .46), .014, (.4, .03, .02), 5)
    pot, tin = lambda c: (c, .055, .1, c), lambda c: (c, .045, .16, (.4, .28, .1)); jars(m, a + .05, cx - .5, y, .24, [pot((.12, .03, .015)), tin((.3, .03, .02))], .15); jars(m, cx + .5, b - .05, y, .24, [tin((.03, .1, .06)), pot((.14, .05, .02))], .15)


def repair(m):
    a, b, y, d, top = shell(m, 3.6, dict(id='repair', door=1, post='steel', tint=(.62, .66, .68), base='steel', basetint=(.5, .42, .34), wood='steel', woodtint=(.5, .55, .58), says=('電器修理', 'REPAIRS'), ink=(255, 236, 190), ground=(18, 44, 66), glass=(.7, .9, 1), lamps=3, look=(.1, .36), sill=(.55, .5, .45)))
    def tv(x, w, h, c, s):
        m.box('plain', (x, y, .09), (x + w, y + h, .3), c); m.box('plain', (x + .03, y + .035, .3), (x + w * .72, y + h - .035, .304), (.02, .022, .025)); e = x + w * .72 - .015; m.quad('lamp', (x + .045, y + .05, .306), (e, y + .05, .306), (e, y + h - .05, .306), (x + .045, y + h - .05, .306), tint=s)
        for k in (.72, .5): m.lathe('brass', (x + w * .86, y + h * k, .3), [(.022, 0), (.018, .016), (0, .018)], sides=8, axis='z')
        for k in range(4): m.box('plain', (x + w * .78, y + .04 + k * .018, .3), (x + w * .95, y + .048 + k * .018, .303), (.02, .02, .02))
        for q in (-1, 1): m.rod('steel', (x + w / 2, y + h, .18), (x + w / 2 + q * .14, y + h + .28, .16), .004, sides=3)
    tv(a + .08, .5, .38, (.22, .1, .04), (.25, .5, .6)); tv(a + 1.3, .44, .34, (.4, .1, .03), (.5, .62, .42)); x = a + .66  # a radio with a lit scale, and a fan
    m.box('plain', (x, y, .12), (x + .38, y + .24, .28), (.42, .36, .24)); m.box('lamp', (x + .03, y + .15, .28), (x + .35, y + .2, .284), (1, .55, .15)); m.box('plain', (x + .03, y + .03, .28), (x + .24, y + .13, .283), (.1, .07, .04)); m.lathe('brass', (x + .3, y + .08, .28), [(.03, 0), (.024, .018), (0, .02)], sides=9, axis='z')
    x = a + 1.17; m.lathe('steel', (x, y, .2), [(.075, 0), (.07, .02), (.018, .035), (.015, .2), (0, .2)], (.5, .6, .6), 10); m.lathe('steel', (x, y + .32, .17), [(.13, 0), (.14, .02), (.14, .05), (.13, .07)], (.5, .6, .6), 14, axis='z')
    for i in range(4): t = i * math.pi / 2 + .4; m.quad('plain', (x, y + .32, .2), (x + math.cos(t) * .12, y + .32 + math.sin(t) * .12, .19), (x + math.cos(t + .8) * .12, y + .32 + math.sin(t + .8) * .12, .22), (x, y + .32, .21), tint=(.08, .2, .2))
    m.box('steel', (a + .02, 2.12, .2), (b - .02, 2.17, .27), (.5, .5, .5)); m.box('lamp', (a + .08, 2.085, .215), (b - .08, 2.12, .25), (.8, .93, 1)); upright(m, -1.66, 2.7, '修理', (255, 220, 150), (90, 34, 10), 1.3)
    for k in range(3): m.rod('plain', (1.5 - k * .04, 2.7, .25), (1.5 - k * .04, 1.1 + k * .2, .255), .009, (.02, .02, .02), 4)
    m.box('steel', (1.36, .95, .24), (1.56, 1.3, .32), (.6, .6, .6))


def pawnshop(m):
    a, b, y, d, top = shell(m, 3.8, dict(id='pawnshop', post='terrazzo', tint=(.62, .66, .6), base='terrazzo', basetint=(.45, .5, .45), wood='green', woodtint=(.55, .62, .55), says=('大押', 'PAWN'), ink=(255, 205, 96), ground=(12, 40, 28), glass=(1, .75, .4), foot=.98, fields=2, look=(.62, .9)))
    for i in range(int((b - a) / .11)): x = a + .06 + i * .11; m.rod('brass', (x, y, .17), (x, 2.18, .17), .009, (.7, .6, .5), 5)  # the grille, with a hatch
    for v in (1.25, 1.62, 1.95): m.box('brass', (a, v, .16), (b, v + .022, .182), (.7, .6, .5))
    c = (a + b) / 2; m.box('teak', (c - .3, y, .12), (c + .3, y + .42, .2), (.6, .5, .45)); m.quad('lamp', (c - .24, y + .05, .203), (c + .24, y + .05, .203), (c + .24, y + .36, .203), (c - .24, y + .36, .203), tint=(1, .66, .3)); m.box('brass', (c - .32, y, .1), (c + .32, y + .035, .34))
    # the old sign of the trade, a bat over a coin, in lit red glass: hung over the street
    X, Z, Y = 1.62, .5, 2.86; m.rod('steel', (X, 3.42, .05), (X, 3.42, .82), .016, (.4, .4, .4)); line, wing = [], [(0, .3), (.1, .38), (.26, .36), (.3, .22), (.16, .19), (0, .24)]
    for s in (-1, 1): line += [((s * p[0], Y + p[1]), (s * q[0], Y + q[1]), (1, .12, .06)) for p, q in zip(wing, wing[1:])]
    ring = [(math.cos(i / 14 * math.tau) * .17, Y + math.sin(i / 14 * math.tau) * .17) for i in range(15)]; line += [(p, q, (1, .5, .1)) for p, q in zip(ring, ring[1:])]
    for s in (-1, 1):
        for p, q, c in line: m.rod('lamp', (X + s * .035, p[1], Z + p[0]), (X + s * .035, q[1], Z + q[0]), .011, c, 5)
        m.pictures['coin'] = board('押', '', (255, 90, 50), (44, 10, 8), 200, 200); m.quad('coin', *[(X + s * .031, Y + h, Z + s * k) for h, k in ((-.11, .11), (-.11, -.11), (.11, -.11), (.11, .11))])
    m.box('steel', (X - .025, Y - .2, Z - .33), (X + .025, Y + .42, Z + .33), (.12, .12, .13), skip='')


def hairdresser(m):
    a, b, y, d, top = shell(m, 3.6, dict(id='hairdresser', post='cream', tint=(1, .97, .9), base='mosaic', basetint=(.9, .62, .5), wood='steel', woodtint=(.75, .85, .8), says=('理髮', 'HAIR'), ink=(255, 246, 224), ground=(140, 36, 30), glass=(1, .8, .62), panes=5, look=(.02, .3), sill=(.9, .85, .8)))
    for i in range(9): m.lathe('lamp', (a + (b - a) * (i + .5) / 9, 2.12, .22), [(0, 0), (.026, .012), (.034, .035), (.022, .06)], (1, .8, .52), 8)  # bulbs along the beam
    X, Z, y0, n, k = -1.7, .37, 1.35, 12, 10; m.lathe('steel', (X, y0 - .1, Z), [(0, 0), (.05, .02), (.085, .06), (.085, .1)], sides=12); m.lathe('steel', (X, y0 + .7, Z), [(.085, 0), (.085, .04), (.05, .09), (0, .11)], sides=12)
    for j in range(k):  # the pole: three colours wound round it
        for i in range(n):
            t, s, h0, h1 = i / n * math.tau, (i + 1) / n * math.tau, y0 + .7 * j / k, y0 + .7 * (j + 1) / k; c = [(1, .92, .8), (.95, .06, .04), (1, .92, .8), (.05, .16, .75)][(i + j) % n // 3]; f = lambda q, h: (X + math.cos(q) * .066, h, Z - math.sin(q) * .066); m.quad('lamp', f(t, h0), f(s, h0), f(s, h1), f(t, h1), tint=c, n=[[math.cos(q), 0, -math.sin(q)] for q in (t, s, s, t)])
    for v in (y0 - .03, y0 + .72): m.box('steel', (X - .02, v, .2), (X + .02, v + .03, Z), (.8, .8, .8))
    jars(m, a + .1, b - .8, y, .2, [((.5, .1, .08), .035, .16, (.8, .8, .8)), ((.1, .3, .28), .04, .13, (.7, .6, .3)), ((.7, .62, .5), .035, .19, (.2, .2, .2))], .13)
    x = b - .4; m.lathe('plain', (x, y, .2), [(.07, 0), (.1, .13), (.09, .13), (0, .11)], (.5, .2, .1), 10)  # a plant
    for i in range(9): t = i * 2.4; m.sheet('plain', lambda u, v, t=t, i=i: [x + math.cos(t) * v * .17 + (u - .5) * .05 * math.sin(v * 3), y + .12 + v * (.32 - i % 3 * .05) - v * v * .1, .2 + math.sin(t) * v * .09], 1, 3, (.05, .17, .05))


if __name__ == '__main__':
    os.makedirs(f'{OUT}/fronts', exist_ok=True)
    for make in (tailor, chemist, teahouse, repair, pawnshop, hairdresser):
        m = Model(); make(m); m.save(f'{OUT}/fronts/{make.__name__}.glb'); print(make.__name__, sum(len(q[4]) for q in m.parts.values()) // 3, 'triangles')
