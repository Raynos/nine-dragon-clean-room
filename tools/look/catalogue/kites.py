"""The Kite Roofs: six painted kites cut out along their outline, the rack they hang on, the great reel, a whirligig, the gang's toll table, and the foot and
gauges of a wind engine. The bench, the stall and the line of drying paper come from the art catalogue. Two painted sheets of its own.

  python3 -I tools/look/catalogue/kites.py <painted> <out>    then make.mjs with kite-roofs.json"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bunks import Bunk, UP
from ward import cell, smooth
from village import add, by, cross, sub, unit, W
import village
PAINTED, OUT = sys.argv[1:3]
SHEET, CRAFT = Image.open(f'{PAINTED}/kites/kites.png').convert('RGB'), Image.open(f'{PAINTED}/kites/craft.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
KITES = ['swallow', 'hawk', 'butterfly', 'goldfish', 'bat', 'eight']
CELLS = ['bench', 'splits', 'ribs', 'clouds', 'waves', 'line', 'sock', 'lacquer', 'porcelain', 'bolts', 'brass', 'gauge', 'scraps', 'primer', 'cashbox', 'coins']
TAU = math.tau


# ---- a painted shape, out of its grey ground ----
def cut(name):
    """its picture with the ground painted over in the colour of the nearest edge, and its outline as a few points, 0 to 1"""
    i = KITES.index(name); x, y = i % 3 * 512, i // 3 * 512; p = SHEET.crop((x, y, x + 512, y + 512)); small = p.resize((256, 256), Image.LANCZOS); mark = (255, 0, 255)
    for c in ((0, 0), (255, 0), (0, 255), (255, 255), (128, 0), (128, 255), (0, 128), (255, 128)):
        if max(abs(v - 125) for v in small.getpixel(c)) < 26: ImageDraw.floodfill(small, c, mark, thresh=46)
    solid = Image.new('L', (256, 256)); solid.putdata([0 if q == mark else 255 for q in small.get_flattened_data()]); solid = solid.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3)); px = solid.load(); seen = {}; best = []
    for sy in range(256):  # the largest piece only
        for sx in range(256):
            if not px[sx, sy] or (sx, sy) in seen: continue
            pile, piece = [(sx, sy)], []; seen[sx, sy] = 1
            while pile:
                a, b = pile.pop(); piece.append((a, b))
                for q in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if 0 <= q[0] < 256 and 0 <= q[1] < 256 and px[q] and q not in seen: seen[q] = 1; pile.append(q)
            if len(piece) > len(best): best = piece
    inside = set(best); edges = {}
    for a, b in inside:  # round it, the piece on the right hand
        for (dx, dy), e in (((0, -1), ((a, b), (a + 1, b))), ((1, 0), ((a + 1, b), (a + 1, b + 1))), ((0, 1), ((a + 1, b + 1), (a, b + 1))), ((-1, 0), ((a, b + 1), (a, b)))):
            if (a + dx, b + dy) not in inside: edges.setdefault(e[0], []).append(e[1])
    loops = []
    while edges:
        at = next(iter(edges)); loop = [at]
        while at in edges:
            to = edges[at].pop(); edges[at] or edges.pop(at); at = to
            if at == loop[0]: break
            loop.append(at)
        loops.append(loop)
    loop = max(loops, key=len)
    def thin(q, far):
        if len(q) < 3: return q
        (x0, y0), (x1, y1) = q[0], q[-1]; l = math.hypot(x1 - x0, y1 - y0) or 1; d = [abs((x1 - x0) * (y0 - b) - (x0 - a) * (y1 - y0)) / l for a, b in q]; k = max(range(len(q)), key=d.__getitem__)
        return [q[0], q[-1]] if d[k] < far else thin(q[:k + 1], far)[:-1] + thin(q[k:], far)
    half = len(loop) // 2; line = thin(loop[:half + 1], 1.7)[:-1] + thin(loop[half:] + loop[:1], 1.7)[:-1]
    ground = Image.new('L', (256, 256)); ImageDraw.Draw(ground).polygon(line, fill=255); full = ground.resize((512, 512)).filter(ImageFilter.MinFilter(5)); pic = p.copy(); known = full
    for _ in range(6): blur = Image.composite(pic, Image.new('RGB', (512, 512)), known).filter(ImageFilter.BoxBlur(4)); w = known.filter(ImageFilter.BoxBlur(4)); grown = known.filter(ImageFilter.MaxFilter(9)); out = Image.new('RGB', (512, 512)); out.putdata([tuple(min(255, v * 255 // max(1, k)) for v in c) for c, k in zip(blur.get_flattened_data(), w.get_flattened_data())]); pic = Image.composite(pic, Image.composite(out, pic, grown), known); known = grown
    return pic, [(a / 256, b / 256) for a, b in line]
SHAPES = {n: cut(n) for n in KITES}


def ears(P):
    """a flat shape in triangles"""
    area = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); q = list(range(len(P))); out = []
    if sum(area((0, 0), P[i], P[(i + 1) % len(P)]) for i in q) < 0: q.reverse()
    while len(q) > 3:
        best = None
        for i in range(len(q)):
            a, b, c = P[q[i - 1]], P[q[i]], P[q[(i + 1) % len(q)]]; s = area(a, b, c)
            if s <= 1e-9 or any(area(a, b, P[k]) >= 0 and area(b, c, P[k]) >= 0 and area(c, a, P[k]) >= 0 for k in q if P[k] not in (a, b, c)): continue
            long = max(math.dist(a, b), math.dist(b, c), math.dist(c, a)); score = s / long ** 2
            if best is None or score > best[0]: best = (score, i)
        i = best[1] if best else 0; out.append((q[i - 1], q[i], q[(i + 1) % len(q)])); q.pop(i)
    return out + [tuple(q)]


class Kites(Bunk):
    def save(self, path):
        own = {'k_' + m: cell(CRAFT, CELLS, m) if m in CELLS else SHAPES[m][0] for m in self.parts if m in CELLS or m in SHAPES}
        self.parts = {('k_' + m if m in CELLS or m in SHAPES else m): q for m, q in self.parts.items()}; self.pictures = {}; self.save_with(path, own)


def kite(m, name, at, s, turn=0, lean=0, bow=.12):
    """`s` metres its picture is wide; bowed back at its wings; its middle at `at`; ribs of bamboo on its back"""
    line = SHAPES[name][1]; c, q = math.cos(turn), math.sin(turn); y0 = (min(p[1] for p in line) + max(p[1] for p in line)) / 2
    def P(u, v, off=0): x, y = (u - .5) * s, (y0 - v) * s; z = -bow * (x / s * 2) ** 2 * s + y * math.sin(lean) + off; return (at[0] + x * c - y * q, at[1] + x * q + y * c, at[2] + z)
    pts = [P(*p) for p in line]
    for a, b, d in ears(line): t = (pts[a], pts[d], pts[b]); f = unit(cross(sub(t[1], t[0]), sub(t[2], t[0]))); f = f if f[2] > 0 else by(f, -1); u = [line[k] for k in (a, d, b)]; m.quad(name, t[0], t[1], t[2], t[2], (u[0], u[1], u[2], u[2]), (1.05, 1.05, 1.05), [f] * 4)
    m.tube('splits', [P(.5, min(p[1] for p in line if abs(p[0] - .5) < .2) + .02, -.012), P(.5, y0, -.012), P(.5, max(p[1] for p in line if abs(p[0] - .5) < (.05 if name in ('butterfly', 'swallow') else .2)) - .04, -.012)], .006, 4, .4); m.tube('splits', [P(u, y0 - .08, -.014) for u in (.14, .32, .5, .68, .86)], .005, 4, .4)
def tail(m, at, long, mat, sway=.1, wide=.06, seed=1):
    r = random.Random(seed); n = 7; p = r.uniform(0, 6); f = lambda t: (at[0] + sway * math.sin(t * 4 + p) * t, at[1] - long * t, at[2] + .05 * math.sin(t * 6 + p))
    for i in range(n): a, b = f(i / n), f((i + 1) / n); w = wide * (1 - .4 * i / n) / 2; m.quad(mat, (b[0] - w, b[1], b[2]), (b[0] + w, b[1], b[2]), (a[0] + w, a[1], a[2]), (a[0] - w, a[1], a[2]), ((.1, .2), (.4, .2), (.4, .5), (.1, .5)) if i % 2 else ((.1, .5), (.4, .5), (.4, .2), (.1, .2)))
def one(name, s, tails=()):
    def make(m): kite(m, name, (0, s * .45, 0), s); [tail(m, (x * s, y * s, -.02), l, mat, seed=i + 3) for i, (x, y, l, mat) in enumerate(tails)]
    make.__name__ = 'kite_' + name; return make
ONES = [one('swallow', 1.1), one('hawk', 1.3), one('butterfly', 1.1, ((-.32, .05, .9, 'waves'), (.32, .05, .9, 'waves'))), one('goldfish', 1.0), one('bat', 1.2, ((0, .1, 1.1, 'clouds'),)), one('eight', 1.0, ((-.12, .02, 1.0, 'clouds'), (.12, .02, 1.1, 'waves')))]
def bamboo(m, a, b, r=.026): m.tube('bamboo', [a, by(add(a, b), .5), b], r, 7, .9, ends=True)
def kite_rack(m):
    """a bamboo frame, 2.4 wide, 2.1 high, with five finished kites on it and two folded at its foot"""
    for s in (-1, 1): bamboo(m, (s * 1.14, 0, .2), (s * 1.1, 2.1, 0)); bamboo(m, (s * 1.14, 0, -.28), (s * 1.1, 1.85, -.02), .02); bamboo(m, (s * 1.13, .3, .19), (s * 1.13, .3, -.24), .016)
    for y, z in ((2.02, .01), (1.12, .1), (.3, .17)): bamboo(m, (-1.2, y, z), (1.2, y, z), .021)
    for n, x, y, z, s, t in (('hawk', -.62, 1.58, .07, 1.05, .04), ('butterfly', .52, 1.6, .08, .98, -.05), ('goldfish', -.78, .72, .19, .72, -.08), ('eight', .02, .72, .2, .72, .1), ('bat', .78, .74, .2, .8, .03)): kite(m, n, (x, y, z), s, t, -.06, .06); m.tube('rope', [(x, y + s * .3, z - .02), (x + .02, y + s * .42, z - .05)], .006, 4, .2)
    m.slab('splits', (-.5, .02, -.2), (.55, .07, -.08)); m.quad('clouds', (.2, .02, -.05), (.62, .02, -.02), (.66, .42, -.18), (.24, .42, -.2)); m.quad('waves', (-.62, .02, -.02), (-.2, .02, -.05), (-.24, .36, -.2), (-.66, .36, -.18))
def line_reel(m):
    """a wheel of wound line, .9 across, on a stand with a crank and a brake, 1.25 high; the line runs up and ends"""
    R, y = .42, .72
    for s in (-1, 1):
        x = s * .16; m.turned('lacquer', (x, y, 0), [(R - .05, -.014), (R, -.014), (R, .014), (R - .05, .014), (R - .05, -.014)], 18, 'x', rep=4); [m.stick('lacquer', (x, y, 0), (x, y + math.cos(a) * R * .94, math.sin(a) * R * .94), .035, .022, (1, 0, 0), skip='ab') for a in [i / 6 * TAU for i in range(6)]]
        for t in (-1, 1): m.stick('bench', (s * .24, 0, t * .36), (s * .22, y + .04, t * .02), .06, .045, (0, 0, 1), (.9, .9, .9))
        m.stick('bench', (s * .24, .14, -.34), (s * .24, .14, .34), .05, .035, (0, 1, 0), (.85, .85, .85)); m.turned('brass', (s * .225, y, 0), [(0, -.03), (.045, -.03), (.045, .03), (0, .03)], 9, 'x')
    m.turned('line', (0, y, 0), [(R * .5, -.145), (R * .8, -.13), (R * .84, 0), (R * .8, .13), (R * .5, .145)], 18, 'x', rep=3, tint=(1.05, 1.02, .95)); m.stick('bench', (-.3, .1, .3), (.3, .1, .3), .05, .05); m.stick('bench', (-.3, .1, -.3), (.3, .1, -.3), .05, .05)
    m.tube('brass', [(.25, y, 0), (.33, y, 0), (.33, y - .2, .06), (.42, y - .2, .06)], .014, 6, .3, ends=True); m.turned('bench', (.42, y - .2, .06), [(0, -.01), (.022, -.01), (.026, .05), (.02, .11), (0, .11)], 8, 'x', (1.2, 1.1, 1)); m.tube('line', [(.04, y + R * .8, .05), (.02, 1.25, .5)], .004, 4, .3)
def whirl_pole(m):
    """a bamboo pole 2.2 high in a tin of stones; two `whirl-wheel`s belong on it, at WHIRLS"""
    bamboo(m, (0, .05, 0), (0, 2.2, 0), .022); m.turned('primer', (0, 0, 0), [(0, 0), (.15, 0), (.15, .3), (.155, .31), (.14, .31), (.14, .26), (0, .27)], 12); m.stick('splits', (0, 1.55, .0), (0, 1.55, .11), .02, .02); m.stick('splits', (0, 2.12, 0), (0, 2.12, .11), .02, .02); r = random.Random(4); [m.pillow('stone', (r.uniform(-.07, .07), .25, r.uniform(-.07, .07)), (.1, .08, .09), 2) for _ in range(4)]
def whirl_wheel(m):
    """a paper windmill, .62 across, eight sails about its middle; turn it about z"""
    for i in range(8):
        a = i / 8 * TAU; u = lambda r, e, z: (math.cos(a + e) * r, math.sin(a + e) * r, z); mat = ('clouds', 'waves', 'ribs', 'sock')[i % 4]; q = (u(.02, 0, 0), u(.31, 0, 0), u(.29, .34, .05), u(.13, .62, .075)); f = unit(cross(sub(q[1], q[0]), sub(q[2], q[0]))); m.quad(mat, *q, ((.1, .9), (.9, .9), (.9, .5), (.3, .3)), (1.1, 1.1, 1.1), [f] * 4)
    m.turned('brass', (0, 0, -.01), [(.03, 0), (.03, .03), (.015, .045), (0, .045)], 8, 'z')


# ---- the gang on the stair ----
def toll_table(m):
    """a red lacquered table with an open cash box, strings and heaps of coins, tally sticks and a pot of tea, 1.3 x .65, .78 high"""
    H = .76; m.stick('lacquer', (-.65, H, 0), (.65, H, 0), .65, .04, (0, 0, 1)); m.stick('lacquer', (-.58, H - .08, .28), (.58, H - .08, .28), .1, .02, (0, 1, 0), (.85, .85, .85)); m.stick('lacquer', (-.58, H - .08, -.28), (.58, H - .08, -.28), .1, .02, (0, 1, 0), (.85, .85, .85))
    for x in (-.59, .59): [m.stick('lacquer', (x, 0, z), (x, H - .02, z), .05, .05, tint=(.85, .85, .85)) for z in (-.28, .28)]; m.stick('lacquer', (x, .16, -.28), (x, .16, .28), .04, .03, (0, 1, 0), (.8, .8, .8))
    y = H + .02; lo, hi = (-.5, y, -.2), (-.16, y + .14, .06); m.outside('cashbox', lo, hi, 'xXzZ', uv=((.05, .98), (.95, .98), (.95, .22), (.05, .22))); m.quad('coins', (-.49, y + .1, .05), (-.17, y + .1, .05), (-.17, y + .115, -.19), (-.49, y + .115, -.19), tint=(1.25, 1.1, .85)); m.quad('cashbox', (-.5, y + .14, -.2), (-.16, y + .14, -.2), (-.16, y + .35, -.29), (-.5, y + .35, -.29), ((.05, .18), (.95, .18), (.95, .02), (.05, .02)), (.6, .6, .6)); m.quad('cashbox', (-.16, y + .14, -.215), (-.5, y + .14, -.215), (-.5, y + .35, -.305), (-.16, y + .35, -.305), ((.05, .95), (.95, .95), (.95, .25), (.05, .25)))
    m.turned('coins', (.06, y, .1), [(.13, 0), (.09, .035), (.03, .055), (0, .058)], 10, rep=2, tint=(1.25, 1.1, .85)); [m.turned('brass', (.24 + i * .05, y, .17 - .02 * i), [(.018, 0), (.018, .03 + .014 * i), (0, .031 + .014 * i)], 8, tint=(1.1, .9, .6)) for i in range(4)]; [m.stick('splits', (.3 + i * .025, y + .008, -.2 + i * .012), (.34 + i * .02, y + .008 + .006 * (i % 2), .02), .016, .008) for i in range(6)]
    m.turned('porcelain', (.52, y, -.02), [(.04, 0), (.075, .05), (.07, .1), (.035, .13), (.02, .15), (0, .152)], 11); m.tube('porcelain', smooth([(.585, y + .05, -.02), (.63, y + .08, -.02), (.645, y + .125, -.02)], 1), lambda t: .013 - .005 * t, 5, .2); m.tube('brass', smooth([(.49, y + .12, -.02), (.5, y + .21, -.02), (.55, y + .21, -.02), (.56, y + .12, -.02)], 1), .006, 4, .2); m.turned('porcelain', (.44, y, .16), [(.02, 0), (.032, .04), (.027, .04), (0, .01)], 9)
    m.quad('ribs', (-.1, y + .003, -.05), (.18, y + .003, -.1), (.13, y + .003, -.27), (-.13, y + .003, -.24), tint=(1.05, 1, .9))


# ---- a wind engine's foot ----
def engine_foot(m):
    """a bolted shoe round a leg .8 thick, 1.5 square, .7 high, hollow in its middle: set it over the leg's foot"""
    B, I = .75, .43; m.outside('primer', (-B, 0, -B), (B, .07, B), 'xXzZ', (.7, .7, .7))
    for x0, x1, z0, z1 in ((-B, B, I, B), (-B, B, -B, -I), (-B, -I, -I, I), (I, B, -I, I)): m.quad('primer', (x0, .07, z1), (x1, .07, z1), (x1, .07, z0), (x0, .07, z0), ((.02, .02 + .6 * (z1 - z0)), (.02 + .6 * (x1 - x0), .02 + .6 * (z1 - z0)), (.02 + .6 * (x1 - x0), .02), (.02, .02)), (.85, .8, .8))
    for k in range(4):
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][k]; p = lambda x, y, z: (x * c + z * s, y, z * c - x * s); m.quad('bolts', p(-.45, .07, .47), p(.45, .07, .47), p(.45, .7, .44), p(-.45, .7, .44), tint=(1.05, .62, .5)); m.quad('primer', p(-.45, .7, .44), p(.45, .7, .44), p(.43, .7, .4), p(-.43, .7, .4), tint=(.9, .9, .9))
        for x in (-.32, 0, .32): m.quad('primer', p(x, .07, .72), p(x, .07, .46), p(x, .6, .45), p(x, .16, .7), tint=(.9, .85, .85), n=[p(1, 0, 0)] * 4)
        for x in (-.62, -.16, .16, .62): m.turned('bolts', p(x, .07, .62), [(.05, 0), (.05, .03), (.03, .035), (.03, .075), (0, .08)], 6, tint=(.6, .6, .6))
