"""How hard is each foot pushed sideways, for the weight on it? For every foot that only rests, on rock or on another piece: push over weight, with the load that does it.
causes.py writes it as feet.txt and feet.json beside its table. Friction holds 0.6. Up to core.py 406a8f9e a building's feet add up, so
one foot over 0.6 does not slide there. From 4da7a57e each foot slides by itself, and what it lets go is already with its neighbours in these figures.

    python slide.py check          a block in the wind, against the sum by hand

first     the first sum, before anything has given way, with every foot on the ground. Under weight feet may have slid already, in the wind not yet. A foot that this sum pulls up under a load is not judged for that load, only counted: `up`
gust      the last look at the gusts, where feet that lift are off the ground and the others carry more. Only buildings with such feet are in it
tied      other feet that one piece, cast to both, holds this one together with. `together` is the push over weight of them all, added up with their signs: over 0.6 for one
          foot alone is no fault if they hold together and the tie carries it, so look at the tie
slides    core.py let the foot, or one of its joints, slide under weight in the last round (`grip`). `skids`: the gusts and crowds in whose last look it slid. A foot that slid and then lost its joint has neither: look at `fell`
slides.json holds the dry seams that slide too, and how many blocks of each piece fell.
A foot is one piece on one other piece, or on the rock, however many blocks of rock that is. Its joints are added up with their signs, one load at a time. `joint` is the worst of its joints by itself."""
import json, os, sys
import numpy as np
HOLDS = .6


class Feet:
    """Put into a Run: remembers the forces on the feet in the last look at the gusts."""
    feet_seen = ()

    def gusts(self): self.feet_seen = []; self.looking = True; g = super().gusts(); self.looking = False; return g

    def _judge1(self, on, Q, *a):
        if getattr(self, 'looking', False): j = resting(self.c); k = np.asarray(on, bool)[j]; self.feet_seen.append((sys._getframe(1).f_locals['m'], j[k], np.array(Q[0, j[k]])))
        return super()._judge1(on, Q, *a)


def resting(c): return np.flatnonzero(c.basal & (c.jt == 2))


def ties(r):
    """{piece: the other feet it is held together with, itself among them}: feet cast to each other, or both cast to one and the same piece."""
    c = r.c; feet = set(c.pc[c.jb[resting(c)]].tolist()); near = {}; k = np.flatnonzero((c.jt == 0) & ~c.earth & (c.pc[np.maximum(c.ja, 0)] != c.pc[c.jb]))
    for a, b in {(int(a), int(b)) for a, b in zip(c.pc[c.ja[k]], c.pc[c.jb[k]])}: near.setdefault(a, set()).add(b); near.setdefault(b, set()).add(a)
    up = {f: f for f in feet}
    def root(f):
        while up[f] != f: f = up[f]
        return f
    for p, n in near.items():
        L = [f for f in n | {p} if f in feet]
        for f in L[1:]: up[root(f)] = root(L[0])
    out = {}
    for f in feet: out.setdefault(root(f), []).append(f)
    return {f: L for L in out.values() if len(L) > 1 for f in L}


def together(r, sets, j, Q, loads):
    """{first foot of a tied set: [push over weight of the set, load]}, the worst load."""
    c = r.c; no = {f: L[0] for L in sets.values() for f in L}; at = np.array([no.get(int(p), -1) for p in c.pc[c.jb[j]]]); k = at >= 0; at, jk = at[k], j[k]; out = {}
    if not k.any(): return out
    names, at = np.unique(at, return_inverse=True); f = c.jf[jk]
    for m, q in zip(loads, Q):
        q = q[k]; F_ = q[:, :1]*f[:, 0]+q[:, 1:2]*f[:, 1]+q[:, 2:3]*f[:, 2]; T = np.stack([np.bincount(at, F_[:, i], len(names)) for i in range(3)], 1); share = np.hypot(T[:, 0], T[:, 2])/np.maximum(np.abs(T[:, 1]), 1e-9)
        for n, x in zip(names, share):
            if x > out.get(int(n), [0])[0]: out[int(n)] = [float(x), m]
    return out


