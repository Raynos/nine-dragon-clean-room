"""Does the verdict depend on how small the blocks are cut? Simple structures with a sum by hand, each cut at 6, 3, 2 and 1 m.

    python blocksizes.py [case ...]       the repaired tester itself (../collapse/core.py)

For each: does it fall at 60, 80, 95 and 110% of the load the hand sum gives as its strength, and with what worst figure while still whole;
then the load at which the tester really brings it down, found by halving. 100% is the hand sum. Right is: stands at 95, falls at 110, at every size.
The hand sums use the tester's own strengths for reinforced concrete: pull 5,000 kPa from 1% of bars, crushing 26,800, shear 2,000 with links, friction 0.6.
Sideways force is a pull on every kilogram alike, so it is the same however the thing is cut. No wind, no people."""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(HERE)+'/collapse', HERE]; sys.dont_write_bytecode = True
import numpy as np, core
from build import Build
FT, FC, V, MU, RHO = 5000., 26800., 2000., .6, 24.5; BIG = [1e9]*3; quiet = lambda *a: None


def bend(N, A, w): n = N+FT*A; return n*w/2*(1-n/((FT+FC)*A))
def base(b, w, d=10): b.add('foundation', 'foot', foot=(0, 0, 0), size=(w, 2, d), group='w', anchor=True, cell=BIG)
def ground(name): b = Build(name, wind=0); b.rock(0, 0, 200, 200, 0, 'rock'); return b


def tall_wall(c, f):
    """A plain wall 6 m wide, 18 m high, 0.4 m thick, pushed along itself until it bends off its foot."""
    b = ground('tall wall'); base(b, 14); A = 2.4; b.add('wall', 'wall', foot=(0, 2, 0), size=(6, 18, .4), group='w', cell=c); N = RHO*A*18; return b, f*bend(N, A, 6)/9, None
def low_wall(c, f):
    """The same wall 6 m high: it shears along its foot before it bends."""
    b = ground('low wall'); base(b, 14); A = 2.4; b.add('wall', 'wall', foot=(0, 2, 0), size=(6, 6, .4), group='w', cell=c); return b, f*(V*A+MU*RHO*A*6), None
def door_wall(c, f):
    """A wall 14 m wide and 6 m high with a doorway 2 by 3 m in the middle: the two piers beside the door shear, together. All cut on the same lines."""
    b = ground('wall with a doorway'); base(b, 20)
    for s in (-1, 1): b.add('wall', f'pier{s}', foot=(4*s, 2, 0), size=(6, 3, .4), group='w', cell=c); b.add('wall', f'over{s}', foot=(4*s, 5, 0), size=(6, 3, .4), group='w', cell=c)
    b.add('wall', 'lintel', foot=(0, 5, 0), size=(2, 3, .4), group='w', cell=c); A = 4.8; N = RHO*.4*78; return b, f*(V*A+MU*N), None
def column(c, f):
    """A column 1.5 m square and 12 m high, pushed sideways until it bends off its foot."""
    b = ground('column'); base(b, 14); A = 2.25; b.add('wall', 'column', foot=(0, 2, 0), size=(1.5, 12, 1.5), group='w', cell=c); return b, f*bend(RHO*A*12, A, 1.5)/6, None
def beam(c, f):
    """A beam 1 m wide and 1.2 m deep over 12 m, resting on two posts, breaks in the middle: w L^2 / 8."""
    b = ground('beam'); w = f*bend(0, 1.2, 1.2)*8/144
    for s in (-1, 1): b.add('foundation', f'pad{s}', foot=(6*s, 0, 0), size=(4, 1, 4), group=f'p{s}', anchor=True, cell=BIG); b.add('column', f'post{s}', foot=(6*s, 1, 0), size=(.5, 3, 1), group=f'p{s}', cell=BIG)
    b.add('beam', 'beam', **{'from': (-6.25, 5.2, 0), 'to': (6.25, 5.2, 0)}, size=(1, 1.2), group='beam', cell=c, weight=w/1.2); return b, 0, None
def floor(c, f):
    """A floor 8 by 8 m, 0.5 m thick, on one post 0.8 m square, punches through: Hong Kong's code, 1% of bars, ring at 1.5 d, 1.15 for uneven load."""
    b = ground('floor on a post'); d = .45; side = .8+3*d; P = 4*side*d*1000*.79*(.4/d)**.25*(40/25)**(1/3)/1.15; q = f*P/(64-side*side); b.add('foundation', 'pad', foot=(0, 0, 0), size=(6, 1, 6), group='f', anchor=True, cell=BIG); b.add('column', 'post', foot=(0, 1, 0), size=(.8, 3, .8), group='f', cell=BIG)
    b.add('slab', 'floor', foot=(0, 4, 0), size=(8, .5, 8), group='f', live=0, cell=c, weight=q/.5); return b, 0, None


def piers(c, f, way=(1, -1)):
    """Two walls 6 m wide on one foot, each pushed its own way."""
    b = ground('two piers'); base(b, 20)
    for s in (-1, 1): b.add('wall', f'pier{s}', foot=(5*s, 2, 0), size=(6, 6, .4), group='w', cell=c)
    return b, [w*f*V*2.4 for w in way], ['pier-1', 'pier1']
