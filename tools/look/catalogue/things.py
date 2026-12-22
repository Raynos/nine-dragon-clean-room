"""Things that nobody had made for us: for the games in the street, for what one finds, for Hum Street, the Drowned Market and the New Tower.

  python3 -I tools/look/catalogue/things.py <painted> <out>    then make.mjs with the list that names them (games, finds, hum-street, ...)"""
import math, os, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from own import Model, SONG
OUT = sys.argv[2]
IRON, OAK, GOLD = (.16, .16, .17), (.75, .6, .5), (.62, .4, .12)


def bowl(m):
    """the bowl the dice roll in, and its saucer"""
    m.lathe('plain', (0, 0, 0), [(0, .004), (.05, 0), (.09, .008), (.098, .016), (.05, .012), (0, .012)], (.62, .64, .6), 20)
    m.lathe('plain', (0, .014, 0), [(.035, 0), (.05, .01), (.075, .04), (.082, .068), (.079, .068), (.07, .04), (.045, .014), (0, .01)], sides=20, tints=[(.6, .62, .58), (.05, .1, .28), (.6, .62, .58), (.6, .62, .58), (.62, .64, .6), (.62, .64, .6), (.62, .64, .6)])


def lid(m):
    """what is put over the dice; its foot is the rim"""
    m.lathe('plain', (0, 0, 0), [(.075, 0), (.078, .01), (.074, .05), (.05, .075), (.018, .084)], (.3, .025, .02), 20); m.lathe('brass', (0, .084, 0), [(.018, 0), (.011, .008), (.018, .02), (.014, .03), (0, .033)], sides=12)


def die(m):
    """2.4 cm, one on top; the one and the four are red, as they are here"""
    im = Image.new('RGB', (384, 64), (238, 230, 208)); d = ImageDraw.Draw(im); at = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)], 5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
    for n, dots in at.items():
        for x, y in dots: r = 11 if n == 1 else 7; X, Y = n * 64 - 32 + x * 16, 32 + y * 16; d.ellipse((X - r, Y - r, X + r, Y + r), fill=(176, 24, 20) if n in (1, 4) else (24, 22, 26))
    m.pictures['pips'] = im; h = .012; f = lambda n: ((n / 6 - 1 / 6 + .004, .98), (n / 6 - .004, .98), (n / 6 - .004, .02), (n / 6 - 1 / 6 + .004, .02)); c = lambda x, y, z: (x * h, h + y * h, z * h)
    for n, q in {1: [(-1, 1, 1), (1, 1, 1), (1, 1, -1), (-1, 1, -1)], 6: [(-1, -1, -1), (1, -1, -1), (1, -1, 1), (-1, -1, 1)], 2: [(-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)], 5: [(1, -1, -1), (-1, -1, -1), (-1, 1, -1), (1, 1, -1)], 3: [(1, -1, 1), (1, -1, -1), (1, 1, -1), (1, 1, 1)], 4: [(-1, -1, -1), (-1, -1, 1), (-1, 1, 1), (-1, 1, -1)]}.items(): m.quad('pips', *[c(*p) for p in q], f(n))


