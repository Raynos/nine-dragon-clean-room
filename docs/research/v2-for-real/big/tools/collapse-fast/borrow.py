"""PROPOSAL, NOT PROVED, loaded by nothing: a joint or block of reinforced concrete or welded steel that is past its limit may hand its load to its neighbours, if they can really take it.

core.py judges every joint and every block alone. The smaller the blocks, the sharper the peak at a corner or an edge, and a sound wall unzips joint by joint. Here the piece is asked instead.
What is asked: the blocks round the overload are cut free, with everything that pushes on them from outside left exactly as core.py found it. Is there ANY other way for the forces inside to run
that balances every block and overloads no joint and no block? If one is found, the piece holds. That is the lower bound theorem of plastic design: a structure that stretches before it parts
stands if one such spread exists. It is found by trial, but it counts only after a check: balance to a ten thousandth, every joint and every cut within its limit. If none is found, core.py's own verdict stays.
So an opening, a notch or a load at one end need no rule of their own: forces can't run through air, and what is too far away to help makes the balance fail.

ONLY PEAKS       no whole line through a wall, column or beam (lines.py), nor where two of them meet, may be over 100% in the forces core.py found. Load is evened out along one line. It never leaves a line that is
                 too weak for another pier or a far end: concrete does not stretch in shear, and a far end can't be counted on. A piece that has lost a block or a joint inside borrows no more, as its lines are broken.
EACH ROUND       starts again from core.py's own forces. Everything outside the blocks that are cut free keeps the force core.py gave it, so nothing found here is carried on, and nothing outside is relieved.
WHO MAY BORROW   rc, rc_old, mega, steel (core.DUCTILE), in walls, columns, beams, slabs, foundations and retaining walls, through joints cast together ("fixed", not on rock) that still hold.
WHO MAY NOT      brick, stone, timber, rock, fill, box and lattice decks, cables, arches; pins, rests, bearings, pockets, bolts to rock, leaning. Shells keep core.py's own rule.
BENDING, PULL    a joint takes what core.both() gives it, no more. The bars stretch, so the forces may move, but no further than REACH.
SHEAR            a joint takes its strength plus friction from the push on its line, but never from more than the mean push over all lines beside it in that plane, pulled ones too, as in a sum by hand.
                 With friction on the pressed pier and nothing taken off the pulled one, walls stood at 105 and 109% of the sum by hand. A cut inside a block gets the
                 friction of the weakest line parallel to it at that block, by the same mean (core.py gives it none: there a wall one block wide reads 104% at a sum by hand of 100).
CRUSHING         no joint over fc; where the net push on a line is more than SQUAT of what crushes it, concrete gives way without warning and nothing is borrowed there.
PUNCHING, BUCKLING, tipping, sliding, sagging, leaning: untouched.

    python borrow.py [case ...]       the sums by hand of blocksizes.py, with this rule
    python borrow.py leave            what the rule must not touch: brick, stone, timber, walls that only touch. Not one block or figure may change
    python borrow.py sets [set ...]   all cities of both.py, with and without it: every one where the rule changes what falls
    python borrow.py blast     the next round: a wall on four piers loses two to a blast, and must fall where the sum by hand says so
    python borrow.py suite     the repaired tester's own test_collapse.py, with the rule switched on in this run only
    python borrow.py city ALL_FOLDER PARTS [fine=1]     a second opinion on part of a city: core.py finds what fails, the rule is asked about that alone. FOLDER as for causes.py"""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(HERE)+'/collapse', HERE]; sys.dont_write_bytecode = True
if sys.argv[1:2] == ['city']: import fastcore; fastcore.use()      # a city is too big for the repaired tester's own solver
import ctypes as C, numpy as np, core, lines
from scipy.sparse import bmat, csr_matrix, diags
from scipy.sparse.csgraph import connected_components
from scipy.sparse.linalg import splu
F, B_, P = core.F, core.B, core.P; KINDS = ('wall', 'column', 'beam', 'slab', 'foundation', 'retaining')
REACH = 12.     # metres round an overloaded joint that are asked to help
MOST = 1500     # blocks in one question; more is too slow, and stays as core.py has it
AIM = .995      # the search aims a little under the limit, so that the answer can be checked against the limit itself
TRIES = 1500
BESIDE = 1.5    # lines this close in height count as beside each other
SQUAT = .4
CUTS = (.5/9, 2.5/9, .5, 6.5/9, 8.5/9)      # where the search looks inside a block. The check at the end looks at all nine cuts of core.py, and so does the search in a block that is worked hard or was refused at the end
NINE = tuple((k+.5)/9 for k in range(9))


