"""The reviewer's faults drawn many other ways: grid, turn, thickness, distance. The answer may not jump about.   python sweep.py [name ...]"""
import copy, math, sys, time, numpy as np, core
from fooled import *
S = {}
def sweep(f): S[f.__name__] = f; return f
def go(b, **k): c = core.City(copy.deepcopy(b.d)); r = core.Run(c, log=lambda *a: 0, **k).go(); s = r.summary(); return ('falls' if s['fell'] or s['ground_lost'] else 'stands'), round(100*s['hardest'])
def turned(b, a):
    """The whole city turned about the upright axis."""
    R = core.turn(a); d = copy.deepcopy(b.d); d['wind'] = 0
    for p in d['pieces']:
        for k in ('foot', 'top', 'mid', 'from', 'to'):
            if k in p: p[k] = (R@np.array(p[k], float)).tolist()
        if 'from' not in p: p['yaw'] = p.get('yaw', 0)+a
    b.d = d; return b
@sweep
def planks():
    for t, L, want in ((1, 200, 'falls'), (8, 200, 'falls'), (30, 200, 'falls'), (20, 15, 'stands'), (6, 8, 'stands')):
        for cell in (None, 3, 100): b = flat('p'); [b.rock(s*(L/2+25), 0, 50, 40, 60, f'c{s}', bottom=0) for s in (-1, 1)]; b.add('ground', 'plank', mat='rock', foot=(0, 60, 0), size=(L+10, t, 10), **({'cell': cell} if cell else {})); yield f'{t} m thick over {L} m, cell {cell}', want, go(b)
@sweep
def ledge():
    for out, h, want in ((3, 10, 'stands'), (6, 10, 'stands'), (30, 10, 'falls'), (40, 3, 'falls')): b = flat('l'); b.rock(0, 0, 60, 60, 40, 'cliff', bottom=0); b.rock(out, 0, 60, 60, 40+h, 'lip', bottom=40); yield f'rock ledge {h} m thick out {out} m', want, go(b)
@sweep
def needles():
    for w, h, want in ((1, 300, 'falls'), (3, 300, 'falls'), (10, 60, 'stands'), (30, 80, 'stands'), (4, 30, 'stands')): b = flat('n'); b.rock(0, 0, w, w, h, 'n', bottom=0); yield f'rock post {w} m square {h} m tall', want, go(b)
@sweep
def creep():
    for d in (1, 2, 5, 12, 15, 17, 19, 20, 24):
        b = flat('c'); [b.rock(d*i, 0, 50, 50, 10*(i+1), f's{i}', bottom=10*i) for i in range(10)]; yield f'ten 10 m shelves 50 m square, steps of {d} m: weight {4.5*d:.0f} m from the middle of 25', 'falls' if d > 7 else 'stands' if d < 2 else None, go(b)
@sweep
def skins():
    for e in (.1, .5, 1, 3): b = flat('s'); b.rock(0, 0, 60, 60, 12, 'fill', mat='fill', bottom=0); [b.rock(x, z, w, d, 12, f'bank{i}', bottom=0) for i, (x, z, w, d) in enumerate(((-35, 0, 10, 80), (35, 0, 10, 80), (0, -35, 60, 10), (0, 35, 60, 10)))]; b.rock(0, 0, 21, 21, 12+e, 'skin', mat='rock', bottom=12); b.house('tower', 0, 13+e, 0, 18, 60, 18); yield f'rock skin {e} m', 'falls', go(b)
@sweep
def pockets():
    for y in np.arange(8.5, 14.6, .5): b = flat('d'); [b.house(n, s*9, 1, 0, 12, 20, 12) for n, s in (('a', -1), ('b', 1))]; b.add('slab', 'deck', top=(0, y, 0), size=(7, .35, 4), group='deck'); yield f'deck at {y} m, 0.5 m in', 'stands', go(b)
    for q, want in ((.02, 'falls'), (.05, 'falls'), (.15, 'stands'), (.3, 'stands'), (1.5, 'stands')): b = flat('d'); [b.house(n, s*9, 1, 0, 12, 20, 12) for n, s in (('a', -1), ('b', 1))]; b.add('slab', 'deck', top=(0, 12, 0), size=(6+2*q, .35, 4), group='deck'); yield f'deck let in {q} m', want, go(b)
