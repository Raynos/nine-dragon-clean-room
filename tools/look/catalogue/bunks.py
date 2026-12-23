"""What Coffin Row is made of: homes the size of a bed, to stack side by side and three high, their curtains, lamps, shoes and numbers, a ladder,
and the few things one owns there. All of it wears one painted sheet of sixteen surfaces, and a few of the village's.

  python3 -I tools/look/catalogue/bunks.py <painted> <out>    then make.mjs with coffin-row.json"""
import math, os, random, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import village
from own import SONG
from village import Village, add, by, cross, sub, unit, W
PAINTED, OUT = sys.argv[1:3]
SHEET = Image.open(f'{PAINTED}/bunks/mockup.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
CELLS = ['jade', 'ply', 'chipped', 'wire', 'flowers', 'indigo', 'mat', 'lining', 'quilt', 'ticking', 'leather', 'canvas', 'enamel', 'plastic', 'oldbrass', 'planks']
village.ACROSS.add('planks')
UP = ((.02, .98), (.98, .98), (.98, .02), (.02, .02))
FOLD = lambda t: .02 + .96 * abs((t + 1) % 2 - 1)


class Bunk(Village):
    # (of the plywood only a part with no drawing pins in it: they would come again on every board)
    def save(self, path):
        for m in self.parts:
            if m in CELLS: i = CELLS.index(m); x, y = i % 4 * 256, i // 4 * 256; self.pictures['b_' + m] = SHEET.crop((312, 56, 460, 186) if m == 'ply' else (x + 6, y + 6, x + 250, y + 250)).resize((256, 256), Image.LANCZOS)
        self.parts = {('b_' + m if m in CELLS else m): q for m, q in self.parts.items()}; own = self.pictures; self.pictures = {}
        self.save_with(path, own)

    def sheet3(self, m, a, b, c, d, uv=UP, tint=W, back=.6):
        """thin cloth: the game draws it from both sides"""
        self.quad(m, a, b, c, d, uv, tint)

    def inside(self, m, lo, hi, sides, tint=W, uv=UP):
        """walls of a box seen from within"""
        (x, y, z), (X, Y, Z) = lo, hi
        for s in sides: self.quad(m, *{'x': [(x, y, Z), (x, y, z), (x, Y, z), (x, Y, Z)], 'X': [(X, y, z), (X, y, Z), (X, Y, Z), (X, Y, z)], 'z': [(x, y, z), (X, y, z), (X, Y, z), (x, Y, z)], 'y': [(x, y, Z), (X, y, Z), (X, y, z), (x, y, z)], 'Y': [(x, Y, z), (X, Y, z), (X, Y, Z), (x, Y, Z)]}[s], uv, tint)

    def outside(self, m, lo, hi, sides, tint=W, uv=UP):
        (x, y, z), (X, Y, Z) = lo, hi
        for s in sides: self.quad(m, *{'x': [(x, y, z), (x, y, Z), (x, Y, Z), (x, Y, z)], 'X': [(X, y, Z), (X, y, z), (X, Y, z), (X, Y, Z)], 'z': [(X, y, z), (x, y, z), (x, Y, z), (X, Y, z)], 'Z': [(x, y, Z), (X, y, Z), (X, Y, Z), (x, Y, Z)], 'y': [(x, y, z), (X, y, z), (X, y, Z), (x, y, Z)], 'Y': [(x, Y, Z), (X, Y, Z), (X, Y, z), (x, Y, z)]}[s], uv, tint)


# ---- a home the size of a bed: 1.25 wide, .85 high, 2.2 deep, open to +z ----
X, H, Z, P = .625, .85, 1.1, .035
def shell(m, lined=True, posts=True):
    m.outside('jade', (-X, 0, -Z), (X, H, Z), 'xXzY'); m.outside('ply', (-X, 0, -Z), (X, H, Z), 'y', (.6, .6, .6)); q = 'lining' if lined else 'ply'; k = (.92, .9, .86)
    m.inside(q, (-X + .02, .05, -Z + .03), (X - .02, H - .03, Z), 'xX', k, ((.02, .7), (.98, .7), (.98, .1), (.02, .1))); m.inside(q, (-X + .02, .05, -Z + .03), (X - .02, H - .03, Z), 'z', (.7, .68, .64)); m.inside('ply', (-X + .02, .05, -Z + .03), (X - .02, H - .03, Z), 'Y', (.6, .57, .52)); m.inside('planks', (-X + .02, .05, -Z + .03), (X - .02, H - .03, Z), 'y', (.8, .78, .75))
    if posts:
        for s in (-1, 1): m.stick('chipped', (s * (X - P / 2), 0, Z - P / 2), (s * (X - P / 2), H, Z - P / 2), P, P, skip='abd')
        m.stick('chipped', (-X + P, .03, Z - P / 2), (X - P, .03, Z - P / 2), P, .06, (0, 0, 1), skip='ab'); m.stick('chipped', (-X + P, H - .018, Z - P / 2), (X - P, H - .018, Z - P / 2), P, .036, (0, 0, 1), skip='ab')
def bedding(m, mat, side, tint=W):
    """a mat, a quilt thrown back, a pillow at the far end"""
    m.slab('ticking', (-X + .1, .05, -Z + .08), (X - .1, .1, Z - .1), 'z', (.9, .88, .84), skip='abd'); m.quad('mat', (-X + .1, .102, Z - .1), (X - .1, .102, Z - .1), (X - .1, .102, -Z + .08), (-X + .1, .102, -Z + .08))
    m.pillow('ticking', (.05 * side, .1, -Z + .3), (.55, .11, .3), 3, 2.6); n, k = 4, 3; f = lambda u, v: ((-.42 + .84 * u) + .03 * side * math.sin(v * 5), .125 + .05 * math.sin(u * 5.5 + v * 2) ** 2 + .07 * math.sin(math.pi * v) * (.6 + .4 * math.sin(u * 4)), .82 - 1.15 * v + .12 * side * u)
    for i in range(n):
        for j in range(k): c = [(i / n, j / k), ((i + 1) / n, j / k), ((i + 1) / n, (j + 1) / k), (i / n, (j + 1) / k)]; g = lambda u, v: unit(cross(sub(f(u + .02, v), f(u - .02, v)), sub(f(u, v + .02), f(u, v - .02)))); m.quad(mat, *[f(*q) for q in c], [(FOLD(u * 1.3), 1 - FOLD(v * 1.6)) for u, v in c], tint, [g(*q) for q in c])
    a, b = f(0, 0), f(1, 0)
    for i in range(n): p, q = f(i / n, 0), f((i + 1) / n, 0); m.quad(mat, (p[0], .1, p[2] + .015), (q[0], .1, q[2] + .015), q, p, ((FOLD(i / n * 1.3), .98), (FOLD((i + 1) / n * 1.3), .98), (FOLD((i + 1) / n * 1.3), .9), (FOLD(i / n * 1.3), .9)), by(tint, .75))
def shelf(m, s, z0=-.95, z1=-.35):
    """a board along one wall with a mug, a tin and a box"""
    a, b = sorted((s * (X - .02), s * (X - .17))); m.slab('ply', (a, .52, z0), (b, .535, z1), 'z'); c = (a + b) / 2; m.turned('enamel', (c, .535, z1 - .08), [(.032, 0), (.036, .07), (.03, .07), (.028, .015), (0, .015)], 8); m.turned('oldbrass', (c, .535, z1 - .2), [(.04, 0), (.04, .1), (0, .1)], 8); m.slab('lining', (a + .02, .535, z0 + .05), (b - .02, .62, z0 + .25), tint=(.85, .6, .45), skip='')
def hung(m, s, mat, z=.35):
    """a shirt on a nail"""
    x = s * (X - .035); w = -s
    q = [(x, .3, z + .2 * s), (x, .3, z - .2 * s), (x, .74, z - .13 * s), (x, .74, z + .13 * s)]; q = q if s > 0 else q; m.quad(mat, *(q if cross(sub(q[1], q[0]), sub(q[3], q[0]))[0] * w > 0 else [q[1], q[0], q[3], q[2]]), ((.1, .95), (.6, .95), (.55, .1), (.15, .1))); m.tube('oldbrass', [(s * (X - .02), .76, z), (x - .03 * s, .755, z)], .005, 4)
def bed_home(m): shell(m); bedding(m, 'quilt', 1); shelf(m, -1); hung(m, 1, 'indigo')
def bed_home_b(m):
    shell(m); bedding(m, 'flowers', -1, (.95, .9, .86)); shelf(m, 1, -.7, .2); hung(m, -1, 'canvas', .1); m.slab('ply', (-X + .1, .1, Z - .42), (-X + .42, .3, Z - .12), 'x', (1.1, .95, .8), skip='b'); m.stick('leather', (-X + .11, .2, Z - .118), (-X + .41, .2, Z - .118), .03, .006, (0, 1, 0), skip='ab')
def bed_home_bare(m): shell(m, False)
def bed_home_mesh(m):
    """a wire front, half of it slid open"""
    shell(m); bedding(m, 'indigo', 1, (.9, .9, .95)); z = Z - .012; m.quad('wire', (-X + P, .06, z), (.02, .06, z), (.02, H - .036, z), (-X + P, H - .036, z), ((.02, .98), (.8, .98), (.8, .02), (.02, .02))); m.quad('wire', (.02, .06, z - .004), (-X + P, .06, z - .004), (-X + P, H - .036, z - .004), (.02, H - .036, z - .004), tint=(.6, .6, .6)); m.stick('chipped', (.02, .06, z), (.02, H - .036, z), .025, .02, skip='ab'); m.stick('chipped', (-X + P, .43, z + .004), (.02, .43, z + .004), .02, .012, (0, 1, 0), skip='ab')
def bed_home_shut(m):
    """two board doors with a hasp and a padlock"""
    m.outside('jade', (-X, 0, -Z), (X, H, Z), 'xXzY'); m.outside('ply', (-X, 0, -Z), (X, H, Z), 'y', (.6, .6, .6))
    for s in (-1, 1): m.stick('chipped', (s * (X - P / 2), 0, Z - P / 2), (s * (X - P / 2), H, Z - P / 2), P, P, skip='abd'); a, b = sorted((s * .004, s * (X - P))); m.quad('jade', (a, .06, Z - .014), (b, .06, Z - .014), (b, H - .036, Z - .014), (a, H - .036, Z - .014), ((.02, .98), (.7, .98), (.7, .02), (.02, .02)), (.92, .95, .9)); [m.stick('ply', (a + .02, y, Z - .008), (b - .02, y, Z - .008), .05, .012, (0, 1, 0), skip='ab') for y in (.17, .7)]; [m.slab('rust', (s * (X - .1) - .05, y - .012, Z - .003), (s * (X - .1) + .05, y + .012, Z + .001)) for y in (.17, .7)]
    m.inside('hole', (-.004, .06, Z - .02), (.004, H - .036, Z), 'z', (.02, .018, .015))
    for y in (.03, H - .018): m.stick('chipped', (-X + P, y, Z - P / 2), (X - P, y, Z - P / 2), P, .06 if y < .1 else .036, (0, 0, 1), skip='ab')
    m.slab('rust', (-.07, .43, Z - .006), (.06, .46, Z - .001)); m.slab('oldbrass', (-.022, .37, Z - .012), (.022, .42, Z)); m.tube('chipped', [(-.013, .42, Z - .006), (-.013, .442, Z - .004), (.013, .442, Z - .004), (.013, .42, Z - .006)], .004, 4)
def curtain(m, mat, open_=0.0):
    """it hangs on a wire from its top, 1.19 wide, .76 high; the wire is part of it"""
    n = 9; w = 1.17 * (1 - open_); f = lambda i: (-.585 + w * i / n, .018 * (1 if i % 2 else -1) * (1 + open_)); N = lambda i: unit((-(1 if i % 2 else -1) * 0, 0, 1))
    for i in range(n): (x0, z0), (x1, z1) = f(i), f(i + 1); k = .82 if i % 2 else 1.05; b = .012 * math.sin(i * 2.1); m.sheet3(mat, (x0, -.76 + b, z0 * 1.4), (x1, -.76 + .012 * math.sin((i + 1) * 2.1), z1 * 1.4), (x1, -.012, z1 * .6), (x0, -.012, z0 * .6), ((FOLD(i / n * 1.5), .98), (FOLD((i + 1) / n * 1.5), .98), (FOLD((i + 1) / n * 1.5), .02), (FOLD(i / n * 1.5), .02)), (k, k, k))
    m.tube('rust', [(-.595, -.006, 0), (0, -.012, 0), (.595, -.006, 0)], .004, 4)
def bed_curtain(m): curtain(m, 'flowers')
def bed_curtain_half(m): curtain(m, 'flowers', .62)
def bed_curtain_indigo(m): curtain(m, 'indigo')
def bed_wall_far(m):
    """six homes as one flat front for the cliff, 2.5 by 2.55 m, its back at z 0"""
    m.quad('jade', (-1.25, 0, .02), (1.25, 0, .02), (1.25, 2.55, .02), (-1.25, 2.55, .02), tint=(.8, .85, .8)); front = [('flowers', W), ('lining', (.16, .14, .12)), ('indigo', W), ('wire', W), ('jade', (1.1, 1.12, 1.05)), ('lining', (.24, .2, .16))]
    for k, (mat, t) in enumerate(front): x, y = (k % 2) * 1.25 - 1.25 + .035, k // 2 * .85 + .06; m.quad(mat, (x, y, .03), (x + 1.18, y, .03), (x + 1.18, y + .755, .03), (x, y + .755, .03), tint=t)
    for y in (.0, .85, 1.7): m.quad('chipped', (-1.25, y, .045), (1.25, y, .045), (1.25, y + .055, .045), (-1.25, y + .055, .045), ((.02, .6), (.98, .6), (.98, .5), (.02, .5)))
    m.quad('chipped', (-.03, 0, .046), (.03, 0, .046), (.03, 2.55, .046), (-.03, 2.55, .046), ((.4, .98), (.5, .98), (.5, .02), (.4, .02)))


# ---- light, shoes, numbers ----
def bunk_lamp(m):
    """a tin shade on a bent wire that hooks over a front frame; its bulb is a piece of its own"""
    m.tube('rust', [(0, -.02, -.1), (0, 0, -.1), (0, 0, -.02), (0, -.03, 0), (0, -.06, 0)], .005, 4); m.turned('chipped', (0, 0, 0), [(.018, -.06), (.022, -.1), (.075, -.15), (.08, -.158)][::-1], 10, tint=(.75, .85, .8)); m.turned('chipped', (0, 0, 0), [(.018, -.064), (.02, -.102), (.072, -.153)], 10, tint=(1, .95, .85)); m.turned('oldbrass', (0, 0, 0), [(.0, -.125), (.012, -.122), (.014, -.09)], 7)
def bunk_lamp_bulb(m): m.turned('glow', (0, 0, 0), [(0, -.058), (.019, -.048), (.026, -.028), (.016, -.006), (.01, 0)], 8, tint=(1, .74, .42))
def lamp_cable(m):
    """a cable with a socket in its middle, 1.25 m, cable beside cable"""
    m.tube('leather', [(-.625, 0, 0), (-.3, -.03, 0), (0, -.045, 0), (.3, -.03, 0), (.625, 0, 0)], .006, 4, tint=(.4, .38, .36)); m.turned('plastic', (0, 0, 0), [(.0, -.085), (.017, -.085), (.017, -.05), (.008, -.038)], 7, tint=(.4, .38, .36)); [m.slab('oldbrass', (x - .012, -.008, -.008), (x + .012, .012, .008)) for x in (-.615, .615)]
def shoe(m, at, turn, mat, tint=W, size=1.0, low=False):
    c, s = math.cos(turn), math.sin(turn); p = lambda x, y, z: add(at, ((x * c + z * s) * size, y * size, (z * c - x * s) * size)); L = [(-.125, .026), (-.07, .036), (.03, .036), (.09, .046), (.13, .03)]; T = [.075, .07, .062, .038, .024] if not low else [.022, .022, .022, .022, .022]
    for i in range(4):
        (z0, w0), (z1, w1), h0, h1 = L[i], L[i + 1], T[i], T[i + 1]; u = (i / 4, (i + 1) / 4)
        for q in (-1, 1): a = [p(q * w0, 0, z0), p(q * w1, 0, z1), p(q * w1 * .7, h1, z1), p(q * w0 * .7, h0, z0)]; m.quad(mat, *(a if q < 0 else [a[1], a[0], a[3], a[2]]), ((u[0], .9), (u[1], .9), (u[1], .5), (u[0], .5)), by(tint, .85))
        hole = i == 0 and not low; m.quad(mat, p(-w0 * .7, h0, z0), p(-w1 * .7, h1, z1), p(w1 * .7, h1, z1), p(w0 * .7, h0, z0), ((.2, .9), (.2, .5), (.6, .5), (.6, .9)), by(tint, .25 if hole else 1.05))
    m.quad(mat, p(L[0][1], 0, L[0][0]), p(-L[0][1], 0, L[0][0]), p(-L[0][1] * .7, T[0], L[0][0]), p(L[0][1] * .7, T[0], L[0][0]), tint=by(tint, .8)); m.quad(mat, p(-L[4][1], 0, L[4][0]), p(L[4][1], 0, L[4][0]), p(L[4][1] * .7, T[4], L[4][0]), p(-L[4][1] * .7, T[4], L[4][0]), tint=by(tint, .8))
    if low: m.quad('plastic', p(-.036, .022, .02), p(-.036, .022, .07), p(0, .055, .06), p(0, .055, .03), tint=tint); m.quad('plastic', p(0, .055, .03), p(0, .055, .06), p(.036, .022, .07), p(.036, .022, .02), tint=tint)
SHOES = [('leather', W, False), ('canvas', W, False), ('plastic', (.9, .55, .45), True), ('canvas', (1.6, 1.5, 1.35), False), ('leather', (.6, .5, .45), False), ('plastic', W, True), ('leather', (1.25, 1.05, .85), False)]
def pairs(m, y, z, n, x0, step, first, r):
    for i in range(n): mat, t, low = SHOES[(first + i * 3) % 7]; k = r.uniform(.84, 1.0); a = math.pi + r.uniform(-.25, .25); x = x0 + i * step; shoe(m, (x - .045 * k, y, z), a, mat, t, k, low); shoe(m, (x + .05 * k, y, z + r.uniform(-.03, .03)), a + r.uniform(-.2, .2), mat, t, k, low)
def shoe_row(m): m.stick('planks', (-.62, .02, 0), (.62, .02, 0), .32, .03, (0, 0, 1)); [m.slab('ply', (x - .02, 0, -.14), (x + .02, .006, .14)) for x in (-.5, .5)]; pairs(m, .035, 0, 5, -.49, .245, 0, random.Random(3))
def shoe_shelf(m):
    """a narrow shelf with two boards, .8 by .3 by .5 m"""
    r = random.Random(8)
    for x in (-.4, .4): m.slab('ply', (x - .012, 0, -.15), (x + .012, .5, .15), 'y', skip='')
    for j, y in enumerate((.06, .3)): m.slab('ply', (-.39, y, -.15), (.39, y + .016, .15), 'x', skip='ab'); pairs(m, y + .016, 0, 3 - j, -.25, .25, 2 + j * 3, r)
    m.slab('ply', (-.41, .5, -.155), (.41, .518, .155), 'x'); m.turned('enamel', (.2, .518, 0), [(.05, 0), (.085, .05), (.08, .05), (.045, .008), (0, .008)], 9)
NUMBERS = (107, 214, 318, 352, 406, 431, 529, 618, 744, 873)
def number(m, k):
    cell = SHEET.crop((6, 870, 250, 1010)).resize((192, 96)); d = ImageDraw.Draw(cell); f = SONG(66); d.rectangle((5, 5, 186, 90), outline=(44, 62, 92), width=4); d.text((96, 47), str(NUMBERS[k]), fill=(38, 52, 80), font=f, anchor='mm'); m.pictures[f'number{k}'] = cell.resize((256, 128))
    m.quad(f'number{k}', (-.06, 0, .006), (.06, 0, .006), (.06, .06, .006), (-.06, .06, .006)); m.outside('chipped', (-.06, 0, 0), (.06, .06, .006), 'xXyY', (.8, .8, .85))


# ---- what one owns, and what leans outside ----
def bunk_ladder(m):
    """a ladder of 1.7 m that hooks over a frame, .36 wide; its hooks look to -z"""
    for s in (-1, 1): m.stick('ply', (s * .165, 0, .0), (s * .165, 1.7, .0), .028, .05, skip=''); m.tube('rust', [(s * .165, 1.56, -.022), (s * .165, 1.63, -.05), (s * .165, 1.63, -.1), (s * .165, 1.58, -.105)], .008, 5, ends=True)
    for i in range(6): m.tube('ply', [(-.16, .2 + i * .27, 0), (.16, .2 + i * .27, 0)], .015, 6, .5, tint=(.85, .8, .72))
def clip_fan(m):
    """a small fan on a clip, .2 across and .3 high"""
    m.slab('plastic', (-.025, 0, -.04), (.025, .012, .05)); m.slab('plastic', (-.025, .03, -.04), (.025, .042, .05)); m.slab('rust', (-.02, .012, -.03), (.02, .03, -.02)); m.tube('chipped', [(0, .04, 0), (0, .12, -.01), (0, .19, -.02)], .007, 5); m.turned('plastic', (0, .2, -.015), [(0, -.06), (.03, -.055), (.036, -.01), (.03, .015), (0, .018)], 9, 'z'); c = (0, .2, .025)
    for i in range(3):
        a = i / 3 * math.tau; f = lambda e, r, z: add(c, (math.cos(e) * r, math.sin(e) * r, z)); m.sheet3('plastic', f(a, .015, 0), f(a + .1, .078, -.01), f(a + .95, .08, .012), f(a + 1.1, .02, .008), tint=(1.35, 1.4, 1.35), back=.9)
    for z, r in ((-.005, .1), (.045, .1), (.055, .06)): m.tube('chipped', [add(c, (math.cos(i / 14 * math.tau) * r, math.sin(i / 14 * math.tau) * r, z)) for i in range(14)], .003, 3, closed=True)
    for i in range(9): a = i / 9 * math.tau; q = lambda r, z: add(c, (math.cos(a) * r, math.sin(a) * r, z)); m.tube('chipped', [q(.02, .058), q(.06, .056), q(.1, .045), q(.1, -.005), q(.035, -.03)], .0018, 3)
    m.turned('plastic', add(c, (0, 0, .055)), [(.02, 0), (.018, .006), (0, .007)], 8, 'z')
def rice_cooker(m):
    """a rice cooker for one, .22 across and .22 high"""
    m.turned('enamel', (0, 0, 0), [(.085, 0), (.1, .012), (.105, .13), (.108, .145), (.1, .15)], 14, rep=1); m.turned('chipped', (0, 0, 0), [(.103, .15), (.095, .165), (.05, .185), (.0, .19)], 14, tint=(1.05, 1.05, 1.05)); m.turned('plastic', (0, .188, 0), [(.012, 0), (.02, .012), (.018, .026), (0, .03)], 8, tint=(.4, .38, .36)); m.slab('plastic', (-.025, .025, .098), (.025, .06, .112), tint=(.4, .38, .36)); m.slab('chipped', (-.008, .03, .112), (.008, .042, .122), tint=(1, .35, .25))
    for s in (-1, 1): m.slab('plastic', (min(s * .1, s * .135), .115, -.03), (max(s * .1, s * .135), .13, .03), tint=(.4, .38, .36))
def bed_iron(m):
    """one of a pair: a flat bed slat, blunt, its end turned to a small hook on the flat side; .46 long. The hand holds at .06 from its foot"""
    k = (1.25, 1.2, 1.15); m.stick('rust', (0, 0, 0), (0, .425, 0), .035, .006, tint=k); p = [(0, .42, 0), (0, .447, .004), (0, .457, .018), (0, .452, .034), (0, .436, .041)]
    for a, b in zip(p, p[1:]): m.stick('rust', a, b, .035, .006, tint=k)
    for i in range(6): m.stick('ticking' if i % 2 else 'canvas', (0, .002 + i * .0195, 0), (0, .0235 + i * .0195, 0), .043 + .002 * (i % 2), .016, tint=(.7, .62, .55), skip='ab' if i not in (0, 5) else '')
    for y in (.2, .33): m.turned('oldbrass', (0, y, .003), [(.006, 0), (0, .004)], 6, 'z')
def bunk_cupboard(m):
    """a worn cupboard, 1.1 wide, .8 deep, 2.4 high: two doors, one ajar on its dark inside, a drawer below, bundles on its top"""
    X, Z, H = .55, .38, 2.2; m.outside('jade', (-X, .08, -Z), (X, H, Z), 'xX', (.95, .97, .92)); m.outside('ply', (-X, .08, -Z), (X, H, Z), 'zy', (.7, .68, .64)); m.outside('ply', (-X - .015, H, -Z - .01), (X + .015, H + .025, Z + .015), 'xXzZYy')
    for x in (-X + .04, X - .04):
        for z in (-Z + .04, Z - .04): m.stick('jade', (x, 0, z), (x, .08, z), .06, .06, skip='ab', tint=(.8, .82, .78))
    m.inside('lining', (-X + .02, .46, -Z + .02), (X - .02, H - .02, Z), 'xXzYy', (.42, .39, .35)); [m.slab('ply', (-X + .02, y, -Z + .02), (X - .02, y + .02, Z - .06), tint=(.6, .57, .52), skip='ab') for y in (1.0, 1.55)]
    for x in (-X + .02, X - .02): m.stick('jade', (x, .08, Z - .01), (x, H, Z - .01), .04, .024, skip='ab')
    for y, h in ((.1, .04), (.45, .04), (H - .02, .04)): m.stick('jade', (-X + .04, y, Z - .01), (X - .04, y, Z - .01), .024, h, (0, 0, 1), skip='ab')
    m.quad('jade', (-X + .04, .12, Z + .004), (X - .04, .12, Z + .004), (X - .04, .43, Z + .004), (-X + .04, .43, Z + .004), ((.98, .02), (.98, .98), (.6, .98), (.6, .02)), (.92, .94, .9)); [m.turned('oldbrass', (x, .28, Z + .004), [(.022, 0), (.018, .014), (0, .02)], 8, 'z') for x in (-.25, .25)]
    def door(x0, x1, z0, z1, k): m.sheet3('jade', (x0, .47, z0), (x1, .47, z1), (x1, H - .04, z1), (x0, H - .04, z0), ((.02, .98), (.8, .98), (.8, .02), (.02, .02)), k, .7); d = unit((x1 - x0, 0, z1 - z0)); n = (-d[2] * .012, 0, d[0] * .012); L = math.hypot(x1 - x0, z1 - z0); at = lambda t: (x0 + d[0] * t, 0, z0 + d[2] * t); [m.stick('jade', add(at(.03), n, (0, y, 0)), add(at(L - .03), n, (0, y, 0)), .05, .016, (0, 1, 0), (.85, .88, .84), skip='ab') for y in (.52, 1.32, H - .09)]; return at(L - .05), n
    a, n = door(-X + .04, -.004, Z + .004, Z + .004, (.96, 1, .94)); m.turned('oldbrass', add(a, n, (0, 1.2, 0)), [(.018, 0), (.014, .02), (0, .024)], 8, 'z')
    a, n = door(X - .04 - .47, X - .04, Z + .13, Z + .004, (1, 1.02, .97)); m.turned('oldbrass', (X - .04 - .43, 1.2, Z + .135), [(.018, 0), (.014, .02), (0, .024)], 8, 'z')
    m.slab('indigo', (.05, 1.02, -.3), (.42, 1.16, .2), tint=(.5, .5, .55)); m.slab('quilt', (.02, .48, -.3), (.46, .72, .24), tint=(.5, .48, .45)); m.pillow('quilt', (-.22, H + .025, 0), (.55, .17, .5), 3, 3.2); m.pillow('ticking', (.3, H + .025, .03), (.42, .14, .46), 3, 3)
def bunk_chest(m):
    """a chest of drawers with a trunk strapped on it, 1 m wide, 1.1 deep, 1.5 high, its top worn by feet"""
    X, Z, h = .49, .54, .92; m.outside('ply', (-X, .05, -Z), (X, h, Z), 'xXz', (.85, .8, .74)); m.outside('ply', (-X, .05, -Z), (X, h, Z), 'Z', (.45, .42, .38)); m.slab('planks', (-X - .01, h, -Z - .01), (X + .01, h + .03, Z + .01)); m.outside('ply', (-X + .03, 0, -Z + .03), (X - .03, .05, Z - .03), 'xXzZ', (.5, .47, .43))
    for j in range(3):
        y = .09 + j * .275; m.slab('ply', (-X + .025, y, Z), (X - .025, y + .25, Z + .016), 'x', (1.05, 1, .92)); [m.slab('oldbrass', (x - .05, y + .13, Z + .016), (x + .05, y + .145, Z + .034)) for x in (-.25, .25)]
    y0, y1, x, z = h + .03, 1.5, X - .02, Z - .04; m.outside('jade', (-x, y0, -z), (x, y1 - .02, z), 'xXzZ', (.8, .82, .8)); m.quad('planks', (-x - .008, y1, z + .008), (x + .008, y1, z + .008), (x + .008, y1, -z - .008), (-x - .008, y1, -z - .008), tint=(1.05, 1, .95)); m.outside('jade', (-x - .008, y1 - .14, -z - .008), (x + .008, y1, z + .008), 'xXzZ', (.92, .94, .9), ((.02, .4), (.98, .4), (.98, .2), (.02, .2)))
    for a in (-.28, .28): m.stick('leather', (a, y0, z + .012), (a, y1 + .004, z + .012), .045, .006, skip='ab'); m.stick('leather', (a, y1 + .004, z + .012), (a, y1 + .004, -z - .012), .045, .006, skip='ab'); m.slab('oldbrass', (a - .032, y1 - .17, z + .014), (a + .032, y1 - .115, z + .022))
    for sx in (-1, 1):
        for sy in (y0 + .025, y1 - .025): m.slab('rust', (min(sx * x, sx * (x - .07)) - .004, sy - .03, z + .002), (max(sx * x, sx * (x - .07)) + .012, sy + .03, z + .013))
    m.slab('rust', (-.05, y1 - .2, z + .008), (.05, y1 - .1, z + .018))

def bunk_low_chest(m):
    """a low chest to climb on: 1 m wide, 1.1 high, 1.5 deep, iron on its corners, its lid of thick planks worn hollow by feet"""
    X, Z, h = .48, .73, 1.03; m.outside('ply', (-X, .06, -Z), (X, h, Z), 'xXzZ', (.8, .76, .7)); [m.stick('planks', (-X - .02, h + .035, z), (X + .02, h + .035, z), .37, .07, (0, 0, 1), (.98, .93, .87)) for z in (-.5625, -.1875, .1875, .5625)]
    for z in (-.6, .6): m.stick('planks', (-X, .03, z), (X, .03, z), .12, .06, (0, 0, 1), (.7, .67, .62))
    for x in (-X, X):
        for z in (-Z, Z): m.stick('rust', (x, .06, z), (x, h, z), .05, .05, skip='ab')
    for y in (.2, .82):
        for s in (-1, 1): m.stick('rust', (-X, y, s * (Z + .006)), (X, y, s * (Z + .006)), .05, .01, (0, 1, 0), skip='ab'); m.stick('rust', (s * (X + .006), y, -Z), (s * (X + .006), y, Z), .05, .01, (0, 1, 0), skip='ab')
    m.slab('oldbrass', (-.06, .84, Z + .01), (.06, .99, Z + .025)); m.tube('rust', [(-.1, .6, Z + .01), (-.08, .55, Z + .04), (.08, .55, Z + .04), (.1, .6, Z + .01)], .009, 5)


THINGS = [bed_home, bed_home_b, bed_home_bare, bed_home_mesh, bed_home_shut, bed_curtain, bed_curtain_half, bed_curtain_indigo, bed_wall_far, bunk_lamp, bunk_lamp_bulb, lamp_cable, shoe_row, shoe_shelf, bunk_ladder, clip_fan, rice_cooker, bed_iron, bunk_cupboard, bunk_chest, bunk_low_chest]
if __name__ == '__main__':
    os.makedirs(f'{OUT}/things', exist_ok=True)
    for name, make in [(t.__name__, t) for t in THINGS] + [(f'bed_number_{NUMBERS[k]}', lambda m, k=k: number(m, k)) for k in range(10)]:
        m = Bunk(); make(m); m.save(f'{OUT}/things/{name}.glb'); Q = [p for q in m.parts.values() for p in q[0]]; print(f"{name:20}{sum(len(q[4]) for q in m.parts.values()) // 3:6}  " + ' x '.join(f'{max(p[k] for p in Q) - min(p[k] for p in Q):.2f}' for k in range(3)))
