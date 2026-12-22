"""Beams, floors and bridges that carry something with nothing under that spot are cut finer than the tester does it by itself.

    python fourcut.py GROUP [GROUP ...]     JOIN_DIR or ALL as for lifted.py: names the spots, and what the cut adds. Tests nothing. OUT=FILE.json keeps the list
    python fourcut.py check                 the cases it must get right
In lifted.py and shake.py: FOUR=1, with CORE= a copy of the frozen tester made by movedcore.py, the only one that can cut a piece at given places. What is not marked is cut there as in the frozen one, to the last bit.

WHY. The tester's blocks are stiff. A beam of one or two blocks hardly sags over a gap, so the posts beside the gap get too little load: too kind, in the worst case found three times (../collapse-next/README.md).
SPOT. A column, wall, retaining wall, house, pad, beam, stair, bridge or truss rests on a slab, beam, stair, bridge or truss, and some part of that contact is further from everything that holds the carrier up
than the carrier is thick (half a metre at least). Some part, not the middle: a wide house with one post under its middle still hangs over at both sides. No load is too small to count.
Slabs that lie on beams do not count as a load: every floor does that.
CUT. A span, that is a bridge or anything longer than 6 m: 2 m whole at each end (a sixth of a short one), so that no hinge lies on two blocks, and 3 m or finer between. The bridges found that the answer no longer changes from there on.
A shorter piece: four blocks along its length. A floor is cut both ways, across its shorter side no narrower than it is thick. What is finer already stays.
BEARINGS. No cut under or over a bearing (the coordinator, 22 December): where a beam, stair or bridge lies on the piece, or where the piece itself is held up. The cut goes to the edge of the bearing. A bearing wider than 4.5 m can't be
spared in a long piece; a short stout one (under four times as long as thick) is then left whole there. Walls, houses and the feet of halls are no bearings: a wall that stands only because no cut lies under it is what the moved cuts are to find.
MOVED. by=.5 moves the cuts of spans by half a block, coarse (the tester's own blocks, four at least) or fine (3 m).
A pin over several blocks holds like a clamp, which is kinder than the truth. A carrier whose pins the cut would turn into clamps gets the unmoved fine cut, and if that clamps too its own, and is named."""
import os; os.environ['VECLIB_MAXIMUM_THREADS'] = '1'
import json, math, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
CARRY, LOAD, N = ('slab', 'beam', 'stair', 'bridge', 'truss'), ('column', 'wall', 'retaining', 'shell', 'foundation', 'beam', 'stair', 'bridge', 'truss'), 4
LONG, FINE, END, LEAST, WIDE = 6., 3., 2., .3, 4.5      # metres: from where a piece is a span, the longest block in one, the whole ends, the shortest block, the widest bearing that is spared in a span


def touches(c):
    """for every carrier: what it touches, [(other piece, is it a load from above, middle of the contact, its two half sides)]"""
    out = {}
    for j in np.flatnonzero(c.outer & ~c.cab & ~c.lean):
        F = c.jf[j]
        for me, it in ((c.ja[j], c.jb[j]), (c.jb[j], c.ja[j])):
            a, b = int(c.pc[me]), int(c.pc[it])
            if a != b and c.pieces[a]['kind'] in CARRY: out.setdefault(a, []).append((b, abs(F[0][1]) > .7 and c.pos[it, 1] > c.pos[me, 1], c.jp[j], F[1]*c.w1[j]/2, F[2]*c.w2[j]/2))
    return out


def spots(c, T=None):
    """[(carrier, what stands on it, metres from the nearest support)] of a City, by number of the piece"""
    out = []
    for a, ts in (T or touches(c)).items():
        far = max(.5, float(c.psize[a][1])); hold = [t[2:] for t in ts if not t[1]]; on = {}
        for b, above, *s in ts:
            if above and c.pieces[b]['kind'] in LOAD: on.setdefault(b, []).append(s)
        for b, ss in on.items():
            near = max(min((away(P+x*u+z*v, s) for s in hold), default=math.inf) for P, u, v in ss for x in (-1, -.5, 0, .5, 1) for z in (-1, -.5, 0, .5, 1))
            if near > far: out.append((a, b, near))
    return out


def away(m, s):
    """level distance from a point to a rectangle of contact"""
    P, u, v = s; d = np.array([m[0]-P[0], m[2]-P[2]])
    for w in (np.array([u[0], u[2]]), np.array([v[0], v[2]])):
        L = float(np.hypot(*w))
        if L > 1e-6: e = w/L; d = d-e*float(np.clip(d@e, -L, L))
    return float(np.hypot(*d))


