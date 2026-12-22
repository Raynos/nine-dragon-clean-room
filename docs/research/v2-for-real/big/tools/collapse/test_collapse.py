"""python test_collapse.py : everything the tool claims, checked. Exit 1 if anything is wrong."""
import sys, core, numpy as np, cases, fooled, runall, verify, contact_test, sizes, scale
from build import Build
quiet = lambda *a: None; bad = n_ = 0
def ok(name, good, note=''):
    global bad, n_; bad += not good; n_ += 1; print('ok  ' if good else 'BAD ', name, note)
def run(b, **k): c = core.City(b.d); r = core.Run(c, log=quiet, **k).go(); return c, r, r.summary()
for n, (f, must, stay) in cases.ALL.items():
    for good in (False, True): g, c, r, s = runall.one(f, must, stay, good); ok(('stands: ' if good else 'falls:  ')+c.name, g, f"{s['fell']} of {s['of']} blocks fall")
for q in fooled.CASES:
    for twin in (False, True) if q['twin'] else (False,): g, c, r, s, hot = fooled.one(q, twin); truth = fooled.TWIN.get(q['name']) if twin else q['truth']; ok(f"{(truth+':').ljust(7) if truth else 'any:   '} {c.name}{', but: '+q['twin'] if twin else ''}", g and not s['stopped'], f"{100*s['share']:.0f}% lost, hardest {100*s['hardest']:.0f}%")
# things that must come out the same however they are drawn
h = lambda n, twin=False: fooled.one([q for q in fooled.CASES if q['name'] == n][0], twin)
a, b = h('fill_layers')[4], h('fill_layers', True)[4]; ok('six layers of fill push as hard as one', abs(a/b-1) < .02, f'{a:.0f}% and {b:.0f}%')
a, b = h('house_behind_wall')[4], h('house_behind_wall', True)[4]; ok('a house behind a wall adds to the push', a > 1.5*b, f'{a:.0f}% with, {b:.0f}% without')
a, b = h('lost_shelter')[2], h('lost_shelter', True)[2]; m = lambda r: r.wx[r.c.pc == r.c.index['mid']].sum(); ok('a block that has lost its neighbours feels the whole wind', abs(m(a)/m(b)-1) < .01, f'{m(a):,.0f} kN')
a, b = h('long_drop')[3], h('long_drop', True)[3]; ok('rubble from 100 m does more harm than from 1 m', a['fell'] > b['fell'], f"{a['fell']} blocks and {b['fell']}")
q = [q for q in fooled.CASES if q['name'] == 'slow_zipper'][0]; c, r, s = run(q['f'](0), max_rounds=20, **q['run']); ok('says so when it stops too soon', s['stopped'])
for name, tool, hand, unit, e, good in verify.out: ok('hand sum: '+name, good, f'{100*e:+.1f}%')
e = contact_test.worst(); ok('turned boxes touch over the right area', e < .01, f'worst {100*e:.2f}%')
# a light wall slides before it tips: push 0.3 x 20 x 6^2/2 = 108 kN a metre against 0.6 of its weight, 6 x 6 kN for each metre of thickness
for t, good in ((4.5, False), (8, True)):
    b = fooled.flat('w', wind=0); b.rock(-20, 0, 40, 30, 6, 'fill', mat='fill', bottom=0); b.rock(-50, 0, 20, 30, 6, 'bk', bottom=0); [b.rock(-20, q*20, 40, 10, 6, f's{q}', bottom=0) for q in (-1, 1)]; b.add('retaining', 'wall', mat='timber', foot=(t/2+.01, 0, 0), size=(t, 6, 30), group='w'); c, r, s = run(b); ok(f'timber crib {t} m thick {"holds" if good else "is pushed away by"} 6 m of fill', (s['fell'] == 0) == good and (good or 'slides away' in r.why), f"{100*s['hardest']:.0f}%, by hand {10800/(t*36*.6):.0f}%")
