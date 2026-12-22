"""What falls first, and what is only pulled down with it.

    python causes.py ALL_FOLDER OUT [layers=1] [parts=all] [fine=1] [pins=FILE] [hold=arch.foot,arch.pad] [most=16] [open=1] [stop=1500] [tries=80] [diag=++]
                                                                         ALL_FOLDER holds teststand.py and pieces.json: city/ after a build, or all/ of a join
    python causes.py check               a table hit by a falling mast must come out as a victim

pins=FILE: the join's list of pins that hold like clamps; their number goes to the head of the table, the list by owner to its foot.
hold=NAMES: every piece whose name begins so is cast to the rock under it, to see what else falls once these stand. NO VERDICT, and the table says so.
most=GB: it ends itself when it holds more, and says in which line.
stop=N: a search run ends itself once more than N blocks are down and writes its table as always: by then the first causes are known. 0: never. An empty file OUT/stop does the same at once.
     Such a run is NO VERDICT, and the table says how far it had come: what only a gust brings down shows after everything else has come to rest, so it can be missing.
OUT/rounds.jsonl is written as it goes, a line a round: the pieces that fell, why and where, and the joints that broke.
tries=N: how often the feet are looked at in one gust before it counts as having no end (core.py's GUST_TRIES, 80). A joined city hangs together as ONE body, so one foot that has not settled denies the verdict to all of it. The table names those feet, and OUT/unsettled.tsv lists them, a line a foot and gust.
OUT/strikes.tsv says which building came down on which, and what broke there (strikes.py).
OUT/torn.tsv lists the joints that broke though both sides still stand: a run in which nothing falls can have some, and then it is "stands, but weak". OUT/first85.tsv: every piece over 85% in the first sum.
diag=++, +-, -+ or --: ONE wind only, over the corner, full streets: 0.71 of the wind along x and 0.71 of it along z at once, with these signs. The usual run has the four winds along the axes and never this one. An OUT of its own, please.
WIND=0 before it: no wind; what fails then is certain, whatever the wind should be.
The same command after each join, with the same OUT and the same settings, also says what became of every cause since the run before: gone, better, worse or new.
Beside each cause stands the hardest whole line through the piece (lines.py): over 100% the overload is real, under it only a peak that grows as blocks shrink.
A cause is "own" when it is inside one building, and "seam" when it is a joint between two; then both owners are named.

One run of the city with fastcore.py, watched. A FIRST CAUSE is a joint or a block that was past its limit while the city was still whole, a piece that nothing held from the start,
or something that went later with no earlier damage in anything it touches. Neighbours that go together are one spot. Everything else that falls is put down to the nearest earlier damage,
along the joints or under the rubble that hit it. That is a guess about who is to blame, so it is tested:
layers=2 runs the city again with every first cause made unbreakable. What still falls then was hidden behind the first ones or wrongly blamed, and makes the next list. And so on.
Writes OUT/first-causes.txt (the table), OUT/layerN.json (one entry a spot) and OUT/layerN.npz (block by block) and OUT/pushes.npz (every force in every joint in the first sum: python pushes.py show OUT PIECE). The run before is kept as OUT/before.json."""
import collections, contextlib, io, json, os, re, resource, shutil, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True; sys.path.insert(0, HERE)
os.environ.setdefault('VECLIB_MAXIMUM_THREADS', '1')      # before numpy: see README.md
import numpy as np, fastcore, leaning, lines, pushes, slide, stars, strikes
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
def core_at():
    """The commit of core.py that a number rests on. A copy of the folders, frozen so that nothing changes during a run, says it in collapse/COMMIT."""
    at = fastcore.ROOT+'/collapse'; git = lambda *a: subprocess.run(['git', *a, '--', 'core.py', 'fast.c'], cwd=at, capture_output=True, text=True)
    if os.path.exists(at+'/COMMIT'): t = open(at+'/COMMIT').read().strip()+' (a frozen copy)'
    else: t = (git('log', '-1', '--format=%h').stdout.strip() or '?')+(', CHANGED SINCE' if git('diff', '--quiet', 'HEAD').returncode else '')
    return t+(', fastcore.py NOT COMPARED with it' if fastcore.CHANGED else '. core.py itself has not run this city: the two agree on the small cities of both.py')


core = fastcore.use(); stars.guard(core); WHY = core.WHY; BASE = lines.watch(core, core.Run); LEAN = []; ARGS = list(sys.argv); COREAT = '. By fastcore.py, on the rules of core.py '+core_at()


