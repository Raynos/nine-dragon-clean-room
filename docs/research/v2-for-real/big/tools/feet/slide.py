"""Does every foot stay where it is? One sum for each foot, by itself.

    python slide.py [parts=all] [load=1] [wind=1] [n=30]      JOIN_DIR: the joined city, with all/ in it. Reads only there, needs no other run, and writes slide.json beside versions.json
    python slide.py out=FOLDER ...                             writes there instead. Ends with 1 if a foot slides or has no result
    python test_slide.py                                       what it must find and what it must let pass

slide.json: version (the city's id), slide (one entry for each foot that slides: piece, owner, at, share, limit, case, and pushed: who pushes it, MN), noResult (feet that no sum was made for, each with the reason: they count as failed until they have one), open (pieces that touch rock without resting on it: the rest of their building carries them), sum (all counts), feet and held (everything)

WHY. core.py only asks whether a WHOLE building slides: it adds the sideways push of all resting feet with their signs and holds it against .6 of the
whole weight. The feet of an arch, a leaning frame, a tent or a gable roof push opposite ways, so there that sum is near nought however hard each foot is pushed.
WHAT. The forces are the tester's own, from its first sum, while everything still stands: weight with the crowd, wind from four sides, the crowd on each half,
and once more the four winds and the weight with the streets empty, for the crowd's weight holds a foot down. Where a foot would be pulled up, that load is worked
out again with the foot off the ground (core.py's own gusts()), so its neighbours carry what it lets go.
A FOOT is a piece that rests on the ground, or several that touch side by side and are cast together there: one lump of concrete slides as one. Each piece's own share is kept in the list as "alone".
SHARE = force along the ground's face / force square to it, so a foot on a slope is judged on its slope. Over LIMIT it FAILS, over three quarters of it it is NEAR.
SETTLES. The tester gives each foot its part of the push by how stiff it is, not by what lies on it, and its rock is stiffer than any tie. In truth a foot that is pushed too hard slips a hair, rubs on at its limit, and the rest of the push
goes to the other feet or into a tie. So every load in which a foot fails is worked out again that way. If all comes to rest (no foot over its friction, none moved more than SLIP, and nothing within REACH breaks that held before) the foot
only SETTLES. Listed apart, for the building must then really have what holds it.
TIPS. A foot whose building goes over in some load, or whose forces do not balance in it, is named with it and is not judged for that load. Such a foot has no result and counts as failed.
KEY. A foot that friction does not hold may still stand if it is drawn sunk into rock: then the rock in front of it takes the rest, KEY kPa of the face, only where the foot stands DEEP metres in it and the rock before it is THICK times as thick, and only square to that face: a foot with a wall at its side and air in front slides. Such feet are listed apart, KEYED.
HELD. Everything the tester ties to rock by more than friction (anchored, cast or pinned) is listed by itself, with the pull and the push its bolts must take. core.py allows 1,000 kPa for that and never asks
whether anything is drawn there. Here it counts as drawn only where the piece goes INTO the drawn rock, rock on both sides of it, and BOND kPa of that skin is enough. No script of the city draws a bolt, so a bolt can't be found.
NOT IN IT: what had no way to the ground before the first sum, what gives way later, rock that breaks away as a wedge, water under a foot, earthquakes."""
import os; os.environ['VECLIB_MAXIMUM_THREADS'] = '1'      # before numpy is loaded: with more threads the tester's last digits, and now and then its answer, change from run to run. Set outright, whatever the shell says
import collections, hashlib, json, math, re, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TOOLS = os.path.dirname(HERE); sys.dont_write_bytecode = True
FAST = os.path.abspath(os.environ.get('FASTCORE') or TOOLS+'/collapse-fast'); sys.path.insert(0, FAST)      # FASTCORE=FOLDER: a frozen collapse-fast. It takes the core.py in the folder collapse beside it, whatever main holds by now
import fastcore
from scipy.optimize import linprog, nnls
core = fastcore.use()
TESTER = 'core.py '+hashlib.sha1(open(os.path.dirname(FAST)+'/collapse/core.py', 'rb').read()).hexdigest()[:8]      # by what it says, not by what git says of main
# Friction. Rock: the lead's rule; NAVFAC DM 7.02, table 1, has .70 for mass concrete on clean sound rock. The others are the low end of the same table: gravel and coarse sand .55, fine to medium sand .45, fine sand .35 (read in copies of the table, not in the original).
LIMIT = {'rock_strong': .6, 'rock': .6, 'rock_weak': .55, 'soil': .45, 'fill': .35}
NEAR = .75               # share of the limit from which a foot is named: .45 on rock
DEEP, THICK = .5, 2.     # metres a foot must stand in rock, and how many times that depth the rock before it must be thick, for it to count: the lead's rule
KEY = 1000.              # kPa on the rock in front of a sunk foot: a fifth of what core.py allows under one, for the rock near a face is loose. My judgement, no code
BOND = 350.              # kPa between concrete and sound rock under lasting pull: Code of Practice for Foundations 2017 (Hong Kong), table 2.2, category 1(c); 700 for a gust. Read in copies of the table
SLIP, REACH, ROUNDS = .02, 25., 30      # metres, metres, and how often a load is worked out again before it counts as not coming to rest
SMALL = 20.              # kN sideways: less than this on a foot is not worth a line


class Enough(Exception): pass