# weight in equals push on the ground out, on a city of many pieces
c, r, s = run(scale.frames(6, 20)); up = r.first['Q'][0]; j = np.flatnonzero(c.earth); G = np.einsum('jm,jmk->jk', up[j, :3], c.jf[j])[:, 1].sum(); W = r.first['W'][r.first['alive']].sum(); ok('ground carries exactly the weight above it', abs(G/W-1) < .01, f'{100*(G/W-1):+.3f}%'); ok('36 frame buildings stand', s['fell'] == 0)
# knock-out: a sound building loses a part, one on four legs is lost
for legs, w, most, least in ((2, 3.2, 1, .9), (3, 2.4, .15, 0), (4, 1.8, .15, 0)):
    b, k = sizes.legs(legs, w); c, r, s = run(b, blast=((-12+w/2, 9, -12+w/2), 6)); ok(f'tower on {k} legs, one leg blown', s['blown'] > 0 and least <= s['share'] <= most, f"{100*s['share']:.1f}% lost")
b = sizes.flat(); b.house('h', 0, 1, 0, 30, 60, 30); c, r, s = run(b, blast=((15, 4, 15), 9)); ok('solid block, corner blown', 0 < s['share'] < .15, f"{100*s['share']:.1f}% lost")
c, r, s = run(scale.frames(8, 8)); ok('64 frames of 8 floors keep to the working limit', s['fell'] == 0 and s['hardest'] <= core.WORK, f"hardest {s['hardest']:.2f}"); c, r, s = run(scale.frames(8, 8), blast=((-12, 5, -3), 8)); g = {p.get('group') for q, p in enumerate(c.pieces) if p.get('group') and (r.fell[c.pc == q] >= 0).any()}; ok('street of 64 frames, one blown', '3.3' in g and g <= {'3.3', '3.2', '3.4', None} and s['fell'] < 200, f"{s['fell']} blocks fall, in {sorted(map(str, g))}: the house, its bridges, and at most the slab edges they hung on")
# a rod in pull is steadied by its load, and a short bridge between buildings does not roll
b = sizes.flat(); b.house('a', -14, 1, 0, 12, 40, 12); b.house('b', 14, 1, 0, 12, 40, 12); b.add('bridge', 'br', **{'from': (-8, 30, 0), 'to': (8, 30, 0)}, size=(3, .8)); c, r, s = run(b); ok('bridge pinned between two buildings', s['fell'] == 0)
b.add('column', 'rod', mat='steel', foot=(0, 9.2, 0), size=(.2, 20, .2)); b.add('slab', 'lamp', mat='steel', top=(0, 9.2, 0), size=(2, .2, 2), live=0); c, r, s = run(b); ok('a rod that only touches the bridge from below falls', s['fell'] == 4); b.join('rod', 'br', 'fixed'); c, r, s = run(b); ok('steel rod hanging from the bridge', s['fell'] == 0, f"hardest {s['hardest']:.2f}")
# "gust": each piece's own share of the wind
def tall(g=None): b = sizes.flat(); b.house('h', 0, 1, 0, 7, 90, 90); [p.update(gust=g) for p in b.d['pieces'] if g is not None and p['kind'] != 'ground']; return b
on = lambda c: (c.wx[~c.isground], c.wz[~c.isground])      # the wind on the tower, not on the ground
c0, r, s0 = run(tall()); c1, r, s1 = run(tall([1, 1])); ok('gust left out is the same as 1', np.array_equal(c0.wx, c1.wx) and s0['fell'] == s1['fell'] and s0['hardest'] == s1['hardest'])
c1, r, s1 = run(tall([.5, .25])); ok('gust scales the push, each way by itself', np.allclose(on(c1)[0], .5*on(c0)[0]) and np.allclose(on(c1)[1], .25*on(c0)[1]) and min(on(c0)[0].sum(), on(c0)[1].sum()) > 0, f'{on(c0)[0].sum():,.0f} kN and {on(c1)[0].sum():,.0f}')
c1, r, s1 = run(tall([.1, .1])); ok('a tower the wind tips stands in a tenth of it', s0['fell'] > 0 and s1['fell'] == 0, f"{s0['fell']} blocks fall and {s1['fell']}")
c1, r, s1 = run(tall([0, 0])); ok('gust 0 is still air', on(c1)[0].sum() == 0 and on(c1)[1].sum() == 0 and s1['fell'] == 0)
def turned(b, a=30):
    """The same drawing, turned about the middle."""
    c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); at = lambda p: (p[0]*c+p[2]*s, p[1], -p[0]*s+p[2]*c)
    for p in b.d['pieces']:
        if p['kind'] == 'ground': continue
        [p.update({k: at(p[k])}) for k in ('foot', 'top', 'mid', 'from', 'to') if k in p]
        if 'from' not in p: p['yaw'] = p.get('yaw', 0)+a
    return b
