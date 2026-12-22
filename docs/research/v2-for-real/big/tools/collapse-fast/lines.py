"""How hard a whole cut through a wall, column or beam works, whatever size its blocks are. A READOUT: it changes no verdict, and a low line never means "stands".

    python lines.py                             check it against sums by hand, at 6, 3, 2 and 1 m
    python lines.py ALL_FOLDER OUT [fine=1] [parts=all]     every piece of a city that is past its limit at the first loads, with its hardest line: OUT/lines.txt

The tester judges each joint and each block alone, and finds a sharper peak the smaller the blocks are. Here everything that runs through one straight cut is added up over all blocks side by side
and held against the strength of the whole cut: push or pull with bending, the bars yielding (core.both), and shear with twist against 2 MPa, without friction.
The ten traps its attacker named, and what became of them:
 1 A low line only puts a fall in doubt. It is printed beside the tester's figure, never instead of it.
 2 Every drawn piece is read by itself, so a lintel too: level cuts and upright ones.
 3 Forces are added with their signs along one unbroken piece, or one unbroken contact between two. Never across an opening.
 4 One mixture of wind side and crowd side at a time, then the worst.
 5 Push and bending together about the middle of the line. Bending out of the flat face is not spread: four thicknesses, or one block if that is longer (so there the size of the blocks still counts).
 6 A line is at most twice as long as the piece is deep behind it: a load spreads one across for one along. NOT covered: a cut close under a point load still takes that whole length; only the contact itself is held to its own width.
 7 Eleven cuts through each block, both faces among them. A wall with openings above and below it that don't stand over each other is "not judged": its weak path has steps.
 8 First round, so all joints on and nothing softened; each piece's own strength, at a contact the weaker side's. A crossing wall is another piece and adds nothing.
 9 No friction.
10 First loads only. After something has gone this says nothing. Where joints are meant to open, as in a dam, a line reads over 100% at first though nothing falls once they have.
11 Feet that lift in a gust or under a one-sided crowd: read again from the forces core.gusts() finds with those feet off the ground, one gust at a time, and the worse of the two counts. What tips over altogether is left out: that is the tester's own verdict.
12 A wall on a slab or pad thinner than the wall is high: a load from above has spread, a support from below has not. So there the straight pressure is also read over a stretch only twice as long as the thinner of the two, or one block if that is longer: small blocks see more here.
NOT JUDGED, and said so: slabs and floors on columns, footings, shells, brick, stone, rock, pins, rests, bolts, buckling, punching. There the tester's own figure is all there is."""
import ctypes as C, contextlib, io, json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
import numpy as np
KINDS = ('wall', 'column', 'beam', 'retaining'); WHY = {0: '', 1: 'pressed', 2: 'pulled', 3: 'sheared', 4: 'bent', 5: 'bent out of its face'}; PEAK = (1, 2, 3, 4); PIER = ', piers stand by themselves here'; _lib = None; KEEP, LOOSE = .5, 20      # what works less than KEEP in a gust is not kept; past LOOSE it has come loose, and that is for the tester to say


def lib():
    global _lib
    if _lib is None:
        src, so = HERE+'/lines.c', HERE+'/lines.dylib'
        if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(src): subprocess.check_call(['clang', '-O3', '-shared', '-fPIC', '-o', so, src])
        _lib = C.CDLL(so)
    return _lib


def P(a): return a.ctypes.data_as(C.c_void_p)
def F(a): return np.ascontiguousarray(a, 'f8')
def I(a): return np.ascontiguousarray(a, 'i4')


