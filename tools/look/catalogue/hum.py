"""Hum Street's own larger things: umbrellas of oiled paper, a transformer, a cable drum, and the steel door of the switch hall in four pieces.

  python3 -I tools/look/catalogue/hum.py <painted> <out>    then make.mjs with hum-street.json"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from own import Model
PAINTED, OUT = sys.argv[1:3]
PAINT, RUST, IRON, CHINA, BRASS = (.27, .33, .3), (.26, .13, .07), (.16, .16, .17), (.62, .58, .48), (.6, .44, .2)
by = lambda v, k: tuple(q * k for q in v)


# ---- umbrellas ----
def umbrella(m, k):
    """an open one of oiled paper, 1 m wide: its tip is its highest point, its stick hangs down"""
    x, y = k % 2 * 512, k // 2 * 512; im = Image.open(f'{PAINTED}/umbrella/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS).crop((x, y, x + 512, y + 512)); seen = im.convert('L').point(lambda v: 255 if v > 24 else 0).filter(ImageFilter.MedianFilter(5)).getbbox()
    m.pictures['paper'] = im.crop(seen); R, H, n = .5, .22, 24; line = [(0, 0), (.22, .035), (.52, .3), (.8, .66), (1, 1)]
    p = lambda j, a, off=0: (math.cos(a / n * math.tau) * line[j][0] * R, -.045 - line[j][1] * H - off, -math.sin(a / n * math.tau) * line[j][0] * R); uv = lambda j, a: (.5 + math.cos(a / n * math.tau) * line[j][0] * .485, .5 - math.sin(a / n * math.tau) * line[j][0] * .485)
    def up(j, a, s=1):
        b, c = line[max(0, j - 1)], line[min(4, j + 1)]; f = (c[1] - b[1]) * H / ((c[0] - b[0]) * R); l = math.hypot(1, f); return [math.cos(a / n * math.tau) * f / l * s, s / l, -math.sin(a / n * math.tau) * f / l * s]
    for j in range(4):
        for a in range(n):
            c = [(j + 1, a), (j + 1, a + 1), (j, a + 1), (j, a)]; m.quad('paper', *[p(*q) for q in c], [uv(*q) for q in c], (1, 1, 1), [up(*q) for q in c]); c = [c[1], c[0], c[3], c[2]]; m.quad('paper', *[p(*q, .004) for q in c], [uv(*q) for q in c], (.42, .36, .27), [up(*q, -1) for q in c])
    m.lathe('plain', (0, 0, 0), [(.034, -.06), (.03, -.02), (.012, -.012), (.008, 0), (0, 0)], (.05, .035, .025), 8); m.rod('teak', (0, -.05, 0), (0, -.74, 0), .009, (.7, .5, .35), 5); m.lathe('plain', (0, -.3, 0), [(.012, -.02), (.022, -.012), (.022, .012), (.012, .02)], (.09, .05, .03), 7); m.lathe('teak', (0, -.78, 0), [(0, 0), (.015, .006), (.017, .1), (.01, .12)], (.5, .3, .2), 7)
    for a in range(0, n, 3): e = a / n * math.tau; c, s = math.cos(e), -math.sin(e); m.rod('plain', (c * .02, -.3, s * .02), (c * .3, -.045 - .36 * H - .012, s * .3), .004, (.2, .14, .07), 3); m.rod('plain', (c * .11, -.066, s * .11), (c * .49, -.045 - H * .99, s * .49), .0035, (.2, .14, .07), 3)
def umbrella_plum(m): umbrella(m, 0)
def umbrella_swallow(m): umbrella(m, 1)
def umbrella_wave(m): umbrella(m, 2)
def umbrella_crane(m): umbrella(m, 3)


# ---- current ----
def bolt_sign(w=128, h=128):
    """a yellow enamel plate with a black flash in a triangle, chipped at its edges; no letters"""
    im = Image.new('RGB', (w, h), (168, 128, 34)); d = ImageDraw.Draw(im); c, r = w / 2, h * .42; tri = lambda q: [(c, h * .53 - q), (c + q * 1.02, h * .53 + q * .74), (c - q * 1.02, h * .53 + q * .74)]
    d.polygon(tri(r), fill=(22, 20, 18)); d.polygon(tri(r * .78), fill=(168, 128, 34)); y = h * .5; k = h / 128
    d.polygon([(c + 6 * k, y - 22 * k), (c - 12 * k, y + 8 * k), (c - 1 * k, y + 8 * k), (c - 6 * k, y + 32 * k), (c + 13 * k, y - 1 * k), (c + 2 * k, y - 1 * k)], fill=(22, 20, 18))
    for x, y, s in ((0, 0, 9), (w, 0, 7), (w, h, 12), (0, h, 8), (w * .3, h, 6), (w, h * .4, 5), (0, h * .55, 5)): d.ellipse((x - s, y - s, x + s, y + s), fill=(58, 34, 20))
    for x, y in ((9, 9), (w - 9, 9), (9, h - 9), (w - 9, h - 9)): d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(70, 66, 60))
    return im


def insulator(m, at, h=.32):
    """porcelain sheds on a stem, a brass bolt on top"""
    line = [(.05, 0), (.05, .02)]
    for j in range(4): y = .03 + j * (h - .06) / 4; line += [(.034, y), (.078 - j * .007, y + .012), (.034, y + (h - .06) / 4 - .008)]
    m.lathe('cream', at, line + [(.03, h - .02), (0, h - .015)], CHINA, 10); m.lathe('brass', at, [(.012, h - .02), (.012, h + .05), (0, h + .055)], BRASS, 6)


def transformer(m):
    """a grey oil transformer with cooling pipes, an oil drum on top and three insulators: 1.16 m wide, .82 deep, 1.47 high"""
    g, dark = (.36, .38, .38), (.2, .21, .21); W, D, y0, y1 = .4, .24, .13, .98
    m.box('steel', (-W, y0, -D), (W, y1, D), g, skip='y', size=.8); m.box('steel', (-W - .035, y1, -D - .035), (W + .035, y1 + .03, D + .035), dark, skip='', size=.8)
    for x in (-.3, .3): m.box('steel', (x - .05, 0, -.36), (x + .05, .07, .36), IRON, skip=''); m.box('steel', (x - .035, .07, -.24), (x + .035, y0, .24), IRON, skip='yY')
    for s in (-1, 1):  # the cooling pipes, bent out of the tank before and behind, and at the sides
        for i in range(7): x = -.33 + i * .11; q = [(x, .88, s * D), (x, .86, s * (D + .11)), (x, .3, s * (D + .11)), (x, .26, s * D)]; [m.rod('steel', a, b, .024, g, 6) for a, b in zip(q, q[1:])]
        for i in range(4): z = -.165 + i * .11; q = [(s * W, .88, z), (s * (W + .13), .86, z), (s * (W + .13), .3, z), (s * W, .26, z)]; [m.rod('steel', a, b, .024, g, 6) for a, b in zip(q, q[1:])]
        for i in range(8): x = -.36 + i * .103; m.lathe('steel', (x, y1 + .03, s * (D + .012)), [(.012, 0), (.012, .012), (0, .014)], dark, 5)
    m.lathe('steel', (-.47, y1 + .27, -.12), [(0, 0), (.1, .012), (.11, .03), (.11, .6), (.1, .62), (0, .63)], g, 12, axis='x')
    for x in (-.3, 0): m.box('steel', (x - .02, y1 + .03, -.15), (x + .02, y1 + .18, -.09), dark, skip='yY')
    m.rod('steel', (.1, y1 + .18, -.12), (.1, y1 + .03, -.12), .018, dark, 6); m.lathe('cream', (-.473, y1 + .27, -.12), [(.05, 0), (0, -.002)], (.6, .55, .4), 10, axis='x')
    for x in (-.24, .02, .28): insulator(m, (x, y1 + .03, .09), .33)
    m.pictures['flash'] = bolt_sign(); z = D + .137; m.quad('flash', (-.11, .5, z), (.11, .5, z), (.11, .72, z), (-.11, .72, z), ((.01, .99), (.99, .99), (.99, .01), (.01, .01)))
    m.box('steel', (.17, .52, D + .13), (.33, .64, z), (.5, .5, .48), skip='z'); m.lathe('brass', (.25, .79, D + .1), [(.045, 0), (.045, .035), (.036, .04), (0, .04)], BRASS, 10, axis='z')
    m.rod('steel', (-.36, y0 + .04, D), (-.36, y0 + .04, D + .13), .018, RUST, 6); m.lathe('plain', (-.36, y0 + .04, D + .1), [(.04, 0), (.04, .012), (0, .013)], (.2, .03, .02), 8, axis='z')


def cable_drum(m):
    """a wooden drum 1 m across with black cable on it, standing on its rims, .62 m wide"""
    wood = (.72, .6, .48); c = (-.31, .5, 0)
    for s, x in ((-1, 0), (1, .57)):
        at = (c[0] + x, .5, 0); m.lathe('teak', at, [(.5, 0), (.5, .05)], by(wood, .75), 22, axis='x')
        for f, h in ((s, .05 if s > 0 else 0), (-s, 0 if s > 0 else .05)):  # (its two faces are boards, laid across)
            for i in range(22):
                a, b = i / 22 * math.tau, (i + 1) / 22 * math.tau; a, b = (a, b) if f > 0 else (b, a); X = at[0] + h; P = lambda t: (X, .5 + math.sin(t) * .5, -math.cos(t) * .5); U = lambda t: (.5 + math.cos(t) * .47, .5 + math.sin(t) * .47); m.quad('teak', (X, .5, 0), P(b), P(a), P(a), ((.5, .5), U(b), U(a), U(a)), wood if f == s else by(wood, .5), [[f, 0, 0]] * 4)
        X = at[0] + (.05 if s > 0 else 0)
        for a in range(6): e = a / 6 * math.tau; m.lathe('steel', (X, .5 + math.sin(e) * .21, math.cos(e) * .21), [(.018, 0), (.018, .012 * s), (0, .014 * s)][::s], RUST, 6, axis='x')
        m.lathe('steel', (X, .5, 0), [(.09, 0), (.09, .008 * s), (.045, .01 * s)][::s], RUST, 10, axis='x'); m.lathe('plain', (X, .5, 0), [(.046, .011 * s), (0, .0111 * s)][::s], (.01, .01, .01), 10, axis='x')
        for y in (.24, .76): m.box('teak', (X - (.018 if s < 0 else 0), y - .05, -.4), (X + (.018 if s > 0 else 0), y + .05, .4), by(wood, .85), skip='')
    line = [(.36, .05)]
    for i in range(13): x = .05 + i * .04; line += [(.375 if i < 9 else .335, x + .008), (.375 if i < 9 else .335, x + .03), (.352 if i < 9 else .312, x + .04)]
    m.lathe('plain', c, line, (.028, .028, .03), 20, axis='x'); e = [(.13, .16, .33), (.13, .07, .42), (.15, .022, .52), (.24, .022, .6)]
    for a, b in zip(e, e[1:]): m.rod('plain', a, b, .018, (.028, .028, .03), 6)
    m.rod('brass', e[-1], (.3, .022, .64), .009, BRASS, 5)


# ---- the switch hall's door: frame, two leaves, a lever; the opening is 2.4 by 2.76 m ----
def rivets(m, xs, ys, z, c=PAINT):
    for x in xs:
        for y in ys: m.lathe('steel', (x, y, z), [(.014, 0), (.011, .008), (0, .011)], by(c, 1.15), 5, axis='z')


def hall_frame(m):
    """2.66 by 3.06 m and .5 deep, for a gap in a wall; the leaves hang in it .2 m behind its front"""
    c = by(PAINT, .82)
    for s in (-1, 1): a, b = sorted((s * 1.2, s * 1.33)); m.box('steel', (a, 0, 0), (b, 3.06, .5), c, skip='zy'); a, b = sorted((s * 1.16, s * 1.2)); m.box('steel', (a, 0, .1), (b, 2.76, .18), by(c, .8), skip='y'); a, b = sorted((s * 1.196, s * 1.334)); m.box('steel', (a, 0, .4), (b, .22, .503), RUST, skip='zyxX')
    m.box('steel', (-1.2, 2.76, 0), (1.2, 3.06, .5), c, skip='zYxX'); m.box('steel', (-1.2, 2.72, .1), (1.2, 2.76, .18), by(c, .8), skip='xXY'); m.box('steel', (-1.2, 0, 0), (1.2, .02, .5), RUST, skip='xXyz')
    rivets(m, (-1.265, 1.265), [.35 + i * .3 for i in range(9)], .5, c); rivets(m, [-1.05 + i * .3 for i in range(8)], (2.8, 3.02), .5, c)
    m.pictures['flash'] = bolt_sign(256, 128); m.box('steel', (-.27, 2.785, .5), (.27, 3.035, .512), IRON, skip='z'); m.quad('flash', (-.25, 2.795, .5135), (.25, 2.795, .5135), (.25, 3.025, .5135), (-.25, 3.025, .5135), ((.01, .99), (.99, .99), (.99, .01), (.01, .01)))


def leaf(m, s):
    """one leaf, 1.19 by 2.72 m; s is the side of its hinges"""
    w, h = .595, 2.72; c = PAINT; m.box('steel', (-w, 0, -.03), (w, h, .02), c, skip='')
    for a, b in (((-w, 0), (w, .1)), ((-w, h - .1), (w, h)), ((-w, .86), (w, .96)), ((-w, 1.76), (w, 1.86))): m.box('steel', (a[0], a[1], .02), (b[0], b[1], .04), by(c, 1.1), skip='z')
    for x in (-w, w - .1): m.box('steel', (x, 0, .02), (x + .1, h, .042), by(c, 1.1), skip='z')
    m.box('steel', (-w, 0, .042), (w, .16, .046), RUST, skip='zxX'); rivets(m, [-w + .05 + i * (2 * w - .1) / 7 for i in range(8)], (.21, .91, 1.81, h - .05), .042); rivets(m, (-w + .05, w - .05), [.4 + i * .23 for i in range(2)] + [1.15 + i * .23 for i in range(3)] + [2.05 + i * .23 for i in range(3)], .042)
    # louvres below, a barred pane of wired glass above, a brace between
    for i in range(7): y = .3 + i * .075; m.quad('steel', (-.36, y, .046), (.36, y, .046), (.36, y + .055, .022), (-.36, y + .055, .022), tint=by(c, 1.05)); m.quad('plain', (-.36, y - .02, .0225), (.36, y - .02, .0225), (.36, y + .002, .0225), (-.36, y + .002, .0225), tint=(.012, .013, .013))
    m.quad('plain', (-.24, 1.98, .023), (.24, 1.98, .023), (.24, 2.46, .023), (-.24, 2.46, .023), tint=(.03, .035, .034))
    for a, b in (((-.28, 1.94), (.28, 1.98)), ((-.28, 2.46), (.28, 2.5)), ((-.28, 1.98), (-.24, 2.46)), ((.24, 1.98), (.28, 2.46))): m.box('steel', (*a, .02), (*b, .046), by(c, .9), skip='z')
    for i in range(5): x = -.16 + i * .08; m.rod('steel', (x, 1.97, .04), (x, 2.47, .04), .008, IRON, 5)
    p, q = (-s * .46, 1.0), (s * .46, 1.72); l = math.hypot(q[0] - p[0], q[1] - p[1]); n = (-(q[1] - p[1]) / l * .045, (q[0] - p[0]) / l * .045); v = [(p[0] - n[0], p[1] - n[1]), (q[0] - n[0], q[1] - n[1]), (q[0] + n[0], q[1] + n[1]), (p[0] + n[0], p[1] + n[1])]; m.quad('steel', *[(*t, .036) for t in v], tint=by(c, 1.12))
    for e in (0, 2): a, b = v[e], v[e + 1]; m.quad('steel', (*a, .02), (*b, .02), (*b, .036), (*a, .036), tint=by(c, .8))
    for y in (.3, 1.31, 2.32): m.lathe('steel', (s * (w - .03), y, .055), [(0, 0), (.026, .002), (.026, .2), (0, .202)], IRON, 8); a, b = sorted((s * (w - .03), s * (w - .34))); m.box('steel', (a, y + .06, .042), (b, y + .14, .052), IRON, skip='z')
def hall_leaf_left(m): leaf(m, -1)
def hall_leaf_right(m): leaf(m, 1)


def hall_lever(m):
    """the bar that shuts both leaves, 1.5 m long, with its hub and a handle; its back lies on the leaves"""
    m.box('steel', (-.13, .16, 0), (.13, .42, .03), IRON, skip='z'); m.lathe('steel', (0, .29, .03), [(.095, 0), (.095, .03), (.06, .045), (.06, .085), (.03, .1), (0, .1)], RUST, 14, axis='z')
    m.box('steel', (-.75, .262, .055), (.75, .318, .085), (.42, .42, .42), skip=''); m.rod('steel', (0, .29, .1), (.2, .06, .12), .019, (.45, .45, .44), 8); m.lathe('plain', (.2, .06, .12), [(0, -.03), (.03, -.014), (.03, .014), (0, .03)], (.24, .03, .02), 10)
    for s in (-1, 1): x = s * .62; m.box('steel', (x - .045, .2, 0), (x + .045, .38, .03), IRON, skip='z'); m.box('steel', (x - .03, .235, .03), (x + .03, .26, .115), IRON, skip='z'); m.box('steel', (x - .03, .235, .095), (x + .03, .345, .115), IRON, skip='z'); rivets(m, (x - .025, x + .025), (.215, .365), .03, IRON)


if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in (umbrella_plum, umbrella_swallow, umbrella_wave, umbrella_crane, transformer, cable_drum, hall_frame, hall_leaf_left, hall_leaf_right, hall_lever):
        m = Model(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); print(make.__name__, sum(len(q[4]) for q in m.parts.values()) // 3, 'triangles')