# "street": houses whose people are in their weight never empty, and the tool must say so
def street(**k): b = fooled.flat('s', wind=0); fooled.two_houses(b, 1.4, **k); return b
def post(c, r): w = np.array([c.pieces[k]['id'] == 'post' for k in c.pc]); return max(r.first['use'][w[c.jb]].max(), r.first['cut'][w].max())
c0, r0, s = run(street()); c1, r1, s = run(street(live=4, weight=4.3)); ok('says so when the houses of a street count as always full', any(e.startswith('street high: 2 houses count as always full') for e in c0.err) and not c1.err, f'{c0.err[:1]}')
ok('half a street bends the post more once its people can leave', post(c1, r1) > 1.25*post(c0, r0), f'{100*post(c0, r0):.0f}% and {100*post(c1, r1):.0f}%')
c2, r2, s = run(street(live=4)); ok('says so when the people of a street count twice', any('people count twice' in e for e in c2.err))
c, r, s = run(turned(street(live=4, weight=4.3))); ok('a street turned by 30 degrees gives the same', abs(post(c, r)/post(c1, r1)-1) < .02, f'{100*post(c, r):.1f}% and {100*post(c1, r1):.1f}%')
# a round wall of straight pieces: they overlap at every corner, and what stands there must not count twice
# (an end let into a corner is a wedge, so its joint counts about a tenth too small; never too large)
def ring(b, tag, r0, r1, y0, H, n=24, edge=False, wd=None, kind='wall'):
    for i in range(n):
        a = 2*np.pi*(i+(0 if edge else .5))/n; rm = (r0+r1)/2; b.add(kind, f'{tag}{i}', foot=(np.cos(a)*rm, y0, np.sin(a)*rm), size=(wd or 2*r1*np.tan(np.pi/n)*1.002, H, r1-r0), yaw=90-np.degrees(a), group='t')
def share(c, A, B, true): I = np.array([p['id'] for p in c.pieces]); a, b = I[c.pc[c.ja]], I[c.pc[c.jb]]; s = np.char.startswith; return c.area[c.outer & ~c.lean & (s(a, A) & s(b, B) | s(a, B) & s(b, A))].sum()/true
T = np.tan(np.pi/24)
for ft in (1., 2., 3.):      # radius 40, the outer wall 5 m thick below and 3 m above, inside walls let 0.3 m into the corners
    b = fooled.flat('tapering tower', wind=0); ring(b, 'raft', 24, 43, 0, 3, kind='foundation'); [ring(b, f'out{q}', 35, 35+t, 3+20*q, 20) for q, t in enumerate((5, 4, 3))]; e = 35/np.cos(np.pi/24)+.3; ring(b, 'fin', e-9, e, 3, 60, edge=True, wd=ft); c = core.City(b.d)
    S = [share(c, 'fin', 'out', 24*ft*60), share(c, 'out0', 'raft', 24*T*(40**2-35**2))]+[share(c, f'out{q}', f'out{q+1}', 24*T*((39-q)**2-35**2)) for q in (0, 1)]; ok(f'round tower, inside walls {ft:g} m thick: every joint counted once', all(.85 < x < 1.05 for x in S), ' '.join(f'{x:.2f}' for x in S))