class Watch(slide.Feet, BASE):
    """The tester's own run, with a note of every break. cure: names of what may not break; `x` for a joint is its two pieces and its place."""
    cure = None; last_run = None; out = None; most_down = 0; ended = ''

    def go(self):
        c = self.c; self.when = np.full(c.nj, -1); self.broke_at = np.zeros(c.nj); self.how = np.zeros(c.nj, 'u1'); self.rubble = []; self.rubble_at = []; self.calm = []; self.struck = np.full(c.nb, 1 << 30); self.tips = np.full(c.nb, -1); q = Watch.cure; self.cj = self.cb = None
        if q: ids = [p['id'] for p in c.pieces]; self.cb = np.array([(ids[c.pc[b]], *c.pos[b].round(1)) in q['b'] for b in range(c.nb)]); self.cj = np.array([jkey(c, ids, j) in q['j'] for j in range(c.nj)])
        print(f"   {time.strftime('%H:%M')} read and drawn, the first round starts; most memory so far {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/2**30:.1f} GB", file=sys.stderr, flush=True); self.told = -1
        if self.out: open(self.out+'/rounds.jsonl', 'w').close()
        r = super().go(); self.tell(self.rounds); Watch.last_run = self; return r

    def tell(self, rnd):
        """One line on disk for what went since the line before."""
        if not self.out: return
        c = self.c; ids = c.pieces; b = np.flatnonzero((self.fell > self.told) & (self.fell <= rnd) & ~c.held); j = np.flatnonzero((self.when > self.told) & (self.when <= rnd)); self.told = rnd
        with open(self.out+'/rounds.jsonl', 'a') as f: f.write(json.dumps(dict(round=int(rnd), at=time.strftime('%H:%M:%S'), rests=len(self.calm), fell=[[int(i), ids[c.pc[i]]['id'], str(self.why[i]), *c.pos[i].round(1).tolist()] for i in b], broke=[[ids[c.pc[c.jb[i]]]['id'], 'rock' if c.earth[i] else ids[c.pc[c.ja[i]]]['id'], WHY.get(int(self.how[i]), '?')] for i in j]))+'\n')

    def _give(self, rnd, use, why, gov, cu, cw, ti, tl, over, note):
        if self.cb is not None: use = np.where(self.cj, 0, use); cu = np.where(self.cb, 0, cu); over = over & ~self.cb; ti = ti & ~np.isin(self.st, np.unique(self.st[self.cb & self.alive & ti]))
        had, tip = self.broke.copy(), self.tipped.copy(); out = super()._give(rnd, use, why, gov, cu, cw, ti, tl, over, note); new = self.broke & ~had; self.when[new] = rnd; self.how[new] = why[new]; self.broke_at[new] = use[new]; self.tips[self.tipped & ~tip] = rnd; return out

    gov = None

    def limits(self, dyn):
        o = super().limits(dyn)
        if self.gov is None: self.gov = o[2].copy()
        return o

    def _note(self, rnd, *a, **k):
        out = super()._note(rnd, *a, **k)
        if rnd % 10 == 0: print(f"   {time.strftime('%H:%M')} round {rnd}: {int(((self.fell >= 0) & ~self.c.held).sum())} blocks down so far, {len(leaning.left(self)) if rnd else 0} standing blocks unleaned, most memory so far {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/2**30:.1f} GB", file=sys.stderr, flush=True)
        self.tell(rnd); down = int(((self.fell >= 0) & ~self.c.held).sum()); asked = self.out and os.path.exists(self.out+'/stop')
        if not self.ended and (asked or 0 < self.most_down < down):      # core.py's own limit on rounds ends it, so all that follows a run is done as always
            self.max_rounds = rnd+1; self.ended = f"ended {'by hand' if asked else f'itself, over stop={self.most_down}'}, with {down} blocks down after round {rnd}. "+('Nothing had come to rest, so the gusts were NEVER LOOKED AT: what only they bring down is missing here' if not self.calm else f'All had come to rest {len(self.calm)} times before, last by round {self.calm[-1]}; what a later gust brings down is missing here'); print('   '+self.ended, file=sys.stderr, flush=True)
        return out

    def land(self, new):
        """Who was hit, and by what."""
        was = self.rub.copy(); super().land(new); a, b = strikes.landed(self, new, was)
        self.rubble.append(np.stack([a, b])); self.rubble_at.append(len(self.history)); np.minimum.at(self.struck, b, len(self.history))

    def gusts(self):
        """core.py asks for these only when nothing gives way any more: what goes from here on goes in a gust, not because of what went before."""
        self.calm.append(len(self.history)); self.looks = {}; return super().gusts()

    def _skate(self, *a):
        """Only notes, for each gust of the last look, how many tries it has had and which feet still changed in the latest one."""
        out = super()._skate(*a); f = sys._getframe(1).f_locals
        if self.looks is not None and 'wrong' in f and 'jn' in f: self.looks[int(f['m'])] = (int(f['it'])+1, f['jn'][f['wrong'] | out[1]])
        return out

    looks = None; diag = None

    def _mix(self):
        super()._mix()
        if self.diag and self.nwind: self.mix = np.array([[1.]+[0.]*(self.nc-1), [1., *(self.ws*.5**.5*(1 if k == '+' else -1) for k in self.diag)]+[0.]*(self.nc-3)]); self.nwind = 1

    def _load(self, m):
        x = self.mix[m]; return f'wind over the corner {"+-"[int(x[1] < 0)]}x {"+-"[int(x[2] < 0)]}z' if x[1] and x[2] else super()._load(m)



core.Run = Watch




def jkey(c, ids, j): return (ids[c.pc[c.jb[j]]], '' if c.earth[j] else ids[c.pc[c.ja[j]]], *c.jp[j].round(1))


def study(r):
    c = r.c; first = r.first; inner = np.flatnonzero(~c.earth); start = r.fell == 0; J = np.stack([c.ja, c.jb])
    # what was past its limit while everything still stood, and did break
    ov = (first['use'] >= 1) & (r.when >= 0); blk = (first['cut'] >= 1) & (r.fell >= 0); tip = (first['tip'] >= 1) & (r.tips >= 0); sway = (first['rho'] >= .95) & np.char.startswith(r.why.astype(str), 'sways')
    near = start.copy()
    for _ in range(2): w = near.copy(); np.logical_or.at(w, c.ja[inner], near[c.jb[inner]]); np.logical_or.at(w, c.jb[inner], near[c.ja[inner]]); near = w      # beside something loose the first loads mean nothing
    ov &= ~(near[c.jb] | (~c.earth & near[c.ja])); blk &= ~near | start; tip &= ~near | start; sway &= ~near | start; root = start | blk | tip | sway; root[c.jb[ov]] = True
    # when each block was first hurt. Only what happened since the city last came to rest counts for a block that falls
    big = 1 << 30; calm = np.array(sorted(set(r.calm)), int); era = lambda t: np.searchsorted(calm, t, 'right'); hurt = np.where(r.fell >= 0, r.fell, big); eb = np.where(r.fell >= 0, era(r.fell), -1); w = np.flatnonzero(r.when >= 0); k = w[~c.earth[w]]
    for b, t in ((c.jb[w], r.when[w]), (c.ja[k], r.when[k]), (np.flatnonzero(r.tips >= 0), r.tips[r.tips >= 0])): z = (eb[b] < 0) | (eb[b] == era(t)); np.minimum.at(hurt, b[z], t[z])
    # past its limit in the first sum is a cause only if it gave way before any rubble came near, and before the city first came to rest
    hit = r.struck.copy()
    for _ in range(2): w = hit.copy(); np.minimum.at(w, c.ja[inner], hit[c.jb[inner]]); np.minimum.at(w, c.jb[inner], hit[c.ja[inner]]); hit = w
    own = (hurt <= hit) & (era(hurt) == 0); ov &= (r.when <= hit[c.jb]) & (era(np.maximum(r.when, 0)) == 0) & own[c.jb]; root = (start | blk | tip | sway) & own; root[c.jb[ov]] = True
    live = inner[(~c.lean | r.tried)[inner]]; e = J[:, live]; g = csr_matrix((np.ones(e.shape[1]), (e[0], e[1])), (c.nb, c.nb)); rub = np.concatenate(r.rubble, 1) if r.rubble else np.zeros((2, 0), int); g = g+csr_matrix((np.ones(rub.shape[1]), (rub[0], rub[1])), (c.nb, c.nb)); g.data[:] = 1; g = (g+g.T).tocsr(); g.data[:] = 1
    lab = np.full(c.nb, -1); spots = 0; far = np.zeros(c.nb); late = np.zeros(c.nb, bool)

    def together(m):
        """Neighbours that go together, or blocks of one piece, are one spot."""
        nonlocal spots
        i = np.flatnonzero(m); at = np.full(c.nb, -1); at[i] = np.arange(len(i)); q = live[(at[c.ja[live]] >= 0) & (at[c.jb[live]] >= 0)]; o = np.argsort(c.pc[i], kind='stable'); s = o[1:][c.pc[i[o[1:]]] == c.pc[i[o[:-1]]]]; p = o[:-1][c.pc[i[o[1:]]] == c.pc[i[o[:-1]]]]
        n, l = connected_components(csr_matrix((np.ones(len(q)+len(s)), (np.concatenate([at[c.ja[q]], p]), np.concatenate([at[c.jb[q]], s]))), (len(i), len(i))), False); lab[i] = l+spots; spots += n
    if root.any(): together(root)
    # past its limit from the start, but it stood until something from elsewhere fell on it: not the cause of its fall. A joint that tore before the hit did give way, so that stays a cause. Blocks of one body, joints or feet apart, stand and are hit as one
    stood = np.zeros(c.nb, bool); tell = r.withstood = []
    if root.any() and len(rub[0]):
        when_hit = np.concatenate([np.full(x.shape[1], t) for x, t in zip(r.rubble, r.rubble_at)]); body = first['st']
        for q in range(spots):
            x = lab == q; me = x | (np.isin(body, np.unique(body[x])) & ~c.isground & ~c.held); down = r.fell[me & (r.fell >= 0)]
            if not len(down): continue
            tore = r.when[ov & x[c.jb]]; t = min(down.min(), tore.min(initial=1 << 30)); z = me[rub[1]] & ~me[rub[0]] & (when_hit < t)      # it landed in a round before the first of them went
            if z.any(): stood |= x; tell.append((x.copy(), int(down.min()), int(when_hit[z].min()), int(np.bincount(rub[0][z]).argmax()))); m = me & (r.fell >= 0); hurt[m] = r.fell[m]; ov[stood[c.jb]] = False
        r.withstood = tell
        if stood.any():      # reckoned afresh without them
            root &= ~stood; lab[:] = -1; spots = 0
            if root.any(): together(root)
    hurt[root] = np.minimum(hurt[root], 0)
    for t in np.unique(hurt[hurt < big]):
        m = (hurt == t) & (lab < 0)
        if not m.any(): continue
        src = np.flatnonzero((lab >= 0) & ((hurt < t) | root) & (era(hurt) == era(t))); d = np.full(c.nb, np.inf)
        if len(src): d, _, s = dijkstra(g, directed=False, indices=src, min_only=True, return_predecessors=True); ok = m & np.isfinite(d); lab[ok] = lab[s[ok]]; far[ok] = d[ok]
        alone = m & ~np.isfinite(d)
        if alone.any():
            n0 = spots; together(alone); root |= alone; late |= alone; one = {}; ids = c.pieces
            for q in range(n0, spots): x = lab == q; lab[x] = one.setdefault(group(ids[c.pc[np.flatnonzero(x)[0]]]['id']), q)      # feet of one building that go in the same round are one cause
    return dict(era=era(np.where(r.fell >= 0, r.fell, 0)), lab=lab, root=root, hurt=np.where(hurt == big, -1, hurt), far=far, late=late, ov=ov, near=near, stood=stood)