def pushed(r, j, Q, loads):
    """{foot: [push over weight as a whole, worst joint, load, push kN, weight kN, loads that pull it up]} for forces Q (load, joint, 6)."""
    c = r.c; a = np.where(c.earth[j], -1, c.pc[c.ja[j]]); key = np.stack([c.pc[c.jb[j]], a], 1); feet, at = np.unique(key, axis=0, return_inverse=True); at = at.ravel(); n = len(feet); out = {}; f = c.jf[j]; w = np.bincount(at, .02*r.view['W'][c.jb[j]]+.1, n)
    best = np.zeros((n, 5)); best[:, 2] = -1; up = np.zeros(n, int)
    for m, q in zip(loads, Q):
        N = np.bincount(at, q[:, 0], n); side = q[:, 1:2]*f[:, 1]+q[:, 2:3]*f[:, 2]; S = np.sqrt(sum(np.bincount(at, side[:, i], n)**2 for i in range(3))); down = N > w; up += N < -w; whole = np.where(down, S/np.maximum(N, 1e-9), 0)
        one = np.zeros(n); np.maximum.at(one, at, np.where(q[:, 0] > .02*r.view['W'][c.jb[j]]+.1, np.hypot(q[:, 1], q[:, 2])/np.maximum(q[:, 0], 1e-9), 0)); z = whole > best[:, 0]; best[z] = np.stack([whole, best[:, 1], np.full(n, m), S, N], 1)[z]; best[:, 1] = np.maximum(best[:, 1], one)
    for i, (b, on) in enumerate(feet): out[c.pieces[b]['id'], c.pieces[on]['id'] if on >= 0 else 'the rock'] = [*best[i].tolist(), int(up[i]), bool(on < 0)]
    return out


def read(r):
    """A list of feet, the hardest pushed first."""
    c = r.c; j = resting(c); Q = r.view['Q'][:, j]; first = pushed(r, j, np.einsum('mc,cjk->mjk', r.mix, Q), range(len(r.mix))) if len(j) else {}; gust = {}
    for m, k, q in r.feet_seen:
        for n, x in pushed(r, k, q[None], [m]).items():
            if n not in gust or x[0] > gust[n][0]: gust[n] = [x[0], max(x[1], gust[n][1] if n in gust else 0), *x[2:]]
            else: gust[n][1] = max(gust[n][1], x[1])
    sets = ties(r); both_ = together(r, sets, j, np.einsum('mc,cjk->mjk', r.mix, Q), range(len(r.mix))) if len(j) else {}
    for m, k, q in r.feet_seen:
        for n, x in together(r, sets, k, q[None], [m]).items(): both_[n] = max(both_.get(n, [0, 0]), x)
    def tied(n): p = c.index[n]; S = sets.get(p); return dict(tied=[c.pieces[i]['id'] for i in S if i != p], together=round(both_.get(S[0], [0])[0], 3)) if S else dict(tied=[], together=None)
    word = lambda x: None if x is None or x[2] < 0 else dict(ratio=round(x[0], 3), joint=round(x[1], 3), load=r._load(int(x[2])), push=round(x[3]), weight=round(x[4])); fell = {c.pieces[p]['id'] for p in np.unique(c.pc[r.fell >= 0])}
    L = [dict(foot=n[0], on=n[1], rock=x[6], at=[round(float(v)) for v in c.pos[c.pc == c.index[n[0]]].mean(0)], up=x[5], fell=n[0] in fell, first=word(x), gust=word(gust.get(n)), **tied(n[0])) for n, x in first.items()]
    return sorted(L, key=lambda q: -max((q[k] or dict(ratio=0))['ratio'] for k in ('first', 'gust')))


def sliding(r, j):
    """{(piece, what it is on): [slides under weight, [loads in which it slid]]} for the joints j, as core.py itself left them: `grip` after its last sum under weight, `skids` after its last look at the gusts."""
    c = r.c; ids = [p['id'] for p in c.pieces]; out = {}
    for k in j:
        q = out.setdefault((ids[c.pc[c.jb[k]]], 'the rock' if c.earth[k] else ids[c.pc[c.ja[k]]]), [False, set()]); q[0] |= bool(r.on[k] and r.grip[k] < .999); q[1] |= set(np.flatnonzero(r.skids[:, k]).tolist()) if len(r.skids) else set()
    return {n: [q[0], [r._load(m) for m in sorted(q[1])]] for n, q in out.items()}


def slides(r, L):
    """Writes into the list of feet who slides, and gives what slides.json holds."""
    c = r.c; feet = sliding(r, resting(c)); seams = sliding(r, np.flatnonzero(c.loose & ~(c.basal & (c.jt == 2)))); down = np.bincount(c.pc[r.fell >= 0], minlength=len(c.pieces))
    for q in L: q['slides'], q['skids'] = feet[q['foot'], q['on']]
    return dict(seams=[dict(piece=a, on=b, slides=x[0], skids=x[1]) for (a, b), x in seams.items() if x[0] or x[1]], seams_asked=len(seams), fell={c.pieces[i]['id']: int(down[i]) for i in np.flatnonzero(down)}, loads=[r._load(m) for m in range(len(r.mix))], verdict=bool(r.verdict))


