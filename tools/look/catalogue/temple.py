"""What Temple Street makes and burns: incense coils, sticks and the coil maker's bench, paper offerings on bamboo frames, the gold beater's block,
candles, ash and the burner, the wall of small stone doors. All of it wears one painted sheet of sixteen surfaces, and a few of the village's.

  python3 -I tools/look/catalogue/temple.py <painted> <out>    then make.mjs with temple-street.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import village
from village import Village, add, by, cross, sub, unit, W
PAINTED, OUT = sys.argv[1:3]
SHEET = Image.open(f'{PAINTED}/temple/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
CELLS = ['paste', 'dough', 'sticks', 'ash', 'strips', 'paper', 'clouds', 'gold', 'camphor', 'dark', 'iron', 'granite', 'wax', 'mums', 'soot', 'printed']
village.ACROSS.add('strips')
UP = ((0, 1), (1, 1), (1, 0), (0, 0))
circle = lambda n: [(math.cos(i / n * math.tau), math.sin(i / n * math.tau)) for i in range(n)]


class Temple(Village):
    def save(self, path):
        for m in self.parts:
            if m in CELLS: i = CELLS.index(m); x, y = i % 4 * 256, i // 4 * 256; self.pictures['t_' + m] = SHEET.crop((x + 6, y + 6, x + 250, y + 250)).resize((256, 256), Image.LANCZOS)
        self.parts = {('t_' + m if m in CELLS else m): q for m, q in self.parts.items()}; own = self.pictures; self.pictures = {}
        super().save_with(path, own)

    def panel(self, m, a, b, c, d, uv=UP, tint=W, back=.6):
        """thin paper or cloth: seen from both sides"""
        n = by(unit(cross(sub(b, a), sub(d if d != a else c, a))), -.003); self.quad(m, a, b, c, d, uv, tint); self.quad(m, *[add(q, n) for q in (b, a, d, c)], (uv[1], uv[0], uv[3], uv[2]), by(tint, back))


# ---- incense coils: from their top, a cone ----
def spiral(R, H, turns, seg, to=1.0, hook=.1):
    """a line of points from the top out and down; `to` is how much of its way is left when it has burnt from its outer end"""
    n = round(turns * seg * math.sqrt(to)); out = []
    for i in range(n + 1): t = i / n * math.sqrt(to); a = t * turns * math.tau; r = .012 + (R - .012) * t; out.append((math.cos(a) * r, -hook - (H - hook) * t ** .9, math.sin(a) * r))
    return out
def coil(m, R, H, turns, r, sides, seg, to=1.0):
    p = spiral(R, H, turns, seg, to); burnt = 2 if to < 1 else 1; m.tube('paste', p[:-burnt], r, sides, .5, ends=True); m.tube('ash', p[-burnt - 1:], lambda t: r * (1 - .25 * t), sides, .3, ends=True)
    h = .1; m.tube('rust', [(0, -h - r, 0), (0, -.03, 0), (.014, -.012, 0), (.006, 0, 0), (-.012, -.01, 0)], .0035 if R < .4 else .006, 4)
    # a blank prayer slip, hung in the middle; three threads keep the turns apart
    w, a, b = R * .13, -h - H * .12, -h - H * .42; m.panel('clouds', (-w, b, 0), (w, b, 0), (w, a, 0), (-w, a, 0), ((.1, .98), (.6, .98), (.6, .02), (.1, .02)), (1, 1, 1), .9); m.tube('fibre', [(0, -h, 0), (0, a, 0)], .003, 3)
    for k in range(3):
        q = [p[i] for i in range(len(p)) if (i - round(k * seg / 3)) % seg == 0]
        if len(q) > 1: m.tube('fibre', [(0, -h * .8, 0)] + q, .0022 if R < .4 else .004, 3)
    return p[-1]
SMALL, LARGE = (.21, .6, 11, .0062, 6, 22), (.55, 1.6, 9, .0165, 5, 16)
def coil_small(m): return coil(m, *SMALL)
def coil_small_half(m): return coil(m, *SMALL, .5)
def coil_large(m): return coil(m, *LARGE)
def coil_large_half(m): return coil(m, *LARGE, .5)
def banded(turns):
    im = Image.new('RGB', (256, 256)); base = SHEET.crop((6, 6, 250, 250)).resize((256, 256))
    for y in range(256):
        t = (y / 256 * turns) % 1; k = 0 if t > .56 else math.sin(t / .56 * math.pi) ** .5
        for x in range(256): c = base.getpixel((x, y)); im.putpixel((x, y), tuple(int(v * (.13 + .87 * k)) for v in c))
    return im
def cone(m, R, H, to=1.0):
    """for hundreds of them: two rings of an open cone, seen from inside too, its turns painted on"""
    m.pictures['turns'] = banded(8 if to == 1 else 6); s = math.sqrt(to); line = [(.012, -.1), (R * s * .5, -.1 - (H - .1) * (s * .5) ** .9), (R * s, -.1 - (H - .1) * s ** .9)]; n = 6; C = circle(n)
    for (r0, y0), (r1, y1), v0, v1, k in ((line[0], line[1], .02, .5, 0), (line[1], line[2], .5, .98, 1)):
        for i in range(n):
            (a, b), (c, d) = C[i], C[(i + 1) % n]; q = [(a * r1, y1, b * r1), (c * r1, y1, d * r1), (c * r0, y0, d * r0), (a * r0, y0, b * r0)]; u = ((.02, v1), (.98, v1), (.98, v0), (.02, v0)); q = [q[1], q[0], q[3], q[2]]
            if k: m.quad('turns', *q, u)
            m.quad('turns', q[1], q[0], q[3], q[2], u, (.75, .7, .66)) if k else None
    m.quad('turns', (-.012, -.12, 0), (.012, -.12, 0), (0, 0, 0), (0, 0, 0), ((.4, .1), (.6, .1), (.5, .02), (.5, .02)))  # its thread: so it hangs from the same point as the near one
    # the narrow top half is one round of triangles, seen from outside only
    (r, y), t = line[1], line[0][1]
    for i in range(n): (a, b), (c, d) = C[i], C[(i + 1) % n]; m.quad('turns', (c * r, y, d * r), (a * r, y, b * r), (0, t, 0), (0, t, 0), ((.02, .5), (.98, .5), (.5, .02), (.5, .02)))
def coil_large_far(m): cone(m, .55, 1.6)
def coil_large_half_far(m): cone(m, .55, 1.6, .5)
def tip(m, r, l): m.turned('ember', (0, 0, 0), [(r * .9, -l), (r * 1.06, -l * .4), (r, l * .5), (0, l * 1.1)], 7, 'x', tint=(1, .3, .06))
def coil_tip(m): tip(m, .0165, .035)
def coil_tip_small(m): tip(m, .0066, .014)


# ---- the coil maker ----
def flat_coil(m, c, R, r, turns, seg, sides=5, mat='dough', start=.02):
    n = turns * seg; m.tube(mat, [add(c, (math.cos(i / seg * math.tau) * (start + (R - start) * i / n), r, math.sin(i / seg * math.tau) * (start + (R - start) * i / n))) for i in range(n + 1)], r, sides, .4, ends=True)
def coil_tray(m):
    """a fresh coil laid flat to dry on a round tray of split bamboo, .62 across"""
    m.turned('weave', (0, 0, 0), [(.29, 0), (.31, .012), (.31, .03), (.29, .032), (.285, .014)], 20, rep=4); m.turned('strips', (0, 0, 0), [(.288, .014), (0, .014)], 20, rep=3); flat_coil(m, (0, .014, 0), .27, .0085, 9, 20)
def coil_bench(m):
    """the coil maker's bench, 1.7 by .75 by .8 m: dough, a rolled strand, a half-laid coil, a bowl of powder"""
    for z in (-.25, 0, .25): m.stick('dark', (-.85, .755, z), (.85, .755, z), .248, .05, (0, 0, 1))
    for x in (-.74, .74):
        for z in (-.3, .3): m.stick('dark', (x, 0, z), (x, .73, z), .075, .075, skip='ab')
        m.stick('dark', (x, .66, -.3), (x, .66, .3), .05, .1); m.stick('dark', (x, .2, -.3), (x, .2, .3), .05, .06)
    m.stick('dark', (-.74, .2, 0), (.74, .2, 0), .05, .06, (0, 0, 1)); m.stick('dark', (-.74, .68, .3), (.74, .68, .3), .05, .09, (0, 0, 1))
    m.turned('camphor', (.08, .78, 0), [(.3, 0), (.3, .018), (0, .018)], 20, rep=1.5); flat_coil(m, (.08, .798, 0), .2, .0085, 6, 18)
    e = (.28, .8065, 0); m.tube('dough', [e, (.29, .806, .06), (.3, .806, .16), (.36, .79, .26), (.52, .789, .29), (.68, .789, .27), (.76, .789, .2)], .0085, 5, .4, ends=True)
    m.pillow('dough', (-.52, .78, -.12), (.36, .19, .3), 5, 2.6, rep=1); m.pillow('dough', (-.4, .78, .17), (.13, .08, .11), 3, 2.4, rep=.6)
    m.turned('bone', (-.7, .78, .2), [(.05, 0), (.1, .06), (.11, .075), (.1, .073), (.05, .035), (0, .03)], 12); m.turned('paste', (-.7, .78, .2), [(.095, .066), (.05, .085), (0, .095)], 12, v=(.2, .6))
    m.stick('camphor', (.5, .795, -.24), (.76, .795, -.16), .05, .02, (0, 0, 1)); m.tube('camphor', [(.42, .805, -.05), (.74, .805, .06)], .022, 8, .4, ends=True)
    m.quad('ash', (-.3, .7815, .33), (.1, .7815, .36), (.02, .7815, .22), (-.24, .7815, .2), tint=(1.1, .85, .55))