def group(i): i = i.split('~')[0]; i = re.sub(r'^(bolt|peg|grout|stub|land)\.', '', i); return '.'.join(i.split('.')[:2]) if i[:2] in ('u.', 'd.') else i.split('.')[0]


def table(r, q):
    c = r.c; ids = np.array([p['id'] for p in c.pieces]); pc = c.pc; first = r.first; out = []; at_ = {p['id']: i for i, p in enumerate(c.pieces)}; got = r.lines(); why = r.why.astype(str); pin = pinned(r); down = (r.fell >= 0) & ~c.held
    for s in range(q['lab'].max()+1):
        m = q['lab'] == s; top = np.flatnonzero(m & q['root']); fell = m & down
        if not fell.any(): continue
        jj = np.flatnonzero(q['ov'] & (q['lab'][c.jb] == s)); worst = pair = None
        if len(jj): k = jj[first['use'][jj].argmax()]; worst = (f"{WHY.get(int(first['why'][k]), '?')} joint {ids[pc[c.jb[k]]]} on {'the rock' if c.earth[k] else ids[pc[c.ja[k]]]}", float(first['use'][k])); pair = [ids[pc[c.jb[k]]], None if c.earth[k] or c.isground[c.ja[k]] else ids[pc[c.ja[k]]]]
        b = top[np.argsort(-np.maximum(first['cut'], first['tip'])[top])][0]; v = float(max(first['cut'][b], first['tip'][b])); reason = why[top[np.argmin(np.where(r.fell[top] >= 0, r.fell[top], 1 << 30))]]
        if worst is None or (v > worst[1] and v >= 1): worst = (f"{ids[pc[b]]}: {reason or 'breaks'}", v); pair = [ids[pc[b]], None]
        # every overload that begins this spot, and the hardest whole line of each: a peak only if all of them are
        over = [([ids[pc[c.jb[k]]]]+([] if c.earth[k] else [ids[pc[c.ja[k]]]]), int(first['why'][k]), bool(c.jt[k] == 0 and not c.earth[k] and not c.isground[c.ja[k]] and not c.isground[c.jb[k]])) for k in jj]+[([ids[pc[k]]], int(first['cutwhy'][k]), first['tip'][k] < 1) for k in top if first['cut'][k] >= 1 or first['tip'][k] >= 1]; seen = [lines.line_of(got, at_, p) if y in lines.PEAK and cast and all(lines.line_of(got, at_, [i]) for i in p) else None for p, y, cast in over]; known = [x for x in seen if x]; hardest = max(known, default=None); line = hardest if hardest and (hardest[0] >= 1 or len(known) == len(seen)) else None
        pcs = lambda m: len(np.unique(pc[m])); at = c.pos[top].mean(0)
        out.append(dict(spot=int(s), group=collections.Counter(group(i) for i in ids[pc[top]]).most_common(1)[0][0], pair=[x and str(x) for x in pair], first=sorted(set(ids[pc[top]].tolist())), first_pieces=pcs(np.isin(np.arange(c.nb), top)), why=worst[0]+(f' {gust(r)}, after all had come to rest by round {int(q["hurt"][top].min())}' if q['late'][top].all() and int(q['hurt'][top].min()) in r.calm else ''), line=line, bearing=sorted(set(ids[pc[top[pin[top]]]].tolist())), load=round(worst[1], 2), round=int(q['hurt'][top].min()), went=int(r.fell[(m & q['root'] & down) if (m & q['root'] & down).any() else fell].min()), late=bool(q['late'][top].all()), at=at.round(0).tolist(), blocks=int(fell.sum()), pieces=pcs(fell), kN=round(float(c.dead[fell].sum())), doubtful=int((fell & (q['far'] > 12)).sum()), others=collections.Counter(group(i) for i in ids[np.unique(pc[fell])]).most_common(5)))
        w = out[-1]['went']; out[-1]['jolt'] = bool(w > JOLT and not out[-1]['late'] and (down & ~m & (r.fell < w)).any())
    out.sort(key=lambda s: -s['blocks']); return out


def withstood(r):
    """Past its limit in the first sum, but it stood until something from elsewhere fell on it: weak, and to be looked at, but not what brought it down."""
    c = r.c; f = r.first; ids = [p['id'] for p in c.pieces]; out = []; use = np.zeros(c.nb); np.maximum.at(use, c.jb, np.where(r.when >= 0, f['use'], 0))
    for x, went, hit, by in r.withstood:
        b = np.flatnonzero(x); v = np.stack([f['tip'][b], f['cut'][b], use[b]]); k, i = np.unravel_index(v.argmax(), v.shape); out.append(dict(piece=ids[c.pc[b[i]]], how=('its loose feet slide' if f['slides'][b[i]] else 'it tips') if k == 0 else 'breaks inside' if k == 1 else 'a joint breaks', load=round(float(v[k, i]), 2), hit=hit, went=went, by=ids[c.pc[by]], pieces=len(np.unique(c.pc[b])), at=c.pos[b].mean(0).round().tolist()))
    return sorted(out, key=lambda s: -s['load'])


