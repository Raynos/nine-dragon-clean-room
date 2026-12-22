"""The rock round the main tower's shaft in its real shape: the supper hall on one side only, with its walls, piers and roof. ring.py's sum in three dimensions.

    python ring3.py CITY_ALL [storm=RUN] [hall=1] [wall=-199] [hold=0.5] [fine=1]      CITY_ALL: the joined city's folder all/ (for the rock's surface). RUN: its storm, for the load on each of the 32 rafts
    python ring3.py check                                                     one block under pressure from all sides, and a straight wall against ring.py and the textbook

The rock is cut into blocks round the shaft's middle, fine on the west and coarse on the east. Rock and concrete give way by friction and hold (Mohr-Coulomb, no swelling); both are divided by the safety, and the largest safety at which it all comes to rest is the answer.
hold: how much sound granite holds together, MPa. 0.5 is the coordinator's number and is not to be raised because a place needs it.
IT ERRS TO THE UNSAFE SIDE: the coarser the blocks, the stronger the rock looks (a wall 20 m high by a quarter in blocks of 2.5 m, by an eighth in 1.25 m). So never trust one size: run fine=1 and fine=1.5 and draw the line on to blocks of no size.
hall=0: the same blocks without the hall. That must come close to ring.py's figure, or this sum is worth nothing.
wall: how high the concrete wall in the shaft goes; -246 is none.
Left out: cracks that are there already, water, the time while it is dug, the houses that stand on the rock beside the rafts, and the nave's own piers (its hollow is cut without them, which is worse than the drawing).
At the edges between rock and concrete a block takes the mean by share, as the blocks are 2 to 5 m wide and the hall's walls 1.2 m."""
import ctypes, json, math, os, subprocess, sys, tempfile, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
TX, TZ, A, IN, OUT, TOP, BED, UNDER = 2., 4., 32., 35.6, 53., -186., -246., -192.      # the shaft's middle and radius, the rafts' inner and outer edge, the valley floor, the shaft's floor, the rafts' underside
E, NU, RHO, CONC, ECO, RCO, WANT = 3e7, .25, 26., 5000., 3e7, 25., 1.5
X0, X1, Z0, Z1, LO, HI, ROOF = -80., -55., -45., 8., -243.6, -203., -197.; ROWS, PIERS = (-73.4, -61.6), (-41., -33., -25., -17., -9.5, -2.)      # the supper hall, as missionrooms.py draws it


def lib():
    so = os.path.join(tempfile.gettempdir(), f'ring3-{os.getuid()}-{int(os.path.getmtime(HERE+"/ring3.c"))}.so')
    if not os.path.exists(so): subprocess.run(['cc', '-O3', '-ffast-math', '-shared', '-fPIC', HERE+'/ring3.c', '-o', so], check=True)
    L = ctypes.CDLL(so); L.run.restype = ctypes.c_long; return L


def cut(X):
    """X[i, j, k, 3]: the corners of blocks in rows. Corners, blocks, and for each block the change of shape at its 8 points inside"""
    n = np.arange(np.prod(X.shape[:3])).reshape(X.shape[:3]); c = [n[a:n.shape[0]-1+a, b:n.shape[1]-1+b, k:n.shape[2]-1+k].ravel() for a, b, k in ((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1))]; return X.reshape(-1, 3), np.stack(c, 1)


def shape(P, el):
    s = np.array([(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)], float); G, W = np.zeros((len(el), 8, 8, 3)), np.zeros((len(el), 8)); C = P[el]
    for p, x in enumerate(s/math.sqrt(3)):
        t = 1+s*x; D = np.stack([s[:, 0]*t[:, 1]*t[:, 2], s[:, 1]*t[:, 0]*t[:, 2], s[:, 2]*t[:, 0]*t[:, 1]], 1)/8; J = np.einsum('ia,eib->eab', D, C); W[:, p] = np.linalg.det(J); G[:, p] = np.einsum('ia,eba->eib', D, np.linalg.inv(J))
    assert (W > 0).all(), 'a block is turned inside out'; return G, W