def figure(Q, lim, vcap):
    """How hard each joint works, as core.py's judge() has it for a joint that is cast, but for the friction. Q: ... x joints x 6"""
    fc, ft, A, w1, w2 = lim[:, 0], lim[:, 1], lim[:, 4], lim[:, 5], lim[:, 6]; N = Q[..., 0]; c = (fc+ft)*A; x = ft/(fc+ft); n = N/c; m = np.hypot(Q[..., 4]/(w2*.5*c), Q[..., 5]/(w1*.5*c)); b = m-n*(1-2*x); q = x*(1-x); s = b+np.sqrt(b*b+4*n*n*q)
    u = np.where(m < 1e-12, 0, np.where(np.abs(n) < 1e-9, m/q, s/(2*q))); u = np.maximum(u, np.where(N >= 0, N/(fc*A), -N/(ft*A))); return u, (np.hypot(Q[..., 1], Q[..., 2])+np.abs(Q[..., 3])/(.4*np.minimum(w1, w2)))/vcap


def nearest(n, m, x, t):
    """The nearest point a section can carry. n: push over (fc+ft)A, m: moment over half its depth times that, x: ft/(fc+ft), t: share of the limit aimed at. It can carry 0 <= m <= a(1-a), with a = n+x."""
    n, m = n/t, m/t; a = n+x; out = (m > a*(1-a)) | (a < 0) | (a > 1); p = np.clip(a, 0, 1)
    for _ in range(12):                                  # the foot of the perpendicular on the parabola
        g = p*(1-p)-m; d = 1-2*p; e = (p-a)+g*d; h = 1+d*d-2*g; p = np.clip(p-e/np.maximum(h, .2), 0, 1)
    p = np.where(out, p, a); return (p-x)*t, np.where(out, np.minimum(m, p*(1-p)), m)*t