def bearings(c, a, axis, ts):
    """the stretches along one side of piece a, in metres from its end, where it is held up or where a beam, stair or bridge lies on it"""
    R, L, by = c.prot[a], float(c.psize[a][axis]), {}
    for b, above, P, u, v in ts:
        if above and c.pieces[b]['kind'] not in ('beam', 'stair', 'bridge', 'truss'): continue
        m = float((P-c.pcen[a])@R[:, axis])+L/2; w = abs(float(u@R[:, axis]))+abs(float(v@R[:, axis])); lo, hi = by.get(b, (1e9, -1e9)); by[b] = (min(lo, m-w), max(hi, m+w))
    out = []
    for lo, hi in sorted(by.values()):
        if out and lo < out[-1][1] and max(hi, out[-1][1])-out[-1][0] <= FINE: out[-1] = (out[-1][0], max(hi, out[-1][1]))
        else: out.append((lo, hi))
    return out


def edges(L, how, by, bear, stout):
    """where one side of a piece is cut, from 0 to L. how: 'fine', or a number of equal blocks"""
    if how == 'fine': e = min(END, L/6); n = max(1, math.ceil((L-2*e)/FINE-1e-9)); w = (L-2*e)/n; cuts = [e]+[e+(j+by)*w for j in range(n) if j+by > 0]+[L-e]
    else: cuts = [(j+by)*L/how for j in range(how) if j+by > 0]
    spare = [(lo, hi) for lo, hi in bear if hi-lo <= WIDE or stout]; under = lambda x: next(((lo, hi) for lo, hi in spare if lo-.01 < x < hi+.01), None); new = []
    for x in cuts:
        for _ in range(3):      # to the nearer edge of the bearing; if another bearing begins there, on
            b = under(x)
            if not b: break
            x = b[0]-.05 if x-b[0] < b[1]-x else b[1]+.05
        if not under(x): new.append(x)
    out = [0.]
    for x in sorted(new):
        if x-out[-1] >= LEAST and L-x >= LEAST: out.append(float(x))
    out.append(L)
    if how == 'fine':      # a gap that has become too long is cut again, if there is room beside the bearings
        for p, q in list(zip(out, out[1:])):
            if q-p > FINE*1.1: x = next((x for x in sorted(np.linspace(p+LEAST, q-LEAST, 41), key=lambda x: abs(x-(p+q)/2)) if not under(x)), None); x is not None and out.append(float(x))
        out.sort()
    return out


def cut(d, City, pins=None, by=0., fine=True):
    """the pieces with their cuts, and what was done: spots, carriers cut, spans among them, those that couldn't be cut as asked (refused) or not at all (left), blocks before and after"""
    new = lambda: City(json.loads(json.dumps(d)), log=lambda *a: None); c = new(); T = touches(c); found = spots(c, T); I = {p['id']: p for p in d['pieces']}; name = lambda a: c.pieces[a]['id']; done, spans = {}, set()
    def lay(a, by, fine):
        q = c.pieces[a]; S = [float(x) for x in c.psize[a]]; h = c.half[np.flatnonzero(c.pc == a)[0]]; now = [max(1, int(round(S[m]/(2*h[m])))) for m in range(3)]; slab = q['kind'] == 'slab'; long = 2 if S[2] > S[0] else 0; out = {}      # a beam may be drawn along either side
        for m in (0, 2) if slab else (long,):
            span = S[m] > LONG or q['kind'] in ('truss', 'bridge') and m == long; least = N if m == long else min(N, max(1, int(S[m]/S[1])))
            if span: how, sh = ('fine' if fine else max(now[m], least)), by
            else: how, sh = max(now[m], least), 0.
            if not sh and (how == now[m] or how == 'fine' and S[m]/now[m] <= FINE): continue      # fine enough already
            out[str(m)] = edges(S[m], how, sh, bearings(c, a, m, T[a]), S[long] < 4*S[1])
        return out
    for a in sorted({s[0] for s in found}):
        if max(c.psize[a][0], c.psize[a][2]) > LONG or c.pieces[a]['kind'] in ('truss', 'bridge'): spans.add(name(a))
        E = lay(a, by, fine)
        if E: I[name(a)]['edges'] = E; done[name(a)] = a
    refused, left = set(), []; was = {tuple(q[:2]) for q in pins(c)} if pins and done else set()
    while pins and done:
        bad = {i for q in pins(new()) if tuple(q[:2]) not in was for i in q[:2] if i in done}
        if not bad: break
        for i in bad:
            E = lay(done[i], 0., True) if (by or not fine) and i in spans and i not in refused else None
            if E: I[i]['edges'] = E; refused.add(i)
            else: I[i].pop('edges'); done.pop(i); left.append(i); refused.discard(i)
    return d, dict(spots=[(name(a), name(b), round(w, 2)) for a, b, w in found], cut=sorted(done), spans=sorted(spans), moved=sorted(spans-refused-set(left)) if by else [], refused=sorted(refused | set(left) & spans), left=sorted(left), blocks=[int(c.nb), int(new().nb if done else c.nb)])


