"""Collapse tester: does a city of structural pieces stand up, and what falls if part of it is blown out?

A game-design check, NOT engineering. Every piece is cut into stiff blocks joined by springs, the whole city is solved as one
sparse system, and each joint and each block is compared with a stated limit. What fails is taken out, its load moves on, repeat.
Metres, kilonewtons, y up (x east, z south, as in the game). The input format is described in FORMAT below and in the document.
"""
import ctypes as C, json, math, os, subprocess, sys, time
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import breadth_first_order, connected_components

HERE = os.path.dirname(os.path.abspath(__file__))

FORMAT = """
A city is one JSON file (or the same thing as a Python dict). Metres, kilonewtons, y up, x east, z south.

{ "name": "my block",
  "base": -10,        the underside of the world: ground that reaches down to here is held by the earth
  "wind": 1,          1 = the full Hong Kong typhoon pressure, 0 = still air
  "edge": 250,        half the width of the world; ground faces out there are not cliffs
  "pieces": [ ... ],
  "joints": [ ... ] }

EVERY PIECE:  "id" (its own name)   "kind"   "size"   and where it is.
  "group": pieces with one group name are one building, cast together. No group: cast to whatever it touches.
  where, upright pieces: one of  "foot": [x,y,z]  middle of the underside
                                 "top":  [x,y,z]  middle of the top face (easiest for decks)
                                 "mid":  [x,y,z]  the centre
         with "size": [x, height, z] and, if turned, "yaw": degrees
  where, long pieces:   "from": [x,y,z], "to": [x,y,z]  with "size": [width, depth]
         the line runs along the middle of the TOP face (beam, stair, bridge, truss), so give walking height;
         for a cable (size [thickness]) and an arch (with "rise") it runs along the centre
  optional: "mat"  "live" crowd load in kPa   "weight" kN per cubic metre   "strength" 1 = normal
            "firm": true on a ground piece = pretend it cannot move, to test one part of a city by itself
            "cell" biggest block it is cut into, metres   "parts" stones in an arch   "anchor": true = bolted to rock

KIND        MAT (first is the default)            USE
ground      rock rock_strong rock_weak soil fill  hills, terraces, made ground (soil and fill need walls)
foundation  rc                                    pads, rafts, caissons (a tall one)
column      rc rc_old steel brick stone timber    legs, piers, stilts
wall        the same                              bearing walls, bridge piers
retaining   the same                              holds back soil or fill
slab        the same                              floors, decks, plazas (5 kPa of people unless told)
beam        the same                              also brackets and ties
stair       the same                              rests on what is under each end
bridge      box, or any above                     rests on what is under it, pinned where it meets a side
truss       lattice                               the same, for long spans; also ties between towers
arch        rc stone brick                        needs something solid to push against
cable       strand                                a stay from tower to deck; pull only
shell       rc rc_old mega steel brick timber     a whole building, mostly air: walls, floors and people in one

HOW PIECES JOIN, unless you say otherwise. They must touch, or be within 0.10 m.
  same group, or no group    cast together: carries push, pull and bend
  different groups, stacked  rests: push and friction only, lifts and tips
  different groups, side by side   NOT joined, however close
  bridge, truss, stair       rests on bearings with pins; where an end meets a side it is pinned and slips if pulled
  anything on ground         rests, unless "anchor": true
Say otherwise with  {"a": "id", "b": "id", "type": "fixed" | "pin" | "rest" | "none" | "anchor"}
To hang something from above you must say "fixed" or "pin": resting under a thing is not hanging from it.
"""

# ------------------------------------------------------------------ limits. Breaking values, kPa. See the document for the sources.
# E is halved for cracked and creeping concrete. fc crush, ft pull, v shear, mu friction, rho weight kN/m3.
MAT = {
    'rc':     dict(E=15e6, fc=26800, ft=5000, v=2000, mu=.6, rho=24.5),      # fcu 40, one per cent of bars
    'rc_old': dict(E=9e6, fc=13400, ft=2500, v=1000, mu=.6, rho=24.5),       # fcu 20, half the bars
    'steel':  dict(E=27e6, fc=46000, ft=46000, v=16000, mu=.3, rho=10),      # a rolled or box section: 13% of the outline is metal
    'brick':  dict(E=5e6, fc=5000, ft=100, v=300, mu=.6, rho=21.7),
    'stone':  dict(E=15e6, fc=15000, ft=100, v=500, mu=.6, rho=27),
    'timber': dict(E=8e6, fc=20000, ft=14000, v=2500, mu=.4, rho=6),
    'rock':   dict(E=10e6, fc=20000, ft=500, v=1000, mu=.7, rho=26),
    'fill':   dict(E=5e4, fc=600, ft=0, v=0, mu=.6, rho=20),
}
# A building shell is mostly air. fc and ft are over the whole plan: the share of the plan that is wall and column times the material.
SHELL = {
    'rc':     dict(E=9e5, fc=1600, ft=300, v=130, mu=.6, rho=5.0),           # 6% of the plan
    'rc_old': dict(E=4e5, fc=540, ft=100, v=45, mu=.6, rho=5.2),             # 4%, poor concrete: the walled city
    'mega':   dict(E=2.4e6, fc=4300, ft=900, v=330, mu=.6, rho=6.5),         # 16%: cores, outriggers, giant columns
    'steel':  dict(E=8e5, fc=1400, ft=1400, v=160, mu=.4, rho=3.0),
    'brick':  dict(E=6e5, fc=600, ft=12, v=36, mu=.6, rho=6.5),
    'timber': dict(E=2e5, fc=300, ft=200, v=40, mu=.4, rho=2.2),
}
BEAR = {'rock_strong': 10000, 'rock': 5000, 'rock_weak': 3000, 'soil': 300, 'fill': 100}      # allowable pressure under a foot
SOIL_E = {'rock_strong': 2e7, 'rock': 1e7, 'rock_weak': 3e6, 'soil': 8e4, 'fill': 3e4}
BEAR_BREAK = 3.0          # a foot gives way at three times the allowable pressure
WORK = 0.6                # working limit as a share of breaking: 1/(1.35 load x 1.15 to 1.5 material), rounded
SEAT = 4.0                # a bridge or beam lands on a floor edge or a column, stronger than the average of the plan
KA = 0.3                  # push of retained fill
FILL_FACE = 1.5           # an upright face of loose ground taller than this needs a wall
DOWEL = 300.0             # sideways hold of the pins in a bridge or stair bearing, kPa of its patch; half of it against lifting in wind
GAP = 0.10                # pieces this close count as touching
WIND_CF = 1.3
# kind: default material, live load kPa, blocks (length, height, width), which cuts to test (1 along, 2 up, 4 across), solid share for weight, hollow-section strengths
KIND = {
    'ground':     dict(mat='rock', live=0, cell=(1e9, 1e9, 1e9), cut=0),
    'foundation': dict(mat='rc', live=0, cell=(8, 1e9, 8), cut=0),
    'column':     dict(mat='rc', live=0, cell=(1e9, 8, 1e9), cut=2),
    'wall':       dict(mat='rc', live=0, cell=(6, 6, 1e9), cut=2),
    'retaining':  dict(mat='rc', live=0, cell=(8, 1e9, 1e9), cut=2),
    'slab':       dict(mat='rc', live=5, cell=(6, 1e9, 6), cut=5),
    'beam':       dict(mat='rc', live=0, cell=(6, 1e9, 1e9), cut=1),
    'stair':      dict(mat='rc', live=5, cell=(6, 1e9, 1e9), cut=1),
    'bridge':     dict(mat='box', live=5, cell=(6, 1e9, 1e9), cut=1),
    'truss':      dict(mat='lattice', live=5, cell=(6, 1e9, 1e9), cut=1),
    'arch':       dict(mat='rc', live=0, cell=(1e9, 1e9, 1e9), cut=0),
    'cable':      dict(mat='strand', live=0, cell=(1e9, 1e9, 1e9), cut=0),
    'shell':      dict(mat='rc', live=0, cell=(6, 6, 6), cut=0),
}
MAT.update(box=dict(E=12e6, fc=14000, ft=6500, v=900, mu=.6, rho=11),        # prestressed or steel box deck, 45% solid
           lattice=dict(E=2.9e6, fc=5000, ft=5000, v=700, mu=.3, rho=1.1),   # steel truss: 1.4% of the outline is metal
           strand=dict(E=160e6, fc=1, ft=1.57e6, v=1, mu=0, rho=77))
# what people really build: outside these is 'odd', reported but never the reason something falls
SPAN = {('bridge', 'box'): (60, 30), ('truss', 'lattice'): (60, 30), ('slab', 'rc'): (10, 26), ('beam', 'rc'): (15, 26), ('beam', 'steel'): (25, 30), ('stair', 'rc'): (10, 23), ('beam', 'timber'): (10, 20)}
LINE = {'beam', 'stair', 'bridge', 'truss', 'arch', 'cable'}
LAID = {'stair', 'bridge', 'truss'}                                          # rest on what is under them
WHY = {1: 'crushed', 2: 'pulled apart', 3: 'sheared', 4: 'bent too far'}


# ------------------------------------------------------------------ C library
class Contact(C.Structure):
    _fields_ = [('a', C.c_int), ('b', C.c_int), ('p', C.c_double*3), ('f', C.c_double*9), ('w1', C.c_double), ('w2', C.c_double), ('area', C.c_double), ('sink', C.c_double)]