def gauge_stand(m):
    """two gauges and three levers on an iron stand, .9 wide, 1.4 high, a pipe going down at its side"""
    m.slab('bolts', (-.45, 0, -.16), (.45, .1, .2), tint=(.7, .7, .7)); m.outside('primer', (-.4, .1, -.12), (.4, .85, .14), 'xXzZ', (.95, .9, .9)); m.outside('bolts', (-.42, .85, -.14), (.42, 1.38, .06), 'xXzZY', (.95, .95, .95))
    for x, r in ((-.19, .17), (.2, .14)): y = 1.13; m.turned('brass', (x, y, .06), [(r * 1.12, 0), (r * 1.12, .04), (r, .05), (r * .97, .03)], 16, 'z'); a = [i / 8 * TAU for i in range(9)]; [m.quad('gauge', (x, y, .092), *[(x + math.cos(e) * r, y + math.sin(e) * r, .092) for e in (a[i], (a[i] + a[i + 1]) / 2, a[i + 1])], ((.5, .5), *[(.5 + math.cos(e) * .43, .5 - math.sin(e) * .43) for e in (a[i], (a[i] + a[i + 1]) / 2, a[i + 1])]), n=[(0, 0, 1)] * 4) for i in range(8)]
    for x, t in ((-.24, .35), (0, -.1), (.24, .55)): m.slab('bolts', (x - .05, .8, .1), (x + .05, .9, .24), tint=(.5, .5, .5)); d = (0, math.cos(t), math.sin(t)); o = (x, .86, .17); m.stick('brass', o, add(o, by(d, .36)), .026, .014, (1, 0, 0)); m.turned('lacquer', add(o, by(d, .34)), [(0, 0), (.026, .015), (.03, .05), (.018, .08), (0, .085)], 8)
    m.tube('primer', smooth([(.44, 1.2, -.04), (.56, 1.2, -.04), (.56, 1.05, -.04), (.56, .05, -.04)], 2), .035, 7, .8, (.8, .8, .8), ends=True); m.turned('brass', (.56, .55, -.04), [(.045, -.05), (.06, -.02), (.06, .02), (.045, .05)], 8)


THINGS = ONES + [kite_rack, line_reel, whirl_pole, whirl_wheel, toll_table, engine_foot, gauge_stand]
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in THINGS:
        m = Kites(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); Q = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:16}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)), [round((max(p[k] for p in Q) + min(p[k] for p in Q)) / 2 if k != 1 else min(p[1] for p in Q), 3) for k in range(3)])