# tall blocks on many separate feet in a storm: feet lift, turn on their edge, come down again and slide. The sum must find its rest
def feet(seed):
    g = np.random.default_rng(seed); b = Build('f', wind=float(g.uniform(1, 2.2))); b.rock(0, 0, 300, 300, 0, 'rock'); n, m = int(g.integers(2, 7)), int(g.integers(2, 5)); sx, sz = g.uniform(6, 12), g.uniform(6, 12); h = g.uniform(6, 20); w = g.uniform(1.5, 3); H = g.uniform(20, 60); k = dict(group='t')
    for i in range(n):
        for j in range(m): x, z = (i-(n-1)/2)*sx, (j-(m-1)/2)*sz; dy = float(g.uniform(0, 3)); b.rock(x, z, 5, 5, dy, f'r{i}_{j}'); b.add('foundation', f'pad{i}_{j}', foot=(x, dy, z), size=(4, 1, 4), **k); b.add('column', f'leg{i}_{j}', foot=(x, dy+1, z), size=(w, h-dy-1, w), **k)
    b.add('slab', 'deck', foot=(0, h, 0), size=((n-1)*sx+4, 2.5, (m-1)*sz+4), live=float(g.choice([0, 5])), **k); b.add('shell', 'block', foot=(0, h+2.5, 0), size=((n-1)*sx+2, H, (m-1)*sz+2), mat=str(g.choice(['steel', 'timber', 'rc'])), **k); return b
for seed in (0, 79, 175, 191): c, r, s = run(feet(seed), debris=False); ok(f'feet that flip in a storm find their rest, city {seed}', s['verdict'] and (s['fell'] in (174, 175) if seed == 79 else s['fell'] == 0 and s['skids'] > 0), f"{s['fell']} fall, {s['skids']} feet slide, no rest {s['norest']}, sunk {s['sunk']}")
# two leaning legs cast into one frame: the feet push apart, and the pushes cancel out over the building. Each foot must hold by itself
def frame(x, t, top, how):
    b = fooled.flat('a frame of two leaning legs', wind=0)
    for s in (-1, 1): b.add('foundation', f'pad{s}', foot=(s*x, 0, 0), size=(4, 1.5, 4), group='g', cell=99, **({'anchor': True} if how == 'bolted' else {})); b.add('beam', f'leg{s}', **{'from': (s*x, 1.4, 0), 'to': (0, 12, 0)}, size=(t, t), group='g', cell=6)
    b.add('column', 'weight', foot=(0, 12-t, 0), size=(4, top, 4), group='g', cell=99)
    if how == 'tied': b.add('beam', 'tie', **{'from': (-x, 1.4, 0), 'to': (x, 1.4, 0)}, size=(1, 1), mat='steel', group='g')
    return b
for t, top, how, falls in ((1.3, 14, 'loose', True), (1.3, 14, 'tied', False), (1.3, 14, 'bolted', False), (1.6, 14, 'loose', True), (1.6, 14, 'bolted', False), (1.6, 4, 'loose', False)):
    c, r, s = run(frame(14, t, top, how)); j = np.flatnonzero(c.earth); q = r.first['Q'][0, j]; share = (np.hypot(q[:, 1], q[:, 2])/np.maximum(q[:, 0], 1e-9)).max(); ok(f'leaning legs {t} m thick under a weight {top} m high, feet {how}', (s['fell'] > 0) == falls and s['verdict'] and (how != 'loose' or falls or share < .63), f"feet pushed sideways by {share:.2f} of their weight, {s['fell']} fall")
def bends(cell):
    b = frame(14, 1.3, 14, 'loose'); [p.update(cell=cell) for p in b.d['pieces'] if p['id'].startswith('leg')]; c, r, s = run(b, max_rounds=1); I = [p['id'] for p in c.pieces]; Q = r.first['Q'][0]; return max(np.hypot(*Q[j, 4:]) for j in range(c.nj) if abs(c.jp[j, 1]-7.93) < .1 and I[c.pc[c.ja[j]]] == I[c.pc[c.jb[j]]] == 'leg1')
