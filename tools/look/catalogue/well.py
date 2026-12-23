"""The Well's set: what goes up and down on its ropes, the platform one rides up the street, the winch's lever, the lift's folding gate, a sign of a rope with a
hook and a wall of peeling paint; and three things of rope for the Hanging Village (hanging-village.json takes those). One painted sheet, a wall painted for itself,
and a few surfaces of the keepers', the ferry's and the Black Streets' sheets.

  python3 -I tools/look/catalogue/well.py <painted> <out>    then make.mjs with well.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, chain, cross, flat, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['wicker', 'redtin', 'satchel', 'planks', 'straw', 'blue_rope', 'green', 'cast', 'slag', 'embers', 'riveted', 'sand', 'granite', 'bark', 'leaves', 'ribbon']
PARTS = {'straw1': (6, 312, 250, 366), 'blue1': (262, 312, 506, 366), 'canvas': (530, 60, 740, 90), 'redpaint': (280, 45, 480, 95), 'plank1': (775, 62, 1015, 122)}
OF = lambda sheet, box: (f'{PAINTED}/{sheet}/mockup.png', box)
Well = kit(f'{PAINTED}/slag/mockup.png', CELLS, PARTS, ('straw1', 'blue1', 'straw', 'blue_rope', 'plank1', 'hemp', 'timber', 'leather'), {'peel': f'{PAINTED}/peel/mockup.png', 'hemp': OF('keeper', (772, 283, 1020, 311)), 'leather': OF('keeper', (530, 285, 750, 365)), 'timber': OF('black', (775, 578, 985, 638)), 'neon_red': OF('ferry', (90, 540, 190, 720)), 'brass': OF('keeper', (6, 262, 250, 506)), 'sail': OF('keeper', (6, 518, 250, 762)), 'shirt': OF('keeper', (518, 774, 762, 1018)), 'sailcloth': OF('keeper', (75, 640, 145, 762))})
IRON = (1.5, 1.5, 1.5)


def hook(m, y, r=.03, mat='cast', tint=IRON): m.tube(mat, smooth([(0, y, 0), (0, y - r, 0), (r * 1.3, y - r * 2.4, 0), (r * .9, y - r * 4.1, 0), (-r * .3, y - r * 4.4, 0), (-r * 1.2, y - r * 3.3, 0)], 1), r * .3, 5, .2, tint, ends=True)
# ---- up and down: each hangs from the origin, its hook ----
def well_basket(m):
    """a wicker basket on its hook, .5 wide, .6 high"""
    hook(m, 0); [m.tube('hemp', [(0, -.12, 0), (s * .1, -.2, t * .1), (s * .21, -.34, t * .06)], .008, 5, .2) for s in (-1, 1) for t in (-1, 1)]; o = (0, -.62, 0); m.turned('wicker', o, [(0, 0), (.16, 0), (.19, .02), (.245, .27)], 16, rep=4, tint=(1.05, 1.05, 1.05)); m.turned('wicker', o, [(.23, .27), (.19, .16)], 16, rep=4, tint=(.6, .55, .5)); m.tube('straw1', [(math.cos(i / 18 * TAU) * .24, -.35, math.sin(i / 18 * TAU) * .24) for i in range(18)], .016, 6, .2, (.9, .75, .55), closed=True)
    m.pillow('sailcloth', (0, -.47, 0), (.36, .12, .34), 3, 3, (1.05, 1.0, .92)); m.pillow('wicker', (.07, -.4, .05), (.14, .08, .13), 2, 3, (1.1, .9, .6))
def well_tin(m):
    """a red dinner tin of three storeys on its hook, .26 wide, .58 high"""
    hook(m, 0); o = (0, -.58, 0); T = (1.1, 1.1, 1.1)
    for i in range(3): m.turned('redpaint', o, [(.0 if i == 0 else .118, i * .11), (.118, i * .11), (.125, i * .11 + .012), (.125, i * .11 + .092), (.131, i * .11 + .096), (.131, i * .11 + .11), (.118, i * .11 + .11)], 16, rep=2, tint=T)
    m.turned('redpaint', o, [(.131, .33), (.125, .35), (.06, .375), (.02, .38), (.018, .4), (0, .402)], 16, rep=2, tint=T); [m.stick('cast', (s * .137, -.58, 0), (s * .137, -.17, 0), .03, .009, (0, 0, 1), IRON) for s in (-1, 1)]; m.stick('cast', (-.14, -.575, 0), (.14, -.575, 0), .03, .009, (0, 0, 1), IRON); m.tube('cast', smooth([(-.137, -.18, 0), (-.1, -.13, 0), (0, -.115, 0), (.1, -.13, 0), (.137, -.18, 0)], 1), .008, 6, .2, IRON)
def well_satchel(m):
    """a blue school bag on its hook, .4 wide, .6 high"""
    hook(m, 0); X, Z, y0, y1 = .17, .055, -.6, -.27; m.quad('satchel', (-X, y0, Z), (X, y0, Z), (X * .97, y1, Z * .8), (-X * .97, y1, Z * .8), tint=(1.1, 1.1, 1.15)); m.outside('canvas', (-X, y0, -Z), (X, y1, Z - .001), 'xXzYy', (1.1, 1.1, 1.15)); [m.tube('leather', smooth([(s * .14, y1 - .01, -.02), (s * .13, y1 + .08, 0), (s * .03, -.14, 0), (0, -.115, 0)], 1), .009, 5, .2) for s in (-1, 1)]; m.stick('timber', (.06, y1 - .06, .0), (.09, y1 + .08, .0), .03, .006, (1, 0, 0), (1.2, 1.1, .9))


# ---- the hoist ----
def hoist_cradle(m):
    """the platform one rides on, 1.7 x 1.3, a rope rail on three sides, open at +z, four slings to a hook 2.4 over its floor"""
    X, Z, F = .82, .62, .1; [m.stick('plank1', (-.85, F - .02, -.65 + .0815 + i * .1625), (.85, F - .02, -.65 + .0815 + i * .1625), .158, .04, (0, 0, 1), ((1.1, 1.08, 1.05), (.95, .93, .9), (1.05, 1.0, .95))[i % 3]) for i in range(8)]; [m.stick('timber', (x, .03, -.65), (x, .03, .65), .1, .06, (1, 0, 0), (.8, .76, .72)) for x in (-.7, 0, .7)]; [m.stick('cast', (x, F - .018, -.66), (x, F - .018, .66), .05, .046, (1, 0, 0), IRON) for x in (-.845, .845)]
    for x in (-X, X):
        for z in (-Z, Z): m.stick('timber', (x, .02, z), (x, F + .92, z), .055, .055, tint=(1, .95, .9)); m.turned('cast', (x, F, z), [(.05, 0), (.05, .02), (.04, .03)], 8, tint=IRON); m.tube('hemp', [(x, F + .9, z), (x * .5, F + 1.65, z * .5), (0, F + 2.28, 0)], .013, 6, .3, (1.1, 1.08, 1.02)); [m.tube('hemp', [(x + math.cos(i / 7 * TAU) * .042, F + y, z + math.sin(i / 7 * TAU) * .042) for i in range(7)], .012, 4, .2, closed=True) for y in (.46, .87)]
    for y in (.46, .87): [m.tube('straw1', smooth([a, add(by(add(a, b), .5), (0, -.05, 0)), b], 2), .015, 6, .3) for a, b in (((-X, F + y, Z), (-X, F + y, -Z)), ((-X, F + y, -Z), (X, F + y, -Z)), ((X, F + y, -Z), (X, F + y, Z)))]
    m.tube('cast', [(math.cos(i / 10 * TAU) * .05, F + 2.31 + math.sin(i / 10 * TAU) * .05, 0) for i in range(10)], .012, 5, .2, IRON, closed=True); m.tube('cast', smooth([(-.01, F + 2.32, 0), (-.05, F + 2.36, 0), (-.04, F + 2.44, 0), (.03, F + 2.45, 0), (.03, F + 2.52, 0)], 1), .014, 6, .2, IRON, ends=True); m.turned('cast', (0, F + 2.5, 0), [(.0, 0), (.05, .01), (.055, .05), (.03, .09), (0, .1)], 10, tint=IRON)
    m.tube('straw1', [(.5 + math.cos(i / 14 * TAU) * .15, F + .025 + (i % 2) * .004, -.42 + math.sin(i / 14 * TAU) * .13) for i in range(14)], .02, 6, .3, closed=True); m.tube('straw1', [(.5 + math.cos(i / 14 * TAU) * .13, F + .062, -.42 + math.sin(i / 14 * TAU) * .115) for i in range(14)], .02, 6, .3, closed=True)
def brake_post(m):
    """the post of the winch's brake with its toothed arc, 1.2 high; `brake-arm` turns at y .62, z .13"""
    m.outside('cast', (-.17, 0, -.15), (.17, .05, .15), 'xXzZY', IRON); [m.turned('cast', (x, .05, z), [(.02, 0), (.016, .016), (0, .017)], 6, tint=IRON) for x in (-.13, .13) for z in (-.11, .11)]; m.turned('green', (0, .05, 0), [(.09, 0), (.07, .05), (.055, .12), (.05, .5), (.07, .52), (.075, .62), (.06, .66), (0, .67)], 12, rep=1); m.turned('cast', (0, .62, 0), [(.05, .04), (.05, .1), (.028, .105), (.028, .17), (0, .175)], 12, 'z', IRON); n = 9
    arc = lambda a, r: (math.sin(a) * r, .62 + math.cos(a) * r, .085); A = lambda i: -1.0 + 2.0 * i / n
    for i in range(n): both(m, 'cast', arc(A(i), .3), arc(A(i + 1), .3), arc(A(i + 1), .345), arc(A(i), .345), tint=IRON); t = (A(i) + A(i + 1)) / 2; m.stick('cast', arc(t, .34), arc(t, .372), .03, .02, tint=IRON, skip='a')
    [m.stick('cast', (0, .62, .085), arc(a, .31), .035, .015, tint=IRON, skip='ab') for a in (-.95, 0, .95)]; m.stick('green', (0, .1, -.05), (0, .5, -.05), .05, .1)
