"""The tool's numbers against sums done by hand, on cases its author did not check.   ../venv/bin/python hand.py"""
from attack import *
q = {x['name']: x for x in CASES}
def go(n, twin=0, **k): b = q[n]['f'](twin); b.d.update(k); return run(b)
def row(what, tool, hand, unit): print(f"{'agrees ' if abs(tool/hand-1) < .05 else 'DIFFERS'} {what:74s} tool {tool:10,.1f}   hand {hand:10,.1f} {unit:5s} {100*(tool/hand-1):+.1f}%")
Q = lambda r, j, c, k=0: r.first['Q'][k, j, :3]@c.jf[j]
# 1 push of fill on a wall, one layer and six
for t, n in ((1, 'one layer'), (0, 'six layers')): c, r, s = go('fill_layers', t); row(f'push of 12 m of fill on a 40 m wall, drawn in {n}: Ka g h^2/2 x 40', r.f[0][~c.held, 0].sum(), .3*20*144/2*40, 'kN')
# 2 bend at the foot of that wall
c, r, s = go('fill_layers', 1, wind=0); j = np.flatnonzero(c.earth); L_ = 40; row('bend at its foot: Ka g h^3/6', np.abs(r.first['Q'][0, j, 4:]).max(1).sum()/L_, .3*20*12**3/6, 'kNm/m')
# 3 beam butted on a wall
c, r, s = go('butted_beam'); j = np.flatnonzero((c.pc[c.jb] == c.index['arm']) | (c.pc[c.ja] == c.index['arm'])); j = j[c.outer[j]]; w = .6*.8*24.5; x = c.jp[j, 0]
M = 0
for i in j: M += (np.cross(c.jp[i]-[7, 19.6, 0], Q(r, i, c))+r.first['Q'][0, i, 3:]@c.jf[i])[2]*(1 if c.pc[c.jb[i]] == c.index['arm'] else -1)
row('6 m beam butted on a house: bend at the wall, w L^2/2', abs(M), w*36/2, 'kNm')
# 4 leaning stack: how near to tipping
c, r, s = go('eccentric_near'); W = 20*10*10*3*5.0; Wr = 100*24.5; e = W*.3*10.5/(W+Wr); row('twenty storeys each 0.3 m out: share of tipping, e/(B/2)', r.first['tip'].max(), e/5+(W*31+Wr*.5)/200/(W+Wr)/5, '')
# 5 wind on the 8 m slab block
c, r, s = go('lost_shelter', 1); z = np.maximum((np.arange(4000)+.5)*85/4000+1+10, 2.5); row('typhoon on an 8 x 30 x 85 m block: 3.7 (z/500)^0.16 x 1.3 x face', c.wx[c.pc == c.index['mid']].sum(), (3.7*(z/500)**.16*1.3).mean()*85*30, 'kN')
c, r, s = go('lost_shelter', 0); row('the same block after its neighbours have fallen', c.wx[c.pc == c.index['mid']].sum(), (3.7*(z/500)**.16*1.3).mean()*85*30, 'kN')
# 6 tipping of the 7 m tower
z = (np.arange(4000)+.5)*91/4000; qz = 3.7*(np.maximum(z+10, 2.5)/500)**.16*1.3; W = 49*90*6.5+49*24.5; Mw = (qz*7*z).sum()*91/4000+(49*90*6.5*46+49*24.5*.5)/200
for t, n in ((1, 'own name'), (0, 'shared name')): c, r, s = go('shared_name', t); row(f'7 x 7 x 90 m tower: share of tipping, {n}', r.first['tip'].max(), Mw/W/3.5, '')
# 7 edge pressure under a one-block raft
for t, n in ((1, 'raft cut at 2 m'), (0, 'raft in one block')):
    c, r, s = go('one_block_raft', t); W = 81*82*6.5+9.9**2*1.5*24.5; z = (np.arange(4000)+.5)*82/4000+1.5; qz = 3.7*(np.maximum(z+10, 2.5)/500)**.16*1.3; Mw = (qz*9*z).sum()*82/4000+(81*82*6.5*42.5+9.9**2*1.5*24.5*.75)/200+qz[0]*9.9*1.5*.75; e = Mw/W; row(f'9 m tower on soil, {n}: worst edge pressure 2N/(3L(B/2-e))/900', max(x['load'] for x in r.report() if x['id'] == 'raft')/100, 2*W/(3*9.9*(9.9/2-e))/900, 'share')