def stick_bundle(m):
    """sticks tied at their feet and spread to dry like a flower, .55 across and .42 high"""
    n = 16; C = circle(n); line = [(.075, 0), (.052, .07), (.09, .19), (.265, .4)]; T = [.98, .84, .6, .03]
    for j in range(3):
        for i in range(n):
            (a, b), (c, d) = C[i], C[(i + 1) % n]; (r0, y0), (r1, y1) = line[j], line[j + 1]; k = (.02, .5, .98)[i % 2:i % 2 + 2]; q = [(c * r0, y0, d * r0), (a * r0, y0, b * r0), (a * r1, y1, b * r1), (c * r1, y1, d * r1)]; m.quad('sticks', *q, ((k[0], T[j]), (k[1], T[j]), (k[1], T[j + 1]), (k[0], T[j + 1])))
    for i in range(n): (a, b), (c, d) = C[i], C[(i + 1) % n]; m.quad('paste', (a * .265, .4, b * .265), (0, .33, 0), (0, .33, 0), (c * .265, .4, d * .265), ((0, 0), (.5, .5), (.5, .5), (1, 0)), (.8, .8, .8))
    r = random.Random(5)
    for i in range(26): a = r.uniform(0, math.tau); q = r.uniform(.1, .27); y = .335 + q * .25; c, s = math.cos(a), math.sin(a); m.tube('paste', [(c * q * .7, y - .08, s * q * .7), (c * (q + .03), y + r.uniform(.04, .08), s * (q + .03))], .0035, 3)
    m.tube('fibre', [(x * .058, .07, z * .058) for x, z in circle(10)], .008, 4, closed=True)
def stick_rack(m):
    """a rack of four trays with sticks laid out to dry, 1.5 by .5 by 1.75 m"""
    for x in (-.73, .73):
        for z in (-.22, .22): m.tube('bamboo', [(x, 0, z), (x * .985, 1.75, z * .8)], .024, 6, .9, ends=True, row=2)
        m.tube('bamboo', [(x, .16, -.24), (x, .16, .24)], .016, 5, .9)
    m.tube('bamboo', [(-.73, .16, -.22), (.73, 1.6, -.19)], .014, 5, .9)
    for j, y in enumerate((.36, .74, 1.12, 1.5)):
        for z in (-.21, .21): m.tube('bamboo', [(-.78, y, z), (.78, y, z)], .02, 6, .9, ends=True, row=j)
        m.slab('strips', (-.7, y + .02, -.21), (.7, y + .032, .21))
        for i in range(4):
            x = -.52 + i * .345
            if (i, j) == (2, 1): continue
            t = .9 + .1 * ((i * 3 + j) % 3); m.quad('sticks', (x - .15, y + .05, .23), (x + .15, y + .05, .23), (x + .15, y + .05, -.2), (x - .15, y + .05, -.2), tint=(t, t, t)); m.quad('sticks', (x - .15, y + .032, .23), (x + .15, y + .032, .23), (x + .15, y + .05, .23), (x - .15, y + .05, .23), ((.02, .98), (.98, .98), (.98, .94), (.02, .94)), (.8, .8, .8))
            for s in (-1, 1): q = [(x + s * .15, y + .032, .23 * s), (x + s * .15, y + .032, -.2 if s > 0 else .23), (x + s * .15, y + .05, -.2 if s > 0 else .23), (x + s * .15, y + .05, .23 if s > 0 else -.2)]; q[0] = (q[0][0], q[0][1], .23 if s > 0 else -.2); m.quad('sticks', *q, ((.9, .98), (.9, .1), (.95, .1), (.95, .98)), (.7, .7, .7))



def wood_shavings(m):
    """a heap of curled shavings from the plane, .8 across and .16 high"""
    r = random.Random(21); m.turned('fibre', (0, 0, 0), [(.33, 0), (.22, .045), (.1, .085), (0, .1)], 11, rep=3, tint=(1.0, .92, .84))
    for i in range(46):
        a, q = i * 2.4, .37 * math.sqrt((i + .5) / 46); at = (math.cos(a) * q, .1 * (1 - q / .4) + r.uniform(.014, .03), math.sin(a) * q); d = r.uniform(0, math.tau); R, w, turn = r.uniform(.016, .034), r.uniform(.022, .045), r.uniform(3.2, 5.6); ax = (math.cos(d), 0, math.sin(d)); o = (-math.sin(d), 0, math.cos(d)); n = 6; k = r.uniform(.85, 1.15)
        P = [add(at, by(o, math.cos(e) * R * (1 - .3 * j / n)), (0, math.sin(e) * R * (1 - .3 * j / n) + R * .5, 0), by(ax, j * .004)) for j, e in enumerate([turn * j / n - .8 for j in range(n + 1)])]
        for j in range(n): u = ((.05, .9 - j * .12), (.3, .9 - j * .12), (.3, .8 - j * .12), (.05, .8 - j * .12)); m.panel('camphor', add(P[j], by(ax, -w / 2)), add(P[j], by(ax, w / 2)), add(P[j + 1], by(ax, w / 2)), add(P[j + 1], by(ax, -w / 2)), u, (k, k * .97, k * .9), .8)