class Feet(core.Run):
    """The tester's own run, stopped after its first sum. forces: mixtures x joints x 6, with lifted feet let go; over: mixtures in which a building tips."""
    catching = None; forces = None; free = tied = ()

    def __init__(self, c, drawn, rock, **k):
        if hasattr(c, 'loose'): c.loose[:] = False      # from 4da7a57e on the tester lets feet slide by itself. Here each foot is asked how much it would have to hold if it did not, so that the two can be held against each other
        super().__init__(c, **k); self.drawn, self.rock = drawn, rock

    def go(self):
        try: super().go(); raise RuntimeError('nothing stood long enough to be judged')
        except Enough: self._drop_solver(); return self

    def limits(self, dyn):
        self._every(); self.free, self.tied = look(self.c, self, self.drawn, self.rock); self.seen = self.forces, self.names, self.tips, self.caught; bad = [q for q in self.free if q['say'] == 'fails']
        if bad: self._rub(bad, *super().limits(dyn)[:4:3])
        self.forces, self.names, self.tips, self.caught = self.seen; raise Enough

    def _rub(self, bad, use, cut):
        """Each load in which a foot fails once more, one at a time: feet may lift and turn as in core.py's gusts(), and slip, with friction at its limit still holding them back. Leaning adds nothing to itself here."""
        c = self.c; L = core.lib(); I, F, P, C = core.I, core.F, core.P, core.C; e = np.flatnonzero(self.on & ~c.earth); lab = core.connected_components(core.csr_matrix((np.ones(len(e)), (c.ja[e], c.jb[e])), (c.nb, c.nb)), False)[1]; home = [np.unique(lab[c.jb[q['joints']]]) for q in bad]
        allb = np.isin(lab, np.concatenate(home)) & self.alive; idx = np.flatnonzero(allb); loc = np.full(c.nb, -1, 'i4'); loc[idx] = np.arange(len(idx)); jn = np.flatnonzero(self.on & allb[c.jb]); ja, jb = I(np.where(c.earth[jn], -1, loc[c.ja[jn]])), I(loc[c.jb[jn]]); S = C.c_void_p(L.solver_new(len(idx), C.c_long(len(jn)), P(ja), P(jb)))
        fr, ra, rb = F(c.jf[jn].reshape(-1, 9)), F(c.arm_a[jn]), F(c.arm_b[jn]); W = np.maximum(self.W[idx], .5); D = 2*c.half[idx].max(1); dg = np.stack([W/2000]*3+[W*D*D/8000]*3, 1); cbl = c.bkind[idx] == c.kid['cable']; dg[cbl, 3:] *= 1000; dg = F(dg); foot = (c.basal | c.lean)[jn] & (c.jt[jn] == 2); slips = c.earth[jn] & (c.jt[jn] == 2) & ~c.lean[jn]; mu = np.array([LIMIT.get(c.gmat[p], .6) for p in c.pc[c.ja[jn]]]); face = c.jf[jn, 1:3]; one = F([[1.]]); place = np.full(c.nj, -1); place[jn] = np.arange(len(jn))
        for q in bad: q['slips'] = dict(metres=0., over=0., breaks=0, loads=0)
        self.log(f'   {len(bad)} feet to look at again, {len(idx)} blocks, {time.strftime("%H:%M:%S")}')
        for m in sorted({m for q in bad for m in q['over']}):
            now = [(q, h) for q, h in zip(bad, home) if m in q['over']]; mine = np.isin(lab[idx], np.concatenate([h for _, h in now])); f = np.einsum('c,cbk->bk', self.mixed[m], self.f)[idx]*mine[:, None]; on = np.ones(len(jn), bool); hinge = self.hinge[jn].copy(); slid = np.zeros(len(jn), bool); R = np.zeros((len(jn), 2))
            for it in range(ROUNDS):
                k = self._stiff(jn, on, hinge); k0 = self._stiff(jn, np.ones(len(jn), bool), hinge); k[slid, 1:3] *= 1e-6; k0[slid, 1:3] *= 1e-6; bad_ = L.solver_factor(S, P(k), P(fr), P(ra), P(rb), P(dg))
                if bad_: raise RuntimeError(f'solve failed ({bad_})')
                v = np.einsum('jk,jkx->jx', R*on[:, None], face); g = f.copy(); np.add.at(g[:, :3], jb, v); np.add.at(g[:, 3:], jb, np.cross(rb, v)); x = F(g); L.solver_solve(S, P(x), 1); Q = np.zeros((len(jn), 6)); L.joint_forces(C.c_long(len(jn)), P(ja), P(jb), P(F(k0)), P(fr), P(ra), P(rb), P(x), P(Q)); w = .02*self.W[c.jb[jn]]+.1
                lift = foot & on & (Q[:, 0] < -w); back = foot & ~on & (Q[:, 0] > w) & (it < 5); y = self._rocking(jn, Q[:, 0], Q[:, 4:], hinge, on & foot & ~lift); turn = y.max(1) > 1; T = np.where(slid[:, None], R, Q[:, 1:3]); size = np.linalg.norm(T, axis=1); room = np.where(on, mu*np.maximum(Q[:, 0], 0), 0); over = slips & on & ~slid & (size > room*1.01+.5)
                move = np.einsum('jx,jkx->jk', x[jb, :3]+np.cross(x[jb, 3:], rb), face); far = np.linalg.norm(move, axis=1); stop = slid & ((R*move).sum(1) > 0) & (far > 1e-5) & (it < ROUNDS/2)      # it is carried back the way it came: it no longer slips
                way = np.where((slid & (far > 1e-5))[:, None], .5*R/np.maximum(size, 1e-9)[:, None]-.5*move/np.maximum(far, 1e-9)[:, None], T/np.maximum(size, 1e-9)[:, None]); way /= np.maximum(np.linalg.norm(way, axis=1), 1e-9)[:, None]; new = way*room[:, None]; drift = slid & (np.linalg.norm(new-R, axis=1) > .01*room+.5)
                late = np.unique(lab[idx][jb[lift | back | turn | over | stop | drift]]); still = not len(late)
                if still or it == ROUNDS-1: break
                on[lift] = False; on[back] = True; z = np.flatnonzero(turn); hinge[z, y[z].argmax(1)] = True; slid = (slid | over) & ~stop; R = np.where((slid & on)[:, None], new, 0)
            Q[:, 1:3] += R; Q[~on] = 0; move = np.where(slips & on, far, 0); full = np.zeros((1, c.nj, 6)); full[0, jn] = Q; live = np.zeros(c.nj, bool); live[jn] = on & mine[jb]; there = np.zeros(c.nb, bool); there[idx] = mine; ex = np.zeros((1, c.nb, 6)); ex[0, idx] = f
            a, b, _ = super()._judge1(live, F(full), None, one, c.fl, True); a, b, _ = self._soft_sections(a, b, full, None, one); y, _ = super()._inside(there & ~self.slack, F(full), None, one, F(ex)); y = np.minimum(y, self._straight_down(full, None, one)); br = np.concatenate([c.jp[(a >= 1) & (use < 1) & live & ~(c.earth & (c.jt == 2))], c.pos[(y >= 1) & (cut < 1) & there]])
            self.log(f'   {self.names[m]}: {len(now)} feet, {it+1} sums, {"at rest" if still else str(len(late))+" buildings NOT at rest"}, {time.strftime("%H:%M:%S")}')
            for q, h in now:
                i = place[q['joints']]; i = i[i >= 0]; t_ = np.einsum('jk,jkx->x', Q[i, 1:3], face[i]); s = q['slips']; s['metres'] = max(s['metres'], float(move[i].max(initial=0))); s['over'] = max(s['over'], float(np.linalg.norm(t_)/max((mu[i]*np.maximum(Q[i, 0], 0)).sum(), 1e-3)) if on[i].any() else 0.); s['breaks'] = max(s['breaks'], int((np.linalg.norm(br-q['at'], axis=1) < REACH).sum()) if len(br) else 0); s['loads'] += 1; s['rest'] = s.get('rest', True) and not np.isin(h, late).any()
        L.solver_free(S)
        for q in bad:
            if q['slips']['rest'] and q['slips']['over'] <= 1.03 and q['slips']['metres'] < SLIP and not q['slips']['breaks']: q['say'] = 'settles'

    def _every(self):
        self.log(f'   first sum done, {time.strftime("%H:%M:%S")}')
        w = np.array(self.mix)
        if self.crowd: k = (w[:, 1:3] != 0).any(1); k[0] = True; e = w[k]; e[:, 3] = -1; w = np.vstack([w, [x for x in e if not (np.abs(w-x).max(1) < 1e-9).any()]])      # the same loads with the streets empty, where the tester does not have them itself
        blow = lambda x: f"wind to {'west' if x[1] < 0 else 'east' if x[1] > 0 else 'north' if x[2] < 0 else 'south'}" if (x[1:3] != 0).any() else ''
        name, sides = [], 0
        for x in w:
            empty = self.crowd and x[3] == -1 and not (x[4:] != 0).any(); one = self.crowd and not empty and not blow(x) and (x[3:] != 0).any(); sides += bool(one); name.append(f'crowd on one side {sides}' if one else (blow(x) or ('weight' if empty else 'weight and crowd'))+(', streets empty' if empty else ''))
        self.names = name; self.mixed = w; self.forces = np.einsum('mc,cjk->mjk', w, self.Q); self.tips = {}; old = self.mix; self.mix = core.F(w); self.catching = set()
        try: got = self.gusts()
        finally: self.mix = old
        self.caught = sorted(self.catching); self.catching = None; c = self.c; e = np.flatnonzero(self.on); self.miss = np.zeros((len(w), c.nb))       # what the forces on each block leave over (kN): where that is much, nothing real holds the block in that load, and its forces mean nothing
        for m in range(len(w)): t = np.einsum('jk,jkx->jx', self.forces[m][e, :3], c.jf[e]); s = np.einsum('c,cbk->bk', w[m], self.f)[:, :3].copy(); np.add.at(s, c.jb[e], t); i = ~c.earth[e]; np.add.at(s, c.ja[e][i], -t[i]); self.miss[m] = np.linalg.norm(s, axis=1)
        lost = np.asarray(getattr(self, 'restless', ())); self.unrest = np.zeros(self.miss.shape, bool); self.unrest[:len(lost)] = lost; self.miss[self.unrest] = 1e9       # the tester found no rest for these: no result

    def _judge1(self, on, Q, Q0, mix, fl, pins):
        """gusts() asks this once for each load, when it has settled which feet are off the ground: the one place where those forces can be read."""
        if self.catching is None: return super()._judge1(on, Q, Q0, mix, fl, pins)
        f = sys._getframe(1).f_locals; m, jn, jb = f['m'], f['jn'], f['jb']; mine = f['mine'][jb]; self.forces[m][jn[mine]] = Q[0][jn[mine]]; self.catching.add(int(m)); wild = mine & ~f['fine'][jb]
        if wild.any():                                                       # something in this building goes over, and the forces of the whole building ran away with it: take them from before its leaning was added, when they still weigh what the building weighs
            q = np.zeros((len(jn), 6)); core.lib().joint_forces(core.C.c_long(len(jn)), core.P(f['ja']), core.P(jb), core.P(core.F(f['k'])), core.P(f['fr']), core.P(f['ra']), core.P(f['rb']), core.P(f['u']), core.P(q)); q[~f['on']] = 0; self.forces[m][jn[wild]] = q[wild]
        if f['over'].any(): self.tips[int(m)] = np.unique(self.c.pc[f['idx'][f['over']]]); self.forces[m][jn[f['over'][jb]]] = 0      # what tips over has no forces that mean anything: it is named, and not judged for that load
        z = np.zeros(self.c.nj); return z, z.astype('u1'), z.astype('u1')

    def _inside(self, on, Q, Q0, mix, ex):
        if self.catching is None: return super()._inside(on, Q, Q0, mix, ex)
        return np.zeros(self.c.nb), np.zeros(self.c.nb, 'u1')


