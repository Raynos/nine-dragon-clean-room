"""The Four Towers' ballroom and the servants' lane behind it: a grand piano, a double bass, a saxophone, drums, music stands, chandeliers, gilt chairs, what
stands on and about the bar, cloakroom, palm and screen; linen, plates, bells and bottles for the lane. One painted sheet of its own.

  python3 -I tools/look/catalogue/ballroom.py <painted> <out>    then make.mjs with ballroom.json"""
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bunks import Bunk, FOLD, UP
from ward import cell, smooth
from village import add, by, cross, sub, unit, W
import village
PAINTED, OUT = sys.argv[1:3]
OWN = Image.open(f'{PAINTED}/ballroom/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
CELLS = ['lacq', 'keys', 'maple', 'gold', 'drops', 'gilt', 'velvet', 'cord', 'sheet', 'fan', 'silver', 'crane', 'palm', 'coats', 'linen', 'bottles']
PARTS = {'ebony': (12, 118, 138, 232), 'brass': (850, 20, 985, 235), 'plate': (560, 560, 680, 735), 'leaflet': (140, 838, 236, 862), 'cream': (20, 720, 118, 760), 'black': (268, 850, 312, 1015), 'camel': (398, 850, 436, 1000), 'midnight': (342, 850, 384, 1015), 'fur': (446, 780, 506, 875), 'crate': (776, 844, 1016, 858)}
village.ACROSS.add('cord')
TAU = math.tau


class Ball(Bunk):
    def save(self, path):
        own = {'q_' + m: cell(OWN, CELLS, m) if m in CELLS else OWN.crop(PARTS[m]).resize((256, 256), Image.LANCZOS) for m in self.parts if m in CELLS or m in PARTS}
        self.parts = {('q_' + m if m in CELLS or m in PARTS else m): q for m, q in self.parts.items()}; self.pictures = {}; self.save_with(path, own)


def flat(m, mat, P, mid, up, tint=W, per=1.0):
    """a flat shape round a middle it can be seen from; `up` its normal"""
    n = len(P); s = unit(cross((0, 0, 1) if abs(up[2]) < .9 else (0, 1, 0), up)); t = cross(up, s); uv = lambda p: tuple(FOLD(sum(a * b for a, b in zip(p, q)) / per + .5) for q in (s, t))
    for i in range(n): a, b = P[i], P[(i + 1) % n]; f = cross(sub(a, mid), sub(b, mid)); a, b = (a, b) if sum(x * y for x, y in zip(f, up)) > 0 else (b, a); m.quad(mat, mid, a, b, b, (uv(mid), uv(a), uv(b), uv(b)), tint, [up] * 4)
def round_(m, mat, P0, P1, tint=W, per=1.0, out=1, closed=True):
    """a band between two lines of points that lie over each other"""
    n = len(P0); go = 0
    for i in range(n if closed else n - 1):
        j = (i + 1) % n; l = math.dist(P0[i], P0[j]); h = math.dist(P0[i], P1[i]); u0, u1 = go / per, (go + l) / per; go += l; q = [P0[i], P0[j], P1[j], P1[i]]; uv = [(FOLD(u0), .98), (FOLD(u1), .98), (FOLD(u1), .98 - min(.96, h / per)), (FOLD(u0), .98 - min(.96, h / per))]
        if out < 0: q, uv = [q[1], q[0], q[3], q[2]], [uv[1], uv[0], uv[3], uv[2]]
        m.quad(mat, *q, uv, tint)


# ---- the band ----
def grand_piano(m):
    """1.46 wide, 1.95 deep, its lid open to the right, keys at .74 towards +z; low strings at -x"""
    L = [(-.73, .62), (.73, .62), (.73, .2), (.71, -.02), (.6, -.24), (.42, -.42), (.24, -.62), (.1, -.88), (-.06, -1.14), (-.28, -1.29), (-.52, -1.29), (-.69, -1.16), (-.73, -.95), (-.73, -.2)]; y0, y1 = .66, .98; R = lambda y, k=1.0: [(x * k, y, (z + .3) * k - .3 + 0) for x, z in L]; mid = (-.1, 0, -.1)
    round_(m, 'ebony', R(y0), R(y1), (1.4, 1.4, 1.5), .9); flat(m, 'ebony', R(y0), add(mid, (0, y0, 0)), (0, -1, 0), (.6, .6, .6)); round_(m, 'ebony', R(y1), R(y1, .955), (1.7, 1.7, 1.8)); inner = [p for p in R(y1 - .09, .955)]; round_(m, 'maple', inner, R(y1, .955), (.7, .7, .7), 1, -1); flat(m, 'brass', inner, add(mid, (0, y1 - .09, 0)), (0, 1, 0), (.8, .68, .5))
    for i in range(9): x = -.6 + i * .13; z = -1.05 + abs(i - 1) * .1 + max(0, i - 4) * .08; m.quad('plate', (x - .012, y1 - .084, .2), (x + .012, y1 - .084, .2), (x + .008, y1 - .084, z), (x - .012, y1 - .084, z), tint=(1.1, 1.05, .95))
    m.stick('brass', (-.66, y1 - .07, .16), (.66, y1 - .07, .08), .05, .02, (0, 0, 1), (.75, .65, .5)); m.slab('ebony', (-.73, .6, .3), (.73, .7, .68), tint=(1.3, 1.3, 1.4)); [m.slab('ebony', (x - .045, .7, .3), (x + .045, .83, .68), 'z', (1.6, 1.6, 1.7)) for x in (-.685, .685)]; k = 5  # keys, two octaves a picture
    for i in range(k): a, b = -.64 + 1.28 * i / k, -.64 + 1.28 * (i + 1) / k; m.quad('keys', (a, .742, .665), (b, .742, .665), (b, .745, .5), (a, .745, .5), ((.01, .99), (.99, .99), (.99, .02), (.01, .02))); m.quad('cream', (a, .705, .667), (b, .705, .667), (b, .742, .665), (a, .742, .665))
    m.quad('ebony', (-.64, .745, .5), (.64, .745, .5), (.64, .93, .44), (-.64, .93, .44), tint=(1.6, 1.6, 1.7)); m.stick('cord', (-.64, .75, .497), (.64, .75, .497), .015, .008, (0, 1, 0), (.8, .8, .8)); m.quad('ebony', (-.44, .985, .3), (.44, .985, .3), (.42, 1.25, .18), (-.42, 1.25, .18), tint=(1.6, 1.6, 1.7)); m.quad('sheet', (-.24, 1.0, .305), (.2, 1.0, .305), (.2, 1.29, .17), (-.24, 1.29, .17))
    lid = [(x * .99, z) for x, z in L[2:]]; a = math.radians(38); up = lambda x, z, o=0: (-.73 + (x + .73) * math.cos(a) - o * math.sin(a), y1 + .02 + (x + .73) * math.sin(a) + o * math.cos(a), z); T, B = [up(x, z, .02) for x, z in lid], [up(x, z) for x, z in lid]; c = up(-.2, -.4); n = (-math.sin(a), math.cos(a), 0); flat(m, 'ebony', T, add(c, by(n, .02)), n, (1.5, 1.5, 1.6)); flat(m, 'lacq', B, c, by(n, -1), (1.2, 1.2, 1.2), 1.6); round_(m, 'ebony', B, T, (1.8, 1.8, 1.9)); m.tube('ebony', [(.62, y1 - .02, -.12), up(.36, -.12)], .011, 5, .4, (1.8, 1.8, 1.8)); m.quad('ebony', (-.73, y1 + .012, .32), (.73, y1 + .012, .32), (.73, y1 + .012, .12), (-.73, y1 + .012, .12), tint=(1.6, 1.6, 1.7))
    for x, z in ((-.6, .36), (.6, .36), (-.34, -1.05)): m.turned('ebony', (x, 0, z), [(.03, .05), (.045, .1), (.05, .3), (.075, .52), (.085, .62), (.085, .66)], 8, tint=(1.4, 1.4, 1.5)); m.turned('brass', (x, .025, z), [(0, -.018), (.026, -.018), (.026, .018), (0, .018)], 9, 'x'); m.turned('brass', (x, .045, z), [(.034, 0), (.034, .03), (.028, .035)], 8)
    [m.stick('ebony', (x, .08, .18), (x, .66, .22), .03, .03, tint=(1.4, 1.4, 1.5)) for x in (-.13, .13)]; m.slab('ebony', (-.18, .06, .14), (.18, .14, .24), tint=(1.4, 1.4, 1.5)); [m.stick('brass', (x, .08, .2), (x, .05, .34), .03, .012) for x in (-.08, 0, .08)]
def piano_bench(m):
    """its bench, .74 x .36, .5 high"""
    m.pillow('velvet', (0, .42, 0), (.74, .09, .36), 3, 6, (1.3, 1.3, 1.3)); m.slab('ebony', (-.36, .35, -.17), (.36, .425, .17), tint=(1.5, 1.5, 1.6)); [m.turned('ebony', (x, 0, z), [(.016, 0), (.022, .2), (.034, .36)], 7, tint=(1.5, 1.5, 1.6)) for x in (-.32, .32) for z in (-.13, .13)]
def outline(H, W, n):  # a fiddle's half: shoulders, waist, hips
    K = [(0, .0), (.02, .3), (.08, .62), (.16, .78), (.26, .79), (.34, .68), (.4, .58), (.47, .565), (.54, .66), (.6, .82), (.7, .97), (.8, 1.0), (.9, .9), (.965, .62), (1, .0)]; return [(H * (1 - a), W * b) for a, b in K]
def double_bass(m):
    """a double bass on a stand, leaning back, 1.85 high, .64 wide; its strings to +z"""
    lean = math.radians(11); y0, B = .2, 1.1; R = lambda x, y, z: (x, y * math.cos(lean) + z * math.sin(lean) * 0 + 0, z - y * math.sin(lean) + .2); half = outline(B, .33, 0); line = [(w, h) for h, w in half] + [(-w, h) for h, w in half[-2:0:-1]]; F, K = [R(x, y0 + y, .1) for x, y in line], [R(x, y0 + y, -.09) for x, y in line]; round_(m, 'maple', K, F, (.72, .62, .58), .8, 1); n = (0, math.sin(lean), math.cos(lean))
    def belly(P, z, s): Q = [R(x * .62, y0 + B * .45 + (y - B * .45) * .7, z) for x, y in line]; c = R(0, y0 + B * .42, z + s * .012); N = len(P); f = by(n, s); g = lambda i: (lambda x, y: (.5 + x / .7 * .98, .98 - y / B * .96))(*line[i % N]); g2 = lambda i: (lambda x, y: (.5 + x * .62 / .7, .98 - (B * .45 + (y - B * .45) * .7) / B * .96))(*line[i % N]); [m.quad('maple', *([P[i], P[(i + 1) % N], Q[(i + 1) % N], Q[i]] if s < 0 else [P[(i + 1) % N], P[i], Q[i], Q[(i + 1) % N]]), ([g(i), g(i + 1), g2(i + 1), g2(i)] if s < 0 else [g(i + 1), g(i), g2(i), g2(i + 1)]), W, [f] * 4) for i in range(N)]; flat(m, 'maple', Q, c, f, W, .72)
    belly(F, .135, 1); belly(K, -.13, -1); neck = lambda y, z: R(0, y0 + y, z); m.stick('ebony', neck(B * .62, .165), neck(B + .52, .1), .05, .022, tint=(1.5, 1.5, 1.6)); m.stick('maple', neck(B - .02, .06), neck(B + .52, .07), .045, .05, tint=(.75, .65, .6)); m.turned('maple', neck(B + .6, .05), [(0, -.03), (.05, -.03), (.05, .03), (0, .03)], 9, 'x', (.8, .7, .65)); m.stick('maple', neck(B + .5, .06), neck(B + .6, .06), .06, .05, tint=(.75, .65, .6))
    [m.tube('brass', [add(neck(B + .55, .06), (s * .03, 0, 0)), add(neck(B + .55, .06), (s * .09, 0, 0))], .012, 5, .2, ends=True) for s in (-1, 1)]; m.stick('maple', neck(B * .36, .14), neck(B * .36 + .11, .2), .14, .014, tint=(1.2, 1.1, 1)); m.quad('ebony', add(neck(B * .06, .16), (-.03, 0, 0)), add(neck(B * .06, .16), (.03, 0, 0)), add(neck(B * .29, .175), (.045, 0, 0)), add(neck(B * .29, .175), (-.045, 0, 0)), tint=(1.5, 1.5, 1.6)); [m.tube('plate', [add(neck(B * .28, .18), (x, 0, 0)), add(neck(B * .36 + .11, .205), (x * 1.3, 0, 0)), add(neck(B + .5, .115), (x * .55, 0, 0))], .0028, 3, .5) for x in (-.03, -.01, .01, .03)]
    for s in (-1, 1): a = neck(B * .44, .142); m.quad('ebony', add(a, (s * .1 - .009, -.09, .004)), add(a, (s * .1 + .009, -.09, .004)), add(a, (s * .085 + .009, .08, -.01)), add(a, (s * .085 - .009, .08, -.01)), tint=(.6, .6, .6)); m.tube('ebony', [(s * .06, .3, .02), (s * .22, .02, .22)], .014, 5, .4, (1.5, 1.5, 1.5), ends=True)
    m.tube('ebony', [(0, .42, -.02), (0, .02, -.3)], .014, 5, .4, (1.5, 1.5, 1.5), ends=True); m.tube('plate', [neck(0, .0), neck(-.16, .0)], .01, 5, .3, ends=True)
def sax_stand(m):
    """a tenor saxophone on its stand, .86 high"""
    P = smooth([(0, .84, -.14), (.0, .85, -.05), (.0, .8, .0), (.0, .55, .03), (0, .3, .06), (.0, .15, .11), (0, .13, .18), (0, .22, .24), (0, .36, .28), (0, .46, .31)], 3); n = len(P) - 1; m.tube('brass', P, lambda t: .008 + .034 * min(1, t / .75) + (max(0, t - .8) / .2) ** 2 * .055, 9, .5, (1.15, 1.1, 1), ends=False); d = unit(sub(P[-1], P[-2])); flat(m, 'gold', [add(P[-1], (math.cos(a) * .09, math.sin(a) * .09 * d[2] * 1.0, -math.sin(a) * .09 * d[1])) for a in [i / 9 * TAU for i in range(9)]], add(P[-1], by(d, -.04)), d, (.35, .28, .18))
    m.tube('ebony', [(0, .845, -.13), (0, .82, -.2)], .012, 6, .2, (1.6, 1.6, 1.6), ends=True); [m.turned('brass', (s * .035, y, z), [(.02, -.006), (.022, .004), (0, .006)], 7, 'x', (1.2, 1.15, 1)) for s, y, z in ((1, .68, .02), (1, .58, .03), (1, .48, .035), (1, .36, .05), (1, .26, .07), (-1, .62, .02), (-1, .4, .045))]; m.tube('brass', [(.045, .74, .0), (.05, .5, .03), (.05, .24, .08)], .004, 4, .3)
    m.tube('ebony', [(0, .02, -.02), (0, .5, -.05)], .011, 5, .4, (1.5, 1.5, 1.5)); [m.tube('ebony', [(0, .16, -.03), (math.sin(a) * .22, .01, math.cos(a) * .22 + .02)], .009, 5, .3, (1.5, 1.5, 1.5), ends=True) for a in (.3, 2.4, 4.3)]; m.tube('ebony', [(-.05, .5, .06), (0, .5, -.05), (.05, .5, .06)], .009, 5, .3, (1.5, 1.5, 1.5)); m.tube('ebony', [(-.05, .17, .17), (0, .17, -.03), (.05, .17, .17)], .009, 5, .3, (1.5, 1.5, 1.5))
def band_stand(m):
    """a fronted music stand, .8 wide, 1.05 high: its painted front to +z, the sheets to him who plays, at -z"""
    X, H = .4, 1.0; m.quad('fan', (-X, .06, .17), (X, .06, .17), (X, H, .11), (-X, H, .11)); m.outside('ebony', (-X, 0, .05), (X, .06, .19), 'xXzZY', (1.4, 1.4, 1.5)); m.quad('ebony', (X, .06, .15), (-X, .06, .15), (-X, H, .09), (X, H, .09), tint=(1.3, 1.3, 1.4))
    for s in (-1, 1): q = [(s * X, .06, .17), (s * X, .06, -.02), (s * X, H - .12, -.12), (s * X, H, .11)]; m.quad('ebony', *(q if s > 0 else [q[1], q[0], q[3], q[2]]), tint=(1.4, 1.4, 1.5)); q = [add(p, (-s * .012, 0, 0)) for p in q]; m.quad('ebony', *(q if s < 0 else [q[1], q[0], q[3], q[2]]), tint=(1.1, 1.1, 1.2))
    m.quad('ebony', (-X, H, .11), (X, H, .11), (X, H - .12, -.14), (-X, H - .12, -.14), tint=(1.6, 1.6, 1.7)); m.quad('sheet', (.25, H - .1, -.115), (-.21, H - .1, -.115), (-.21, H + .012, .08), (.25, H + .012, .08)); [m.stick('brass', (-X, y, z), (X, y, z), .022, .02, (0, 1, 0)) for y, z in ((H, .118), (.07, .178), (H - .115, -.145))]
def drum(m, at, R, h, axis, skin=W, sides=16): m.turned('velvet', at, [(R, 0), (R, h)], sides, axis, (1.5, 1.5, 1.5), 2); [m.turned('brass', at, [(R, y), (R * 1.03, y), (R * 1.03, y + h * .08 + .01), (R, y + h * .08 + .01)], sides, axis) for y in (0, h * .92 - .01)]; m.turned('cream', at, [(R, h), (0, h)], sides, axis, skin)
def drum_kit(m):
    """a small set, 1.3 wide, 1.2 high: bass drum with the fan on it, snare, tom, a cymbal and a pair on a pole"""
    drum(m, (0, .3, .02), .29, .34, 'z'); a = [i / 12 * TAU for i in range(13)]; [m.quad('fan', (0, .3, .365), *[(math.cos(e) * .24, .3 + math.sin(e) * .24, .365) for e in (a[i], a[i + 1], a[i + 2])], ((.5, .5), *[(.5 + math.cos(e) * .48, .5 - math.sin(e) * .48) for e in (a[i], a[i + 1], a[i + 2])]), n=[(0, 0, 1)] * 4) for i in range(0, 12, 2)]; drum(m, (-.38, .52, -.22), .17, .14, 'y'); drum(m, (.16, .66, -.04), .14, .18, 'y', sides=12)
    def cym(x, y, z, R): m.turned('brass', (x, y, z), [(R, 0), (R * .3, .018), (R * .2, .035), (0, .04)], 16, tint=(1.15, 1.1, .95)); m.turned('brass', (x, y, z), [(0, .034), (R * .3, .012), (R, -.004)], 16, tint=(.6, .55, .5))
    cym(.42, 1.14, -.1, .2); cym(-.52, .82, .02, .15); cym(-.52, .85, .02, .15)
    for x, z, h in ((.42, -.1, 1.16), (-.52, .02, .92), (-.38, -.22, .52)): m.tube('plate', [(x, .16, z), (x, h, z)], .009, 5, .5); [m.tube('plate', [(x, .2, z), (x + math.sin(e) * .15, .01, z + math.cos(e) * .15)], .008, 4, .4) for e in (.4, 2.5, 4.6)]
    [m.tube('maple', [(-.44 + i * .05, .675, -.3), (-.28 + i * .03, .672, -.02)], .006, 4, .4, (1.3, 1.2, 1.1)) for i in (0, 1)]


# ---- light ----
def chandelier(m):
    """three tiers of cut glass round a glowing middle, 1.56 across, 1.6 high with its rod; it glows, but gives no light"""
    def tier(R, y, h, n): m.turned('gold', (0, y, 0), [(R - .03, -.02), (R + .012, -.02), (R + .018, .015), (R + .008, .05), (R - .03, .05)], n, rep=3, tint=(1.1, 1.05, 1)); m.turned('drops', (0, y - h, 0), [(R * .93, 0), (R, h)], n, rep=max(2, round(R * 7)), tint=(.95, .85, .68)); m.turned('glow', (0, y - h * .82, 0), [(R * .78, 0), (R * .84, h * .8)], n, tint=(1, .74, .42))
    tier(.76, -.72, .3, 20); tier(.52, -1.0, .27, 16); tier(.28, -1.26, .26, 12); m.turned('drops', (0, -1.6, 0), [(.0, 0), (.05, .03), (.06, .07), (.02, .12)], 8, tint=(1, .9, .72)); m.tube('gold', [(0, 0, 0), (0, -1.3, 0)], .02, 7, .5); m.turned('gold', (0, 0, 0), [(.13, 0), (.12, -.03), (.04, -.07), (.02, -.1)][::-1], 10); m.turned('gilt', (0, -.5, 0), [(.02, -.1), (.07, -.05), (.09, .02), (.04, .09), (.02, .12)], 10)
    for i in range(6): a = i / 6 * TAU; c, s = math.cos(a), math.sin(a); m.tube('gold', smooth([(c * .03, -.42, s * .03), (c * .3, -.4, s * .3), (c * .62, -.55, s * .62), (c * .75, -.7, s * .75)], 1), .011, 5, .4)
    for i in range(12): a, b = i / 12 * TAU, (i + 1) / 12 * TAU; m.quad('drops', (math.cos(a) * .74, -.68, math.sin(a) * .74), (math.cos(b) * .74, -.68, math.sin(b) * .74), (math.cos(b) * .1, -.44, math.sin(b) * .1), (math.cos(a) * .1, -.44, math.sin(a) * .1), ((.05, .95), (.45, .95), (.3, .1), (.2, .1)) if i % 2 else ((.55, .95), (.95, .95), (.8, .1), (.7, .1)), (.6, .52, .4))
def glass_sconce(m):
    """the same for a wall, .36 wide, .5 high"""
    m.turned('gilt', (0, .3, 0), [(.09, 0), (.09, .02), (.05, .035), (0, .04)], 10, 'z'); n = 7; P = lambda R, y: [(math.cos(i / n * math.pi) * R, y, math.sin(i / n * math.pi) * R + .02) for i in range(n + 1)][::-1]
    for R, y, h in ((.18, .42, .2), (.12, .26, .16)): round_(m, 'gold', P(R + .008, y), P(R + .008, y + .03), closed=False, out=1); round_(m, 'drops', P(R * .93, y - h), P(R, y), (.95, .85, .68), R * .93 * math.pi / n * 2.004, 1, False); round_(m, 'glow', P(R * .78, y - h * .85), P(R * .82, y - .01), (1, .74, .42), 1, 1, False)


# ---- the guests ----
def gilt_chair(m):
    """seat at .47, .43 wide, .9 high: gilt, a green seat"""
    m.pillow('velvet', (0, .43, .02), (.41, .06, .4), 2, 5, (1.6, 1.6, 1.6)); [m.stick('gilt', a, b, .05, .03, (0, 1, 0), (1.1, 1.1, 1.1)) for a, b in (((-.2, .42, .21), (.2, .42, .21)), ((-.2, .42, -.17), (.2, .42, -.17)), ((-.2, .42, -.17), (-.2, .42, .21)), ((.2, .42, -.17), (.2, .42, .21)))]
    for s in (-1, 1): m.stick('gilt', (s * .19, 0, .2), (s * .195, .42, .2), .03, .03, tint=(1.1, 1.1, 1.1), skip='ab'); m.stick('gilt', (s * .19, 0, -.23), (s * .195, .45, -.17), .03, .03, tint=(1.1, 1.1, 1.1), skip='ab'); m.stick('gilt', (s * .195, .45, -.17), (s * .165, .88, -.25), .028, .026, tint=(1.1, 1.1, 1.1), skip='a')
    m.stick('gilt', (-.185, .87, -.248), (.185, .87, -.248), .06, .026, (0, 1, 0), (1.15, 1.15, 1.15)); m.stick('gilt', (-.18, .58, -.194), (.18, .58, -.194), .03, .02, (0, 1, 0)); [m.stick('gilt', (x, .59, -.196), (x * .9, .85, -.244), .016, .014, skip='ab') for x in (-.1, 0, .1)]
def ice_bucket(m):
    """a silver bucket on a tall stand, two bottles in it and a napkin, 1.05 high"""
    m.turned('silver', (0, .62, 0), [(0, 0), (.08, 0), (.1, .03), (.125, .22), (.135, .23), (.12, .23), (.11, .19), (0, .19)], 14, rep=2, tint=(1.1, 1.08, 1.02)); m.turned('gold', (0, .6, 0), [(.12, 0), (.13, .01), (.12, .02)], 14); [m.tube('gold', smooth([(math.cos(a) * .12, .61, math.sin(a) * .12), (math.cos(a) * .05, .32, math.sin(a) * .05), (math.cos(a) * .17, .0, math.sin(a) * .17)], 2), .009, 5, .4) for a in (.5, 2.6, 4.7)]
    for x, z, l in ((-.03, .02, .16), (.045, -.03, -.22)): d = unit((l, 1, .05)); o = (x, .72, z); m.tube('velvet', [o, add(o, by(d, .16)), add(o, by(d, .2)), add(o, by(d, .28))], lambda t: .036 if t < .5 else .015, 8, .4, (1.2, 1.35, 1.0)); m.tube('gold', [add(o, by(d, .22)), add(o, by(d, .315))], .017, 7, .2, ends=True)
    m.quad('linen', (-.13, .72, .06), (-.02, .7, .13), (-.0, .86, .115), (-.12, .865, .05), ((.1, .9), (.5, .9), (.5, .6), (.1, .6))); m.pillow('plate', (.0, .79, .05), (.12, .05, .08), 2, 4, (1.3, 1.35, 1.4))
def coupe(m, x, y, z, k=1.0): m.turned('plate', (x, y, z), [(.03, 0), (.006, .008), (.005, .055), (.022, .068), (.046, .1)], 6, tint=(2.3, 2.4, 2.4)); m.turned('brass', (x, y, z), [(.043, .094), (0, .094)], 6, tint=(1.9, 1.5, .8))
def glass_tower(m):
    """a tower of champagne glasses on a silver tray, .5 across, .56 high: put it on a table"""
    m.turned('silver', (0, 0, 0), [(.2, 0), (.27, .012), (.27, .02), (.2, .012), (0, .012)], 18, rep=2)
    for l, n in enumerate((4, 3, 2, 1)): [coupe(m, (i - (n - 1) / 2) * .096, .013 + l * .102, (j - (n - 1) / 2) * .096) for i in range(n) for j in range(n) if l == 3 or i in (0, n - 1) or j in (0, n - 1)]
def bar_tray(m):
    """a shaker, a siphon, an ice pail, two glasses and a cloth on a tray, .5 wide: for the counter"""
    m.stick('silver', (-.25, .008, 0), (.25, .008, 0), .32, .014, (0, 0, 1), (1.05, 1.03, 1)); m.turned('silver', (-.15, .015, -.03), [(.035, 0), (.045, .02), (.042, .14), (.03, .17), (.03, .2), (.018, .22), (.018, .24), (0, .245)], 10, tint=(1.15, 1.12, 1.05)); m.turned('plate', (.0, .015, -.06), [(.045, 0), (.055, .02), (.055, .18), (.022, .25), (.022, .27)], 11, tint=(1.0, 1.7, 1.85)); m.turned('silver', (.0, .28, -.06), [(.026, 0), (.026, .05), (.012, .065), (0, .066)], 8); m.tube('silver', smooth([(0, .32, -.05), (0, .33, .02), (0, .27, .04)], 1), .009, 5, .2, ends=True); m.stick('silver', (0, .335, -.06), (.05, .35, -.1), .014, .008)
    m.turned('silver', (.15, .015, -.05), [(.05, 0), (.065, .1), (.07, .105), (.058, .1), (0, .085)], 11, rep=2); m.pillow('plate', (.15, .09, -.05), (.09, .05, .09), 2, 4, (1.3, 1.35, 1.4)); coupe(m, .06, .015, .08); coupe(m, .17, .015, .09); m.pillow('linen', (-.14, .015, .09), (.16, .025, .09), 2, 5)
def rope_posts(m):
    """two brass posts and a crimson rope between them, 1.6 m apart, .96 high; put the next one 1.6 m on"""
    for x in (-.8, .8): m.turned('gold', (x, 0, 0), [(.15, 0), (.15, .02), (.05, .045), (.022, .07), (.022, .84), (.035, .86), (.035, .9), (.015, .91), (.03, .935), (.02, .96), (0, .965)], 12, tint=(1.1, 1.05, 1))
    m.tube('cord', smooth([(-.77, .87, 0), (-.5, .68, 0), (0, .58, 0), (.5, .68, 0), (.77, .87, 0)], 3), .022, 7, .35, (1.15, 1.1, 1.1)); [m.tube('gold', [(s * .78, .875, 0), (s * .72, .835, 0)], .026, 7, .2, ends=True) for s in (-1, 1)]
def cloak_rail(m):
    """a brass rail on wheels with nine evening coats, 1.8 wide, 1.75 high, .5 deep, a shelf of hats over it"""
    for s in (-1, 1): m.tube('gold', [(s * .88, .08, 0), (s * .88, 1.72, 0)], .017, 7, .7); m.tube('gold', [(s * .88, .08, -.24), (s * .88, .08, .24)], .017, 7, .7, ends=True); [m.turned('ebony', (s * .88, .035, z), [(0, -.015), (.035, -.015), (.035, .015), (0, .015)], 8, 'x', (1.4, 1.4, 1.4)) for z in (-.2, .2)]
    m.tube('gold', [(-.88, 1.5, 0), (.88, 1.5, 0)], .015, 7, .7); [m.tube('gold', [(-.88, 1.7, z), (.88, 1.7, z)], .011, 6, .7) for z in (-.12, .0, .12)]; r = random.Random(5)
    for i, (mat, t) in enumerate((('black', 1.5), ('midnight', 1.3), ('camel', 1.0), ('black', 1.7), ('fur', 1.1), ('midnight', 1.5), ('black', 1.4), ('camel', .85), ('midnight', 1.2))):
        x = -.72 + i * .18 + r.uniform(-.02, .02); l = r.uniform(.98, 1.18); w = .23; p = r.uniform(0, 6); g = lambda y, z, s: (x + s * (.028 + .035 * min(1, (1.45 - y) / .5) + .012 * math.sin(z * 26 + p) * (1.45 - y)), y, z); rows = [(1.45, .05), (1.4, .16), (1.3, .21), (.95, .2), (1.45 - l, w)]; m.tube('gold', [(x, 1.44, 0), (x, 1.53, 0)], .005, 4, .1)
        for (y0, w0), (y1, w1) in zip(rows, rows[1:]):
            for k in range(4):
                a, b = k / 4 * 2 - 1, (k + 1) / 4 * 2 - 1
                for s in (-1, 1): q = [g(y1, a * w1, s), g(y1, b * w1, s), g(y0, b * w0, s), g(y0, a * w0, s)]; u = [(FOLD((z / .46 + .5)), FOLD((1.45 - y) / .8)) for y, z in ((y1, a * w1), (y1, b * w1), (y0, b * w0), (y0, a * w0))]; m.quad(mat, *(q if s < 0 else [q[1], q[0], q[3], q[2]]), u if s < 0 else [u[1], u[0], u[3], u[2]], (t, t, t))
            for s in (-1, 1): q = [g(y1, s * w1, -s), g(y1, s * w1, s), g(y0, s * w0, s), g(y0, s * w0, -s)]; m.quad(mat, *(q if s > 0 else q), tint=(t, t, t))
        if mat in ('black', 'midnight') and i % 2 == 0: m.tube('fur', [(x, 1.42, -.1), (x, 1.46, 0), (x, 1.42, .1), (x, 1.2, .19)], .045, 6, .3, (1.0, .95, .9), ends=True)
    for x, mat, t in ((-.55, 'black', 1.8), (.05, 'camel', 1.0), (.5, 'midnight', 1.4)): m.turned(mat, (x, 1.712, 0), [(.15, .01), (.15, 0), (.095, .015), (.09, .1), (.05, .12), (0, .105)], 12, tint=(t, t, t)); m.turned('ebony', (x, 1.712, 0), [(.097, .015), (.095, .045)], 12, tint=(.8, .8, .8))
def palm_pot(m):
    """a palm in a brass pot, 1.7 high, 1.6 across"""
    m.turned('gold', (0, 0, 0), [(.12, 0), (.17, .04), (.2, .2), (.17, .34), (.19, .37), (.17, .37), (.15, .32), (0, .32)], 14, rep=2, tint=(.95, .9, .85)); r = random.Random(9); [m.tube('fur', [(x, .3, z), (x * 1.6, .98 + h, z * 1.6)], lambda t: .03 - .008 * t, 6, .3, (.7, .75, .55)) for x, z, h in ((.03, .02, .1), (-.04, .03, 0), (.0, -.05, .22))]
    for i in range(12):
        a = i * 2.4 + r.uniform(-.2, .2); c, s = math.cos(a), math.sin(a); L = r.uniform(.6, .85); rise = r.uniform(1.0, 2.1); o = (c * .04, 1.0 + .012 * i, s * .04); f = lambda t: add(o, (c * L * t, rise * t - (rise * .62 + .2) * t * t, s * L * t)); m.tube('leaflet', [f(t) for t in (0, .35, .7, 1)], .007, 3, .3, (.9, 1, .7)); k = 9
        for j in range(k):
            t = .2 + .78 * j / (k - 1); p = f(t); d = unit(sub(f(t + .02), f(t - .02))); l = .3 * math.sin(math.pi * (.18 + .75 * t)) ** .8 * L / .75
            for q in (-1, 1): side = unit(add(by(unit(cross(d, (0, 1, 0))), q), by(d, .55))); e = add(p, add(by(side, l), (0, -.32 * l, 0))); w = by(d, .017); g = r.uniform(.8, 1.2); Q = [sub(p, w), add(p, w), add(e, by(w, .25)), sub(e, by(w, .25))]; Q = Q if q < 0 else [Q[1], Q[0], Q[3], Q[2]]; m.quad('leaflet', *Q, ((.02, .1), (.02, .9), (.98, .9), (.98, .1)), (2.3 * g, 2.4 * g, 1.9 * g), [unit((side[0] * .3, 1, side[2] * .3))] * 4)
def ash_stand(m):
    """an ash stand, .66 high"""
    m.turned('gold', (0, 0, 0), [(.12, 0), (.12, .015), (.03, .04), (.012, .07), (.012, .56), (.03, .6)], 12); m.turned('ebony', (0, .6, 0), [(.03, 0), (.1, .02), (.115, .06), (.1, .06), (.08, .03), (0, .03)], 12, tint=(1.8, 1.8, 1.8)); m.turned('plate', (0, .632, 0), [(.075, 0), (0, .003)], 10, tint=(.8, .8, .8)); m.tube('cream', [(.04, .64, .03), (.1, .665, .07)], .005, 5, .1, ends=True)
def lacquer_screen(m):
    """four panels of black lacquer with cranes, 2 m wide, 1.8 high, standing in folds"""
    x, z, w = -.93, .1, .48
    for i in range(4):
        s = 1 if i % 2 else -1; a = math.radians(15) * s; dx, dz = w * math.cos(a), w * math.sin(a); n = (-math.sin(a), 0, math.cos(a)); P = lambda t, y, o=0: (x + dx * t + n[0] * o, y, z + dz * t + n[2] * o); u = ((.02, .98), (.98, .98), (.98, .02), (.02, .02)); u = u if i % 2 == 0 else [u[1], u[0], u[3], u[2]]; m.quad('crane', P(.03, .5, .011), P(.97, .5, .011), P(.97, 1.5, .011), P(.03, 1.5, .011), u, (1.2, 1.2, 1.2))
        for lo, hi in ((.1, .5), (1.5, 1.77)): m.quad('ebony', P(.03, lo, .01), P(.97, lo, .01), P(.97, hi, .01), P(.03, hi, .01), tint=(1.5, 1.4, 1.4))
        m.quad('ebony', P(.97, .1, -.01), P(.03, .1, -.01), P(.03, 1.77, -.01), P(.97, 1.77, -.01), tint=(1.5, 1.4, 1.4)); [m.stick('gold', P(.03, y, .012), P(.97, y, .012), .012, .008, (0, 1, 0), (.9, .85, .8)) for y in (.5, 1.5)]; [m.stick('ebony', P(t, 0), P(t, 1.8), .03, .03, (dx, 0, dz), (1.6, 1.5, 1.5)) for t in (.0, 1.0)]; [m.stick('ebony', P(0, y), P(1, y), .04, .026, (0, 1, 0), (1.6, 1.5, 1.5)) for y in (.1, 1.78)]; x, z = x + dx, z + dz


# ---- the servants' lane: nothing deeper than .55 ----
def linen_trolley(m):
    """a trolley of folded linen, a full bag at its end, 1.3 wide, .5 deep, 1.1 high"""
    for y in (.18, .55, .92): m.stick('plate', (-.42, y, 0), (.42, y, 0), .46, .018, (0, 0, 1), (.8, .8, .8))
    [m.tube('plate', [(x, .1, z), (x, 1.02, z)], .012, 6, .5) for x in (-.41, .41) for z in (-.21, .21)]; m.tube('plate', smooth([(.42, 1.02, -.21), (.5, 1.06, -.2), (.5, 1.06, .2), (.42, 1.02, .21)], 1), .012, 6, .5); [m.turned('ebony', (x, .05, z), [(0, -.014), (.05, -.014), (.05, .014), (0, .014)], 9, 'z', (1.3, 1.3, 1.3)) for x in (-.38, .38) for z in (-.19, .19)]; r = random.Random(6)
    for y, hs in ((.19, (.3, .22, .3)), (.56, (.28, .32, .16)), (.93, (.14, .2, .08))):
        for i, h in enumerate(hs): x = -.27 + i * .27 + r.uniform(-.01, .01); z = r.uniform(-.015, .015); m.outside('linen', (x - .125, y, z - .19), (x + .125, y + h, z + .19), 'xXzZ', (1.0, 1.0, .97), ((.02, .98), (.98, .98), (.98, .98 - h * 2.6), (.02, .98 - h * 2.6))); m.outside('cream', (x - .125, y, z - .19), (x + .125, y + h, z + .19), 'Y', (1.05, 1.08, 1.1))
    m.pillow('cream', (-.62, .22, 0), (.34, .66, .42), 4, 3, (.85, .85, .82)); m.tube('gold', [(-.79, .84, -.2), (-.45, .84, -.2), (-.45, .84, .2), (-.79, .84, .2)], .011, 5, .5, closed=True)
def plate_rack(m):
    """a wall rack of dinner plates over a shelf of cups and domed covers, 1.4 wide, 1.15 high, .28 deep"""
    for y in (.04, .5, .86, 1.12): m.stick('crate', (-.7, y, .14), (.7, y, .14), .26, .025, (0, 0, 1), (.62, .56, .5), size=1.2)
    [m.stick('crate', (x, 0, .14), (x, 1.13, .14), .26, .025, (0, 0, 1), (.62, .56, .5)) for x in (-.7, .7)]
    for y, n, R in ((.515, 13, .155), (.875, 17, .11)):
        for i in range(n): x = -.62 + i * 1.24 / (n - 1); m.turned('cream', (x, y + R, .14), [(R, .012), (R * .6, 0), (0, 0)], 9, 'x', (1.1, 1.15, 1.2)); m.turned('cream', (x + .003, y + R, .14), [(R * .6, 0), (R, .012)], 9, 'x', (.95, 1, 1.05)); (m.stick('crate', (x + .045, y, .25), (x + .045, y + R * 1.5, .25), .012, .012, tint=(.7, .6, .55), skip='ab') if i < n - 1 else None)
    for i, x in enumerate((-.52, -.2, .14)): m.turned('silver', (x, .055, .14), [(.125, 0), (.125, .02), (.11, .08), (.06, .125), (.012, .135), (.02, .16), (0, .17)], 13, rep=2, tint=(1.1, 1.08, 1.05))
    for i in range(3): [m.turned('cream', (.38 + i * .11, .055 + k * .045, .15), [(.02, 0), (.04, .05), (.035, .05), (0, .02)], 8, tint=(1.1, 1.15, 1.2)) for k in range(3 - i % 2)]
def bell_board(m):
    """twelve bells on springs over little windows, 1.5 wide, .6 high: which room calls"""
    m.slab('crate', (-.75, .08, 0), (.75, .6, .03), tint=(.4, .36, .33), size=1.2); [m.stick('crate', a, b, .045, .05, s, (.7, .6, .55)) for a, b, s in (((-.77, .6, .025), (.77, .6, .025), (0, 1, 0)), ((-.77, .08, .025), (.77, .08, .025), (0, 1, 0)), ((-.75, .08, .025), (-.75, .6, .025), (1, 0, 0)), ((.75, .08, .025), (.75, .6, .025), (1, 0, 0)))]
    for i in range(12):
        x, y = -.62 + (i % 6) * .248, .52 - (i // 6) * .25; m.tube('brass', smooth([(x, y, .03), (x, y + .03, .08), (x + .02, y - .03, .1), (x + .02, y - .06, .1)], 1), .005, 4, .2, (1.1, 1, .9)); m.turned('brass', (x + .02, y - .115, .1), [(.036, 0), (.03, .02), (.022, .045), (0, .056)], 9, tint=(1.15, 1.1, 1)); c = 'cord' if i == 7 else 'cream'; m.quad(c, (x - .045, y - .16, .032), (x + .045, y - .16, .032), (x + .045, y - .125, .032), (x - .045, y - .125, .032), tint=(1, 1, 1) if i == 7 else (.9, .9, .85))
    m.tube('brass', [(-.7, .57, .05), (.7, .57, .05)], .006, 4, .4)
def bottle_crates(m):
    """three crates of bottles, two on each other, 1.15 wide, .42 deep, .72 high"""
    def crate(x, y, z, a=0): c, s = math.cos(a), math.sin(a); p = lambda u, h, v: (x + u * c + v * s, y + h, z - u * s + v * c); X, Z, H = .27, .19, .34; m.quad('bottles', p(-X, 0, Z), p(X, 0, Z), p(X, H, Z), p(-X, H, Z), tint=(1.1, 1.1, 1.1)); m.quad('crate', p(X, 0, Z), p(X, 0, -Z), p(X, H, -Z), p(X, H, Z), tint=(.9, .9, .9)); m.quad('crate', p(-X, 0, -Z), p(-X, 0, Z), p(-X, H, Z), p(-X, H, -Z), tint=(.9, .9, .9)); m.quad('crate', p(X, 0, -Z), p(-X, 0, -Z), p(-X, H, -Z), p(X, H, -Z), tint=(.8, .8, .8)); m.quad('ebony', p(-X, H - .05, Z), p(X, H - .05, Z), p(X, H - .05, -Z), p(-X, H - .05, -Z), tint=(.8, .7, .6)); [m.turned('velvet', p(-.2 + i * .1, H - .07, -.12 + j * .12), [(.034, .02), (.034, .06), (.014, .11), (.014, .15)], 5, tint=((1.5, 1.7, 1.2) if (i + j) % 3 else (2.2, 1.2, .7))) for i in range(5) for j in range(3)]
    crate(-.29, 0, 0); crate(.29, 0, .01, .06); crate(-.24, .34 + .085, 0, -.05)


THINGS = [grand_piano, piano_bench, double_bass, sax_stand, band_stand, drum_kit, chandelier, glass_sconce, gilt_chair, ice_bucket, glass_tower, bar_tray, rope_posts, cloak_rail, palm_pot, ash_stand, lacquer_screen, linen_trolley, plate_rack, bell_board, bottle_crates]
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for make in THINGS:
        m = Ball(); make(m); m.save(f'{OUT}/things/{make.__name__}.glb'); Q = [p for q in m.parts.values() for p in q[0]]; print(f"{make.__name__:16}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)), [round((max(p[k] for p in Q) + min(p[k] for p in Q)) / 2 if k != 1 else min(p[1] for p in Q), 3) for k in range(3)])
