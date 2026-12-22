"""Feet on rock that hang over a cliff, or stand too near its edge for what they carry. A count over the whole joined city: no tester, no storm.

    python cliffs.py FOLDER [OUT.json] [storm=RUN]      FOLDER: the joined city's all/, or any folder with pieces.json and ground.py. RUN: a causes.py run of the same city
    python cliffs.py check                  six made-up feet: one well back, one flush, one a third over, one heavy and near, one light and near, one beside a low step

WHY. teststand.py leaves out the rock under the part of a foot that is over air, and then takes the rest as firm. That a rock edge can break away under a load it does not know, so such a foot "stands".
OVER   part of the plan has no rock within SAG of its underside: 9 x 9 points, corners included, on the exact hill. (The points and SAG are those of upper/overedge.py and join/edges.py. Those two leave out what a
       foot carries, and only count feet that also stand on other pieces or have bolts.)
NEAR   the load goes down into the rock at 45 degrees from the foot's front edge, and that line comes out of the cliff c metres in front of it (c is 0 at the lip). At that depth the load is spread over B + 2c, and
       what lies in front of the foot must be held by the 45 degree face of the wedge: 1.41 w c + 4.5 c2 square metres at ROCK kPa, as for bolts that push toward an edge. So, with B the depth of the foot and w its
       width along the edge, a foot may carry ROCK (B + 2c)(1.41 w + 4.5 c). NEED is the c at which that is enough. This is put together from two rules of ours, it is no code: ROCK = 35 kPa is a careful guess.
LOAD   weight and crowd, no wind. With storm=: what the rock pushes back from below, in the first sum of that run, before anything fell. Without it: passed down the list of supports in equal shares, which
       is rough: up to nine times too much in city 910b377b (land.road SW.0: 376 MN for 41), as a list of supports does not say who carries how much. The line says which one it was.
SPAN   over air in the middle, on rock at both ends: an arch or a beam from bank to bank. Only its ends are asked for NEAR.
BOLTED feet, brackets on a cliff's face, hang over by design. They are listed by themselves: their bolts need the sum by hand, not this one.
NOT SEEN: rooms and tunnels under a foot, beams let into the rock, props that lean, and what the wind adds."""
import collections, json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.dont_write_bytecode = True
SAG, ROCK, FAR, N = .6, 35., 12., 9
SIDE = ('raker', 'anchor', 'truss', 'flight', 'stair', 'ground', 'archfoot')


def loads(P):
    """kN on each piece, itself included, and the share that goes into the rock"""
    sys.path.insert(0, ROOT+'/collapse'); import core; W = {}
    for q in P: l, h, w = q['size']; k = core.KIND.get(q['kind'], {}); W[q['id']] = l*h*w*(q.get('weight') or q.get('rho') or (core.SHELL if q['kind'] == 'shell' else core.MAT).get(q.get('mat', 'rc'), core.MAT['rc'])['rho'])+l*w*(q['live'] if q.get('live') is not None else k.get('live', 0))
    on = {q['id']: q.get('on') or [] for q in P}; up = collections.Counter(o for q in P for o in on[q['id']] if o in W); load = dict(W); todo = [i for i in W if not up[i]]
    while todo:
        i = todo.pop()
        for o in on[i]:
            if o in W:
                load[o] += load[i]/len(on[i]); up[o] -= 1
                if not up[o]: todo.append(o)
    return load


def pushed(run):
    """kN from the rock below each piece under weight and crowd, by the first sum of a run"""
    z = np.load(run+'/pushes.npz'); assert z['mix'][0].tolist() == [1.]+[0.]*7, 'the first load case is not weight alone'; e = np.flatnonzero(z['ja'] < 0); n = np.abs(z['n'][e][:, 1]); q = np.maximum(z['Q'][0][e][:, 0], 0); ids = z['ids'].astype(str); return dict(zip(ids.tolist(), np.bincount(z['pc'][z['jb'][e]], q*n*(n > .7), len(ids)).tolist()))


def may(c, B, w): return ROCK*(B+2*c)*(1.41*w+4.5*c)


def need(P, B, w):
    c = np.arange(0, 60, .1); z = np.flatnonzero(may(c, B, w) >= P); return float(c[z[0]]) if len(z) else 60.