CDT = np.dtype([('a', 'i4'), ('b', 'i4'), ('p', 'f8', 3), ('f', 'f8', 9), ('w1', 'f8'), ('w2', 'f8'), ('area', 'f8'), ('sink', 'f8')])
_lib = None


def lib():
    global _lib
    if _lib: return _lib
    src, so = os.path.join(HERE, 'fast.c'), os.path.join(HERE, 'fast.dylib')
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(src):
        subprocess.check_call(['clang', '-O3', '-march=native', '-ffp-contract=fast', '-shared', '-fPIC', '-o', so, src, '-framework', 'Accelerate'])
    L = C.CDLL(so)
    for n in ('tree_new', 'solver_new'): getattr(L, n).restype = C.c_void_p
    L.contacts.restype = C.c_long; L.solver_size.restype = C.c_double
    _lib = L; return L


def P(a): return a.ctypes.data_as(C.c_void_p) if a is not None else None
def I(a): return np.ascontiguousarray(a, 'i4')
def F(a): return np.ascontiguousarray(a, 'f8')
def B(a): return np.ascontiguousarray(a, 'u1')


# ------------------------------------------------------------------ geometry
def frame(p, q):
    """Local axes of a piece that runs from p to q: along, up, across (columns)."""
    d = np.subtract(q, p).astype(float); L = np.linalg.norm(d); x = d/L; s = np.cross(x, [0, 1., 0])
    s = s/np.linalg.norm(s) if np.linalg.norm(s) > 1e-6 else np.array([0, 0, 1.]); return L, np.stack([x, np.cross(s, x), s], 1)


def turn(yaw):
    c, s = math.cos(math.radians(yaw)), math.sin(math.radians(yaw)); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


