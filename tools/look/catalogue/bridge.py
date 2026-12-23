"""Goodnight Bridge's set: its red lacquer furniture, which may be balsa or oak and looks the same either way, one heap for when it breaks, and what stands
behind a stage. One painted sheet of its own and one tall painting.

  python3 -I tools/look/catalogue/bridge.py <painted> <out>    then make.mjs with bridge.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, cross, flat, heap, kit, sub, unit, write, TAU, W
from bunks import FOLD
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['lacquer', 'panel', 'brass', 'splinter', 'small_hills', 'canvas', 'pine', 'shavings', 'hair', 'linen', 'daubs', 'rag', 'net', 'sand', 'slats', 'saw']
PARTS = {'fitting': (540, 30, 740, 230), 'iron': (790, 800, 1000, 960), 'red': (520, 540, 560, 620), 'teal': (690, 535, 715, 570), 'ochre': (612, 555, 640, 590), 'cream': (665, 650, 700, 680), 'dark': (300, 20, 480, 60), 'blade': (780, 780, 1010, 980), 'teeth': (772, 1000, 1020, 1022), 'cord': (268, 878, 508, 896)}
Bridge = kit(f'{PAINTED}/bridge/mockup.png', CELLS, PARTS, ('lacquer', 'splinter', 'pine', 'cord'), {'hills': f'{PAINTED}/hillflat/mockup.png'})
IRON = (.58, .57, .6)


# ---- the furniture: one look, whatever it is made of; the sizes are those of its solid bodies ----
def board(m, lo, hi, t=W):
    """a lacquered board, its worn edges on every face"""
    m.outside('panel', lo, hi, 'xXzZY', t); m.quad('lacquer', (lo[0], lo[1], lo[2]), (hi[0], lo[1], lo[2]), (hi[0], lo[1], hi[2]), (lo[0], lo[1], hi[2]), tint=by(t, .5))
def corner(m, x, y, z, sx, sy, sz, l=.09, o=.004):
    """a brass corner on three faces"""
    q = lambda *P: m.quad('fitting', *(P if sx * sy * sz > 0 else P[::-1])); a, b, c = x - sx * l, y - sy * l, z - sz * l; X, Y, Z = x + sx * o, y + sy * o, z + sz * o; q((x, Y, z), (x, Y, c), (a, Y, c), (a, Y, z)); q((X, y, z), (X, b, z), (X, b, c), (X, y, c)); q((x, y, Z), (a, y, Z), (a, b, Z), (x, b, Z))
def lacquer_chair(m):
    """.52 x .52 x 1.02"""
    for x in (-.235, .235):
        m.stick('lacquer', (x, 0, .235), (x, .47, .235), .05, .05); m.stick('lacquer', (x, 0, -.235), (x, 1.0, -.235), .05, .05); [m.stick('fitting', (x, 0, z), (x, .07, z), .054, .054) for z in (-.235, .235)]; m.stick('lacquer', (x, .2, -.21), (x, .2, .21), .035, .025, (0, 1, 0)); m.stick('lacquer', (x, .4, -.21), (x, .4, .21), .06, .03, (0, 1, 0))
    m.stick('lacquer', (-.21, .4, .235), (.21, .4, .235), .06, .03, (0, 1, 0)); m.stick('lacquer', (-.21, .16, .235), (.21, .16, .235), .035, .025, (0, 1, 0)); board(m, (-.26, .45, -.21), (.26, .485, .26)); m.stick('lacquer', (-.26, .985, -.235), (.26, .985, -.235), .07, .05, (0, 1, 0), (1.1, 1.1, 1.1)); [m.stick('fitting', (s * .262, .985, -.235), (s * .215, .985, -.235), .074, .054, (0, 1, 0)) for s in (-1, 1)]
    m.outside('panel', (-.075, .485, -.247), (.075, .955, -.225), 'xXzZ'); [m.stick('lacquer', (x, .485, -.236), (x, .955, -.236), .02, .02, skip='ab') for x in (-.15, .15)]; m.turned('fitting', (0, .78, -.225), [(.04, 0), (.036, .004), (0, .006)], 14, 'z')
def lacquer_table(m):
    """1.25 x .8 x .82"""
    board(m, (-.625, .775, -.4), (.625, .82, .4)); [corner(m, x * .625, .82, z * .4, x, 1, z, .08) for x in (-1, 1) for z in (-1, 1)]
    for x in (-1, 1):
        for z in (-1, 1): m.stick('lacquer', (x * .57, 0, z * .345), (x * .57, .775, z * .345), .07, .07, skip='b'); m.stick('fitting', (x * .57, 0, z * .345), (x * .57, .09, z * .345), .075, .075); m.stick('lacquer', (x * .53, .66, z * .36), (x * .42, .765, z * .36), .05, .025, (1, 0, 0))
        m.outside('lacquer', (x * .57 - .014, .68, -.31), (x * .57 + .014, .775, .31), 'xX')
    for z in (-1, 1): m.quad('panel', *[(z * x, y, z * .362) for x, y in ((-.535, .67), (.535, .67), (.535, .775), (-.535, .775))]); m.quad('lacquer', *[(z * x, y, z * .335) for x, y in ((.535, .67), (-.535, .67), (-.535, .775), (.535, .775))], tint=(.6, .6, .6)); m.quad('lacquer', *[(z * x, .67, z * y) for x, y in ((-.535, .335), (.535, .335), (.535, .362), (-.535, .362))], tint=(.6, .6, .6))
    m.stick('lacquer', (-.57, .14, 0), (.57, .14, 0), .05, .035, (0, 1, 0)); [m.stick('lacquer', (x, .14, -.33), (x, .14, .33), .05, .035, (0, 1, 0)) for x in (-.57, .57)]
def lacquer_crate(m):
    """.86 every way"""
    h = .42; board(m, (-h, .02, -h), (h, .85, h)); [m.slab('lacquer', (x - .05, 0, -.4), (x + .05, .022, .4), 'z', (.6, .6, .6)) for x in (-.3, .3)]; H = .43
    for s in (-1, 1): [m.stick('lacquer', (a * .395, .01, s * .4175), (a * .395, .86, s * .4175), .07, .018, tint=(1.05, 1.05, 1.05)) for a in (-1, 1)]; [m.stick('lacquer', (-.36, y, s * .4175), (.36, y, s * .4175), .07, .018, (0, 1, 0), (1.05, 1.05, 1.05)) for y in (.05, .82)]; [m.stick('lacquer', (s * .4175, y, -.36), (s * .4175, y, .36), .07, .018, (0, 1, 0), (1.05, 1.05, 1.05)) for y in (.05, .82)]; [m.stick('lacquer', (s * .4175, .01, a * .395), (s * .4175, .86, a * .395), .07, .018, (0, 0, 1), (1.05, 1.05, 1.05)) for a in (-1, 1)]
    [corner(m, x * .428, .858 if y > 0 else .004, z * .428, x, y, z, .1, .002) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
def lacquer_chest(m):
    """1.02 x .6 x .62, a round brass lock at +z"""
    board(m, (-.49, .06, -.28), (.49, .46, .28)); board(m, (-.51, .475, -.3), (.51, .62, .3)); m.outside('dark', (-.48, .455, -.27), (.48, .48, .27), 'xXzZ', (.4, .4, .4)); [m.stick('lacquer', (-.5, .035, z), (.5, .035, z), .07, .04, (0, 1, 0), (.85, .85, .85)) for z in (-.27, .27)]; [m.stick('lacquer', (x, .035, -.27), (x, .035, .27), .07, .04, (0, 1, 0), (.85, .85, .85)) for x in (-.48, .48)]
    [corner(m, x * .51, .62, z * .3, x, 1, z, .09, .002) for x in (-1, 1) for z in (-1, 1)]; [corner(m, x * .49, .46, z * .28, x, 1, z, .07, .003) for x in (-1, 1) for z in (-1, 1)]; m.turned('fitting', (0, .44, .284), [(.085, -.004), (.085, .004), (.07, .008), (0, .008)], 18, 'z'); m.stick('fitting', (0, .56, .303), (0, .45, .296), .045, .008); m.stick('dark', (0, .43, .293), (0, .405, .293), .012, .004, tint=(.4, .4, .4))
    for s in (-1, 1): m.stick('fitting', (s * .492, .3, -.07), (s * .492, .3, .07), .05, .006, (0, 1, 0)); m.tube('fitting', smooth([(s * .497, .3, -.055), (s * .505, .23, -.05), (s * .505, .23, .05), (s * .497, .3, .055)], 1), .007, 5, .2)
def lacquer_heap(m):
    """what is left of any of them: boards red on one side, pale and light within, 1.4 across, .35 high"""
    r = random.Random(11); heap(m, 'shavings', (0, 0, 0), .46, .12, r, 3, 11, .8, (.95, .92, .88))
    for i in range(34):
        a, q = r.uniform(0, TAU), .52 * math.sqrt(r.random()); l = r.uniform(.18, .55) * (1 - q * .5); w = r.uniform(.04, .15); y = .03 + (.56 - q) * .5 * r.uniform(.35, 1); d = unit((math.cos(e := r.uniform(0, TAU)), r.uniform(-.25, .4), math.sin(e))); n = (r.uniform(-.35, .35), 1, r.uniform(-.35, .35)); s = unit(cross(n, d)); n = cross(d, s); c = (math.cos(a) * q, y, math.sin(a) * q); th = r.uniform(.008, .016); f = lambda x, z, k: add(c, by(d, x * l / 2), by(s, z * w / 2), by(n, k * th)); j = [r.uniform(.6, 1.25) for _ in range(4)]
        T = [f(-j[0], 1, 1), f(j[1], 1, 1), f(j[2], -1, 1), f(-j[3], -1, 1)]; B = [f(-j[0], 1, -1), f(j[1], 1, -1), f(j[2], -1, -1), f(-j[3], -1, -1)]; up = i % 3 != 0; m.quad('panel' if up else 'splinter', *T, tint=(1.35, 1.3, 1.3)); m.quad('splinter' if up else 'panel', *B[::-1], tint=(.9, .9, .9))
        for k in range(4): h = (k + 1) % 4; m.quad('splinter', B[k], B[h], T[h], T[k], ((.05, .3), (.6, .3), (.6, .2), (.05, .2)), (1.1, 1.08, 1.02))
    for i in range(60): a, q = r.uniform(0, TAU), .66 * math.sqrt(r.random()); p = (math.cos(a) * q, .02 + max(0, .5 - q) * .35 * r.random(), math.sin(a) * q); d = unit((r.uniform(-1, 1), r.uniform(-.05, .7), r.uniform(-1, 1))); s = by(unit(cross(d, (0, 1, .1))), r.uniform(.006, .014)); e = add(p, by(d, r.uniform(.07, .2))); both(m, 'splinter', sub(p, s), add(p, s), e, e, uv=((.1, .4), (.1, .5), (.8, .45), (.8, .45)), tint=(1.15, 1.12, 1.05))
    corner(m, .22, .2, .16, 1, 1, 1, .1); corner(m, -.31, .12, .1, -1, 1, 1, .08)


# ---- behind the stage ----
def hill_flat(m):
    """painted canvas on laths, 2.6 wide, 5.2 high; hills at +z, bare canvas and laths behind"""
    X, H = 1.3, 5.2; m.quad('hills', (-X, 0, .03), (X, 0, .03), (X, H, .03), (-X, H, .03), ((.004, .996), (.996, .996), (.996, .004), (.004, .004))); n = 4
    for i in range(n): a, b = H * i / n, H * (i + 1) / n; [m.quad('canvas', (x1, a, .022), (x0, a, .022), (x0, b, .022), (x1, b, .022), tint=(1.0, .98, .94)) for x0, x1 in ((-X, 0), (0, X))]
    L = lambda a, b, w=.085: m.stick('pine', (a[0], a[1], -.0), (b[0], b[1], -.0), w, .044, (0, 1, 0) if a[1] == b[1] else (1, 0, 0), (.95, .92, .86)); [L((x, 0), (x, H)) for x in (-X + .042, X - .042)]; [L((-X + .08, y), (X - .08, y)) for y in (.043, 1.6, 3.3, H - .043)]
    [m.stick('pine', (s * (X - .1), y, .0), (s * (X - .75), y + d, .0), .06, .03, tint=(.95, .92, .86)) for s, y, d in ((-1, .1, .75), (1, .1, .75), (-1, H - .1, -.75), (1, H - .1, -.75))]; [m.outside('rag', (x - .1, y - .1, -.027), (x + .1, y + .1, -.02), 'z', (.9, .9, .9)) for x, y in ((-1.18, 1.6), (1.18, 1.6), (-1.18, 3.3), (1.18, 3.3))]; m.tube('cord', smooth([(1.2, 4.6, -.035), (1.22, 3, -.05), (1.12, 1.4, -.05), (1.15, 1.2, -.04)], 2), .008, 5, .3)
    m.outside('pine', (-X, 0, -.022), (X, H, .03), 'xXY', (.7, .66, .6))
def joiner_trestles(m):
    """two trestles, a board half sawn through, the saw in it, shavings below; 1.85 long, .95 high"""
    r = random.Random(3)
    for x in (-.55, .55):
        m.stick('pine', (x, .74, -.36), (x, .74, .36), .09, .07, (1, 0, 0), (.85, .8, .74)); [m.stick('pine', (x + s * .02, .72, z * .29), (x + s * .2, 0, z * .34), .06, .035, (0, 0, 1), (.85, .8, .74)) for s in (-1, 1) for z in (-1, 1)]; [m.stick('pine', (x - .13, .28, z * .325), (x + .13, .28, z * .325), .06, .022, (0, 1, 0), (.8, .76, .7)) for z in (-1, 1)]; m.stick('daubs', (x - .02, .776, -.3), (x + .02, .776, -.05), .05, .004, tint=(.8, .8, .8))
    for x0, x1 in ((-.92, .147), (.152, .92)): m.stick('pine', (x0, .795, .03), (x1, .795, .03), .3, .04, (0, 0, 1), (1.15, 1.12, 1.06))
    m.stick('pine', (.146, .79, -.05), (.153, .79, -.05), .14, .036, (0, 0, 1)); q = [(.15, .66, .43), (.15, .79, .47), (.15, .955, -.05), (.15, .885, -.12)]
    for s in (-1, 1): P = [add(p, (s * .0015, 0, 0)) for p in q]; m.quad('blade', *(P[::-1] if s > 0 else P), tint=(.95, .88, .78)); T = [add(p, (s * .0016, 0, 0)) for p in (q[0], q[3])]; d = (0, -.014, -.006); Q = [add(T[0], d), add(T[1], d), T[1], T[0]]; m.quad('teeth', *(Q[::-1] if s > 0 else Q), ((.0, .95), (1, .95), (1, .1), (0, .1)) if s < 0 else ((0, .1), (1, .1), (1, .95), (0, .95)))
    m.stick('pine', (.15, .705, .45), (.15, .75, .52), .028, .1, (1, 0, 0), (.7, .5, .35)); m.tube('pine', smooth([(.15, .68, .45), (.15, .665, .53), (.15, .75, .57), (.15, .79, .49)], 1), .014, 6, .2, (.7, .5, .35), ends=True); heap(m, 'shavings', (.15, 0, .05), .3, .06, r, 2, 11, .5, (1.1, 1.1, 1.05))
    for i in range(12): a, q0 = r.uniform(0, TAU), r.uniform(.1, .42); c = (.15 + math.cos(a) * q0, .02 + max(0, .3 - q0) * .15, .05 + math.sin(a) * q0); R = r.uniform(.014, .024); e = r.uniform(0, 3); P = [(math.cos(t) * R, math.sin(t) * R + R) for t in (0, 1.3, 2.6, 3.9, 5.0)]; [both(m, 'splinter', *[add(c, (x * math.cos(e) - z * math.sin(e), y, x * math.sin(e) + z * math.cos(e))) for x, y, z in ((x0, y0, -.013), (x0, y0, .013), (x1, y1, .013), (x1, y1, -.013))], tint=(1.2, 1.15, 1.08)) for (x0, y0), (x1, y1) in zip(P, P[1:])]
    m.stick('red', (-.5, .822, .1), (-.36, .822, .14), .012, .01); m.stick('fitting', (-.72, .82, -.02), (-.52, .82, .02), .03, .006, (0, 0, 1)); m.stick('fitting', (-.72, .82, -.02), (-.735, .82, .1), .03, .006, (1, 0, 0))
def head_block(m, x, y, z, turn, wig):
    def make(k):
        k.turned('pine', (0, 0, 0), [(.012, -.13), (.014, .0)], 7, tint=(.7, .6, .5)); k.turned('linen', (0, 0, 0), [(.0, -.002), (.05, 0), (.055, .06), (.075, .1), (.088, .16), (.085, .22), (.055, .265), (0, .28)], 14, tint=(1.1, 1.08, 1.02)); T = (1.6, 1.55, 1.6)
        def shell(R, y0, y1, open_, dz=0): n = 12; A = [math.pi / 2 + open_ + (TAU - 2 * open_) * i / n for i in range(n + 1)]; rows = [(R * 1.08, y0), (R * 1.1, (y0 + y1) / 2), (R, y1)]; [both(k, 'hair', *[(math.cos(a) * q, h, math.sin(a) * q + dz) for a, q, h in ((A[i + 1], *lo), (A[i], *lo), (A[i], *hi), (A[i + 1], *hi))], uv=((FOLD((i + 1) / 4), .98 - .5 * j), (FOLD(i / 4), .98 - .5 * j), (FOLD(i / 4), .5 - .48 * j), (FOLD((i + 1) / 4), .5 - .48 * j)), tint=T) for i in range(n) for j, (lo, hi) in enumerate(zip(rows, rows[1:]))]
        k.turned('hair', (0, 0, 0), [(.1, .2), (.094, .245), (.06, .285), (0, .3)], 14, tint=T, rep=2)
        if wig == 0: shell(.098, .02, .205, .95); k.pillow('hair', (0, .27, -.02), (.12, .1, .11), 3, 2.4, T); k.tube('fitting', [(-.1, .32, -.02), (.1, .34, -.02)], .004, 5, .2, ends=True); k.turned('red', (.105, .34, -.02), [(0, -.012), (.012, 0), (0, .012)], 6)
        if wig == 1: shell(.1, -.16, .205, .8); k.tube('red', [(math.cos(i / 12 * TAU) * .101, .215, math.sin(i / 12 * TAU) * .101) for i in range(12)], .006, 5, .2, closed=True)
        if wig == 2: shell(.098, .06, .205, 1.0); [k.pillow('hair', (s * .1, .17, -.0), (.09, .11, .09), 3, 2.3, T) for s in (-1, 1)]; [k.turned('cream', (s * .105, .235, .045), [(.018, -.004), (.014, .006), (0, .01)], 6, 'z') for s in (-1, 1)]
    m.set(make, (x, y, z), yaw=turn)
def wig_heads(m):
    """a stand with three linen heads and their wigs, 1.05 wide, 1.5 high"""
    m.stick('lacquer', (-.52, .02, -.12), (.52, .02, -.12), .06, .04, (0, 0, 1), (.8, .8, .8)); [m.stick('lacquer', (x, .02, -.2), (x, .02, .2), .06, .04, (1, 0, 0), (.8, .8, .8)) for x in (-.45, .45)]; [m.stick('lacquer', (x, .04, -.12), (x, 1.02, -.12), .045, .045, tint=(.9, .9, .9)) for x in (-.45, .45)]; m.stick('lacquer', (-.52, 1.03, -.0), (.52, 1.03, -.0), .3, .03, (0, 0, 1), (1.05, 1.05, 1.05)); m.stick('lacquer', (-.45, .42, -.02), (.45, .42, -.02), .24, .025, (0, 0, 1)); [m.stick('lacquer', (x, .95, -.12), (x, 1.02, .1), .03, .03) for x in (-.45, .45)]
    head_block(m, -.34, 1.175, .0, 18, 0); head_block(m, .0, 1.205, .02, -6, 1); head_block(m, .34, 1.175, .0, -22, 2); m.pillow('rag', (-.2, .432, -.01), (.3, .07, .18), 3, 4); m.turned('fitting', (.22, .433, .0), [(.05, 0), (.055, .05), (.057, .055), (.05, .055), (.045, .04), (0, .04)], 12); [m.tube('pine', [(.2 + i * .02, .47, 0), (.17 + i * .045, .57, .02 * i - .02)], .005, 5, .2, (.8, .6, .4), ends=True) for i in range(3)]
def paint_pots(m):
    """pots, brushes and a rag on a board, 1.15 wide, .42 high"""
    m.stick('daubs', (-.57, .022, 0), (.57, .022, 0), .64, .03, (0, 0, 1), (1.05, 1.05, 1.05)); [m.stick('pine', (x, .006, -.3), (x, .006, .3), .05, .012, (1, 0, 0), (.6, .55, .5)) for x in (-.4, .4)]; r = random.Random(7)
    for x, z, R, h, c in ((-.38, -.12, .095, .2, 'red'), (-.13, .02, .085, .17, 'teal'), (.1, -.16, .1, .22, 'ochre'), (.36, -.1, .085, .16, 'cream'), (.29, .15, .06, .1, 'red'), (-.4, .17, .055, .09, 'ochre')):
        y = .038; m.turned('blade', (x, y, z), [(R * .92, 0), (R * .96, h), (R * 1.03, h + .004), (R * .96, h + .008), (R * .92, h - .02)], 13, rep=2, tint=(.75, .72, .68)); m.turned(c, (x, y, z), [(R * .93, h - .025), (0, h - .022)], 13, tint=(1.2, 1.2, 1.2)); a = r.uniform(0, 1.4); [m.quad(c, *[(x + math.cos(e) * (R + .003), y + q, z + math.sin(e) * (R + .003)) for e, q in ((a + i * .3, h - l), (a + i * .3 - .16, h - l), (a + i * .3 - .16, h), (a + i * .3, h))], tint=(1.15, 1.15, 1.15)) for i, l in enumerate((.07, .11, .05))]
        if R > .08 and c != 'cream': d = unit((r.uniform(-.5, .5), 1.6, r.uniform(-.4, .4))); m.tube('pine', [(x, y + .05, z), add((x, y + .05, z), by(d, .33))], lambda t: .011 - .003 * t, 6, .2, (.95, .75, .5), ends=True)
    m.tube('pine', [(-.05, .05, .24), (.17, .05, .21)], .01, 6, .2, (.95, .75, .5), ends=True); m.stick('fitting', (.17, .05, .21), (.215, .05, .204), .045, .016, (0, 0, 1)); m.stick('teal', (.215, .05, .204), (.28, .047, .195), .042, .014, (0, 0, 1)); m.pillow('rag', (-.19, .034, .2), (.24, .05, .19), 3, 3)
def wind_machine(m):
    """a slatted drum that is cranked under a canvas, and howls: 1.25 wide, .8 deep, 1.25 high; crank at +x"""
    c, R = (0, .72, 0), .42
    for s in (-1, 1): [m.stick('pine', (s * .47, 0, z * .36), (s * .47, .74, z * .03), .07, .05, (0, 0, 1), (.7, .6, .5)) for z in (-1, 1)]; m.stick('pine', (s * .47, .2, -.3), (s * .47, .2, .3), .06, .035, (0, 1, 0), (.7, .6, .5)); m.turned('pine', add(c, (s * .39, 0, 0)), [(0, -.012), (R, -.012), (R, .012), (0, .012)], 18, 'x', (.8, .7, .6)); m.turned('fitting', add(c, (s * .5, 0, 0)), [(.045, -.005), (.045, .012), (0, .014)], 9, 'x')
    [m.stick('pine', (-.44, y, z), (.44, y, z), .07, .04, (0, 1, 0), (.7, .6, .5)) for y, z in ((.1, -.32), (.1, .32))]; n = 18
    for i in range(n): a = i / n * TAU; d = (0, math.cos(a), math.sin(a)); m.stick('pine', add(c, by(d, R + .012), (-.4, 0, 0)), add(c, by(d, R + .012), (.4, 0, 0)), .028, .05, cross((1, 0, 0), d), (1.0, .9, .78), skip='ab')
    A = [math.radians(-78 + i * 156 / 9) for i in range(10)]; P = [(math.cos(a) * (R + .05), math.sin(a) * (R + .05)) for a in A]; P += [(.13, .5), (-.12, .5)]
    for (y0, z0), (y1, z1) in zip(P, P[1:]): both(m, 'canvas', (-.31, c[1] + y0, z0), (.31, c[1] + y0, z0), (.31, c[1] + y1, z1), (-.31, c[1] + y1, z1), tint=(1.1, 1.08, 1.02))
    m.stick('pine', (-.44, .26, -.32), (.44, .26, -.32), .06, .03, (0, 1, 0), (.7, .6, .5)); m.tube('fitting', [(.5, .72, 0), (.565, .72, 0)], .014, 7, .1); m.stick('fitting', (.565, .72, 0), (.565, .5, .05), .035, .014, (0, 0, 1)); m.tube('pine', [(.57, .5, .05), (.68, .5, .05)], .018, 7, .2, (.8, .6, .4), ends=True)
def net_bundle(m):
    """a safety net, folded and tied, its hooks on top, 1.05 wide, .45 high"""
    m.pillow('net', (0, 0, 0), (1.0, .2, .62), 5, 4, (1.05, 1.02, .98), 3); m.pillow('net', (.02, .15, .01), (.86, .19, .54), 5, 3.4, (1.12, 1.08, 1.02), 3); m.pillow('net', (-.05, .28, 0), (.6, .13, .4), 4, 3, (1.18, 1.14, 1.08), 2)
    for x in (-.25, .23): m.tube('cord', smooth([(x, .0, -.32), (x, .16, -.325), (x + .01, .33, -.24), (x + .01, .415, -.1), (x + .01, .418, .1), (x + .01, .33, .24), (x, .16, .325), (x, .0, .32)], 1), .013, 6, .3, (1.2, 1.15, 1.05))
    for i in range(6): x = -.17 + i * .065; m.tube('iron', smooth([(x, .425, .06), (x + .01, .43, .15), (x + .03, .45, .19), (x + .05, .435, .16), (x + .045, .425, .13)], 1), .007, 5, .2, IRON, ends=True); m.tube('cord', [(x, .42, -.04), (x, .43, .06)], .006, 4, .2)
def stage_weights(m):
    """iron weights and two sandbags on a rope, .88 wide, .38 high"""
    for x, y, z, k in ((-.27, 0, -.05, 1), (-.27, .11, -.05, .96), (-.28, .22, -.04, .92), (-.09, 0, .1, 1)): m.set(lambda g: (g.outside('iron', (-.13, 0, -.09), (.13, .105, .09), 'xXzZY', IRON), g.stick('iron', (-.07, .105, 0), (.07, .105, 0), .035, .012, (0, 0, 1), (.8, .8, .82))), (x, y, z), yaw=k * 20 - 18)
    for x, z, t in ((.13, -.08, 8), (.32, .06, -14)): m.set(lambda g: (g.pillow('sand', (0, 0, 0), (.21, .26, .17), 4, 3, (1.15, 1.12, 1.08)), g.pillow('sand', (0, .225, 0), (.1, .1, .08), 2, 3, (1.0, .98, .95)), g.tube('cord', [(math.cos(i / 9 * TAU) * .05, .245, math.sin(i / 9 * TAU) * .042) for i in range(9)], .009, 5, .2, closed=True)), (x, 0, z), yaw=t)
    m.tube('cord', smooth([(.13, .3, -.08), (.17, .37, -.03), (.28, .37, .03), (.32, .3, .06)], 2), .011, 6, .3); m.tube('cord', smooth([(.32, .3, .06), (.4, .16, .16), (.3, .012, .2), (.1, .012, .2), (.05, .014, .13), (.18, .016, .1)], 2), .011, 6, .3)


THINGS = [lacquer_chair, lacquer_table, lacquer_crate, lacquer_chest, lacquer_heap, hill_flat, joiner_trestles, wig_heads, paint_pots, wind_machine, net_bundle, stage_weights]
if __name__ == '__main__': write(OUT, Bridge, THINGS)