class Run(core.Run):
    saved = 0; asked = 0; notes = None; tell = False

    def _who(self):
        c = self.c
        if hasattr(c, 'may'): return c.may
        good = np.isin(c.mname, list(core.DUCTILE)) & np.isin(c.pkind, [c.kid[k] for k in KINDS]); a, b = c.pc[c.ja], c.pc[c.jb]; m = (c.jt == 0) & ~c.earth & ~c.lean & ~c.cab & ~c.anchor & ~c.bearing & ~c.pocket & ~c.foot & good[a] & good[b] & ~c.isground[c.ja] & ~c.isground[c.jb]
        # lines of joints: side by side in one plane between the same two pieces, or through one piece
        n = c.jf[:, 0]; n = n*np.where(n[np.arange(c.nj), np.abs(n).argmax(1)] < 0, -1, 1)[:, None]; key = np.concatenate([np.sort(np.stack([a, b], 1), 1), np.round(n*50), np.round((c.jp*n).sum(1)*20)[:, None], c.outer[:, None]], 1).astype('i8'); c.line = np.unique(key, axis=0, return_inverse=True)[1].ravel(); c.may = m; return m

    def limits(self, dyn):
        out = super().limits(dyn); use, why, gov, cu, cw, tip, tl = out; c = self.c; may = self._who() & self.on; bad = may & (use >= 1) & np.isin(why, (1, 2, 3, 4)); inner = np.zeros(c.nb, bool); inner[c.ja[may]] = inner[c.jb[may]] = True; hot = inner & self.alive & (cu >= 1) & np.isin(cw, (1, 2, 3, 4)); self.notes = self.notes or []
        if not (bad.any() or hot.any()): return out
        use, why, cu, cw = use.copy(), why.copy(), cu.copy(), cw.copy(); q0 = F(self.Q0) if dyn and self.Q0 is not None else None; j = np.flatnonzero(may); seed = hot.copy(); seed[c.ja[bad]] = seed[c.jb[bad]] = True
        # whole lines first: what is really too weak, or broken already, is not asked about
        Qd = self.Q.copy()
        if q0 is not None: Qd[0] += (self.jdaf-1)[:, None]*(self.Q[0]-q0[0])
        hard, _, _, pairs = lines.read(core, self, Qd, self.f); n = len(c.pieces); weak = hard > 1; hurt = np.zeros(n, bool); hurt[c.pc[~self.alive & ~c.held]] = True; hurt[c.pc[c.jb[~self.on & ~c.outer]]] = True; over = {k for k, v in pairs.items() if v[0] > 1}; no = (weak | hurt)[c.pc]
        # the blocks within reach of an overload, along joints that may borrow; what doesn't hang together is asked apart
        near = seed.copy()
        for k in np.flatnonzero(seed): near |= inner & (np.abs(c.pos-c.pos[k]) <= REACH+c.half[k].max()).all(1)
        jj = j[near[c.ja[j]] & near[c.jb[j]]]; lab = connected_components(csr_matrix((np.ones(len(jj)), (c.ja[jj], c.jb[jj])), (c.nb, c.nb)), False)[1]
        for l in np.unique(lab[seed]):
            b = np.flatnonzero(near & (lab == l)); q = jj[lab[c.ja[jj]] == l]; self.asked += 1
            if not len(q) or len(b) > MOST: self.notes.append('too many blocks'); continue
            own = b[seed[b]]; near_ = np.unique(c.pc[own])      # the pieces with the overload, and where they meet others
            if no[own].any() or any(k[0] in near_ or k[1] in near_ for k in over): self.notes.append('whole line'); continue
            t0 = time.time(); got = self._ask(b, q, q0, cu[b] >= .7)
            if self.tell: ids = c.pieces; print(f"      after round {int(self.fell.max())}: {', '.join(ids[i]['id'] for i in near_[:3])}{' ...' if len(near_) > 3 else ''}: {len(b)} blocks, {'holds' if got is not None else self.notes[-1]}, {time.time()-t0:.0f} s", file=sys.stderr, flush=True)
            if got is None: continue
            self.saved += 1; u, k = got; z = np.isin(why[q], (1, 2, 3, 4)) & (use[q] >= 1); use[q[z]] = np.maximum(u[z], .9); z = np.isin(cw[b], (1, 2, 3, 4)) & (cu[b] >= 1); cu[b[z]] = np.maximum(k[z], .9)
        return use, why, gov, cu, cw, tip, tl

    def _ask(self, b, q, q0, nine):
        """b: blocks cut free, q: joints between them that may borrow. The figures of a spread of forces that holds in every mixture of loads, or None."""
        c = self.c; nq, nb = len(q), len(b); loc = np.full(c.nb, -1); loc[b] = np.arange(nb); lim = c.lim[q].copy(); lim[:, :3] *= np.minimum(self.soften[c.ja[q]], self.soften[c.jb[q]])[:, None]; every = np.arange(c.nj); All = self._mixed(every, self.Q, q0, self.mix)*self.on[:, None]; E = All[:, q]; nm = len(E); r = np.arange(nq); rows, cols, vals = [], [], []
        for sg, body, arm in ((1, c.jb[q], c.arm_b[q]), (-1, c.ja[q], c.arm_a[q])):
            l = loc[body]
            for a in range(3):
                e = c.jf[q, a]; x = np.cross(arm, e)
                for d in range(3): rows += [6*r+a, 6*r+a, 6*r+3+a]; cols += [6*l+d, 6*l+3+d, 6*l+3+d]; vals += [sg*e[:, d], sg*x[:, d], sg*e[:, d]]
        D = csr_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (6*nq, 6*nb)); _, g = np.unique(c.line[q], return_inverse=True); g = g.ravel(); n = g.max()+1; A = lim[:, 4]; At = np.bincount(g, A, n)
        first = np.unique(g, return_index=True)[1]; nn = c.jf[q[first], 0]; nn = nn*np.where(nn[np.arange(n), np.abs(nn).argmax(1)] < 0, -1, 1)[:, None]; off = (c.jp[q[first]]*nn).sum(1); side = ((np.abs(nn@nn.T) > .95) & (np.abs(off[:, None]-off) < BESIDE)).astype(float)
        net = lambda Z: np.stack([np.bincount(g, x[:, 0], n) for x in Z])/At
        t = net(E); fric = lambda t: np.maximum(np.minimum(t, (t*At)@side.T/(side@At)), 0)      # each line's own push, or the mean of all beside it if that is less
        caps = lambda t: np.maximum(lim[:, 2]*A+np.minimum(lim[:, 3], 1)*fric(t)[:, g]*A, 1e-6); vcap = caps(t); squat = t[:, g] > SQUAT*lim[:, 0]; fcA = (lim[:, 0]+lim[:, 1])*A; x = lim[:, 1]/(lim[:, 0]+lim[:, 1]); h1, h2 = lim[:, 5]*.5*fcA, lim[:, 6]*.5*fcA; tw = .4*np.minimum(lim[:, 5], lim[:, 6])
        # what runs through the cuts inside the blocks: a plain sum of the joint forces, so it can be searched for together with them
        L, S0, ins = self._cuts_of(b, q, loc, All, nine); ns = len(ins['A']); rub = lambda t: self._rub(b, q, loc, fric(t)[:, g], lim[:, 3]); scap = (ins['v']+rub(t)[:, ins['b'], ins['a']]*ins['rough'] if ns else 0)*ins['A']; sA = (ins['fc']+ins['ft'])*ins['A']; sx = ins['ft']/(ins['fc']+ins['ft']); k1, k2 = ins['wd']*.5*sA, ins['wb']*.5*sA
        wq = 1/np.stack([fcA, vcap.min(0)*2, vcap.min(0)*2, vcap.min(0)*2*tw, h2, h1], 1)**2; ws = 1/np.stack([sA, scap.min(0)*2, scap.min(0)*2, k1, k2], 1)**2 if ns else np.zeros((0, 5)); H = diags(wq.ravel())+(L.T@diags(ws.ravel())@L if ns else 0); s = 1/np.sqrt(wq.ravel()); Ds = diags(s)@D; col = 1/np.maximum(np.sqrt(np.asarray(Ds.multiply(Ds).sum(0)).ravel()), 1e-12); Ds = Ds@diags(col)
        try: K = splu(bmat([[diags(s)@H@diags(s), Ds], [Ds.T, diags(np.full(6*nb, -1e-9))]], format='csc'))
        except RuntimeError: self.notes.append('no factor'); return None

        def level(Yq, Ys):
            """The nearest spread that balances, and what it gives inside the blocks."""
            dq = (Yq-E).reshape(nm, -1); rhs = dq*wq.ravel()
            if ns: rhs = rhs+(L.T@((Ys-S0).reshape(nm, -1)*ws.ravel()).T).T
            z = K.solve(np.concatenate([(rhs*s).T, np.zeros((6*nb, nm))]))[:6*nq].T*s; return E+z.reshape(E.shape), (S0+(L@z.T).T.reshape(S0.shape) if ns else S0)

        def within(Xq, Xs):
            """The nearest that no joint and no cut is too weak for."""
            Y = Xq.copy(); mm = np.hypot(Xq[..., 4]/h2, Xq[..., 5]/h1); a, m2 = nearest(Xq[..., 0]/fcA, mm, x, AIM); Y[..., 0] = a*fcA; Y[..., 4:] *= (m2/np.maximum(mm, 1e-12))[..., None]; v = (np.hypot(Xq[..., 1], Xq[..., 2])+np.abs(Xq[..., 3])/tw)/vcap; Y[..., 1:4] *= np.minimum(1, AIM/np.maximum(v, 1e-9))[..., None]; Y = np.where(squat[..., None], E, Y)
            if not ns: return Y, Xs
            Z = Xs.copy(); mm = np.hypot(Xs[..., 3]/k1, Xs[..., 4]/k2); a, m2 = nearest(Xs[..., 0]/sA, mm, sx, AIM); Z[..., 0] = a*sA; Z[..., 3:] *= (m2/np.maximum(mm, 1e-12))[..., None]; Z[..., 1:3] *= np.minimum(1, AIM*scap/np.maximum(np.hypot(Xs[..., 1], Xs[..., 2]), 1e-9))[..., None]; return Y, Z
        Xq, Xs = E.copy(), S0.copy(); size = max(np.abs(E).max(), 1); best = 9
        for it in range(TRIES):
            Yq, Ys = within(Xq, Xs); Zq, Zs = level(2*Yq-Xq, 2*Ys-Xs); Xq = Xq+Zq-Yq; Xs = Xs+Zs-Ys
            if (it == 150 and best > 1.3) or (it == 400 and best > 1.08): break      # far from any answer: core.py's verdict stays
            if it % 10 != 9 and it > 2: continue
            u, v = figure(Zq, lim, vcap); w = np.maximum(u, v)
            if w.max() > 1: best = min(best, w.max()); continue
            # found one. Now checked for itself: the balance, each joint with the friction of its own new push, how hard the lines are squeezed, and core.py's own cuts through each block
            tz = net(Zq); u, v = figure(Zq, lim, np.minimum(vcap, caps(tz))); w = np.maximum(u, v)
            if w.max() > 1 or (tz > np.maximum(SQUAT*np.bincount(g, lim[:, 0]*A, n)/At, t+1e-6)).any() or np.abs(D.T@(Zq-E).reshape(nm, -1).T).max() > 1e-4*size: continue
            inside, what = self._inner(b, q, Zq, q0, np.minimum(rub(t), rub(tz)))
            if (inside < 1).all(): self.notes.append(('found', it)); return w.max(0), inside
            best = min(best, float(inside.max())); late = (inside >= 1) & ~nine
            if late.any(): return self._ask(b, q, q0, nine | late)      # refused at a cut the search did not know: once more, with that one
        self.notes.append(('none', nb, nq, round(float(best), 3))); return None

    def _rub(self, b, q, loc, f, mu):
        """Friction for the cuts inside each block, for each of its three axes: that of the weakest line across that axis. mixtures x blocks x 3, kPa"""
        c = self.c; out = np.full((len(f), len(b), 3), np.inf)
        for body in (c.ja[q], c.jb[q]):
            along = np.abs(np.einsum('jk,jka->ja', c.jf[q, 0], c.rot[body])); j, a = np.nonzero(along > .95)
            for m in range(len(f)): np.minimum.at(out[m], (loc[body[j]], a), (f[m]*np.minimum(mu, 1))[j])
        return np.where(np.isfinite(out), out, 0)

    def _cuts_of(self, b, q, loc, All, nine):
        """The cuts inside blocks as sums over their joints: matrix from the joints that may borrow, and what runs there now. A cut's five: push, two shears, two moments."""
        c = self.c; at = np.full(c.nj, -1); at[q] = np.arange(len(q)); nm = len(All); rows, cols, vals = [], [], []; S0 = []; I = {k: [] for k in ('A', 'v', 'b', 'a', 'rough', 'fc', 'ft', 'wb', 'wd')}; ext = np.einsum('mc,cbk->mbk', self.mix, self.f[:, b]); ins = c.inside*np.where(np.arange(10) < 9, self.soften[:, None], 1); k = 0
        for o, i in enumerate(b):
            R, h, l = c.rot[i], c.half[i], ins[i]; J = c.adj[c.adj0[i]:c.adj0[i+1]]; sg = c.adjs[c.adj0[i]:c.adj0[i+1]]; keep = self.on[J]; J, sg = J[keep], sg[keep]; fr = c.jf[J]; arm = np.where((sg > 0)[:, None], c.arm_b[J], c.arm_a[J])
            for a in range(3):
                if not c.axes[i] >> a & 1: continue
                bx, cx = (a+1) % 3, (a+2) % 3; ea, eb, ec = R[:, a], R[:, bx], R[:, cx]; wb, wd = 2*h[bx], 2*h[cx]; pa = arm@ea; hw = .5*(np.abs(fr[:, 1]@ea)*c.w12[J, 0]+np.abs(fr[:, 2]@ea)*c.w12[J, 1]); an = fr[:, 0]@ea
                for z in NINE if nine[o] else CUTS:
                    cut = h[a]*(2*z-1); y = np.where(hw < 1e-3, np.where(pa < cut, 1, -1), (cut-pa)/np.maximum(hw, 1e-3)); fz = np.clip((y+1)/2, 0, 1); dz = np.where((hw < 1e-3) | (y >= 1), pa, pa+hw*(y-1)/2); tz = fz*fz*(3-2*fz); r = arm+np.outer(dz-cut-pa, ea); T = np.zeros((len(J), 5, 6))
                    for m in range(3):
                        e = sg[:, None]*fr[:, m]; f_, m_ = fz[:, None]*e, fz[:, None]*np.cross(r, e); T[:, 0, m], T[:, 1, m], T[:, 2, m], T[:, 3, m], T[:, 4, m] = f_@ea, f_@eb, f_@ec, m_@eb, m_@ec; f_ = tz[:, None]*e; T[:, 3, 3+m], T[:, 4, 3+m] = f_@eb, f_@ec
                        s = (hw >= 1e-3) & (fz > 0) & (fz < 1) & (np.abs(an) < .7); g_ = np.where(s, -6*fz*(1-fz)*(e*np.cross(ea, fr[:, 0])).sum(1)/np.maximum(2*hw, 1e-3), 0)[:, None]*fr[:, 0]; T[:, 0, 3+m] += g_@ea; T[:, 1, 3+m] += g_@eb; T[:, 2, 3+m] += g_@ec
                    f, mo = ext[:, o, :3]*z, ext[:, o, 3:]*z+np.cross(-ea*2*h[a]*z*.5, ext[:, o, :3]*z); S0.append(np.einsum('jsk,mjk->ms', T, All[:, J])+np.stack([f@ea, f@eb, f@ec, mo@eb, mo@ec], 1)); w = at[J] >= 0; n = int(w.sum()); rows.append((5*k+np.tile(np.arange(5)[None, :, None], (n, 1, 6))).ravel()); cols.append((6*at[J[w]][:, None, None]+np.tile(np.arange(6)[None, None], (n, 5, 1))).ravel()); vals.append(T[w].ravel()); k += 1
                    for key, v in zip(I, (wb*wd, l[5], o, a, l[9] == 0, l[3], l[4], wb, wd)): I[key].append(v)
        I = {key: np.array(v) for key, v in I.items()}
        return (csr_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), (5*k, 6*len(q))), np.stack(S0, 1), I) if k else (None, np.zeros((nm, 0, 5)), I)

    def _inner(self, b, q, Z, q0, rub):
        """core.py's own check of what runs through the blocks, with the new forces: each mixture by itself, as they are no longer sums of load cases."""
        c = self.c; L = core.lib(); on = np.zeros(c.nb, bool); on[b] = True; worst = np.zeros(len(b)); what = np.zeros(len(b), 'u1'); lims = c.inside*np.where(np.arange(10) < 9, self.soften[:, None], 1); All = self._mixed(np.arange(c.nj), self.Q, q0, self.mix)
        for m in range(len(Z)):
            Q = All[m].copy(); Q[q] = Z[m]; ex = np.einsum('c,cbk->bk', self.mix[m], self.f)
            for a in range(3):      # one axis at a time, as each has its own friction
                l = lims.copy(); l[b, 5] += rub[m, :, a]*(l[b, 9] == 0); cu, cw = np.zeros(c.nb), np.zeros(c.nb, 'u1')
                L.check_cuts(c.nb, P(B_(on)), P(B_(c.axes & (1 << a))), P(F(c.rot.reshape(-1, 9))), P(F(c.half)), P(F(l)), 1, 1, P(F(np.ones((1, 1)))), P(F(ex[None])), P(c.adj0), P(c.adj), P(c.adjs), C.c_long(c.nj), P(F(Q[None])), None, P(F(np.ones(c.nb))), P(F(c.jf.reshape(-1, 9))), P(F(c.arm_a)), P(F(c.arm_b)), P(c.w12), P(cu), P(cw)); z = cu[b] > worst; worst[z] = cu[b][z]; what[z] = cw[b][z]
        return worst, what


