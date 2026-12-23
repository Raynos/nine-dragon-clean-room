"""The Foundry's second set: what lies on and over the melt, a hood for its wall, moulds, slag and the founders' long tools. It wears the hoist's sheet and a few
surfaces of the foundry's and the riveters'.

  python3 -I tools/look/catalogue/slag.py <painted> <out>    then make.mjs with slag.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import add, both, by, chain, cross, flat, kit, sub, unit, write, TAU, W
from ward import smooth
PAINTED, OUT = sys.argv[1:3]
CELLS = ['wicker', 'redtin', 'satchel', 'planks', 'straw', 'blue_rope', 'green', 'cast', 'slag', 'embers', 'riveted', 'sand', 'granite', 'bark', 'leaves', 'ribbon']
OF = lambda sheet, i: (f'{PAINTED}/{sheet}/mockup.png', (i % 4 * 256 + 6, i // 4 * 256 + 6, i % 4 * 256 + 250, i // 4 * 256 + 250))
Slag = kit(f'{PAINTED}/slag/mockup.png', CELLS, {'crust': (262, 520, 380, 640), 'sandy': (800, 726, 980, 742)}, ('charred', 'hickory'), {'forged': OF('foundry', 1), 'burnt': OF('foundry', 2), 'charred': (f'{PAINTED}/foundry/mockup.png', (262, 262, 506, 320)), 'ladle': OF('foundry', 3), 'glass': OF('foundry', 8), 'hickory': OF('rivet', 5)})
IRON, HOT = (1.5, 1.45, 1.4), (1.5, 1.2, 1.0)


def lump(m, mat, at, size, seed, tint=W, n=9, k=4):
    """a broken lump, faces flat, standing on its foot"""
    r = random.Random(seed); P = [[None] * n for _ in range(k + 1)]
    for j in range(k + 1):
        e = j / k * .92 + .04
        for i in range(n): a = (i + (j % 2) * .5) / n * TAU; q = math.sin(math.pi * (e * .4 + .4)) * r.uniform(.78, 1.12); P[j][i] = add(at, (math.cos(a) * size[0] / 2 * q, max(0, (j / k) * size[1] * (1 + (r.uniform(-.12, .08) if j else 0))), math.sin(a) * size[2] / 2 * q))
    def tri(a, b, c, u): f = unit(cross(sub(b, a), sub(c, a))); m.quad(mat, a, b, c, c, u, by(tint, r.uniform(.85, 1.15)), [f] * 4)
    for j in range(k):
        for i in range(n):
            q = (i + 1) % n; o = j % 2; a, b, c, d = P[j][i], P[j][q], P[j + 1][i], P[j + 1][q]; u0, u1, v0, v1 = .02 + .96 * (i % 3) / 3, .02 + .96 * (i % 3 + 1) / 3, .98 - .96 * (j % 3) / 3, .98 - .96 * (j % 3 + 1) / 3; U = lambda *l: tuple(l) + (l[-1],)
            if o: tri(a, c, d, U((u0, v0), (u0, v1), (u1, v1))); tri(a, d, b, U((u0, v0), (u1, v1), (u1, v0)))
            else: tri(a, c, b, U((u0, v0), (u0, v1), (u1, v0))); tri(b, c, d, U((u1, v0), (u0, v1), (u1, v1)))
    t = by([sum(p[x] for p in P[k]) for x in range(3)], 1 / n); [tri(P[k][i], t, P[k][(i + 1) % n], ((.1, .9), (.5, .1), (.9, .9), (.9, .9))) for i in range(n)]


def melt_lip(m):
    """two metres of black iron lip for the kerb of the melt, its nose hanging .07 over the channel at +z"""
    X = 1.0; Y = .07; prof = [(-.13, 0 + Y), (-.13, .025 + Y), (.1, .03 + Y), (.135, .02 + Y), (.15, -.02 + Y), (.15, 0), (.12, 0), (.12, Y)]; n = 6; r = random.Random(3); w = [[r.uniform(-.006, .006) for _ in prof] for _ in range(n + 1)]
    for i in range(n):
        x0, x1 = -X + 2 * X * i / n, -X + 2 * X * (i + 1) / n
        for k in range(len(prof) - 1): a, b = prof[k], prof[k + 1]; f = unit((0, b[0] - a[0], a[1] - b[1])); e = lambda q, j, t: (q[1] + (w[j][t] if 1 < t < 6 else 0)); hot = k in (3, 4, 5); m.quad('burnt' if hot else 'cast', (x0, e(a, i, k), a[0]), (x1, e(a, i + 1, k), a[0]), (x1, e(b, i + 1, k + 1), b[0]), (x0, e(b, i, k + 1), b[0]), ((.02 + .48 * (i % 2), .9), (.5 + .48 * (i % 2), .9), (.5 + .48 * (i % 2), .3), (.02 + .48 * (i % 2), .3)), HOT if hot else IRON, [f] * 4)
    for x in (-X, X): s = 1 if x > 0 else -1; q = [(x, y, z) for z, y in ((-.13, Y), (.12, Y), (.12, .1), (-.13, .095))]; m.quad('cast', *(q if s < 0 else q[::-1]), tint=IRON); q = [(x, y, z) for z, y in ((.12, 0), (.15, 0), (.14, .095), (.12, .1))]; m.quad('cast', *(q if s < 0 else q[::-1]), tint=IRON)
    [m.turned('forged', (x, .1, -.07), [(.024, -.006), (.02, .014), (0, .016)], 6, tint=IRON) for x in (-.8, -.27, .27, .8)]; [lump(m, 'crust', (x, .09, z), (a, .03, b), 5 + i, (.9, .8, .75), 7, 1) for i, (x, z, a, b) in enumerate(((-.5, .06, .3, .13), (.45, .05, .42, .15), (.0, .08, .16, .1)))]
def melt_grate(m):
    """an iron grate to lie on both kerbs over the melt, 2.2 along it, 1.3 across, .06 thick"""
    X, Z = 1.1, .65; [m.stick('cast', (-X, .03, z), (X, .03, z), .06, .06, (0, 1, 0), IRON) for z in (-Z + .03, Z - .03)]; n = 13; [m.stick('forged', (-X + .06 + i * (2 * X - .12) / (n - 1), .028, -Z + .05), (-X + .06 + i * (2 * X - .12) / (n - 1), .028, Z - .05), .035, .05, (1, 0, 0), IRON, skip='ab') for i in range(n)]; [m.stick('forged', (-X + .02, .046, z), (X - .02, .046, z), .035, .026, (0, 0, 1), IRON) for z in (-.24, 0, .24)]
    [m.tube('forged', [(s * .8, .05, z - .08), (s * .8, .058, z - .07), (s * .8, .058, z + .07), (s * .8, .05, z + .08)], .01, 5, .2, IRON) for s in (-1, 1) for z in (-.5, .5)]
def soot_hood(m):
    """a big riveted hood for a wall, 3 wide, 1.8 high, 1.1 deep, with the stump of its flue"""
    X, D = 1.5, 1.1; x1, d1, y0, y1, y2 = .42, .5, .22, 1.35, 1.8; T = (1.2, 1.15, 1.1)
    lo = [(-X, y0, 0), (-X, y0, D), (X, y0, D), (X, y0, 0)]; hi = [(-x1, y1, 0), (-x1, y1, d1), (x1, y1, d1), (x1, y1, 0)]; n = 3
    m.quad('riveted', lo[0], lo[1], hi[1], hi[0], tint=T); m.quad('riveted', lo[2], lo[3], hi[3], hi[2], tint=T)
    for i in range(n): f = lambda a, b, t: add(a, by(sub(b, a), t)); a, b = i / n, (i + 1) / n; u = ((.02, .98), (.98, .98), (.98, .02), (.02, .02)); m.quad('riveted', f(lo[1], lo[2], a), f(lo[1], lo[2], b), f(hi[1], hi[2], b), f(hi[1], hi[2], a), u if i % 2 == 0 else (u[1], u[0], u[3], u[2]), T)
    m.outside('riveted', (-x1, y1, 0), (x1, y2, d1), 'xXZY', T); [m.outside('cast', a, b, 'xXzZYy', IRON) for a, b in (((-X - .0, 0.16, D - .05), (X, .26, D)), ((-X, .16, 0), (-X + .05, .26, D)), ((X - .05, .16, 0), (X, .26, D)), ((-x1 - .03, y1 - .03, 0), (x1 + .03, y1 + .04, d1 + .03)))]
    [m.stick('forged', (s * (X - .06), .2, .03), (s * (X - .06), 0, .03), .06, .02, tint=IRON) for s in (-1, 1)]; [m.tube('forged', [(s * 1.3, .2, D - .06), (s * 1.12, 1.55, .02)], .014, 5, .4, IRON) for s in (-1, 1)]
def mould_stack(m):
    """black moulds in stacks, 1.2 wide, .9 high"""
    r = random.Random(6)
    for x, z, n in ((-.31, -.05, 4), (.31, .02, 3)):
        for i in range(n):
            w, d, h, y = .56 - .02 * (i % 2), .46, .2, i * .215; yaw = r.uniform(-5, 5); T = by(W, (.95, .8, .88, .75)[i % 4])
            def frame(k): k.outside('charred', (-w / 2, 0, -d / 2), (w / 2, h, d / 2), 'xXzZ', by(T, 1.5)); [k.outside('cast', (s * w / 2 - .012, .06, -.05), (s * w / 2 + .03 * (s > 0) + .012, .1, .05), 'xXzZYy', IRON) for s in (-1, 1)]; k.quad('sand', (-w / 2, h, d / 2), (w / 2, h, d / 2), (w / 2, h, -d / 2), (-w / 2, h, -d / 2), tint=(1.1, 1.1, 1.1)); [k.outside('forged', (sx * (w / 2 + .003) - .02, .0, sz * d / 2 - .025), (sx * (w / 2 + .003) + .02, h, sz * d / 2 + .025), 'xXzZ', IRON) for sx in (-1, 1) for sz in (-1, 1)]
            m.set(frame, (x, y, z), yaw=yaw)
    m.set(lambda k: (k.turned('ladle', (0, 0, 0), [(.09, 0), (.12, .05), (.12, .11), (.09, .16), (0, .17)], 10, 'z'), k.turned('forged', (0, 0, 0), [(.05, .17), (.05, .2), (0, .2)], 8, 'z', IRON)), (.3, .765, .02), yaw=20)
def slag_pot(m):
    """an iron tipping pot on two wheels, a crust of slag in it, 1.3 high; its handle at +x"""
    c = (0, .42, 0); m.turned('cast', c, [(0, 0), (.16, .0), (.29, .14), (.38, .42), (.43, .72), (.47, .74), (.47, .79), (.41, .79), (.385, .68)], 18, tint=IRON, rep=3); flat(m, 'embers', [(math.cos(a / 16 * TAU) * .39, 1.1 + .015 * math.sin(a * 2.1), math.sin(a / 16 * TAU) * .39) for a in range(16)], (0, 1.13, 0), (0, 1, 0), (1.1, 1.0, .95)); lump(m, 'crust', (.12, 1.1, .1), (.3, .09, .26), 4, (1.1, 1, .95), 7, 2); lump(m, 'crust', (-.16, 1.1, -.08), (.26, .07, .3), 8, (1, .9, .85), 7, 2)
    m.turned('forged', (0, .86, 0), [(.415, -.03), (.44, -.03), (.44, .03), (.42, .03)], 18, tint=IRON, rep=3)
    for s in (-1, 1): m.tube('forged', [(0, .86, s * .43), (0, .86, s * .58)], .035, 8, .2, IRON, ends=True); m.stick('cast', (-.02, .3, s * .55), (0, .92, s * .55), .1, .04, tint=IRON); m.turned('cast', (0, .3, s * .62), [(.25, -.03), (.3, -.03), (.3, .03), (.25, .03), (.25, -.03)], 18, 'z', IRON, 3); m.turned('cast', (0, .3, s * .62), [(0, -.045), (.06, -.045), (.06, .045), (0, .045)], 10, 'z', IRON); [m.stick('cast', (0, .3, s * .62), (math.cos(a) * .26, .3 + math.sin(a) * .26, s * .62), .04, .025, (0, 0, 1), IRON, skip='ab') for a in [i / 6 * TAU for i in range(6)]]; m.stick('forged', (0, .33, s * .55), (.95, .72, s * .3), .045, .045, tint=IRON)
    m.tube('forged', [(0, .3, -.66), (0, .3, .66)], .028, 7, .3, IRON, ends=True); m.tube('hickory', [(.95, .72, -.4), (.95, .72, .4)], .024, 7, .4, (.7, .65, .6), ends=True); m.stick('forged', (.5, .52, -.1), (.62, 0, -.1), .04, .03, tint=IRON); m.quad('crust', (-.07, .85, .425), (.1, .85, .42), (.12, 1.215, .475), (-.09, 1.215, .475), tint=(.9, .8, .75))
def slag_lump(m):
    """three lumps of slag, black and glassy, 1 m wide"""
    lump(m, 'slag', (-.18, 0, -.03), (.62, .46, .5), 11, (1.15, 1.15, 1.2), 10, 4); lump(m, 'slag', (.28, 0, .08), (.42, .28, .38), 12, (1.0, 1.0, 1.05), 9, 3); lump(m, 'glass', (.1, 0, .26), (.24, .13, .2), 13, (1.0, 1.0, 1.0), 8, 2); [lump(m, 'crust', (x, 0, z), (.1, .05, .09), 20 + i, W, 6, 1) for i, (x, z) in enumerate(((-.42, .26), (.45, -.12), (-.1, .33)))]
def founder_tools(m):
    """a ladle, a skimmer and a rake on long handles, leaning together, 1.9 high"""
    T = (1.4, 1.35, 1.3); c = (0, 1.45, 0)
    def shaft(a, top, grip=.45): foot = (math.cos(a) * .42, .0, math.sin(a) * .42); d = unit(sub(c, foot)); e = add(foot, by(d, top)); m.tube('forged', [add(foot, by(d, .1)), e], .016, 7, .5, T, ends=True); m.tube('hickory', [add(foot, by(d, top - grip)), add(foot, by(d, top + .02))], .022, 7, .4, (.75, .7, .65), ends=True); return foot, d
    f, d = shaft(1.2, 1.92); m.turned('ladle', (f[0], 0, f[2]), [(0, 0), (.07, .01), (.1, .06), (.112, .15), (.1, .15), (.085, .07), (0, .03)], 14, tint=(1.1, 1.1, 1.1)); m.stick('forged', (f[0], .14, f[2]), add(f, by(d, .2)), .03, .014, tint=T)
    f, d = shaft(3.4, 1.86); m.set(lambda k: (k.turned('forged', (0, 0, 0), [(0, -.008), (.13, -.012), (.135, 0), (.13, .012), (0, .008)], 14, 'z', T), [k.turned('cast', (x, y, .0), [(.013, .0125), (0, .0128)], 6, 'z', (.2, .2, .2)) for x in (-.06, 0, .06) for y in (-.06, 0, .06)]), add(f, (0, .13, 0)), pitch=-15, yaw=math.degrees(math.pi / 2 - 3.4))
    f, d = shaft(5.4, 1.88); s = (-math.sin(5.4), 0, math.cos(5.4)); m.stick('forged', add(f, by(s, -.2), (0, .1, 0)), add(f, by(s, .2), (0, .1, 0)), .05, .02, (0, 1, 0), T); [m.stick('forged', add(f, by(s, q), (0, .1, 0)), add(f, by(s, q), (0, 0, 0)), .022, .018, tint=T) for q in (-.18, -.09, 0, .09, .18)]
    m.tube('forged', [add(c, (math.cos(a / 10 * TAU) * .05, -.02 + .015 * math.sin(a), math.sin(a / 10 * TAU) * .05)) for a in range(10)], .009, 4, .2, T, closed=True)


THINGS = [melt_lip, melt_grate, soot_hood, mould_stack, slag_pot, slag_lump, founder_tools]
if __name__ == '__main__': write(OUT, Slag, THINGS)
