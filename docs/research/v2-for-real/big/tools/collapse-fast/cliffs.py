"""Feet on rock that hang over a cliff, or stand too near its edge for what they carry. A count over the whole joined city: no tester, no storm.

    python cliffs.py FOLDER [OUT.json] [storm=RUN] [like=OLDRUN] [before=OLD.json]      FOLDER: the joined city's all/, or any folder with pieces.json and ground.py. RUN: a causes.py run of the same city; OLDRUN: one of the city before, while this one has none
    python cliffs.py check                  the bridges' own example, and made-up feet: well back, flush, a third over, beside a low step, bolted, and an arch

WHY. teststand.py leaves out the rock under the part of a foot that is over air, and then takes the rest as firm. That a rock edge can break away under a load it does not know, so such a foot "stands".
OVER   part of the plan has no rock within SAG of its underside: 9 x 9 points, corners included, on the exact hill. (The points and SAG are those of upper/overedge.py and join/edges.py. Those two leave out what a
       foot carries, and only count feet that also stand on other pieces or have bolts.)
NEAR   a flat crack runs from the foot's back edge down to the cliff's face, at any angle from 45 to 85 degrees. The slice in front of it is pushed down by its own weight and the foot's load, friction of 45 degrees
       holds it, and the rock must hold together for the rest, 1.5 times safe. HOLD is how much that asks of the rock at the worst angle, in MPa; over ENOUGH the foot is listed. The sum is the bridges' (wedge()).
       ENOUGH = 0.5 MPa is taken for sound granite, not measured. Left out: the push sideways, the sides of the slice, water, and a crack that is there already: then friction alone is too little, and it takes bolts.
LOAD   weight and crowd, no wind. With storm=: what the rock pushes back from below, in the first sum of that run, before anything fell. Without it: passed down the list of supports in equal shares, which
       is rough: up to nine times too much in city 910b377b (land.road SW.0: 376 MN for 41), as a list of supports does not say who carries how much. The line says which one it was.
SPAN   over air in the middle, on rock at both ends: an arch or a beam from bank to bank. Only its ends are asked for NEAR.
BOLTED feet, brackets on a cliff's face, hang over by design. They are listed by themselves: their bolts need the sum by hand, not this one.
The ground is drawn on a grid of 2 m, so an edge is known to about 1 m.
NOT SEEN: rooms and tunnels under a foot, beams let into the rock, props that lean, and what the wind adds."""
import collections, json, math, os, re, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.dont_write_bytecode = True
MUST = 1/3, 1.      # the coordinator's rule: more than this over air, or more MPa than this, has to be mended before the district opens
SAG, ENOUGH, FAR, N = .6, .5, 12., 9
OWED = {r'rise\..*\.st_heel\d+': 'cast into a slot in the cliff. The stairs helper has summed the slots: 0.28 of 0.4 MPa at worst, one full storm, big blocks (894cce35)'}      # neither fine nor a fault. That sum holds for the drawing of 894cce35: a heel that moves or gets a shallower slot needs a new one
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


def wedge(kN, B, back, cliff, w, phi=45., rho=26., safe=1.5):
    """MPa the rock must hold together so that the slice before a foot stays: the worst angle. B: depth of the foot away from the edge, back: from its front to the edge, w: its width along it"""
    D = back+B; worst = 0.
    for deg in range(45, 86, 5):
        t = math.radians(deg); h = D*math.tan(t)
        if h <= cliff: W = rho*D*h/2+kN/w; worst = max(worst, (safe*W*math.sin(t)-W*math.cos(t)*math.tan(math.radians(phi)))/(h/math.sin(t))/1e3)      # deeper than the cliff is high it does not come out
    return worst


def borne(q, X, Z, bot, by):
    """which of these points stand on one of the pieces q is drawn on"""
    m = np.zeros(X.shape, bool)
    for o in q.get('on') or ():
        o = by.get(o)
        if o and o['c'][1]-o['size'][1]/2 < bot < o['c'][1]+o['size'][1]/2+SAG: a = math.radians(o.get('yaw') or 0); c, s = math.cos(a), math.sin(a); dx, dz = X-o['c'][0], Z-o['c'][2]; m |= (abs(dx*c-dz*s) < o['size'][0]/2+.05) & (abs(dx*s+dz*c) < o['size'][2]/2+.05)
    return m