class City:
    """pieces: list of dicts, see FORMAT. After __init__ every piece is one or more blocks."""

    def __init__(self, data, log=None):
        t0 = time.time(); self.data = data; self.name = data.get('name', 'city'); self.base = float(data.get('base', 0)); self.wind = float(data.get('wind', 1)); self.pieces = data['pieces']; self.err = []
        self.index = {}
        for i, p in enumerate(self.pieces):
            p.setdefault('id', f"{p.get('kind', '?')}{i}")
            if p['id'] in self.index: self.err.append(f"two pieces are called {p['id']}")
            self.index[p['id']] = i
        self._split(); self._touch(); self._joints(); self.t_read = time.time()-t0
        if self.err and log: [log('  input: '+e) for e in self.err[:20]]

    # -- pieces to blocks
    def _split(self):
        pos, half, rot, pc, nib, inner = [], [], [], [], [], []; n = 0; eye = np.eye(3); cen = []; siz = []; rots = []
        for i, p in enumerate(self.pieces):
            k = p.get('kind'); K = KIND.get(k)
            if K is None: raise SystemExit(f"{p['id']}: unknown kind {k}. Use one of {', '.join(KIND)}")
            if 'from' in p:
                L, R = frame(p['from'], p['to']); a, b = np.array(p['from'], float), np.array(p['to'], float); s = p['size']; s = s if isinstance(s, (list, tuple)) else [s, s]; w, d = (s[0], s[1]) if len(s) > 1 else (s[0], s[0])
                if k == 'cable': w = d = s[0]*.886
                S = (L, d, w); c = (a+b)/2
                if k not in ('cable', 'arch'): c = c-R[:, 1]*d/2          # the line runs along the top face
            else:
                S = tuple(float(v) for v in p['size']); yaw = p.get('yaw', 0) % 360; R = eye
                if yaw % 180 == 90: S = (S[2], S[1], S[0])
                elif yaw % 180: R = turn(yaw)
                if 'foot' in p: c = np.array(p['foot'], float)+[0, S[1]/2, 0]
                elif 'top' in p: c = np.array(p['top'], float)-[0, S[1]/2, 0]
                elif 'mid' in p: c = np.array(p['mid'], float)
                else: raise SystemExit(f"{p['id']}: needs foot, top, mid, or from and to")
            if min(S) <= 0: raise SystemExit(f"{p['id']}: size must be more than nothing")
            cen.append(c); siz.append(S); rots.append(R)
            if k == 'arch':
                N = int(p.get('parts', 10)); rise = p['rise']; ts = np.linspace(0, 1, N+1); pts = a+(b-a)*ts[:, None]+np.outer(4*rise*ts*(1-ts), [0, 1, 0])
                for m in range(N):
                    l, r = frame(pts[m], pts[m+1]); pos.append((pts[m]+pts[m+1])/2); half.append((l/2, d/2, w/2)); rot.append(r); pc.append(i); nib.append(.15 if m in (0, N-1) else 0)
                    if m: inner.append((n+m-1, n+m, 3, *pts[m], d, w))
                n += N; continue
            cell = p.get('cell', K['cell']); cell = (cell,)*3 if isinstance(cell, (int, float)) else cell
            if k in ('wall', 'retaining') and S[2] > S[0]: cell = (cell[2], cell[1], cell[0])
            nx, ny, nz = (max(1, math.ceil(S[m]/cell[m]-.25)) for m in range(3))
            if nx*ny*nz == 1: pos.append(c); half.append((S[0]/2, S[1]/2, S[2]/2)); rot.append(R); pc.append(i); nib.append(.15 if k in LINE else 0); n += 1; continue
            hx, hy, hz = S[0]/nx/2, S[1]/ny/2, S[2]/nz/2; g = np.stack(np.meshgrid(np.arange(nx), np.arange(ny), np.arange(nz), indexing='ij'), -1).reshape(-1, 3)
            loc = (2*g+1)*[hx, hy, hz]-np.array(S)/2; w = c+loc@R.T; m = len(g); pos.extend(w); half.extend([(hx, hy, hz)]*m); rot.extend([R]*m); pc.extend([i]*m)
            nib.extend([.15 if k in LINE and q[0] in (0, nx-1) else 0 for q in g] if k in LINE else [0]*m)
            ix = np.arange(m).reshape(nx, ny, nz)
            for ax, (A, Bb, q) in enumerate(((ix[:-1], ix[1:], hx), (ix[:, :-1], ix[:, 1:], hy), (ix[:, :, :-1], ix[:, :, 1:], hz))):
                if A.size: mid = w[A.ravel()]+R[:, ax]*q; d1, d2 = [(2*hy, 2*hz), (2*hz, 2*hx), (2*hx, 2*hy)][ax]; inner.extend(zip(n+A.ravel(), n+Bb.ravel(), [ax]*A.size, mid[:, 0], mid[:, 1], mid[:, 2], [d1]*A.size, [d2]*A.size))
            n += m
        self.pos, self.half, self.rot, self.pc, self.nib = np.array(pos, float).reshape(-1, 3), np.array(half, float).reshape(-1, 3), np.array(rot, float).reshape(-1, 3, 3), np.array(pc, 'i4'), np.array(nib, float); self.nb = n
        self.pcen, self.psize, self.prot = np.array(cen, float).reshape(-1, 3), np.array(siz, float).reshape(-1, 3), np.array(rots, float).reshape(-1, 3, 3); self.inner = np.array(inner, float).reshape(-1, 8)
        self.flat = np.abs(self.rot-np.eye(3)).max((1, 2)) < 1e-9
        kinds = [p['kind'] for p in self.pieces]; self.kinds = np.array(kinds); self.kname = list(KIND); kid = {k: i for i, k in enumerate(KIND)}; self.pkind = np.array([kid[k] for k in kinds], 'i4'); self.kid = kid
        g = {}; self.pgroup = np.array([g.setdefault(p['group'], len(g)) if p.get('group') else -1 for p in self.pieces], 'i4'); self.gname = list(g)
        # materials, one row a piece
        cols = ('E', 'fc', 'ft', 'v', 'mu', 'rho'); M = np.zeros((len(self.pieces), 6)); self.gmat = [None]*len(self.pieces); cache = {}
        for i, p in enumerate(self.pieces):
            k = p['kind']; m = p.get('mat', KIND[k]['mat']); key = (k == 'shell', k == 'ground', m, k)
            if key not in cache:
                if k == 'shell': T = SHELL
                elif k == 'ground': T = {q: MAT['fill' if q in ('fill', 'soil') else 'rock'] for q in BEAR}
                else: T = MAT
                if m not in T: raise SystemExit(f"{p['id']}: unknown material {m} for a {k}. Use one of {', '.join(T)}")
                cache[key] = [T[m][c] for c in cols]
            M[i] = cache[key]; s = p.get('strength', 1)
            if s != 1: M[i, 1:4] *= s
            if 'weight' in p: M[i, 5] = p['weight']
            if k == 'ground': self.gmat[i] = m
        self.pmat = M; live = np.array([p.get('live', KIND[p['kind']]['live']) for p in self.pieces], float)
        self.mat = M[self.pc]; vol = 8*self.half.prod(1); self.bkind = self.pkind[self.pc]
        plan = 4*self.half[:, 0]*self.half[:, 2]*np.abs(self.rot[:, 1, 1]); self.dead = self.mat[:, 5]*vol; self.livew = live[self.pc]*plan; self.vol = vol
        self.isground = self.bkind == kid['ground']

    # -- who touches whom
    def _touch(self):
        h = self.half.copy(); h[:, 0] += self.nib; out = C.POINTER(Contact)(); L = lib()
        n = L.contacts(self.nb, P(F(self.pos)), P(F(h)), P(F(self.rot.reshape(-1, 9))), P(B(self.flat)), P(self.pc), C.c_double(GAP), C.byref(out))
        self.con = np.frombuffer(C.string_at(out, n*CDT.itemsize), CDT).copy() if n else np.zeros(0, CDT); L.release(out)

    def _joints(self):
        """Contacts to joints. a = -1 is the earth. kind of joint: 0 fixed, 1 pin, 2 rest."""
        c = self.con; pa, pb = self.pc[c['a']], self.pc[c['b']]; ga, gb = self.isground[c['a']], self.isground[c['b']]; up = np.abs(c['f'][:, 1]) > .7
        # ground that is held by the earth: touches the bottom of the world, or lies on ground that is
        G = np.flatnonzero(self.isground); low = self.pos[:, 1]-self.half[:, 1]; held = np.zeros(self.nb, bool); firm = np.array([bool(p.get('firm')) for p in self.pieces])[self.pc]; held[G] = (low[G] <= self.base+.05) | firm[G]      # firm: pretend it cannot move, to test one part of a city by itself
        gg = np.flatnonzero(ga & gb & up); hi = np.where(c['f'][gg, 1] > 0, c['b'][gg], c['a'][gg]); lo = np.where(c['f'][gg, 1] > 0, c['a'][gg], c['b'][gg]); area = c['area'][gg]; plan = 4*self.half[:, 0]*self.half[:, 2]
        for _ in range(200):
            cov = np.bincount(hi, area*held[lo], self.nb) if len(gg) else np.zeros(self.nb); new = self.isground & (held | (cov > .6*plan))
            if (new == held).all(): break
            held = new
        self.held = held; self.loose = self.isground & ~held                    # loose: ground lying on a deck, or floating: treated as a load that must be carried
        ga, gb = held[c['a']], held[c['b']]; soft = np.array([m in ('fill', 'soil') for m in self.gmat])[self.pc] & held; self.soft = soft
        # upright faces of loose ground, and what covers them
        self.face = []; F_ = []
        for gi in np.flatnonzero(soft & self.flat): F_.append(gi)
        self.softid = np.array(F_, 'i4')
        side = ~up & (soft[c['a']] | soft[c['b']]); s = np.flatnonzero(side); g = np.where(soft[c['a'][s]], c['a'][s], c['b'][s]); o = np.where(soft[c['a'][s]], c['b'][s], c['a'][s]); sg = np.where(soft[c['a'][s]], 1, -1); nx, nz = c['f'][s, 0]*sg, c['f'][s, 2]*sg
        fc = np.where(np.abs(nx) > np.abs(nz), np.where(nx > 0, 0, 1), np.where(nz > 0, 2, 3)); self.cover = dict(g=g, o=o, f=fc, area=c['area'][s], p=c['p'][s], sink=c['sink'][s])
        # joints
        both = ~(ga & gb); idx = np.flatnonzero(both); a, b = c['a'][idx].copy(), c['b'][idx].copy(); f = c['f'][idx].reshape(-1, 3, 3).copy(); sw = held[b]; a[sw], b[sw] = b[sw].copy(), a[sw].copy(); f[sw, 0] *= -1     # the earth goes on the a side
        up_, sink, ar = up[idx], c['sink'][idx], c['area'][idx]; ka, kb = self.bkind[a], self.bkind[b]; ea = held[a]
        flip = ~ea & (np.abs(f[:, 0, 1]) > .7) & (f[:, 0, 1] < 0); a[flip], b[flip] = b[flip].copy(), a[flip].copy(); f[flip, 0] *= -1; ka, kb = self.bkind[a], self.bkind[b]        # and so does whatever is underneath
        line = np.isin(np.arange(len(KIND)), [self.kid[k] for k in LINE]); laid = np.isin(np.arange(len(KIND)), [self.kid[k] for k in LAID]); cable = self.kid['cable']; arch = self.kid['arch']
        t = np.zeros(len(a), 'i4'); keep = np.ones(len(a), bool); g1, g2 = self.pgroup[self.pc[a]], self.pgroup[self.pc[b]]; other = (g1 >= 0) & (g2 >= 0) & (g1 != g2) & ~ea; softa = soft[a]; sock = sink > .15
        t[other & up_] = 2; keep[other & ~up_ & ~(line[ka] | line[kb])] = False                             # buildings that only touch side by side do not hold each other
        d = ~ea & (laid[ka] | laid[kb]); t[d & up_ & ~sock] = 2; t[d & (~up_ | sock)] = 1; t[d & laid[ka] & laid[kb] & (ka == kb) & (ka == self.kid['truss'])] = 0
        t[d & laid[ka] & laid[kb] & (g1 >= 0) & (g1 == g2)] = 0                                            # lengths of one deck, named as one group, run through
        t[~ea & ((ka == cable) | (kb == cable))] = 1
        foot = ea & up_ & (f[:, 0, 1] > 0); t[foot] = 2; keep[ea & up_ & (f[:, 0, 1] <= 0) & ~((kb == cable) | line[kb])] = False
        wall = ea & ~up_; keep[wall & ~line[kb] & ~(kb == self.kid['slab'])] = False; keep[wall & softa] = False; t[wall] = 1; t[ea & (kb == cable)] = 1; t[ea & (kb == arch)] = 0; foot &= ~np.isin(kb, [cable, arch])
        self.foot = foot
        pj = c['p'][idx]; w1, w2 = c['w1'][idx], c['w2'][idx]
        # explicit joints win
        J = self.data.get('joints', []); names = {'fixed': 0, 'pin': 1, 'rest': 2}; anchor = np.zeros(len(a), bool)
        if J:
            pq = {}
            for q in J:
                x, y = self.index.get(q['a']), self.index.get(q['b'])
                if x is None or y is None: self.err.append(f"joint between {q['a']} and {q['b']}: no such piece"); continue
                pq[(min(x, y), max(x, y))] = q['type']
            A_, B_ = self.pc[a], self.pc[b]; lo_, hi_ = np.minimum(A_, B_).astype('i8'), np.maximum(A_, B_).astype('i8'); key = lo_*len(self.pieces)+hi_
            for (x, y), ty in pq.items():
                m = key == x*len(self.pieces)+y
                if not m.any(): self.err.append(f"joint between {self.pieces[x]['id']} and {self.pieces[y]['id']}: they do not touch"); continue
                if ty == 'none': keep[m] = False
                elif ty == 'anchor': keep[m] = True; t[m] = 0; anchor |= m
                else: keep[m] = True; t[m] = names[ty]
        anch = np.array([bool(p.get('anchor')) for p in self.pieces])[self.pc]; anchor |= ea & (anch[b] | firm[a]); keep |= ea & firm[a]; t[anchor] = 0
        k = keep; a, b, f, t, pj, w1, w2, ar, ea, foot, anchor = a[k], b[k], f[k], t[k], pj[k], w1[k], w2[k], ar[k], ea[k], foot[k], anchor[k]
        # joints inside pieces
        q = self.inner; m = len(q); ia, ib, ax = q[:, 0].astype('i4'), q[:, 1].astype('i4'), q[:, 2].astype('i4'); R = self.rot[ia]; fi = np.zeros((m, 3, 3)); r = np.arange(m)
        isarch = ax == 3; ax = np.where(isarch, 0, ax); fi[:, 0] = R[r, :, ax]; fi[:, 1] = R[r, :, (ax+1) % 3]; fi[:, 2] = R[r, :, (ax+2) % 3]
        self.ja, self.jb = np.concatenate([a, ia]).astype('i4'), np.concatenate([b, ib]).astype('i4'); self.jf = np.concatenate([f, fi]); self.jt = np.concatenate([t, np.zeros(m, 'i4')]); self.jp = np.concatenate([pj, q[:, 3:6]]); self.w1 = np.concatenate([w1, q[:, 6]]); self.w2 = np.concatenate([w2, q[:, 7]]); self.area = np.concatenate([ar, q[:, 6]*q[:, 7]])
        self.earth = np.concatenate([ea, np.zeros(m, bool)]); self.foot = np.concatenate([foot, np.zeros(m, bool)]); self.anchor = np.concatenate([anchor, np.zeros(m, bool)]); self.nj = len(self.ja); self.outer = np.arange(self.nj) < len(a)
        self.arm_a, self.arm_b = self.jp-self.pos[self.ja], self.jp-self.pos[self.jb]
        # strength of each joint: the weaker side
        ma, mb = self.mat[self.ja], self.mat[self.jb]; e = self.earth; lim = np.minimum(ma[:, 1:5], mb[:, 1:5]); up = np.abs(self.jf[:, 0, 1]) > .7
        bear = np.array([BEAR.get(m, 5000) for m in self.gmat], float)[self.pc]*BEAR_BREAK; se = np.array([SOIL_E.get(m, 1e7) for m in self.gmat], float)[self.pc]
        lim[e, 0] = np.minimum(bear[self.ja[e]], mb[e, 1]); lim[e, 1] = 0; lim[e, 2] = 0; lim[e, 3] = .6; sk = e & (self.jt != 2) & ~soft[self.ja]; lim[sk, 1] = np.minimum(500, mb[sk, 2]); lim[sk, 2] = np.minimum(1000, mb[sk, 3]); cb = (self.bkind[self.jb] == cable) | (~e & (self.bkind[self.ja] == cable)); lim[cb, 0:3] = 1e9
        s = self.anchor & e; lim[s, 1] = 1000; lim[s, 2] = 1000; r2 = self.jt == 2; lim[r2, 1] = 0; lim[r2, 2] = 0; pn = (self.jt == 1) & ~cb & ~e; lim[pn, 1] *= .5
        shl = self.bkind == self.kid['shell']; seat = ~e & (shl[self.ja] != shl[self.jb]) & self.outer; other_ = np.where(shl[self.jb][:, None], ma[:, 1:4], mb[:, 1:4]); lim[seat, :3] = np.minimum(np.where(shl[self.jb][:, None], mb[:, 1:4], ma[:, 1:4])*SEAT, other_)[seat]; lim[seat & r2, 1:3] = 0; lim[seat & pn, 1] *= .5
        self.lim = np.concatenate([lim, self.area[:, None], self.w1[:, None], self.w2[:, None]], 1)
        # springs: half of each block in line
        n = self.jf[:, 0]; ext = lambda i: 2*np.einsum('nk,nk->n', np.abs(np.einsum('nxk,nx->nk', self.rot[i], n)), self.half[i])
        flex = ext(self.jb)/2/mb[:, 0]+np.where(e, np.sqrt(self.area)/2/se[self.ja], ext(self.ja)/2/ma[:, 0]); kn = self.area/flex; sh = np.where((self.bkind[self.jb] == self.kid['shell']), .2, .4)
        self.k = np.stack([kn, kn*sh, kn*sh, kn*sh*.3*self.w1**2*self.w2**2/(self.w1**2+self.w2**2), kn*self.w2**2/12, kn*self.w1**2/12], 1); self.k[self.jt == 1, 4:] = 0; self.k[cb, 3:] = 0; lay = np.isin(self.bkind[self.jb], [self.kid[k_] for k_ in LAID]); q_ = (self.jt == 2) & lay; self.k[q_, 1:3] = np.minimum(self.k[q_, 1:3], 2000*self.area[q_, None]); self.k[q_, 3] *= .02; self.lim[q_ & self.outer & ~e, 1:3] = [DOWEL/2, DOWEL]      # a bearing slides a little rather than push its piers apart
        self.bearing = q_ & self.outer & ~e; self.slides = self.outer & (self.jt == 1) & (lay | np.isin(self.bkind[self.ja], [self.kid[k_] for k_ in LAID]))
        # structures: named groups, or everything cast together
        fx = (self.jt == 0) & ~e; gb = self.pgroup[self.pc]; lab = connected_components(csr_matrix((np.ones(fx.sum()), (self.ja[fx], self.jb[fx])), (self.nb, self.nb)), False)[1]; self.st = np.where(gb >= 0, gb, len(self.gname)+lab); self.st = np.unique(self.st, return_inverse=True)[1]; self.ns = self.st.max()+1 if self.nb else 0
        self.basal = self.foot & ~self.anchor | ((self.jt == 2) & up & ~e & (self.st[self.ja] != self.st[self.jb]) & ~np.isin(self.bkind[self.jb], [self.kid[k] for k in LAID]))
        # wind on every face nothing covers
        A = 4*np.stack([self.half[:, 1]*self.half[:, 2], self.half[:, 0]*self.half[:, 2], self.half[:, 0]*self.half[:, 1]], 1)*2; cv = np.zeros((self.nb, 3))
        for i, w in ((c['a'], 1), (c['b'], 1)): d = np.abs(np.einsum('nxk,nx->nk', self.rot[i], c['f'][:, :3])).argmax(1); np.add.at(cv, (i, d), c['area'])
        if m: d = ax; np.add.at(cv, (ia, d), q[:, 6]*q[:, 7]); np.add.at(cv, (ib, d), q[:, 6]*q[:, 7])
        free = np.maximum(A-cv, 0); z = np.maximum(self.pos[:, 1]-self.base, 2.5); qz = 3.7*(np.minimum(z, 500)/500)**.16*WIND_CF*.5*self.wind; thin = np.where(self.bkind == self.kid['truss'], .35, 1.)
        self.wx = qz*thin*(free*np.abs(self.rot[:, 0, :])).sum(1); self.wz = qz*thin*(free*np.abs(self.rot[:, 2, :])).sum(1)