def leave():
    """What may not borrow comes out exactly as in core.py: every block, every round, every figure but for rounding (core.py run twice differs in the 15th digit). Each of two walls that only touch may borrow inside itself, never from the other."""
    import blocksizes as B; from build import Build; bad = 0

    def wall(mat, z, f, touch=False):
        b = Build(mat, wind=0); b.rock(0, 0, 200, 200, 0, 'rock'); b.add('foundation', 'foot', foot=(0, 0, 0), size=(24, 2, 8), group='w', anchor=True, cell=B.BIG)
        if touch: [b.add('wall', f'wall{s}', foot=(3*s, 2, 0), size=(6, 6, .4), group=f'w{s}', cell=[z]*3) for s in (-1, 1)]; return b, [f*4800, 0], ['wall-1', 'wall1']
        b.add('wall', 'wall', mat=mat, foot=(0, 2, 0), size=(6, 9, .4), group='w', cell=[z]*3); m = core.MAT[mat]; N = m['rho']*21.6; A = 2.4; n = N+m['ft']*A; cap = n*3*(1-n/((m['ft']+m['fc'])*A)); return b, [f*min(cap/4.5, m['v']*A+m['mu']*N)], ['wall']
    for what in ('brick', 'stone', 'timber', 'rock', 'two walls that only touch'):
        for z in (6, 3, 2, 1):
            row = []
            for f in (.6, .8, .95, 1.05, 1.2):
                touch = what.startswith('two'); case = lambda c, f: wall('rc' if touch else what, z, f, touch); a, b = B.run(case, z, f), B.run(case, z, f, Run=Run); c = b.c; across = (c.pc[c.ja] != c.pc[c.jb])[b._who()].any(); same = not across if touch else not b.asked and np.array_equal(a.fell, b.fell) and all(np.abs(a.first[k]-b.first[k]).max() < 1e-6 for k in ('use', 'cut')); bad += not same; row.append(('falls' if (a.fell >= 0).any() else 'stands')+('' if same else ' BORROWS'))
            print(f'  {what:26} {z} m: at 60, 80, 95, 105, 120%: '+', '.join(row), flush=True)
    print(f'{bad} changed that may not'); return bad