def stepped(c, p):
    """Walls with an opening under them and one over them that don't stand over each other."""
    out = np.zeros(len(p), bool); by = {}
    for j in np.flatnonzero(c.outer & (np.abs(c.jf[:, 0, 1]) > .9) & ~c.earth):
        for i in (c.pc[c.ja[j]], c.pc[c.jb[j]]): by.setdefault(i, []).append(j)
    for k, i in enumerate(p):
        if c.pkind[i] != c.kid['wall'] or i not in by: continue
        S = c.psize[i]; j = np.array(by[i]); e = c.prot[i][:, 0 if S[0] >= S[2] else 2]; x = (c.jp[j]-c.pcen[i])@e; w = np.abs(c.jf[j, 1]@e)*c.w1[j]+np.abs(c.jf[j, 2]@e)*c.w2[j]; top = c.jp[j, 1] > c.pcen[i, 1]; holes = []
        for m in (top, ~top):
            if not m.any(): holes.append([]); continue
            lo, hi = x[m]-w[m]/2, x[m]+w[m]/2; y = np.argsort(lo); lo, hi = lo[y], np.maximum.accumulate(hi[y]); g = np.flatnonzero(lo[1:] > hi[:-1]+.5); holes.append([(hi[q], lo[q+1]) for q in g])
        out[k] = bool(holes[0] and holes[1]) and any(not any(min(a[1], b[1])-max(a[0], b[0]) > .5*min(a[1]-a[0], b[1]-b[0]) for b in holes[1]) for a in holes[0])
    return out


def alone(c):
    """Walls beside an opening: a wall over or under them rests on another wall as well. Each is read by itself."""
    out = np.zeros(len(c.pieces), bool); wall = c.pkind == c.kid['wall']; by = {}
    for j in np.flatnonzero(c.outer & (np.abs(c.jf[:, 0, 1]) > .9) & ~c.earth):
        a, b = c.pc[c.ja[j]], c.pc[c.jb[j]]
        if wall[a] and wall[b]: by.setdefault((a, c.jp[j, 1] > c.pcen[a, 1]), set()).add(b); by.setdefault((b, c.jp[j, 1] > c.pcen[b, 1]), set()).add(a)
    for v in by.values():
        if len(v) > 1: out[list(v)] = True
    return out


def runs(rows, tag, c, mix, Q, a, b, q, E, x, w, m, deep, press=False):
    """One unbroken contact: the lines along it, none longer than twice the depth behind."""
    lo, hi = (x[m]-w[m]/2).min(), (x[m]+w[m]/2).max(); full = hi-lo; reach = max(min(full, 2*deep), w[m].max())
    starts = [None] if reach >= full-1e-6 else [t for t in np.unique((x[m]-w[m]/2).round(3)) if t+reach <= hi+w[m].max()/2]
    for t in starts:
        z = np.ones(len(q), bool) if t is None else (x[m] >= t-1e-6) & (x[m] <= t+reach+1e-6); i = q[z]
        if not len(i): continue
        A = c.area[i].sum(); mid = (c.jp[i]*c.area[i, None]).sum(0)/A; X = np.einsum('mc,cjk->mjk', mix, Q[:, i]); v = np.einsum('mjk,jkx->mjx', X[..., :3], c.jf[i]); o = np.einsum('mjk,jkx->mjx', X[..., 3:], c.jf[i]); sg = np.where(a[i] == a[q[0]], 1, -1)[None, :, None]; V = (sg*v).sum(1); T = (sg*(o+np.cross((c.jp[i]-mid)[None], v))).sum(1)
        W = [(x[y, z]+w[y, z]/2).max()-(x[y, z]-w[y, z]/2).min() for y in (0, 1)]; lim = (c.lim[i, :4]*c.area[i, None]).sum(0)/A*np.array([*[A/(W[0]*W[1])]*3, 1]); one = 0 if press else 1; rows.append(np.stack([np.maximum(X[..., 0].sum(1), -1e99 if one else 0), one*np.hypot(V@E[1], V@E[2]), one*(T@E[0]), one*(T@E[1]), one*(T@E[2]), *[np.full(len(mix), y) for y in (*W, *lim)]], 1)); tag.append((a[q[0]], b[q[0]], mid))