x, y = bends(6.), bends(3.); ok('a leaning leg on a foot that slides bends the same in long pieces as in short ones', abs(x/y-1) < .05, f'{x:,.0f} and {y:,.0f} kNm at 7.9 m')
b = fooled.flat('soil', wind=0); b.rock(0, 0, 60, 60, 2, 'top', mat='soil'); up = lambda p: [p[0], p[1]+2, p[2]]
for p in frame(14, 1.3, 14, 'loose').d['pieces']:
    if p['kind'] != 'ground': p.update({k: up(p[k]) for k in ('foot', 'from', 'to') if k in p}); b.d['pieces'].append(p)
for s in (-1, 1): b.join('top', f'pad{s}', 'fixed')
c, r, s = run(b); ok('a foot "fixed" to soil slides all the same', s['fell'] == s['of'] and s['verdict'], f"{s['fell']} of {s['of']} fall")
b = fooled.flat('nothing held', wind=0); b.add('column', 'a', foot=(0, 20, 0), size=(3, 6, 3), group='a'); c, r, s = run(b, blast=((0, 20, 0), 2)); ok('a blast where nothing is held', s['fell'] == s['of'] > 0, f"{s['fell']} of {s['of']} fall")
# a box with 20 MN on a ledge to one side: its far feet lift under weight alone, and a storm from that side presses them down again. They must carry then, and none may end inside the rock
b = fooled.flat('a box with a weight on a ledge')
for x in (-5, 0): b.add('foundation', f'pad{x}', foot=(x, 0, 0), size=(2, 2, 10), group='g', cell=99)
b.add('foundation', 'deck', foot=(-3.5, 2, 0), size=(21, 5, 10), group='g', cell=99); b.add('shell', 'box', foot=(1, 7, 0), size=(12, 30, 10), group='g', cell=99, mat='steel'); b.add('foundation', 'load', foot=(-11, 7, 0), size=(4, 4, 10), group='g', cell=99, weight=125, gust=(0, 0))
c, r, s = run(b); ok('feet that weight has lifted come down again in a storm', s['verdict'] and s['fell'] == 0 and r.raised.any(), f"{int(r.raised.sum())} lifted, {s['sunk']} sunk, {s['fell']} fall")
# what falls pulls at the raft for a moment. When it is gone the raft lies on the rock again: nothing can bring it down
b, k = sizes.legs(2, 3.2); c, r, s = run(b, blast=((-12+1.6, 9, -12+1.6), 6)); z = c.pc == c.index['raft']; ok('a raft lies still on rock when its tower has gone', s['verdict'] and s['fell'] > 100 and (r.fell[z] < 0).sum() >= z.sum()-4, f"{int((r.fell[z] < 0).sum())} of {int(z.sum())} blocks of the raft left, {s['fell']} of {s['of']} fall")
ok('the same drawing gives the same answer every time', s['repeatable'])
# walls get shorter and bend under load. Walls that do so alike must not push each other, walls that don't must, however their joints are drawn.
# In pieces as long as 23 m uneven joints read a little too much, on the strict side; cut to 5.75 m every drawing must give the same
def pair(off, one=False, beam=None, h=23., H=184., long=False):
    P = [dict(id='rock', kind='ground', mat='rock', mid=[0, -20, 0], size=[60, 40, 60])]; gap = 4.75 if beam else 3.25 if long else 1.; b = [1.5, 6.5] if beam else [6.5, 2.] if long else [2., 6.5]
    for w, x, o in (('a', -gap, 0.), ('b', gap, off)):
        cuts = sorted({0., H, *[y for y in np.arange(o, H, h) if .5 < y < H-.5]})
        for q, (p, t) in enumerate(zip(cuts, cuts[1:])): P.append(dict(id=f'{w}{q}', group='t', kind='wall', mat='rc', mid=[x, (p+t)/2, 0], size=[b[0], t-p, b[1]], cell=[99, 99, 99]))
        P.append(dict(id=f'{w}top', group='t', kind='wall', mat='rc', mid=[x, H+1, 0], size=[b[0], 2., b[1]], weight=24.5+(0. if one and w == 'b' else 1000.), cell=[99, 99, 99]))
    if beam: P.append(dict(id='beam', group='t', kind='beam', mat='rc', mid=[0, beam, 0], size=[8., 2.2, 1.4], cell=[99, 99, 99]))
    c = core.City(dict(name='pair', base=-40, wind=0, edge=250, pieces=P, joints=[]), log=lambda *a: None); r = core.Run(c, log=lambda *a: None, max_rounds=1, gusts=False); r.go(); ids = [p['id'] for p in c.pieces]
    k = [k for k in range(c.nj) if not c.earth[k] and len({ids[c.pc[c.ja[k]]][:2 if beam and 'beam' in (ids[c.pc[c.ja[k]]], ids[c.pc[c.jb[k]]]) else 1], ids[c.pc[c.jb[k]]][:2 if beam and 'beam' in (ids[c.pc[c.ja[k]]], ids[c.pc[c.jb[k]]]) else 1]}) == 2 and (not beam or 'beam' in (ids[c.pc[c.ja[k]]], ids[c.pc[c.jb[k]]]))]
    s = np.asarray(r.first['Q'])[0][k]; F = np.einsum('jm,jmk->jk', s[:, :3], c.jf[k])[:, 1]*np.where([ids[c.pc[c.jb[z]]][0] == 'b' for z in k], 1, -1); return float(np.asarray(r.first['use'])[k].max()), abs(float(F.sum()))/1000, r.summary(), float(np.abs(r.lin[0][:, :3]).max()), float(r.rho.max())