# ------------------------------------------------------------------ the load trace and the collapse
class Run:
    """One history: the city as drawn, then what gives way, round by round, until it stands still."""

    def __init__(self, city, log=print, daf=1.5, impact=2.0, blast=None, max_rounds=60, after_blast_wind=.2, debris=True):
        self.c = c = city; self.log = log; self.daf = daf; self.impact = impact; self.blast = blast; self.max_rounds = max_rounds; self.debris = debris
        self.alive = ~c.held; self.on = self.alive[c.jb] & (c.earth | self.alive[c.ja]); self.hinge = np.zeros((c.nj, 2), bool); self.soften = np.ones(c.nb); self.slip = np.zeros(c.nj, bool); self.slid = np.zeros(c.nj, bool); self.fell = np.full(c.nb, -1, 'i4'); self.why = np.full(c.nb, '', object); self.cause = np.full(c.nb, -1, 'i4'); self.lean = np.zeros((c.nb, 3)); self.rub = np.zeros(c.nb); self.hit = np.zeros(c.nb); self.blown = np.zeros(c.nb, bool); self.slack = np.zeros(c.nb, bool)
        self.broke = np.zeros(c.nj, bool); self.lost_ground = np.zeros(c.nb, bool); self.history = []; self.first = dict(use=np.zeros(c.nj), why=np.zeros(c.nj, 'u1'), case=np.zeros(c.nj, 'u1'), cut=np.zeros(c.nb), cutwhy=np.zeros(c.nb, 'u1'), tip=np.zeros(c.ns), rho=np.zeros(c.nb), Q=np.zeros((3, c.nj, 6)), W=c.dead+c.livew, u=np.zeros((3, c.nb, 6))); self.solver = None; self.Q0 = None; self.ws = 1.0; self.livef = 1.0; self.t = {}
        self.after_blast_wind = after_blast_wind; self.smashed = np.zeros(c.nb, bool)      # blocks at a joint that crushed or sheared: the film breaks them up

    def tick(self, k, t): self.t[k] = self.t.get(k, 0)+time.time()-t

    # take blocks out
    def take(self, m, why, rnd, cause=None, lean=None):
        m = np.flatnonzero(m & self.alive) if m.dtype == bool else m[self.alive[m]]
        if not len(m): return 0
        self.alive[m] = False; self.fell[m] = rnd; self.why[m] = why
        if lean is not None: self.lean[m] = lean[m] if lean.shape == self.lean.shape else lean
        return len(m)

    def cut(self): c = self.c; self.on &= self.alive[c.jb] & (c.earth | self.alive[c.ja]) & ~(c.earth & self.lost_ground[c.ja])

    def reach(self):
        """Blocks with a way down to the ground. A piece that merely rests holds up what is on it, never what is under it."""
        c = self.c; j = np.flatnonzero(self.on); a = np.where(c.earth[j], c.nb, c.ja[j]); b = c.jb[j]; two = c.jt[j] != 2; two &= ~c.earth[j]
        r, s = np.concatenate([a, b[two]]), np.concatenate([b, a[two]]); g = csr_matrix((np.ones(len(r), 'i1'), (r, s)), (c.nb+1, c.nb+1)); o = breadth_first_order(g, c.nb, True, False); ok = np.zeros(c.nb+1, bool); ok[o] = True; return ok[:-1]

    def faces(self):
        """Loose ground with a tall upright face and nothing in front of it slumps."""
        c = self.c; s = c.softid; bad = []
        if not len(s): return bad
        v = c.cover; gone = np.zeros(c.nb, bool); gone[~self.alive & ~c.held] = True; gone |= self.lost_ground; ok = ~gone[v['o']]; cov = np.zeros((c.nb, 4)); np.add.at(cov, (v['g'][ok], v['f'][ok]), v['area'][ok])
        h = c.half[s]; A = 4*np.stack([h[:, 1]*h[:, 2], h[:, 1]*h[:, 2], h[:, 1]*h[:, 0], h[:, 1]*h[:, 0]], 1); show = 2*h[:, 1:2]*(1-np.minimum(1, cov[s]/A)); edge = np.stack([c.pos[s, 0]+h[:, 0], c.pos[s, 0]-h[:, 0], c.pos[s, 2]+h[:, 2], c.pos[s, 2]-h[:, 2]], 1); lim = self.c.data.get('edge', 250); real = np.abs(edge) < lim-.5       # the edge of the world is not a face
        t = (show > FILL_FACE) & real
        for i in np.flatnonzero(t.any(1)):
            if not self.lost_ground[s[i]]: bad.append((s[i], float(show[i][t[i]].max())))
        return bad

    def loads(self):
        c = self.c; W = c.dead+self.livef*c.livew+self.rub+self.hit; f = np.zeros((3, c.nb, 6)); f[0, :, 1] = -W; f[1, :, 0] = c.wx+W/200/max(self.ws, .05); f[2, :, 2] = c.wz+W/200/max(self.ws, .05)     # half a per cent of the weight sideways, whatever the wind
        v = c.cover                                                          # push of retained fill on whatever holds it
        if len(v['g']):
            m = self.alive[v['o']] & ~self.lost_ground[v['g']] & (v['sink'] < .3) & ~c.isground[v['o']]; g, o = v['g'][m], v['o'][m]; z = np.maximum(c.pos[g, 1]+c.half[g, 1]-v['p'][m, 1], 0); push = KA*20*z*v['area'][m]; d = np.array([[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1.]])[v['f'][m]]; F3 = d*push[:, None]; arm = v['p'][m]-c.pos[o]; h = v['area'][m]/np.maximum(np.where(v['f'][m] < 2, c.half[o, 2], c.half[o, 0])*2, .1); arm[:, 1] -= h/6*np.minimum(1, h/np.maximum(2*z, .1)); np.add.at(f[0], (o, slice(0, 3)), F3); np.add.at(f[0], (o, slice(3, 6)), np.cross(arm, F3))
        self.W = W; return f

    def solve(self, rnd):
        c = self.c; L = lib(); t = time.time(); n = c.nb; live = self.alive
        if self.solver is None:
            self.idx = np.flatnonzero(live); self.loc = np.full(n, -1, 'i4'); self.loc[self.idx] = np.arange(len(self.idx)); self.jn = np.flatnonzero(self.on); ja, jb = np.where(c.earth[self.jn], -1, self.loc[c.ja[self.jn]]).astype('i4'), self.loc[c.jb[self.jn]].astype('i4'); self._ja, self._jb = I(ja), I(jb); self.solver = L.solver_new(len(self.idx), C.c_long(len(self.jn)), P(self._ja), P(self._jb)); self.jfl = F(c.jf[self.jn].reshape(-1, 9)); self.ra, self.rb = F(c.arm_a[self.jn]), F(c.arm_b[self.jn])
        self.tick('build', t); f = self.loads(); m, jn = self.idx, self.jn; W = np.maximum(self.W[m], .5); D = 2*c.half[m].max(1); dg = np.stack([W/2000]*3+[W*D*D/8000]*3, 1); cbl = c.bkind[m] == c.kid['cable']; dg[cbl, 3:] *= 1000; dg[~live[m]] = 1; dg = F(dg); rhs = F(np.where(live[m][None, :, None], f[:, m], 0)); big = 0
        for it in range(8):
            t = time.time(); k = c.k[jn]*self.on[jn][:, None]; k[:, 4:][self.hinge[jn]] = 0; k[self.slip[jn], 0] *= 1e-3; k[self.slid[jn], 1:3] *= 1e-3; k[:, :] *= np.minimum(self.soften[c.jb[jn]], np.where(c.earth[jn], 1, self.soften[c.ja[jn]]))[:, None].clip(.05); k = F(k)
            r = L.solver_factor(C.c_void_p(self.solver), P(k), P(self.jfl), P(self.ra), P(self.rb), P(dg)); self.tick('factor', t)
            if r: raise RuntimeError(f'solve failed ({r})')
            t = time.time(); u = rhs.copy(); L.solver_solve(C.c_void_p(self.solver), P(u), 3); Q = np.zeros((3, len(jn), 6)); ja, jb = self._ja, self._jb
            for q in range(3): L.joint_forces(C.c_long(len(jn)), P(ja), P(jb), P(k), P(self.jfl), P(self.ra), P(self.rb), P(u[q]), P(Q[q]))
            self.tick('solve', t); on = self.on[jn]
            # things that only rest lift off when pulled; slack cables go slack
            N = Q[0, :, 0]; w = np.minimum(self.W[c.jb[jn]], 1e9); lift = on & (c.jt[jn] == 2) & (N < -.02*w-.1); cab = on & ((c.bkind[c.jb[jn]] == c.kid['cable']) | (~c.earth[jn] & (c.bkind[c.ja[jn]] == c.kid['cable'])))
            if cab.any():
                q = np.flatnonzero(cab); body = np.where(c.bkind[c.jb[jn[q]]] == c.kid['cable'], c.jb[jn[q]], c.ja[jn[q]]); s = np.where(c.jb[jn[q]] == body, 1, -1); dirn = c.rot[body][:, :, 0]; end = np.sign(np.einsum('nk,nk->n', c.jp[jn[q]]-c.pos[body], dirn)); fv = np.einsum('nm,nmk->nk', Q[0, q, :3], c.jf[jn[q]])*s[:, None]; pull = np.einsum('nk,nk->n', fv, dirn)*end; T = np.full(c.nb, 1e18); np.minimum.at(T, body, pull); go = (pull < -.6*self.W[body]) & ~self.slack[body]
                if go.any(): b = np.unique(body[go]); self.slack[b] = True; hiend = end*np.sign(dirn[:, 1]) > 0; lift[q[np.isin(body, b) & ~hiend]] = True
            # and turn on their edge when pushed off centre: a bearing passes on its load but no bend
            A = c.area[jn]; fc = c.lim[jn, 0]; n_ = np.maximum(N, 0); arm = n_*.5*(1-np.minimum(n_/(fc*A), .999)); x2 = np.where((on & ~lift & (c.jt[jn] == 2) & (N > .1))[:, None] & ~self.hinge[jn], np.abs(Q[0, :, 4:])/np.maximum(arm[:, None]*np.stack([c.w2[jn], c.w1[jn]], 1), 1e-6), 0); x = x2.max(1)
            lay = np.isin(c.bkind[c.jb[jn]], [c.kid[k_] for k_ in LAID]); x = np.where(lay, x, 0) if (x[lay] > 1).any() else x       # bearings of decks and stairs turn first
            top = np.zeros(c.nb+1); np.maximum.at(top, c.jb[jn], x); a_ = np.where(c.earth[jn], c.nb, c.ja[jn]); np.maximum.at(top, a_, np.where(c.earth[jn], 0, x)); turnj = (x > 1) & (x >= top[c.jb[jn]]*.999) & (x >= top[a_]*.999)     # the worst of its neighbours first
            if not (lift.any() or turnj.any()) or it == 7: break
            self.on[jn[lift]] = False; q = np.flatnonzero(turnj); self.hinge[jn[q], x2[q].argmax(1)] = True
        # leaning: weight pushes further what the wind has already pushed over
        t = time.time(); Fj = np.einsum('jm,jmk->jk', Q[0, :, :3], c.jf[jn]); K = np.zeros((len(m), 3, 3))
        for loc, arm, s in ((jb, self.rb, 1), (np.where(ja < 0, 0, ja), self.ra, np.where(ja < 0, 0, -1))):
            g = Fj*np.reshape(s, (-1, 1)) if np.ndim(s) else Fj*s; rf = np.einsum('jk,jk->j', arm, g); X = np.einsum('ja,jb->jab', arm, g)-rf[:, None, None]*np.eye(3)
            for a in range(3):
                for b in range(3): K[:, a, b] += np.bincount(loc, X[:, a, b], len(m))
        K = (K+K.transpose(0, 2, 1))/2; d0 = u.copy(); tot = u.copy(); rad = np.where(cbl, 0, c.half[m].max(1)); size = lambda x: np.sqrt((x[1:, :, :3]**2).sum((0, 2))+(x[1:, :, 3:]**2).sum((0, 2))*rad**2); s0 = size(d0); ref = np.zeros(c.ns); np.maximum.at(ref, c.st[m], s0); prev = s0; rho = np.zeros(len(m)); wild = False
        for it in range(4):
            r = np.zeros_like(d0); r[:, :, 3:] = np.einsum('nab,qnb->qna', K, d0[:, :, 3:]); r = F(r); L.solver_solve(C.c_void_p(self.solver), P(r), 3); same = np.bincount(c.st[m], (r[1:]*d0[1:]).sum((0, 2)), c.ns)[c.st[m]]; d0 = r; s1 = size(r); rho = np.where(s1 > 1e-5*ref[c.st[m]]+1e-7, s1/np.maximum(prev, 1e-12), 0); wild |= bool((rho >= .95).any()); rho = np.where(same < 0, 0, rho); prev = s1; tot += np.clip(r, -1e3, 1e3)      # a hanging thing is steadied by its load: each step then points back
            if it and (s1 <= 1e-3*ref[c.st[m]]+1e-6).all(): break             # nothing leans enough to matter
        j = jn[on & ~c.earth[jn]]; lab = connected_components(csr_matrix((np.ones(len(j)), (c.ja[j], c.jb[j])), (c.nb, c.nb)), False)[1][m]; peak = np.zeros(c.nb); np.maximum.at(peak, lab, s1); mild = s1 < .05*peak[lab]; self.rho = np.zeros(c.nb); self.rho[m] = np.where(mild, np.minimum(rho, .9), rho)      # only the part that really moves
        uu = F(u if wild else tot)                            # when something is going over, judge the rest as it stood
        for q in range(3): L.joint_forces(C.c_long(len(jn)), P(ja), P(jb), P(k), P(self.jfl), P(self.ra), P(self.rb), P(uu[q]), P(Q[q]))
        self.tick('lean', t); self.u = np.zeros((3, c.nb, 6)); self.u[:, m] = uu; self.f = f; full = np.zeros((3, c.nj, 6)); full[:, jn] = Q; self.Q = F(full)

    def limits(self, dyn):
        c = self.c; L = lib(); t = time.time(); s = np.minimum(self.soften[c.jb], np.where(c.earth, 1, self.soften[c.ja])); lim = c.lim.copy(); lim[:, :3] *= s[:, None]; lim[self.slip, 1] = 1e9; lim[self.slid, 3] = 1e9; lim = F(lim); fl = B(c.jt == 1) | B(c.jt == 2)*2 | B(c.basal)*4
        use, why, case = np.zeros(c.nj), np.zeros(c.nj, 'u1'), np.zeros(c.nj, 'u1'); q0 = P(self.Q0) if dyn and self.Q0 is not None else None; d = C.c_double(self.daf if dyn else 1)
        L.check_joints(C.c_long(c.nj), P(B(self.on)), P(self.Q), q0, d, P(lim), P(B(fl)), C.c_double(self.ws), P(use), P(why), P(case)); cb = (c.bkind[c.jb] == c.kid['cable']) | (~c.earth & (c.bkind[c.ja] == c.kid['cable'])); use[cb] = 0; use[c.bearing & (self.Q[0, :, 0] < .02*self.W[c.jb]) & (why == 3)] = 0; use = np.minimum(use, 100)      # a bearing with next to no weight on it just slides
        ax = np.array([KIND[k]['cut'] for k in KIND], 'u1')[c.bkind]
        if not hasattr(c, 'adj'):
            j = np.arange(c.nj); e = ~c.earth; bod = np.concatenate([c.jb, c.ja[e]]); jj = np.concatenate([j, j[e]]); sd = np.concatenate([np.ones(c.nj), -np.ones(e.sum())]); o = np.argsort(bod, kind='stable'); c.adj = jj[o].astype('i8'); c.adjs = sd[o]; c.adj0 = np.concatenate([[0], np.cumsum(np.bincount(bod, minlength=c.nb))]).astype('i4'); c.w12 = F(np.stack([c.w1, c.w2], 1))
        # a slender post gives way sideways before it crushes
        cl = c.mat[:, 1:4].copy(); post = np.isin(c.bkind, [c.kid['column'], c.kid['wall'], c.kid['retaining']]); H = 2*c.half[:, 1]; th = 2*np.minimum(c.half[:, 0], c.half[:, 2]); cr = math.pi**2*c.mat[:, 0]*th**2/12/np.maximum(H*.85, .1)**2; cl[post, 0] = (1/(1/cl[:, 0]+1/cr))[post]; cl *= self.soften[:, None]; ex = F(self.f[:, :, :3])
        cu, cw = np.zeros(c.nb), np.zeros(c.nb, 'u1'); L.check_cuts(c.nb, P(B(self.alive & ~self.slack)), P(B(ax)), P(F(c.rot.reshape(-1, 9))), P(F(c.half)), P(F(cl)), P(ex), P(c.adj0), P(c.adj), P(c.adjs), C.c_long(c.nj), P(self.Q), q0, d, P(F(c.jf.reshape(-1, 9))), P(F(c.arm_a)), P(F(c.arm_b)), P(c.w12), C.c_double(self.ws), P(cu), P(cw))
        cab = np.flatnonzero(self.alive & (c.bkind == c.kid['cable']))                    # pull in a cable against its own strength
        if len(cab):
            T = np.zeros(c.nb); j = np.flatnonzero(self.on & cb); body = np.where(c.bkind[c.jb[j]] == c.kid['cable'], c.jb[j], c.ja[j]); q = np.linalg.norm(self.Q[0, j, :3], axis=1)+self.ws*np.maximum(np.linalg.norm(self.Q[1, j, :3], axis=1), np.linalg.norm(self.Q[2, j, :3], axis=1)); np.maximum.at(T, body, q); cu[cab] = T[cab]/(c.mat[cab, 2]*4*c.half[cab, 1]*c.half[cab, 2]*self.soften[cab]); cw[cab] = 2
        # does the whole building tip? where the push of the ground lands under its feet
        tip = np.zeros(c.ns); tl = np.zeros((c.ns, 3)); b = np.flatnonzero(self.on & c.basal)
        if len(b):
            s = c.st[c.jb[b]]; f = c.jf[b]; hx = .5*(np.abs(f[:, 1, 0])*c.w1[b]+np.abs(f[:, 2, 0])*c.w2[b]); hz = .5*(np.abs(f[:, 1, 2])*c.w1[b]+np.abs(f[:, 2, 2])*c.w2[b]); x, z = c.jp[b, 0], c.jp[b, 2]
            lo = lambda v: self._ext(s, v, np.minimum, 1e9); hi = lambda v: self._ext(s, v, np.maximum, -1e9); x0, x1, z0, z1 = lo(x-hx), hi(x+hx), lo(z-hz), hi(z+hz)
            for cs in ((0, 0), (1, 1), (1, -1), (2, 1), (2, -1)):
                q = self.Q[0, b]+(cs[1]*self.ws*self.Q[cs[0], b] if cs[0] else 0); fv = np.einsum('jm,jmk->jk', q[:, :3], f); mv = np.einsum('jm,jmk->jk', q[:, 3:], f); N = np.bincount(s, fv[:, 1], c.ns); X = np.bincount(s, fv[:, 1]*x+mv[:, 2], c.ns); Z = np.bincount(s, fv[:, 1]*z-mv[:, 0], c.ns); has = np.bincount(s, minlength=c.ns) > 0; Np = np.maximum(N, 1e-3); ex_ = (X/Np-(x0+x1)/2); ez = (Z/Np-(z0+z1)/2); ux, uz = np.abs(ex_)/np.maximum((x1-x0)/2, .01), np.abs(ez)/np.maximum((z1-z0)/2, .01); q = np.where(has, np.where(N <= 0, 9, np.maximum(ux, uz)), 0); m = q > tip; tip[m] = q[m]; tl[m] = np.stack([np.where(ux > uz, np.sign(ex_), 0), 0*ux, np.where(ux > uz, 0, np.sign(ez))], 1)[m]
        self.tick('limits', t); return use, why, case, cu, cw, tip, tl

    def _around(self, use, cu, rings=4):
        """Hardest load within a few blocks of each block."""
        c = self.c; top = cu.copy(); e = np.flatnonzero(self.on & ~c.earth); np.maximum.at(top, c.jb, use); np.maximum.at(top, c.ja[e], use[e])
        if not (top >= 1).any(): return top
        for _ in range(rings): w = top.copy(); np.maximum.at(w, c.ja[e], top[c.jb[e]]); np.maximum.at(w, c.jb[e], top[c.ja[e]]); top = w
        return top

    def _with(self, m):
        """Everything joined, however far away, to the blocks in m."""
        c = self.c; j = np.flatnonzero(self.on & ~c.earth); lab = connected_components(csr_matrix((np.ones(len(j)), (c.ja[j], c.jb[j])), (c.nb, c.nb)), False)[1]; hit = np.zeros(c.nb, bool); hit[lab[m]] = True; return hit[lab]

    def _way(self, wind):
        """Which way each building is already going, from its own weight if that says anything, else from the wind."""
        c = self.c; d = self.u[0, :, :3]*[1, 0, 1]; n = np.linalg.norm(d, axis=1); far = np.zeros(c.ns, int); o = np.argsort(n); far[c.st[o]] = o; v = d[far]; w = self.u[1, :, :3][far]*[1, 0, 1]; l = np.linalg.norm(v, axis=1); v = np.where((l > .01)[:, None] | (wind == 0), v, w); l = np.linalg.norm(v, axis=1); return (v/np.maximum(l, 1e-6)[:, None]*(l > 1e-3)[:, None])[c.st]

    def _axis(self, case):
        c = self.c; j = np.arange(c.nj); w = np.where(case == 0, 0, np.where(case < 3, 1, 2)); s = np.where(case == 0, 0, np.where(case % 2 == 1, self.ws, -self.ws)); q = self.Q[0, j]+s[:, None]*self.Q[w, j]; return (np.abs(q[:, 5])/c.w1 > np.abs(q[:, 4])/c.w2).astype(int)

    def _ext(self, s, v, fn, x): o = np.full(self.c.ns, x); fn.at(o, s, v); return o

    def land(self, new):
        """Rubble: what has just fallen lands on the first thing standing below it and stays there. A building that tips lands to one side."""
        c = self.c; t = time.time()
        if not hasattr(c, 'tree'): e = np.einsum('nkm,nm->nk', np.abs(c.rot), c.half); c.tree = lib().tree_new(c.nb, P((c.pos-e).astype('f4').copy()), P((c.pos+e).astype('f4').copy()))
        q = np.repeat(c.pos[new], 5, 0).reshape(-1, 5, 3); h = np.minimum(c.half[new, 0], c.half[new, 2])*.6; q[:, 1:, 0] += h[:, None]*[1, 1, -1, -1]; q[:, 1:, 2] += h[:, None]*[1, -1, 1, -1]
        foot = np.full(c.ns, 1e9); np.minimum.at(foot, c.st[new], c.pos[new, 1]-c.half[new, 1]); y0 = foot[c.st[new]]; ht = c.pos[new, 1]-y0; tl = self.lean[new]*np.array([w.startswith(('tips', 'sways')) for w in self.why[new]])[:, None]; go = np.abs(tl).sum(1) > .1
        for i, a in enumerate(np.radians([15, 30, 45, 60, 75])): q[go, i] = c.pos[new[go]]+tl[go]*(ht[go]*math.sin(a))[:, None]; q[go, i, 1] = y0[go]+ht[go]*math.cos(a)      # a toppling building sweeps an arc
        q = F(q.reshape(-1, 3)); hit, top = np.zeros(len(q), 'i4'), np.zeros(len(q)); ok = B(self.alive | (c.held & ~self.lost_ground)); lib().drop(C.c_void_p(c.tree), len(q), P(q), P(ok), P(hit), P(top)); w = np.repeat((c.dead+self.rub)[new]/5, 5); g = (hit >= 0); g[g] = self.alive[hit[g]]; add = np.bincount(hit[g], w[g], c.nb); self.rub += add; self.hit += (self.impact-1)*add; self.rub[new] = 0; self.tick('rubble', t); self.landed = (hit.reshape(-1, 5)[:, 0], top.reshape(-1, 5)[:, 0])

    def bang(self, at, radius):
        """Everything within half the radius goes; from there to the full radius it is weakened, less and less."""
        c = self.c; at = np.array(at, float); d = np.einsum('nxk,nx->nk', c.rot, at-c.pos); q = np.maximum(np.abs(d)-c.half, 0); r = np.linalg.norm(q, axis=1); r = np.where(c.held, 1e9, r); gone = self.alive & (r <= radius/2); part = self.alive & ~gone & (r < radius); self.soften[part] = np.clip((r[part]-radius/2)/(radius/2), .05, 1); self.blown |= gone; self.take(gone, 'blown out', 0); return int(gone.sum()), int(part.sum())

    def go(self):
        c = self.c; T0 = time.time(); dyn = False; rnd = 0; quiet = False
        if self.blast is not None: return self._blast()
        return self._rounds(0)

    def _blast(self):
        """First find out how the sound city carries its load, then blow the hole."""
        self.cut(); r = self.reach(); self.take(~r & self.alive, 'no way down to the ground', 0); self.cut(); self.ws = self.after_blast_wind; self.solve(0); self.Q0 = self.Q.copy(); n, m = self.bang(*self.blast); self.log(f'  blast at {tuple(self.blast[0])} radius {self.blast[1]:g} m: {n} blocks gone, {m} weakened'); self.cut(); self.livef = .5; return self._rounds(1, True)

    def _rounds(self, rnd, dyn=False):
        c = self.c; start = rnd
        while rnd < self.max_rounds+start:
            before = self.alive.copy(); n_h = 0; note = []
            for g, h in self.faces(): self.lost_ground[g] = True; self.fell[g] = rnd; self.why[g] = f'loose ground with an open face {h:.0f} m high'; note.append(f'{c.pieces[c.pc[g]]["id"]} slumps')
            self.cut(); r = self.reach(); lost = self.alive & ~r
            if lost.any(): self._name_lost(lost, rnd)
            self.cut()
            if not self.alive.any(): self._note(rnd, before, note); break
            if self.solver is not None and self.alive[self.idx].mean() < .5: lib().solver_free(C.c_void_p(self.solver)); self.solver = None
            self.solve(rnd); m = np.linalg.norm(self.u[0, :, :3], axis=1)+np.linalg.norm(self.u[0, :, 3:], axis=1)*np.where(c.bkind == c.kid['cable'], 0, c.half.max(1)); sag = self.alive & (m > 1.0) & ~self.slack; free = sag; near = sag
            if sag.any():                                                    # in each loose cluster the worst go first; what they were tied to is looked at again without them
                j = np.flatnonzero(self.on & ~c.earth); q = j[sag[c.ja[j]] & sag[c.jb[j]]]; lab = connected_components(csr_matrix((np.ones(len(q)), (c.ja[q], c.jb[q])), (c.nb, c.nb)), False)[1]; peak = np.zeros(c.nb); np.maximum.at(peak, lab, np.where(sag, m, 0)); free = sag & (m > .1*peak[lab]); near = sag.copy()
                for _ in range(2): w = near.copy(); np.logical_or.at(w, c.ja[j], near[c.jb[j]]); np.logical_or.at(w, c.jb[j], near[c.ja[j]]); near = w
                near |= self._with(sag) & ~np.isin(c.st, np.unique(c.st[sag]))                    # other buildings wait: loose parts are gone before they can push a neighbour over
            if free.any(): self.take(free, 'hardly held: sags or swings more than a metre', rnd, lean=self._way(0))
            use, why, case, cu, cw, tip, tl = self.limits(dyn); over = self.alive & (self.rho >= .95) & ~free
            if rnd == start: self.first = dict(use=use, why=why, case=case, cut=cu, cutwhy=cw, tip=tip, rho=self.rho.copy(), Q=self.Q.copy(), W=self.W.copy(), u=self.u.copy(), alive=before, reach=r)
            self.last = dict(use=use, why=why, case=case, cut=cu, cutwhy=cw, tip=tip, rho=self.rho.copy(), Q=self.Q.copy(), W=self.W.copy(), u=self.u.copy(), alive=before, reach=r)
            if near.any(): use, cu, over = np.where(near[c.jb] | (~c.earth & near[c.ja]), 0, use), np.where(near, 0, cu), over & ~self._with(near); tip[np.unique(c.st[near])] = 0       # nobody next to something loose is judged yet
            if free.any(): self.cut()
            if True:
                top = self._around(use, np.where(self.alive, cu, 0))                 # the worst of its neighbourhood gives first
                br = self.alive & (cu >= 1) & (cu >= .6*top); jo = self.on & (use >= 1) & (use >= .6*top[c.jb]); ax_ = self._axis(case); hg = jo & (why == 4) & ~self.hinge[np.arange(c.nj), ax_]; sl = jo & (why == 2) & c.slides & ~self.slip; sd = jo & (why == 3) & c.bearing & ~self.slid; off = jo & ~hg & ~sl & ~sd; ti = tip >= 1
                for w in np.unique(cw[br]): self.take(br & (cw == w), {4: 'snaps: too long or too thin for its load'}.get(int(w), WHY[int(w)]), rnd)
                self.hinge[np.flatnonzero(hg), ax_[hg]] = True; self.slip |= sl; self.slid |= sd; n_h = int(hg.sum()+sl.sum()+sd.sum())      # a bearing that is pushed sideways slides: the deck must be held somewhere else
                if off.any(): self.on &= ~off; self.broke |= off
                if ti.any():
                    b = c.basal & ti[c.st[c.jb]] & self.on; self.on &= ~b; s = ti[c.st] & self.alive; self.lean[s] = tl[c.st[s]]; self.tipped = getattr(self, 'tipped', set()) | set(np.flatnonzero(ti).tolist())
                    note += [f'{self.sname(q)} tips over' for q in np.flatnonzero(ti)[:4]]
                if over.any(): self.take(over, 'sways over under its own weight', rnd, lean=self._way(1))
                self.smashed[c.jb[off]] = True; q = off & ~c.earth; self.smashed[c.ja[q]] = True; self.smashed |= br
                if off.any(): note.append(f'{int(off.sum())} joints break ({", ".join(f"{int((why[off] == w).sum())} {WHY[w]}" for w in (1, 2, 3, 4) if (why[off] == w).any())})')
                moved = br.any() or off.any() or ti.any() or over.any()
                if not moved and not n_h and (self.alive == before).all() and not len(note): self._note(rnd, before, note); break
                self.cut()
            new = np.flatnonzero(before & ~self.alive); self.Q0 = self.Q.copy(); self.Q0[:, :, 4:][:, self.hinge] = 0; self.hit[:] = 0
            if len(new) and self.debris: self.land(new)
            dyn = len(new) > 0 or bool(note); self._note(rnd, before, note, n_h); rnd += 1
        else: self.log('  stopped: still moving after the last round')
        self.rounds = rnd; self.soak(); return self

    def soak(self):
        r = self.reach(); lost = self.alive & ~r
        if lost.any(): self._name_lost(lost, self.rounds)

    def _name_lost(self, lost, rnd):
        c = self.c; j = np.flatnonzero(self.on & ~c.earth); j = j[lost[c.ja[j]] & lost[c.jb[j]]]; n, lab = connected_components(csr_matrix((np.ones(len(j)), (c.ja[j], c.jb[j])), (c.nb, c.nb)), False); i = np.flatnonzero(lost); size = np.zeros(n, int); ps = np.unique(np.stack([lab[i], c.pc[i]], 1), axis=0); size[:] = np.bincount(ps[:, 0], minlength=n); s = size[lab[i]]; first = rnd == 0
        tipped = np.isin(c.st[i], list(getattr(self, 'tipped', set()))); self.take(i[tipped], 'tips over', rnd); rest = ~tipped
        self.take(i[rest & (s <= 1)], 'nothing under it' if first else 'lost what held it', rnd)
        for q in np.unique(s[rest & (s > 1)]): self.take(i[rest & (s == q)], f'{q} pieces that hold up only each other' if first else 'lost what held it', rnd)

    def _note(self, rnd, before, note, hinged=0):
        n = int((before & ~self.alive).sum()); self.history.append(dict(round=rnd, fell=n, hinged=hinged, note=note, on=self.on.copy(), standing=int(self.alive.sum())))
        if n or note or hinged: self.log(f'  round {rnd}: {n} blocks fall, {hinged} joints crack{"; " if note else ""}{"; ".join(note[:6])}')

    def sname(self, s):
        c = self.c
        if s < 0: return '?'
        i = np.flatnonzero(c.st == s)[0]; p = c.pieces[c.pc[i]]; return p.get('group') or p['id']

    # ---------------------------------------------------------------- results a designer can read
    @property
    def view(self):
        """The loads worth reading: as first drawn if something falls, settled (bearings turned) if nothing does."""
        return self.last if self.blast is None and hasattr(self, 'last') and not (self.fell[~self.c.held] >= 0).any() else self.first

    def flows(self):
        """Upright load handed from piece to piece, kN: dict (from, to) -> load. The ground is None."""
        c = self.c; j = np.flatnonzero(c.outer); V = np.einsum('jm,jmk->jk', self.view['Q'][0, j, :3], c.jf[j])[:, 1]; a = np.where(c.earth[j], -1, c.pc[c.ja[j]]); b = c.pc[c.jb[j]]; src, dst = np.where(V >= 0, b, a), np.where(V >= 0, a, b); g = c.pc[c.ja[j]]; out = {}
        for x, y, v, e, gp in zip(src, dst, np.abs(V), c.earth[j], g):
            if v > .05: k = (int(x) if x >= 0 else None, (None, int(gp)) if e and y < 0 else int(y)); out[k] = out.get(k, 0)+float(v)
        return out

    def path(self, name, deep=40):
        """Follow the weight of one piece down to the ground, always along the biggest share."""
        c = self.c; fl = {}
        for (x, y), v in self.flows().items(): fl.setdefault(x, []).append((v, y))
        i = c.index[name]; W = float(self.view['W'][c.pc == i].sum()); lines = [f'{name} ({c.pieces[i]["kind"]}) weighs {W:,.0f} kN']; seen = {i}
        for _ in range(deep):
            to = sorted(fl.get(i, []), key=lambda q: -q[0])
            if not to: lines.append('  goes nowhere: no way down to the ground'); break
            tot = sum(v for v, _ in to); v, y = to[0]; more = f', and {len(to)-1} more take {tot-v:,.0f} kN' if len(to) > 1 else ''
            if isinstance(y, tuple): lines.append(f'  {v:,.0f} kN into the ground at {c.pieces[y[1]]["id"]}{more}'); break
            lines.append(f'  {v:,.0f} kN to {c.pieces[y]["id"]} ({c.pieces[y]["kind"]}){more}')
            if y in seen: lines.append('  back where it has been: these pieces share the load'); break
            seen.add(y); i = y
        return lines

    def report(self):
        c = self.c; f = self.view; np_ = len(c.pieces); out = []
        use = np.zeros(np_); np.maximum.at(use, c.pc, f['cut']); why = np.full(np_, '', object); i = np.argsort(f['cut']); why[c.pc[i]] = [WHY.get(int(w), '') for w in f['cutwhy'][i]]
        o = np.argsort(f['use']); o = o[f['use'][o] > 0]
        for side in (c.jb, c.ja):
            q = o if side is c.jb else o[~c.earth[o]]; pcs = c.pc[side[q]]; u = f['use'][q]; m = u > use[pcs]
            for p_, x, w, e in zip(pcs[m], u[m], f['why'][q][m], c.earth[q][m]):
                if x > use[p_]: use[p_] = x; why[p_] = 'pressure on the ground' if e and w == 1 else 'joint '+WHY.get(int(w), '')
        fell = np.bincount(c.pc, self.fell >= 0, np_); tot = np.bincount(c.pc, minlength=np_); reason = {}
        for b in np.flatnonzero((self.fell >= 0)):
            p_ = c.pc[b]
            if p_ not in reason or self.fell[b] < reason[p_][0]: reason[p_] = (int(self.fell[b]), self.why[b])
        foot = c.foot; press = np.zeros(np_); q = np.flatnonzero(foot); np.maximum.at(press, c.pc[c.jb[q]], f['Q'][0][q, 0]/c.area[q])
        for p_ in range(np_):
            out.append(dict(id=c.pieces[p_]['id'], kind=c.pieces[p_]['kind'], load=round(float(use[p_])*100, 1), limit=why[p_], fell=round(float(fell[p_]/tot[p_]), 3), round=reason.get(p_, (None, ''))[0], reason=reason.get(p_, (None, ''))[1], ground_kpa=round(float(press[p_]), 0) if press[p_] else None))
        return out

    def odd(self):
        """Not breaking, but not something people build."""
        c = self.c; msg = []; f = self.view
        Q = f['Q'][0]
        for p_, p in enumerate(c.pieces):
            k = p['kind']; S = c.psize[p_]; b = np.flatnonzero(c.pc == p_) if k in ('bridge', 'truss', 'beam', 'stair', 'slab') and len(c.pieces) < 20000 else []
            if len(b) and np.any(Q):
                j = np.flatnonzero(np.isin(c.jb, b) & c.outer | np.isin(c.ja, b) & c.outer & ~c.earth); ax = c.prot[p_][:, 0 if S[0] >= S[2] or 'from' in p else 2]; L = S[0] if S[0] >= S[2] or 'from' in p else S[2]; Fy = Q[j, 0]*c.jf[j, 0, 1]+Q[j, 1]*c.jf[j, 1, 1]+Q[j, 2]*c.jf[j, 2, 1]; Fy = np.where(np.isin(c.jb[j], b), Fy, -Fy); j = j[Fy > .02*f['W'][b].sum()]; at = (c.jp[j]-c.pcen[p_])@ax; h = .5*(np.abs(c.jf[j, 1]@ax)*c.w1[j]+np.abs(c.jf[j, 2]@ax)*c.w2[j]); lo, hi = np.sort(np.clip(at-h, -L/2, L/2)), np.sort(np.clip(at+h, -L/2, L/2)); m = p.get('mat', KIND[k]['mat']); mx, rt = SPAN.get((k, m), (15, 26)); d = S[1]
                if len(at):
                    span = max([a-b_ for a, b_ in zip(lo[1:], np.maximum.accumulate(hi)[:-1])] or [0]); over = max(lo[0]+L/2, L/2-hi[-1])
                    if span > mx or span/d > rt: msg.append((p['id'], f'{k} spans {span:.0f} m, {span/d:.0f} times its depth; people build up to {mx} m and {rt} times'))
                    if k in ('slab', 'beam') and over/d > 10 or over > 12: msg.append((p['id'], f'{k} hangs out {over:.1f} m, {over/d:.0f} times its depth; 7 to 10 times is usual'))
            if k == 'column' and S[1]/min(S[0], S[2]) > 30: msg.append((p['id'], f'column is {S[1]/min(S[0], S[2]):.0f} times as tall as it is thick; 30 needs care, 60 is the limit'))
        for s in np.unique(c.st[c.bkind == c.kid['shell']]):
            i = np.flatnonzero((c.st == s)); lo, hi = (c.pos[i]-c.half[i]).min(0), (c.pos[i]+c.half[i]).max(0); H = hi[1]-lo[1]; w = min(hi[0]-lo[0], hi[2]-lo[2])
            if H/w > 10: msg.append((self.sname(s), f'tower is {H/w:.0f} times as tall as it is wide; over 10 is a pencil tower'))
        return msg

    def summary(self):
        c = self.c; body = ~c.held; n = int(body.sum()); down = int((self.fell[body] >= 0).sum()); vol = c.vol[body]; share = float(vol[self.fell[body] >= 0].sum()/max(vol.sum(), 1e-9)); f = self.view; hard = np.concatenate([f['use'], f['cut'], [0]])
        return dict(name=c.name, pieces=len(c.pieces), blocks=c.nb, joints=c.nj, fell=down, blown=int(self.blown.sum()), of=n, share=share, rounds=self.rounds, broke=int(self.broke.sum()), hardest=float(hard.max()), cracked=int((self.hinge.any(1) & self.on & (c.jt == 0)).sum()))


def load(path):
    with open(path) as f: return json.load(f)


def near_miss(city, run, reach=1.0):
    """Pieces that fell for want of a joint, and how far they were from the nearest piece: usually a drawing slip."""
    c = city; lost = np.unique(c.pc[(run.fell == 0) & ~c.held]); out = {}
    if not len(lost) or len(lost) > 5000: return out
    e = np.einsum('nkm,nm->nk', np.abs(c.rot), c.half); lo, hi = c.pos-e, c.pos+e; mine = np.isin(c.pc, lost)
    for p in lost[:400]:
        b = np.flatnonzero(c.pc == p); l, h = lo[b].min(0), hi[b].max(0); o = np.flatnonzero(c.pc != p); d = np.maximum(np.maximum(lo[o]-h, l-hi[o]), 0); g = np.linalg.norm(d, axis=1); i = g.argmin()
        if GAP < g[i] <= reach: out[c.pieces[p]['id']] = (c.pieces[c.pc[o[i]]]['id'], round(float(g[i]), 2))
    return out