# ---- paper offerings ----
def bones(m, pairs, r=.007): [m.tube('strips', [a, b], r, 4, .5, ends=False, tint=(1.05, 1, .9)) for a, b in pairs]
HX, HZ, H0, H1 = .45, .3, .62, .98
def house_frame(m, r=.007):
    """the bare frame of a paper house: two storeys and a roof, .95 by .65 by 1 m"""
    P = []
    for x in (-HX, -.15, .15, HX): P += [((x, 0, z), (x, H0, z)) for z in (-HZ, HZ)]
    for y in (.012, .31, H0): P += [((-HX, y, z), (HX, y, z)) for z in (-HZ, HZ)] + [((x, y, -HZ), (x, y, HZ)) for x in (-HX, HX)]
    P += [((x, H0, s * (HZ + .06)), (x, H1, 0)) for x in (-HX - .05, -.17, .17, HX + .05) for s in (-1, 1)] + [((-HX - .05, H1, 0), (HX + .05, H1, 0))] + [((-HX - .05, H0, s * (HZ + .06)), (HX + .05, H0, s * (HZ + .06))) for s in (-1, 1)]
    P += [((-HX, .02, HZ), (-.15, .3, HZ)), ((HX, .02, HZ), (.15, .3, HZ)), ((-HX, .02, -HZ), (-HX, .3, HZ)), ((HX, .32, -HZ), (HX, .61, HZ))]; bones(m, P, r)
def offering_frame(m): house_frame(m)
def offering_half(m):
    """the same, half pasted: two walls white, one slope of its roof red, one sheet still hanging loose"""
    house_frame(m, .006); e = .008; p = lambda mat, x0, x1, y0, y1, uv=UP: m.panel(mat, (x0, y0, HZ + e), (x1, y0, HZ + e), (x1, y1, HZ + e), (x0, y1, HZ + e), uv)
    p('paper', -HX, -.15, .01, .31); p('paper', -.15, .15, .31, H0); p('paper', -HX, -.15, .31, H0, ((1, 1), (0, 1), (0, 0), (1, 0))); m.panel('paper', (-HX - e, .01, -HZ), (-HX - e, .01, HZ), (-HX - e, H0, HZ), (-HX - e, H0, -HZ))
    for i in range(2): a, b = -HX - .06 + i * .34, -HX - .06 + (i + 1) * .34; m.panel('clouds', (a, H0 + .005, HZ + .07), (b, H0 + .005, HZ + .07), (b, H1 + .008, 0), (a, H1 + .008, 0), UP if i % 2 else ((1, 1), (0, 1), (0, 0), (1, 0)))
    f = lambda t: (.31 + .02 * math.sin(t * 5), H0 - t * .34, HZ + .02 + .05 * math.sin(t * 2.6)); [m.panel('paper', add(f(b), (0, 0, 0)), add(f(b), (.15, .01, .01)), add(f(a), (.13, 0, 0)), f(a), ((0, b), (.5, b), (.5, a), (0, a))) for a, b in ((0, .33), (.33, .66), (.66, 1))]
    for x in (-.3, 0): m.panel('gold', (x - .05, .4, HZ + e * 2), (x + .05, .4, HZ + e * 2), (x + .05, .54, HZ + e * 2), (x - .05, .54, HZ + e * 2))
def offering_house(m):
    """finished: white walls, red roof, gold edges, a door that stands open on red"""
    X, Z, e = HX, HZ, .004
    for s in (-1, 1):
        for y0, y1 in ((0, .31), (.31, H0)):
            for i in range(3): a, b = -X + i * .3, -X + (i + 1) * .3; q = [(a, y0, Z), (b, y0, Z), (b, y1, Z), (a, y1, Z)] if s > 0 else [(b, y0, -Z), (a, y0, -Z), (a, y1, -Z), (b, y1, -Z)]; m.quad('paper', *q)
        q = [(s * X, 0, s * Z), (s * X, 0, -s * Z), (s * X, H0, -s * Z), (s * X, H0, s * Z)]; m.quad('paper', *q); m.quad('paper', (s * X, H0, s * Z), (s * X, H0, -s * Z), (s * X, H1 - .04, 0), (s * X, H1 - .04, 0), ((0, 1), (1, 1), (.5, 0), (.5, 0)))
        for i in range(3): a, b = -X - .06 + i * .34, -X - .06 + (i + 1) * .34; q = [(a, H0 - .03, Z + .09), (b, H0 - .03, Z + .09), (b, H1, 0), (a, H1, 0)] if s > 0 else [(b, H0 - .03, -Z - .09), (a, H0 - .03, -Z - .09), (a, H1, 0), (b, H1, 0)]; m.panel('clouds', *q, back=.5)
        m.stick('gold', (-X - .07, H0 - .035, s * (Z + .09)), (X + .07, H0 - .035, s * (Z + .09)), .02, .035, (0, 0, 1)); m.stick('gold', (s * (X + .06), H0 - .03, Z + .09), (s * (X + .06), H1 + .005, 0), .02, .025, (1, 0, 0)); m.stick('gold', (s * (X + .06), H0 - .03, -Z - .09), (s * (X + .06), H1 + .005, 0), .02, .025, (1, 0, 0))
    m.stick('gold', (-X - .1, H1 + .02, 0), (X + .1, H1 + .02, 0), .04, .05, (0, 0, 1)); m.slab('gold', (-X - .02, .3, Z), (X + .02, .325, Z + .06)); m.slab('dark', (-X - .04, -.0, -Z - .04), (X + .04, .015, Z + .1))
    m.quad('clouds', (-.09, .015, Z + e), (.09, .015, Z + e), (.09, .26, Z + e), (-.09, .26, Z + e), tint=(.35, .3, .3))
    for s in (-1, 1):
        a, b = (s * .09, .015, Z + .006), (s * .13, .015, Z + .09); a, b = (a, b) if s > 0 else (b, a); m.panel('clouds', a, b, add(b, (0, .245, 0)), add(a, (0, .245, 0)), back=.9); m.stick('clouds', (s * .2, .015, Z + .05), (s * .2, .3, Z + .05), .025, .025, skip='ab')
        for y in (.09, .4): x = s * .31; m.quad('gold', (x - .075, y, Z + e), (x + .075, y, Z + e), (x + .075, y + .14, Z + e), (x - .075, y + .14, Z + e)); m.quad('clouds', (x - .06, y + .014, Z + e * 1.6), (x + .06, y + .014, Z + e * 1.6), (x + .06, y + .126, Z + e * 1.6), (x - .06, y + .126, Z + e * 1.6), tint=(.5, .42, .4))
    m.quad('gold', (-.075, .4, Z + e), (.075, .4, Z + e), (.075, .54, Z + e), (-.075, .54, Z + e))