BEARING = 'draw the foot as a bridge bearing'
JOLT = 3      # core.py 30b28315 reckons every joint of the city with the jolt in the round after anything fell anywhere. What only goes after so many rounds, while others fall, may go because of that


def pinned(r):
    """Blocks that slid away although a pin or bolt still held their body to another. limits() of core.py 30b28315 adds up only the loose feet of a body and leaves such joints out, so it is too strict there: a fault its maker has confirmed."""
    c = r.c; st = r.first['st']; slid = (r.fell >= 0) & (r.shoved | (r.why.astype(str) == 'slides away'))
    j = np.flatnonzero(~c.earth & ~c.basal & ~c.loose & ~c.lean & ~c.bearing & ((c.jt == 1) | (c.lim[:, 2] > 0) | (c.lim[:, 3] >= 10))); j = j[st[c.ja[j]] != st[c.jb[j]]]; big = 1 << 30; out = np.zeros(c.nb, bool); at = np.where(slid, r.fell, big)
    body = np.full(st.max()+1, big); np.minimum.at(body, st, at); went = np.where(r.when[j] >= 0, r.when[j], big)
    for me in (c.ja, c.jb): t = body[st[me[j]]]; out |= slid & np.isin(st, st[me[j]][(t < big) & (went >= t)])
    return out


def names(r, q):
    """What a cure must hold: the joints and blocks where each spot began."""
    c = r.c; ids = [p['id'] for p in c.pieces]; b = np.flatnonzero(q['root']); j = np.flatnonzero((r.when >= 0) & (q['root'][c.jb] | (~c.earth & q['root'][c.ja])) & (r.when <= np.maximum(q['hurt'][c.jb], 0)) | q['ov']); return dict(b={(ids[c.pc[i]], *c.pos[i].round(1)) for i in b}, j={jkey(c, ids, i) for i in j})


def story(r):
    """In what order it went: before and after each rest, and before and after the largest single round."""
    c = r.c; f = r.fell[(r.fell >= 0) & ~c.held]; out = []
    if not len(f): return out
    calm = [t for t in sorted(set(r.calm)) if (f >= t).any()]; ends = [0]+calm+[1 << 30]
    out.append('In order: '+'; '.join(f"{'from the start' if i == 0 else f'{gust(r).lower()}, after all had come to rest by round {a}'} {int(((f >= a) & (f < b)).sum())} blocks" for i, (a, b) in enumerate(zip(ends, ends[1:]))))
    n = np.bincount(f); t = int(n.argmax()); g = collections.Counter(group(c.pieces[c.pc[b]]['id']) for b in np.flatnonzero((r.fell == t) & ~c.held)); first = {}
    if n[t] >= 100: out.append(f'Largest single round: {t}, {n[t]} blocks at once, mostly {dict(g.most_common(4))}. Before it {int((f < t).sum())} blocks fell, from then on {int((f >= t).sum())}')
    return out


KNOWN = []      # what core.py is known to read wrong, a line each, for the head of the table


def gust(r): return 'IN A GUST' if r.nwind else 'UNDER A CROWD ON ONE SIDE'      # core.py looks at both in one place


def open_(r):
    """Is it an answer at all, and what does core.py say of the feet that lift in a gust? Without `verdict` a zero proves nothing."""
    c = r.c; of = lambda b: c.pieces[c.pc[b]]['id']; skid = np.flatnonzero(r.skids.any(0)); by = collections.Counter(group(of(c.jb[j])) for j in skid)
    L = [] if r.verdict else ['NO VERDICT, so neither a zero nor the number is an answer: '+', '.join(w for w, x in ((getattr(r, 'ended', '') or 'cut off at the limit on rounds', r.stopped), (f'{len(r.norest)} buildings whose feet find no rest', r.norest), (f'{len(r.sunk)} feet sunk into what they stood on', r.sunk), ('a gust sum of the last look has no end', r.gusts_last_[0] != r.gusts_last_[1])) if x)]
    L += [f'   no rest: {n}, in {"; ".join(w[:6])}' for n, w in list(r.norest.items())[:20]]+[f'   sunk: {of(c.jb[j])} by {1000*x[0]:.0f} mm, in {x[1]}' for j, x in sorted(r.sunk.items(), key=lambda q: -q[1][0])[:20]]
    gone = strikes.torn(r, r.when, r.how, r.broke_at, WHY, os.devnull, strikes.district())
    if gone: L.append(f"   BROKE THOUGH BOTH SIDES STAND: {sum(int(q[3]) for q in gone)} joints of {len(gone)} pairs, the load found another way. {sum(q[3] == q[4] for q in gone)} pairs have no joint left. WHERE NOTHING FELL THIS IS: STANDS, BUT WEAK. Joints by district: {strikes.by_district(gone, lambda q: int(q[3]))}. Hardest: {'; '.join(f'{q[1]} on {q[2]} {q[7]}%, {q[6]}, round {q[5]}' for q in gone[:6])}")
    top = strikes.hard(r, WHY, os.devnull, strikes.district())
    if top: L.append(f"   OVER 85% IN THE FIRST SUM, while all still stood: {len(top)} pieces. By district: {strikes.by_district(top)}. Red Door, where that is the bar: {'; '.join(f'{q[1]} {q[2]}%' for q in top if q[0] == 'Red Door')[:900] or 'none'}")
    if r.looks: L.append(f"   tries in each gust of the last look, at most {core.GUST_TRIES}: {', '.join(f'{r._load(m)} {n}' for m, (n, _) in sorted(r.looks.items(), key=lambda q: -q[1][0])[:16])}")
    L += [f"   STILL CHANGING in {r._load(m)} after {n} tries: {len(j)} feet, {[of(c.jb[x])+' on '+('rock' if c.earth[x] else of(c.ja[x])) for x in j[:12]]}" for m, (n, j) in sorted((r.looks or {}).items()) if len(j)]
    return ['verdict: True']*bool(r.verdict)+L+[f'Joints that touch and slide {"in a gust or " if (r.mix[:, 1:3] != 0).any() else ""}under a one-sided crowd, feet and dry seams: {len(skid)}'+(', in '+', '.join(f'{n} {k}' for n, k in by.most_common(12)) if len(skid) else '')]


def unsettled(r, file):
    """The feet that never came to rest, a line for each foot and gust: piece, building, x, y, z in the city's own metres, the gust, what it stands on."""
    c = r.c; ids = [p['id'] for p in c.pieces]; rows = [(ids[c.pc[c.jb[j]]], group(ids[c.pc[c.jb[j]]]), *(f'{v:.1f}' for v in c.jp[j]), r._load(m), 'rock' if c.earth[j] else ids[c.pc[c.ja[j]]]) for m, (n, js) in sorted((r.looks or {}).items()) for j in js]
    with open(file, 'w') as f: f.write('\n'.join('\t'.join(x) for x in [('piece', 'building', 'x', 'y', 'z', 'gust', 'on')]+rows)+'\n')
    return rows


