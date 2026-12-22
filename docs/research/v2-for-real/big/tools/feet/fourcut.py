"""Beams and floors that carry a post, wall or house with nothing under that spot are cut into four blocks or more along their length.

    python fourcut.py GROUP [GROUP ...]     JOIN_DIR or ALL as for lifted.py: names the spots, and what the cut adds. Tests nothing. OUT=FILE.json keeps the list
    python fourcut.py check                 the cases it must get right
In lifted.py and shake.py: FOUR=1.

WHY. The tester's blocks are stiff. A beam of one or two blocks hardly sags over a gap, so the posts beside the gap get too little load: too kind, in the worst case found three times
(../collapse-next/README.md). Four blocks brought the five cases tried there within 15% of a fine cut. core.py is not touched, only "cell" of these pieces.
SPOT. A column, wall, retaining wall, house, pad, beam, stair, bridge or truss rests on a slab, beam, stair, bridge or truss, and some part of that contact is further from everything that holds the carrier up
than the carrier is thick (half a metre at least). Some part, not the middle: a wide house with one post under its middle still hangs over at both sides. No load is too small to count.
Slabs that lie on beams do not count as a load: every floor does that. What holds it up: what it lies on, is cast to or pinned to, but not what stands on it.
CUT. Four along the span, not four in all: a beam, stair, bridge or truss along its length, a slab both ways, but across its shorter side no block narrower than the slab is thick. A piece that is cut finer already stays as it is.
A pin over several blocks holds like a clamp, which is kinder than the truth. A carrier whose pins the cut would turn into clamps goes back to its own cut and is named, for a sum by hand."""
import os; os.environ['VECLIB_MAXIMUM_THREADS'] = '1'
import json, math, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
CARRY, LOAD, N = ('slab', 'beam', 'stair', 'bridge', 'truss'), ('column', 'wall', 'retaining', 'shell', 'foundation', 'beam', 'stair', 'bridge', 'truss'), 4


def spots(c):
    """[(carrier, what stands on it, metres from the nearest support)] of a City, by number of the piece"""
    kind = [p['kind'] for p in c.pieces]; hold, on = {}, {}
    for j in np.flatnonzero(c.outer & ~c.cab & ~c.lean):
        F = c.jf[j]; spot = (c.jp[j], F[1]*c.w1[j]/2, F[2]*c.w2[j]/2)
        for me, it in ((c.ja[j], c.jb[j]), (c.jb[j], c.ja[j])):
            a, b = int(c.pc[me]), int(c.pc[it])
            if a == b or kind[a] not in CARRY: continue
            above = abs(F[0][1]) > .7 and c.pos[it, 1] > c.pos[me, 1]
            if above and kind[b] in LOAD: on.setdefault(a, {}).setdefault(b, []).append(spot)
            elif not above: hold.setdefault(a, []).append(spot)
    out = []
    for a, bs in on.items():
        far = max(.5, float(c.psize[a][1])); S = hold.get(a, [])
        for b, ss in bs.items():
            near = max(min((away(P+x*u+z*v, s) for s in S), default=math.inf) for P, u, v in ss for x in (-1, -.5, 0, .5, 1) for z in (-1, -.5, 0, .5, 1))
            if near > far: out.append((a, b, near))
    return out


def away(m, s):
    """level distance from a point to a rectangle of contact"""
    P, u, v = s; d = np.array([m[0]-P[0], m[2]-P[2]])
    for w in (np.array([u[0], u[2]]), np.array([v[0], v[2]])):
        L = float(np.hypot(*w))
        if L > 1e-6: e = w/L; d = d-e*float(np.clip(d@e, -L, L))
    return float(np.hypot(*d))