def offering_car(m):
    """a paper car, 1.25 by .5 by .48 m, boxy as a child draws one; it looks to +x"""
    side = [(-.6, .1), (.6, .1), (.62, .25), (.3, .29), (.17, .47), (-.3, .47), (-.44, .29), (-.62, .27)]; Z = .23
    body, cabin = [(-.6, .1), (.6, .1), (.62, .25), (.3, .29), (-.44, .29), (-.62, .27)], [(-.44, .29), (.3, .29), (.17, .47), (-.3, .47)]
    for s in (-1, 1):
        P = lambda x, y, w=Z: (x, y, s * w); o = lambda q: q if s > 0 else [q[1], q[0], q[3], q[2]]; uv = lambda q: [(.5 + x * .75, 1 - (y - .08) * 1.9) for x, y, _ in q]
        for a, b, c, d in ((body[0], (0, .1), (0, .29), body[5]), ((0, .1), body[1], body[2], body[3]), ((0, .1), body[3], (0, .29), (0, .29))): q = o([P(*a), P(*b), P(*c), P(*d)]); m.quad('printed', *q, uv(q))
        q = o([P(*body[5]), P(0, .29), P(*body[4]), P(*body[4])]); m.quad('printed', *q, uv(q)); q = o([P(*c, w) for c, w in zip(cabin, (Z, Z, Z - .03, Z - .03))]); m.quad('paper', *q, uv(q))
        for a, b in ((-.27, -.09), (-.05, .15)): q = o([P(a, .31, Z - .002), P(b, .31, Z - .002), P(b * .92, .445, Z - .024), P(a * .92, .445, Z - .024)]); m.quad('gold', *q, tint=(.62, .62, .66))
        for x in (-.36, .36): m.turned('paper', (x, .095, s * Z), [(0, s * .035), (.05, s * .035)][::-s], 10, 'z', tint=(.95, .9, .8)); m.turned('dark', (x, .095, s * Z), [(.05, s * .035), (.095, s * .035), (.095, -s * .03)][::s] if s > 0 else [(.095, .03), (.095, -.035), (.05, -.035)], 10, 'z', tint=(.45, .42, .42));
        m.stick('gold', (-.6, .2, s * (Z + .003)), (.61, .2, s * (Z + .003)), .02, .008, (0, 1, 0))
    line = [(.6, .1), (.62, .25), (.3, .29), (.17, .47), (-.3, .47), (-.44, .29), (-.62, .27), (-.6, .1)]; mats = ['printed', 'printed', 'gold', 'printed', 'gold', 'printed', 'printed']
    for (a, b), mat in zip(zip(line, line[1:]), mats): w0, w1 = (Z if a[1] < .4 else Z - .03), (Z if b[1] < .4 else Z - .03); m.quad(mat, (a[0], a[1], w0), (a[0], a[1], -w0), (b[0], b[1], -w1), (b[0], b[1], w1), tint=(.62, .62, .66) if mat == 'gold' else W)
    m.quad('dark', (-.6, .1, -Z), (.6, .1, -Z), (.6, .1, Z), (-.6, .1, Z), tint=(.4, .4, .4))
    for s in (-1, 1): m.turned('gold', (.612, .2, s * .16), [(.035, 0), (.03, .015), (0, .018)][::-1] if False else [(.035, 0), (.03, -.015), (0, -.018)][::-1], 8, 'x')
    m.slab('gold', (.6, .11, -.21), (.635, .14, .21)); m.slab('gold', (-.635, .11, -.21), (-.6, .14, .21))
def paper_robe(m):
    """a paper robe on a bamboo rod, 1.15 by 1.1 m, to hang on a line or a wall"""
    f = [(-.24, -1.08), (.24, -1.08), (.17, -.1), (-.17, -.1)]
    def cloth(z, k):
        for i in range(4):
            a, b = i / 4, (i + 1) / 4; x = lambda t, y: (-1 + 2 * t) * (.27 + (.17 - .27) * (y + 1.08) / .98); w = lambda t, y: z + .018 * math.sin(t * 9 + 1) * (-y); q = [(x(a, -1.08), -1.08, w(a, -1.08)), (x(b, -1.08), -1.08, w(b, -1.08)), (x(b, -.08), -.08, w(b, -.08)), (x(a, -.08), -.08, w(a, -.08))]
            u = ((FOLD2(a), .98), (FOLD2(b), .98), (FOLD2(b), .02), (FOLD2(a), .02)); m.quad('printed', *(q if k > 0 else [q[1], q[0], q[3], q[2]]), u, by(W, .9 + .15 * (i % 2)))
    FOLD2 = lambda t: .02 + .96 * abs(((t * 1.5) + 1) % 2 - 1); cloth(.03, 1); cloth(-.03, -1)
    for s in (-1, 1): m.panel('printed', *([(s * .17, -.42, .0), (s * .56, -.4, .0), (s * .56, -.075, .0), (s * .15, -.075, .0)] if s > 0 else [(s * .56, -.4, .0), (s * .17, -.42, .0), (s * .15, -.075, .0), (s * .56, -.075, .0)]), back=.9); a, b = sorted((s * .5, s * .565)); m.panel('gold', (a, -.4, .004), (b, -.4, .004), (b, -.075, .004), (a, -.075, .004), back=.9)
    m.panel('gold', (-.03, -1.08, .052), (.03, -1.08, .052), (.03, -.1, .036), (-.03, -.1, .036)); m.panel('gold', (-.265, -1.09, .05), (.265, -1.09, .05), (.26, -1.03, .05), (-.26, -1.03, .05)); m.tube('strips', [(-.6, -.07, 0), (.6, -.07, 0)], .009, 5, .5, ends=True); m.tube('fibre', [(-.3, -.07, 0), (0, 0, 0), (.3, -.07, 0)], .004, 3)
def lantern(m, mat, tint=W):
    line = [(.1, -.47), (.17, -.42), (.215, -.33), (.225, -.27), (.215, -.21), (.17, -.12), (.1, -.07)]; m.turned(mat, (0, 0, 0), line, 14, rep=3, tint=tint)
    for y in (-.485, -.075): m.turned('dark', (0, y, 0), [(0, 0), (.104, 0), (.104, .025), (0, .025)], 12)
    for x, z in circle(7): m.tube('strips', [(x * (r + .002), y, z * (r + .002)) for r, y in line[::2]], .003, 3)
    m.tube('rust', [(0, -.05, 0), (0, 0, 0)], .004, 4); m.turned('clouds', (0, 0, 0), [(.012, -.72), (.03, -.7), (.02, -.55), (.008, -.485)], 7, tint=(1, .8, .7))