def whole(sel, opt):
    """A part cut out without something it leans on is no result: the run says which piece is missing and stops before it begins."""
    import pushes; miss = pushes.missing(sel)
    if miss: print(f'LEANED ON BUT NOT IN THE TEST: {len(miss)} {miss[:6]}')
    if miss and opt.get('open') != '1': sys.exit('NO RESULT, no table written: take the missing pieces into parts= as well. open=1 goes on all the same, for a look only')


def ceiling(most):
    """The run ends itself, and says where, before it takes the machine from everybody else. Looks at what it holds now, also while the city is read."""
    import threading, traceback; main_ = threading.main_thread().ident

    def look():
        t = ''
        while True:
            time.sleep(.2); g = holds()
            if g > most:
                f = [q for q in traceback.extract_stack(sys._current_frames()[main_]) if os.path.basename(q.filename) in ('core.py', 'teststand.py', 'wind.py', 'keep.c', 'fastcore.py', 'lines.py', 'causes.py')]
                print(f"STOPPED ITSELF at {g:.1f} GB, over the {most:g} GB it may take (most=): no result. It was in "+' < '.join(f'{os.path.basename(q.filename)}:{q.lineno} {q.name}' for q in f[::-1][:5]), file=sys.__stderr__, flush=True); os._exit(4)
    threading.Thread(target=look, daemon=True).start()


def holds():
    """GB that this process holds now."""
    return int(subprocess.run(['ps', '-o', 'rss=', '-p', str(os.getpid())], capture_output=True, text=True).stdout or 0)/2**20


LANES = []      # the last commit of each lane in the drawing, if versions.json says
BRIDGES = r'(line|rail|arch|high|spur|cross|low)\b'      # what city/bridges.py draws. The stairs have a maker of their own too


def clamps(f, name):
    """Pins that hold like clamps, from the join's list for this drawing (pins=FILE): each makes the city stand better than it should, so they belong at the head."""
    t = open(f).read() if f and os.path.exists(f) else ''; m = re.search(r'^pins that hold like clamps: (\d+), (.*?); \{(.*?)\}', t, re.M)
    if not m or f'city {name} ' not in t: return [f'  PINS THAT HOLD LIKE CLAMPS: not counted for drawing {name}, so the number may be too kind']
    if m[1] == '0': return ['  Pins that hold like clamps: 0']
    out = [f"  TOO KIND AT {m[1]} CLAMPS ({m[2]}): {m[3]}. By the owner of the drawing; [name] is who else has a part in it. All of them, from {os.path.basename(f)} of the join:"]
    for o, body in re.findall(r'^(\w+): \d+\n((?:   .*\n?)+)', t[m.end():], re.M): out += [f'     {o}:']+['     '+x for x in body.rstrip().split('\n')]
    return out


def owners(PC):
    """Piece as the tester names it -> (who draws it, building)."""
    by = {q['id']: q for q in PC}

    def of(i):
        i = i.split('~')[0]
        while i and i not in by: j = re.sub(r'^(bolt|peg|grout|stub)\.', '', i); i = j if j != i else i.rpartition('.')[0]
        if not i: return '?', '?'
        q = by[i]; g = q['g']; o = q.get('own', 'skeleton'); return 'stairs' if g.startswith('rise') else 'bridges' if o == 'skeleton' and re.match(BRIDGES, g) else o, group(i)
    return of


def since(L, old, fallen, drawn):
    """What became of each cause since the run before. Two causes are the same if a piece begins both."""
    at = {}; gone = []; used = set()
    for k, s in enumerate(old): [at.setdefault(i, k) for i in s['first']]
    for s in L:
        k = collections.Counter(at[i] for i in s['first'] if i in at).most_common(1)
        if not k: s['since'] = 'new'; continue
        k = k[0][0]; o = old[k]; used |= {at[i] for i in s['first'] if i in at}; s['was'] = dict(load=o['load'], blocks=o['blocks']); s['since'] = 'worse' if s['load'] > 1.02*o['load'] else 'better' if s['load'] < o['load']/1.02 else 'same'
    for k, o in enumerate(old):
        if k not in used: here = [i for i in o['first'] if i in drawn]; gone.append(dict(o, now='no longer drawn' if not here else 'falls now with another cause' if any(i in fallen for i in here) else 'holds'))
    return gone


def write(path, head, L, gone, of, weak=()):
    G = collections.defaultdict(list); N = collections.Counter(s.get('since') for s in L)
    for s in L: a = of(s['pair'][0]); b = of(s['pair'][1]) if s['pair'][1] else a; s['owner'], s['building'] = a; s['seam'] = None if a[1] == b[1] else [f'{a[0]}: {a[1]}', f'{b[0]}: {b[1]}']; G[a].append(s)
    seam = [s for s in L if s['seam']]; two = [s for s in seam if s['seam'][0].split(':')[0] != s['seam'][1].split(':')[0]]; T = collections.defaultdict(lambda: [0, 0])
    for s in L: T[s['owner']][0] += s['blocks']; T[s['owner']][1] += 1
    over = [s for s in L if s['line'] and s['line'][0] >= 1]; peak = [s for s in L if s['line'] and s['line'][0] < 1]
    with open(path, 'w') as f:
        w = lambda *a: print(*a, file=f); w(head); [w(x) for x in LANES+LEAN]; w('  '.join(f'{k}: {v[0]} blocks from {v[1]} causes.' for k, v in sorted(T.items(), key=lambda q: -q[1][0]))); w(f"Seams between two buildings: {len(seam)} causes, {sum(s['blocks'] for s in seam)} blocks. Of these between two owners: {len(two)}, {sum(s['blocks'] for s in two)} blocks.")
        held = [s for s in L if s.get('bearing')]; w(f"Slides away although a pin or bolt held it: {len(held)} causes, {sum(s['blocks'] for s in held)} blocks. Not too weak: core.py {core_at()[:8]} leaves such joints out when it judges sliding. {BEARING[0].upper()+BEARING[1:]}.")
        if gone is not None: w(f"Since the run before: {len(gone)} gone, {N['better']} better, {N['worse']} worse, {N['same']} the same, {N['new']} new.")
        w(f"Whole lines (lines.py): {len(over)} causes, {sum(s['blocks'] for s in over)} blocks, have a line over 100% and are real; {len(peak)}, {sum(s['blocks'] for s in peak)} blocks, only a peak in one place: look before you strengthen; {len(L)-len(over)-len(peak)} not judged. A low line does not say that the piece stands. Where piers stand by themselves, up to 20% over 100 may be no more than uneven sharing: do not thicken for that.")
        w('\nA cause is only what fell, or whose joint tore, before anything from elsewhere had fallen on it. "Past its limit first" is the round in which it was first past its limit, "fell in" the round in which the first of it came down. MAY COME FROM THE JOLT: it only went after round 3 while others were falling, and core.py then shakes every joint of the city, touched or not. Do not repair a drawing because of such a line alone.'); w('\nblocks brought down, itself among them | load over breaking, 100: it holds nothing | past its limit first, in round | fell in round | since the run before | own or seam | hardest whole line | slides, but a pin held it | worst joint or piece | x,y,z | what else comes down with it\n')
        def line(s): was = s.get('was'); w(f"  {s['blocks']:5} | x{s['load']:<6} | {s['round']:3} | {s['went']:3} | {s.get('since', '-') + (f' (x{was['load']}, {was['blocks']} blocks)' if was and s['since'] != 'same' else ''):26} | {'seam' if s['seam'] else 'own ':4} | {lines.say(s['line']):34} | {BEARING if s.get('bearing') else '-':33} | {s['why']}{' [MAY COME FROM THE JOLT]' if s.get('jolt') else ''} | {','.join(str(int(x)) for x in s['at'])} | {', '.join(f'{a} {n}' for a, n in s['others'] if a != s['building'])}")
        for (o, b), v in sorted(G.items(), key=lambda q: (-T[q[0][0]][0], q[0][0], -sum(s['blocks'] for s in q[1]))): w(f"\n{o}: {b}, {sum(s['blocks'] for s in v)} blocks from {len(v)} causes"); [line(s) for s in v]
        w('\n\nSEAMS, the worst first'); [w(f"  {s['blocks']:5} | x{s['load']:<6} | {' / '.join(s['seam'])} | {s['why']}") for s in seam]
        if weak: w('\n\nWEAK, BUT NOT WHAT BROUGHT IT DOWN: past its limit in the first sum, yet it stood until something from elsewhere fell on it\n\nload over breaking | hit in round | by | fell in round | what gave way | piece, how many with it | x,y,z'); [w(f"  x{s['load']:<6} | {s['hit']:3} | {s['by']} | {s['went']:3} | {s['how']} | {of(s['piece'])[0]}: {s['piece']}, {s['pieces']} | {','.join(str(int(x)) for x in s['at'])}") for s in weak]
        if gone: w('\n\nGONE since the run before'); [w(f"  {s['blocks']:5} | x{s['load']:<6} | {s['now']} | {s['why']}") for s in gone]
    return len(seam), len(two)


