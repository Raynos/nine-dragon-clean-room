"""What lies at the water under the Black Streets: a sampan half sunk, an old ladder down a pier, wet nets over a railing's foot, a cracked water jar. It wears
the pool's painted sheet (pond.py), and iron and wood from the foundry's, the keepers' and the lodging hall's.

  python3 -I tools/look/catalogue/quay.py <painted> <out>    then make.mjs with quay.json"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
PAINTED, OUT = sys.argv[1:3]
from kit import add, both, by, heap, kit, sub, unit, write, TAU
from ward import smooth
from river import hull
OF = lambda sheet, box: (f'{PAINTED}/{sheet}/mockup.png', box)
CELLS = ['large', 'large_pale', 'large_green', 'lily', 'pad', 'lotus', 'bud', 'stalk', 'stone', 'wet', 'granite', 'canes', 'planks', 'net', 'clay', 'floats']
PARTS = {'tar': (12, 870, 240, 960), 'board': (10, 860, 246, 910), 'algae': (10, 985, 246, 1016), 'cork': (796, 860, 880, 930), 'red': (900, 822, 940, 890), 'glaze': (530, 860, 680, 1000)}
Quay = kit(f'{PAINTED}/pond/mockup.png', CELLS, PARTS, ('planks', 'board', 'algae', 'tar', 'hemp', 'lid'), {'cast': OF('slag', (772, 262, 1018, 506)), 'hemp': OF('keeper', (772, 283, 1020, 311)), 'lid': OF('hall', (14, 10, 246, 76))})
RUST = (1.5, 1.05, .8)


def sunk_sampan(m):
    """a sampan that went down by the stern, its nose up, 4.2 long, tied by a slack rope"""
    def boat(k):
        hull(k, 4.1, 1.3, 0, .5, .3, .7, n=10, tint=(1.0, 1.0, .95), bow=.3)
        for x, w in ((-.75, .56), (.1, .6), (.95, .52)): k.stick('board', (x, .42, -w), (x, .42, w), .24, .035, (1, 0, 0), (1.05, 1, .95))
        for i in range(3): k.stick('board', (1.2, .3 + .02 * i, -.32 + i * .3), (1.95, .47 + .02 * i, -.22 + i * .2), .2, .025, (0, 0, 1), (.95, .9, .85))
        k.stick('board', (-.6, .47, -.3), (.6, .5, .45), .16, .025, (0, 0, 1), (1.1, 1.0, .9)); k.turned('cast', (1.8, .66, 0), [(.03, 0), (.028, .1), (.045, .11), (.03, .14), (0, .145)], 7, tint=RUST)
        k.quad('net', (-1.75, .2, -.42), (-1.75, .2, .42), (-.8, .18, .5), (-.8, .18, -.5), tint=(.55, .6, .5))
    m.set(boat, (0, .24, 0), 9, 0, 11); m.tube('hemp', smooth([(1.78, .75, -.02), (1.95, .55, -.18), (2.05, .3, -.34), (2.08, .02, -.45)], 2), .018, 5, .25)
def water_ladder(m):
    """an iron ladder down a pier, .6 wide, 4 m high, two rungs gone, one bent; its back on the wall, weed where the tide stands"""
    c = lambda y: by(RUST, .55 + .45 * min(1, y / 1.6))
    for s in (-1, 1):
        for y0, y1 in ((0, .8), (.8, 1.6), (1.6, 2.8), (2.8, 3.72)): m.stick('cast', (s * .27, y0, .2), (s * .27, y1, .2), .05, .016, tint=c((y0 + y1) / 2), skip='ab')
        m.tube('cast', smooth([(s * .27, 3.7, .2), (s * .27, 3.93, .17), (s * .27, 3.98, .08), (s * .27, 3.98, .0)], 1), .022, 6, .4, RUST); m.stick('algae', (s * .27, .0, .204), (s * .27, .75, .204), .06, .02, tint=(.8, .9, .6), skip='ab')
        for y in (.5, 1.9, 3.3): m.stick('cast', (s * .27, y, 0), (s * .27, y, .2), .045, .014, tint=c(y))
    for i in range(12):
        y = .22 + i * .3
        if i in (4, 9):
            for s in (-1, 1): m.tube('cast', [(s * .27, y, .2), (s * .19, y - .02, .205)], .014, 5, .3, c(y), ends=True)
        else: b = i == 6; m.tube('cast', [(-.27, y, .2), (0, y - .07 * b, .2 + .03 * b), (.27, y, .2)], .014, 5, .3, c(y))
def wet_nets(m):
    """a heap of wet nets with cork and red floats, thrown down against a railing's foot, 1.4 x .9 x .6"""
    r = random.Random(4); H = ((-.12, .02, .5, .5), (.33, .08, .35, .3), (-.36, -.14, .32, .34))
    for (x, z, R, h), rings, sides in zip(H, (4, 3, 3), (13, 11, 10)): heap(m, 'net', (x, 0, z), R, h, r, rings, sides, .55, (.92, .92, .87))
    top = lambda x, z: max([0] + [h * (1 - ((x - a) ** 2 + (z - b) ** 2) / R / R) for a, b, R, h in H]); P = [(-.62, .1), (-.42, .27), (-.12, .33), (.12, .16), (.3, .3), (.5, .22), (.6, -.02), (.42, -.18), (.15, -.12), (-.1, -.1)]
    L = smooth([(x, top(x, z) + .03, z) for x, z in P], 3); m.tube('hemp', L, .013, 5, .2, (.9, .88, .8))
    for i, k in enumerate(range(2, len(L) - 1, 3)): a, b = L[k], L[k + 1]; u = unit(sub(b, a)); m.tube('red' if i % 2 else 'cork', [add(a, by(u, -.045)), add(a, by(u, .045))], .042, 8, .12, (1.1, 1.05, 1.0), ends=True)