def paper_lantern(m): lantern(m, 'clouds')
def paper_lantern_white(m): lantern(m, 'paper', (1, .98, .92))
def ingot(m, at, a, k=1.0):
    c, s = math.cos(a), math.sin(a); p = lambda x, y, z: add(at, ((x * c + z * s) * k, y * k, (z * c - x * s) * k)); L, w = .045, .022
    for q in ([(-L * .6, 0, w * .6), (L * .6, 0, w * .6), (L, .035, w), (-L, .035, w)], [(L * .6, 0, -w * .6), (-L * .6, 0, -w * .6), (-L, .035, -w), (L, .035, -w)], [(L * .6, 0, w * .6), (L * .6, 0, -w * .6), (L, .035, -w), (L, .035, w)], [(-L * .6, 0, -w * .6), (-L * .6, 0, w * .6), (-L, .035, w), (-L, .035, -w)], [(-L, .035, w), (0, .02, w * .9), (0, .02, -w * .9), (-L, .035, -w)], [(0, .02, w * .9), (L, .035, w), (L, .035, -w), (0, .02, -w * .9)]): m.quad('gold', *[p(*v) for v in q])
    m.quad('gold', p(-.018, .024, .014), p(.018, .024, .014), p(0, .042, 0), p(0, .042, 0)); m.quad('gold', p(.018, .024, -.014), p(-.018, .024, -.014), p(0, .042, 0), p(0, .042, 0))
def gold_basket(m):
    """folded gold in a flat basket, .55 across"""
    m.turned('weave', (0, 0, 0), [(.0, .004), (.2, 0), (.25, .05), (.275, .12), (.262, .12), (.235, .06), (0, .05)], 16, rep=4); r = random.Random(7); m.turned('gold', (0, 0, 0), [(.25, .09), (.16, .14), (0, .17)], 12, rep=2, tint=(.6, .55, .5))
    for i in range(34): a = i * 2.4; q = .235 * math.sqrt((i + .5) / 34); ingot(m, (math.cos(a) * q, .165 - q * .32 + r.uniform(0, .012), math.sin(a) * q), r.uniform(0, 6.2), r.uniform(.95, 1.15))

def paper_horse(m):
    """a paper horse on a board, 1.15 by .36 by 1.15 m, white with a red mane, a gold saddle; it looks to +x"""
    w = (1, .98, .94); m.slab('dark', (-.5, 0, -.17), (.42, .025, .17)); m.tube('paper', [(-.46, .68, 0), (-.4, .7, 0), (-.2, .68, 0), (.1, .68, 0), (.3, .72, 0), (.38, .74, 0)], lambda t: .06 + .115 * math.sin(math.pi * (.12 + .8 * t)) ** .6, 10, .6, w, ends=True)
    m.tube('paper', [(.26, .74, 0), (.37, .88, 0), (.45, 1.02, 0), (.5, 1.1, 0)], lambda t: .125 - .055 * t, 9, .5, w); m.tube('paper', [(.44, 1.11, 0), (.52, 1.08, 0), (.62, .99, 0), (.68, .92, 0)], lambda t: .068 - .024 * t, 8, .5, w, ends=True)
    for x, s, k in ((-.36, 1, .05), (-.36, -1, -.06), (.27, 1, -.05), (.27, -1, .07)): m.tube('paper', [(x, .66, s * .085), (x + k * .6, .4, s * .1), (x + k * .2, .22, s * .1), (x + k * .4, .06, s * .1)], lambda t: .068 - .04 * min(1, t * 1.5), 7, .5, w); m.turned('dark', (x + k * .4, .02, s * .1), [(.04, 0), (.032, .05), (0, .055)], 7)
    for i in range(7): t = i / 7; x, y = .25 + .2 * t, .9 + .27 * t; m.panel('clouds', (x - .1, y - .1, .0), (x, y - .02, .012), (x + .035, y + .06, 0), (x - .085, y + .03, 0), back=.85)
    for s in (-1, 1): m.stick('paper', (.44, 1.15, s * .035), (.45, 1.24, s * .045), .035, .014, tint=w); m.turned('dark', (.56, 1.065, s * .054), [(.012, 0), (0, s * .006)][::s], 6, 'z', tint=(.3, .3, .3)); m.turned('gold', (-.05, .62, s * .178), [(.035, 0), (0, s * .012)][::s], 7, 'z')
    a = [(math.sin(e) * .183, .69 + math.cos(e) * .183) for e in [(-1.9 + i * .633) for i in range(7)]]; b = [(math.sin(e) * .19, .69 + math.cos(e) * .19) for e in [(-1 + i * .4) for i in range(6)]]
    for line, mat, x0, x1 in ((a, 'clouds', -.24, .16), (b, 'gold', -.16, .08)):
        for (z0, y0), (z1, y1) in zip(line, line[1:]): m.panel(mat, (x0, y0, z0), (x0, y1, z1), (x1, y1, z1), (x1, y0, z0), back=1) if False else m.panel(mat, (x1, y0, z0), (x0, y0, z0), (x0, y1, z1), (x1, y1, z1), back=1)
    m.tube('clouds', [(-.45, .74, 0), (-.54, .74, 0), (-.57, .6, .01), (-.55, .4, .02)], lambda t: .02 + .035 * math.sin(math.pi * min(1, t * 1.1)), 6, .4, ends=True); m.tube('gold', [(.62, 1.06, 0), (.6, .97, .05), (.58, .93, 0), (.6, .97, -.05)], .009, 4, closed=True); m.tube('clouds', [(.27, .7 + .0, .0), (.33, .6, 0)], .02, 4)
def paper_money(m):
    """paper money for burning, ten bound packs in a loose heap, .5 by .35 by .2 m"""
    r = random.Random(12)
    for i, (x, z, y, a) in enumerate(((-.15, .07, 0, .05), (.02, .08, 0, -.08), (.18, .06, 0, .1), (-.14, -.08, 0, -.05), (.03, -.07, 0, .03), (.17, -.09, 0, .4), (-.1, .0, 1, .2), (.08, .01, 1, -.12), (-.02, .02, 2, .5), (.24, .15, .0, 1.1))):
        c, s = math.cos(a), math.sin(a); X, Z, h = .072, .058, .058; y *= h; p = lambda u, v, w: (x + u * X * c + v * Z * s, y + w * h, z + v * Z * c - u * X * s); t = by((1, .86, .58), r.uniform(.85, 1.05))
        for u, v in ((0, 1), (1, 0), (0, -1), (-1, 0)): e = (v, -u); m.quad('paper', p(u - e[0], v - e[1], 0), p(u + e[0], v + e[1], 0), p(u + e[0], v + e[1], .97), p(u - e[0], v - e[1], .97), ((0, .3), (1, .3), (1, .02), (0, .02)), by(t, .78)); f = lambda k, w: p(u * 1.02 + e[0] * k, v * 1.02 + e[1] * k, w); m.quad('clouds', f(-.3 if u == 0 else -1.02, 0), f(.3 if u == 0 else 1.02, 0), f(.3 if u == 0 else 1.02, 1), f(-.3 if u == 0 else -1.02, 1), ((0, .4), (.4, .4), (.4, .1), (0, .1))) if u == 0 else None
        m.quad('paper', p(-1, 1, .97), p(1, 1, .97), p(1, -1, .97), p(-1, -1, .97), tint=t); m.quad('gold', p(-.75, .7, .985), p(.75, .7, .985), p(.75, -.7, .985), p(-.75, -.7, .985)); m.quad('clouds', p(-.3, 1.02, 1.0), p(.3, 1.02, 1.0), p(.3, -1.02, 1.0), p(-.3, -1.02, 1.0), ((0, .6), (.4, .6), (.4, .1), (0, .1)))


