"""What falls first, and what is only pulled down with it.

    python causes.py ALL_FOLDER OUT [layers=1] [parts=all]      ALL_FOLDER holds teststand.py and pieces.json: city/ after a build, or all/ of a join

One run of the city with fastcore.py, watched. A FIRST CAUSE is a joint or a block that was past its limit while the city was still whole, a piece that nothing held from the start,
or something that went later with no earlier damage in anything it touches. Neighbours that go together are one spot. Everything else that falls is put down to the nearest earlier damage,
along the joints or under the rubble that hit it. That is a guess about who is to blame, so it is tested:
layers=2 runs the city again with every first cause made unbreakable. What still falls then was hidden behind the first ones or wrongly blamed, and makes the next list. And so on.
Writes OUT/layerN.json (one entry a spot) and OUT/layerN.npz (block by block), and prints the table."""
import collections, contextlib, io, json, os, re, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True; sys.path.insert(0, HERE)
import numpy as np, fastcore
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
core = fastcore.use(); WHY = core.WHY; BASE = core.Run


class Watch(BASE):
    """The tester's own run, with a note of every break. cure: names of what may not break; `x` for a joint is its two pieces and its place."""
    cure = None; last_run = None

    def go(self):
        c = self.c; self.when = np.full(c.nj, -1); self.how = np.zeros(c.nj, 'u1'); self.rubble = []; self.tips = np.full(c.nb, -1); q = Watch.cure; self.cj = self.cb = None
        if q: ids = [p['id'] for p in c.pieces]; self.cb = np.array([(ids[c.pc[b]], *c.pos[b].round(1)) in q['b'] for b in range(c.nb)]); self.cj = np.array([jkey(c, ids, j) in q['j'] for j in range(c.nj)])
        r = super().go(); Watch.last_run = self; return r

    def _give(self, rnd, use, why, gov, cu, cw, ti, tl, over, note):
        if self.cb is not None: use = np.where(self.cj, 0, use); cu = np.where(self.cb, 0, cu); over = over & ~self.cb; ti = ti & ~np.isin(self.st, np.unique(self.st[self.cb & self.alive & ti]))
        had, tip = self.broke.copy(), self.tipped.copy(); out = super()._give(rnd, use, why, gov, cu, cw, ti, tl, over, note); new = self.broke & ~had; self.when[new] = rnd; self.how[new] = why[new]; self.tips[self.tipped & ~tip] = rnd; return out

    def land(self, new):
        super().land(new); hit = self.landed[0]; ok = hit >= 0; self.rubble.append(np.stack([new[ok], hit[ok]]))


core.Run = Watch


def jkey(c, ids, j): return (ids[c.pc[c.jb[j]]], '' if c.earth[j] else ids[c.pc[c.ja[j]]], *c.jp[j].round(1))


def study(r):
    c = r.c; first = r.first; inner = np.flatnonzero(~c.earth); start = r.fell == 0; J = np.stack([c.ja, c.jb])
    # what was past its limit while everything still stood, and did break
    ov = (first['use'] >= 1) & (r.when >= 0); blk = (first['cut'] >= 1) & (r.fell >= 0); tip = (first['tip'] >= 1) & (r.tips >= 0); sway = (first['rho'] >= .95) & np.char.startswith(r.why.astype(str), 'sways')
    near = start.copy()
    for _ in range(2): w = near.copy(); np.logical_or.at(w, c.ja[inner], near[c.jb[inner]]); np.logical_or.at(w, c.jb[inner], near[c.ja[inner]]); near = w      # beside something loose the first loads mean nothing
    ov &= ~(near[c.jb] | (~c.earth & near[c.ja])); blk &= ~near | start; tip &= ~near | start; sway &= ~near | start; root = start | blk | tip | sway; root[c.jb[ov]] = True
    # when each block was first hurt
    big = 1 << 30; hurt = np.where(r.fell >= 0, r.fell, big); w = np.flatnonzero(r.when >= 0); np.minimum.at(hurt, c.jb[w], r.when[w]); k = w[~c.earth[w]]; np.minimum.at(hurt, c.ja[k], r.when[k]); hurt = np.where(r.tips >= 0, np.minimum(hurt, r.tips), hurt)
    live = inner[(~c.lean | r.tried)[inner]]; e = J[:, live]; g = csr_matrix((np.ones(e.shape[1]), (e[0], e[1])), (c.nb, c.nb)); rub = np.concatenate(r.rubble, 1) if r.rubble else np.zeros((2, 0), int); g = g+csr_matrix((np.ones(rub.shape[1]), (rub[0], rub[1])), (c.nb, c.nb)); g.data[:] = 1; g = (g+g.T).tocsr(); g.data[:] = 1
    lab = np.full(c.nb, -1); spots = 0; far = np.zeros(c.nb); late = np.zeros(c.nb, bool)

    def together(m):
        """Neighbours that go together, or blocks of one piece, are one spot."""
        nonlocal spots
        i = np.flatnonzero(m); at = np.full(c.nb, -1); at[i] = np.arange(len(i)); q = live[(at[c.ja[live]] >= 0) & (at[c.jb[live]] >= 0)]; o = np.argsort(c.pc[i], kind='stable'); s = o[1:][c.pc[i[o[1:]]] == c.pc[i[o[:-1]]]]; p = o[:-1][c.pc[i[o[1:]]] == c.pc[i[o[:-1]]]]
        n, l = connected_components(csr_matrix((np.ones(len(q)+len(s)), (np.concatenate([at[c.ja[q]], p]), np.concatenate([at[c.jb[q]], s]))), (len(i), len(i))), False); lab[i] = l+spots; spots += n
    if root.any(): together(root)
    hurt[root] = np.minimum(hurt[root], 0)
    for t in np.unique(hurt[hurt < big]):
        m = (hurt == t) & (lab < 0)
        if not m.any(): continue
        src = np.flatnonzero((lab >= 0) & ((hurt < t) | root)); d = np.full(c.nb, np.inf)
        if len(src): d, _, s = dijkstra(g, directed=False, indices=src, min_only=True, return_predecessors=True); ok = m & np.isfinite(d); lab[ok] = lab[s[ok]]; far[ok] = d[ok]
        alone = m & ~np.isfinite(d)
        if alone.any(): together(alone); root |= alone; late |= alone
    return dict(lab=lab, root=root, hurt=np.where(hurt == big, -1, hurt), far=far, late=late, ov=ov, near=near)