# 8 crush of the shop under the concrete
for t, n in ((1, 'cut at 2 m'), (0, 'one block')): c, r, s = go('weak_middle', t); row(f'timber house under 35 m of concrete, {n}: share of crushing, N/(fc A)', max(x['load'] for x in r.report() if x['id'] == 'shop')/100, (35*24.5+7*2.2)/300, 'share')
# 9 bridge lying on a bridge
c, r, s = go('bridge_on_stout_bridge'); j = [i for i in np.flatnonzero(c.outer) if {c.pc[c.ja[i]], c.pc[c.jb[i]]} == {c.index['low'], c.index['up']}]; E, I1, I2, w1, w2 = 12e6, 4*1.5**3/12, 4*1.2**3/12, (11*1.5+5)*4, (11*1.2+5)*4; R = (5*w2*40**4/384/E/I2-5*w1*24**4/384/E/I1)/(40**3/48/E/I2+24**3/48/E/I1); row('40 m bridge lying on the middle of a 24 m one, both sagging: load passed', sum(r.first['Q'][0, i, 0] for i in j), R, 'kN')
# 10 a slab given no bending check
c, r, s = go('sheet_foundation', 1, wind=0); row('5 cm slab over 8.8 m, drawn as a slab: w L^2/8 over what it takes', max(x['load'] for x in r.report() if x['id'] == 'deck')/100, (.05*24.5+5)*8.8**2/8/(5000*.05*.05/2*(1-5000/31800)), 'x')
c, r, s = go('sheet_foundation', 0); row('the same drawn as a foundation', max(x['load'] for x in r.report() if x['id'] == 'deck')/100, (.05*24.5+5)*8.8**2/8/(5000*.05*.05/2*(1-5000/31800)), 'x')
# 11 the stay
c, r, s = go('stay_end'); j = np.flatnonzero((c.bkind[c.jb] == c.kid['cable']) | (~c.earth & (c.bkind[c.ja] == c.kid['cable']))); T = np.linalg.norm(r.first['Q'][0, j, :3], axis=1); a = [c.pieces[c.pc[c.ja[i]]]['id'] for i in j]; print('stay ends', list(zip(a, T.round(), c.area[j].round(3))))
# 12 what the wind code would put on slim towers, against the tool's 1.3 x Q
from math import log, exp, sqrt
def cf(H, B, D): h = min(H/D, 12); return 1.1+.055*h/exp(abs(log(.6*B/D*(1-.011*h)))**(1.7-.0013*(H/B)))
def force(H, B):
    """Bend at the foot by the code (equations 2-1, 3-2, 4-1, 5-1, 5-2, C1-1a, N = 46/H, damping 1.5%, direction 0.85), over the tool's 1.3 Q B."""
    z = (np.arange(2000)+.5)*H/2000; Q_ = 3.7*(np.maximum(z, 2.5)/500)**.16; Ss = exp(.17-.07*B**.32); N = 46/H; Sh = .5+sqrt((Ss-.5)**2+.25/(B**.5*H*N*N*.015)); Sz = Sh-1.2*(Sh-(10/H)**.14)*(1-z/H); return Sh, (Q_*cf(H, B, B)*Sz*.85*z).sum()/(Q_*1.3*z).sum()
print('\nHong Kong wind code 2019: force = Q x Cf x Sq x B, square plan, He/D held at 12. The tool uses 1.3 x Q x B')
for H, B in ((60, 10), (80, 10), (100, 10), (120, 10), (150, 15), (250, 30), (350, 40), (500, 60)): Sh, x = force(H, B); print(f'   {H} m tall, {B} m wide: Cf {cf(H, B, B):.2f}, Sq at the top {Sh:.2f}; bend at the foot {x:.2f} times the tool\'s')