def cut(d, City, pins=None):
    """the pieces with their new cells, and what was done: spots, carriers cut, carriers left alone for their pins, blocks before and after"""
    new = lambda q: City(json.loads(json.dumps(q)), log=lambda *a: None); c = new(d); found = spots(c); own = {}; I = {p['id']: p for p in d['pieces']}
    for a in sorted({s[0] for s in found}):
        q = c.pieces[a]; p = I[q['id']]; S = c.psize[a]; h = c.half[np.flatnonzero(c.pc == a)[0]]; now = [max(1, int(round(S[m]/(2*h[m])))) for m in range(3)]; want = list(now); long = 0 if S[0] >= S[2] or q['kind'] != 'slab' else 2; want[long] = max(now[long], N)
        if q['kind'] == 'slab': want[2-long] = max(now[2-long], min(N, max(1, int(S[2-long]/S[1]))))
        if want != now: own[p['id']] = p.get('cell'); p['cell'] = [float(S[m]/want[m]) for m in range(3)]
    left = []; was = {tuple(q[:2]) for q in pins(c)} if pins and own else set()
    while pins and own:
        bad = {i for q in pins(new(d)) if tuple(q[:2]) not in was for i in q[:2] if i in own}
        if not bad: break
        for i in bad:
            old = own.pop(i); I[i].pop('cell'); left.append(i)
            if old is not None: I[i]['cell'] = old
    name = lambda i: c.pieces[i]['id']
    return d, dict(spots=[(name(a), name(b), round(w, 2)) for a, b, w in found], cut=sorted(own), left=sorted(left), blocks=[int(c.nb), int(new(d).nb if own else c.nb)])


LONG = 6.      # metres. The tester itself leaves a shorter piece in one block


def spans(d, City, found):
    """of the carriers found, those whose cuts are worth moving: bridges, and whatever is longer than 6 m. A short stout seat or shoe doesn't sag: with cuts moved in nine seats of 3 to 5 m 141 blocks of
    the Well fell, for no other reason than a strip of 0.4 m under the end of a bridge. Such pieces keep their four blocks"""
    c = City(json.loads(json.dumps(d)), log=lambda *a: None); return sorted({s[0] for s in found if c.pieces[c.index[s[0]]]['kind'] in ('truss', 'bridge') or max(c.psize[c.index[s[0]]][0], c.psize[c.index[s[0]]][2]) > LONG})


def move(d, City, pins, carriers, by, settle=()):
    """marks the carriers so that a core.py of movedcore.py moves their cuts. A pin that then lies on two blocks would clamp: that carrier gets whole ends too, and if that doesn't help it keeps its cuts and is named. Back: moved, refused.
    settle: these also keep 2 m whole at each end, and between them get blocks half as long as before, 3 m at most; a floor none narrower than it is thick"""
    new = lambda: City(json.loads(json.dumps(d)), log=lambda *a: None); I = {p['id']: p for p in d['pieces']}; c = new(); n = np.bincount(c.pc, minlength=len(c.pieces)); on = {i for i in carriers if n[c.index[i]] > 1}; was = {tuple(q[:2]) for q in pins(c)}; no = []
    def ends(i): a = c.index[i]; h = c.half[np.flatnonzero(c.pc == a)[0]]; thick = float(c.psize[a][1]) if c.pieces[a]['kind'] == 'slab' else 0.; I[i]['settle'] = [2., *(max(min(3., float(h[m])), thick) for m in (0, 2))]
    for i in on: I[i]['moved'] = by; i in settle and ends(i)
    while on:
        bad = {i for q in pins(new()) if tuple(q[:2]) not in was for i in q[:2] if i in on}
        if not bad: break
        for i in bad:
            if 'settle' not in I[i]: ends(i)
            else: I[i].pop('moved'); I[i].pop('settle'); on.remove(i); no.append(i)
    return sorted(on), sorted(no)


def line(q): return f"FOUR BLOCKS: {len(q['spots'])} spots on {len({s[0] for s in q['spots']})} carriers, {len(q['cut'])} cut finer, blocks {q['blocks'][0]} to {q['blocks'][1]}"+(f"; {len(q['left'])} left as they were, their pins would clamp: {' '.join(q['left'][:4])}" if q['left'] else '')