def write(r, out):
    L = read(r); json.dump(slides(r, L), open(out+'/slides.json', 'w')); json.dump(L, open(out+'/feet.json', 'w')); top = lambda q: max((q[k] or dict(ratio=0))['ratio'] for k in ('first', 'gust')); over = [q for q in L if top(q) > HOLDS]; show = lambda x: f"{x['ratio']:.2f} | {x['joint']:.2f} | {x['push']:,} on {x['weight']:,} kN | {x['load']}" if x else '- | - | - | -'
    with open(out+'/feet.txt', 'w') as f:
        print(f'{len(over)} of {len(L)} feet that only rest are pushed sideways with more than {HOLDS} of the weight on them, {sum(not q["tied"] or q["together"] > HOLDS for q in over)} of these with no tie that levels it out. Anchored and cast feet are not in this list.\n\nfoot | on | x,y,z | FIRST SUM: push over weight | worst joint | push on weight | load | loads that pull it up | LAST LOOK AT THE GUSTS: the same four | tied to | push over weight of all that are tied together | fell', file=f)
        for q in L: print(f"{q['foot']} | {q['on']} | {','.join(map(str, q['at']))} | {show(q['first'])} | {q['up']} | {show(q['gust'])} | {', '.join(q['tied'][:4])+(f' and {len(q["tied"])-4} more' if len(q['tied']) > 4 else '') or 'nothing'} | {'-' if q['together'] is None else format(q['together'], '.2f')} | {'FELL' if q['fell'] else ''}", file=f)
    return f'Feet that only rest: {len(L)}; pushed sideways with more than {HOLDS} of their weight: {len(over)}, {sum(q["rock"] for q in over)} of them on rock, {sum(not q["tied"] or q["together"] > HOLDS for q in over)} with no tie to another foot that levels it out. By name and wind in feet.txt'


def check():
    """A block 4 m wide on rock. Its wind over its weight is known: both come from the drawing, not from the solver. In the wind core.py also lets every building stand 1 in 200 out of plumb."""
    import both, fastcore; core = fastcore.core; bad = 0
    class Run(Feet, fastcore.Run): pass
    for H, wind in ((8, 1.), (16, 1.), (8, 3.), (4, 60.)):
        from build import Build
        b = Build('b', wind=wind); b.rock(0, 0, 60, 60, 0, 'rock'); b.add('foundation', 'pad', foot=(0, 0, 0), size=(4, H, 4), group='t'); c = core.City(b.d, log=both.quiet); r = Run(c, log=both.quiet); r.go(); L = read(r); me = ~c.held
        want = max(abs(r.wx[me].sum()), abs(r.wz[me].sum()))/r.view['W'][me].sum()+1/200; got = L[0]['first']['ratio'] if L and L[0]['first'] else 0; ok = len(L) == 1 and abs(got/want-1) < .02; s = slides(r, L); down = s['fell'].get('b.pad', s['fell'].get('pad', 0)) > 0; must = want > HOLDS; bad += down != must; print(f'block {H} m high, wind x{wind:g}: push over weight {got:.3f}, by hand {want:.3f}', '' if ok else '  WRONG', '; pushed off the rock' if down else '; stays', '' if down == must else f'  WRONG: {want:.2f} against {HOLDS}, fell {s["fell"]}')
    frames = {n: (d, k) for n, d, k in both.legs_()}
    for n, must in (('legs 14 m out, 1.3 m thick, 9 m of weight, tied, wind 1', True), ('legs 9 m out, 1.3 m thick, 4 m of weight, tied, wind 1', False)):      # 0.62 and 0.35 of the weight on the feet; the tie keeps both standing
        d, k = frames[n]; c, run = both.made(fastcore.City, d, k); r = Run(c, log=both.quiet, **run); r.go(); L = read(r); s = slides(r, L); ok = len(L) == 2 and not s['fell'] and all(q['slides'] == must and bool(q['skids']) == must for q in L); bad += not ok
        print(f'{n}: both feet slide, under weight and in a gust, and stay' if must else f'{n}: neither foot slides', '' if ok else f'  WRONG: {[(q["slides"], q["skids"]) for q in L]}, fell {s["fell"]}')
    print(bad, 'wrong'); return bad


if __name__ == '__main__': sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse']; sys.exit(check() > 0 if sys.argv[1:] == ['check'] else __doc__)