def brake_arm(m):
    """its lever, .6 long, a handle of worn wood; it turns in the middle of its boss, .05 over its foot"""
    m.turned('cast', (0, .05, 0), [(0, -.022), (.05, -.022), (.05, .022), (0, .022)], 12, 'z', IRON); m.stick('cast', (0, .08, 0), (0, .42, 0), .04, .018, tint=IRON); m.turned('timber', (0, .4, 0), [(.0, 0), (.02, .0), (.026, .05), (.024, .15), (.028, .18), (0, .195)], 9, tint=(1.0, .8, .6)); m.stick('cast', (.03, .14, .0), (.028, .4, .0), .01, .01, tint=IRON); m.tube('cast', smooth([(.028, .39, 0), (.06, .43, 0), (.055, .5, 0)], 1), .006, 5, .1, IRON, ends=True)
def lift_gate(m):
    """a folding iron gate, 2.4 wide, 2.3 high, for a lift"""
    X, H, n = 1.2, 2.3, 10; w = 2 * X / n; G = (1.1, 1.15, 1.1); [m.stick('green', (-X + i * w, .04, 0), (-X + i * w, H - .06, 0), .028, .016, tint=G) for i in range(1, n)]; [m.stick('green', (x, 0, 0), (x, H, 0), .05, .045, tint=G) for x in (-X + .025, X - .025)]; k = 4; h = (H - .3) / k
    for i in range(n):
        for j in range(k): x0, x1, y0, y1 = -X + i * w, -X + (i + 1) * w, .14 + j * h, .14 + (j + 1) * h; m.quad('green', (x0, y0 - .012, .011), (x0 + .012, y0 - .02, .011), (x1, y1 + .008, .011), (x1 - .012, y1 + .02, .011), tint=G); m.quad('green', (x1 - .012, y0 - .02, -.011), (x1, y0 - .008, -.011), (x0 + .012, y1 + .02, -.011), (x0, y1 + .008, -.011), tint=by(G, .85))
    [m.outside('cast', (-X, y, -.035), (X, y + .035, .035), 'xXzZYy', IRON) for y in (H - .06,)]; m.outside('cast', (-X, 0, -.03), (X, .02, .03), 'zZY', IRON); m.turned('brass', (.98, 1.1, .02), [(0, 0), (.035, 0), (.035, .025), (0, .03)], 10, 'z'); m.tube('brass', smooth([(.98, 1.02, .03), (.98, 1.0, .08), (.98, 1.1, .1), (.98, 1.2, .08), (.98, 1.18, .03)], 1), .011, 6, .1, ends=True)


