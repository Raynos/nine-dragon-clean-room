"""Five small buildings worked out by hand, each drawn weak and drawn strong. Neither tester was mended against them.

    python own.py            both testers on all ten, against the hand sums. Ends with 1 if either is wrong

Each sum gives load over breaking strength. The weak one is well over 1 and the strong one well under, so the answer doesn't hang on a detail.
Only the pieces named in `watch` are judged: must they come down, or must nothing at all come down."""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)+'/collapse']; sys.dont_write_bytecode = True
from build import Build


def bends(t, push=0):
    """What a metre width of concrete t thick can take, kNm, carrying `push` kPa: 1% of bars, all at their yield (5,000 kPa over the section), against a strip of concrete at 26,800 kPa."""
    n = 5000+push; return n*t*t/2*(1-n/31800)


def flat(name, wind=0): b = Build(name, wind=wind); b.rock(0, 0, 400, 400, 0, 'rock'); return b


def leaning(weak):
    """Two legs lean sideways, 40 m of bridge on their heads. The bridge can't prop them, as both lean the same way."""
    e = 12 if weak else 1; b = flat('a long bridge on two leaning legs'); y, l = 32, math.hypot(30, e); ny, nz = e/l, -30/l      # a beam is drawn by the middle of its top face: 1 m off its centre
    for s in (-1, 1): b.add('foundation', f'pad{s}', foot=(s*20, 0, 0), size=(12, 2, 16), group=f'leg{s}', anchor=True); b.add('beam', f'leg{s}', **{'from': (s*20, 2+ny, nz), 'to': (s*20, y+ny, e+nz)}, size=(2, 2), group=f'leg{s}'); b.add('foundation', f'head{s}', foot=(s*20, y-.8, e), size=(3, 1.5, 4), group=f'leg{s}')      # a level head for the bridge to sit on
    b.add('bridge', 'bridge', **{'from': (-20.9, y+2.2, e), 'to': (20.9, y+2.2, e)}, size=(4, 1.5))
    end = (11*1.5+5)*4*20.9+18*24.5; own = 4*24.5*l; return b, 'leg', (end*e+own*e/2)/(2*bends(2, (end+own)/4))


def balconies(weak):
    """Three balconies on a thick wall, each with a screen 6 m tall on its edge, in a full typhoon: 2.3 kPa here, times 1.3 for a screen, half on each face. The wall behind may shelter one face, so at least 1.4 kPa, at most 3.5."""
    t = .08 if weak else .4; b = flat('a row of balconies with tall screens in a storm', 1); b.add('foundation', 'pad', foot=(0, 0, 0), size=(24, 2, 14), group='w', anchor=True); b.add('wall', 'wall', foot=(0, 2, 0), size=(20, 40, 3), group='w')
    for i, y in enumerate((12, 22, 32)): b.add('slab', f'balcony{i}', top=(0, y, 2.5), size=(18, .6, 2), group='w'); b.add('wall', f'screen{i}', foot=(0, y, 3.5-t/2), size=(18, 6, t), group='w')
    return b, 'screen', (1.4 if weak else 3.5)*6**2/2/bends(t)


def rim(weak):
    """A tower on a ring wall 6 m thick and 20 m in radius. Its weight is 3 m outside the edge of the wall, or on the middle of it."""
    r = 26 if weak else 20; b = flat('a tower on the rim of a ring wall'); n = 16; w = 2*23*math.tan(math.pi/n)
    for i in range(n): a = 2*math.pi*i/n; b.add('wall', f'ring{i}', foot=(20*math.cos(a), 0, 20*math.sin(a)), size=(6, 15, w), yaw=-math.degrees(a), group='ring')
    b.house('tower', r, 16, 0, 10, 40, 10); return b, 'tower', (r-20)/3


def tall_legs(weak):
    """A roof on four legs 60 m tall, stiff at both ends, free to sway: each buckles at pi^2 E I / L^2."""
    a = .5 if weak else 1.5; b = flat('a roof on four tall legs')
    for i in (-1, 1):
        for k in (-1, 1): b.add('foundation', f'pad{i}{k}', foot=(4*i, 0, 4*k), size=(4, 2, 4), group='r', anchor=True); b.add('column', f'leg{i}{k}', foot=(4*i, 2, 4*k), size=(a, 60, a), group='r')
    b.add('slab', 'roof', foot=(0, 62, 0), size=(10, .6, 10), group='r'); return b, 'roof', ((.6*24.5+5)*100/4+a*a*24.5*30)/(math.pi**2*15e6*a**4/12/60**2)


def hung(weak):
    """A block of 8 by 3 by 8 m and 300 kN a cubic metre hung from four round cables: each carries a quarter. The end plates are wide enough not to tear out: 14,500 kN on 6.8 m2 is 2,100 kPa, of 5,000."""
    t = .08 if weak else .2; b = flat('a heavy block on four cables')
    for k in (-1, 1):
        for i in (-1, 1): b.add('foundation', f'pad{i}{k}', foot=(6.5*i, 0, 3*k), size=(5, 2, 5), group=f'f{k}', anchor=True); b.add('column', f'post{i}{k}', foot=(6.5*i, 2, 3*k), size=(4, 18, 4), group=f'f{k}')
        b.add('beam', f'beam{k}', **{'from': (-8.5, 25, 3*k), 'to': (8.5, 25, 3*k)}, size=(4, 5), group=f'f{k}')
    b.add('slab', 'floor', top=(0, 10, 0), size=(8, 3, 8), group='floor', weight=300, links=True)
    for i in (-1, 1):
        for k in (-1, 1): b.add('cable', f'cable{i}{k}', **{'from': (3*i, 9.9, 3*k), 'to': (3*i, 20.1, 3*k)}, size=(t,), plate=2.6); b.join(f'cable{i}{k}', 'floor', 'fixed'); b.join(f'cable{i}{k}', f'beam{k}', 'fixed')
    return b, 'floor', (3*300+5)*64/4/(1.57e6*math.pi*t*t/4)


ALL = [leaning, balconies, rim, tall_legs, hung]


def cities():
    for f in ALL:
        for weak in (True, False): yield f'{f.__name__} ({"weak" if weak else "strong"})', f(weak)[0].d, {}


if __name__ == '__main__':
    import both
    bad = 0
    for f in ALL:
        for weak in (True, False):
            b, watch, share = f(weak); said = []
            for g in (both.repaired, both.fast_):
                a = g(b.d, {}); q = [p for i, p in a['piece'].items() if i.startswith(watch)]; ok = not a['err'] and (any(p['fell'] > 0 for p in q) if weak else a['fell'] == 0 and not a['ground']); bad += not ok
                said.append(f"{'right' if ok else 'WRONG'}: {a['fell']} of {a['of']} blocks fall, {watch} at {max(p['load'] for p in q):.0f}% {' '.join(a['err'])}")
            print(f"{f.__name__:10} {'weak' if weak else 'strong':6} by hand {100*share:4.0f}% of breaking, {'falls' if weak else 'stands':6} | repaired {said[0]} | fast {said[1]}")
    sys.exit(bad > 0)