def least(F, N):
    """The least friction with which the faces N (each from the ground to the foot) can give the force F between them. One face: along / square. inf: none is enough."""
    if len(N) == 1: n = F@N[0]; return float(np.linalg.norm(F-n*N[0])/n) if n > 1e-6 else math.inf
    size = np.linalg.norm(F); a = np.arange(24)*math.pi/12; side = [np.linalg.svd(n[None])[2][1:] for n in N]
    def holds(mu): return nnls(np.concatenate([n+mu*(np.cos(a)[:, None]*s[0]+np.sin(a)[:, None]*s[1]) for n, s in zip(N, side)]).T, F)[1] < 1e-3*size
    if not holds(20.): return math.inf
    lo, hi = 0., 20.
    for _ in range(18): mid = (lo+hi)/2; lo, hi = (lo, mid) if holds(mid) else (mid, hi)
    return hi


def faces(n, w):
    """the different faces among the normals n, each with its joints: two that turn less than 2 degrees from one another are one"""
    out = []
    for i in np.argsort(-w):
        k = next((q for q in out if q[0]@n[i] > .9994), None)
        if k: k[1].append(i)
        else: out.append([n[i], [i]])
    return out


def skin(boxes, step=.25, most=16):
    """points on the outside of the drawn boxes (middle, half sizes, axes as columns): place, way out, area, the same place on the opposite side, and half the patch each stands for"""
    P, N, A, O, S = [], [], [], [], []
    for c, h, R in boxes:
        for a in range(3):
            u, v = (a+1) % 3, (a+2) % 3; k = [max(1, min(most, math.ceil(2*h[q]/step))) for q in (u, v)]; g = [(np.arange(q)+.5)/q*2-1 for q in k]; U, V = (x.ravel() for x in np.meshgrid(*g))
            for s in (-1, 1): l = np.zeros((len(U), 3)); l[:, a] = s*h[a]; l[:, u] = U*h[u]; l[:, v] = V*h[v]; P.append(c+l@R.T); l[:, a] *= -1; O.append(c+l@R.T); N.append(np.tile(s*R[:, a], (len(U), 1))); A.append(np.full(len(U), 4*h[u]*h[v]/len(U))); S.append(np.tile(np.stack([R[:, u]*h[u]/k[0], R[:, v]*h[v]/k[1]]), (len(U), 1, 1)))
    return tuple(np.concatenate(x) for x in (P, N, A, O, S))