def read(core, r, Q, f, mix=None, tag_=''):
    """r: a run of core.py; Q, f: forces in joints and on blocks at the first loads. -> (figure a piece, -1: not judged; what of; cut axis, x, y, z, length; {pair of pieces: hardest line where they meet})"""
    c = r.c; Q, f = F(Q), F(f); mix = F(r.mix if mix is None else mix); L = lib(); drawn = np.isin(c.pkind, [c.kid[k] for k in KINDS]); tough = np.isin(c.mname, list(core.DUCTILE)); n = np.bincount(c.pc, minlength=len(c.pieces)); first = np.concatenate([[0], np.cumsum(n)[:-1]]); p = np.flatnonzero(drawn & tough & (n > 0)); d = np.rint(np.asarray(c.psize)[p]/2/c.half[first[p]]).astype(int); ok = d.prod(1) == n[p]; p, d = p[ok], d[ok]
    out = np.zeros((len(p), 8)); L.lines(len(p), P(I(first[p])), P(I(d)), P(F(c.pmat[p][:, [1, 2, 3, 4]])), P(F(c.pos)), P(F(c.rot.reshape(-1, 9))), P(F(c.half)), mix.shape[1], len(mix), P(mix), C.c_long(c.nb), P(f), P(c.adj0), P(c.adj), P(c.adjs), C.c_long(c.nj), P(Q), P(F(c.jf.reshape(-1, 9))), P(F(c.arm_a)), P(F(c.arm_b)), P(c.w12), P(out))
    use = np.full(len(c.pieces), -1.); why = np.zeros(len(use), int); at = np.zeros((len(use), 5)); use[p], why[p], at[p] = out[:, 0], out[:, 1], out[:, 2:7]; use[p[stepped(c, p)]] = -1; pairs = {}
    pier = alone(c); why = np.array([WHY[int(k)]+tag_+PIER*bool(i and u < 1.3) for k, i, u in zip(why, pier, use)], object)
    # where one drawn piece is cast to the next: all joints side by side in one plane
    good = drawn | (tough & np.isin(c.pkind, [c.kid[k] for k in ('foundation', 'slab')])); a, b = c.pc[c.ja], c.pc[c.jb]; j = np.flatnonzero((c.jt == 0) & c.outer & ~c.earth & ~c.lean & ~c.cab & ~c.bearing & ~c.isground[c.ja] & ~c.isground[c.jb] & tough[a] & tough[b] & good[a] & good[b] & (drawn[a] | drawn[b])); rows, tag = [], []
    if not len(j): return use, why, at, pairs
    e = c.jf[j, 0]; e = e*np.where(e[np.arange(len(j)), np.abs(e).argmax(1)] < 0, -1, 1)[:, None]; key = np.concatenate([np.sort(np.stack([a[j], b[j]], 1), 1), np.round(e*50), np.round((c.jp[j]*e).sum(1)*20)[:, None]], 1).astype('i8'); g = np.unique(key, axis=0, return_inverse=True)[1].ravel(); o = np.argsort(g, kind='stable')
    for k in np.split(o, np.flatnonzero(np.diff(g[o]))+1):
        q = j[k]; E = c.jf[q[0]]; deep = min(np.abs(c.prot[i].T@E[0])@c.psize[i] for i in (a[q[0]], b[q[0]]) if drawn[i]); w = np.stack([np.abs(c.jf[q, 1]@E[m])*c.w1[q]+np.abs(c.jf[q, 2]@E[m])*c.w2[q] for m in (1, 2)]); x = np.stack([c.jp[q]@E[1], c.jp[q]@E[2]]); lo, hi = x-w/2, x+w/2; m = int(np.ptp(np.stack([lo[1], hi[1]])) > np.ptp(np.stack([lo[0], hi[0]])))
        y = np.argsort(lo[m]); run = np.zeros(len(q), int); run[y[1:]] = np.cumsum(lo[m][y][1:] > np.maximum.accumulate(hi[m][y])[:-1]+.05)
        for u in range(run.max()+1): 
            z = run == u; runs(rows, tag, c, mix, Q, a, b, q[z], E, x[:, z], w[:, z], m, deep); thin = min(np.abs(c.prot[i].T@E[0])@c.psize[i] for i in (a[q[0]], b[q[0]]))
            if thin < deep: runs(rows, tag, c, mix, Q, a, b, q[z], E, x[:, z], w[:, z], m, thin, True)
    R = F(np.concatenate(rows)); u = np.zeros((len(R), 2)); L.line_many(C.c_long(len(R)), P(R), P(u)); u = u.reshape(len(tag), len(mix), 2)
    for k, (x, y, mid) in enumerate(tag):
        m = u[k, :, 0].argmax(); v = (float(u[k, m, 0]), WHY[int(u[k, m, 1])]+' where they meet'+tag_+PIER*bool((pier[x] or pier[y]) and u[k, m, 0] < 1.3), mid.round(1).tolist()); t = (min(x, y), max(x, y))
        if t not in pairs or pairs[t][0] < v[0]: pairs[t] = v
    return use, why, at, pairs