def look(P, height, load, real=None):
    by = {q['id']: q for q in P}; real = real or {}; out = []; u0 = np.linspace(-.98, .98, N); U, V = (a.ravel() for a in np.meshgrid(u0, u0)); T = np.arange(0, FAR+.01, .25); S = np.linspace(-1, 1, 7)
    for q in P:
        on = q.get('on') or []
        if 'rock' not in on or q['kind'] in SIDE or any(q.get(k) for k in ('peg', 'pend', 'seg', 'ends3', 'ends')): continue
        L, H, D = q['size']; x, y, z = q['c']; a = math.radians(q['yaw']); c, s = math.cos(a), math.sin(a); bot = y-H/2; at = lambda u, v: height(x+u*c+v*s, z-u*s+v*c); drop = bot-at(U*L/2, V*D/2); air = (drop > SAG) & ~borne(q, x+U*L/2*c+V*D/2*s, z-U*L/2*s+V*D/2*c, bot, by); kn = real[q['id']] if q['id'] in real else load[q['id']]/len(on); best = None; g_ = air.reshape(N, N); ends = g_ if L >= D else g_.T; span = bool(ends[:, 2:-2].mean() > .5)
        if span:      # does each end lie on something, there or half a metre further on, where it is let into the bank?
            for e, col in ((-1, 0), (1, -1)):
                k, w_ = e*(max(L, D)/2+.5), u0*min(L, D)/2; pu, pv = (np.full(N, k), w_) if L >= D else (w_, np.full(N, k)); span &= bool(ends[:, col].mean() < .5 or (bot-at(pu, pv) > SAG).mean() < .5)
        for w, B, f in ((D, L, lambda t, r: (t, r)), (L, D, lambda t, r: (r, t))):      # the two pairs of sides: w along the edge, B square to it
            for sg in (-1, 1):
                t, r = (v.ravel() for v in np.meshgrid(sg*(B/2+T), S*w/2, indexing='ij')); d = (bot-at(*f(t, r))).reshape(len(T), len(S)); m = (d > np.maximum(T[:, None], SAG)).any(1)
                if m.any(): e = float(T[int(m.argmax())]); best = max(best or (-1.,), (wedge(kn, B, e, float(d.max()), w), e, float(d.max())))
        over = float(air.mean())
        if not over and (best is None or best[0] <= ENOUGH): continue
        out.append(dict(id=q['id'], g=q.get('g', ''), own=q.get('own', '?'), kind=q['kind'], over=over, deep=float(drop.max()), middle=bool(air[N*N//2]), kN=kn, kPa=kn/(L*D), edge=best[1] if best else None, hold=best[0] if best else 0., fall=best[2] if best else 0., near=bool(best and best[0] > ENOUGH), span=span, asked=q['id'] in real, other=len(on)-1, owed=next((t for r, t in OWED.items() if re.fullmatch(r, q['id'])), ''), bolted=bool(q.get('cliff') or q.get('bolts') or q.get('anchor')), at=[round(v, 1) for v in q['c']], size=[round(v, 1) for v in q['size']]))
    return sorted(out, key=lambda q: -q['kN'])


def say(q): return f"{q['id']} ({q['g']}, {q['own']}): {q['kN']/1000:.1f} MN{'' if q['asked'] else ' (passed down)'}, {q['kPa']:.0f} kPa; {q['over']:.0%} over air{', its middle too' if q['middle'] else ''}; "+(f"edge {q['edge']:.1f} m in front of it, {q['fall']:.0f} m high, asks {q['hold']:.2f} MPa of the rock" if q['edge'] is not None else 'no cliff in front of it')+(f"; also on {q['other']} other pieces" if q['other'] else '')+f"; at {q['at']}, size {q['size']}"


def check():
    cliff = lambda x, z: np.where(np.asarray(x) < 0, 100., 40.); step = lambda x, z: np.where(np.asarray(x) < 0, 100., 98.); bad = 0
    bridge = wedge(41000., 9.5, 2.7, 60., 9.5); ok = round(bridge, 2) == .29; bad += not ok; print(f'high bridge W after 2281d159, by the bridges\' own sum 0.29 MPa: {bridge:.3f}', '' if ok else '  WRONG')
    for what, x, kN, hill, want in (('heavy, well back', -14., 40000., cliff, None), ('light, flush with the lip', -4., 4000., cliff, None), ('heavy, flush with the lip', -4., 100000., cliff, (0, True)), ('a third over, light', -1.4, 4000., cliff, (1, False)), ('heavy, 3 m from a step of 2 m', -7., 40000., step, None)):
        q = dict(id='foot', kind='foundation', on=['rock'], c=(x, 101., 0.), size=(8., 2., 8.), yaw=0.); r = look([q], hill, dict(foot=kN)); got = (int(r[0]['over'] > .2), r[0]['near']) if r else None; ok = got == want; bad += not ok; print(f'{what}: {say(r[0]) if r else "not listed"}', '' if ok else '  WRONG')
    r = look([dict(id='foot', kind='foundation', on=['rock'], c=(-1.4, 101., 0.), size=(8., 2., 8.), yaw=90., cliff=('W', 1.))], cliff, dict(foot=4000.)); ok = bool(r) and r[0]['bolted'] and r[0]['over'] > .2; bad += not ok; print('the third over again, turned and bolted:', 'bolted' if ok else 'WRONG')
    gap = lambda x, z: np.where(np.abs(np.asarray(x)) < 12, 40., 100.); r = look([dict(id='arch', kind='arch', on=['rock'], c=(0., 101., 0.), size=(34., 2., 4.), yaw=0.)], gap, dict(arch=4000.)); ok = bool(r) and r[0]['span']; bad += not ok; print('an arch from bank to bank:', 'a span' if ok else 'WRONG')
    r = [look([dict(id='arch', kind='arch', on=['rock'], c=(0., 101., 0.), size=(n, 2., 4.), yaw=0.)], gap, dict(arch=4000.)) for n in (23.8, 20.)]; ok = r[0][0]['span'] and not r[1][0]['span']; bad += not ok; print('one whose ends only just reach the banks, and one too short by 2 m:', 'a span, then not' if ok else 'WRONG')
    heel = dict(id='rise.W1.0.st_heel1', kind='wall', on=['rock'], c=(-1.4, 101., 0.), size=(8., 2., 8.), yaw=0.); r = [look([q], cliff, {heel['id']: 4000.})[0] for q in (heel, dict(heel, bolts=[1]))]; ok = bool(r[0]['owed']) and not r[0]['bolted'] and r[1]['bolted']; bad += not ok; print('a heel in a slot, without and with bolts drawn:', 'owed, then bolted' if ok else 'WRONG'); 
    foot = dict(id='foot', kind='foundation', on=['rock', 'pier'], c=(-1.4, 101., 0.), size=(8., 2., 8.), yaw=0.); r = [look([foot, dict(id='pier', kind='wall', on=['rock'], c=(x, 70., 0.), size=(4., 60., 8.), yaw=0.)], cliff, dict(foot=4000., pier=1.)) for x in (2., 9.)]; ok = not any(q['id'] == 'foot' for q in r[0]) and any(q['id'] == 'foot' and q['over'] > .2 for q in r[1]); bad += not ok; print('a third over, with a pier under that third, then with the pier too far out:', 'not listed, then listed' if ok else 'WRONG'); print(bad, 'wrong'); return bad


def main(folder, out=None, storm=None, before=None, like=None):
    storm = storm and os.path.abspath(storm)
    folder = os.path.abspath(folder); sys.path.insert(0, folder); from ground import height; P = json.load(open(folder+'/pieces.json')); v = folder+'/../versions.json'; name = json.load(open(v))['id'] if os.path.exists(v) else os.path.basename(folder); 
    if storm and name not in os.path.basename(storm): sys.exit(f'the run {storm} does not hold the id of this city, {name}, in its name')
    L = look(P, lambda x, z: height(x, z)[0], loads(P), pushed(storm) if storm else {i: k for i, k in pushed(like).items() if k > 0} if like else None)
    feet = sum('rock' in (q.get('on') or ()) and q['kind'] not in SIDE and not any(q.get(k) for k in ('peg', 'pend', 'seg', 'ends3', 'ends')) for q in P); print(f'city {name}: {feet} feet and bases on rock looked at, of {len(P)} pieces'+(f'. Loads of feet with the same name are those of {os.path.basename(os.path.abspath(like))}, so of an older drawing' if like else ''))
    for what, sel in (('OVER, part of it hangs over air', lambda q: not q['bolted'] and q['over'] > 0 and not q['span'] and not q['owed']), ('NEAR, wholly on rock but too near the edge for its load', lambda q: not q['bolted'] and not q['over'] and q['near'] and not q['owed']), ('SPAN, from bank to bank', lambda q: not q['bolted'] and q['span'] and not q['owed']), ('SLOT, summed by the stairs helper and not checked here', lambda q: not q['bolted'] and bool(q['owed'])), ('BOLTED, only counted', lambda q: q['bolted'])):
        l = [q for q in L if sel(q)]; print(f"\n{what}: {len(l)}, {dict(collections.Counter(q['own'] for q in l))}; more than a third over: {sum(q['over'] > 1/3 for q in l)}"); [print('  ', say(q)) for q in l[:12 if what[0] in 'ON' else 4]]
    must = [q for q in L if not q['bolted'] and not q['span'] and not q['owed'] and (q['over'] > MUST[0] or q['hold'] > MUST[1])]; print(f'\nMEND BEFORE THE DISTRICT OPENS, more than a third over air or more than {MUST[1]:.0f} MPa: {len(must)}'); [print('  ', say(q)) for q in must]
    if before:
        fault = lambda q: not q['bolted'] and not q['span'] and not any(re.fullmatch(r, q['id']) for r in OWED) and (q['over'] > 0 or q['near']); B = json.load(open(before)); old, new = ({q['id']: q for q in l if fault(q)} for l in (B['feet'], L)); fresh = [q for i, q in new.items() if i not in old]; worse = [q for i, q in new.items() if i in old and (q['over'] > old[i]['over']+.05 or q['hold'] > old[i]['hold']+.05)]
        print(f"\nSINCE {B['city']}: {len(old)} then, {len(new)} now; {sum(i not in new for i in old)} gone, {len(worse)} worse, {len(fresh)} new"); [print('  ', w, say(q)) for w, l in (('NEW', fresh), ('WORSE', worse)) for q in l[:30]]
    if out: json.dump(dict(city=name, feet=L), open(out, 'w'))


if __name__ == '__main__':
    if sys.argv[1:] == ['check']: sys.exit(check() > 0)
    if len(sys.argv) < 2: sys.exit(__doc__)
    A = [a for a in sys.argv[1:] if '=' not in a]; main(*A[:2], **dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a))