def walls(boxes, up, rock):
    """The faces of a drawn foot that can lean on rock, as seen along the ground: which way each looks, and its square metres. Only where the foot stands DEEP metres or more in rock, and the rock before it is THICK times as thick as that: a thin lip breaks off."""
    p, n, a, _, s = skin(boxes); f = n-(n@up)[:, None]*up; e = np.linalg.norm(f, axis=1); k = e > .3; p, n, a, f, e, s = p[k], n[k], a[k], f[k], e[k], s[k]
    if not len(p): return []
    ok = rock(p+n*.15); p, n, a, f, s = p[ok], n[ok], (a*e)[ok], f[ok]/e[ok][:, None], s[ok]; out = []
    for d, k in faces(f, a) if len(p) else ():
        l = s[k]@up; tall = s[k][np.arange(len(k)), np.abs(l).argmax(1)]; fine = np.concatenate([p[k]+tall*q for q in np.linspace(-1, 1, 21)]); y = fine[rock(fine+np.tile(n[k], (21, 1))*.15)]@up; deep = float(y.max()-y.min())+.01 if len(y) else 0.
        if deep < DEEP: continue
        good = np.ones(len(k), bool)
        for far in np.linspace(.15, THICK*deep, max(4, math.ceil(THICK*deep))): good &= rock(p[k]+n[k]*far)
        if good.any(): out.append((d, float(a[k][good].sum())))
    return out


def lean_on(h, rub, W):
    """The least pressure (kPa) on the walls W with which they and friction (rub kN, any way) give the push h along the ground. A wall only pushes back square to itself: one at the side is no help. Returns pressure, kN on walls, square metres used; inf: they can't."""
    if not W: return math.inf, 0., 0.
    u = h/np.linalg.norm(h); v = np.cross(u, W[0][0]); v = v if np.linalg.norm(v) > 1e-3 else np.cross(u, [.31, .87, .39]); up = v/np.linalg.norm(v); s = np.cross(up, u); a = np.arange(32)*math.pi/16; k = len(W)
    A = np.concatenate([np.stack([np.cos(a), np.sin(a)]), [[-d@u for d, _ in W], [-d@s for d, _ in W]], np.zeros((2, 1))], 1); less = np.zeros((k+1, 33+k)); less[0, :32] = 1; less[1:, 32:32+k] = np.eye(k); less[1:, -1] = [-m for _, m in W]
    r = linprog([0.]*32+[1e-6]*k+[1.], A_ub=less, b_ub=[rub]+[0.]*k, A_eq=A, b_eq=[np.linalg.norm(h), 0.], method='highs')
    if r.status != 0: return math.inf, 0., 0.
    q = r.x[32:32+k]; return float(r.x[-1]), float(q.sum()), float(sum(m for (_, m), x in zip(W, q) if x > 1e-3))