@sweep
def cells():
    for cell in (3, 6, 12, 24, 48, 200): b = flat('c'); [b.house(f'h{s}', s*55, 1, 0, 14, 30, 14, group='g') for s in (-1, 1)]; b.add('shell', 'block', foot=(0, 31, 0), size=(124, 6, 12), group='g', cell=cell); yield f'flats over 96 m, cell {cell}', 'falls', go(b)
    for cell in (2, 3, 6, 12, 30): b = flat('c'); [b.house(f'h{s}', s*13, 1, 0, 14, 30, 14, group='g') for s in (-1, 1)]; b.add('shell', 'block', foot=(0, 31, 0), size=(40, 9, 12), group='g', cell=cell); yield f'flats 9 m deep over 12 m, cell {cell}', 'stands', go(b)
@sweep
def rafts():
    for cell in (1.2, 2, 3.3, 5, 10): b = Build('r', edge=100); b.rock(0, 0, 200, 200, 0, 'soil', mat='soil'); b.add('foundation', 'raft', foot=(0, 0, 0), size=(9.9, 1.5, 9.9), group='t', cell=cell); b.add('shell', 'tower', mat='mega', foot=(0, 1.5, 0), size=(9, 82, 9), group='t'); yield f'9 m tower 82 m tall, raft cut at {cell}', 'falls', go(b)
    for cell in (1.2, 2, 3.3, 5, 10): b = Build('r', edge=100); b.rock(0, 0, 200, 200, 0, 'soil', mat='soil'); b.add('foundation', 'raft', foot=(0, 0, 0), size=(9.9, 1.5, 9.9), group='t', cell=cell); b.add('shell', 'tower', mat='mega', foot=(0, 1.5, 0), size=(9, 45, 9), group='t'); yield f'9 m tower 45 m tall, raft cut at {cell}', 'stands', go(b)
@sweep
def layers():
    for T, want in ((1.2, 'falls'), (3.5, 'stands')):
        for n in (1, 2, 3, 6, 9):
            b = flat('f', wind=0); [b.rock(-20, 0, 40, 40, 12*(i+1)/n, f'fill{i}', mat='fill', bottom=12*i/n) for i in range(n)]; b.rock(-50, 0, 20, 40, 12, 'bk', bottom=0); [b.rock(-20, s*25, 40, 10, 12, f's{s}', bottom=0) for s in (-1, 1)]; b.add('retaining', 'wall', foot=(T/2, 0, 0), size=(T, 12, 40), group='w', anchor=True); yield f'{T} m wall, 12 m of fill in {n} layers', want, go(b)
    for k in (.02, .1, .29, .31, .5, .9): b = flat('f', wind=0); b.rock(-20, 0, 40, 40, 12, 'fill', mat='fill', bottom=0); b.rock(-50, 0, 20, 40, 12, 'bk', bottom=0); [b.rock(-20, s*25, 40, 10, 12, f's{s}', bottom=0) for s in (-1, 1)]; b.add('retaining', 'wall', foot=(.6-k, 0, 0), size=(1.2, 12, 40), group='w', anchor=True); yield f'1.2 m wall let {k} m in', 'falls', go(b)
@sweep
def nearhouse():
    for x in (0, 1, 3, 6, 12, 20): b = flat('h', wind=0); b.rock(-30, 0, 60, 40, 8, 'fill', mat='fill', bottom=0); b.rock(-70, 0, 20, 40, 8, 'bk', bottom=0); [b.rock(-30, s*25, 60, 10, 8, f's{s}', bottom=0) for s in (-1, 1)]; b.add('retaining', 'wall', foot=(.65, 0, 0), size=(1.3, 8, 40), group='w', anchor=True); b.house('h', -7.5-x, 9, 0, 14, 35, 30); yield f'35 m house {x} m behind an 8 m wall', None, go(b)