def sets(names):
    """Every city the testers are proved on. The rule may only ever keep something up; where it does, it is named here, with what the case is known to do."""
    import both; n = kinder = harder = asked = found = refused = 0; truth = {}
    import fooled; [truth.update({q['name']: q['truth']}) for q in fooled.CASES]; t0 = time.time(); worst = (0, '')
    for k in names or ('fooled', 'sweep', 'cases', 'own'):
        for q in getattr(both, k+'_')():
            name, d, kw = q[0], q[1], dict(q[2]) if len(q) > 2 else {}; a, b = (R(both.TRUE(d_, log=both.quiet), log=both.quiet, **kw) for R, d_ in ((core.Run, both.copy.deepcopy(d)), (Run, both.copy.deepcopy(d)))); t = time.time(); a.go(); ta = time.time()-t; t = time.time(); b.go(); tb = time.time()-t; n += 1; x, y = a.fell >= 0, b.fell >= 0; worst = max(worst, (tb-ta, name))
            asked += b.asked; found += b.saved; refused += sum(q_ == 'whole line' for q_ in b.notes or ())
            if not np.array_equal(x, y): up, down = int((x & ~y).sum()), int((y & ~x).sum()); kinder += up > 0; harder += down > 0; print(f"  {k}: {name}: {int(x.sum())} fell, now {int(y.sum())}; {up} kept up, {down} fall only now. Known: {truth.get(name.replace(' (twin)', ''), '-')}{' for the case, this is its twin' if '(twin)' in name else ''}; borrowed {b.saved} of {b.asked}", flush=True)
    print(f'{n} cities, {kinder} where the rule keeps something up, {harder} where something falls that did not; {time.time()-t0:.0f} s, slowest {worst[1]}: {worst[0]:.0f} s more. {asked} overloads in sound concrete: {refused} not asked about because a whole line is too weak or broken, {asked-refused} asked, {found} found to hold')