class Body:
    """Blocks with their stuff, load and holds. fix: 1 where a corner may not move in that direction"""
    def __init__(self, P, el, e, rho, fix, more=None, open_=1e-4):
        self.open = open_      # the share of all load that may still hang open when it counts as at rest
        self.L = lib(); used = np.zeros(len(P), bool); used[el.ravel()] = True; new = np.cumsum(used)-1; self.P, self.el = P[used], np.ascontiguousarray(new[el], 'i4'); self.G, self.W = shape(self.P, self.el); self.lam, self.mu = e*NU/(1+NU)/(1-2*NU), e/2/(1+NU); n = len(self.P); f = np.zeros((n, 3)) if more is None else more[used].copy()
        s = np.array([(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)], float); N = np.array([np.prod(1+s*x, 1)/8 for x in s/math.sqrt(3)]); np.add.at(f[:, 1], self.el, -np.einsum('ep,pi->ei', self.W, N)*rho[:, None])
        g = np.linalg.norm(self.G, axis=3); m = np.zeros(n); np.add.at(m, self.el, .5*(self.lam+2*self.mu)[:, None]*np.einsum('ep,epi,ep->ei', self.W, g, g.sum(2))); # a quarter of the row would do without damping; a corner that brakes gets 1.8 times the force
        self.f, self.fix, self.m = np.ascontiguousarray(f), np.ascontiguousarray(fix[used], 'u1'), np.repeat(m, 3)
        self.u, self.v, self.S = np.zeros((n, 3)), np.zeros((n, 3)), np.zeros((len(self.el), 8, 6))

    def go(self, c, sn, steps, each=100):
        h, b = np.zeros(steps//each), np.zeros(steps//each); d, l, p = ctypes.c_double, ctypes.c_long, lambda a: a.ctypes.data_as(ctypes.c_void_p); c, sn = np.ascontiguousarray(c, float), np.ascontiguousarray(np.broadcast_to(sn, len(self.el)), float); lam, mu = np.ascontiguousarray(self.lam), np.ascontiguousarray(self.mu)
        gave = self.L.run(l(len(self.P)), l(len(self.el)), p(self.el), p(self.G), p(self.W), p(lam), p(mu), p(c), p(sn), p(self.f), p(self.fix), p(self.m), p(self.u), p(self.v), p(self.S), l(steps), l(each), d(.8), p(h), p(b), l(int(os.environ.get('THREADS', '1')))); return h, b, gave

    def firm(self, tell=False):
        """The body at rest while nothing gives way: where every trial starts from"""
        for turn in range(60):
            h, b, _ = self.go(np.full(len(self.el), 1e12), .5, 500)
            assert np.isfinite(h).all() and h[-1] > 0 and b[-1] < 10, 'the firm body blew up'
            if b[-1] < min(1e-5, self.open/2): break
        if tell: print(f'   firm: at rest after {500*(turn+1)} steps, {b[-1]:.1e} of the load open, settles by {1e3*h[-1]:.1f} mm', flush=True)
        assert b[-1] < self.open, 'the firm body does not come to rest'; self.v[:] = 0; self.rest = self.S.copy()

    def stands(self, hold, safe, phi=45., most=30000):
        """hold: kPa for each block. At rest when what has given way no longer grows: under 1% in the last fifth, and next to nothing out of balance. A body that breaks flows on evenly"""
        self.S[:] = self.rest; self.u[:] = 0; self.v[:] = 0; H = []
        while len(H)*100 < most:
            h, b, gave = self.go(hold/safe, math.sin(math.atan(math.tan(math.radians(phi))/safe)), 1000); H += h.tolist(); k = len(H)
            if not np.isfinite(h).all() or h.max() > 5 or not h[-1] > 0: self.end = (H[-1], b[-1], gave, k*100); return False
            if k >= 20 and b[-1] < self.open and abs(H[-1]-H[-1-k//5]) <= .01*H[-1]+1e-7: self.end = (H[-1], b[-1], gave, k*100); return True
        self.end = (H[-1], b[-1], gave, len(H)*100); return False


def safety(body, hold, lo=.8, hi=4., n=6):
    if not body.stands(hold, lo): return 0.
    if body.stands(hold, hi): return hi
    for _ in range(n):
        m = math.sqrt(lo*hi); ok = body.stands(hold, m); print(f'      safety {m:.2f}: {"at rest" if ok else "gives way"}, moved {1e3*body.end[0]:.1f} mm, {body.end[1]:.0e} of the load open, {body.end[3]} steps', flush=True); lo, hi = (m, hi) if ok else (lo, m)
    return lo


def tower(city, storm=None, hall='1', wall='-199', hold='.5', fine='1'):
    sys.path.insert(0, os.path.abspath(city)); from ground import height; k_ = float(fine); L = lambda a, b, n: np.linspace(a, b, max(2, round((n-1)*k_)+1))
    r = np.r_[L(32, 35.6, 3), L(35.6, 53, 7)[1:], L(53, 57, 3)[1:], L(57, 87, 11)[1:], 87*1.25**np.arange(1, 5)]; t = np.radians(np.r_[L(110, 250, 29), np.linspace(250, 470, 18)[1:-1]]); t = np.r_[t, t[0]+2*math.pi]; y = np.r_[-420, -350, -305, -278, -262, -252, L(-246, -203, 14), -200, -197, -194.5, -192, -189, -186]
    X = np.zeros((len(r), len(t), len(y), 3)); X[..., 0] = TX+(r[:, None]*np.cos(t))[..., None]; X[..., 2] = TZ+(r[:, None]*np.sin(t))[..., None]; X[..., 1] = y; P, el = cut(X); T = len(t)-1; ny = len(y); idx = np.arange(len(P)).reshape(X.shape[:3]); same = np.arange(len(P)); same[idx[:, T].ravel()] = idx[:, 0].ravel(); el = same[el]
    # the plug under the shaft's floor: blocks from the middle out to 32 m, pushed together to a line in the middle
    rr = np.array([4., 14., 23., 32.]); k = y <= BED; X2 = np.zeros((4, len(t), k.sum(), 3)); X2[..., 0] = TX+(rr[:, None]*np.cos(t))[..., None]; X2[..., 2] = TZ+(rr[:, None]*np.sin(t))[..., None]; X2[..., 1] = y[k]; P2, e2 = cut(X2); i2 = np.arange(len(P2)).reshape(X2.shape[:3]); s2 = np.arange(len(P2))+len(P); s2[i2[:, T].ravel()] = i2[:, 0].ravel()+len(P); s2[i2[3, :T].ravel()] = same[idx[0, :T][:, k].ravel()]; s2[i2[3, T].ravel()] = same[idx[0, 0][k].ravel()]; P, el = np.vstack([P, P2]), np.vstack([el, s2[e2]])      # a pipe of 4 m stays free in its middle, far below what matters
    if np.linalg.det(np.stack([P[el[0, b]]-P[el[0, 0]] for b in (1, 3, 4)])) < 0: el = el[:, [0, 3, 2, 1, 4, 7, 6, 5]]
    q = np.linspace(-1, 1, 6)[:-1]+.2; q = np.array([(a, b, c) for a in q for b in q for c in q]); s = np.array([(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)], float)
    N = np.prod(1+q[:, None]*s[None], 2)/8; Q = np.einsum('qi,eik->eqk', N, P[el]); x, h, z = Q[..., 0], Q[..., 1], Q[..., 2]; rad = np.hypot(x-TX, z-TZ); _, one, back = np.unique(np.round(x.ravel(), 3)*1e6+np.round(z.ravel(), 3), return_index=True, return_inverse=True); g = height(x.ravel()[one], z.ravel()[one])[0][back.ravel()].reshape(x.shape); rock = (h < np.where(rad < 70, TOP, np.minimum(g, TOP))) & ~((rad < A) & (h > BED)); conc = np.zeros(rock.shape, bool); extra = np.zeros(len(el))
    rock &= ~((rad > IN) & (rad < OUT) & (h > UNDER)); lined = (rad < IN) & (rad > A) & (h > BED) & (h < float(wall)); conc |= lined
    void = np.zeros(rock.shape, bool)
    if hall == '1':
        room = (x > X0) & (x < X1) & (z > Z0) & (z < Z1) & (h > LO) & (h < HI); w = 1.2; walls = room & ((x < X0+w) | (x > X1-w) | (z > Z1-w) | ((z < Z0+w) & (x < -70))); piers = room & np.any([(abs(x-a) < 1.8) & (abs(z-b) < 1.8) for a in ROWS for b in PIERS], 0); roof = (x > X0) & (x < X1) & (z > Z0) & (z < Z1) & (h >= HI) & (h < ROOF); conc |= walls | piers | roof; void |= room & ~walls & ~piers; void |= (x > -70) & (x < -36) & (z > -175) & (z < -45) & (h > -246) & (h < -203); void |= (x > -76) & (x < -48) & (z > 46) & (z < 150) & (h > -240) & (h < -187); extra = 180*((x > X0) & (x < X1) & (z > Z0) & (z < Z1) & (h > TOP-3)).mean(1)      # 180 kPa of river or houses over it, on the uppermost 3 m
    rock &= ~conc & ~void; full = conc | rock; a, b = rock.mean(1), conc.mean(1); keep = a+b > .3; el, a, b, extra = el[keep], a[keep], b[keep], extra[keep]; e = E*a+ECO*b; rho = RHO*a+RCO*b+extra/3.; c = float(hold)*1e3*a+CONC*b
    R = np.full(32, 277.)*1e3; note = 'all 277 MN'
    if storm:
        S = np.load(storm+'/pushes.npz'); S = {k: S[k] for k in ('ids', 'ja', 'jb', 'pc', 'pos', 'Q', 'mix')}; ids = S['ids'].astype(str); j = np.flatnonzero(S['ja'] < 0); own = ids[S['pc'][S['jb'][j]]]; V = np.stack([[np.einsum('c,cj->j', m, S['Q'][:, j[own == f'lantern.raft{i}'], 0]).sum() for i in range(32)] for m in S['mix']]); pos = np.stack([S['pos'][S['jb'][j[own == f'lantern.raft{i}']]].mean(0) for i in range(32)]); west = np.cos(np.arctan2(pos[:, 2]-TZ, pos[:, 0]-TX)-math.pi) > .7; w_ = int(V[:, west].sum(1).argmax()); R = V[w_]; note = f'the load case that presses hardest on the west ones: {R[west].min()/1e3:.0f} to {R[west].max()/1e3:.0f} MN there, {R.sum()/1e3:.0f} in all'; ang = np.degrees(np.arctan2(pos[:, 2]-TZ, pos[:, 0]-TX)) % 360
    else: ang = np.arange(32)*360/32
    f = np.zeros((len(P), 3)); lay = [(i, i+1) for i in range(len(r)-1) if IN-.01 <= r[i] and r[i+1] <= OUT+.01]; ky = int(np.argmin(abs(y-UNDER))); area = 0; parts = []
    for i, i1 in lay:
        for jt in range(T):
            nd = [same[idx[i, jt, ky]], same[idx[i1, jt, ky]], same[idx[i1, (jt+1) % T, ky]], same[idx[i, (jt+1) % T, ky]]]; ar = (r[i1]**2-r[i]**2)/2*(t[jt+1]-t[jt]); parts.append((nd, ar, math.degrees((t[jt]+t[jt+1])/2) % 360))
    near = np.array([np.argmin(abs((ang-p[2]+180) % 360-180)) for p in parts]); share = np.array([R[k_] for k_ in near]); ar = np.array([p[1] for p in parts]); q_ = share*ar; q_ *= R.sum()/q_.sum()
    for (nd, _, _), w_ in zip(parts, q_): f[nd, 1] -= w_/4
    d = np.hypot(P[:, 0]-TX, P[:, 2]-TZ); fix = np.zeros((len(P), 3), 'u1'); fix[P[:, 1] < y[0]+.01] = 1; edge = d > r[-1]-.01; fix[edge] |= np.array([1, 0, 1], 'u1')
    seen = np.zeros(len(P), bool); seen[el.ravel()] = True; assert seen[np.unique([n for p in parts for n in p[0]])].all(), 'a raft stands on nothing'
    body = Body(P, el, e, rho, fix, f, 2e-5);      # that's 17 MN of the whole mountain's 851,000, a thousandth of what stands on the ring
    print(f'{len(el)} blocks, {len(body.P)} corners; hall {"as drawn" if hall == "1" else "left out"}, wall in the shaft up to {wall}, rock holds {hold} MPa. Rafts: {note}', flush=True); body.firm(True); s_ = safety(body, c); print(f'   SAFETY {s_:.2f}, wanted {WANT}', flush=True); return s_


def check():
    bad = 0; X = np.stack(np.meshgrid([0., 1.], [0., 1.], [0., 1.], indexing='ij'), -1); P, el = cut(X); c, N = 500., (1+math.sin(math.pi/4))/(1-math.sin(math.pi/4)); side = 300.; want = N*side+2*c*math.sqrt(N)
    for k, stay in ((.97, True), (1.03, False)):
        f = np.zeros((8, 3)); f[P[:, 1] > .5, 1] = -k*want/4; f[P[:, 0] > .5, 0] = -side/4; f[P[:, 2] > .5, 2] = -side/4; fix = (P < .5).astype('u1'); B = Body(P, el, np.full(1, E), np.zeros(1), fix, f); B.firm(); ok = B.stands(np.full(1, c), 1.) == stay; bad += not ok; print(f'one block, {side:.0f} kPa from the sides, pressed with {k:.0%} of the {want:.0f} kPa it bears: {"stands" if stay == ok else "gives way"}', '' if ok else '  WRONG')
    for phi, want, tries in ((0., 138., (100., 190.)), (45., 57., (30., 75.))):
        need = []
        for h in (2.5, 1.25):      # blocks can only bend in their own ways, so the coarser they are the stronger the rock looks. Two sizes show how much
            x = np.r_[np.arange(0, 21, 2.5), np.arange(20+h, 40.1, h), 40+2*1.4**np.arange(1, 8)]; y = np.r_[-40, -34, -29, -26, -23, np.arange(-20, .1, h)]; P, el = cut(np.stack(np.meshgrid(x, y, [0., 1.5], indexing='ij'), -1)); m = P[el].mean(1); el = el[(m[:, 0] > 20) | (m[:, 1] < -20)]; fix = np.zeros((len(P), 3), 'u1'); fix[:, 2] = 1; fix[(P[:, 0] == 0) | (P[:, 0] == x[-1]), 0] = 1; fix[P[:, 1] == -40] = 1; B = Body(P, el, np.full(len(el), E), np.full(len(el), RHO), fix); B.firm(); lo, hi = tries
            for _ in range(5): c = math.sqrt(lo*hi); lo, hi = (lo, c) if B.stands(np.full(len(B.el), c), 1., phi) else (c, hi)
            need.append(math.sqrt(lo*hi))
        on = 2*need[1]-need[0]; ok = need[0] < need[1]*1.02 and abs(on/want-1) < .12; bad += not ok; print(f'a straight wall 20 m high, friction {phi:.0f} degrees, needs {need[0]:.0f} kPa in blocks of 2.5 m, {need[1]:.0f} in blocks of 1.25 m, drawn on to none {on:.0f}; by the textbook {want:.0f}, by ring.py {144 if not phi else 67}', '' if ok else '  WRONG', flush=True)
    print(bad, 'wrong'); return bad


if __name__ == '__main__':
    if sys.argv[1:] == ['check']: sys.exit(check() > 0)
    if len(sys.argv) < 2: sys.exit(__doc__)
    tower(sys.argv[1], **dict(a.split('=', 1) for a in sys.argv[2:]))