# ---- walls ----
def corners(m, mat): [m.tube(mat, [(x, y, .001), (x, y + .002, .001)], .001, 3, 1) for x, y in ((-.42, 0), (.42, 1.648))]  # so that both parts have the same bounds and lie on each other
def rope_neon(m):
    """the bracket of the sign: a dark box with a rim, .85 wide, 1.65 high; `rope-tubes` lies on the same spot and glows"""
    m.outside('riveted', (-.4, .06, .03), (.4, 1.59, .12), 'xXzZYy', (.62, .62, .66)); [m.outside('cast', a, b, 'xXzZYy', IRON) for a, b in (((-.425, .04, .02), (.425, .085, .15)), ((-.425, 1.565, .02), (.425, 1.61, .15)), ((-.425, .04, .02), (-.385, 1.61, .15)), ((.385, .04, .02), (.425, 1.61, .15)))]; [m.stick('cast', (x, y, 0), (x, y, .03), .06, .06, tint=IRON) for x in (-.3, .3) for y in (.2, 1.45)]; m.outside('cast', (-.12, 0, .03), (.12, .05, .13), 'xXzZy', IRON); corners(m, 'cast')
def rope_tubes(m):
    """a coil of rope and a hook in red glass tubes, no letters"""
    z = .165; P = []
    for i in range(46): a = -TAU / 4 + i / 45 * TAU * 2.9; r = .3 - .19 * i / 45; P.append((math.cos(a) * r, 1.17 - math.sin(a) * r, z))
    m.tube('neon_red', P, .012, 5, .6, (1.3, .75, .7)); m.tube('neon_red', smooth([(.29, 1.1, z), (.3, .95, z), (.18, .84, z), (.03, .78, z), (0, .66, z)], 2), .012, 5, .6, (1.3, .75, .7))
    m.tube('neon_red', [(math.cos(i / 12 * TAU) * .045, .605 + math.sin(i / 12 * TAU) * .045, z) for i in range(12)], .012, 5, .6, (1.3, .75, .7), closed=True); m.tube('neon_red', smooth([(0, .555, z), (0, .47, z), (.13, .38, z), (.15, .24, z), (.04, .15, z), (-.1, .17, z), (-.155, .29, z), (-.13, .34, z)], 2), .012, 5, .6, (1.3, .75, .7)); corners(m, 'neon_red')