def line(q): return f"FINER: {len(q['spots'])} spots on {len({s[0] for s in q['spots']})} carriers, {len(q['spans'])} of them spans, {len(q['cut'])} cut finer, blocks {q['blocks'][0]} to {q['blocks'][1]}"+(f"; {len(q['left'])} left as they were, their pins would clamp: {' '.join(q['left'][:4])}" if q['left'] else '')


def able(core):
    """only a core.py of movedcore.py knows "edges"; another would pass them over in silence"""
    if "p.get('edges')" not in open(core.__file__).read(): sys.exit('FOUR asks for a core.py made by movedcore.py: python movedcore.py make FROZEN NEW, then CORE=NEW')


def main(asked):
    sys.path.insert(0, HERE); import lifted
    A = os.path.abspath(os.environ.get('ALL') or os.environ['JOIN_DIR']+'/all'); out = os.environ.get('OUT'); out = out and os.path.abspath(out); os.environ.setdefault('COLLAPSE', os.environ.get('CORE') or lifted.TOOLS+'/collapse'); able(lifted.core); os.chdir(A); sys.path.insert(0, A); sys.argv = ['teststand.py']; import teststand as T; every = {}
    for g in asked:
        name, g = g.split('=', 1) if '=' in g else (g, g); sel = json.loads(json.dumps(T.pick(g)))
        if not sel: print('NOTHING |', name); continue
        d, _ = T.export(sel, g); q = cut(d, T.City, T.pins)[1]; print(f'{name[:26]:26s} | {line(q)}', flush=True); every.update({(a, b): w for a, b, w in q['spots']})
    if out: json.dump([[a, b, w] for (a, b), w in sorted(every.items())], open(out, 'w'), indent=0)
    print(len(every), 'different spots on', len({a for a, _ in every}), 'carriers')