for off in (0., .96, 5., 11.5):
    u, f, s = pair(off)[:3]; ok(f'two equal walls side by side, joints {off:.2f} m apart in height, push each other by nothing', u < .15 and s['squeeze'][1] == 0, f'{u:.0%} of what the seam takes')
for long in (False, True):                                            # both are far too slender and go over: the drawing of the joints must not decide it
    e = pair(0., True, long=long)
    for off in (.96, 5., 11.5):
        v = pair(off, True, long=long); ok(f'one of two walls loaded, side by side on their {"long" if long else "thin"} side, joints {off:.2f} m apart: moves, leans and shares as with level joints', abs(v[3]/e[3]-1) < .1 and abs(v[4]/max(e[4], .05)-1) < .1 and -.02*e[1] < v[1]-e[1] < .22*e[1], f'{v[3]*1000:.0f} mm, leaning {v[4]:.2f}, {v[1]:.2f} MN across; level {e[3]*1000:.0f} mm, {e[4]:.2f}, {e[1]:.2f} MN')
e = pair(0., True)
for off in (.96, 2.5): v = pair(off, True, h=5.75); u = pair(off, h=5.75)[0]; ok(f'the same two walls in pieces of 5.75 m, joints {off:.2f} m apart: as with level joints', abs(v[3]/e[3]-1) < .01 and abs(v[4]/e[4]-1) < .02 and abs(v[1]/e[1]-1) < .03 and u < .06, f'{v[3]*1000:.0f} mm, leaning {v[4]:.2f}, {v[1]:.2f} MN across, equal walls {u:.0%}; level {e[3]*1000:.0f} mm, {e[4]:.2f}, {e[1]:.2f} MN')
for y in (16.9, 15.9, 15.33): u, f, s = pair(0., beam=y, h=7.667)[:3]; ok(f'a beam between two equal walls at {y} m carries itself and nothing else', u < .4, f'{u:.0%} in its hardest joint, 5% where it meets one block of each')
print(f'{n_-bad} of {n_} checks right'); sys.exit(bool(bad))