def teal_peel(m):
    """a wall's peeling teal paint, 2 x 2 m, its edges bare plaster"""
    m.quad('peel', (-1, 0, .012), (1, 0, .012), (1, 2, .012), (-1, 2, .012)); r = random.Random(2); E = 9
    for s in range(4):
        for i in range(E): a, b = -1 + 2 * i / E, -1 + 2 * (i + 1) / E; T = [((a, 0), (b, 0)), ((b, 2), (a, 2)), ((-1, 2 - (a + 1)), (-1, 2 - (b + 1))), ((1, a + 1), (1, b + 1))][s]; o = [(0, -.02), (0, .02), (-.02, 0), (.02, 0)][s]; p, q = T; m.quad('peel', (p[0] + o[0], p[1] + o[1], 0), (q[0] + o[0], q[1] + o[1], 0), (q[0], q[1], .012), (p[0], p[1], .012), ((.01, .99), (.06, .99), (.06, .97), (.01, .97)), (.9, .9, .9), [(0, 0, 1)] * 4)


# ---- the Hanging Village ----
def coil(k, mat, R, r, tint=W):
    """a hung coil, its top at the origin, flat to the wall: one bundle that shows its strands"""
    k.tube(mat, [(math.sin(a / 12 * TAU) * R, -R * 1.2 + math.cos(a / 12 * TAU) * R * 1.2, r) for a in range(12)], r, 5, .22, tint, closed=True); k.tube(mat, [(R + math.cos(a / 6 * TAU) * r * 1.15, -R * 1.2 + .01 * a / 6, r + math.sin(a / 6 * TAU) * r * 1.15) for a in range(6)], r * .3, 3, .1, by(tint, .8), closed=True)