def socket(boxes, rock):
    """square metres of the drawn piece that lie in rock with rock on the opposite side too: let in, not only laid against it"""
    p, n, a, o, _ = skin(boxes, .25, 64); return float(a[rock(p+n*.15) & rock(o-n*.15)].sum())


def look(c, r, drawn, rock):
    """c: the city, r: Feet(c).go(). drawn(name) -> the boxes that piece is drawn as; rock(points) -> is there rock. Returns the resting feet and the held pieces."""
    ids = [p['id'] for p in c.pieces]; j = np.flatnonzero(c.outer & r.on & (c.isground[c.ja] != c.isground[c.jb])); ga = c.isground[c.ja[j]]; mine = np.where(ga, c.pc[c.jb[j]], c.pc[c.ja[j]]); land = np.where(ga, c.pc[c.ja[j]], c.pc[c.jb[j]]); s = np.where(ga, 1., -1.)
    F = np.einsum('mjk,jkx,j->mjx', r.forces[:, j, :3], c.jf[j], s); n = c.jf[j, 0]*s[:, None]; rest = c.jt[j] == 2; held = ~rest & ~c.lean[j]; mu = np.array([LIMIT.get(c.gmat[q], .6) for q in land]); w = c.area[j]
    # lumps: resting pieces cast to one another side by side
    feet = np.unique(mine[rest]); at = np.full(len(ids), -1); at[feet] = np.arange(len(feet)); a, b = c.pc[c.ja], c.pc[c.jb]; q = c.outer & r.on & (c.jt == 0) & (np.abs(c.jf[:, 0, 1]) < .7) & (at[a] >= 0) & (at[b] >= 0); m, lump = core.connected_components(core.csr_matrix((np.ones(q.sum()), (at[a[q]], at[b[q]])), (len(feet),)*2), False)
    free, tied = [], []
    if not len(feet): m = 0; lump = np.zeros(1, int)
    order = np.argsort(np.where(rest, lump[at[mine]], m), kind='stable'); order = order[rest[order]]; cut = np.searchsorted(lump[at[mine[order]]], np.arange(m+1)); by = collections.defaultdict(list); [by[p].append(i) for i, p in enumerate(mine) if held[i]]; tips = collections.defaultdict(list); [tips[p].append(k) for k, v in r.tips.items() for p in v]
    W = r.W; odd = np.zeros(m, bool)      # a foot that only rests can not be pulled down, nor pressed with more than there is: such forces are a fault of the sum, and no result
    heavy = 3*float(W.sum())+1
    def shares(J): V = faces(n[J], w[J]); N = [v[0] for v in V]; T = F[:, J].sum(1); return np.array([0. if np.linalg.norm(t) < SMALL or (len(N) == 1 and np.linalg.norm(t-t@N[0]*N[0]) < SMALL and t@N[0] > -SMALL) else least(t, N) for t in T]), T, N
    for k in range(m):
        J = order[cut[k]:cut[k+1]]; sh, T, N = shares(J); P = np.unique(mine[J]); B = np.isin(c.pc, P); loose = r.miss[:, B].sum(1) > .1*r.W[B].sum()+5; free_of = [x for x in np.flatnonzero(loose)]; sh[loose] = 0.; odd[k] = bool((((T@N[0]) < -.05*np.abs((T@N[0])[0])-SMALL) & (len(N) == 1) & ~loose).any() or np.linalg.norm(T, axis=1)[~loose].max(initial=0) > heavy); lim = float(mu[J].min()); i = int(sh.argmax()); up = N[0]; t = T[i]; dn = np.where(loose, T[0]@up, T@up); along = t-t@up*up; names = [ids[p] for p in P]
        q = dict(id=names[0] if len(names) == 1 else min(names, key=lambda x: (len(x), x)), pieces=names, at=(c.jp[j[J]]*w[J][:, None]).sum(0)/w[J].sum(), area=w[J].sum(), limit=lim, share=float(sh[i]), load=r.names[i], square=float(t@up)/1000, along=float(np.linalg.norm(along))/1000, rests=float(dn[0])/1000, least=float(dn.min())/1000, joints=j[J], over=np.flatnonzero(sh > lim).tolist(), ground=c.gmat[land[J[0]]])
        parts = {ids[p]: float(shares(J[mine[J] == p])[0].max()) for p in P} if len(P) > 1 else {}; q['alone'] = max(parts.values(), default=q['share']); q['lifts'] = bool((dn < max(1., .001*dn[0])).any()); q['tips'] = [r.names[x] for x in sorted({x for p in P for x in tips.get(p, ())} | set(free_of))]; q['unrest'] = [r.names[x] for x in np.flatnonzero(r.unrest[:, B].any(1))]
        say = 'no result' if odd[k] else 'fails' if sh[i] > lim else 'tips' if q['tips'] else 'near' if sh[i] > NEAR*lim else 'holds'
        if say == 'fails':                                                   # friction is not enough: is it drawn sunk into rock on the side it is pushed to?
            worst = (-1., None); W = [w_ for y in names for w_ in walls(drawn(y), up, rock)]
            for x in np.flatnonzero(sh > lim):
                v = T[x]; e = v@up; h = v-e*up; short = np.linalg.norm(h)-lim*max(e, 0); push = -h/max(np.linalg.norm(h), 1e-9); z, takes, face = lean_on(h, lim*max(e, 0), W) if e > -1 else (math.inf, 0., 0.)
                if z/KEY > worst[0]: worst = (z/KEY, dict(needs=float(short)/1000, takes=takes/1000, face=face, press=min(z, 1e6), open=not math.isfinite(z), load=r.names[x], push=push.tolist()))
            q['key'] = worst[1]; say = 'keyed' if worst[0] <= 1 else 'fails'
        if say in ('fails', 'near', 'keyed'):                                 # who pushes it: the pieces it touches, by their sideways force in that load
            x = np.flatnonzero(r.on & c.outer & (np.isin(c.pc[c.ja], P) != np.isin(c.pc[c.jb], P)) & ~c.isground[c.ja]); own_ = np.isin(c.pc[c.jb[x]], P); v = np.einsum('jk,jkx,j->jx', r.forces[i, x, :3], c.jf[x], np.where(own_, 1., -1.)); other = np.where(own_, c.pc[c.ja[x]], c.pc[c.jb[x]]); sums = {ids[o]: v[other == o].sum(0)/1000 for o in np.unique(other)}
            q['pushed'] = [dict(by=o, force=f_.tolist()) for o, f_ in sorted(sums.items(), key=lambda t_: -math.hypot(t_[1][0], t_[1][2]))[:3]]
        q['say'] = say; also = [i_ for p in P for i_ in by.get(p, ())]; q['held'] = bool(also); free.append(q)
    for p, J in by.items():
        J = np.array(J); V = faces(n[J], w[J]); best = (0., 0., 0., 0, np.zeros(3))
        for up, k in V:
            T = F[:, J[k]].sum(1); e = T@up; h = np.linalg.norm(T-e[:, None]*up, axis=1); pull = np.maximum(-e, 0); slip = np.maximum(h-mu[J].min()*np.maximum(e, 0), 0); z = np.hypot(pull, slip); i = int(z.argmax())
            if z[i] > best[0]: best = (float(z[i]), float(pull[i]), float(slip[i]), i, -T[i]/1000)
        hold = socket(drawn(ids[p]), rock) if best[0] > SMALL else 0.; kind = 'anchored' if c.anchor[j[J]].any() else 'cast' if (c.jt[j[J]] == 0).any() else 'cable' if c.cab[j[J]].any() else 'pinned'
        tied.append(dict(id=ids[p], how=kind, at=(c.jp[j[J]]*w[J][:, None]).sum(0)/w[J].sum(), area=float(w[J].sum()), pull=best[1]/1000, push=best[2]/1000, force=[round(float(v), 3) for v in best[4]], load=r.names[best[3]], into=hold, bond=best[0]/max(hold, 1e-9), say='friction does' if best[0] <= SMALL else 'let in' if best[0] <= BOND*hold else 'too little let in' if hold > .05 else 'nothing drawn'))
    return sorted(free, key=lambda q: -q['share']/q['limit']), sorted(tied, key=lambda q: -math.hypot(q['pull'], q['push']))