def city(where, parts, *more):
    """What falls in these parts by core.py's rules, and what still falls when sound concrete may share."""
    import contextlib, io; where = os.path.abspath(where); os.environ.setdefault('COLLAPSE', os.path.dirname(HERE)+'/collapse'); os.environ.update({k.upper(): v for k, v in (a.split('=', 1) for a in more)}); os.chdir(where); sys.path.insert(0, where); sys.argv = ['teststand.py']; plain = core.Run; last = {}
    import teststand as T
    for name, base in (('core.py', plain), ('with the rule', Run)):
        class Kept(base):
            def go(self): last['r'] = self; return super().go()
        core.Run = Kept; Kept.tell = True; t = time.time(); text = io.StringIO()
        try:
            with contextlib.redirect_stdout(text): res = T.run(parts, name='parts')
        except SystemExit as e: print(name, 'stopped:', str(e)[:300]); res = None
        r = last.get('r')
        if r is None: continue
        c = r.c; ids = np.array([p['id'] for p in c.pieces])[c.pc]; n = int(((r.fell >= 0) & ~c.held).sum()); print(f"{name}: {n} of {int((~c.held).sum())} blocks fall in {r.rounds} rounds{'' if not r.stopped else ', NOT FINISHED'}, {time.time()-t:.0f} s"+(f'; asked {r.asked}, found {r.saved}' if base is Run else ''), flush=True); z = np.flatnonzero(r.fell >= 0); z = z[np.argsort(r.fell[z], kind='stable')]
        seen = {}; [seen.setdefault(ids[i], (int(r.fell[i]), str(r.why[i]), c.pos[i].round(0).astype(int).tolist())) for i in z]; [print('   round', v[0], k, v[1], v[2]) for k, v in list(seen.items())[:25]]
        if base is Run and r.notes: print('   questions with no answer:', [x[1:] for x in r.notes if x[0] == 'none' or isinstance(x, str)][:12])