def look(P, height, load, real=None):
    real = real or {}; out = []; u0 = np.linspace(-.98, .98, N); U, V = (a.ravel() for a in np.meshgrid(u0, u0)); T = np.arange(0, FAR+.01, .5); S = np.linspace(-1, 1, 7)
    for q in P:
        on = q.get('on') or []
        if 'rock' not in on or q['kind'] in SIDE or any(q.get(k) for k in ('peg', 'pend', 'seg', 'ends3', 'ends')): continue
        L, H, D = q['size']; x, y, z = q['c']; a = math.radians(q['yaw']); c, s = math.cos(a), math.sin(a); bot = y-H/2; at = lambda u, v: height(x+u*c+v*s, z-u*s+v*c); drop = bot-at(U*L/2, V*D/2); air = drop > SAG; kn = real[q['id']] if q['id'] in real else load[q['id']]/len(on); best = None; g_ = air.reshape(N, N); ends = g_ if L >= D else g_.T; span = bool(ends[:, 2:-2].mean() > .5 and ends[:, 0].mean() < .5 and ends[:, -1].mean() < .5)
        for w, B, f in ((D, L, lambda t, r: (t, r)), (L, D, lambda t, r: (r, t))):      # the two pairs of sides: w along the edge, B square to it
            for sg in (-1, 1):
                t, r = (v.ravel() for v in np.meshgrid(sg*(B/2+T), S*w/2, indexing='ij')); d = (bot-at(*f(t, r))).reshape(len(T), len(S)); m = (d > np.maximum(T[:, None], SAG)).any(1)
                if m.any(): i = int(m.argmax()); e = float(T[i]); g = need(kn, B, w); short = g-e; best = max(best or (-99.,), (short, e, g, float(d.max()), float(may(e, B, w))))
        over = float(air.mean())
        if not over and (best is None or best[0] <= 0): continue
        out.append(dict(id=q['id'], g=q.get('g', ''), own=q.get('own', '?'), kind=q['kind'], over=over, deep=float(drop.max()), middle=bool(air[N*N//2]), kN=kn, kPa=kn/(L*D), edge=best[1] if best else None, need=best[2] if best else 0., fall=best[3] if best else 0., may=best[4] if best else None, near=bool(best and best[0] > 0), span=span, asked=q['id'] in real, other=len(on)-1, bolted=bool(q.get('cliff') or q.get('bolts') or q.get('anchor')), at=[round(v, 1) for v in q['c']], size=[round(v, 1) for v in q['size']]))
    return sorted(out, key=lambda q: -q['kN'])


def say(q): return f"{q['id']} ({q['g']}, {q['own']}): {q['kN']/1000:.1f} MN{'' if q['asked'] else ' (passed down)'}, {q['kPa']:.0f} kPa; {q['over']:.0%} over air{', its middle too' if q['middle'] else ''}; "+(f"the 45 degree line comes out {q['edge']:.1f} m in front of it, needed {q['need']:.1f} m, may carry {q['may']/1000:.1f} MN there" if q['edge'] is not None else 'no cliff in front of it')+(f"; also on {q['other']} other pieces" if q['other'] else '')+f"; at {q['at']}, size {q['size']}"


def check():
    cliff = lambda x, z: np.where(np.asarray(x) < 0, 100., 40.); step = lambda x, z: np.where(np.asarray(x) < 0, 100., 98.); bad = 0
    for what, x, kN, hill, want in (('well back', -14., 20000., cliff, None), ('flush with the lip', -4., 4000., cliff, (0, True)), ('a third over', -1.4, 4000., cliff, (1, True)), ('heavy, 2 m back', -6., 40000., cliff, (0, True)), ('light, 2 m back', -6., 1000., cliff, None), ('heavy, 3 m from a step of 2 m', -7., 40000., step, None)):
        q = dict(id='foot', kind='foundation', on=['rock'], c=(x, 101., 0.), size=(8., 2., 8.), yaw=0.); r = look([q], hill, dict(foot=kN)); got = (int(r[0]['over'] > .2), r[0]['near']) if r else None; ok = got == want; bad += not ok; print(f'{what}: {say(r[0]) if r else "not listed"}', '' if ok else '  WRONG')
    r = look([dict(id='foot', kind='foundation', on=['rock'], c=(-1.4, 101., 0.), size=(8., 2., 8.), yaw=90., cliff=('W', 1.))], cliff, dict(foot=4000.)); ok = bool(r) and r[0]['bolted'] and r[0]['over'] > .2; bad += not ok; print('the third over again, turned and bolted:', 'bolted' if ok else 'WRONG')
    gap = lambda x, z: np.where(np.abs(np.asarray(x)) < 12, 40., 100.); r = look([dict(id='arch', kind='arch', on=['rock'], c=(0., 101., 0.), size=(34., 2., 4.), yaw=0.)], gap, dict(arch=4000.)); ok = bool(r) and r[0]['span']; bad += not ok; print('an arch from bank to bank:', 'a span' if ok else 'WRONG'); print(bad, 'wrong'); return bad


def main(folder, out=None, storm=None):
    storm = storm and os.path.abspath(storm)
    folder = os.path.abspath(folder); sys.path.insert(0, folder); from ground import height; P = json.load(open(folder+'/pieces.json')); v = folder+'/../versions.json'; name = json.load(open(v))['id'] if os.path.exists(v) else os.path.basename(folder); 
    if storm and name not in os.path.basename(storm): sys.exit(f'the run {storm} does not hold the id of this city, {name}, in its name')
    L = look(P, lambda x, z: height(x, z)[0], loads(P), pushed(storm) if storm else None)
    feet = sum('rock' in (q.get('on') or ()) and q['kind'] not in SIDE and not any(q.get(k) for k in ('peg', 'pend', 'seg', 'ends3', 'ends')) for q in P); print(f'city {name}: {feet} feet and bases on rock looked at, of {len(P)} pieces')
    for what, sel in (('OVER, part of it hangs over air', lambda q: not q['bolted'] and q['over'] > 0 and not q['span']), ('NEAR, wholly on rock but too near the edge for its load', lambda q: not q['bolted'] and not q['over'] and q['near']), ('SPAN, from bank to bank', lambda q: not q['bolted'] and q['span']), ('BOLTED, only counted', lambda q: q['bolted'])):
        l = [q for q in L if sel(q)]; print(f"\n{what}: {len(l)}, {dict(collections.Counter(q['own'] for q in l))}; more than a third over: {sum(q['over'] > 1/3 for q in l)}"); [print('  ', say(q)) for q in l[:12 if what[0] in 'ON' else 4]]
    if out: json.dump(dict(city=name, feet=L), open(out, 'w'))


if __name__ == '__main__':
    if sys.argv[1:] == ['check']: sys.exit(check() > 0)
    if len(sys.argv) < 2: sys.exit(__doc__)
    A = [a for a in sys.argv[1:] if '=' not in a]; main(*A[:2], **dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a))