# ---- the gold beater ----
def beating_block(m):
    """a block of granite sunk in a stump, a pad of leather and a packet of leaf on it, .5 by .5 by .72 m"""
    m.turned('bark', (0, 0, 0), [(.27, 0), (.25, .08), (.24, .42), (.25, .44)], 12, rep=2); m.turned('ends', (0, 0, 0), [(.25, .44), (.1, .445), (0, .445)], 12, rep=.6, tint=(.8, .75, .7))
    for x0, x1, y0, y1 in ((-.17, .17, .44, .66),): m.slab('granite', (x0, y0, x0), (x1, y1, x1), 'y'); m.slab('granite', (x0 + .012, y1, x0 + .012), (x1 - .012, y1 + .012, x1 - .012), 'x', (1.15, 1.15, 1.15))
    m.slab('dough', (-.11, .672, -.11), (.11, .688, .11), tint=(.7, .65, .6)); m.slab('paper', (-.075, .688, -.075), (.075, .712, .075), tint=(.85, .72, .55)); m.quad('gold', (-.06, .7135, .06), (.066, .7135, .064), (.06, .7135, -.06), (-.064, .7135, -.066))
def beating_hammer(m):
    """a heavy round hammer with a short handle, lying; .34 long"""
    m.turned('iron', (-.1, .052, 0), [(0, -.065), (.05, -.065), (.052, -.05), (.043, 0), (.052, .05), (.05, .065), (0, .066)], 12, 'z', rep=1, tint=(1.5, 1.5, 1.5)); m.tube('camphor', [(-.07, .052, 0), (.05, .045, .004), (.24, .024, .01)], lambda t: .015 + .006 * t, 7, .3, ends=True, tint=(.75, .68, .6))
def leaf_books(m):
    """small paper books of gold leaf: a stack, and one that lies open, .42 by .2 m"""
    r = random.Random(3)
    for i in range(7): x, z, y = -.12 + r.uniform(-.008, .008), r.uniform(-.008, .008), i * .014; m.slab('paper', (x - .065, y, z - .065), (x + .065, y + .012, z + .065), tint=(1, .93, .8) if i % 3 else (1, .5, .4))
    m.quad('gold', (-.17, .0995, .05), (-.07, .0995, .05), (-.07, .0995, -.05), (-.17, .0995, -.05))
    for s in (-1, 1):
        a, b = sorted((.09, .09 + s * .125)); h0, h1 = (.004, .016) if s < 0 else (.016, .004); m.quad('paper', (a, h0, .065), (b, h1, .065), (b, h1, -.065), (a, h0, -.065), tint=(1, .95, .85)); m.quad('paper', (a, 0, .065), (b, 0, .065), (b, h1, .065), (a, h0, .065), ((0, .1), (1, .1), (1, 0), (0, 0)), (.75, .7, .6)); m.quad('paper', (b, 0, -.065), (a, 0, -.065), (a, h0, -.065), (b, h1, -.065), ((0, .1), (1, .1), (1, 0), (0, 0)), (.75, .7, .6))
        m.quad('gold', (a + .014, h0 + .002, .05), (b - .014, h1 + .002, .05), (b - .014, h1 + .002, -.05), (a + .014, h0 + .002, -.05))


# ---- fire and ash ----
def candles():
    r = random.Random(11); out = []
    for j, (y, z) in enumerate(((.62, .24), (.84, 0), (1.06, -.24))):
        for i in range(9): out.append((-.6 + i * .15 + r.uniform(-.012, .012), y, z, r.choice((.05, .09, .14, .2, .26, .3)), .017 if (i + j) % 4 else .024))
    return [q for i, q in enumerate(out) if i not in (4, 12, 20, 23)]
def candle_rack(m):
    """an iron rack with three steps of candles of all lengths, 1.4 by .65 by 1.35 m"""
    for x in (-.66, .66):
        m.stick('iron', (x, 0, .3), (x, .62, .3), .035, .035); m.stick('iron', (x, 0, -.3), (x, 1.06, -.3), .035, .035); m.stick('iron', (x, .1, -.3), (x, .1, .3), .03, .03); m.stick('iron', (x, .62, .3), (x, 1.06, -.3), .03, .03)
    m.stick('iron', (-.66, .1, 0), (.66, .1, 0), .03, .03, (0, 0, 1))
    for y, z in ((.62, .24), (.84, 0), (1.06, -.24)):
        m.slab('iron', (-.7, y - .03, z - .075), (.7, y - .018, z + .075), tint=(1.3, 1.25, 1.2)); [m.slab('iron', (-.7, y - .03, z + s * .075 - .006), (.7, y + .012, z + s * .075 + .006)) for s in (-1, 1)]; m.quad('wax', (-.69, y - .012, z + .068), (.69, y - .012, z + .068), (.69, y - .012, z - .068), (-.69, y - .012, z - .068), tint=(.75, .7, .7))
    for x, y, z, h, r in candles(): m.turned('wax', (x, y - .012, z), [(r * 1.5, 0), (r * 1.05, .02), (r, h), (r * .7, h + .004), (0, h - .003)], 7, rep=.5, v=(0, min(1, .3 + h * 2.4))); m.tube('dark', [(x, y - .014 + h, z), (x + .002, y + .006 + h, z)], .0018, 3, tint=(.3, .3, .3))
def candle_flames(m):
    """their flames, a part of its own: same place, same turn as candle_rack"""
    for x, y, z, h, r in candles(): m.turned('flame', (x + .002, y + h, z), [(0, 0), (.0075, .012), (.005, .028), (0, .046)], 5, tint=(1, .6, .2))
def oil_lamp(m):
    """a small iron lamp on a foot with a bent wick, .16 across and .15 high"""
    m.turned('iron', (0, 0, 0), [(.055, 0), (.05, .012), (.016, .025), (.013, .075), (.03, .09), (.075, .115), (.08, .13), (.072, .128), (.0, .105)], 12, rep=1, tint=(1.4, 1.3, 1.1)); m.turned('oil', (0, 0, 0), [(.066, .121), (0, .121)], 10, tint=(.16, .09, .03)); m.tube('paper', [(.02, .118, 0), (.055, .128, 0), (.082, .143, 0)], .0045, 4, tint=(.6, .5, .4))