def cracked_jar(m):
    """a big brown water jar with a wooden lid pushed aside, a crack down its front, .7 across, .8 high"""
    t = (1.05, 1.0, .95); m.turned('clay', (0, 0, 0), [(.19, 0), (.24, .06), (.315, .22), (.345, .4), (.33, .54), (.275, .65)], 18, tint=t, rep=2); m.turned('glaze', (0, 0, 0), [(.275, .65), (.262, .67), (.285, .69), (.29, .715), (.27, .725), (.245, .71), (.24, .62)], 18, tint=t, rep=3); m.turned('tar', (0, .6, 0), [(.24, 0), (0, -.01)], 12, tint=(.12, .11, .1))
    R = lambda y: 1.012 * (.275 + (.65 - y) / .11 * .055 if y > .54 else .33 + (.54 - y) / .14 * .015 if y > .4 else .345 - (.4 - y) / .18 * .03); p = lambda x, y: (math.sin(x / .33) * R(y), y, math.cos(x / .33) * R(y)); K = [(0, .65), (.035, .57), (-.02, .48), (.04, .4), (.01, .31), (.06, .23)]
    for (x0, y0), (x1, y1) in zip(K, K[1:]): both(m, 'tar', p(x0 - .006, y0), p(x1 - .005, y1), p(x1 + .005, y1), p(x0 + .006, y0), tint=(.08, .07, .06))
    def lid(k):
        for z, w in ((-.23, .2), (-.077, .3), (.077, .3), (.23, .2)): k.stick('lid', (-w, 0, z), (w, 0, z), .15, .028, (0, 0, 1), (1.3, 1.2, 1.1))
        for x in (-.13, .13): k.stick('lid', (x, .028, -.27), (x, .028, .27), .05, .028, (1, 0, 0), (1.15, 1.05, .95))
    m.set(lid, (.09, .765, -.03), 0, 20, 8)


if __name__ == '__main__': write(OUT, Quay, [sunk_sampan, water_ladder, wet_nets, cracked_jar])
