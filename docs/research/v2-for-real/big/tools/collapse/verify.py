"""The solver against sums anyone can do by hand."""
import math, numpy as np, core
from core import City, Run
Q_ = lambda *a: 0
G = {'id': 'rock', 'kind': 'ground', 'foot': [0, -10, 0], 'size': [400, 10, 400]}
def run(ps, wind=0., n=1, **k): c = City({'base': -10, 'wind': wind, 'pieces': [dict(G)]+ps, 'joints': k.pop('joints', [])}); return c, Run(c, log=Q_, max_rounds=n, **k).go()
out = []
def row(what, got, want, unit, tol): e = got/want-1; out.append((what, got, want, unit, e, abs(e) <= tol)); print(f"{'OK ' if abs(e) <= tol else 'BAD'} {what:58s} tool {got:10.4g}  hand {want:10.4g} {unit:6s} {100*e:+.1f}%")
# 1 weight on the ground
c, r = run([dict(id='t', kind='shell', foot=[0, 0, 0], size=[18, 90, 18])]); j = np.flatnonzero(c.earth); row('90 m building: push on the ground', r.first['Q'][0, j, 0].sum(), 18*18*90*5.0, 'kN', .001)
# 2 beam on two supports
ps = [dict(id='a', kind='wall', foot=[-15, 0, 0], size=[1, 8, 4]), dict(id='b', kind='wall', foot=[15, 0, 0], size=[1, 8, 4]), {'id': 'd', 'kind': 'bridge', 'from': [-15.5, 9.5, 0], 'to': [15.5, 9.5, 0], 'size': [4, 1.5], 'cell': [3.1, 9, 9]}]
c, r = run(ps); q = np.flatnonzero((c.bkind[c.ja] == c.kid['bridge']) & (c.bkind[c.jb] == c.kid['bridge'])); w = (11*1.5+5)*4; m = np.abs(r.first['Q'][0, q, 4:]).max(); x = c.jp[q][np.abs(r.first['Q'][0, q, 4:]).max(1).argmax(), 0]; row('30 m bridge: bend at midspan', m, w*30**2/8-w*x**2/2-w*.5**2/2, 'kNm', .02)
# 3 cantilever slab
c, r = run([dict(id='h', kind='wall', mat='rc', foot=[0, 0, 0], size=[2, 12, 6]), dict(id='s', kind='slab', top=[2.5, 9, 0], size=[3, .3, 6], cell=1.0)]); q = np.flatnonzero((c.kinds[c.pc[c.ja]] == 'wall') & (c.kinds[c.pc[c.jb]] == 'slab') | (c.kinds[c.pc[c.ja]] == 'slab') & (c.kinds[c.pc[c.jb]] == 'wall')); m = np.abs(r.first['Q'][0, q, 4:]).max(1).sum(); row('3 m balcony: bend at the wall', m, (24.5*.3+5)*6*3**2/2, 'kNm', .02)
# 4 arch thrust
c, r = run([dict(id='l', kind='ground', mat='rock', foot=[-22, 0, 0], size=[20, 14, 14]), dict(id='r', kind='ground', mat='rock', foot=[22, 0, 0], size=[20, 14, 14]), {'id': 'arch', 'kind': 'arch', 'mat': 'stone', 'from': [-12, 6, 0], 'to': [12, 6, 0], 'rise': 6, 'size': [5, 1.1], 'parts': 20}]); L = 24; W = r.first['W'][c.pc == 3].sum(); q = np.flatnonzero(~c.earth); mid = q[np.abs(c.jp[q, 0]).argmin()]; row('24 m stone arch: sideways thrust', r.first['Q'][0, mid, 0], W*L/(8*6), 'kN', .12)
# 5 tipping in wind: height at which a free-standing block 9 m square goes over
def tips(H): c, r = run([dict(id='t', kind='shell', mat='mega', foot=[0, 0, 0], size=[9, H, 9])], wind=1., gusts=False); return r.first['tip'].max()
lo, hi = 60, 200
for _ in range(12):
    H = (lo+hi)/2; lo, hi = (H, hi) if tips(H) < 1 else (lo, H)
def hand(H): z = (np.arange(4000)+.5)*H/4000; q = 3.7*(np.maximum(z, 2.5)/500)**.16*1.3; return ((q*9*z).sum()*H/4000+9*9*H*6.5/200*H/2)/(9*9*H*6.5*4.5)
a, b = 60, 300
for _ in range(40):
    H = (a+b)/2; a, b = (H, b) if hand(H) < 1 else (a, H)
row('9 m square tower: height at which wind tips it *', lo, a, 'm', .10)
# 5b the same block really goes sooner: its toe is crushed. Weight on the strip that is left under it = what the building's foot can take
def toe(H): c, r = run([dict(id='t', kind='shell', mat='mega', foot=[0, 0, 0], size=[9, H, 9])], wind=1.); return (r.fell[~c.held] >= 0).any()
lo, hi = 60, 200
for _ in range(10):
    H = (lo+hi)/2; lo, hi = (H, hi) if not toe(H) else (lo, H)
a, b = 60, 300
for _ in range(40):
    H = (a+b)/2; a, b = (H, b) if H*6.5/max(1-hand(H), 1e-6) < 4300 else (a, H)
row('the same tower: height at which wind crushes its toe *', lo, a, 'm', .10)
# 6 buckling of a post fixed at the foot
def sway(H): c, r = run([dict(id='f', kind='foundation', foot=[0, -1, 0], size=[4, 1, 4], anchor=True), dict(id='p', kind='column', foot=[0, 0, 0], size=[.5, H, .5], cell=[1, H/8, 1]), dict(id='w', kind='foundation', foot=[0, H, 0], size=[2.5, 2.5, 2.5])]); return r.first['rho'].max()
lo, hi = 10, 80
for _ in range(12):
    H = (lo+hi)/2; lo, hi = (H, hi) if sway(H) < 1 else (lo, H)
N = 2.5**3*24.5; EI = 15e6*.5**4/12; f = lambda H: (N*(1+1.25/H*1.5)+.25*H*24.5*.3)-math.pi**2*EI/4/H**2
a, b = 5, 100
for _ in range(60):
    H = (a+b)/2; a, b = (H, b) if f(H) < 0 else (a, H)
row('0.5 m post under a 383 kN block: height at which it buckles', lo, a, 'm', .08)
# 7 stay: a 12 m beam pinned to a wall, its far end held by a stay at 45 degrees
ps = [dict(id='m', kind='wall', foot=[0, 0, 0], size=[2, 30, 6], anchor=True), {'id': 'bm', 'kind': 'beam', 'from': [1, 10, 0], 'to': [13, 10, 0], 'size': [1, 1], 'live': 0}, {'id': 's', 'kind': 'cable', 'from': [1, 21.8, 0], 'to': [12.8, 10, 0], 'size': [.08]}]
c, r = run(ps, joints=[dict(a='bm', b='m', type='pin')]); q = np.flatnonzero((c.kinds[c.pc[c.jb]] == 'cable') | (c.kinds[c.pc[c.ja]] == 'cable')); pull = np.linalg.norm(r.first['Q'][0, q, :3], axis=1).min(); row('45 degree stay holding the end of a 12 m beam', pull, 12*24.5*6/11.8*math.sqrt(2), 'kN', .05)
print('* the hand sum leaves out that a tower leaning in the wind also carries its weight off centre, so the tool gives way sooner')
import json, os; os.makedirs('out', exist_ok=True); json.dump([[str(a), float(b), float(c_), d, float(e), bool(f_)] for a, b, c_, d, e, f_ in out], open('out/verify.json', 'w'))