def rope_pegs(m):
    """coils of rope in three sizes on pegs, 1 wide, 1.4 high, for a shutter or a wall"""
    for y in (1.36, .72): m.stick('timber', (-.5, y, .012), (.5, y, .012), .08, .024, (0, 1, 0), (.9, .85, .8))
    for x, y, mat, R, r, t in ((-.3, 1.36, 'straw', .16, .04, W), (.12, 1.36, 'blue_rope', .13, .034, (1.15, 1.15, 1.2)), (.4, 1.36, 'straw', .07, .024, (.85, .8, .75)), (-.34, .72, 'blue_rope', .1, .028, (1.15, 1.15, 1.2)), (.02, .72, 'straw', .19, .045, (.95, .92, .88)), (.38, .72, 'straw', .1, .028, W)):
        m.tube('timber', [(x, y, .02), (x, y + .025, .14)], .014, 4, .1, (1, .9, .8), ends=True); m.set(lambda k: coil(k, mat, R, r, t), (x, y + .02, .026))
    m.outside('timber', (-.5, .0, 0), (.5, .03, .14), 'xXZYy', (.9, .85, .8)); m.turned('timber', (.33, .03, .07), [(.06, 0), (.06, .015), (.025, .02), (.025, .11), (.06, .115), (.06, .13), (0, .13)], 10); m.turned('blue1', (.33, .05, .07), [(.045, 0), (.048, .03), (.045, .06)], 10, rep=2); m.tube('straw1', [(-.2 + math.cos(a / 12 * TAU) * .1, .045 + a * .0008, .07 + math.sin(a / 12 * TAU) * .055) for a in range(12)], .015, 5, .2, closed=True)
def rope_hank_tall(m):
    """a hank of new rope as tall as a man, .5 wide, 1.7 high, hung from a beam"""
    r = random.Random(4)
    for i in range(6): x, z, d = -.13 + i * .052, (-.05, .05)[i % 2] + r.uniform(-.02, .02), r.uniform(0, .1); m.tube('straw1', ([(x * .35, -.05, z * .6), (x - .075, -.5, z - .03), (x - .1, -1.15, z), (x - .02, -1.6 + d, z + .02), (x + .09, -1.2, z + .02), (x + .08, -.5, z + .03), (x * .35, -.05, z * .6)]), .027, 5, .3, (1.0 + .06 * (i % 2), 1.0, .97))
    for y in (-.34, -.4): m.tube('straw1', [(math.cos(a / 12 * TAU) * .19, y, math.sin(a / 12 * TAU) * .125) for a in range(12)], .024, 5, .3, (.85, .8, .74), closed=True)
    m.tube('hemp', smooth([(-.05, -.08, 0), (0, 0, 0), (.05, -.08, 0)], 1), .016, 5, .2); m.tube('straw1', [(.1, -1.5, .06), (.16, -1.62, .09), (.14, -1.7, .1)], .025, 5, .3, ends=True)
def blown_wash(m):
    """seven pieces on a line, all blown towards its +x end, 5.5 wide"""
    X = 2.75; Y = lambda x: 1.1 - .09 * (1 - (x / X) ** 2); m.tube('hemp', [(-X + i * X / 5, Y(-X + i * X / 5), 0) for i in range(11)], .01, 4, .3); r = random.Random(9)
    for x, w, h, mat, t in ((-2.35, .55, .7, 'sailcloth', (1.05, .5, .42)), (-1.65, .6, .8, 'sailcloth', (1.2, 1.16, 1.08)), (-.92, .55, .62, 'sailcloth', (.5, .82, .76)), (-.2, .62, .85, 'sailcloth', (1.12, .86, .55)), (.55, .5, .6, 'shirt', (.75, .8, 1.0)), (1.2, .62, .8, 'sailcloth', (1.2, 1.15, 1.0)), (1.95, .5, .66, 'sailcloth', (1.0, .55, .45))):
        n, k = 4, 3; ph = r.uniform(0, 6); P = lambda i, j: (x + (i / n - .5) * w + (.5 * (j / k) ** 1.3 + .03 * math.sin(j * 2 + ph)) * h, Y(x + (i / n - .5) * w) - h * (j / k) * (.84 - .16 * j / k) + .035 * math.sin(i * 1.7 + ph) * j / k, .07 * math.sin(i * 1.6 + j * 1.3 + ph) * (.3 + j / k)); u = lambda i, j: (.02 + .96 * i / n, .02 + .96 * j / k)
        for i in range(n):
            for j in range(k): both(m, mat, P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), uv=(u(i, j + 1), u(i + 1, j + 1), u(i + 1, j), u(i, j)), tint=t)
        [m.stick('timber', (px, Y(px) - .045, .006), (px, Y(px) + .022, .004), .014, .02, tint=(1.4, 1.25, 1.05)) for px in (x - w * .42, x + w * .42)]


THINGS = [well_basket, well_tin, well_satchel, hoist_cradle, brake_post, brake_arm, lift_gate, rope_neon, rope_tubes, teal_peel, rope_pegs, rope_hank_tall, blown_wash]
if __name__ == '__main__': write(OUT, Well, THINGS)