def solve(c, drawn, rock, log=lambda *a: None, tries=None): 
    was = getattr(core, 'GUST_TRIES', None); r = Feet(c, drawn, rock, log=log)
    if tries and was: core.GUST_TRIES = tries
    elif tries: r.tries = tries
    try: return r.go()
    finally:
        if was: core.GUST_TRIES = was


# ------------------------------------------------------------------ the joined city
def frame(a, b, deep, wide):
    """a box whose line a to b is the middle of its top face"""
    a, b = np.array(a, float), np.array(b, float); L, R = core.frame(a, b); return (a+b)/2-R[:, 1]*deep/2, np.array([L, deep, wide])/2, R


def origin(i, by):
    """the piece of the plan that a piece of the tester was made from, or None"""
    if (m := re.match(r'pad\.(.+)([ab])$', i)) and m[1]+'.strut'+m[2] in by: return m[1]+'.strut'+m[2]
    i = re.sub(r'^(grout|stub)\.', '', i)
    while i not in by and '.' in i: i = i.rsplit('.', 1)[0]
    return i if i in by else None


def shapes(P):
    """name -> the boxes a piece of the plan is drawn as"""
    by = {q['id']: q for q in P}; memo = {}
    def drawn(i):
        q = by.get(origin(i, by))
        if not q: return []
        if q['id'] in memo: return memo[q['id']]
        lines = [w for w in q.get('raw') or () if 'from' in w and w['kind'] != 'arch' and q['kind'] == 'raker'][:1]
        if lines: w = lines[0]; out = [frame(w['from'], w['to'], w['size'][1], w['size'][0])]
        elif q.get('seg'): a, b, deep, wide = q['seg']; (m, h, R) = frame(a, b, deep, wide); out = [(m+R[:, 1]*deep/2, h, R)]
        elif q.get('ends3') and not q.get('truss'): m, h, R = frame(*q['ends3'], q['size'][1], q['size'][2]); out = [(m+R[:, 1]*q['size'][1]/2, h, R)]
        elif q.get('ends3'): out = [frame(*q['ends3'], q['size'][1], q['size'][2])]
        else: t = math.radians(q['yaw']); out = [(np.array(q['c'], float), np.array(q['size'], float)/2, np.array([[math.cos(t), 0, math.sin(t)], [0, 1, 0], [-math.sin(t), 0, math.cos(t)]]))]
        memo[q['id']] = out; return out
    return drawn