def blast(R=None):
    """The next round: nothing the rule found may live on after the wall has changed. Four piers 4 m high, 4.5, 3, 3 and 4.5 m wide; the two in the middle are blasted away. By hand the push then goes through what is left, V A + mu N; over 100% of that it must fall, though the rule held the whole wall up."""
    import blocksizes as B; R = R or Run; bad = told = 0; quiet = lambda *a: None; t = .4; top = 33*3; full = B.V*t*15+B.MU*B.RHO*t*(top+60); left = B.V*t*9+B.MU*B.RHO*t*(top+36); share = (top+36)/(top+60)

    def fell(z, f, R, hit):
        """Blocks of the wall that fall, those blown away left out. The push goes with the blocks that are still there."""
        b = B.ground('wall on four piers'); B.base(b, 40); [b.add('wall', f'pier{i}', foot=(x, 2, 0), size=(w, 4, t), group='w', cell=[z]*3) for i, (x, w) in enumerate(((-13.5, 4.5), (-1.6, 3), (1.6, 3), (13.5, 4.5)))]; b.add('wall', 'over', foot=(0, 6, 0), size=(33, 3, t), group='w', cell=[z]*3)
        c = core.City(b.d, log=quiet); w = np.isin(c.bkind, [c.kid['wall']]); own = c.dead*w; ids = np.array([p['id'] for p in c.pieces])[c.pc]

        class Pushed(R):
            def loads(self): x = super().loads(); x[0, :, 0] += f*full*own/own.sum()*self.alive; return x
        r = Pushed(c, log=quiet, blast=((0, 4, 0), 3.9) if hit else None).go(); assert not hit or set(ids[r.blown]) == {'pier1', 'pier2'} and r.blown.sum() == np.isin(ids, ['pier1', 'pier2']).sum(), 'the blast took something else'; return int((w & (r.fell >= 0)).sum())-r.summary()['blown']
    print('blocks that fall: core.py / with the rule')
    for z in (3, 2):
        for f in (.3, .6, .75, .8, .85, .95):
            a, b = ([fell(z, f, K, hit) for K in (core.Run, R)] for hit in (0, 1)); hand = f*full*share/left; wrong = hand > 1 and b[1] == 0; bad += wrong; told += hand > 1 and a[1] == 0 and a[0] > 0; print(f"  {z} m, push {f:4.0%}: whole {a[0]:3}/{a[1]:3}   middle piers blasted, {hand:4.0%} by hand: {b[0]:3}/{b[1]:3} {'STANDS, AND MUST FALL' if wrong else ''}", flush=True)
    print(f'{bad} wrong; {told} times the rule had held the whole wall up, where core.py did not'); return bad


def suite():
    import runpy, tempfile; core.Run = Run; at = os.path.dirname(os.path.abspath(core.__file__)); sys.path.insert(0, at); sys.argv = ['test_collapse.py']
    with tempfile.TemporaryDirectory() as t: os.mkdir(t+'/out'); os.chdir(t); runpy.run_path(at+'/test_collapse.py', run_name='__main__')      # verify.py writes to out/ where it runs: never into the maker's own


if __name__ == '__main__':
    import blocksizes; a = sys.argv[1:]
    sys.exit(city(*a[1:]) if a[:1] == ['city'] else suite() if a[:1] == ['suite'] else blast() > 0 if a[:1] == ['blast'] else leave() > 0 if a[:1] == ['leave'] else sets(a[1:]) if a[:1] == ['sets'] else blocksizes.table(a, Run=Run) > 0)