def ash_box(m):
    """an iron box of ash on four legs, stubs and burning sticks in it, 1.3 by .5 by .95 m"""
    X, Z, y0, y1 = .65, .25, .58, .82
    for x in (-X + .05, X - .05):
        for z in (-Z + .05, Z - .05): m.stick('iron', (x * 1.03, 0, z * 1.12), (x, y0 + .02, z), .05, .05)
    for s in (-1, 1):
        q = [(-X, y0, Z), (X, y0, Z), (X, y1, Z), (-X, y1, Z)] if s > 0 else [(X, y0, -Z), (-X, y0, -Z), (-X, y1, -Z), (X, y1, -Z)]; m.quad('iron', *q, tint=(1.3, 1.2, 1.1)); m.quad('iron', *[(p[0] * .97, p[1], p[2] * .93) for p in (q[1], q[0], q[3], q[2])], tint=(.7, .7, .7)); e = [(s * X, y0, s * Z), (s * X, y0, -s * Z), (s * X, y1, -s * Z), (s * X, y1, s * Z)]; m.quad('iron', *e, ((0, 1), (.4, 1), (.4, 0), (0, 0)), (1.3, 1.2, 1.1))
        m.stick('iron', (-X - .02, y1, s * Z), (X + .02, y1, s * Z), .045, .025, (0, 0, 1), (1.5, 1.4, 1.2)); m.stick('iron', (s * X, y1, -Z), (s * X, y1, Z), .045, .025, (1, 0, 0), (1.5, 1.4, 1.2)); m.turned('iron', (s * X, .72, 0), [(.05, 0), (.05, s * .012), (0, s * .012)][::s], 9, 'x', tint=(1.6, 1.4, 1.1))
    m.quad('iron', (-X, y0, -Z), (X, y0, -Z), (X, y0, Z), (-X, y0, Z), tint=(.5, .5, .5)); n = 6; f = lambda i, j: (-X * .97 + i / n * X * 1.94, .765 + .03 * math.sin(i * 1.9) * math.sin(j * 1.6 + .5) + (.015 if j == 1 else 0), Z * .94 - j / 2 * Z * 1.88)
    for i in range(n):
        for j in range(2): m.quad('ash', f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1), UP if i % 2 else ((1, 1), (0, 1), (0, 0), (1, 0)))
    r = random.Random(2)
    for i in range(34): x, z = r.uniform(-.55, .55), r.uniform(-.17, .17); h = r.choice((.05, .09, .2, .28, .33)); a, b = r.uniform(-.04, .04), r.uniform(-.04, .04); y = .775; m.tube('clouds', [(x, y - .02, z), (x + a * .2, y + min(h, .07), z + b * .2)], .0028, 3, tint=(.8, .5, .45)); m.tube('paste', [(x + a * .2, y + .07, z + b * .2), (x + a, y + h, z + b)], .004, 3) if h > .1 else None
def paper_burner(m):
    """a round burner of sooty brick with an iron mouth and a flue, .95 across and 2.9 m high; its mouth looks to +z, a fire can lie at [0, .5, .1]"""
    n = 12; m.turned('granite', (0, 0, 0), [(.5, 0), (.5, .16), (.47, .2)], n, rep=2); w = [(.46, .2), (.46, .78), (.4, .98), (.2, 1.18), (.13, 1.24)]; C = [(math.cos((i + .5) / n * math.tau), math.sin((i + .5) / n * math.tau)) for i in range(n)]
    for j in range(len(w) - 1):
        for i in range(n):
            (a, b), (c, d) = C[i], C[(i + 1) % n]; (r0, y0), (r1, y1) = w[j], w[j + 1]
            if j == 0 and b > .9 and d > .9: continue
            k = 1 - .3 * j / 3; f = ((.02, .98), (.5, .98)) if i % 2 else ((.5, .98), (.98, .98)); v = min(1, (y1 - y0) / .62); m.quad('soot', (c * r0, y0, d * r0), (a * r0, y0, b * r0), (a * r1, y1, b * r1), (c * r1, y1, d * r1), (f[0], f[1], (f[1][0], .98 - .96 * v), (f[0][0], .98 - .96 * v)), (k, k, k))
    # the mouth: an iron frame, the dark inside, the ash that falls out
    (a, b), (c, d) = C[2], C[3]; z = b * .46; x = abs(a) * .46; m.quad('iron', (-x, .2, z - .3), (x, .2, z - .3), (x, .8, z - .3), (-x, .8, z - .3), tint=(.25, .22, .2)); m.quad('ash', (-x, .3, z), (x, .3, z), (x, .38, z - .3), (-x, .38, z - .3), tint=(.8, .8, .8))
    for s in (-1, 1): q = [(s * x, .2, z), (s * x, .2, z - .3), (s * x, .78, z - .3), (s * x, .78, z)]; m.quad('soot', *(q if s < 0 else [q[1], q[0], q[3], q[2]]), tint=(.4, .36, .34)); m.stick('iron', (s * (x + .005), .2, z + .01), (s * (x + .005), .8, z + .01), .045, .04)
    for y in (.215, .785): m.stick('iron', (-x - .02, y, z + .01), (x + .02, y, z + .01), .05, .04, (0, 1, 0))
    q = [(-x - .02, .23, z + .03), (-x - .2, .23, z + .2), (-x - .2, .77, z + .2), (-x - .02, .77, z + .03)]; m.panel('iron', *q, tint=(1.3, 1.1, 1)); m.tube('rust', [(0, 1.2, 0), (0, 2.72, 0)], .105, 9, .8); [m.turned('iron', (0, y, 0), [(.107, 0), (.122, .006), (.122, .04), (.107, .046)], 9) for y in (1.24, 2.0)]
    for i in range(3): a = i / 3 * math.tau; m.stick('iron', (math.cos(a) * .1, 2.68, math.sin(a) * .1), (math.cos(a) * .12, 2.8, math.sin(a) * .12), .02, .01, skip='ab')
    m.turned('rust', (0, 2.78, 0), [(0, 0), (.2, 0), (.2, .012), (.05, .12), (0, .125)], 9)
def ash_sack(m):
    """an open sack of ash, .45 across and .55 high"""
    m.turned('paper', (0, 0, 0), [(0, 0), (.17, .0), (.22, .07), (.225, .25), (.19, .42), (.2, .5), (.225, .53), (.215, .555), (.185, .53), (.175, .47)], 12, rep=2, tint=(.6, .46, .32)); m.turned('ash', (0, 0, 0), [(.18, .485), (.09, .51), (0, .515)], 12); m.turned('ash', (.12, 0, .2), [(.13, 0), (.06, .02), (0, .035)], 9)