def group(i): i = i.split('~')[0]; i = re.sub(r'^(bolt|peg|grout|stub|land)\.', '', i); return '.'.join(i.split('.')[:2]) if i[:2] in ('u.', 'd.') else i.split('.')[0]


def table(r, q):
    c = r.c; ids = np.array([p['id'] for p in c.pieces]); pc = c.pc; first = r.first; out = []; why = r.why.astype(str); down = (r.fell >= 0) & ~c.held
    for s in range(q['lab'].max()+1):
        m = q['lab'] == s; top = np.flatnonzero(m & q['root']); fell = m & down
        if not fell.any(): continue
        jj = np.flatnonzero(q['ov'] & (q['lab'][c.jb] == s)); worst = None
        if len(jj): k = jj[first['use'][jj].argmax()]; worst = (f"{WHY.get(int(first['why'][k]), '?')} joint {ids[pc[c.jb[k]]]} on {'the rock' if c.earth[k] else ids[pc[c.ja[k]]]}", float(first['use'][k]))
        b = top[np.argsort(-np.maximum(first['cut'], first['tip'])[top])][0]; v = float(max(first['cut'][b], first['tip'][b])); reason = why[top[np.argmin(np.where(r.fell[top] >= 0, r.fell[top], 1 << 30))]]
        if worst is None or (v > worst[1] and v >= 1): worst = (f"{ids[pc[b]]}: {reason or 'breaks'}", v)
        pcs = lambda m: len(np.unique(pc[m])); at = c.pos[top].mean(0)
        out.append(dict(spot=int(s), group=collections.Counter(group(i) for i in ids[pc[top]]).most_common(1)[0][0], first=sorted(set(ids[pc[top]].tolist()))[:12], first_pieces=pcs(np.isin(np.arange(c.nb), top)), why=worst[0], load=round(worst[1], 2), round=int(q['hurt'][top].min()), late=bool(q['late'][top].all()), at=at.round(0).tolist(), blocks=int(fell.sum()), pieces=pcs(fell), kN=round(float(c.dead[fell].sum())), doubtful=int((fell & (q['far'] > 12)).sum()), others=collections.Counter(group(i) for i in ids[np.unique(pc[fell])]).most_common(5)))
    out.sort(key=lambda s: -s['blocks']); return out


def names(r, q):
    """What a cure must hold: the joints and blocks where each spot began."""
    c = r.c; ids = [p['id'] for p in c.pieces]; b = np.flatnonzero(q['root']); j = np.flatnonzero((r.when >= 0) & (q['root'][c.jb] | (~c.earth & q['root'][c.ja])) & (r.when <= np.maximum(q['hurt'][c.jb], 0)) | q['ov']); return dict(b={(ids[c.pc[i]], *c.pos[i].round(1)) for i in b}, j={jkey(c, ids, i) for i in j})


def main():
    opt = dict(a.split('=', 1) for a in sys.argv[3:]); where, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(out, exist_ok=True); os.environ.setdefault('COLLAPSE', os.path.dirname(HERE)+'/collapse'); os.chdir(where); sys.path.insert(0, where); sys.argv = ['teststand.py']; import teststand as T
    sel = T.PC if opt.get('parts', 'all') == 'all' else T.pick(opt['parts']); held = dict(b=set(), j=set())
    for n in range(1, int(opt.get('layers', 1))+1):
        t = time.time(); Watch.cure = held if n > 1 else None; text = io.StringIO()
        with contextlib.redirect_stdout(text): res = T.run('all', sel=sel, name='all')
        r = Watch.last_run; c = r.c; took = time.time()-t; q = study(r); L = table(r, q); json.dump(dict(fell=res['fell'], of=res['of'], rounds=res['rounds'], finished=not r.stopped, spots=L, fallen=res['fallen'], errors=[*c.err], onair=res.get('onair')), open(f'{out}/layer{n}.json', 'w'), default=str)
        np.savez_compressed(f'{out}/layer{n}.npz', fell=r.fell, why=r.why.astype(str), pos=c.pos, piece=np.array([p['id'] for p in c.pieces])[c.pc], **q); print(text.getvalue()[:3000])
        print(f"== layer {n}: {res['fell']} of {res['of']} blocks fall in {res['rounds']} rounds, {'finished' if not r.stopped else 'NOT FINISHED'}, from {len(L)} spots; {took:.0f} s and {time.time()-t-took:.0f} s to sort", flush=True)
        for s in L[:40]: print(f"{s['blocks']:6} blocks {s['pieces']:5} pieces  round {s['round']:3} {s['group']:18} {s['load']:7.2f}  {s['why'][:90]}  at {s['at']}  others {s['others'][:3]}")
        k = names(r, q); held = dict(b=held['b'] | k['b'], j=held['j'] | k['j'])
        if not res['fell']: break


if __name__ == '__main__': main()