def line_of(got, ids, pair):
    """The hardest line that has to do with one piece, or with a joint between two: (figure, words), or None: not judged."""
    use, why, at, pairs = got; k = [ids[i] for i in pair if i in ids]; t = tuple(sorted(k)); all_ = [(float(use[i]), why[i]) for i in k if use[i] >= 0]
    if len(k) == 2 and t in pairs: all_.append(pairs[t][:2])
    return max(all_, default=None)


def watch(core, BASE):
    """A run that keeps what the lines need: the first loads, and every gust that lifts a foot while the city is whole. .lines() reads both."""
    class Run(BASE):
        f0 = None; gust = None

        def limits(self, dyn):
            out = super().limits(dyn)
            if self.f0 is None: self.f0 = self.f.copy(); self.Q_ = self.Q.copy(); self.gust = []; super().gusts(); self.gust_, self.gust = self.gust, None
            return out

        def _inside(self, on, Q, Q0, mix, ex):
            if self.gust is not None: fine = np.bincount(self.c.pc, ~on, len(self.c.pieces)) == 0; got = read(core, self, Q, ex, mix, ', a foot off the ground in a gust'); hit = [(i, got[0][i], got[1][i], got[2][i].copy()) for i in np.flatnonzero((got[0] > KEEP) & (got[0] < LOOSE) & fine)]; self.gust.append((hit, {k: v for k, v in got[3].items() if KEEP < v[0] < LOOSE and fine[k[0]] and fine[k[1]]}))      # only what works hard is kept
            return super()._inside(on, Q, Q0, mix, ex)

        def lines(self):
            use, why, at, pairs = read(core, self, self.Q_, self.f0)
            for hit, more in self.gust_:
                for i, u, y, a in hit:
                    if 0 <= use[i] < u: use[i], why[i], at[i] = u, y, a
                for k, v in more.items():
                    if k not in pairs or pairs[k][0] < v[0]: pairs[k] = v
            return use, why, at, pairs
    return Run


def say(line): return 'not judged' if line is None else f'{100*line[0]:.0f}% {line[1]}'