# ---- the wall of names, the white flowers ----
def stone_doors(m):
    """a field of the wall: twenty small stone doors without names, 2 by 2 m, .12 deep, its back at z 0; field stands beside field and on field"""
    r = random.Random(4); d, s = .06, .012; m.quad('granite', (-1, 0, .04), (1, 0, .04), (1, 2, .04), (-1, 2, .04), tint=(.3, .3, .3))
    for j in range(4):
        y0, y1 = j * .5 + .035, j * .5 + .465
        m.slab('granite', (-1, j * .5 + .465, .0), (1, (j + 1) * .5 + .0, .115), skip='', tint=(.9, .88, .85)); m.slab('granite', (-1, j * .5, 0), (1, j * .5 + .035, .1), tint=(.85, .83, .8))
        for i in range(5):
            x0, x1 = -1 + i * .4 + .02, -1 + (i + 1) * .4 - .02; k = r.uniform(.82, 1.12); t = (k, k * r.uniform(.97, 1), k * r.uniform(.9, .98)); m.quad('granite', (x0 + s, y0 + s, d + .02), (x1 - s, y0 + s, d + .02), (x1 - s, y1 - s, d + .02), (x0 + s, y1 - s, d + .02), [(U + a * .45, V + b * .45) for U, V in [(r.uniform(.02, .52), r.uniform(.02, .52))] for a, b in (UP if (i + j) % 2 else ((1, 0), (0, 0), (0, 1), (1, 1)))], t)
            for q, z in (([(x0, y0), (x1, y0), (x1 - s, y0 + s), (x0 + s, y0 + s)], .7), ([(x1, y0), (x1, y1), (x1 - s, y1 - s), (x1 - s, y0 + s)], .85), ([(x1, y1), (x0, y1), (x0 + s, y1 - s), (x1 - s, y1 - s)], 1.15), ([(x0, y1), (x0, y0), (x0 + s, y0 + s), (x0 + s, y1 - s)], .85)): m.quad('granite', (*q[0], d), (*q[1], d), (*q[2], d + .02), (*q[3], d + .02), ((.1, .2), (.3, .2), (.3, .15), (.1, .15)), by(t, z))
            c = ((x0 + x1) / 2, y0 + .1); m.turned('gold', (c[0], c[1], d + .02), [(.026, 0), (0, .014)], 6, 'z', tint=(.55, .45, .35)); m.tube('gold', [(c[0] + a * .024, c[1] - .026 + b * .026, d + .034) for a, b in circle(5)], .0045, 3, tint=(.55, .45, .35), closed=True)
            if (i * 7 + j * 3) % 5 == 0: m.turned('clouds', (c[0] - .11, y0, .09), [(.018, 0), (.026, .03), (.014, .06), (.018, .07)], 7, tint=(.7, .6, .6)); [m.tube('sticks', [(c[0] - .11 + e * .006, y0 + .05, .09), (c[0] - .11 + e * .02, y0 + .17, .095)], .002, 3) for e in (-1, 0, 1)]
    for x in (-1, -.6, -.2, .2, .6, 1): a, b = max(-1, x - .02), min(1, x + .02); m.quad('granite', (a, 0, .1), (b, 0, .1), (b, 2, .1), (a, 2, .1), ((.1, .98), (.16, .98), (.16, .02), (.1, .02)), (.8, .78, .75)); [m.quad('granite', *([(e, 0, .1), (e, 0, .04), (e, 2, .04), (e, 2, .1)] if o > 0 else [(e, 0, .04), (e, 0, .1), (e, 2, .1), (e, 2, .04)]), ((.1, .98), (.16, .98), (.16, .02), (.1, .02)), (.55, .54, .52)) for e, o in ((a, -1), (b, 1))]
def mum(m, at, up, r, k=1.0):
    """one white flower: a dome that wears the painted one in the middle of the flowers' picture"""
    up = unit(up); u = unit(cross(up, (0, 0, 1) if abs(up[2]) < .8 else (1, 0, 0))); v = cross(up, u); n = 9; p = lambda a, q, h: add(at, by(u, math.cos(a) * q * r), by(v, math.sin(a) * q * r), by(up, h * r)); t = lambda a, q: (.48 + math.cos(a) * q * .25, .43 - math.sin(a) * q * .25); N = lambda a, q: unit(add(by(up, 1.1 - q * .6), by(u, math.cos(a) * q), by(v, math.sin(a) * q)))
    for i in range(n):
        a, b = i / n * math.tau, (i + 1) / n * math.tau; R = lambda i: 1 - .13 * (i % 3); q0, q1 = R(i), R((i + 1) % n)
        m.quad('mums', p(a, .6, .34), p(b, .6, .34), p(a, 0, .46), p(a, 0, .46), (t(a, .6), t(b, .6), t(a, 0), t(a, 0)), by(W, 1.08 * k), [N(a, .6), N(b, .6), up, up]); m.quad('mums', p(a, q0, -.02), p(b, q1, -.02), p(b, .6, .34), p(a, .6, .34), (t(a, q0), t(b, q1), t(b, .6), t(a, .6)), by(W, .95 * k), [N(a, 1), N(b, 1), N(b, .6), N(a, .6)])


def flower_bank(m):
    """white chrysanthemums banked up on a step, 1.2 by .55 by .55 m; bank stands beside bank"""
    n, k = 8, 4; r = random.Random(9); f = lambda u, v: (-.6 + 1.2 * u, .02 + .5 * math.sin(v * math.pi * .5) ** .8 * (1 + .05 * math.sin(u * math.tau * 2)) + .02 * math.sin(u * math.tau * 3 + v * 9), .27 - .5 * v ** 1.3 + .02 * math.sin(u * math.tau * 2 + v * 5))
    for i in range(n):
        for j in range(k): c = [(i / n, j / k), ((i + 1) / n, j / k), ((i + 1) / n, (j + 1) / k), (i / n, (j + 1) / k)]; m.quad('mums', *[f(*q) for q in c], [(FOLD3(u * 2.4), 1 - FOLD3(v * 1.6)) for u, v in c], (.85, .85, .82))
    for s in (-1, 1):
        for j in range(k): a, b = f((s + 1) / 2, j / k), f((s + 1) / 2, (j + 1) / k); q = [(a[0], 0, a[2]), (a[0], 0, b[2]), b, a]; q = q if s > 0 else [q[1], q[0], q[3], q[2]]; m.quad('mums', *q, ((0, 1), (.2, 1), (.2, .3), (0, .3)), (.45, .5, .4))
    m.quad('dark', (.6, 0, -.24), (-.6, 0, -.24), (-.6, .52, -.24), (.6, .52, -.24), tint=(.6, .6, .6))
    for i in range(46): u, v = (i * .618 + .03) % 1, .04 + .92 * ((i + .5) / 46); p = f(u, v); mum(m, add(p, (0, .004, .004)), (r.uniform(-.3, .3), .35 + v * .9, 1 - v * .7), r.uniform(.05, .075), r.uniform(.85, 1))
FOLD3 = lambda t: .02 + .96 * abs((t + 1) % 2 - 1)


THINGS = (wood_shavings, coil_small, coil_small_half, coil_large, coil_large_half, coil_large_far, coil_large_half_far, coil_tip, coil_tip_small, coil_tray, coil_bench, stick_bundle, stick_rack, offering_frame, offering_half, offering_house, offering_car, paper_horse, paper_money, paper_robe, paper_lantern, paper_lantern_white, gold_basket, beating_block, beating_hammer, leaf_books, candle_rack, candle_flames, oil_lamp, ash_box, paper_burner, ash_sack, stone_doors, flower_bank)
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in THINGS:
        m = Temple(); end = make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); P = [p for q in m.parts.values() for p in q[0]]; mid = [(max(p[0] for p in P) + min(p[0] for p in P)) / 2, max(p[1] for p in P) if 'coil' in make.__name__ else min(p[1] for p in P), (max(p[2] for p in P) + min(p[2] for p in P)) / 2]; print(f"{make.__name__:20}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in P) - min(p[k] for p in P):.2f}' for k in range(3)), [round(v, 3) for v in (mid if end is None else sub(end, mid))])