def land(ALL, ground):
    """points -> is there rock, by the land as it is drawn: a grid of 2 m, less the rooms cut into it. Outside the grid the plan's hill"""
    a = np.load(ALL+'/prims.npy', mmap_mode='r'); g = np.asarray(a[(a[:, 0] == 5) & (a[:, 9] == 5)], float); g = g[np.abs(np.stack([g[:, 4], g[:, 7], g[:, 6], g[:, 16]])).max(0) < 4]; v = np.concatenate([g[:, 1:4], g[:, 1:4]+g[:, 4:7], g[:, 1:4]+np.stack([g[:, 7], g[:, 8], g[:, 16]], 1)])
    k = np.round(v[:, [0, 2]]/2).astype(int); lo = k.min(0); H = np.full(k.max(0)-lo+1, np.nan); H[tuple((k-lo).T)] = v[:, 1]; holes, rooms = np.load(ALL+'/holes.npy').reshape(-1, 8), np.load(ALL+'/voids.npy')[:, :6]
    def rock(p):
        p = np.asarray(p, float); f = p[:, [0, 2]]/2-lo; i = np.floor(f).astype(int); t = f-i; ok = ((i >= 0) & (i < np.array(H.shape)-1)).all(1); y = np.full(len(p), np.nan); q, u = i[ok], t[ok]
        y[ok] = (H[q[:, 0], q[:, 1]]*(1-u[:, 0])+H[q[:, 0]+1, q[:, 1]]*u[:, 0])*(1-u[:, 1])+(H[q[:, 0], q[:, 1]+1]*(1-u[:, 0])+H[q[:, 0]+1, q[:, 1]+1]*u[:, 0])*u[:, 1]
        for m in np.flatnonzero(np.isnan(y)): y[m] = float(ground(p[m, 0], p[m, 2]))
        out = p[:, 1] < y
        for h in holes: d = p-h[:3]; x, z = d[:, 0]*h[6]-d[:, 2]*h[7], d[:, 0]*h[7]+d[:, 2]*h[6]; out &= ~((np.abs(d[:, 1]) < h[4]) & (np.abs(x) < h[3]) & (np.abs(z) < h[5]))
        for r in rooms: out &= ~((p[:, 0] > r[0]) & (p[:, 0] < r[1]) & (p[:, 1] > r[2]) & (p[:, 1] < r[3]) & (p[:, 2] > r[4]) & (p[:, 2] < r[5]))
        return out
    return rock


def compass(v): return ' and '.join([w for w, e in (('west', -v[0]), ('east', v[0]), ('north', -v[2]), ('south', v[2])) if e > .3]) or 'below'
def family(i): return re.sub(r'\d+', '#', i)