def check():
    sys.path.insert(0, HERE); import lifted; able(lifted.core); City = lifted.core.City; bad = 0
    def ask(what, got, want): nonlocal bad; bad += got != want; print('ok   ' if got == want else 'WRONG', what+':', got, '' if got == want else f'and it must be {want}')
    def case(post, kind='beam', wide=.6, third=False, long=5.6, on='column', size=(.5, 3., .5), thick=.8):
        x = long/2-.3; P = [dict(id='rock', kind='ground', mat='rock', mid=[0, -2., 0], size=[60., 4., 12.])]+[dict(id=f'leg{x:g}', kind='column', mat='rc', foot=[x, 0, 0], size=[.6, 4., .6]) for x in (-x, x)+((0.,) if third else ())]
        return dict(name='case', base=-60, wind=0., edge=80, joints=[], pieces=P+[dict(id='deck', kind=kind, mat='rc', foot=[0, 4., 0], size=[long, thick, wide], live=0), dict(id='post', kind=on, mat='rc', foot=[post, 4+thick, 0], size=list(size), weight=100.)])
    def long_(d, m=0, i='deck'): c = City(json.loads(json.dumps(d)), log=lambda *a: None); return [round(float(v), 2) for v in sorted({(round(float((c.pos[b]-c.pcen[c.index[i]])@c.prot[c.index[i]][:, m]), 4), round(2*float(c.half[b][m]), 4)) for b in np.flatnonzero(c.pc == c.index[i])}) for v in v[1:]]
    f = lambda d, **k: cut(d, City, **k)[1]
    d = case(0.); a = long_(d); q = f(d); ask('a post in the middle of a beam on two legs is a spot', [s[:2] for s in q['spots']], [('deck', 'post')]); ask('   a short beam gets four blocks', (len(a), long_(d)), (1, [1.4]*4))
    ask('the same post over a leg is none', f(case(2.5))['spots'], []); ask('nor with a third leg under it', f(case(0., third=True))['spots'], [])
    d = case(0., long=24.); q = f(d); ask('a span gets 2 m whole at each end and 3 m or finer between', long_(d), [2.]+[2.86]*7+[2.]); ask('   and is named as one', q['spans'], ['deck'])
    d = case(0., long=24.); f(d, by=.5); ask('   moved by half', long_(d), [2., 1.43]+[2.86]*6+[1.43, 2.]); d = case(0., long=24.); f(d, by=.5, fine=False); ask('   moved coarse: the tester\'s own four blocks of 6 m, by half', long_(d), [3., 6., 6., 6., 3.])
    d = case(4.86, long=24., on='beam', size=(.8, .5, 3.)); f(d); L = np.cumsum(long_(d)); ask('no cut under a beam that lies on it, between 16.46 and 17.26 m', [x for x in L if 16.4 < x < 17.3], []); ask('   and no block has become longer than that costs', max(long_(d)) < 3.5, True)
    d = case(0., long=24.); [q.update(size=[8., 4., .6]) for q in d['pieces'] if q['id'].startswith('leg')]; f(d); ask('nor over a leg that holds it for 4.3 m, as the railway\'s do', [x for x in np.cumsum(long_(d))[:-1] if x < 4.3 or x > 19.7], [])
    d = case(4.86, long=24., on='wall', size=(.8, .5, 3.)); f(d); L = np.cumsum(long_(d)); ask('but a wall is no bearing: the cut at 16.29 m, moved to 16.29+1.43, still runs where it runs', bool(any(abs(x-16.29) < .02 for x in L)), True)
    d = case(0., long=5., thick=1.8, wide=2., on='truss', size=(4.8, 1., 12.)); d['pieces'][-1].update(yaw=0); q = f(d); ask('a stout seat under the whole width of a bridge stays whole', long_(d), [5.])
    def turned(d):      # the whole case along the other axis, as the railway's cross beams and seats lie
        for q in d['pieces']:
            for k in ('mid', 'foot', 'size'): q.update({k: q[k][::-1]} if k in q else {})
        return d
    d = turned(case(0., long=24.)); f(d); ask('a span drawn along its other side is cut along its length, not across', (long_(d, 2), len(long_(d, 0))), ([2.]+[2.86]*7+[2.], 1))
    d = turned(case(0., long=5., thick=1.8, wide=2., on='truss', size=(4.8, 1., 12.))); f(d); ask('   and a stout seat drawn so stays whole', (long_(d, 0), long_(d, 2)), ([2.], [5.]))
    d = case(0., 'slab', 8., long=10.6); f(d); ask('a floor is cut both ways', (len(long_(d)), len(long_(d, 2))), (5, 4)); d = case(0.); d['pieces'][-2]['cell'] = [1., 9, 9]; a = long_(d); ask('what is finer already stays', (f(d)['cut'], long_(d) == a), ([], True))
    clamp = lambda n: lambda c: [('deck', 'leg5', 2, 1.)] if (c.pc == c.index['deck']).sum() > n else []
    d = case(0.); q = cut(d, City, clamp(2))[1]; ask('a carrier whose pins would clamp goes back, and is named', (q['left'], q['cut'], len(long_(d))), (['deck'], [], 1))
    d = case(0., long=24.); q = cut(d, City, clamp(9), by=.5)[1]; ask('   a span first gets the unmoved cut, and counts as not moved', (q['left'], q['refused'], q['moved'], len(long_(d))), ([], ['deck'], [], 9))
    d = case(0., 'slab', 8., third=True, long=10.6); d['pieces'][-1].update(kind='shell', size=[8., 6., 6.], weight=3.); ask('a wide house with a post under its middle is a spot all the same', [s[:2] for s in f(d)['spots']], [('deck', 'post')])
    d = case(0.); d['pieces'][-1] = dict(id='post', kind='beam', mat='rc', foot=[0, 4.8, 0], size=[4., .5, .5], yaw=90., live=0); ask('a beam that lies across a beam is a load too', [s[:2] for s in f(d)['spots']], [('deck', 'post')])
    print(f'\n{bad} wrong'); return bool(bad)


if __name__ == '__main__': sys.exit(check() if sys.argv[1:] == ['check'] else main(sys.argv[1:]))