def coins(m, n, spread=0):
    """`n` coins in piles of ten at most; each has a square hole's dark middle"""
    piles = [n] if n <= 10 else [10] * (n // 10)
    for i, k in enumerate(piles):
        a = i * 2.4; x, z = (math.cos(a) * .033 * math.sqrt(i), math.sin(a) * .033 * math.sqrt(i)); k -= i * 3 % 5 if n > 10 else 0
        for j in range(k): t = (.62, .42, .14) if (i + j) % 3 else (.46, .3, .1); dx = ((j * 7 + i) % 5 - 2) * .0009; m.lathe('brass', (x + dx, j * .0026, z), [(.0155, 0), (.0155, .0022), (.0145, .0026)] + ([(0, .0026)] if j == k - 1 else []), t, 12)
        m.quad('plain', *[(x + a2 * .0035, k * .0026 + .0004, z + b2 * .0035) for a2, b2 in ((-1, 1), (1, 1), (1, -1), (-1, -1))], tint=(.02, .015, .01))


def coins_few(m): coins(m, 5)
def coins_pile(m): coins(m, 30)
def coins_heap(m): coins(m, 110)


def cards(m):
    """long narrow cards: a pack, and five open in a fan"""
    im = Image.new('RGB', (320, 128), (226, 214, 180)); d = ImageDraw.Draw(im)
    for i in range(5):
        c = (170, 26, 20) if i % 2 else (28, 26, 30); d.rectangle((i * 64 + 3, 3, i * 64 + 60, 124), outline=c, width=2)
        for k in range(2):
            for q in range(i + 1): d.ellipse((i * 64 + 14 + q % 3 * 13, 14 + q // 3 * 13 + k * 62, i * 64 + 24 + q % 3 * 13, 24 + q // 3 * 13 + k * 62), fill=c)
        d.text((i * 64 + 32, 58), '東南西三五'[i], fill=c, font=SONG(30), anchor='mm')
    m.pictures['cards'] = im; m.box('plain', (-.075, 0, -.05), (-.045, .024, .04), (.7, .66, .55), skip=''); m.box('red', (-.074, .024, -.049), (-.046, .0245, .039), (.7, .6, .6))
    for i in range(5):
        t = (2 - i) * .2; o = (.045, .001 + i * .0009, .045); r = lambda x, z: (o[0] + x * math.cos(t) + z * math.sin(t), o[1], o[2] - x * math.sin(t) + z * math.cos(t)); m.quad('cards', r(-.014, -.01), r(.014, -.01), r(.014, -.1), r(-.014, -.1), ((i / 5, 1), (i / 5 + .2, 1), (i / 5 + .2, 0), (i / 5, 0)))


def lamp(m):
    """a wide green shade for over a table, 45 cm across; it hangs from its top, 60 cm below"""
    m.rod('plain', (0, .2, 0), (0, .6, 0), .006, (.02, .02, .02), 5); m.lathe('brass', (0, .16, 0), [(.035, 0), (.03, .04), (.012, .055), (0, .056)], sides=12); m.lathe('plain', (0, 0, 0), [(.225, 0), (.21, .035), (.12, .11), (.035, .16)], (.03, .13, .075), 24); m.lathe('plain', (0, 0, 0), [(.035, .155), (.118, .106), (.207, .032), (.222, 0)], (.75, .72, .6), 24)
    m.lathe('glow', (0, .035, 0), [(0, 0), (.028, .01), (.04, .035), (.03, .065), (.015, .09)], (1, .76, .42), 12)


def chest(m, open=False):
    """a chest of dark boards bound with iron, 72 cm wide; open, its lid leans back over some coins"""
    w, h, d = .36, .3, .22; m.box('teak', (-w, .03, -d), (w, h, d), OAK, skip='Y' if open else '', size=.5)
    for x in (-w, w - .06): m.box('plain', (x, 0, -d), (x + .06, .03, d), (.05, .035, .025), skip='')
    if open:
        m.box('plain', (-w + .02, h - .13, -d + .02), (w - .02, h - .125, d - .02), (.03, .02, .015), skip='xXyzZ')
        for a, b in (((-w, -d), (w, -d + .022)), ((-w, d - .022), (w, d)), ((-w, -d), (-w + .022, d)), ((w - .022, -d), (w, d))): m.box('teak', (a[0], h - .13, a[1]), (b[0], h + .002, b[1]), OAK, skip='y', size=.5)
        for i in range(46): a = i * 2.4; r = .032 * math.sqrt(i); x, z = math.cos(a) * r * 1.35, math.sin(a) * r * .78; m.lathe('brass', (x, h - .115 + .11 * max(0, 1 - r / .24) + i % 4 * .004, z), [(.024, 0), (.024, .005), (0, .006)], (1, .74, .3) if i % 3 else (.8, .52, .18), 9)
        m.lathe('plain', (.17, h - .07, .06), [(0, 0), (.035, .015), (.042, .045), (.03, .075), (.018, .085), (.022, .1), (0, .1)], (.05, .24, .16), 12)
    # the lid is a low vault of boards on hinges at the back
    n, R = 6, .235; pts = [(-d + .44 * i / n, math.sin(math.pi * i / n) * .1) for i in range(n + 1)]; tip = math.radians(105) if open else 0
    def L(x, y, z): z += d; return (x, h + y * math.cos(tip) + z * math.sin(tip), -d + z * math.cos(tip) - y * math.sin(tip))
    for i in range(n):
        (z0, y0), (z1, y1) = pts[i], pts[i + 1]; m.quad('teak', L(w, y0 + .03, z0), L(-w, y0 + .03, z0), L(-w, y1 + .03, z1), L(w, y1 + .03, z1), ((.02, .1 + i * .13), (.98, .1 + i * .13), (.98, .23 + i * .13), (.02, .23 + i * .13)), OAK)
        m.quad('plain', L(-w + .02, y0 + .012, z0 * .95), L(w - .02, y0 + .012, z0 * .95), L(w - .02, y1 + .012, z1 * .95), L(-w + .02, y1 + .012, z1 * .95), tint=(.05, .03, .02))
        for s in (-1, 1): m.quad('teak', *([L(s * w, 0, z1), L(s * w, 0, z0), L(s * w, y0 + .03, z0), L(s * w, y1 + .03, z1)] if s > 0 else [L(s * w, 0, z0), L(s * w, 0, z1), L(s * w, y1 + .03, z1), L(s * w, y0 + .03, z0)]), ((.1, .6), (.3, .6), (.3, .3), (.1, .3)), OAK)
        for x in (-.27, 0, .27): m.quad('steel', L(x + .025, y0 + .036, z0), L(x - .025, y0 + .036, z0), L(x - .025, y1 + .036, z1), L(x + .025, y1 + .036, z1), ((.1, .1), (.2, .1), (.2, .3), (.1, .3)), (.3, .3, .32))
    m.quad('teak', L(-w, 0, d), L(w, 0, d), L(w, .03, d), L(-w, .03, d), ((0, .2), (1, .2), (1, .1), (0, .1)), OAK)
    for x in (-.27, 0, .27):
        m.box('steel', (x - .025, .03, d), (x + .025, h, d + .006), (.3, .3, .32), size=.4); m.box('steel', (x - .025, .03, -d - .006), (x + .025, h, -d), (.3, .3, .32), skip='Z', size=.4)
        for y in (.07, .17, .27): m.lathe('steel', (x, y, d + .006), [(.009, 0), (.006, .006), (0, .007)], (.45, .45, .47), 6, axis='z')
    for y in (.03, h - .035):
        for s in (-1, 1): m.box('steel', (min(s * w, s * (w + .006)), y, -d - .004), (max(s * w, s * (w + .006)), y + .035, d + .004), (.28, .28, .3), skip='', size=.4)
        m.box('steel', (-w - .006, y, d), (w + .006, y + .035, d + .005), (.28, .28, .3), size=.4)
    for s in (-1, 1): x = s * (w + .02); m.rod('steel', (x, .2, -.05), (x, .16, -.05), .007, (.4, .4, .42), 5); m.rod('steel', (x, .2, .05), (x, .16, .05), .007, (.4, .4, .42), 5); m.rod('steel', (x, .16, -.055), (x, .16, .055), .008, (.4, .4, .42), 5); m.box('steel', (min(s * w, x), .195, -.06), (max(s * w, x), .215, .06), (.3, .3, .32), skip='', size=.4)
    m.box('brass', (-.045, h - .1, d + .006), (.045, h - .01, d + .014), GOLD, size=.4); m.box('plain', (-.007, h - .075, d + .014), (.007, h - .045, d + .015), (.01, .01, .01))
    if not open: m.box('brass', (-.02, h - .03, d + .012), (.02, h + .05, d + .022), GOLD, size=.4); m.lathe('brass', (0, h - .025, d + .02), [(.013, 0), (.01, .012), (0, .014)], GOLD, 8, axis='z')


def chest_open(m): chest(m, True)


def cashbox(m):
    """a flat steel box for a stall's money, 30 cm wide, with a lock and a handle that lies down"""
    c = (.13, .035, .03); m.box('plain', (-.15, .006, -.1), (.15, .075, .1), c, skip=''); m.box('plain', (-.153, .077, -.103), (.153, .11, .103), tuple(v * 1.15 for v in c), skip=''); m.box('plain', (-.148, .074, -.098), (.148, .078, .098), (.01, .01, .01), skip=''); m.box('plain', (-.11, .11, -.065), (.11, .113, .065), tuple(v * .9 for v in c))
    for x in (-.14, .11): m.box('steel', (x, .0, -.09), (x + .03, .006, .09), IRON, skip='', size=.4)
    m.lathe('brass', (0, .062, .1), [(.016, 0), (.014, .005), (0, .006)], sides=12, axis='z'); m.box('plain', (-.002, .055, .106), (.002, .069, .1065), (.01, .01, .01))
    for x in (-.05, .05): m.lathe('steel', (x, .113, 0), [(.01, 0), (.008, .008), (0, .009)], sides=8)
    m.rod('steel', (-.05, .118, 0), (-.05, .118, .035), .004, sides=5); m.rod('steel', (.05, .118, 0), (.05, .118, .035), .004, sides=5); m.rod('steel', (-.052, .118, .035), (.052, .118, .035), .005, sides=6)
    for x in (-.146, .126): m.box('brass', (x, .08, .103), (x + .02, .107, .105), (.6, .5, .3), size=.4)


# ---- Hum Street: what the men with the cables put up ----
def breakers(m):
    """a tall grey switch cabinet, open in front: rows of breakers, a red lever, lamps that glow; 80 cm wide, 1.9 m high"""
    w, h, d, c = .4, 1.9, .16, (.2, .215, .21); m.box('plain', (-w, 0, -d), (w, .08, d), (.05, .05, .055)); m.box('plain', (-w, .08, -d), (w, h, d - .05), c); m.box('plain', (-w - .015, h, -d), (w + .015, h + .03, d + .015), c, skip='')
    for x in (-w, w - .05): m.box('plain', (x, .08, d - .05), (x + .05, h, d), c)
    for y, t in ((.08, .1), (.62, .04), (h - .1, .1)): m.box('plain', (-w + .05, y, d - .05), (w - .05, y + t, d), c, skip='zxX')
    for r, y in enumerate((.76, .98, 1.2)):
        m.box('steel', (-.33, y - .03, d - .05), (.33, y - .02, d - .03), (.5, .5, .5)); m.box('plain', (-.32, y, d - .05), (.32, y + .13, d - .02), (.035, .035, .04), skip='z')
        for i in range(8):
            x = -.3 + i * .076; up = (r * 3 + i * 5) % 7 != 0; m.box('plain', (x, y + .012, d - .02), (x + .064, y + .118, d - .012), (.09, .09, .1), skip='zyY'); m.box('plain', (x + .02, y + (.066 if up else .024), d - .012), (x + .044, y + (.106 if up else .064), d + .006), (.62, .62, .58) if up else (.55, .06, .03), skip='z')
    m.box('cream', (-.33, 1.4, d - .05), (.33, 1.75, d - .035), (.75, .73, .66))
    for i, x in enumerate((-.22, 0, .22)): m.lathe('steel', (x, 1.62, d - .035), [(.062, 0), (.062, .02), (.054, .024), (.054, .012), (0, .012)], (.5, .5, .5), 14, axis='z'); a = .7 + i * .5; m.quad('plain', (x - .003, 1.6, d - .02), (x + .003, 1.6, d - .02), (x + .003 + .04 * math.cos(a), 1.6 + .04 * math.sin(a), d - .02), (x - .003 + .04 * math.cos(a), 1.6 + .04 * math.sin(a), d - .02), tint=(.4, .03, .02))
    for i, x in enumerate((-.24, -.12, 0, .12, .24)): m.lathe(('red_glow', 'amber_glow')[i in (1, 3)], (x, 1.47, d - .035), [(.017, 0), (.015, .014), (0, .02)], (1, .12, .05) if i not in (1, 3) else (1, .6, .15), 8, axis='z')
    m.box('steel', (-.2, .3, d - .05), (.2, .5, d - .02), (.35, .35, .36)); m.rod('steel', (-.12, .4, d), (.12, .4, d), .02, (.4, .4, .4), 8); m.rod('plain', (.1, .4, d + .01), (.1, .56, d + .07), .013, (.4, .03, .02), 6); m.lathe('plain', (.1, .555, d + .068), [(0, 0), (.022, .01), (.022, .03), (0, .042)], (.5, .04, .02), 8)
    for i in range(6): x = -.3 + i * .12; m.rod('plain', (x, h, -.04 + i % 2 * .05), (x, h + .22, -.04 + i % 2 * .05), .016, [(.03, .03, .035), (.22, .03, .02), (.03, .03, .035), (.16, .13, .03), (.03, .03, .035), (.03, .06, .13)][i], 6)


def signal(m):
    """a small red lamp in a cage, for a wall"""
    m.box('plain', (-.05, -.07, 0), (.05, .07, .025), (.08, .08, .085)); m.lathe('steel', (0, 0, .025), [(.043, 0), (.043, .02), (.034, .024)], (.4, .4, .42), 12, axis='z'); m.lathe('red_glow', (0, 0, .045), [(.034, 0), (.033, .04), (.02, .062), (0, .068)], (1, .1, .04), 12, axis='z')
    for a in (0, math.pi / 2): c, s = math.cos(a) * .042, math.sin(a) * .042; m.rod('steel', (c, s, .04), (c * .7, s * .7, .118), .003, (.3, .3, .3), 4); m.rod('steel', (-c, -s, .04), (-c * .7, -s * .7, .118), .003, (.3, .3, .3), 4); m.rod('steel', (c * .7, s * .7, .118), (-c * .7, -s * .7, .118), .003, (.3, .3, .3), 4)


def socket(m):
    """a double socket with its switch and a stretch of pipe, for a wall"""
    m.box('cream', (-.075, -.045, 0), (.075, .045, .035), (.7, .66, .56))
    for x in (-.038, .038):
        for a, b in ((-.012, .008), (.012, .008), (0, -.014)): m.quad('plain', (x + a - .004, b - .006, .0355), (x + a + .004, b - .006, .0355), (x + a + .004, b + .006, .0355), (x + a - .004, b + .006, .0355), tint=(.02, .02, .02))
    m.box('plain', (-.008, .012, .035), (.008, .034, .042), (.4, .03, .02)); m.rod('steel', (0, .045, .018), (0, .8, .018), .01, (.45, .45, .45), 6)
    for y in (.3, .65): m.box('steel', (-.02, y, 0), (.02, y + .015, .03), (.35, .35, .35), size=.4)


def speaker(m):
    """a loudspeaker in a wooden box, 36 by 54 cm"""
    m.box('teak', (-.18, 0, -.14), (.18, .54, .12), (.55, .42, .34), skip='', size=.6); m.box('plain', (-.165, .015, .12), (.165, .525, .124), (.03, .03, .034))
    for y, r in ((.19, .13), (.42, .06)): m.lathe('plain', (0, y, .124), [(r, 0), (r * .97, .014), (r * .86, .012), (r * .45, -.03 + .032), (r * .4, .012), (0, .022)], sides=16, axis='z', tints=[(.09, .09, .09), (.06, .06, .06), (.13, .12, .11), (.04, .04, .04), (.16, .14, .1)])
    for x in (-.17, .15):
        for y in (.005, .515): m.box('brass', (x, y, .115), (x + .02, y + .02, .13), (.6, .5, .3), size=.3)


def cables(m):
    """2 m of four cables on clips, for a wall; put end to end"""
    for i, (c, r) in enumerate((((.025, .025, .03), .014), ((.2, .03, .02), .009), ((.025, .025, .03), .011), ((.15, .125, .03), .008))):
        y = lambda k: .035 * i + .008 * math.sin(k * math.pi) * (1 + i % 2); n = 8
        for k in range(n): a, b = k / 4, (k + 1) / 4; m.rod('plain', (-1 + k * .25, y(a), .025), (-1 + (k + 1) * .25, y(b), .025), r, c, 5)
    for x in (-.95, 0, .95 - .03): m.box('steel', (x, -.025, 0), (x + .03, .135, .045), (.4, .4, .4), size=.4)


def pole(m):
    """a street pole of 6 m with two arms, porcelain knobs and a box; the wires go from (+-.6, 5.5) and (+-.45, 5.05)"""
    m.lathe('teak', (0, 0, 0), [(.12, 0), (.105, 3), (.09, 6), (0, 6.03)], (.42, .36, .32), 9); m.lathe('steel', (0, 0, 0), [(.128, 0), (.124, .5), (.115, .5)], (.3, .3, .3), 9)
    for y, w in ((5.4, .7), (4.95, .55)):
        m.box('teak', (-w, y, .07), (w, y + .09, .16), (.4, .34, .3), skip='')
        for x in (-w + .1, -w + .38, w - .38, w - .1): m.lathe('cream', (x, y + .09, .115), [(.014, 0), (.034, .025), (.022, .045), (.034, .065), (.024, .09), (0, .098)], (.7, .68, .62), 7)
        for s in (-1, 1): m.rod('steel', (s * w * .6, y, .1), (0, y - .32, .1), .012, (.3, .3, .3), 4)
    m.box('plain', (-.15, 3.3, .08), (.15, 3.75, .26), (.17, .18, .175), skip=''); m.rod('plain', (.05, 3.75, .15), (.05, 4.95, .11), .014, (.03, .03, .035), 5); m.rod('steel', (-.06, .3, .1), (-.06, 3.3, .1), .02, (.4, .4, .4), 5)
    for y in (.9, 2.1, 3.1): m.box('steel', (-.11, y, .06), (.11, y + .04, .125), (.35, .35, .35), size=.4)


def pipes(m):
    """1.2 m of three steel conduits on two saddles, for a wall; put end to end"""
    for y, r, c in ((.03, .021, (.34, .35, .36)), (.082, .021, (.34, .35, .36)), (.128, .014, (.22, .19, .16))): m.rod('steel', (-.6, y, .035), (.6, y, .035), r, c, 7); m.rod('steel', (.2 - y, y, .035), (.26 - y, y, .035), r + .005, tuple(v * .8 for v in c), 7)
    for x in (-.4, .4): m.box('steel', (x - .016, 0, 0), (x + .016, .15, .012), (.25, .25, .26), skip='z', size=.4); m.box('steel', (x - .012, .004, .012), (x + .012, .146, .06), (.3, .3, .31), skip='z', size=.4)


def cage_lamp(m):
    """a bulb behind thick glass in a wire cage, on a round plate; it glows"""
    m.lathe('plain', (0, .1, 0), [(.075, 0), (.075, .018), (.05, .03), (.046, .055)], (.1, .105, .1), 12, axis='z'); m.lathe('lamp_glow', (0, .1, .05), [(.04, 0), (.043, .04), (.034, .085), (0, .105)], (1, .72, .38), 10, axis='z')
    for a in range(3):
        c, s = math.cos(a * math.pi / 3) * .056, math.sin(a * math.pi / 3) * .056
        for k in (-1, 1): m.rod('steel', (c * k, .1 + s * k, .03), (c * k, .1 + s * k, .12), .0035, (.3, .3, .3), 3); m.rod('steel', (c * k, .1 + s * k, .12), (0, .1, .168), .0035, (.3, .3, .3), 3)
    m.lathe('steel', (0, .1, .085), [(.0595, 0), (.0595, .006), (.0535, .006), (.0535, 0)], (.3, .3, .3), 12, axis='z'); m.rod('steel', (0, .16, .014), (0, .32, .014), .009, (.35, .35, .36), 6)


# ---- the Drowned Market ----
def crate(m):
    """a fish crate of worn plastic, 56 by 40 cm and 28 high, open above, with slots; they stack"""
    c, dark = (.05, .085, .14), (.012, .018, .028); w, h, d = .28, .28, .2
    for a, b in (((-w, 0, d - .018), (w, h, d)), ((-w, 0, -d), (w, h, -d + .018)), ((-w, 0, -d + .018), (-w + .018, h, d - .018)), ((w - .018, 0, -d + .018), (w, h, d - .018))): m.box('plain', a, b, c, skip='y')
    m.box('plain', (-w + .018, .0, -d + .018), (w - .018, .02, d - .018), (.03, .05, .08), skip='xXzZ')
    for y in (h - .035, 0): m.box('plain', (-w - .012, y, d), (w + .012, y + .035, d + .012), c); m.box('plain', (-w - .012, y, -d - .012), (w + .012, y + .035, -d), c, skip='Z'); m.box('plain', (-w - .012, y, -d), (-w, y + .035, d), c, skip='X'); m.box('plain', (w, y, -d), (w + .012, y + .035, d), c, skip='x')
    for s in (-1, 1):
        for j, y in enumerate((.06, .14)):
            for i in range(9): x = (-.236 + i * .053) * s; m.quad('plain', *[(x + a * .014 * s, y + b, s * (d + .0015)) for a, b in ((-1, 0), (1, 0), (1, .055), (-1, .055))], tint=dark)
            for i in range(6): z = (.15 - i * .053) * s; m.quad('plain', *[(s * (w + .0015), y + b, z - a * .014 * s) for a, b in ((-1, 0), (1, 0), (1, .055), (-1, .055))], tint=dark)
        m.quad('plain', *[(s * (w + .0125), h - .1 + b, -a * .06 * s) for a, b in ((-1, .03), (1, .03), (1, .06), (-1, .06))], tint=dark)
    for x in (-.2, .1): m.quad('plain', (x, .216, d + .002), (x + .1, .216, d + .002), (x + .1, .242, d + .002), (x, .242, d + .002), tint=(.5, .46, .34))


def boat(m):
    """a flat market boat of 5 m, 1.2 m wide, bow at +z; its floor is at .06, its rim at .42; it draws about .12"""
    n = 12; W = lambda t: .6 * (1 - abs(t) ** 3.2 * .62); up = lambda t: .3 * abs(t) ** 3; Z = lambda t: 2.5 * t; t = lambda i: -1 + 2 * i / n; old = (.95, .84, .74)
    for i in range(n):
        a, b = t(i), t(i + 1); A, B, ya, yb = W(a), W(b), up(a), up(b); u0, u1 = i / n * 3 % 1 * .9 + .02, (i / n * 3 % 1 + .25) * .9 + .02; uv = ((.02 + i % 4 * .24, .98), (.02 + i % 4 * .24 + .23, .98), (.02 + i % 4 * .24 + .23, .1), (.02 + i % 4 * .24, .1))
        for s in (-1, 1):
            o = [(s * B * .84, yb, Z(b)), (s * A * .84, ya, Z(a)), (s * A, ya + .42, Z(a)), (s * B, yb + .42, Z(b))]; q = [(s * A * .8, ya + .06, Z(a)), (s * B * .8, yb + .06, Z(b)), (s * (B - .035), yb + .42, Z(b)), (s * (A - .035), ya + .42, Z(a))]
            if s < 0: o, q = [o[1], o[0], o[3], o[2]], [q[1], q[0], q[3], q[2]]
            m.quad('teak', *o, uv, old); m.quad('teak', *q, uv, tuple(v * .6 for v in old)); r = [(s * (A + .02), ya + .42, Z(a)), (s * (B + .02), yb + .42, Z(b)), (s * (B - .055), yb + .43, Z(b)), (s * (A - .055), ya + .43, Z(a))]; m.quad('red', *(r if s > 0 else [r[1], r[0], r[3], r[2]]), tint=(.6, .55, .5))
            l = [(s * (A + .02), ya + .37, Z(a)), (s * (B + .02), yb + .37, Z(b)), (s * (B + .02), yb + .42, Z(b)), (s * (A + .02), ya + .42, Z(a))]; m.quad('red', *([l[1], l[0], l[3], l[2]] if s > 0 else l), tint=(.6, .55, .5))
        m.quad('teak', (-A * .8, ya + .06, Z(a)), (A * .8, ya + .06, Z(a)), (B * .8, yb + .06, Z(b)), (-B * .8, yb + .06, Z(b)), ((.02, .02 + i % 4 * .24), (.98, .02 + i % 4 * .24), (.98, .25 + i % 4 * .24), (.02, .25 + i % 4 * .24)), tuple(v * .75 for v in old), n=[[0, 1, 0]] * 4); m.quad('teak', (-B * .84, yb, Z(b)), (B * .84, yb, Z(b)), (A * .84, ya, Z(a)), (-A * .84, ya, Z(a)), tint=(.2, .17, .15), n=[[0, -1, 0]] * 4)
    for s in (-1, 1):
        A = W(1); z = 2.5 * s; q = [(-A * .84, .3, z), (A * .84, .3, z), (A, .72, z), (-A, .72, z)]; q = q if s > 0 else [q[1], q[0], q[3], q[2]]; m.quad('red', *q, tint=(.6, .55, .5)); z -= s * .035; m.quad('teak', *[(p[0], p[1], z) for p in (q[1], q[0], q[3], q[2])], tint=(.35, .3, .28)); z0, z1 = sorted((s * 1.9, s * 2.47)); m.box('teak', (-.42, .53, z0), (.42, .56, z1), old, skip='')
    for z in (-1.1, .75): m.box('teak', (-.55, .3, z), (.55, .335, z + .26), old, skip='')
    m.rod('steel', (0, .56, 2.2), (0, .68, 2.2), .02, (.3, .3, .3), 6)


def boat_pole(m):
    """the pole that pushes it, 4 m, lying down"""
    m.rod('teak', (-2, .022, 0), (2, .022, 0), .022, (1, .8, .5), 6); m.rod('steel', (-2.02, .022, 0), (-1.8, .022, 0), .027, (.35, .35, .35), 6)


def eel_trap(m):
    """a basket of split cane with a narrow neck, lying down, 80 cm long"""
    line = [(.1, -.4), (.135, -.3), (.14, 0), (.12, .2), (.06, .32), (.055, .36), (.075, .4)]; cane = (.42, .3, .13)
    for i in range(14):
        a = i / 14 * math.tau
        for (r0, x0), (r1, x1) in zip(line, line[1:]): m.rod('plain', (x0, .145 + math.cos(a) * r0, math.sin(a) * r0), (x1, .145 + math.cos(a) * r1, math.sin(a) * r1), .005, cane, 3)
    for r, x in ((.1, -.4), (.137, -.28), (.141, -.14), (.14, 0), (.131, .1), (.12, .2), (.06, .32), (.076, .4)): m.lathe('plain', (x, .145, 0), [(r + .007, -.008), (r + .007, .008), (r - .005, .008), (r - .005, -.008)], (.3, .2, .08), 14, axis='x')
    m.lathe('plain', (-.38, .145, 0), [(0, 0), (.1, 0)], (.06, .045, .025), 14, axis='x')


def net(m):
    """a fishing net hung up to dry between two hooks 2 m apart, with floats; its top is at the origin"""
    c = (.13, .16, .13); f = lambda u, v: ((u - .5) * 2 * (1 - .12 * v * (1 - v)), -.5 * math.sin(math.pi * u) * (1 - v) * .5 - v * (1 + .35 * math.sin(math.pi * u)), .03 + .05 * math.sin(u * 19) * v)
    for i in range(17):
        for j in range(7): a, b = i / 16, j / 7; m.rod('plain', f(a, b), f(a, b + 1 / 7), .003, c, 3)
    for j in range(8):
        for i in range(16): m.rod('plain', f(i / 16, j / 7), f((i + 1) / 16, j / 7), .007 if j in (0, 7) else .003, (.3, .25, .14) if j == 0 else c, 3)
    for i in range(1, 16, 2): p = f(i / 16, 1); m.lathe('plain', (p[0] - .04, p[1], p[2]), [(0, 0), (.024, .01), (.024, .07), (0, .08)], (.5, .12, .03), 6, axis='x')


def diving(m):
    """a diver's copper helmet on its collar, a coil of rubber hose and a belt of lead"""
    cu = (1, .62, .42); m.lathe('brass', (0, 0, 0), [(.2, 0), (.2, .02), (.15, .06), (.125, .1), (.125, .12), (.15, .15), (.165, .22), (.15, .3), (.1, .36), (0, .385)], cu, 18)
    m.lathe('brass', (0, .225, .13), [(.075, 0), (.075, .05), (.055, .05), (.055, .035)], (.9, .7, .4), 14, axis='z'); m.lathe('plain', (0, .225, .165), [(.055, 0), (0, .004)], (.03, .05, .055), 14, axis='z')
    for s in (-1, 1): m.lathe('brass', (s * .12, .235, .03), [(.05, 0), (.05, s * .06), (.035, s * .06), (.035, s * .045)][::s], (.9, .7, .4), 10, axis='x'); m.lathe('plain', (s * .167, .235, .03), [(.035, 0), (0, s * .003)][::s], (.03, .05, .055), 10, axis='x')
    for i in range(8): a = i / 8 * math.tau; m.lathe('brass', (math.cos(a) * .175, .035, math.sin(a) * .175), [(.012, 0), (.012, .018), (0, .02)], (.7, .55, .3), 6)
    for k in range(54):
        A = lambda k: (.42 + math.cos(k / 14 * math.tau) * (.17 - k * .0008), .02 + k // 14 * .033, .05 + math.sin(k / 14 * math.tau) * (.17 - k * .0008)); m.rod('plain', A(k), A(k + 1), .017, (.035, .035, .038), 5)
    for i in range(7): x = -.62 + i * .058; m.box('plain', (x, 0, -.02 + (i - 3) ** 2 * .008), (x + .048, .05, .05 + (i - 3) ** 2 * .008), (.12, .125, .13), skip='y')


# ---- the New Tower: doors, and the men who hang them ----
def door_frame(m):
    """round an opening of .9 by 2.1; 12 cm deep"""
    for a, b in (((-.52, 0, -.06), (-.45, 2.17, .06)), ((.45, 0, -.06), (.52, 2.17, .06)), ((-.45, 2.1, -.06), (.45, 2.17, .06))): m.box('teak', a, b, (.72, .6, .5), skip='')
    for x in (-.55, .46): m.box('teak', (x, 0, .06), (x + .09, 2.22, .075), (.62, .5, .42))
    m.box('teak', (-.46, 2.13, .06), (.46, 2.22, .075), (.62, .5, .42)); m.box('brass', (-.45, 0, -.05), (.45, .012, .05), (.5, .42, .28), skip='y', size=.5)


def door_leaf(m):
    """fits the frame: .89 by 2.09, a frosted pane that glows warm, a round knob on both sides; hung on its left (-x) edge"""
    w, d, c = .445, .02, (.85, .72, .6)
    for a, b in (((-w, 0), (-.3, 2.09)), ((.3, 0), (w, 2.09)), ((-.3, 0), (.3, .2)), ((-.3, 1.0), (.3, 1.13)), ((-.3, 1.95), (.3, 2.09))): m.box('teak', (a[0], a[1], -d), (b[0], b[1], d), c, skip='')
    m.box('teak', (-.3, .2, -.008), (.3, 1.0, .008), (.7, .58, .48), skip='xXyY'); m.box('teak', (-.2, .3, -.016), (.2, .9, .016), c, skip='')
    m.box('teak', (-.0125, 1.13, -.014), (.0125, 1.95, .014), c, skip='yY')
    m.box('frost_glow', (-.3, 1.13, -.004), (.3, 1.95, .004), (1, .72, .4), skip='xXyY')
    for s in (-1, 1): m.lathe('brass', (.375, 1.04, s * d), [(.03, 0), (.03, s * .006), (.012, s * .01), (.012, s * .035), (.028, s * .045), (.028, s * .06), (0, s * .068)][::s], sides=10, axis='z')


def bench(m):
    """a plain bench, 2 m, 45 cm high"""
    for z in (-.19, .02): m.box('teak', (-1, .41, z), (1, .45, z + .17), (.85, .7, .58), skip='')
    for x in (-.8, .72): m.box('teak', (x, 0, -.17), (x + .08, .41, -.1), (.6, .48, .4), skip='yY'); m.box('teak', (x, 0, .1), (x + .08, .41, .17), (.6, .48, .4), skip='yY'); m.box('teak', (x, .33, -.1), (x + .08, .41, .1), (.6, .48, .4), skip='')
    m.box('teak', (-.72, .13, -.02), (.72, .18, .02), (.6, .48, .4), skip='xX')


def wedge(m, at=(0, 0, 0), c=(.5, .33, .16)):
    """a door wedge, 16 cm long, thin end to +x"""
    x, y, z = at; P = lambda a, b, s: (x + a, y + b, z + s * .025); t = ((.1, .4), (.6, .4), (.6, .2), (.1, .2))
    m.quad('plain', P(-.08, .045, 1), P(.08, .006, 1), P(.08, .006, -1), P(-.08, .045, -1), t, c); m.quad('plain', P(-.08, 0, 1), P(.08, 0, 1), P(.08, .006, 1), P(-.08, .045, 1), t, c); m.quad('plain', P(.08, 0, -1), P(-.08, 0, -1), P(-.08, .045, -1), P(.08, .006, -1), t, c); m.quad('plain', P(-.08, 0, -1), P(-.08, 0, 1), P(-.08, .045, 1), P(-.08, .045, -1), t, tuple(v * .8 for v in c)); m.quad('plain', P(.08, 0, 1), P(.08, 0, -1), P(.08, .006, -1), P(.08, .006, 1), t, c)


def wedges(m):
    """nine of them threaded on a string that hangs from a nail; its top is at the origin"""
    for i in range(9):
        y = -.16 - i * .058; a = (i * 2.4) % .9 - .45
        k = Model(); wedge(k, (0, 0, 0), (.5 - i % 3 * .05, .33 - i % 3 * .045, .16 - i % 3 * .02)); P, N, T, C, I = k.parts['plain']; turn = lambda p: [p[0] * math.cos(a) - p[2] * math.sin(a), p[1], p[0] * math.sin(a) + p[2] * math.cos(a) + .06]; o = m.parts.setdefault('plain', ([], [], [], [], [])); s = len(o[0]); o[0].extend([[turn(p)[0], p[1] + y, turn(p)[2]] for p in P]); o[1].extend([[n[0] * math.cos(a) - n[2] * math.sin(a), n[1], n[0] * math.sin(a) + n[2] * math.cos(a)] for n in N]); o[2].extend(T); o[3].extend(C); o[4].extend(v + s for v in I)
    m.rod('plain', (0, 0, .02), (0, -.68, .06), .004, (.5, .44, .3), 4); m.lathe('plain', (0, -.69, .06), [(0, 0), (.012, .008), (0, .018)], (.5, .44, .3), 6); m.rod('steel', (0, .005, 0), (0, 0, .035), .004, sides=5)


def mallet(m):
    """a joiner's mallet lying on its side, 34 cm"""
    m.box('plain', (.06, 0, -.075), (.16, .075, .075), (.42, .27, .13), skip=''); m.rod('plain', (-.18, .037, 0), (.175, .037, 0), .014, (.5, .34, .17), 7)


def chisel(m):
    """a long chisel lying down, 38 cm"""
    m.rod('teak', (-.19, .017, 0), (-.05, .017, 0), .016, (1, .7, .4), 8); m.lathe('brass', (-.05, .017, 0), [(.017, 0), (.014, .02), (.008, .026)], sides=8, axis='x'); m.box('steel', (-.03, .012, -.012), (.17, .018, .012), (.8, .8, .82), skip='', size=.3); m.quad('steel', (.17, .012, .012), (.17, .012, -.012), (.19, .012, -.012), (.19, .012, .012)); m.quad('steel', (.17, .018, .012), (.19, .012, .012), (.19, .012, -.012), (.17, .018, -.012), tint=(1, 1, 1))


def soy(m):
    """a bottle of soy milk, 20 cm, with a red cap"""
    m.lathe('plain', (0, 0, 0), [(0, 0), (.032, 0), (.034, .01), (.034, .11), (.017, .15), (.015, .175)], (.62, .56, .42), 12); m.lathe('plain', (0, .172, 0), [(.018, 0), (.018, .014), (0, .016)], (.5, .04, .02), 12); m.lathe('plain', (0, .04, 0), [(.0345, 0), (.0345, .045)], (.4, .06, .04), 12)


def stacked_doors(m):
    """six new doors still in their paper, leaning on a wall; the wall is at -z"""
    for i in range(6):
        z, lean = -.02 + i * .062, .16; t = ((.5, .36, .2), (.44, .32, .18), (.54, .4, .24))[i % 3]; w = .45 + (i % 2) * .008; L = lambda x, y, d: (x + (i * 7 % 5 - 2) * .012, y * math.cos(lean), z + d - y * math.sin(lean) + .36)
        for a, b, c2, d2 in (((-w, 0, .022), (w, 0, .022), (w, 2.1, .022), (-w, 2.1, .022)), ((w, 0, .022), (w, 0, -.022), (w, 2.1, -.022), (w, 2.1, .022)), ((-w, 0, -.022), (-w, 0, .022), (-w, 2.1, .022), (-w, 2.1, -.022)), ((-w, 2.1, .022), (w, 2.1, .022), (w, 2.1, -.022), (-w, 2.1, -.022))): m.quad('plain', L(*a), L(*b), L(*c2), L(*d2), tint=t)
        for y in (.5, 1.6): m.quad('plain', L(-w, y, .024), L(w, y, .024), L(w, y + .05, .024), L(-w, y + .05, .024), tint=(.62, .5, .28))


def bunk(m):
    """a narrow bed with a thin mattress and a pillow, 1.9 by .8"""
    for x in (-.93, .88):
        for z in (-.4, .35): m.box('steel', (x, 0, z), (x + .05, .62 if x < 0 else .5, z + .05), (.25, .27, .27), skip='y', size=.4)
        m.box('steel', (x + .01, .55 if x < 0 else .43, -.36), (x + .04, .59 if x < 0 else .47, .36), (.25, .27, .27), skip='', size=.4)
    m.box('teak', (-.93, .26, -.39), (.93, .32, .39), (.6, .5, .42), skip=''); m.box('plain', (-.9, .32, -.37), (.9, .4, .37), (.45, .43, .37), skip='y')
    for i in range(6): x = -.55 + i * .26; m.quad('plain', (x, .401, .37), (x + .03, .401, .37), (x + .03, .401, -.37), (x, .401, -.37), tint=(.2, .24, .3)); m.quad('plain', (x, .32, .371), (x + .03, .32, .371), (x + .03, .401, .371), (x, .401, .371), tint=(.2, .24, .3))
    m.sheet('cream', lambda u, v: (-.86 + .3 * u, .405 + .075 * (math.sin(math.pi * u) * math.sin(math.pi * v)) ** .45, .27 - .54 * v), 6, 6, (.8, .78, .7), both=False)


def small_table(m):
    """a square table, 55 cm wide and 60 high"""
    m.box('teak', (-.275, .57, -.275), (.275, .6, .275), (.8, .66, .54), skip=''); m.box('teak', (-.24, .5, -.24), (.24, .57, .24), (.6, .48, .4), skip='yY')
    for x in (-.25, .21):
        for z in (-.25, .21): m.box('teak', (x, 0, z), (x + .04, .57, z + .04), (.6, .48, .4), skip='yY')


if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in (bowl, lid, die, coins_few, coins_pile, coins_heap, cards, lamp, chest, chest_open, cashbox, breakers, signal, socket, speaker, cables, pole, pipes, cage_lamp, crate, boat, boat_pole, eel_trap, net, diving, door_frame, door_leaf, bench, wedge, wedges, mallet, chisel, soy, stacked_doors, bunk, small_table):
        m = Model(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); print(make.__name__, sum(len(q[4]) for q in m.parts.values()) // 3, 'triangles')