def long_wall(c, f, L=60, x=0):
    """A wall 6 m high with one heavy load on it, 60 MN on a metre."""
    b = ground('long wall'); base(b, L+4); b.add('wall', 'wall', foot=(0, 2, 0), size=(L, 6, .4), group='w', cell=c); b.add('foundation', 'load', foot=(x, 8, 0), size=(1, 1, .4), group='w', cell=BIG, weight=f*60000/.4); return b, 0, None
def two_feet(c, f):
    """A wall on two short legs, each on its own pad that only rests on the rock, pushed by the wind until one pad turns up on its edge: then the other leg takes more of the push."""
    b = Build('two feet', wind=1); b.rock(0, 0, 200, 200, 0, 'rock')
    for s in (-1, 1): b.add('foundation', f'pad{s}', foot=(6*s, 0, 0), size=(6, 1, 2), group='w', cell=BIG); b.add('wall', f'leg{s}', foot=(6*s, 1, 0), size=(3, 1.6, .8), group='w', cell=c)
    b.add('wall', 'over', foot=(0, 2.6, 0), size=(15, 4, .8), group='w', cell=c); return b, f*2100, 'wind'
def on_slab(c, f):
    """A wall 12 m high and 40 m long on a slab half a metre thick, on one post in the middle: at its foot all of it comes together over the post."""
    b = ground('wall on a thin slab'); b.add('foundation', 'pad', foot=(0, 0, 0), size=(6, 1, 6), group='s', anchor=True, cell=BIG); b.add('column', 'post', foot=(0, 1, 0), size=(1, 3, 1), group='s', cell=BIG); b.add('slab', 'slab', foot=(0, 4, 0), size=(40, .5, 2), group='s', live=0, cell=c); b.add('wall', 'wall', foot=(0, 4.5, 0), size=(40, 12, .4), group='s', cell=c); return b, 0, None
def stepped(c, f):
    """Walls over each other with openings that don't stand over each other."""
    b = ground('stepped'); base(b, 24)
    for y, x in ((2, -3), (8, 3)):
        for s in (-1, 1): e, m = 9*s, x+1.5*s; b.add('wall', f'w{y}.{s}', foot=((e+m)/2, y, 0), size=(abs(e-m), 3, .4), group='w', cell=c)
        b.add('wall', 'middle' if y == 2 else 'top', foot=(0, y+3, 0), size=(18, 3, .4), group='w', cell=c)
    return b, 0, None


CASES = [tall_wall, low_wall, door_wall, column, beam, floor]


def run(case, size, f, Run=core.Run, City=core.City, rounds=500):
    b, side, who = case([size]*3, f); c = City(b.d, log=quiet); ids = np.array([p['id'] for p in c.pieces])[c.pc]; side, own = (side, [c.dead*(ids == w) for w in who]) if who and who != 'wind' else ([side], [c.dead*np.isin(c.bkind, [c.kid['wall']])])

    class Pushed(Run):
        def loads(self): 
            f_ = super().loads()
            if who == 'wind': over = c.dead*(ids == 'over'); f_[1:3] = 0; f_[1, :, 0] = side[0]*over/over.sum()/self.ws; return f_
            f_[0, :, 0] += sum(s*o/max(o.sum(), 1e-9) for s, o in zip(side, own))*self.alive; return f_
    assert not c.err, c.err; return Pushed(c, log=quiet, max_rounds=rounds).go()


def ask(case, size, f, **k):
    """(number of blocks that fall, worst figure while whole, where)"""
    r = run(case, size, f, **k); c = r.c; s = r.summary(); assert not s['stopped']; v = r.first; me = lambda i: c.pieces[c.pc[i]]['id'] not in ('foot', 'pad', 'pad-1', 'pad1', 'rock'); J = np.array([me(c.jb[j]) for j in range(c.nj)]); u = np.where(J, v['use'], 0); k = np.where([me(i) for i in range(c.nb)], v['cut'], 0); W = core.WHY
    worst = (float(u.max()), W.get(int(v['why'][u.argmax()]), '')) if u.max() >= k.max() else (float(k.max()), 'inside: '+W.get(int(v['cutwhy'][k.argmax()]), '')); return s['fell'], *worst


def strength(case, size, **k):
    lo, hi = .05, 3.
    if not ask(case, size, hi, **k)[0]: return math.inf
    while hi-lo > .01: m = (lo+hi)/2; lo, hi = (lo, m) if ask(case, size, m, **k)[0] else (m, hi)
    return hi


def table(names=(), sizes=(6, 3, 2, 1), **k):
    wrong = 0
    for case in CASES:
        if names and case.__name__ not in names: continue
        print(f'\n{case.__name__}: {case.__doc__}\n   size |' + ''.join(f' {100*f:4.0f}% of the hand sum      |' for f in (.6, .8, .95, 1.1))+' really falls at')
        for z in sizes:
            row = []
            for f in (.6, .8, .95, 1.1): fell, u, why = ask(case, z, f, **k); wrong += (fell > 0) != (f > 1); row.append(f" {'falls ' if fell else 'stands'} {100*u:4.0f}% {why[:13]:13}|")
            print(f'   {z} m  |'+''.join(row)+f' {100*strength(case, z, **k):.0f}%', flush=True)
    print(f'\n{wrong} of the answers are wrong'); return wrong


if __name__ == '__main__': sys.exit(table(sys.argv[1:]) > 0)