def city():
    """Every wall, column and beam past its limit at the first loads, by the tester's own figure and by its line."""
    opt = dict(a.split('=', 1) for a in sys.argv[3:]); where, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(out, exist_ok=True); os.environ.setdefault('COLLAPSE', os.path.dirname(HERE)+'/collapse'); sys.path.insert(0, HERE); import fastcore; core = fastcore.use(); os.chdir(where); sys.path.insert(0, where); sys.argv = ['teststand.py']; BASE = core.Run

    class Enough(Exception): pass

    class One(watch(core, BASE)):
        last = None
        def limits(self, dyn): o = super().limits(dyn); self.seen = dict(use=o[0], why=o[1], cut=o[3], cutwhy=o[4]); One.last = self; raise Enough      # the first loads are all it needs
    core.Run = One
    if opt.get('fine') == '1': os.environ['FINE'] = '1'
    import teststand as T; t = time.time()
    try:
        with contextlib.redirect_stdout(io.StringIO()): T.run('all', sel=T.PC if opt.get('parts', 'all') == 'all' else T.pick(opt['parts']), name='all')
    except Enough: pass
    r = One.last; c = r.c; v = r.seen; got = r.lines(); use, why, at, pairs = got; ids = [p['id'] for p in c.pieces]; n = len(ids); own, word = np.zeros(n), np.zeros(n, int); drawn = np.isin(c.pkind, [c.kid[k] for k in KINDS])
    for u, y, i in ((v['cut'], v['cutwhy'], c.pc), (np.where(c.earth, 0, v['use']), v['why'], c.pc[c.ja]), (v['use'], v['why'], c.pc[c.jb])):
        o = np.argsort(u); w = np.zeros(n); q = np.zeros(n, int); w[i[o]], q[i[o]] = u[o], y[o]; m = w > own; own[m], word[m] = w[m], q[m]
    line = use.copy(); how = list(why)
    for (x, y), q in pairs.items():
        for i in (x, y):
            if drawn[i] and use[i] >= 0 and q[0] > line[i]: line[i] = q[0]; how[i] = q[1]
    hot = np.flatnonzero(drawn & (own >= 1)); peak = hot[np.isin(word[hot], PEAK) & (line[hot] >= 0)]; real = int((line[peak] >= 1).sum()); missed = np.flatnonzero(drawn & (line >= 1) & (own < 1))
    with open(out+'/lines.txt', 'w') as f:
        w = lambda *a: print(*a, file=f); w(f"{time.strftime('%Y-%m-%d %H:%M')}: first loads only, {'small blocks' if opt.get('fine') == '1' else 'blocks as drawn'}, {c.nb} blocks, wind x{os.environ.get('WIND', '1')}, load x{os.environ.get('LOAD', '1')}. {int(drawn.sum())} walls, columns and beams; {len(hot)} past the tester's limit, {len(peak)} of them with a line to hold against it: {real} with the line over 100%, {len(peak)-real} under. {len(hot)-len(peak)} not judged. {len(missed)} have a line over 100% though no joint or block is.")
        w('A line under 100% does not say that the piece stands. It says the overload is a peak in one place: look at it before you strengthen.\n\"Piers stand by themselves here\": two walls beside an opening share a push, but each is read alone. Up to 20% over 100 may be no more than uneven sharing: do not thicken for that.\n\ntester | line | piece | x,y,z of the line')
        for i in hot[np.argsort(-line[hot])]: j = i in set(peak); w(f"  {100*own[i]:5.0f}% {core.WHY.get(int(word[i]), '')[:34]:34} | {(f'{100*line[i]:5.0f}% ' + how[i]) if j else 'not judged':34} | {ids[i]} | {','.join(f'{q:.0f}' for q in (at[i, 1:4] if j else c.pcen[i]))}")
        if len(missed): w('\nLine over 100%, no single joint or block is'); [w(f'  {100*own[i]:5.0f}% | {100*line[i]:5.0f}% {how[i]} | {ids[i]}') for i in missed[np.argsort(-line[missed])]]
    print(open(out+'/lines.txt').readline().strip(), f'{time.time()-t:.0f} s')