def main():
    opt = dict(a.split('=', 1) for a in sys.argv[1:]); D = os.path.abspath(os.environ.get('JOIN_DIR', '.')); ALL, OUT = D+'/all', os.path.abspath(opt.get('out', D)); os.makedirs(OUT, exist_ok=True); os.environ['COLLAPSE'] = os.path.dirname(FAST)+'/collapse'; os.environ['WIND'] = opt.get('wind', os.environ.get('WIND', '1')); os.chdir(ALL); sys.path.insert(0, ALL); sys.argv = ['teststand.py']; import teststand as T
    t0 = time.time(); parts = opt.get('parts', 'all'); sel = json.loads(json.dumps(T.pick(parts))); d, _ = T.export(sel, parts); c0 = T.City(json.loads(json.dumps(d)), log=lambda *a: None); T.touching(d, c0); T.set_wind(d, c0); d = T.double(d, float(opt.get('load', 1))); t1 = time.time(); print(f'   read in {t1-t0:.0f} s', flush=True)
    rock = land(ALL, T.ground); c = T.wind.put(T.City(d, log=lambda *a: None)); r = solve(c, shapes(T.PC), rock, lambda *a: print(*a, flush=True)); t2 = time.time(); free, tied = r.free, r.tied; own = {q['id']: q['own'] for q in T.PC}
    for q in free: q.pop('joints'); q['over'] = [r.names[i] for i in q['over']]
    for q in (*free, *tied): q['own'] = own.get(origin(q['id'], own), '?')
    j = c.outer & c.isground[c.ja] & ~c.isground[c.jb] & ~c.lean; some = {c.pieces[p]['id'] for p in np.unique(c.pc[c.jb[j]])}; had = {i for q in free for i in q['pieces'] if q['say'] != 'tips'} | {q['id'] for q in tied}; tipping = {i: '; '.join(f'{w}: '+', '.join(L) for w, L in (('the tester found no rest for its building', q['unrest']), ('its building goes over', [x for x in q['tips'] if x not in q['unrest']])) if L) for q in free if q['say'] == 'tips' for i in q['pieces']}; mad = {i for q in free if q['say'] == 'no result' for i in q['pieces']}; alive = {c.pieces[p]['id'] for p in np.unique(c.pc[r.alive])}; num = {q['id']: i for i, q in enumerate(c.pieces)}; left = np.zeros(len(c.pieces)); np.add.at(left, c.pc, r.miss.max(0)); W = np.zeros(len(c.pieces)); np.add.at(W, c.pc, r.W); opened = sorted(i for i in some-had if i in alive and i not in tipping and i not in mad and left[num[i]] <= .1*W[num[i]]+5); had |= set(opened)      # they touch rock, but the touch opens under their own weight and the rest of the building carries them: nothing rests there that could slide
    none = [dict(piece=i, owner=own.get(origin(i, own), '?'), at=c.pcen[num[i]], why=tipping[i] if i in tipping else 'the sum gave forces that can not be' if i in mad else 'fell before the first sum' if i not in alive else 'touched the ground only where the tester let go before its first sum') for i in sorted((some-had) | mad)]; n = collections.Counter(q['say'] for q in free); h = collections.Counter(q['say'] for q in tied); V = json.load(open(ALL+'/../versions.json')) if os.path.exists(ALL+'/../versions.json') else {}
    total = dict(feet=len(free), fails=n['fails'], noResult=len(none), open=len(opened), near=n['near'], keyed=n['keyed'], settles=n['settles'], tips=n['tips'], holds=n['holds'], lifts=sum(q['lifts'] for q in free), held=len(tied), heldByNothingDrawn=h['nothing drawn'], heldByTooLittle=h['too little let in'], letIn=h['let in'], frictionDoes=h['friction does'], version=V.get('id'), commit=V.get('commit'), parts=parts, load=float(opt.get('load', 1)), wind=float(os.environ['WIND']))
    tidy = lambda v: round(v, 3) if isinstance(v, float) and math.isfinite(v) else 999 if isinstance(v, float) else tidy(float(v)) if isinstance(v, np.floating) else [tidy(x) for x in v] if isinstance(v, (list, np.ndarray)) else {k: tidy(x) for k, x in v.items()} if isinstance(v, dict) else v
    slide = [dict(piece=q['id'], owner=q['own'], at=q['at'], share=q['share'], limit=q['limit'], case=q['load'], pushed=q['pushed'], slips=q['slips']) for q in free if q['say'] == 'fails']
    json.dump(dict(version=V.get('id'), tester=TESTER, slide=[tidy(q) for q in slide], noResult=[tidy(q) for q in none], open=opened, sum=total, feet=[tidy(q) for q in free], held=[tidy(q) for q in tied], errors=len(c.err)), open(f"{OUT}/slide{'' if parts == 'all' else '-'+re.sub(r'[^a-z0-9]+', '-', parts)}.json", 'w'), indent=0)
    where = lambda q: ', '.join(f'{v:.0f}' for v in q['at']); share = lambda v: f'{v:.2f}' if v < 99 else 'lifted'; m = int(opt.get('n', 30))
    print(f"{len(c.pieces)} pieces, {c.nb} blocks, {c.nj} joints; {t1-t0:.0f} s to read, {t2-t1:.0f} s for the forces. Loads worked out again with feet off the ground: {len(r.caught)} of {len(r.names)}. Input errors {len(c.err)} {c.err[:2]}")
    for say in ('fails', 'no result', 'near', 'keyed', 'settles', 'tips'):
        L = [q for q in free if q['say'] == say]
        for q in L[:m]: k = q.get('key'); z = q.get('slips'); print(f"foot {say.upper():8s}{q['own']:9s}{q['id']}{f' and {len(q['pieces'])-1} more' if len(q['pieces']) > 1 else ''} at {where(q)}: share {share(q['share'])} of {q['limit']:.2f}, {q['square']:.2f} MN down, {q['along']:.2f} sideways, {q['load']}{'; nothing in front of it: open to '+compass(k['push']) if k and k['open'] else f'; {k['needs']:.2f} MN too much, {k['takes']:.2f} on {k['face']:.1f} m2 of rock' if k else ''}{f'; free to slip it moves {z['metres']*100:.1f} cm{'' if z['rest'] and z['over'] <= 1.03 else ' and does not come to rest'}, {z['breaks']} places break near it' if z else ''}{'; pushed by '+', '.join(f'{w_['by']} {math.hypot(w_['force'][0], w_['force'][2]):.2f} MN' for w_ in q['pushed'][:2]) if q.get('pushed') else ''}{'; also tied to rock' if q['held'] else ''}{'; TIPS '+q['tips'][0] if q['tips'] else ''}")
        if len(L) > m: print(f'   and {len(L)-m} more that are {say}')
    for q in none: print(f"foot NO RESULT {q['owner']:9s}{q['piece']} at {where(q)}: {q['why']}")
    G = collections.defaultdict(list); [G[q['own'], family(q['id']), q['how'], q['say']].append(q) for q in tied if q['say'] in ('nothing drawn', 'too little let in')]
    for (o, f, how, say), L in sorted(G.items(), key=lambda t: -max(math.hypot(q['pull'], q['push']) for q in t[1]))[:m]: q = L[0]; print(f"HELD {o:9s}{len(L):4d} like {q['id']} at {where(q)}: {how}, {say}; {q['pull']:.2f} MN of pull and {q['push']:.2f} of push past friction, {q['load']}{f'; {q['into']:.1f} m2 let in, {q['bond']:.0f} kPa' if q['into'] else ''}")
    print(f"FEET {total['feet']}: {n['fails']} slide, {n['near']} near, {n['keyed']} held by the rock they are sunk in, {n['settles']} settle against their own building, {n['tips']} under what tips, {len(none)} with NO RESULT (they count as failed), {len(opened)} only touch rock and are carried by the rest of their building, {n['holds']} hold; {total['lifts']} lift in some load. HELD by more than friction {len(tied)}: {h['friction does']} need none of it, {h['let in']} are let in far enough, {h['too little let in']} too little, {h['nothing drawn']} by nothing that is drawn")
    return 1 if n['fails'] or none else 0


if __name__ == '__main__': sys.exit(main())
