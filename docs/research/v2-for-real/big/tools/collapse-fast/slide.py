"""How hard is each foot pushed sideways, for the weight on it? For every foot that only rests, on rock or on another piece: push over weight, with the load that does it.
causes.py writes it as feet.txt and feet.json beside its table. Friction holds about 0.6; core.py 406a8f9e lets a building's feet add up, so one foot over 0.6 does not slide there yet.

    python slide.py check          a block in the wind, against the sum by hand

first     the first sum, before anything has given way, with every foot on the ground. A foot that this sum pulls up under a load is not judged for that load, only counted: `up`
gust      the last look at the gusts, where feet that lift are off the ground and the others carry more. Only buildings with such feet are in it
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
    word = lambda x: None if x is None or x[2] < 0 else dict(ratio=round(x[0], 3), joint=round(x[1], 3), load=r._load(int(x[2])), push=round(x[3]), weight=round(x[4])); fell = {c.pieces[p]['id'] for p in np.unique(c.pc[r.fell >= 0])}
    L = [dict(foot=n[0], on=n[1], rock=x[6], at=[round(float(v)) for v in c.pos[c.pc == c.index[n[0]]].mean(0)], up=x[5], fell=n[0] in fell, first=word(x), gust=word(gust.get(n))) for n, x in first.items()]
    return sorted(L, key=lambda q: -max((q[k] or dict(ratio=0))['ratio'] for k in ('first', 'gust')))


def write(r, out):
    L = read(r); json.dump(L, open(out+'/feet.json', 'w')); top = lambda q: max((q[k] or dict(ratio=0))['ratio'] for k in ('first', 'gust')); over = [q for q in L if top(q) > HOLDS]; show = lambda x: f"{x['ratio']:.2f} | {x['joint']:.2f} | {x['push']:,} on {x['weight']:,} kN | {x['load']}" if x else '- | - | - | -'
    with open(out+'/feet.txt', 'w') as f:
        print(f'{len(over)} of {len(L)} feet that only rest are pushed sideways with more than {HOLDS} of the weight on them. Anchored and cast feet are not in this list.\n\nfoot | on | x,y,z | FIRST SUM: push over weight | worst joint | push on weight | load | loads that pull it up | LAST LOOK AT THE GUSTS: the same four | fell', file=f)
        for q in L: print(f"{q['foot']} | {q['on']} | {','.join(map(str, q['at']))} | {show(q['first'])} | {q['up']} | {show(q['gust'])} | {'FELL' if q['fell'] else ''}", file=f)
    return f'Feet that only rest: {len(L)}; pushed sideways with more than {HOLDS} of their weight: {len(over)}, {sum(q["rock"] for q in over)} of them on rock. By name and wind in feet.txt'


def check():
    """A block 4 m wide on rock. Its wind over its weight is known: both come from the drawing, not from the solver. In the wind core.py also lets every building stand 1 in 200 out of plumb."""
    import both, fastcore; core = fastcore.core; bad = 0
    class Run(Feet, fastcore.Run): pass
    for H, wind in ((8, 1.), (16, 1.), (8, 3.)):
        from build import Build
        b = Build('b', wind=wind); b.rock(0, 0, 60, 60, 0, 'rock'); b.add('foundation', 'pad', foot=(0, 0, 0), size=(4, H, 4), group='t'); c = core.City(b.d, log=both.quiet); r = Run(c, log=both.quiet); r.go(); L = read(r); me = ~c.held
        want = max(abs(r.wx[me].sum()), abs(r.wz[me].sum()))/r.view['W'][me].sum()+1/200; got = L[0]['first']['ratio'] if L and L[0]['first'] else 0; ok = len(L) == 1 and abs(got/want-1) < .02; bad += not ok; print(f'block {H} m high, wind x{wind:g}: push over weight {got:.3f}, by hand {want:.3f}', '' if ok else '  WRONG')
    print(bad, 'wrong'); return bad


if __name__ == '__main__': sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse']; sys.exit(check() > 0 if sys.argv[1:] == ['check'] else __doc__)