def main(asked):
    sys.path.insert(0, HERE); import lifted
    A = os.path.abspath(os.environ.get('ALL') or os.environ['JOIN_DIR']+'/all'); out = os.environ.get('OUT'); out = out and os.path.abspath(out); os.environ.setdefault('COLLAPSE', os.environ.get('CORE') or lifted.TOOLS+'/collapse'); os.chdir(A); sys.path.insert(0, A); sys.argv = ['teststand.py']; import teststand as T; every = {}
    for g in asked:
        name, g = g.split('=', 1) if '=' in g else (g, g); sel = json.loads(json.dumps(T.pick(g)))
        if not sel: print('NOTHING |', name); continue
        d, _ = T.export(sel, g); q = cut(d, T.City, T.pins)[1]; print(f'{name[:26]:26s} | {line(q)}', flush=True); every.update({(a, b): w for a, b, w in q['spots']})
    if out: json.dump([[a, b, w] for (a, b), w in sorted(every.items())], open(out, 'w'), indent=0)
    print(len(every), 'different spots on', len({a for a, _ in every}), 'carriers')


def check():
    sys.path.insert(0, HERE); import lifted; City = lifted.core.City; bad = 0
    def ask(what, got, want): nonlocal bad; bad += got != want; print('ok   ' if got == want else 'WRONG', what+':', got, '' if got == want else f'and it must be {want}')
    def case(post, kind='beam', wide=.6, third=False):
        P = [dict(id='rock', kind='ground', mat='rock', mid=[0, -2., 0], size=[30., 4., 12.])]+[dict(id=f'leg{x:g}', kind='column', mat='rc', foot=[x, 0, 0], size=[.6, 4., .6]) for x in (-5., 5.)+((0.,) if third else ())]
        return dict(name='case', base=-60, wind=0., edge=80, joints=[], pieces=P+[dict(id='deck', kind=kind, mat='rc', foot=[0, 4., 0], size=[10.6, .8, wide], live=0), dict(id='post', kind='column', mat='rc', foot=[post, 4.8, 0], size=[.5, 3., .5], weight=100.)])
    f = lambda d: cut(d, City)[1]; n = lambda d, i='deck': (lambda c: int((c.pc == c.index[i]).sum()))(City(json.loads(json.dumps(d)), log=lambda *a: None))
    d = case(0.); a = n(d); q = f(d); ask('a post in the middle of a beam on two legs is a spot', [s[:2] for s in q['spots']], [('deck', 'post')]); ask('   and the beam gets four blocks instead of', (a, n(d)), (2, 4))
    ask('the same post over a leg is none', f(case(5.))['spots'], []); ask('nor with a third leg under it', f(case(0., third=True))['spots'], [])
    d = case(0., 'slab', 8.); f(d); ask('a floor is cut both ways', n(d), 16)
    d = case(0.); d['pieces'][-2]['cell'] = [1., 9, 9]; a = n(d); ask('what is finer already stays', (f(d)['cut'], n(d) == a), ([], True))
    d = case(0.); q = cut(d, City, lambda c: [('deck', 'leg5', 2, 1.)] if (c.pc == c.index['deck']).sum() > 2 else [])[1]; ask('a carrier whose pins would clamp goes back, and is named', (q['left'], q['cut'], n(d)), (['deck'], [], 2))
    d = case(0., 'slab', 8., third=True); d['pieces'][-1].update(kind='shell', size=[8., 6., 6.], weight=3.); ask('a wide house with a post under its middle is a spot all the same', ([s[:2] for s in f(d)['spots']], n(d)), ([('deck', 'post')], 16))
    d = case(0.); d['pieces'][-1] = dict(id='post', kind='beam', mat='rc', foot=[0, 4.8, 0], size=[6., .5, .5], yaw=90., live=0); ask('a beam that lies across a beam is a load too', [s[:2] for s in f(d)['spots']], [('deck', 'post')])
    d = case(0.); d['pieces'] += [dict(id='seat', kind='beam', mat='rc', foot=[0, 7.8, 0], size=[5., 1.8, 2.], live=0), dict(id='cap', kind='wall', mat='rc', foot=[2., 9.6, 0], size=[.5, 1., .5])]; ask('only long spans get their cuts moved, a stout seat of 5 m does not', spans(d, City, [('deck', 'post', 1.), ('seat', 'cap', 2.)]), ['deck'])
    print(f'\n{bad} wrong'); return bool(bad)


if __name__ == '__main__': sys.exit(check() if sys.argv[1:] == ['check'] else main(sys.argv[1:]))