def main():
    opt = dict(a.split('=', 1) for a in sys.argv[3:]); where, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(out, exist_ok=True); [os.remove(x) for x in [out+'/stop'] if os.path.exists(x)]; os.environ.setdefault('COLLAPSE', os.path.dirname(HERE)+'/collapse'); os.chdir(where); sys.path.insert(0, where); sys.argv = ['teststand.py']; import teststand as T; fastcore.lighter(T); ceiling(float(opt.get('most', 16)))
    if opt.get('diag'):
        if opt['diag'] not in ('++', '+-', '-+', '--'): sys.exit('diag= is ++, +-, -+ or --, the signs of x and z')
        Watch.diag = opt['diag']
    if opt.get('tries'): core.GUST_TRIES = int(opt['tries'])
    if opt.get('fine') == '1': os.environ['FINE'] = '1'
    if os.path.exists(where+'/../versions.json'): v = json.load(open(where+'/../versions.json')).get('lanes') or {}; LANES[:] = [f'  {k}: {x}' for k, x in (v.items() if isinstance(v, dict) else enumerate(v))]
    of = owners(T.PC); old = None; how = dict(fine=os.environ.get('FINE', '0'), wind=os.environ.get('WIND', '1'), load=os.environ.get('LOAD', '1'), parts=opt.get('parts', 'all'), front=os.environ.get('FRONT', '1'), **(dict(diag=opt['diag']) if opt.get('diag') else {}))
    if os.path.exists(out+'/layer1.json'): shutil.copy(out+'/layer1.json', out+'/before.json'); old = json.load(open(out+'/before.json'))
    if old and old.get('how') != how: print(f"the run before had other settings ({old.get('how')}), so nothing is compared with it: use one OUT for each"); old = None
    sel = T.PC if opt.get('parts', 'all') == 'all' else T.pick(opt['parts']); whole(sel, opt); held = dict(b=set(), j=set())
    if opt.get('hold'):
        few = tuple(opt['hold'].split(',')); sel = [dict(p, anchor=True) if p['id'].startswith(few) else p for p in sel]; print('  HELD BY HAND, NO VERDICT:', sum(p['id'].startswith(few) for p in sel), 'pieces', few)
    for n in range(1, int(opt.get('layers', 1))+1):
        t = time.time(); Watch.cure = held if n > 1 else None; Watch.out = out if n == 1 else None; Watch.most_down = int(opt.get('stop', 1500)); text = io.StringIO()
        Watch.last_run = None
        try:
            with contextlib.redirect_stdout(text): res = T.run('all', sel=sel, name='all')
        except SystemExit:      # teststand.py gives no count for a run that was cut off, and rightly. Only one that was ended early on purpose gets its table, as NO VERDICT
            r = Watch.last_run
            if r is None or not (r.stopped and r.ended): raise
            s = r.summary(); res = dict(fell=s['fell'], of=s['of'], rounds=s['rounds'], fallen=sorted({r.c.pieces[r.c.pc[b]]['id'] for b in np.flatnonzero((r.fell >= 0) & ~r.c.held)}), errors=len(r.c.err), onair=[])
        CLAMPS = clamps(opt.get('pins'), json.load(open(where+'/../versions.json')).get('id')) if os.path.exists(where+'/../versions.json') else []      # as late as possible: the join counts them on the finished city
        r = Watch.last_run; c = r.c; took = time.time()-t; q = study(r); L = table(r, q); LEAN[:] = CLAMPS[:1]+['  '+x for x in open_(r)+KNOWN+[slide.write(r, out)]+story(r)+leaning.say(r, [p['id'] for p in c.pieces], lambda i: of(i)[0])]; print(*LEAN, sep='\n'); gone = since(L, old['spots'], set(res['fallen']), {p['id'] for p in c.pieces}) if n == 1 and old else None
        head = (f"HELD BY HAND, NO VERDICT ({opt['hold']}). " if opt.get('hold') else '')+f"{time.strftime('%Y-%m-%d %H:%M')}: {res['fell']} of {res['of']} blocks fall in {res['rounds']} rounds, from {len(L)} causes. {'Small blocks' if os.environ.get('FINE') == '1' else 'Blocks as drawn'}, load x{os.environ.get('LOAD', '1')}, wind x{os.environ.get('WIND', '1')}, parts: {opt.get('parts', 'all')}{', with full and with empty streets (decks only: houses count as full)' if not opt.get('diag') and os.environ.get('WIND', '1') != '0' else ''}{COREAT}. Drawing {json.load(open(where+'/../versions.json')).get('id') if os.path.exists(where+'/../versions.json') else 'not named'}"+('' if n == 1 else f'. All causes of the {n-1} runs before made unbreakable'); seams = write(f"{out}/{'first-causes' if n == 1 else f'layer{n}'}.txt", head, L, gone, of, withstood(r)); open(f"{out}/{'first-causes' if n == 1 else f'layer{n}'}.txt", 'a').write('\n'+'\n'.join(CLAMPS)+'\n'); json.dump(dict(how=how, fell=res['fell'], of=res['of'], rounds=res['rounds'], finished=not r.stopped, spots=L, weak=withstood(r), fallen=res['fallen'], errors=[*c.err], onair=res.get('onair')), open(f'{out}/layer{n}.json', 'w'), default=str)
        unsettled(r, f"{out}/unsettled{'' if n == 1 else n}.tsv"); strikes.torn(r, r.when, r.how, r.broke_at, WHY, f"{out}/torn{'' if n == 1 else n}.tsv", strikes.district()); strikes.hard(r, WHY, f"{out}/first85{'' if n == 1 else n}.tsv", strikes.district()); strikes.write(r, r.rubble, r.rubble_at, f"{out}/strikes{'' if n == 1 else n}.tsv", lambda i: group(re.sub(r'^pad\.', '', i))); pushes.keep(r, r.gov, WHY, f"{out}/{'pushes' if n == 1 else f'pushes{n}'}.npz")
        np.savez_compressed(f'{out}/layer{n}.npz', fell=r.fell, why=r.why.astype(str), pos=c.pos, piece=np.array([p['id'] for p in c.pieces])[c.pc], **q); print(text.getvalue()[:3000])
        print(f"== layer {n}: {res['fell']} of {res['of']} blocks fall in {res['rounds']} rounds, {'finished' if not r.stopped else 'NOT FINISHED, NO VERDICT'}, from {len(L)} spots, {seams[0]} of them seams, {seams[1]} between two owners"+(f"; {len(gone)} gone since the run before" if gone is not None else '')+f"; {took:.0f} s and {time.time()-t-took:.0f} s to sort", flush=True)
        for s in L[:40]: print(f"{s['blocks']:6} blocks {s['pieces']:5} pieces  past its limit in round {s['round']}, fell in {s['went']:3} {s['group']:18} {s['load']:7.2f}  {s['why'][:90]}  at {s['at']}  others {s['others'][:3]}")
        k = names(r, q); held = dict(b=held['b'] | k['b'], j=held['j'] | k['j'])
        if not r.verdict: sys.exit(3)      # no answer: nothing is built on it
        if not res['fell']: break