@sweep
def heaps():
    for a in (0, 1, 10, 45, 80): b = flat('h'); b.add('ground', 'heap', mat='fill', foot=(0, 0, 0), size=(40, 30, 40), yaw=a); yield f'30 m heap turned {a}', 'falls', go(b)
    for w, want in ((1.2, None), (2.2, 'falls'), (5, 'falls'), (15, 'falls')): b = flat('g'); b.rock(-20, 0, 40, 40, 10, 'fill', mat='fill', bottom=0); b.rock(-50, 0, 20, 40, 10, 'bk', bottom=0); [b.rock(-20, s*25, 40, 10, 10, f's{s}', bottom=0) for s in (-1, 1)]; [b.rock(3, s*(w/2+(20-w/2)/2), 6, 20-w/2, 10, f'dam{s}', bottom=0) for s in (-1, 1)]; yield f'hole {w} m wide in a dam', want, go(b)
    for deg in (20, 30, 34, 45, 60, 80):
        for s in (1., 1.4, 2., 2.8): n = round(20/s); q = s/math.tan(math.radians(deg)); b = flat('s'); [b.rock(0, 0, 90-2*q*i, 90-2*q*i, s*(i+1), f'f{i}', mat='fill', bottom=s*i) for i in range(n) if 90-2*q*i > 4]; yield f'fill 20 m high at {deg} degrees in steps of {s}', 'stands' if deg <= 34 else 'falls' if deg >= 45 else None, go(b)
@sweep
def struts():
    for cell in (.6, 1, 2, 8):
        for k, want in ((.2, 'falls'), (.4, 'stands')):
            H, D, T = 12, 5, .9; b = flat('s', wind=0)
            for s, n in ((-1, 'w'), (1, 'e')): b.rock(s*(3.6+T+10), 0, 20, D, H, f'fill{n}', mat='fill', bottom=0); b.rock(s*(28.6+T), 0, 10, 30, H, f'back{n}', bottom=0); [b.rock(s*(13.6+T), q*(D/2+4), 20, 8, H, f'side{n}{q}', bottom=0) for q in (-1, 1)]; b.add('retaining', f'wall{n}', foot=(s*(3.6+T/2), 0, 0), size=(T, H, D), group='w'+n, anchor=True)
            L(b, 'beam', 'strut', (-3.6, 9.1, 0), (3.6, 9.1, 0), (k, k), mat='steel', cell=cell); [b.join('strut', f'wall{n}', 'pin') for n in 'we']; yield f'{k} m strut, cell {cell}', want, go(b)
@sweep
def ends():
    for g in (0, .01, .05, .12, .22, .3): b = flat('b'); [b.house(n, s*14, 1, 0, 12, 40, 12) for n, s in (('a', -1), ('b', 1))]; L(b, 'bridge', 'br', (-8+g, 30, 0), (8-g, 30, 0), (3, .8)); yield f'bridge {g} m short at each end', 'stands' if g < .02 else 'falls', go(b)
    for g in (.1, .5, 1): b = flat('b'); [b.house(n, s*14, 1, 0, 12, 40, 12) for n, s in (('a', -1), ('b', 1))]; L(b, 'bridge', 'br', (-8-g, 30, 0), (8+g, 30, 0), (3, .8)); yield f'bridge let in {g} m at each end', 'stands', go(b)
@sweep
def twice():
    for n in (1, 2, 5): b = flat('t', wind=0); b.add('foundation', 'pad', foot=(0, 0, 0), size=(8, 1.5, 8), group='g', cell=1); [b.add('column', f'c{i}{x}{z}', foot=(x, 1.5, z), size=(.3, 3, .3), group='g') for i in range(n) for x in (-3, 3) for z in (-3, 3)]; b.add('foundation', 'tank', foot=(0, 4.5, 0), size=(8, 4, 8), group='g'); yield f'posts drawn {n} times', None, go(b)
@sweep
def round_():
    for name in ('rock_plank', 'fill_layers', 'pocket_deck', 'thin_strut', 'heel_wall', 'leaning_pair', 'soil_slope', 'sheet_wall', 'weak_middle', 'punching', 'house_behind_wall', 'post_four_times', 'eccentric_near', 'ring_with_legs', 'bridge_on_stout_bridge'):
        q = [q for q in CASES if q['name'] == name][0]
        for a in (0, 1, 30, 90, 135): yield f'{name} turned {a}', q['truth'], go(turned(q['f'](0), a))
if __name__ == '__main__':
    bad = n = open_ = 0
    for k in sys.argv[1:] or S:
        for what, want, (got, hard) in S[k](): good = want in (None, got); bad += not good; n += want is not None; open_ += want is None; print('-  ' if want is None else 'ok ' if good else 'BAD', f'{k:9s} {what:75s} {got:6s} {hard:6d}%'+('' if good else f'   should {want}'), flush=True)
    print(f'{n-bad} of {n} as expected, and {open_} shown whose answer nobody has worked out'); sys.exit(bool(bad))