def check():
    """The attacker's four tests, and the sums by hand. Loads far past the tester's own limit are no trouble here: only the first loads are read."""
    sys.path[:0] = [os.path.dirname(HERE)+'/collapse', HERE]; import core, blocksizes as B; bad = []
    def tell(ok, text): print(('  ok     ' if ok else '  WRONG  ')+text, flush=True); ok or bad.append(text)

    def hard(r, name=None, times=1, got=None):
        use, why, at, pairs = got or read(core, r, times*r.first['Q'], times*r.f); ids = [p['id'] for p in r.c.pieces]; t = [(float(use[i]), why[i], n) for i, n in enumerate(ids) if use[i] >= 0 and name in (None, n)]; t += [(v[0], v[1], ids[x]) for (x, y), v in pairs.items() if name in (None, ids[x], ids[y])]; return max(t)
    print('A plain wall, a column and a beam at 100% of the sum by hand read 100 at every size. Peak: the hardest single joint or block, as the tester has it')
    extra = B.MU*B.RHO*6/B.V      # the sum by hand of the low wall has friction, this readout has none
    for case, right in ((B.tall_wall, 1), (B.low_wall, 1+extra), (B.column, 1), (B.beam, 1)):
        for z in (6, 3, 2, 1):
            r = B.run(case, z, 1, rounds=1); v = r.first; u, two = hard(r), hard(r, times=2); m = np.array([r.c.pieces[k]['kind'] in KINDS for k in r.c.pc]); tell(abs(u[0]/right-1) < .03 and abs(two[0]/u[0]-2) < .01, f"{case.__name__:9} {z} m: {100*u[0]/right:4.0f}% {u[1]:22} double the load: {100*two[0]/right:4.0f}%   peak {100*max(v['cut'][m].max(), v['use'][m[r.c.jb]].max()):4.0f}%")
    print('Two piers pushed opposite ways do not cancel: each reads what it reads alone')
    for z in (6, 3, 2, 1):
        one, two = (hard(B.run(lambda c, f: B.piers(c, f, way), z, 1, rounds=1)) for way in ((1, 0), (1, -1))); tell(abs(two[0]/one[0]-1) < .05 and two[0] > .5, f'{z} m: {100*one[0]:.0f}% alone, {100*two[0]:.0f}% with the other pushed back')
        met = [max(v[0] for v in read(core, r, r.first['Q'], r.f)[3].values()) for r in (B.run(lambda c, f: B.piers(c, f, way), z, 1, rounds=1) for way in ((1, 0), (1, -1)))]; tell(abs(met[1]/met[0]-1) < .05 and met[1] > .5, f'{z} m, only where they meet their foot: {100*met[0]:.0f}% and {100*met[1]:.0f}%')
    print('One heavy load on a wall 60 m long reads no less than on a wall 12 m long, twice its height; and at one end more than in the middle')
    for z in (6, 3, 2, 1):
        v = [hard(B.run(lambda c, f: B.long_wall(c, f, L, x), z, 1, rounds=1), 'foot')[0] for L, x in ((12, 0), (60, 0), (60, 29.5))]; tell(v[1] > .95*v[0] and v[2] > v[1], f'{z} m: {100*v[0]:.0f}% on 12 m, {100*v[1]:.0f}% on 60 m, {100*v[2]:.0f}% at the end')
    print('A doorway: each pier by itself. The sum by hand lets the two share evenly, so 100% there may read more here')
    for z in (6, 3, 2, 1): u = hard(B.run(B.door_wall, z, 1, rounds=1)); tell(.97 < u[0] < 1.35, f'{z} m: {100*u[0]:.0f}% {u[1]} in {u[2]}')
    print('Openings that do not stand over each other: not judged'); r = B.run(B.stepped, 3, 1, rounds=1); use = read(core, r, r.first['Q'], r.f)[0]; tell(use[[p['id'] for p in r.c.pieces].index('middle')] == -1, 'the wall between them has no figure')
    meet = lambda r, got, a, b: got[3][tuple(sorted([p['id'] for p in r.c.pieces].index(i) for i in (a, b)))]
    print('A pad that turns up in the wind: the other leg takes more. Right is the push core.gusts() has at that foot, over 3 by 0.8 m')

    global KEEP; KEEP = 0

    class Gust(watch(core, core.Run)):
        most = 0
        def _inside(self, on, Q, Q0, mix, ex):
            if mix.shape == (1, 1): c = self.c; ids = np.array([p['id'] for p in c.pieces]); j = [k for k in range(c.nj) if not c.earth[k] and {ids[c.pc[c.ja[k]]], ids[c.pc[c.jb[k]]]} == {'leg1', 'pad1'}]; self.most = max(self.most, abs(sum(Q[0, k, :3]@c.jf[k] for k in j)[0]))
            return super()._inside(on, Q, Q0, mix, ex)
    for z in (6, 3, 2, 1): r = B.run(B.two_feet, z, 1, Run=Gust, rounds=1); u, v = meet(r, read(core, r, r.first['Q'], r.f), 'leg1', 'pad1'), meet(r, r.lines(), 'leg1', 'pad1'); tell(abs(v[0]/(r.most/4800)-1) < .02 and v[0] > 1.2*u[0], f'{z} m: {100*u[0]:.0f}% with both pads down, {100*v[0]:.0f}% in the gust, right is {100*r.most/4800:.0f}%')
    print('A wall 12 m high on a slab 0.5 m thick over one post: 4.7 MN come together on 2 m, 22%, or on one block where that is longer. Spread over twice the height of the wall it would read 2%')
    for z in (6, 3, 2, 1): r = B.run(B.on_slab, z, 1, rounds=1); v = meet(r, read(core, r, r.first['Q'], r.f), 'slab', 'wall'); by = 4704/(.4*26800*2*max(1, 40/np.ceil(40/z-.25)/1)) if z > 2 else 4704/(.4*26800*2); tell(v[0] > .85*by or (z == 2 and v[0] > .1), f'{z} m: {100*v[0]:.0f}% {v[1]}')
    print(f'{len(bad)} wrong'); return len(bad)


if __name__ == '__main__': sys.exit(city() if len(sys.argv) > 2 else check() > 0)