def check():
    """A mast falls on a table beside it. The table was past its limit in the first sum, by a figure put in by hand, but stood until it was hit: it must come out as a victim, and the mast as the one cause."""
    import copy, both; hung = [q for q in both.own_() if q[0] == 'hung (strong)'][0][1]; bad = 0
    for rest in (False, True):      # the same with a rest of the city between the two
        d = copy.deepcopy(hung); d['wind'] = 1; d['pieces'], d['joints'] = [p for p in d['pieces'] if p['id'] == 'rock'], []
        d['pieces'] += [dict(id='mast.pad', kind='foundation', foot=[100, 0, 0], size=[8, 2, 8], group='mast', anchor=True), dict(id='mast', kind='column', foot=[100, 2, 0], size=[1.2, 24, 1.2], group='mast'), dict(id='mast.top', kind='foundation', foot=[100, 26, 0], size=[4, 2, 4], group='mast', weight=300)]
        for k, x in enumerate((-12, 12)): d['pieces'] += [dict(id=f'table{k}.a', kind='column', foot=[100+x-3, 0, 0], size=[.4, 3, .4], group='table', anchor=True), dict(id=f'table{k}.b', kind='column', foot=[100+x+3, 0, 0], size=[.4, 3, .4], group='table', anchor=True), dict(id=f'table{k}.top', kind='slab', foot=[100+x, 3, 0], size=[8, .2, 3], group='table')]
        r = Watch(core.City(d, log=both.quiet), log=both.quiet); r.go(); ids = np.array([p['id'] for p in r.c.pieces])[r.c.pc]; t = np.char.startswith(ids, 'table') & (r.fell > 0); r.first['cut'][t] = 1.13
        if rest and t.any(): r.calm = [int(r.fell[np.char.startswith(ids, 'mast') & (r.fell >= 0)].max(initial=0))]; r.struck[:] = 1 << 30
        L = table(r, study(r)); own = [s['pair'][0] for s in L if s['load'] == 1.13 and not s['late']]; ok = t.any() and not own; bad += not ok
        print(f"{'with a rest between' if rest else 'hit by the mast'}: {int(t.sum())} table blocks fall, {len(L)} causes: {[(s['why'], s['blocks']) for s in L]}", '' if ok else '  WRONG: a victim is called a cause' if t.any() else '  WRONG: nothing fell on the table, so this checks nothing')
        if not rest: rows = strikes.write(r, r.rubble, r.rubble_at, os.devnull, group); hit = {q[4] for q in rows if q[2] == 'mast' and int(q[8])}; gone = {i.split('.')[0] for i in ids[t]}; none = strikes.write(r, [], [], os.devnull, group); ok = bool(gone) and hit == gone and {q[1] for q in rows} == {'topples'} and not none; bad += not ok; print(f'which building came down on which: {[(q[1], q[2], q[4], q[8], q[9]) for q in rows]}', '' if ok else '  WRONG')
        if not rest:      # a joint that broke while both its sides stand must be told, a sound one and one whose sides fell must not
            tab, dn = np.char.startswith(ids[r.c.jb], 'table') & ~r.c.earth, (r.fell[r.c.jb] >= 0) | (r.fell[r.c.ja] >= 0); st, lost = np.flatnonzero(tab & ~dn), np.flatnonzero(tab & dn); had = strikes.torn(r, r.when, r.how, r.broke_at, WHY, os.devnull)
            for j in (st[0], lost[0]): r.broke[j], r.when[j], r.how[j], r.broke_at[j] = True, 2, 1, 1.4
            now = strikes.torn(r, r.when, r.how, r.broke_at, WHY, os.devnull); ok = not had and [(q[1], q[7]) for q in now] == [(ids[r.c.jb[st[0]]], '140')]; bad += not ok; print(f'two joints broken by hand, one of them on {ids[r.c.jb[lost[0]]]}, which fell: before {had}, then {now}', '' if ok else '  WRONG')
            for j in (st[0], lost[0]): r.broke[j], r.when[j] = False, -1
    # a table that has lost its loose feet at once, and stood on until the mast hit it: weak, but not the cause. Streets of needles under a falling bridge were blamed for it on 22 December
    d = copy.deepcopy(hung); d['wind'] = 1; d['pieces'], d['joints'] = [p for p in d['pieces'] if p['id'] == 'rock'], []
    d['pieces'] += [dict(id='mast.pad', kind='foundation', foot=[100, 0, 0], size=[8, 2, 8], group='mast', anchor=True), dict(id='mast', kind='column', foot=[100, 2, 0], size=[1.2, 24, 1.2], group='mast'), dict(id='mast.top', kind='foundation', foot=[100, 26, 0], size=[4, 2, 4], group='mast', weight=300)]
    for k, x in enumerate((-12, 12)): d['pieces'] += [dict(id=f'table{k}.a', kind='column', foot=[100+x-3, 0, 0], size=[.4, 3, .4], group='table', anchor=True), dict(id=f'table{k}.b', kind='column', foot=[100+x+3, 0, 0], size=[.4, 3, .4], group='table', anchor=True), dict(id=f'table{k}.top', kind='slab', foot=[100+x, 3, 0], size=[8, .2, 3], group='table')]
    r = Watch(core.City(d, log=both.quiet), log=both.quiet); r.go(); ids = np.array([p['id'] for p in r.c.pieces])[r.c.pc]; t = np.char.startswith(ids, 'table') & (r.fell > 0); r.first['tip'][t] = 1.26; r.tips[t] = 0
    L = table(r, study(r)); weak = withstood(r); ok = t.any() and [s['pair'][0].split('.')[0] for s in L] == ['mast'] and L[0]['blocks'] == int((r.fell >= 0).sum()) and bool(weak) and all(s['by'].startswith('mast') and s['hit'] < s['went'] for s in weak); bad += not ok
    print(f"a table without its loose feet, hit by the mast: {[(s['why'], s['blocks'], s['round'], s['went']) for s in L]}; weak: {[(s['piece'], s['load'], s['by'], s['hit'], s['went']) for s in weak]}", '' if ok else '  WRONG')
    k = np.flatnonzero(t[r.c.jb] & ~r.c.earth)[:1]; r.first['use'][k] = 2.; r.when[k] = 0; L = table(r, study(r)); ok = sorted(s['pair'][0].split('.')[0][:5] for s in L) == ['mast', 'table']; bad += not ok; print(f"the same, but a joint of the table had torn before the hit: {[(s['why'], s['blocks'], s['round'], s['went']) for s in L]}", '' if ok else '  WRONG')
    g = np.array([p['id'] for p in r.c.pieces])[r.c.pc]; r.fell[np.char.startswith(g, 'mast') & (r.fell >= 0)] += 9; r.calm = []; L = {s['pair'][0].split('.')[0][:5]: s['jolt'] for s in table(r, study(r))}; ok = L.get('mast') is True and L.get('table') is False; bad += not ok; print(f'the mast falls nine rounds later, while the table lies: may it come from the jolt? {L}', '' if ok else '  WRONG')
    # legs that slide in a storm: an answer as it is, none if the search for rest is cut short, none if a foot may not sink at all
    legs = {q[0]: q[1:] for q in both.feet_()}; deep = core.SUNK
    for what, seed, kind, sunk, want in (('as it is', 175, Watch, deep, ''), ('one try only', 175, Watch, deep, 'no rest: '), ('every lifted foot counts as sunk', 178, Watch, -9., 'sunk: ')):
        d, k = legs[f'random legs {seed}']; core.SUNK = sunk; c, k2 = both.made(core.City, d, k); tries = core.GUST_TRIES; core.GUST_TRIES = 1 if what == 'one try only' else tries; r = kind(c, log=both.quiet, **k2); r.go(); core.GUST_TRIES = tries; L = open_(r); rows = unsettled(r, os.devnull); core.SUNK = deep; ok = bool(rows) == (what == 'one try only') and r.verdict == (not want) and (any(want in x for x in L[1:]) and L[0].startswith('NO VERDICT') if want else 'NO VERDICT' not in L[0] and r.skids.any()) and any('STILL CHANGING' in x for x in L) == (what == 'one try only'); bad += not ok; print(f'legs in a storm, {what}: {" | ".join(L)[:260]}', '' if ok else '  WRONG')
    # over the corner: four legs under a heavy block. The same push, turned by 45 degrees, lands on one leg instead of two, so its corner leg must be pressed harder, by about the square root of two
    d = copy.deepcopy(hung); d['wind'] = 3; d['pieces'], d['joints'] = [p for p in d['pieces'] if p['id'] == 'rock'], []; d['pieces'] += [dict(id=f'leg{x}{z}', kind='column', foot=[x*4, 0, z*4], size=[1.4, 16, 1.4], group='t', anchor=True) for x in (-1, 1) for z in (-1, 1)]+[dict(id='top', kind='foundation', foot=[0, 16, 0], size=[10, 9, 10], group='t')]; P = []
    for q in (None, '++'): Watch.diag = q; r = Watch(core.City(copy.deepcopy(d), log=both.quiet), log=both.quiet); r.go(); Watch.diag = None; j = np.flatnonzero(r.c.earth); N = np.einsum('mc,cj->mj', r.mix, r.first['Q'][:, j, 0]); P.append((len(r.mix), float((N-N[0]).max()), r.summary()['fell']))
    ok = P[1][0] == 2 and 1.25 < P[1][1]/P[0][1] < 1.55; bad += not ok; print(f'four legs, wind along the axes and over the corner: loads {P[0][0]} and {P[1][0]}, the hardest pressed leg gains {P[0][1]:.0f} and {P[1][1]:.0f} kN, {P[0][2]} and {P[1][2]} blocks down', '' if ok else '  WRONG')
    # ended early: the same first cause, no verdict, and the lines on disk hold every block that fell
    import tempfile
    d = copy.deepcopy(hung); d['wind'] = 1; d['pieces'], d['joints'] = [p for p in d['pieces'] if p['id'] == 'rock'], []
    d['pieces'] += [dict(id='mast.pad', kind='foundation', foot=[100, 0, 0], size=[8, 2, 8], group='mast', anchor=True), dict(id='mast', kind='column', foot=[100, 2, 0], size=[1.2, 24, 1.2], group='mast'), dict(id='mast.top', kind='foundation', foot=[100, 26, 0], size=[4, 2, 4], group='mast', weight=300)]; seen = []
    for stop in (0, 1):
        with tempfile.TemporaryDirectory() as t:
            Watch.out, Watch.most_down = t, stop; r = Watch(core.City(copy.deepcopy(d), log=both.quiet), log=both.quiet); r.go(); Watch.out, Watch.most_down = None, 0; Q = [json.loads(x) for x in open(t+'/rounds.jsonl')]
        down = {int(b) for b in np.flatnonzero((r.fell >= 0) & ~r.c.held)}; told = [x[0] for q in Q for x in q['fell']]; L = table(r, study(r)); seen.append([s['why'] for s in L][:1]); head = open_(r)[0]
        ok = len(down) > 1 and sorted(told) == sorted(down) and r.stopped == bool(stop) and ('ended itself' in head) == bool(stop) and not (stop and r.verdict) and seen[0] == seen[-1] and seen[0]; bad += not ok; print(f"mast, stop={stop}: {len(down)} blocks down, {len(told)} on disk, {r.rounds} rounds, first cause {seen[-1]}, {head[:170]}", '' if ok else '  WRONG')
    # a flight on one loose foot, pinned at its head: core.py 30b28315 lets it slide away, and the table must say so; without the pins it must not
    d = json.load(open(HERE+'/pinned.json'))
    for has in (True, False):
        q = copy.deepcopy(d); q['joints'] = [dict(j, type='none') if j['type'] == 'pin' and not has else j for j in q['joints']]; r = Watch(core.City(q, log=both.quiet), log=both.quiet); r.go(); L = table(r, study(r)); ok = bool(L) and bool(L[0]['bearing']) == has; bad += not ok
        print(f"a flight with a loose foot, {'pinned at its head' if has else 'its pins gone'}: {[(s['why'], s['blocks'], BEARING if s['bearing'] else '-') for s in L]}", '' if ok else '  NOTHING FELL: core.py may be mended, then take the mark out' if not L else '  WRONG')
    print(bad, 'wrong'); return bad


if __name__ == '__main__': sys.exit(check() > 0) if sys.argv[1:] == ['check'] else main()
