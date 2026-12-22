"""Collapse tester: does a city of structural pieces stand up, and what falls if part of it is blown out?

A game-design check, NOT engineering. Every piece is cut into stiff blocks joined by springs, the whole city is solved as one
sparse system, and each joint and each block is compared with a stated limit. What fails is taken out, its load moves on, repeat.
Metres, kilonewtons, y up (x east, z south, as in the game). The input format is described in FORMAT below and in the document.
"""
import ctypes as C, json, math, os, subprocess, sys, time
EARLY = 'numpy' not in sys.modules or os.environ.get('VECLIB_MAXIMUM_THREADS') == '1'
os.environ.setdefault('VECLIB_MAXIMUM_THREADS', '1')      # with more threads Apple's solver rounds its last digit differently from run to run, and a building on a knife's edge then has two answers. Too late once numpy is loaded: import core first, or set it outside
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import breadth_first_order, connected_components
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))

FORMAT = """
A city is one JSON file (or the same thing as a Python dict). Metres, kilonewtons, y up, x east, z south.

{ "name": "my block",
  "base": -10,        the underside of the world: ground that goes straight down to here is the earth
  "wind": 1,          1 = the full Hong Kong typhoon pressure, 0 = still air
  "edge": 250,        half the width of the world; ground faces out there are not cliffs
  "pieces": [ ... ],
  "joints": [ ... ] }

EVERY PIECE:  "id" (its own name)   "kind"   "size"   and where it is.
  "group": pieces with one group name are cast together where they touch. The name joins nothing by itself. No group: cast to whatever it touches.
  where, upright pieces: one of  "foot": [x,y,z]  middle of the underside
                                 "top":  [x,y,z]  middle of the top face (easiest for decks)
                                 "mid":  [x,y,z]  the centre
         with "size": [x, height, z] and, if turned, "yaw": degrees
  where, long pieces:   "from": [x,y,z], "to": [x,y,z]  with "size": [width, depth]
         the line runs along the middle of the TOP face (beam, stair, bridge, truss), so give walking height;
         for a cable (size [thickness]) and an arch (with "rise") it runs along the centre
  optional: "mat"  "live" crowd load in kPa   "weight" kN per cubic metre
            "street" a name, the same on every deck and house of one street or bridge: then its crowd also stands on one half of it,
                     on one side, in the middle third or at both ends. Only pieces with a crowd of their own ("live") count
            "strength" 1 = normal; on a whole building 2 means twice the walls, so it is twice as stiff too
            "cell" biggest block it is cut into, metres   "parts" stones in an arch   "anchor": true = bolted to rock (soil cannot hold a bolt)
            "plate" side of the end plates of a cable, metres (three times its thickness unless told)
            "links": true on a slab or foundation over 0.2 m thick = shear bars round its columns, twice the punching strength
            "drag" wind shape factor: 1.3 for a box, 1.0 for one with well rounded corners, 0.75 for a round tower
            "gust": [x, z] the share of this tool's own wind the piece should get, 1 if left out. 0 means none, even after what covers it falls
            "firm": true on a ground piece = pretend it cannot move, to test one part of a city by itself.
                    A thin block of rock drawn only to stand for the hill under a foot must be firm, or it is judged as the needle it is.

KIND        MAT (first is the default)            USE
ground      rock rock_strong rock_weak soil fill  hills, terraces, made ground (soil and fill need walls or slopes)
foundation  rc                                    pads, rafts, caissons (a tall one)
column      rc rc_old steel brick stone timber    legs, piers, stilts
wall        the same                              bearing walls, bridge piers
retaining   the same                              holds back soil or fill
slab        the same                              floors, decks, plazas (5 kPa of people unless told)
beam        the same                              also brackets, struts and ties
stair       the same                              rests on what is under each end
bridge      box, or any above                     rests on what is under it, pinned where it meets a side
truss       lattice                               the same, for long spans; also ties between towers
arch        rc stone brick                        needs something solid to push against
cable       strand                                a stay from tower to deck; pull only
shell       rc rc_old mega steel brick timber     a whole building, mostly air: walls, floors and people in one

GROUND is the earth itself only where it goes straight down to the base and is no more than twice as tall as it is wide.
  Rock that overhangs, bridges a gap, stands thin or lies on soil is cut into blocks and must carry itself.

HOW PIECES JOIN, unless you say otherwise. They must touch, or be within 0.02 m.
  same group, or no group    cast together: carries push, pull and bend
  different groups, stacked  rests: push and friction only, lifts and tips
  different groups, a deck let 0.1 m or more into a wall   held in its pocket: up, down and sideways, but not stiff
  different groups, side by side   NOT joined, however close; but a building that is going over leans on its neighbour
  bridge, truss, stair       rests on bearings with pins; where an end meets a side it is pinned. Pulled harder than the pin, an end that is
                             let into the wall slides in its pocket until it is out; one that only butts the wall drops
  anything on ground         rests, unless "anchor": true. What rests holds sideways with 0.6 of the weight on it, each foot by itself:
                             tie feet that push apart, or bolt them to rock. On soil nothing holds better, whatever the joint is called
Say otherwise with  {"a": "id", "b": "id", "type": "fixed" | "pin" | "rest" | "none" | "anchor"}  (these reach 0.10 m)
To hang something from above you must say "fixed" or "pin": resting under a thing is not hanging from it.
"""

GUST_TRIES = 80      # looks at the feet in one gust before the run is no verdict
OWN = .998      # share of a block's give that its other joints feel. Below 1 the steps in solver_solve always arrive
SETTLED = 1e-4; SQUEEZE = 240      # and how near is near enough: the change in the hardest push; steps at most
SUNK = .005      # metres a lifted foot may end inside what it stood on before the run is no verdict
# ------------------------------------------------------------------ limits. Breaking values, kPa. See the document for the sources.
# E is halved for cracked and creeping concrete. fc crush, ft pull, v shear, mu friction, rho weight kN/m3.
MAT = {
    'rc':     dict(E=15e6, fc=26800, ft=5000, v=2000, mu=.6, rho=24.5),      # fcu 40, one per cent of bars; v is for beams and walls with links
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
SEAT = 4.0                # at most this much stronger than the average of the plan where something small lands on a building: it lands on a floor edge or a column
KA = 0.3                  # push of retained ground, as a share of the weight above
FILL_FACE = 1.5           # an upright face of loose ground taller than this needs a wall
FILL_STEP = 3.0           # but a slope may be drawn in steps up to this tall, if nothing stands on the edge and there is room at its foot
SLOPE = {'fill': math.tan(math.radians(35)), 'soil': math.tan(math.radians(40))}      # the steepest slope that stands without a wall
STOUT = 2.0               # ground more than this many times as tall as it is wide is not taken for the earth
DOWEL = 300.0             # sideways hold of the pins in a bridge or stair bearing, kPa of its patch; half of it against lifting in wind
GAP = 0.02                # pieces this close count as touching
NEAR = 0.10               # as far as a joint you ask for by name reaches; and close enough to keep the wind off
ROCK_BOLT = 1000.0        # pull and sideways hold of bolts into rock, kPa of the foot
WIND_CF = 1.3
PUNCH = 0.462             # share of the shear limit a slab with no links has at 0.4 m of depth: 0.79 x 1.17 = 0.92 of 2 MPa. Thinner slabs a little more, thicker a little less
EDGE_FACTOR = 1.15        # a column never punches evenly: Hong Kong's figure for one inside a floor
AFTER_WIND, AFTER_CROWD = 1/3, .5      # what still blows and who is still there after a blast
SUDDEN, SUDDEN_WALLS = 1.5, 2.0        # how hard a lost support hits its neighbours: frames, and buildings that stand on their walls
GIVE = 0.3                # metres of give in what falling rubble lands on: weight x (1 + sqrt(1 + 2 x drop / give))
WALLS = {('shell', 'brick'), ('shell', 'rc_old'), ('shell', 'timber')}                 # stand on their walls
DUCTILE = {'rc', 'rc_old', 'mega', 'steel'}                                            # bars and plates that stretch before they part
# kind: default material, live load kPa, blocks (length, height, width)
KIND = {
    'ground':     dict(mat='rock', live=0, cell=(8, 8, 8)),
    'foundation': dict(mat='rc', live=0, cell=(8, 1e9, 8)),
    'column':     dict(mat='rc', live=0, cell=(1e9, 8, 1e9)),
    'wall':       dict(mat='rc', live=0, cell=(6, 6, 1e9)),
    'retaining':  dict(mat='rc', live=0, cell=(8, 1e9, 1e9)),
    'slab':       dict(mat='rc', live=5, cell=(6, 1e9, 6)),
    'beam':       dict(mat='rc', live=0, cell=(6, 1e9, 1e9)),
    'stair':      dict(mat='rc', live=5, cell=(6, 1e9, 1e9)),
    'bridge':     dict(mat='box', live=5, cell=(6, 1e9, 1e9)),
    'truss':      dict(mat='lattice', live=5, cell=(6, 1e9, 1e9)),
    'arch':       dict(mat='rc', live=0, cell=(1e9, 1e9, 1e9)),
    'cable':      dict(mat='strand', live=0, cell=(1e9, 1e9, 1e9)),
    'shell':      dict(mat='rc', live=0, cell=(6, 6, 6)),
}
MAT.update(box=dict(E=12e6, fc=14000, ft=6500, v=900, mu=.6, rho=11),        # prestressed or steel box deck, 45% solid
           lattice=dict(E=2.9e6, fc=5000, ft=5000, v=700, mu=.3, rho=1.1),   # steel truss: 1.4% of the outline is metal
           strand=dict(E=160e6, fc=1, ft=1.57e6, v=1, mu=0, rho=77))
# what people really build: outside these is 'odd', reported but never the reason something falls
SPAN = {('bridge', 'box'): (60, 30), ('truss', 'lattice'): (60, 30), ('slab', 'rc'): (10, 26), ('beam', 'rc'): (15, 26), ('beam', 'steel'): (25, 30), ('stair', 'rc'): (10, 23), ('beam', 'timber'): (10, 20)}
LINE = {'beam', 'stair', 'bridge', 'truss', 'arch', 'cable'}
LAID = {'stair', 'bridge', 'truss'}                                          # rest on what is under them
WHY = {1: 'crushed', 2: 'pulled apart', 3: 'sheared', 4: 'bent too far', 5: 'punched through', 6: 'off its seat', 7: 'buckled'}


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


def both(N, M1, w1, M2, w2, A, fc, ft):
    """Share of breaking of a section that must yield all over before it goes. Arrays; the sum is in fast.c."""
    a = F(np.stack(np.broadcast_arrays(N, M1, w1, M2, w2, A, fc, ft), 1)); o = np.zeros(len(a)); lib().both_many(C.c_long(len(a)), P(a), P(o)); return o


class Boxes:
    """Boxes in a tree: what a straight line passes through, and what a point lies in."""
    def __init__(self, pos, half, rot):
        self.pos, self.half, self.rot = F(pos), F(half), F(np.reshape(rot, (-1, 9))); e = np.einsum('nkm,nm->nk', np.abs(np.reshape(rot, (-1, 3, 3))), half); self.t = lib().tree_new(len(pos), P((pos-e).astype('f4').copy()), P((pos+e).astype('f4').copy()))

    def __del__(self):
        if getattr(self, 't', None) and _lib: _lib.tree_free(C.c_void_p(self.t)); self.t = None

    def rays(self, org, d, far, ok, rho=None, skip=None, tol=.03):
        """run: how far each line stays inside; mass: weight along it; gap: its longest stretch in the open; at: where that starts."""
        org = F(np.reshape(org, (-1, 3))); n = len(org); out = [np.zeros(n) for _ in range(4)]
        if n: d = F(np.broadcast_to(d, (n, 3))); far = F(np.broadcast_to(far, (n,))); lib().rays(C.c_void_p(self.t), P(self.pos), P(self.half), P(self.rot), P(F(rho)) if rho is not None else None, P(B(ok)), C.c_long(n), P(org), P(d), P(far), C.c_double(tol), P(I(skip)) if skip is not None else None, *[P(o) for o in out])
        return out

    def who(self, q, ok, tol=0.):
        q = F(np.reshape(q, (-1, 3))); o = np.full(len(q), -1, 'i4')
        if len(q): lib().who(C.c_void_p(self.t), P(self.pos), P(self.half), P(self.rot), P(B(ok)), C.c_long(len(q)), P(q), C.c_double(tol), P(o))
        return o


UP = np.array([0, 1., 0])


def grid(S, step, most, inset=.05):
    """Points spread over a rectangle, out to just inside its edges."""
    out = []
    for s in S: n = int(min(max(math.ceil(s/step)+1, 3), most)); i = min(.3, s*inset); out.append(np.linspace(-s/2+i, s/2-i, n))
    return np.stack(np.meshgrid(*out, indexing='ij'), -1).reshape(-1, 2)


def depth(h):
    """Thin slabs resist punching a little better than thick ones: Hong Kong concrete code, table 6.3."""
    d = np.maximum(np.maximum(.8*h, h-.05), .05); return np.maximum((.4/d)**.25, .67)


class City:
    """pieces: list of dicts, see FORMAT. After __init__ every piece is one or more blocks."""

    def __init__(self, data, log=None):
        t0 = time.time(); self.data = data; self.name = data.get('name', 'city'); self.base = float(data.get('base', 0)); self.wind = float(data.get('wind', 1)); self.edge = float(data.get('edge', 250)); self.pieces = list(data['pieces']); self.err = []; self.notes = []
        self.index = {}
        for i, p in enumerate(self.pieces):
            p.setdefault('id', f"{p.get('kind', '?')}{i}")
            if p['id'] in self.index: self.err.append(f"two pieces are called {p['id']}")
            self.index[p['id']] = i
        self._place(); self._earth(); self._split(); self._touch(); self._share(); self._joints(); self._facing(); self.t_read = time.time()-t0
        if self.err and log: [log('  input: '+e) for e in self.err[:20]]

    # -- where every piece is
    def _place(self):
        cen, siz, rots = [], [], []; self.ends = {}
        for i, p in enumerate(self.pieces):
            k = p.get('kind')
            if k not in KIND: raise SystemExit(f"{p['id']}: unknown kind {k}. Use one of {', '.join(KIND)}")
            if 'from' in p:
                L, R = frame(p['from'], p['to']); a, b = np.array(p['from'], float), np.array(p['to'], float); s = p['size']; s = s if isinstance(s, (list, tuple)) else [s, s]; w, d = (s[0], s[1]) if len(s) > 1 else (s[0], s[0])
                if k == 'cable': w = d = s[0]*.886
                S = (L, d, w); c = (a+b)/2; self.ends[i] = (a, b)
                if k not in ('cable', 'arch'): c = c-R[:, 1]*d/2          # the line runs along the top face
            else:
                S = tuple(float(v) for v in p['size']); yaw = p.get('yaw', 0) % 360; R = np.eye(3)
                if yaw % 180 == 90: S = (S[2], S[1], S[0])
                elif yaw % 180: R = turn(yaw)
                if 'foot' in p: c = np.array(p['foot'], float)+[0, S[1]/2, 0]
                elif 'top' in p: c = np.array(p['top'], float)-[0, S[1]/2, 0]
                elif 'mid' in p: c = np.array(p['mid'], float)
                else: raise SystemExit(f"{p['id']}: needs foot, top, mid, or from and to")
            if min(S) <= 0: raise SystemExit(f"{p['id']}: size must be more than nothing")
            cen.append(c); siz.append(S); rots.append(R)
        self.pcen, self.psize, self.prot = np.array(cen, float).reshape(-1, 3), np.array(siz, float).reshape(-1, 3), np.array(rots, float).reshape(-1, 3, 3); self._names()

    def _names(self):
        self.kinds = np.array([p['kind'] for p in self.pieces]); self.kname = list(KIND); self.kid = {k: i for i, k in enumerate(KIND)}; self.pkind = np.array([self.kid[k] for k in self.kinds], 'i4')
        g = {}; self.pgroup = np.array([g.setdefault(p['group'], len(g)) if p.get('group') else -1 for p in self.pieces], 'i4'); self.gname = list(g)
        self.gmat = [p.get('mat', 'rock') if p['kind'] == 'ground' else None for p in self.pieces]; self.psoft = np.array([m in ('fill', 'soil') for m in self.gmat], bool); self.pfirm = np.array([bool(p.get('firm')) and p['kind'] == 'ground' for p in self.pieces], bool)

    # -- which ground is the earth itself, and which is rock that has to carry itself
    def _plumb(self, bx, pts, own, soft, ok):
        """Does the ground go straight down from here to the base? Rock must stand on rock."""
        far = np.maximum(pts[:, 1]-self.base, 0); good = far <= .06
        for s in (False, True):
            m = ~good & (soft[own] == s)
            if m.any(): q = np.flatnonzero(m); r = bx.rays(pts[q], -UP, far[q], ok if s else ok & ~soft)[0]; good[q] = r >= far[q]-.06
        return good

    def _stout(self, bx, pts, own, soft, rot):
        """Is the rock here wide enough for what rises above it?"""
        up = bx.rays(pts, UP, 3000., ~soft)[0]; w = np.full(len(pts), 1e9)
        for a in (0, 2): d = rot[own][:, :, a]; far = up*.5+1; w = np.minimum(w, bx.rays(pts, d, far, ~soft)[0]+bx.rays(pts, -d, far, ~soft)[0])
        return up <= STOUT*w+.05

    def _earth(self):
        G = np.flatnonzero(self.kinds == 'ground'); self.whole = np.zeros(len(self.pieces), bool); self.needle = np.zeros(len(self.pieces), bool); self.gbox = None
        if not len(G): return
        pos, half, rot = self.pcen[G].copy(), self.psize[G]/2, self.prot[G]; firm, soft = self.pfirm[G], self.psoft[G]; lo, hi = pos[:, 1]-half[:, 1], pos[:, 1]+half[:, 1]; f = firm & (lo > self.base); half[f, 1] = (hi[f]-self.base)/2; pos[f, 1] = (hi[f]+self.base)/2      # firm ground counts as reaching all the way down
        bx = self.gbox = Boxes(pos, half, rot); self.gsoft = soft; own, at, pl = [], [], []
        for i in range(len(G)):
            if firm[i]: continue
            g = grid(half[i, [0, 2]]*2, 6., 41); q = np.zeros((len(g), 3)); q[:, [0, 2]] = g; q[:, 1] = -half[i, 1]+.02; own.append(np.full(len(g), i)); at.append(pos[i]+q@rot[i].T)
        W = np.ones(len(G), bool)
        if own:
            own, at = np.concatenate(own), np.concatenate(at); q = np.flatnonzero(~soft[own]); thin = np.zeros(len(G), bool)
            for t in (.01, .15, .3, .45, .6, .75, .9): p = at[q].copy(); p[:, 1] += t*2*half[own[q], 1]; bad = ~self._stout(bx, p, own[q], soft, rot); np.logical_or.at(thin, own[q], bad)
            W &= ~thin; self.needle[G[thin]] = True
            np.logical_and.at(W, own, self._plumb(bx, at, own, soft, ~thin)); W |= firm      # straight down through any rock that is not itself a needle
        self.whole[G] = W; loose = G[~W & (lo <= self.base+.05)]
        if len(loose):                                                       # thin rock that comes up out of the bottom of the world has to be held by something
            e = np.einsum('nkm,nm->nk', np.abs(rot), half); a, b = (pos-e).min(0), (pos+e).max(0); p = dict(id='(the rock below)', kind='ground', mat='rock', firm=True, hidden=True, mid=[(a[0]+b[0])/2, self.base-1, (a[2]+b[2])/2], size=[b[0]-a[0]+20, 2, b[2]-a[2]+20])
            self.pieces.append(p); self.pcen = np.vstack([self.pcen, p['mid']]); self.psize = np.vstack([self.psize, p['size']]); self.prot = np.concatenate([self.prot, np.eye(3)[None]]); self.whole = np.append(self.whole, True); self.needle = np.append(self.needle, False); self._names()

    def _held(self):
        """Cells of ground that is not the earth as a whole: those that still are, and those that must be carried."""
        g = np.flatnonzero(self.isground); self.held = np.zeros(self.nb, bool); self.held[g] = self.whole[self.pc[g]]; cut = g[~self.held[g]]
        if not len(cut): return
        S = grid((1, 1), .5, 3, .04); n = len(S); own = np.repeat(np.arange(len(cut)), n); h = self.half[cut]; loc = np.zeros((len(cut), n, 3)); loc[:, :, 0], loc[:, :, 2] = S[None, :, 0]*2*h[:, None, 0], S[None, :, 1]*2*h[:, None, 2]; soft = self.psoft[self.pc[cut]]
        def at(t): q = loc.copy(); q[:, :, 1] = ((2*t-1)*h[:, 1])[:, None]; return (self.pos[cut][:, None]+np.einsum('nkm,nim->nik', self.rot[cut], q)).reshape(-1, 3)
        ok = np.ones(len(cut), bool); rs = np.flatnonzero(~soft[own])
        for t in (.1, .5, .9): p = at(t)[rs]; bad = ~self._stout(self.gbox, p, own[rs], self.gsoft, self.rot[cut]) if len(rs) else []; np.logical_and.at(ok, own[rs], ~np.asarray(bad, bool))
        bot = at(.02/np.maximum(2*h[:, 1], .05)); firm = self.pfirm[self.pc]; pos, half = self.pos[g].copy(), self.half[g].copy(); hi = pos[:, 1]+half[:, 1]; f = firm[g] & (hi > self.base); half[f, 1] = (hi[f]-self.base)/2; pos[f, 1] = (hi[f]+self.base)/2; bx = Boxes(pos, half, self.rot[g]); gs = self.psoft[self.pc[g]]; inv = np.full(self.nb, -1); inv[g] = np.arange(len(g)); me = inv[cut]
        m = np.ones(len(g), bool); m[me] = ok; good = self._plumb(bx, bot, me[own], gs, m); np.logical_and.at(ok, own, good)
        self.held[cut] = ok

    # -- pieces to blocks
    def _split(self):
        pos, half, rot, pc, nib, inner, end = [], [], [], [], [], [], []; n = 0
        for i, p in enumerate(self.pieces):
            k = p['kind']; S = self.psize[i]; R = self.prot[i]; c = self.pcen[i]; line = k in LINE
            if k == 'arch':
                a, b = self.ends[i]; L, d, w = S; N = max(1, int(p.get('parts', 10))); ts = np.linspace(0, 1, N+1); pts = a+(b-a)*ts[:, None]+np.outer(4*p['rise']*ts*(1-ts), [0, 1, 0])
                for m in range(N):
                    l, r = frame(pts[m], pts[m+1]); pos.append((pts[m]+pts[m+1])/2); half.append((l/2, d/2, w/2)); rot.append(r); pc.append(i); nib.append(.15 if m in (0, N-1) else 0); end.append((m == 0)+2*(m == N-1))
                    if m: inner.append((n+m-1, n+m, 3, *pts[m], d, w))
                n += N; continue
            cell = p.get('cell', KIND[k]['cell']); cell = (cell,)*3 if isinstance(cell, (int, float)) else cell
            if k in ('wall', 'retaining') and S[2] > S[0]: cell = (cell[2], cell[1], cell[0])
            if k == 'ground':
                if self.whole[i]: cell = (1e9,)*3
                while np.prod([max(1, math.ceil(S[m]/cell[m]-.25)) for m in range(3)]) > 2500: cell = tuple(q*1.2 for q in cell)
            nx, ny, nz = (max(1, math.ceil(S[m]/cell[m]-.25)) for m in range(3))
            if nx*ny*nz == 1: pos.append(c); half.append((S[0]/2, S[1]/2, S[2]/2)); rot.append(R); pc.append(i); nib.append(.15 if line else 0); end.append(3 if line else 0); n += 1; continue
            hx, hy, hz = S[0]/nx/2, S[1]/ny/2, S[2]/nz/2; g = np.stack(np.meshgrid(np.arange(nx), np.arange(ny), np.arange(nz), indexing='ij'), -1).reshape(-1, 3)
            loc = (2*g+1)*[hx, hy, hz]-np.array(S)/2; w = c+loc@R.T; m = len(g); pos.extend(w); half.extend([(hx, hy, hz)]*m); rot.extend([R]*m); pc.extend([i]*m)
            nib.extend([.15 if q[0] in (0, nx-1) else 0 for q in g] if line else [0]*m); end.extend([(q[0] == 0)+2*(q[0] == nx-1) for q in g] if line else [0]*m)
            ix = np.arange(m).reshape(nx, ny, nz)
            for ax, (A, Bb, q) in enumerate(((ix[:-1], ix[1:], hx), (ix[:, :-1], ix[:, 1:], hy), (ix[:, :, :-1], ix[:, :, 1:], hz))):
                if A.size: mid = w[A.ravel()]+R[:, ax]*q; d1, d2 = [(2*hy, 2*hz), (2*hz, 2*hx), (2*hx, 2*hy)][ax]; inner.extend(zip(n+A.ravel(), n+Bb.ravel(), [ax]*A.size, mid[:, 0], mid[:, 1], mid[:, 2], [d1]*A.size, [d2]*A.size))
            n += m
        self.pos, self.half, self.rot, self.pc, self.nib, self.end = np.array(pos, float).reshape(-1, 3), np.array(half, float).reshape(-1, 3), np.array(rot, float).reshape(-1, 3, 3), np.array(pc, 'i4'), np.array(nib, float), np.array(end, 'i4'); self.nb = n
        self.inner = np.array(inner, float).reshape(-1, 8); self.flat = np.abs(self.rot-np.eye(3)).max((1, 2)) < 1e-9
        # materials, one row a piece
        cols = ('E', 'fc', 'ft', 'v', 'mu', 'rho'); M = np.zeros((len(self.pieces), 6)); cache = {}
        for i, p in enumerate(self.pieces):
            k = p['kind']; m = p.get('mat', KIND[k]['mat']); key = (k == 'shell', k == 'ground', m)
            if key not in cache:
                T = SHELL if k == 'shell' else {q: MAT['fill' if q in ('fill', 'soil') else 'rock'] for q in BEAR} if k == 'ground' else MAT
                if m not in T: raise SystemExit(f"{p['id']}: unknown material {m} for a {k}. Use one of {', '.join(T)}")
                cache[key] = [T[m][c] for c in cols]
            M[i] = cache[key]; s = p.get('strength', 1)
            if s != 1: M[i, 0 if k == 'shell' else 1:4] *= s                  # a building twice as strong has twice the walls, so it is twice as stiff
            if 'weight' in p: M[i, 5] = p['weight']
        self.mname = np.array([p.get('mat', KIND[p['kind']]['mat']) for p in self.pieces]); live = np.array([p.get('live', KIND[p['kind']]['live']) for p in self.pieces], float)
        for n in sorted({str(p['street']) for p in self.pieces if p.get('street')}):      # a street whose houses can't empty hides half of what a one-sided crowd does
            on = [i for i, p in enumerate(self.pieces) if str(p.get('street') or '') == n]; full = [self.pieces[i]['id'] for i in on if self.pieces[i]['kind'] == 'shell' and live[i] <= 0]; twice = [self.pieces[i]['id'] for i in on if self.pieces[i]['kind'] == 'shell' and live[i] > 0 and 'weight' not in self.pieces[i]]; some = lambda x: ', '.join(x[:4])+(' ...' if len(x) > 4 else '')
            if full: self.err.append(f'street {n}: {len(full)} houses count as always full, because they have no "live" of their own, so half a street is judged too kindly: {some(full)}')
            if twice: self.err.append(f'street {n}: {len(twice)} houses have "live" but their usual "weight", so their people count twice and never all leave: {some(twice)}')
            if not any(live[i] > 0 for i in on): self.err.append(f'street {n}: nothing on it has a crowd of its own, so half a street is not asked at all')
        self.pmat = M; self.mat = M[self.pc]; self.vol = 8*self.half.prod(1); self.bkind = self.pkind[self.pc]
        plan = 4*self.half[:, 0]*self.half[:, 2]*np.abs(self.rot[:, 1, 1]); self.dead = self.mat[:, 5]*self.vol; self.livew = live[self.pc]*plan
        self.isground = self.bkind == self.kid['ground']; self.soft = self.psoft[self.pc]; self._held()
        self.daf = np.array([SUDDEN_WALLS if (p['kind'], m) in WALLS or p['kind'] == 'wall' or m in ('brick', 'stone') else SUDDEN for p, m in zip(self.pieces, self.mname)], float)[self.pc]

    # -- who touches whom
    def _apart(self, i, j):
        """Clear air between two blocks, metres; less than nothing if they overlap."""
        d = self.pos[j]-self.pos[i]; out = np.full(len(i), -1e9)
        for r in (self.rot[i], self.rot[j]):
            for a in range(3): x = r[:, :, a]; s = np.abs((d*x).sum(1)); s -= (np.abs(np.einsum('nk,nkm->nm', x, self.rot[i]))*self.half[i]).sum(1); s -= (np.abs(np.einsum('nk,nkm->nm', x, self.rot[j]))*self.half[j]).sum(1); out = np.maximum(out, s)
        return out

    def _touch(self):
        """Lines are drawn out by 0.15 m at each end so that they lie on something, but that never lets them reach further than anything else."""
        h = self.half.copy(); h[:, 0] += self.nib; out = C.POINTER(Contact)(); L = lib()
        n = L.contacts(self.nb, P(F(self.pos)), P(F(h)), P(F(self.rot.reshape(-1, 9))), P(B(self.flat)), P(self.pc), C.c_double(NEAR), C.byref(out))
        c = np.frombuffer((C.c_char*(n*CDT.itemsize)).from_address(C.addressof(out.contents)), CDT).copy() if n else np.zeros(0, CDT); L.release(out)
        air = -c['sink'].copy(); e = np.flatnonzero((self.nib[c['a']] > 0) | (self.nib[c['b']] > 0))
        if len(e): air[e] = self._apart(c['a'][e], c['b'][e])
        m = air <= NEAR; c, air = c[m], air[m]; self.near = c.copy(); named = np.zeros(len(c), bool)
        J = self.data.get('joints', [])
        if J: n_ = len(self.pieces); want = [min(x, y)*n_+max(x, y) for x, y in ((self.index.get(q['a'], -1), self.index.get(q['b'], -1)) for q in J)]; pa, pb = self.pc[c['a']].astype('i8'), self.pc[c['b']].astype('i8'); named = np.isin(np.minimum(pa, pb)*n_+np.maximum(pa, pb), want)
        self.con = c[(air <= GAP+1e-3) | named]; self._butts()

    def _butts(self):
        """The end of a line that is let into something, or butts it, meets it with its end, not with its top. sink becomes how far it is let in."""
        c = self.con; cable = self.kid['cable']
        for me, it in (('a', 'b'), ('b', 'a')):
            i, o = c[me], c[it]; ax = self.rot[i][:, :, 0]; s = np.where(((c['p']-self.pos[i])*ax).sum(1) >= 0, 1, -1); live = (self.nib[i] > 0) & (np.where(s > 0, self.end[i] & 2, self.end[i] & 1) > 0) & (self.bkind[i] != cable) & (self.bkind[i] != self.kid['arch'])
            q = np.flatnonzero(live)
            if not len(q): continue
            i, o, s, ax = i[q], o[q], s[q], ax[q]; out = ax*s[:, None]; tip = self.pos[i]+out*self.half[i, :1]; yy, zz = self.rot[i][:, :, 1], self.rot[i][:, :, 2]; ins = np.ones(len(q), bool)
            for t in (-.9, .9): l = np.abs(np.einsum('nkm,nk->nm', self.rot[o], tip+yy*(t*self.half[i, 1:2])-self.pos[o])); ins &= (l <= self.half[o]+GAP).all(1)
            reach = lambda x: (np.abs(np.einsum('nk,nkm->nm', x, self.rot[o]))*self.half[o]).sum(1)
            along = np.abs((c['f'][q, :3]*out).sum(1)); deep = np.clip(((tip-self.pos[o])*out).sum(1)+reach(out), 0, None)
            f = q[along >= .7]; c['sink'][f] = np.where(ins[along >= .7], deep[along >= .7], c['sink'][f]-.15)
            m = ins & (along < .7); q, i, o, out, tip, yy, zz, deep = q[m], i[m], o[m], out[m], tip[m], yy[m], zz[m], deep[m]
            if not len(q): continue
            def lap(x, h): r = (np.abs(np.einsum('nk,nkm->nm', x, self.rot[o]))*self.half[o]).sum(1); d = ((self.pos[o]-tip)*x).sum(1); a, b = np.maximum(-h, d-r), np.minimum(h, d+r); return np.maximum(b-a, .02), (a+b)/2
            (w1, y0), (w2, z0) = lap(yy, self.half[i, 1]), lap(zz, self.half[i, 2]); sg = 1 if me == 'a' else -1
            c['f'][q] = np.concatenate([out*sg, yy, zz], 1); c['w1'][q], c['w2'][q], c['area'][q], c['sink'][q] = w1, w2, w1*w2, deep; c['p'][q] = tip-out*(deep/2)[:, None]+yy*y0[:, None]+zz*z0[:, None]
        self.con = c

    def _share(self):
        """Things drawn in the same place are one thing: what they share is shared out between them."""
        c = self.near; a, b = c['a'], c['b']; kind = np.where(self.bkind == self.kid['shell'], 1, np.where(self.bkind == self.kid['truss'], 2, np.where(self.bkind == self.kid['cable'], 3, np.where(self.isground, -1, 0)))); m = (c['sink'] > .02) & (kind[a] == kind[b]) & (kind[a] >= 0); lap = np.zeros(self.nb); v = (c['area']*c['sink'])[m]
        np.add.at(lap, a[m], np.minimum(v, self.vol[a[m]])); np.add.at(lap, b[m], np.minimum(v, self.vol[b[m]])); part = np.where(lap >= .5*self.vol, self.vol/(self.vol+lap), 1.); self.mat[:, :4] *= part[:, None]; self.dead *= part; self.livew *= part; self.part = part
        hit = np.flatnonzero(part < 1)
        if len(hit):
            seen = set()
            for i, j in zip(self.pc[a[m]], self.pc[b[m]]):
                for x, y in ((i, j), (j, i)):
                    if x not in seen and (part[self.pc == x] < 1).any(): seen.add(x); self.err.append(f"{self.pieces[x]['id']} is drawn in the same place as {self.pieces[y]['id']}: what they share is counted once")
                if len(seen) > 20: break

    def _once(self, a, b, f, p, w1, w2, ar, sink, ok, grid=16):
        """Where two pieces overlap, as straight pieces of a round wall do at every corner, both touch the same strip of a third. That strip is one joint, not two: it is shared out."""
        c = self.near; cls = np.where(self.isground, -1, np.where(self.bkind == self.kid['shell'], 1, np.where(self.bkind == self.kid['truss'], 2, 0))); m = (c['sink'] > .02) & (cls[c['a']] == cls[c['b']]) & (self.part[c['a']] == 1) & (self.part[c['b']] == 1); n = self.nb
        if not m.any() or not len(a): return w1, w2, ar, p
        A, B = c['a'][m].astype('i8'), c['b'][m].astype('i8'); x, y = np.concatenate([A, B]), np.concatenate([B, A]); o = np.argsort(x, kind='stable'); y = y[o]; at = np.zeros(n+1, 'i8'); np.add.at(at, x+1, 1); at = np.cumsum(at)
        J = np.flatnonzero(ok); a, b = a.astype('i8'), b.astype('i8'); half, u = (np.arange(grid)+.5)/grid-.5, []
        for me, it in ((a, b), (b, a)):                                     # the joints of block `it`, and which of them have partners that overlap
            key = it[J]*n+me[J]; o = np.argsort(key, kind='stable'); ks, kj = key[o], J[o]; cnt = at[me[J]+1]-at[me[J]]
            for lo in np.split(np.arange(len(J)), np.flatnonzero(np.diff(np.cumsum(cnt)//4000000))+1):
                j = np.repeat(J[lo], cnt[lo]); q = np.repeat(at[me[J[lo]]]-np.concatenate([[0], np.cumsum(cnt[lo])[:-1]]), cnt[lo])+np.arange(len(j)); want = it[j]*n+y[q]; i, e = np.searchsorted(ks, want, 'left'), np.searchsorted(ks, want, 'right'); z = np.flatnonzero(e > i)
                for t in range(int((e-i).max(initial=0))): v = z[i[z]+t < e[z]]; u.append(np.stack([j[v], kj[i[v]+t], np.full(len(v), int(it is a))], 1))
        u = np.concatenate(u) if u else np.zeros((0, 3), 'i8'); u = u[u[:, 0] != u[:, 1]]; u = u[np.abs((f[u[:, 0], 0]*f[u[:, 1], 0]).sum(1)) > .9]
        hit, at_ = np.unique(u[:, 0], return_inverse=True)
        if not len(hit): return w1, w2, ar, p
        G1, G2 = np.meshgrid(half, half, indexing='ij'); G1, G2 = G1.ravel(), G2.ravel(); over = np.ones((2, len(hit), grid*grid), 'f4')
        for q in np.array_split(np.arange(len(u)), len(u)//20000+1):
            j, k = u[q, 0], u[q, 1]; pts = (p[j]-p[k])[:, None]+f[j, 1][:, None]*(G1*w1[j, None])[:, :, None]+f[j, 2][:, None]*(G2*w2[j, None])[:, :, None]; inn = lambda v, w: np.abs(np.einsum('ngk,nk->ng', pts, v)) <= w[:, None]
            np.add.at(over, (u[q, 2], at_[q]), inn(f[k, 1], w1[k]/2) & inn(f[k, 2], w2[k]/2) & inn(f[k, 0], (np.abs(sink[k])+np.abs(sink[j]))/2+.1))
        g = 1/(over[0]*over[1]); s = g.mean(1); w1, w2, ar, p = w1.copy(), w2.copy(), ar.copy(), p.copy(); P0 = p[hit].copy()
        for G, w, k in ((G1, w1, 1), (G2, w2, 2)):                          # it moves to the middle of what is left, and gets as narrow as that is
            mid = (g*G).sum(1)/g.sum(1); wide = np.sqrt(12*(g*(G-mid[:, None])**2).sum(1)/g.sum(1)+1/grid**2); P0 += f[hit, k]*(mid*w[hit])[:, None]; w[hit] *= np.minimum(np.minimum(wide, 1), 1-2*np.abs(mid))
        p[hit] = P0; ar[hit] *= s; return w1, w2, ar, p

    def structures(self, on):
        """Blocks that hold together: cast together, or of one name and joined. A shared name alone joins nothing."""
        g = self.pgroup[self.pc]; a, b = self.ja, self.jb; m = on & ~self.earth & ~self.lean & ((self.jt == 0) | ((g[a] >= 0) & (g[a] == g[b]))); n, lab = connected_components(csr_matrix((np.ones(m.sum(), 'i1'), (a[m], b[m])), (self.nb, self.nb)), False); return n, lab

    def _joints(self):
        """Contacts to joints. Kind of joint: 0 fixed, 1 pin, 2 rest. earth: held by the earth, which is then on the a side."""
        c = self.con; held, gnd, soft, pc = self.held, self.isground, self.soft, self.pc; n_ = len(self.pieces); K = self.kid; kinds = lambda s: np.isin(np.arange(len(KIND)), [K[k] for k in s]); line, laid = kinds(LINE), kinds(LAID); cable, arch, shell, slab = K['cable'], K['arch'], K['shell'], K['slab']
        idx = np.flatnonzero(~(held[c['a']] & held[c['b']])); a, b = c['a'][idx].copy(), c['b'][idx].copy(); f = c['f'][idx].reshape(-1, 3, 3).copy(); pj = c['p'][idx].copy(); w1, w2, ar, sink = (c[k][idx].copy() for k in ('w1', 'w2', 'area', 'sink'))
        def swap(m): a[m], b[m] = b[m].copy(), a[m].copy(); f[m, 0] *= -1
        swap(held[b] | (gnd[b] & ~gnd[a])); ea = held[a]; up = np.abs(f[:, 0, 1]) > .7; swap(~ea & up & (f[:, 0, 1] < 0))      # the earth goes on the a side, else whatever is underneath
        ga, gb = gnd[a], gnd[b]; ka, kb = self.bkind[a], self.bkind[b]; g1, g2 = self.pgroup[pc[a]], self.pgroup[pc[b]]; m = len(a); t = np.zeros(m, 'i4'); keep = np.ones(m, bool); lean = np.zeros(m, bool); pocket = np.zeros(m, bool)
        # two buildings, or two parts of one
        s = ~ga & ~gb; other = s & (g1 >= 0) & (g2 >= 0) & (g1 != g2); ln = line[ka] | line[kb]; t[other & up] = 2
        thick = np.abs(np.einsum('nk,nkm->nm', np.tile(UP, (m, 1)), self.rot[a])*2)*1.; ta = (np.abs(self.rot[a][:, 1])*self.half[a]).sum(1)*2; tb = (np.abs(self.rot[b][:, 1])*self.half[b]).sum(1)*2
        pocket |= other & up & (sink >= .9*np.minimum(ta, tb))                             # one is let right into the other
        flat_ = np.isin(ka, [slab, K['foundation']]) & (ta < tb), np.isin(kb, [slab, K['foundation']]) & (tb < ta); ya, yb = self.pos[a][:, 1], self.pos[b][:, 1]; inside = np.where(flat_[0], np.abs(ya-yb)+ta/2 <= tb/2+GAP, np.where(flat_[1], np.abs(ya-yb)+tb/2 <= ta/2+GAP, False))
        q = np.flatnonzero(other & ~up & ~ln & (sink >= .1) & inside)                      # a deck let 0.1 m or more into a wall has a pocket to lie in
        if len(q):
            pocket[q] = True; v1 = np.abs(f[q, 1, 1]) > .7; wide = np.where(v1, w2[q], w1[q]); across = np.where(v1[:, None], f[q, 2], f[q, 1]); into = f[q, 0].copy(); f[q, 0], f[q, 1], f[q, 2] = UP, into, across; w1[q], w2[q] = sink[q], wide; ar[q] = w1[q]*w2[q]
        t[pocket] = 1; lean |= other & ~up & ~ln & ~pocket; t[lean] = 2                     # side by side: only if one is going over does it lean on the other
        d = s & (laid[ka] | laid[kb]); sock = sink > .15; t[d & up & ~sock] = 2; t[d & (~up | sock)] = 1; pocket &= ~d; tr = K['truss']; t[d & laid[ka] & laid[kb] & (((ka == kb) & (ka == tr)) | ((g1 >= 0) & (g1 == g2)))] = 0      # lengths of one deck, named as one group, run through
        cab = (ka == cable) | (kb == cable); t[cab] = 1
        # ground with ground: rock is one with rock; loose ground only lies there
        r = ga & gb; t[r] = 0; sf = r & (soft[a] | soft[b]); t[sf] = 2; keep[sf & ~up] = False; keep[r & ea & up & (f[:, 0, 1] < 0)] = False      # the earth never hangs on to rock below it
        # building on ground, under it, or beside it
        g = ga & ~gb; foot = g & up & (f[:, 0, 1] > 0) & ~np.isin(kb, [cable, arch]); t[foot] = 2; keep[g & up & (f[:, 0, 1] <= 0) & ~cab] = False
        over = gb & ~ga; t[over & ~cab] = 2; keep[over & ~up & ~cab] = False                # ground on top of a building rests on it
        side = g & ~up; keep[side & ~line[kb] & (kb != slab)] = False; keep[side & soft[a]] = False; t[side] = 1; t[g & (kb == arch)] = 0; t[g & cab] = 1; keep[g & cab & soft[a]] = False
        # explicit joints win
        J = self.data.get('joints', []); names = {'fixed': 0, 'pin': 1, 'rest': 2}; anchor = np.zeros(m, bool); A_, B_ = pc[a].astype('i8'), pc[b].astype('i8'); key = np.minimum(A_, B_)*n_+np.maximum(A_, B_)
        for q in J:
            x, y = self.index.get(q['a']), self.index.get(q['b'])
            if x is None or y is None: self.err.append(f"joint between {q['a']} and {q['b']}: no such piece"); continue
            z = key == min(x, y)*n_+max(x, y); ty = q['type']
            if not z.any(): self.err.append(f"joint between {q['a']} and {q['b']}: they do not touch"); continue
            keep[z] = ty != 'none'; lean[z] = False; pocket[z] = False
            if ty == 'anchor': anchor |= z
            elif ty in names: t[z] = names[ty]
        an, firm = np.array([bool(p.get('anchor')) for p in self.pieces], bool)[pc], self.pfirm[pc]; anchor |= (ga & ~gb & an[b] & ~cab) | (gb & ~ga & an[a] & ~cab)
        fs = ea & firm[a] & ~foot & ~cab & ~gb; keep |= fs; t[fs] = 0; bolt = fs.copy()     # firm ground beside or above holds whatever touches it
        nob = anchor & (soft[a] | soft[b]) & ~firm[a]
        for x in np.setdiff1d(pc[b[nob & up & (f[:, 0, 1] > 0)]], pc[b[anchor & ~nob & ~gb]]): self.err.append(f"{self.pieces[x]['id']}: bolts do not hold in soil or made ground, so it only rests there. Take it down to rock")
        anchor &= ~nob; keep[anchor] = True; t[anchor] = 0; bolt |= anchor & (ga | gb); foot &= ~bolt
        k = keep; a, b, f, t, pj, w1, w2, ar, sink, ea, foot, bolt, lean, pocket, up = (x[k] for x in (a, b, f, t, pj, w1, w2, ar, sink, ea, foot, bolt, lean, pocket, up)); w1, w2, ar, pj = self._once(a, b, f, pj, w1, w2, ar, sink, ~lean & (self.bkind[a] != cable) & (self.bkind[b] != cable))
        # joints inside pieces
        q = self.inner; ia, ib, ax = q[:, 0].astype('i4'), q[:, 1].astype('i4'), q[:, 2].astype('i4'); k = ~(held[ia] & held[ib]) & ~(soft[ia] & (ax != 1)); q, ia, ib, ax = q[k], ia[k], ib[k], ax[k]; m = len(q); R = self.rot[ia]; fi = np.zeros((m, 3, 3)); r = np.arange(m)
        ax = np.where(ax == 3, 0, ax); fi[:, 0] = R[r, :, ax]; fi[:, 1] = R[r, :, (ax+1) % 3]; fi[:, 2] = R[r, :, (ax+2) % 3]; z = held[ib]; ia[z], ib[z] = ib[z].copy(), ia[z].copy(); fi[z, 0] *= -1
        no, cat = np.zeros(m, bool), np.concatenate; self.nj = len(a)+m; self.ja, self.jb = cat([a, ia]).astype('i4'), cat([b, ib]).astype('i4'); self.jf = cat([f, fi]); self.jt = cat([t, np.where(soft[ia], 2, 0)]).astype('i4'); self.jp = cat([pj, q[:, 3:6]]); self.w1, self.w2, self.area, self.sink = cat([w1, q[:, 6]]), cat([w2, q[:, 7]]), cat([ar, q[:, 6]*q[:, 7]]), cat([sink, 0*r])
        self.earth, self.foot, self.anchor, self.lean, self.pocket = cat([ea, held[ia]]), cat([foot, no]), cat([bolt, no]), cat([lean, no]), cat([pocket, no]); self.outer = np.arange(self.nj) < len(a); self.iax = cat([np.full(len(a), -1), ax]); ja, jb, e = self.ja, self.jb, self.earth
        self.arm_a, self.arm_b = self.jp-self.pos[ja], self.jp-self.pos[jb]; up = np.abs(self.jf[:, 0, 1]) > .7
        # strength of each joint: the weaker side
        ma, mb = self.mat[ja], self.mat[jb]; lim = np.minimum(ma[:, 1:5], mb[:, 1:5]); bear = np.array([BEAR.get(x, 5000) for x in self.gmat], float)[pc]*BEAR_BREAK; se = np.array([SOIL_E.get(x, 1e7) for x in self.gmat], float)[pc]; ga, gb = gnd[ja], gnd[jb]
        g = ga & ~gb; lim[g, 0] = np.minimum(bear[ja[g]], mb[g, 1]); lim[g, 1:3] = 0; lim[g, 3] = .6; z = g & (self.jt != 2) & ~soft[ja]; lim[z, 1] = np.minimum(500, mb[z, 2]); lim[z, 2] = np.minimum(1000, mb[z, 3]); z = ga & gb & (soft[ja] | soft[jb]); lim[z, 0] = np.minimum(bear[ja], bear[jb])[z]; lim[z, 1:3] = 0
        z = self.anchor; lim[z, 1:3] = ROCK_BOLT; cb = self.cab = (self.bkind[jb] == cable) | (self.bkind[ja] == cable); lim[cb, 0:3] = 1e9; r2 = self.jt == 2; pn = (self.jt == 1) & ~cb & ~e
        shl = self.bkind == shell; seat = ~ga & ~gb & ~cb & (shl[ja] != shl[jb]) & self.outer & ~self.lean; self.seat = np.ones(self.nj)
        if seat.any():                                                       # something small on a building lands on a floor edge or a column. The more of the face is loaded, the less that helps
            q = np.flatnonzero(seat); sa = shl[ja[q]]; me = np.where(sa, ja[q], jb[q]); l = np.einsum('nkm,nk->nm', self.rot[me], self.jf[q, 0])*np.where(sa, 1, -1)[:, None]; ax = np.abs(l).argmax(1); r = np.arange(len(q)); h = self.half[me]; face = 4*h[r, (ax+1) % 3]*h[r, (ax+2) % 3]; key = me*6+ax*2+(l[r, ax] > 0); u, inv = np.unique(key, return_inverse=True); full = np.bincount(inv, self.area[q])[inv]
            k = np.clip(np.sqrt(face/np.maximum(full, 1e-6)), 1, SEAT); self.seat[q] = k; lim[q, :3] = np.minimum(self.mat[me][:, 1:4]*k[:, None], self.mat[np.where(sa, jb[q], ja[q])][:, 1:4])
        lim[r2, 1:3] = 0; lim[pn, 1] *= .5; z = self.pocket; lim[z, 1] = lim[z, 0]; lim[z, 2] = DOWEL
        self.lim = np.concatenate([lim, self.area[:, None], self.w1[:, None], self.w2[:, None]], 1)
        # springs: half of each block in line
        n = self.jf[:, 0]; ext = lambda i: 2*np.einsum('nk,nk->n', np.abs(np.einsum('nxk,nx->nk', self.rot[i], n)), self.half[i])
        flex = ext(jb)/2/mb[:, 0]+np.where(e, np.sqrt(self.area)/2/se[ja], ext(ja)/2/ma[:, 0]); kn = self.area/flex; self.part = np.stack([ext(jb)/2/mb[:, 0]/flex, np.where(e, 1, ext(ja)/2/ma[:, 0]/flex)], 1); sh = np.where(self.bkind[jb] == shell, .2, .4); laid_ = laid[self.bkind[jb]]
        self.k = np.stack([kn, kn*sh, kn*sh, kn*sh*.3*self.w1**2*self.w2**2/(self.w1**2+self.w2**2), kn*self.w2**2/12, kn*self.w1**2/12], 1); self.k[self.jt == 1, 4:] = 0; self.k[cb, 3:] = 0; self.k[self.lean, 1:] *= .02
        q = r2 & laid_; self.k[q, 1:3] = np.minimum(self.k[q, 1:3], 2000*self.area[q, None]); self.k[q, 3] *= .02; self.bearing = q & self.outer & ~ga; self.lim[self.bearing, 1:3] = [DOWEL/2, DOWEL]      # a bearing slides a little rather than push its piers apart
        self.slides = self.outer & (self.jt == 1) & ~cb & (laid_ | laid[self.bkind[ja]])
        # structures: whatever is joined up
        self.ns, self.st = self.structures(np.ones(self.nj, bool)); self.basal = (self.foot | (r2 & up & ~e & (self.st[ja] != self.st[jb]) & ~laid_)) & ~self.anchor & ~self.lean
        dry = (self.jt == 2) & self.outer & ~self.lean & ~self.anchor & ~cb & ~self.bearing; self.loose = (self.basal | dry) & (self.lim[:, 2] <= 0) & (self.lim[:, 3] < 10)      # feet and dry seams: held sideways by nothing but what presses on them
        self.fl = B((self.jt == 1)*1 | r2*2 | (self.basal | self.lean | self.loose)*4)
        # wind on every face nothing covers. What covers it: another block, for as long as it is there
        q = self.near; A = 4*np.stack([self.half[:, 1]*self.half[:, 2], self.half[:, 0]*self.half[:, 2], self.half[:, 0]*self.half[:, 1]], 1)*2; W = []
        for i, o in ((q['a'], q['b']), (q['b'], q['a'])): W.append((i, np.abs(np.einsum('nxk,nx->nk', self.rot[i], q['f'][:, :3])).argmax(1), q['area'], o))
        x = self.inner; ia, ib, ax = x[:, 0].astype('i4'), x[:, 1].astype('i4'), np.where(x[:, 2] == 3, 0, x[:, 2]).astype('i4'); W += [(ia, ax, x[:, 6]*x[:, 7], ib), (ib, ax, x[:, 6]*x[:, 7], ia)]
        self.shade = [np.concatenate(z) for z in zip(*W)]; self.face = A; z = np.maximum(self.pos[:, 1]-self.base, 2.5); drag = np.array([p.get('drag', WIND_CF) for p in self.pieces], float)[pc]; self.qz = 3.7*(np.minimum(z, 500)/500)**.16*drag*.5*self.wind*np.where(self.bkind == tr, .35, 1.)
        G = [p.get('gust', (1., 1.)) for p in self.pieces]
        for p, x in zip(self.pieces, G):
            if len(x) != 2 or not all(math.isfinite(v) and v >= 0 for v in x): raise ValueError(f"{p['id']}: gust must be two numbers, 0 or more")
        self.gust = np.array(G, float).reshape(-1, 2)[pc]
        self.wx, self.wz = self.gale(np.ones(self.nb, bool)); self._plates(); self._beds(); self._sections(); self._cuts()

    def gale(self, there):
        """Push of the wind on every block, east and south, sheltered only by what is still there."""
        b, ax, area, o = self.shade; m = there[o]; cv = np.bincount(b[m]*3+ax[m], area[m], self.nb*3).reshape(-1, 3); free = np.maximum(self.face-cv, 0); return self.gust[:, 0]*self.qz*(free*np.abs(self.rot[:, 0, :])).sum(1), self.gust[:, 1]*self.qz*(free*np.abs(self.rot[:, 2, :])).sum(1)

    def _cuts(self):
        """Along which directions each block is cut to look inside it, and how far it is from buckling that way."""
        L = 2*self.half; o = np.stack([np.minimum(L[:, (a+1) % 3], L[:, (a+2) % 3]) for a in range(3)], 1); look = L >= .75*o; s = self.bkind == self.kid['shell']; look[s] = (L > 1.6*o)[s]; look[self.bkind == self.kid['cable']] = False; look[self.soft & self.isground] = False; self.axes = B(look@[1, 2, 4])
        E, fc, ft, v = self.mat[:, :4].T; cr = math.pi**2*E[:, None]*o**2/12/L**2; d = self.psize[self.pc][:, 1]; plate = np.isin(self.bkind, [self.kid[k] for k in ('slab', 'foundation', 'stair')]) & (d < .6*np.minimum(self.psize[self.pc][:, 0], np.maximum(self.psize[self.pc][:, 2], 0))); links = np.array([bool(p.get('links')) for p in self.pieces], bool)[self.pc]
        v = np.where(plate, v*PUNCH*depth(d)*np.where(links & (d > .2), 2, 1), v); self.inside = F(np.concatenate([1/(1/fc[:, None]+1/cr), fc[:, None], ft[:, None], v[:, None], cr, np.where(plate, np.maximum(.8*d, d-.05), 0)[:, None]], 1))
        j = np.arange(self.nj); e = ~self.earth; bod = np.concatenate([self.jb, self.ja[e]]); jj = np.concatenate([j, j[e]]); sd = np.concatenate([np.ones(self.nj), -np.ones(e.sum())]); o = np.argsort(bod, kind='stable'); self.adj = jj[o].astype('i8'); self.adjs = sd[o]; self.adj0 = np.concatenate([[0], np.cumsum(np.bincount(bod, minlength=self.nb))]).astype('i4'); self.w12 = F(np.stack([self.w1, self.w2], 1))

    def _plates(self):
        """Where a column stands under or on a slab or raft: the ring of slab round it that must carry the load across."""
        self.ring = None; S, K = self.psize, self.kid; thin = np.isin(self.pkind, [K['slab'], K['foundation']]) & (S[:, 1] < .6*np.minimum(S[:, 0], S[:, 2])); post = np.isin(np.arange(len(KIND)), [K[k] for k in ('column', 'wall', 'foundation', 'beam', 'retaining')]); rows = []
        for plate, on, sg in ((self.ja, self.jb, -1), (self.jb, self.ja, 1)):
            pp = self.pc[plate]; q = np.flatnonzero(self.outer & ~self.earth & ~self.lean & ~self.cab & thin[pp] & ~self.isground[on] & post[self.bkind[on]] & (self.pc[on] != pp))
            if not len(q): continue
            pp = pp[q]; R = self.prot[pp]; q = q[np.abs((self.jf[q, 0]*R[:, :, 1]).sum(1)) > .9]; pp = self.pc[plate[q]]; R = self.prot[pp]; l = np.einsum('nkm,nk->nm', R, self.jp[q]-self.pcen[pp]); hx = .5*(np.abs((self.jf[q, 1]*R[:, :, 0]).sum(1))*self.w1[q]+np.abs((self.jf[q, 2]*R[:, :, 0]).sum(1))*self.w2[q]); hz = .5*(np.abs((self.jf[q, 1]*R[:, :, 2]).sum(1))*self.w1[q]+np.abs((self.jf[q, 2]*R[:, :, 2]).sum(1))*self.w2[q])
            rows.append(np.stack([q, pp, on[q], np.full(len(q), sg)*(self.jf[q, 0]*R[:, :, 1]).sum(1), l[:, 0], l[:, 2], hx, hz], 1))
        if not rows: return
        r = np.concatenate(rows); u, one = np.unique(r[:, 1]*1e9+r[:, 2], return_inverse=True); n = len(u); ext = lambda k, v, fn, i, x: (lambda o: (fn.at(o, i, v), o)[1])(np.full(k, x)); x0, x1, z0, z1 = ext(n, r[:, 4]-r[:, 6], np.minimum, one, 1e9), ext(n, r[:, 4]+r[:, 6], np.maximum, one, -1e9), ext(n, r[:, 5]-r[:, 7], np.minimum, one, 1e9), ext(n, r[:, 5]+r[:, 7], np.maximum, one, -1e9)
        plate = (u//1e9).astype(int); T = cKDTree(np.stack([plate*1e4, (x0+x1)/2, (z0+z1)/2], 1)); pr = T.query_pairs(.3, output_type='ndarray'); n, lab = connected_components(csr_matrix((np.ones(len(pr)), (pr[:, 0], pr[:, 1])), (n, n)), False); node = lab[one]      # the column below and the one above it are one place
        x0, x1, z0, z1 = ext(n, x0, np.minimum, lab, 1e9), ext(n, x1, np.maximum, lab, -1e9), ext(n, z0, np.minimum, lab, 1e9), ext(n, z1, np.maximum, lab, -1e9); pl = np.zeros(n, int); pl[lab] = plate; a, b = x1-x0, z1-z0; h = self.psize[pl][:, 1]; d = np.maximum(.8*h, h-.05); X, Z = self.psize[pl][:, 0]/2, self.psize[pl][:, 2]/2; g = 1.5*d
        l, r_, f, k = x0-g, x1+g, z0-g, z1+g; wx, wz = np.minimum(r_, X)-np.maximum(l, -X), np.minimum(k, Z)-np.maximum(f, -Z); round_ = ((l > -X).astype(float)+(r_ < X))*wz+((f > -Z).astype(float)+(k < Z))*wx; links = np.array([bool(self.pieces[p].get('links')) for p in pl], bool) & (h > .2)
        cap = PUNCH*self.pmat[pl, 3]*depth(h)*round_*d*np.where(links, 2, 1)/EDGE_FACTOR; ok = (round_ > .05) & (np.maximum(a, b) <= 4*np.minimum(a, b)); self.ring = dict(j=r[:, 0].astype(int), node=node, sign=r[:, 3], n=n, plate=pl, cap=np.where(ok, cap, 1e12), share=np.maximum(wx, 0)*np.maximum(wz, 0)/(4*X*Z), v=np.where(round_ > .05, round_*d, 1))

    def _beds(self):
        """Footings and rafts on the ground. A load on top spreads out one across for one down and goes straight into the ground, whether the raft cracks or not."""
        S = self.psize[self.pc[self.jb]]; f = self.foot & (self.bkind[self.jb] == self.kid['foundation']) & (S[:, 1] <= np.minimum(S[:, 0], S[:, 2])); self.bed = None
        if not f.any(): return
        on = np.zeros(self.nb, bool); on[self.jb[f]] = True; j = np.flatnonzero(self.outer & ~self.earth & ~self.lean & ~self.cab & (np.abs(self.jf[:, 0, 1]) > .7)); j = j[on[self.ja[j]] & (self.jf[j, 0, 1] > 0) & (self.jp[j, 1] > self.pos[self.ja[j], 1])]
        if not len(j): return
        b = self.ja[j]; h = 2*self.half[b, 1]; L = np.stack([self.half[b, 0], self.half[b, 2]], 1); l = np.einsum('nkm,nk->nm', self.rot[b], self.jp[j]-self.pos[b])[:, [0, 2]]; hx = [.5*(np.abs((self.jf[j, 1]*self.rot[b][:, :, a]).sum(1))*self.w1[j]+np.abs((self.jf[j, 2]*self.rot[b][:, :, a]).sum(1))*self.w2[j])+h for a in (0, 2)]; A = np.ones(len(j))
        for q in (0, 1): A *= np.maximum(np.minimum(l[:, q]+hx[q], L[:, q])-np.maximum(l[:, q]-hx[q], -L[:, q]), .05)
        ft = np.flatnonzero(f); q = np.zeros(self.nb); np.maximum.at(q, self.jb[ft], self.lim[ft, 0]); area = np.bincount(self.jb[ft], self.area[ft], self.nb); self.bed = dict(j=j, b=b, a=A, foot=ft, q=q, area=area, on=on)

    def _sections(self):
        """Joints side by side across one building: its bars stretch before they part, so the whole width works together."""
        j = np.flatnonzero((self.jt == 0) & ~self.cab & ~self.lean); K = self.kid; pa, pb = self.pc[self.ja[j]], self.pc[self.jb[j]]; good = np.isin(self.mname, list(DUCTILE | {'box', 'lattice'})); rock = self.isground[self.ja[j]]; tough = ~np.isin(self.pkind, [K['cable'], K['arch'], K['ground']]); sh = self.pkind == K['shell']
        inner = ~self.outer[j]; m = np.where(inner, sh[pa] & good[pa], np.where(rock, self.anchor[j] & np.isin(self.pkind[pb], [K['shell'], K['foundation']]), tough[pa] & tough[pb] & (sh[pa] | sh[pb]) & good[pa] & good[pb])); j, pa, pb = j[m], pa[m], pb[m]; self.sec = None
        if not len(j): return
        n = self.jf[j, 0]; at = (self.jp[j]*n).sum(1); pa = np.where(self.isground[self.ja[j]], -1, pa); key = np.concatenate([np.stack([pa, pb], 1), np.round(n*50), np.round(at*20)[:, None], self.outer[j][:, None]], 1).astype('i8'); _, first, g, cnt = np.unique(key, axis=0, return_index=True, return_inverse=True, return_counts=True); g = g.ravel(); m = cnt[g] > 1
        m &= np.abs((self.jf[j, 1]*self.jf[j[first[g]], 1]).sum(1)) > .99
        if m.any(): u, g2 = np.unique(g[m], return_inverse=True); q, k = j[m], j[first[g[m]]]; self.sec = dict(j=q, g=g2, n=len(u), s1=np.sign((self.jf[q, 1]*self.jf[k, 1]).sum(1)), s2=np.sign((self.jf[q, 2]*self.jf[k, 2]).sum(1)))


    # -- loose ground: its faces, its push on walls, its weight on what lies under it
    def _facing(self):
        self.box = Boxes(self.pos, self.half, self.rot); self.isrock = self.isground & ~self.soft; e = ~self.isground; c = self.con; self.walls = None; self.lines = None; self.tops = None
        S = np.flatnonzero(self.soft)
        if not len(S): return
        rows = []                                                            # upright lines a metre apart just outside each side of each block of loose ground
        for s in S:
            h, R, p = self.half[s], self.rot[s], self.pos[s]
            for a, o in ((0, 2), (2, 0)):
                n = int(min(max(math.ceil(2*h[o]), 2), 400)); u = (np.arange(n)+.5)/n*2*h[o]-h[o]
                for sg in (-1, 1): q = p+R[:, a]*(sg*(h[a]+.05))+u[:, None]*R[:, o]; rows.append(np.column_stack([np.full(n, s), q[:, 0], np.full(n, p[1]-h[1]), q[:, 2], np.full(n, 2*h[1]), np.tile(-sg*R[:, a], (n, 1)), np.full(n, 2*h[o]), np.arange(n)]))
        r = np.concatenate(rows); at = np.abs(r[:, [1, 3]]).max(1); r = r[at < self.edge-.5]; self.lines = dict(s=r[:, 0].astype(int), foot=r[:, 1:4], h=r[:, 4], into=r[:, 5:8], wide=r[:, 8], k=r[:, 9].astype(int))
        side = np.abs(c['f'][:, 1]) < .7; rows = []
        for g, o, sg in (('a', 'b', 1), ('b', 'a', -1)):
            q = np.flatnonzero(side & self.soft[c[g]] & ~(self.held[c[o]])); 
            if len(q): rows.append((c[g][q], c[o][q], c['f'][q, :3]*sg, c['p'][q], np.where(np.abs(c['f'][q, 4]) > .7, c['w1'][q], c['w2'][q]), np.where(np.abs(c['f'][q, 4]) > .7, c['w2'][q], c['w1'][q]), c['area'][q], np.maximum(c['sink'][q], 0)))
        if rows: g, o, d, p, h, w, A, sink = (np.concatenate(x) for x in zip(*rows)); T = 2*(np.abs(np.einsum('nk,nkm->nm', d, self.rot[o]))*self.half[o]).sum(1); self.walls = dict(g=g, o=o, d=d, back=p-d*(sink/2)[:, None], h=h, w=w, area=A, thick=T)
        o = np.unique(np.concatenate([c['b'][self.soft[c['a']] & e[c['b']]], c['a'][self.soft[c['b']] & e[c['a']]]])); rows = []      # what may have loose ground lying on it
        for b in o:
            h, R = self.half[b], self.rot[b]; nx, nz = (int(min(max(math.ceil(2*h[a]/.4), 3), 24)) for a in (0, 2)); u, v = np.meshgrid(((np.arange(nx)+.5)/nx*2-1)*h[0], ((np.arange(nz)+.5)/nz*2-1)*h[2], indexing='ij'); q = np.stack([u.ravel(), np.full(u.size, h[1]), v.ravel()], 1)@R.T; rows.append(np.column_stack([np.full(u.size, b), self.pos[b]+q, np.full(u.size, 4*h[0]*h[2]/u.size*abs(R[1, 1]))]))
        if rows: r = np.concatenate(rows); self.tops = dict(b=r[:, 0].astype(int), at=r[:, 1:4], a=r[:, 4])


def slumps(c, there, solid):
    """Loose ground that cannot stand as it is drawn: (block, height of the open face, why). there: blocks still in place; solid: those that are not ground."""
    L = c.lines; bad = {}; gentle = {}
    if L is None: return bad, gentle
    q = np.flatnonzero(there[L['s']]); s, foot, h, into = L['s'][q], L['foot'][q], L['h'][q], L['into'][q]; wide, k = L['wide'][q], L['k'][q]; stop = solid | (c.isrock & there); ground = c.isground & there; soft = c.soft & there
    _, _, gap, at = c.box.rays(foot+[0, .01, 0], UP, np.maximum(h-.02, .01), there, skip=s); tall = gap > FILL_FACE; t = np.flatnonzero(tall)
    if len(t):                                                               # a wall sunk just inside the face holds it too
        near = np.min([c.box.rays(foot[t]+into[t]*x+[0, .01, 0], UP, h[t]-.02, stop)[2] for x in (.35, .65, .95)], 0); tall[t] = near > FILL_FACE
    y0 = foot[:, 1]+at; slope = np.array([SLOPE.get(m, 1.) for m in c.gmat])[c.pc[s]]; fail = tall & (gap > FILL_STEP); t = np.flatnonzero(tall & ~fail & c.held[s])
    fail |= tall & ~c.held[s]
    if len(t):                                                               # up to 3 m it may be a slope drawn in steps: nothing may stand on the edge, and it needs room at its foot
        load = np.zeros(len(t), bool)
        for x in np.linspace(.02, 1, 6): p = foot[t]+into[t]*(.05+x*gap[t]/slope[t])[:, None]; p[:, 1] = y0[t]+gap[t]+.03; load |= c.box.who(p, solid) >= 0
        p = foot[t]-into[t]*(gap[t]/2)[:, None]; p[:, 1] = y0[t]-.05; out = np.abs(p[:, [0, 2]]).max(1) > c.edge; load |= (c.box.who(p, there) < 0) & ~out; fail[t[load]] = True
        for i in t[~load]: gentle[c.pc[s[i]]] = max(gentle.get(c.pc[s[i]], 0), float(gap[i]))
    f = np.flatnonzero(fail); have = set(zip(s[f], np.round(into[f, 0], 3), np.round(into[f, 2], 3), k[f]))
    for i in f:                                                              # one line alone is a crack, not a face
        d = (s[i], np.round(into[i, 0], 3), np.round(into[i, 2], 3))
        if wide[i] < 2.01 or (*d, k[i]+1) in have or (*d, k[i]-1) in have: bad[s[i]] = max(bad.get(s[i], (0, ''))[0], float(gap[i])), 'loose ground with an open face {:.0f} m high'
    t = np.flatnonzero(gap > .3)                                             # and the ground behind may not rise faster than a slope stands
    for d in (1., 2, 3, 5, 8, 12, 18, 26, 38, 55, 80):
        if not len(t): break
        p = foot[t]+into[t]*(d+.05); p[:, 1] = y0[t]+.05; up = c.box.rays(p, UP, 1000., soft)[0]; t, p, up = t[up > 0], p[up > 0], up[up > 0]; lim = FILL_STEP+d*slope[t]; v = np.flatnonzero(up > lim+.2)
        if len(v):
            z = p[v].copy(); z[:, 1] += lim[v]+.1; r = c.box.rays(z, -into[t[v]], 100., soft)[0]; x = z-into[t[v]]*(r+.06)[:, None]; free = c.box.who(x, stop, .05) < 0; b = c.box.who(z, soft)      # unless something holds it back up there
            for i, m in zip(b[free], (up[v])[free]):
                if i >= 0 and i not in bad: bad[i] = float(m), 'loose ground {:.0f} m high and steeper than it can stand'
    return bad, gentle


def overburden(c, q, ground):
    """Weight of all the ground straight above a point, kPa."""
    return c.box.rays(q, UP, 1000., ground, rho=c.mat[:, 5])[1]


# ------------------------------------------------------------------ the load trace and the collapse
class Run:
    """One history: the city as drawn, then what gives way, round by round, until it stands still."""

    def __init__(self, city, log=print, daf=None, blast=None, max_rounds=500, after_blast_wind=AFTER_WIND, after_blast_crowd=AFTER_CROWD, debris=True, gusts=True):
        self.c = c = city; self.log = log; self.daf = c.daf if daf is None else np.full(c.nb, float(daf)); self.jdaf = F(np.maximum(self.daf[c.jb], np.where(c.earth, 0, self.daf[c.ja]))); self.blast = blast; self.max_rounds = max_rounds; self.debris = debris; self.look_at_gusts = gusts; n, z = c.nb, np.zeros
        self.alive = ~c.held; self.on = self.alive[c.jb] & (c.earth | self.alive[c.ja]) & ~c.lean; self.leant = z(n, bool); self.hinge = z((c.nj, 2), bool); self.soften = np.ones(n); self.slip = z(c.nj, bool); self.slid = z(c.nj, bool); self.fell = np.full(n, -1, 'i4'); self.why = np.full(n, '', object); self.tilt = z((n, 3)); self.rub = z(n); self.hit = z(n); self.blown = z(n, bool); self.slack = z(n, bool); self.tipped = z(n, bool); self.shoved = z(n, bool)
        self.broke = z(c.nj, bool); self.lost_ground = z(n, bool); self.history = []; self.solver = None; self.Q0 = None; self.ws = 1.0; self.livef = 1.0; self.t = {}; self.after_blast_wind = after_blast_wind; self.after_blast_crowd = after_blast_crowd; self.smashed = z(n, bool)      # blocks at a joint that crushed or sheared: the film breaks them up
        self.sur = z((n, 6)); self.crowd = bool((c.livew > 0).any()); self.roads = self._roads() if self.crowd else []; self.nc = 3+5*self.crowd+3*bool(self.roads); self.edges = {}; self.stopped = False; self.st, self.ns = c.st, c.ns; self.ve = 8*c.half.prod(1)*c.mat[:, 0]; self.ve[(c.bkind == c.kid['cable']) | c.soft] = 1e30; self.wide = F(np.stack([c.w1, c.w2], 1)); M = np.zeros((c.nb, 3, 3, 3)); lib().block_ends(C.c_long(c.nj), C.c_int(c.nb), P(I(np.where(c.earth, -1, c.ja))), P(I(c.jb)), P(F(c.k)), P(F(c.part)), P(F(c.jf.reshape(-1, 9))), P(self.wide), P(F(c.arm_a)), P(F(c.arm_b)), P(F(self.ve)), P(F(c.rot)), P(F(c.half)), P(M)); self.ends = 1/np.sqrt(np.maximum(np.linalg.eigvalsh(M)[:, :, -1], 1)); self.ve /= OWN; self._mix(); self._crowds()
        self.first = dict(use=z(c.nj), why=z(c.nj, 'u1'), cut=z(n), cutwhy=z(n, 'u1'), tip=z(n), slides=z(n, bool), rho=z(n), sway=z(n), st=c.st, Q=z((self.nc, c.nj, 6)), W=c.dead+c.livew, u=z((self.nc, n, 6)), alive=self.alive.copy(), reach=self.alive.copy())

    def tick(self, k, t): self.t[k] = self.t.get(k, 0)+time.time()-t

    def _mix(self):
        """What acts together: weight alone; weight and wind from each side, with the streets full and with them empty; weight with the crowd all on one side."""
        w = self.ws; m = [[1, 0, 0]]+([[1, w, 0], [1, -w, 0], [1, 0, w], [1, 0, -w]] if w > 0 and self.c.wind > 0 else []); m = [q+[0]*(self.nc-3) for q in m]; self.nwind = len(m)-1
        if self.crowd and self.nwind: m += [q[:3]+[-1]+q[4:] for q in m[1:]]; self.nwind = len(m)-1      # and a storm over empty streets: the crowd's weight holds nothing down
        if self.crowd: m += [[1, 0, 0, -.5]+[.5*s*(k == i) for k in range(self.nc-4)] for i in range(self.nc-4) for s in (1, -1)]
        self.mix = F(m)

    def _crowds(self):
        """The crowd on one half minus the crowd on the other: about the middle of each piece, both ways, and about the middle of each building."""
        self.pat = None; self.gusts_asked_ = self.gusts_settled_ = 0; self.gusts_last_ = (0, 0); self.gusts_open_ = self.gusts_all_ = 0; self.sq_most_ = self.sq_open_ = 0; self.gusts_who_ = set(); self.restless = np.zeros((0, self.c.nb), bool); self.norest = {}; self.skids = np.zeros((0, self.c.nj), bool); self.raised = np.zeros(self.c.nj, bool); self.sunk = {}; self.grip = np.ones(self.c.nj)
        if not self.crowd: return
        c = self.c; L = c.livew; h = np.stack([(np.abs(c.rot[:, a, :])*c.half).sum(1) for a in (0, 2)], 1); w = np.bincount(c.st, L, c.ns); mid = np.stack([np.bincount(c.st, L*c.pos[:, a], c.ns)/np.maximum(w, 1e-9) for a in (0, 2)], 1)[c.st]; out = np.zeros((self.nc-4, c.nb, 6)); d = c.pos-c.pcen[c.pc]; R = c.prot[c.pc]
        for k in range(4):
            if k < 2: ax = R[:, :, 2*k]*[1, 0, 1]; ax = ax/np.maximum(np.linalg.norm(ax, axis=1), 1e-9)[:, None]; x, r = (d*ax).sum(1), c.half[:, 2*k]
            else: ax = np.tile([[1., 0, 0], [0, 0, 1.]][k-2], (c.nb, 1)); x, r = c.pos[:, 2*(k-2)]-mid[:, k-2], h[:, k-2]
            r = np.maximum(r, 1e-6); in_ = np.abs(x) < r; out[k, :, 1] = -L*np.where(in_, x/r, np.sign(x)); out[k, :, 3:] = np.cross(ax, [0, -1., 0])*(L*np.where(in_, (r*r-x*x)/(2*r), 0))[:, None]
        for b, ax, x, r, reach in self.roads:                           # a whole street: one half of its length, one side of it, the middle third; each full and the rest empty, and the other way round
            for k, lo, hi in ((0, 0, np.inf), (1, 0, np.inf), (0, -reach/3, reach/3)):
                y, h = x[k], r[k]; p, q = np.maximum(y-h, lo), np.minimum(y+h, hi); part = np.maximum(q-p, 0)/(2*h); n = 4+(2 if hi < np.inf else k); out[n, b, 1] = -L[b]*(2*part-1); out[n, b, 3:] = np.cross(ax[k], [0, -1., 0])*(L[b]*2*part*((p+q)/2-y))[:, None]
        self.pat = out

    def _roads(self):
        """The streets the drawing names: pieces with the same "street" that carry people. For each its blocks, its long and its short axis, where on them each block lies and how far it reaches, and half its length."""
        c = self.c; name = np.array([str(p.get('street') or '') for p in c.pieces])[c.pc]; out = []
        for n in np.unique(name[(name != '') & (c.livew > 0)]):
            b = np.flatnonzero((name == n) & (c.livew > 0)); w = c.livew[b]; e = c.pos[b][:, [0, 2]]; v = np.linalg.eigh(np.einsum('n,ni,nj->ij', w, e-np.average(e, 0, w), e-np.average(e, 0, w))+np.eye(2)*1e-9)[1][:, ::-1].T; ax = np.stack([v[:, 0], 0*v[:, 0], v[:, 1]], 1)
            x = ax@c.pos[b].T; r = np.maximum(np.stack([(np.abs(np.einsum('nxk,x->nk', c.rot[b], a))*c.half[b]).sum(1) for a in ax]), 1e-6); lo, hi = (x-r).min(1), (x+r).max(1); out.append((b, ax, x-((lo+hi)/2)[:, None], r, (hi[0]-lo[0])/2))
        return out

    # take blocks out
    def take(self, m, why, rnd, lean=None):
        m = np.flatnonzero(m & self.alive) if m.dtype == bool else m[self.alive[m]]
        if not len(m): return 0
        self.alive[m] = False; self.fell[m] = rnd; self.why[m] = why
        if lean is not None: self.tilt[m] = lean[m] if lean.shape == self.tilt.shape else lean
        return len(m)

    def cut(self): c = self.c; self.on &= self.alive[c.jb] & (c.earth | self.alive[c.ja]) & ~(c.earth & self.lost_ground[c.ja])

    def there(self): return self.alive | (self.c.held & ~self.lost_ground)

    def reach(self):
        """Blocks with a way down to the ground. A piece that merely rests holds up what is on it, never what is under it. Leaning holds nothing up."""
        c = self.c; j = np.flatnonzero(self.on & ~c.lean); a = np.where(c.earth[j], c.nb, c.ja[j]); b = c.jb[j]; two = (c.jt[j] != 2) & ~c.earth[j]
        r, s = np.concatenate([a, b[two]]), np.concatenate([b, a[two]]); g = csr_matrix((np.ones(len(r), 'i1'), (r, s)), (c.nb+1, c.nb+1)); o = breadth_first_order(g, c.nb, True, False); ok = np.zeros(c.nb+1, bool); ok[o] = True; return ok[:-1]

    def loads(self):
        c = self.c; self.W = W = c.dead+self.livef*c.livew+self.rub+self.hit; f = np.zeros((self.nc, c.nb, 6)); k = 1/200/max(self.ws, .05); wx, wz = c.gale(self.there()); self.wx, self.wz = wx, wz; f[0, :, 1] = -W; f[1, :, 0] = wx+W*k; f[2, :, 2] = wz+W*k     # half a per cent of the weight sideways, whatever the wind
        if self.crowd: f[3, :, 1] = -self.livef*c.livew; f[4:] = self.livef*self.pat
        f[0] += self._ground_loads()+self.sur; return f

    def _ground_loads(self):
        """Loose ground pushes on what holds it, by the weight above each point, less whatever ground there is in front; and it weighs on what lies under it."""
        c = self.c; key = (int(self.lost_ground.sum()), int(self.alive.sum()))
        if getattr(self, '_gkey', None) == key: return self._gl
        out = np.zeros((c.nb, 6)); there = self.there(); ground = c.isground & there; self._gkey = key; v = c.walls; self.back = None
        if v is not None:
            m = np.flatnonzero(self.alive[v['o']] & there[v['g']]); o, g, d, h, A = v['o'][m], v['g'][m], v['d'][m], v['h'][m], v['area'][m]; b = v['back'][m]; pr = []
            for t in (-.499, 0, .499): y = np.zeros((len(m), 3)); y[:, 1] = t*h; pr.append(np.maximum(overburden(c, b-d*.05+y, ground)-overburden(c, b+d*(v['thick'][m]+1)[:, None]+y, ground), 0)*KA)      # a metre of ground in front is taken as a face
            F3 = d*(A*(pr[0]+4*pr[1]+pr[2])/6)[:, None]; y = np.zeros((len(m), 3)); y[:, 1] = h/2*(pr[2]-pr[0])/np.maximum(pr[0]+4*pr[1]+pr[2], 1e-9); M = np.cross(b+y-c.pos[o], F3); np.add.at(out, (o, slice(0, 3)), F3); np.add.at(out, (o, slice(3, 6)), M)
            q = self.alive[g]; np.add.at(out, (g[q], slice(0, 3)), -F3[q]); np.add.at(out, (g[q], slice(3, 6)), np.cross((b+y-c.pos[g])[q], -F3[q])); self.back = dict(o=o, d=d, b=b, h=h, w=v['w'][m])
        v = c.tops
        if v is not None:
            m = np.flatnonzero(self.alive[v['b']]); b, p = v['b'][m], v['at'][m]; q = p+[0, .06, 0]; m2 = (c.box.who(q, self.alive & ~c.isground) < 0); i = c.box.who(q, c.soft & c.held & there); m2 &= i >= 0; b, p, q = b[m2], p[m2], q[m2]; w = overburden(c, q, c.soft & c.held & there)*v['a'][m][m2]; np.add.at(out, (b, 1), -w); np.add.at(out, (b, slice(3, 6)), np.cross(p-c.pos[b], np.outer(w, [0, -1., 0])))
        self._gl = out; return out

    def _surcharge(self, Q):
        """Buildings standing on loose ground push on the walls that hold it: the load spreads one across for every two down, and reaches the wall where that spread does."""
        c = self.c; b = getattr(self, 'back', None); out = np.zeros((c.nb, 6))
        if b is None or not len(b['o']): return out
        j = np.flatnonzero(self.on & c.earth & c.soft[c.ja] & (Q[:, 0] > 0) & (np.abs(c.jf[:, 0, 1]) > .7))
        if not len(j): return out
        u, k = np.unique(c.pc[c.jb[j]], return_inverse=True); n = len(u); N = np.bincount(k, Q[j, 0], n); A = np.bincount(k, c.area[j], n); mid = np.stack([np.bincount(k, c.jp[j, a]*c.area[j], n)/A for a in range(3)], 1); R = c.prot[u]; half = np.zeros((n, 2))
        for q, a in enumerate((0, 2)): x = R[k][:, :, a]; r = np.abs(((c.jp[j]-mid[k])*x).sum(1))+.5*(np.abs((c.jf[j, 1]*x).sum(1))*c.w1[j]+np.abs((c.jf[j, 2]*x).sum(1))*c.w2[j]); np.maximum.at(half[:, q], k, r)
        ground = c.soft & self.there()
        for i in range(n):                                                   # one footing against every stretch of wall
            d = b['d']; t = np.cross(d, UP); e = np.abs(d@R[i][:, 0])*half[i, 0]+np.abs(d@R[i][:, 2])*half[i, 1]; l = np.abs(t@R[i][:, 0])*half[i, 0]+np.abs(t@R[i][:, 2])*half[i, 1]; s = ((b['b']-mid[i])*d).sum(1)-e; x = ((b['b']-mid[i])*t).sum(1); y1 = b['b'][:, 1]-b['h']/2; q = np.flatnonzero((s > -.5) & (y1 < mid[i, 1]-2*np.maximum(s, 0)) & (np.abs(x) < l+b['w']/2+60))
            if not len(q): continue
            s, e, l, x, d, h, w = np.maximum(s[q], 0), e[q], l[q], x[q], d[q], b['h'][q], b['w'][q]; o = mid[i]+d*(e+.0)[:, None]-[0, .3, 0]; ok = c.box.rays(o, d, np.maximum(s, .01), ground)[0] >= s-.15; T = (np.arange(8)+.5)/8; y = b['b'][q, 1][:, None]-h[:, None]/2+h[:, None]*T; z = mid[i, 1]-y; on = (z >= 2*s[:, None]) & (z > 0) & ok[:, None]; z = np.where(on, z, 0)
            lap = np.clip(np.minimum(x[:, None]+w[:, None]/2, l[:, None]+z/2)-np.maximum(x[:, None]-w[:, None]/2, -l[:, None]-z/2), 0, None); p = np.where(on, KA*N[i]/((2*e[:, None]+z/2+np.minimum(z/2, s[:, None]))*(2*l[:, None]+z))*lap*h[:, None]/8, 0); P_ = p.sum(1); a = b['b'][q].copy(); a[:, 1] = np.where(P_ > 0, (p*y).sum(1)/np.maximum(P_, 1e-9), a[:, 1]); F3 = d*P_[:, None]; np.add.at(out, (b['o'][q], slice(0, 3)), F3); np.add.at(out, (b['o'][q], slice(3, 6)), np.cross(a-c.pos[b['o'][q]], F3))
        return out

    # ---------------------------------------------------------------- the sums
    def _stiff(self, jn, on, hinge, grip=None):
        c = self.c; k = c.k[jn]*on[:, None]; k[:, 1:4] *= (self.grip[jn] if grip is None else grip)[:, None]; k[:, 4:][hinge] = 0; k[self.slip[jn], 0] *= 1e-3; k[self.slid[jn], 1:3] *= 1e-3; k *= np.minimum(self.soften[c.jb[jn]], np.where(c.earth[jn], 1, self.soften[c.ja[jn]]))[:, None].clip(.05); return F(k)

    def _skate(self, sl, N, H, mu, grip, was, it):
        """Feet that slide: each keeps as much sideways grip as the weight on it allows, no more. Gives the new grip and which feet are not there yet.
        A foot and what stands on it are two springs in a row, so 1/push is a straight line over 1/grip: two looks give the third."""
        room = np.maximum(N, 0)*mu; x, y = 1/grip, 1/np.maximum(H, 1e-9); over = np.log(np.maximum(H, 1e-9)/np.maximum(room, 1e-9)); moved = sl & ((over > .02) & (grip > 1.01e-7) | (over < -.1) & (grip < .999)); new = np.clip(x*H/np.maximum(room, 1e-9), 1, 1e7)
        if was:
            dx, dy = x-was[0], y-was[1]; ok = moved & (np.abs(dx) > 1e-6*x) & (dy*dx > 0); far = moved & (np.abs(dx) > 1e-6*x) & (dy*dx <= 0) & (over > 0); new[far] = x[far]*30; new[ok] = x[ok]+(1/np.maximum(room[ok], 1e-9)-y[ok])*dx[ok]/dy[ok]; new = np.clip(np.clip(new, x/30, x*30), 1, 1e7)
        if it >= 30: new = np.sqrt(new*x)
        return np.where(moved, 1/new, grip), moved, (x, y)

    def _blocks(self, jn, idx):
        """What the solver wants to know of the blocks: a cracked one gives more."""
        return F(self.wide[jn]), F((self.ve*self.soften.clip(.05))[idx]), F(self.c.rot[idx]), F(self.c.half[idx]), F(self.ends[idx])

    def _own(self, Q, k, jn, ja, jb, fr, ra, rb, idx):
        """Blocks shorten and bend under their load. How far that moves the two sides of each joint, from the pushes Q in all of them."""
        q = np.zeros_like(Q); w, ve, rot, half, ends = self._blocks(jn, idx); lib().block_give(C.c_int(len(Q)), C.c_long(len(jn)), C.c_int(len(idx)), P(ja), P(jb), P(fr), P(w), P(ra), P(rb), P(ve), P(rot), P(half), P(ends), P(F(Q)), P(q), C.c_int(0)); return q

    def _factor(self, S, k, dg, jn, ja, jb, fr, ra, rb, idx):
        w, ve, rot, half, ends = self._blocks(jn, idx); return lib().solver_factor(S, P(k), P(fr), P(w), P(ra), P(rb), P(ve), P(rot), P(half), P(ends), P(dg))

    def _soft(self, S, b, k, jn, ja, jb, fr, ra, rb, idx):
        """The building under the loads b: how it moves, and the pushes."""
        u, Q = np.zeros((len(b), len(idx), 6)), np.zeros((len(b), len(jn), 6)); w, ve, rot, half, ends = self._blocks(jn, idx); left = C.c_int(0)
        it = lib().solver_solve(S, C.c_int(len(b)), P(k), P(fr), P(w), P(ra), P(rb), P(ve), P(rot), P(half), P(ends), P(F(b)), P(u), P(Q), C.c_double(SETTLED), C.c_int(SQUEEZE), C.byref(left)); self.sq_most_ = max(self.sq_most_, it); self.sq_open_ += left.value; return u, Q

    def _rocking(self, jn, N, M, hinge, ok):
        """Joints that only rest and are pushed off centre further than their edge: which way, and how far."""
        c = self.c; A = c.area[jn]; n = np.maximum(N, 0); arm = n*.5*(1-np.minimum(n/(c.lim[jn, 0]*A), .999)); return np.where((ok & (c.jt[jn] == 2) & (N > .1))[:, None] & ~hinge, np.abs(M)/np.maximum(arm[:, None]*np.stack([c.w2[jn], c.w1[jn]], 1), 1e-6), 0)

    def _push_over(self, Q0, jn, ja, jb, ra, rb, n):
        """Leaning: weight pushes further what is already pushed over."""
        c = self.c; Fj = np.einsum('jm,jmk->jk', Q0[:, :3], c.jf[jn]); K = np.zeros((n, 3, 3))
        for loc, arm, s in ((jb, rb, np.ones(len(jn))), (np.where(ja < 0, 0, ja), ra, np.where(ja < 0, 0, -1.))):
            g = Fj*s[:, None]; X = np.einsum('ja,jb->jab', arm, g)-np.einsum('jk,jk->j', arm, g)[:, None, None]*np.eye(3)
            for a in range(3):
                for b in range(3): K[:, a, b] += np.bincount(loc, X[:, a, b], n)
        return (K+K.transpose(0, 2, 1))/2

    def solve(self, rnd):
        c = self.c; L = lib(); t = time.time(); n = c.nb; live = self.alive; nc = self.nc
        if self.solver is None:
            self.idx = np.flatnonzero(live); self.loc = np.full(n, -1, 'i4'); self.loc[self.idx] = np.arange(len(self.idx)); self.jn = np.flatnonzero(self.on | self._open()); ja, jb = np.where(c.earth[self.jn], -1, self.loc[c.ja[self.jn]]).astype('i4'), self.loc[c.jb[self.jn]].astype('i4'); self._ja, self._jb = I(ja), I(jb); self.solver = L.solver_new(len(self.idx), C.c_long(len(self.jn)), P(self._ja), P(self._jb)); self.jfl = F(c.jf[self.jn].reshape(-1, 9)); self.ra, self.rb = F(c.arm_a[self.jn]), F(c.arm_b[self.jn])
        self.tick('build', t); f = self.loads(); m, jn = self.idx, self.jn; W = np.maximum(self.W[m], .5); D = 2*c.half[m].max(1); dg = np.stack([W/2000]*3+[W*D*D/8000]*3, 1); cbl = c.bkind[m] == c.kid['cable']; dg[cbl, 3:] *= 1000; dg[~live[m]] = 1; dg = F(dg); rhs = F(np.where(live[m][None, :, None], f[:, m], 0)); ja, jb = self._ja, self._jb
        def forces(u, k): Q = np.zeros((len(u), len(jn), 6)); [L.joint_forces(C.c_long(len(jn)), P(ja), P(jb), P(k), P(self.jfl), P(self.ra), P(self.rb), P(u[q]), P(Q[q])) for q in range(len(u))]; return Q
        lay = np.isin(c.bkind[c.jb[jn]], [c.kid[k_] for k_ in LAID]); iscab = c.cab[jn]; self.grip[:] = 1; sk = 0; was = None; moved = sl = np.zeros(len(jn), bool); came, bk = np.zeros(len(jn), int), 0; at = (jn, ja, jb, self.jfl, F(self.ra), F(self.rb), m); loose = c.loose[jn] & (c.half[c.jb[jn]].max(1) > 0)
        for it in range(108):
            t = time.time(); k = self._stiff(jn, self.on[jn], self.hinge[jn]); r = self._factor(C.c_void_p(self.solver), k, dg, *at); self.tick('factor', t)
            if r: raise RuntimeError(f'solve failed ({r})')
            t = time.time(); u, Q = self._soft(C.c_void_p(self.solver), rhs, k, *at); self.tick('solve', t); on = self.on[jn]
            # things that only rest lift off when pulled; slack cables go slack
            N = Q[0, :, 0]; w = np.minimum(self.W[c.jb[jn]], 1e9); lift = on & (c.jt[jn] == 2) & (N < -.02*w-.1); cab = on & iscab
            if cab.any():
                q = np.flatnonzero(cab); body = np.where(c.bkind[c.jb[jn[q]]] == c.kid['cable'], c.jb[jn[q]], c.ja[jn[q]]); s = np.where(c.jb[jn[q]] == body, 1, -1); dirn = c.rot[body][:, :, 0]; end = np.sign(np.einsum('nk,nk->n', c.jp[jn[q]]-c.pos[body], dirn)); fv = np.einsum('nm,nmk->nk', Q[0, q, :3], c.jf[jn[q]])*s[:, None]; pull = np.einsum('nk,nk->n', fv, dirn)*end; T = np.full(c.nb, 1e18); np.minimum.at(T, body, pull); go = (pull < -.6*self.W[body]) & ~self.slack[body]
                if go.any(): b = np.unique(body[go]); self.slack[b] = True; hiend = end*np.sign(dirn[:, 1]) > 0; lift[q[np.isin(body, b) & ~hiend]] = True
            # and turn on their edge when pushed off centre: a bearing passes on its load but no bend
            x2 = self._rocking(jn, N, Q[0, :, 4:], self.hinge[jn], on & ~lift); x = x2.max(1); x = np.where(lay, x, 0) if (x[lay] > 1).any() else x       # bearings of decks and stairs turn first
            top = np.zeros(c.nb+1); np.maximum.at(top, c.jb[jn], x); a_ = np.where(c.earth[jn], c.nb, c.ja[jn]); np.maximum.at(top, a_, np.where(c.earth[jn], 0, x)); turnj = (x > 1) & (x >= top[c.jb[jn]]*.999) & (x >= top[a_]*.999)     # the worst of its neighbours first
            if not (lift.any() or turnj.any()) or it-sk-bk >= 7:
                gap = self._open()[jn]      # what lifted on the way here and is pressed shut again comes back, the hardest pressed of its neighbours first
                if gap.any() and bk < 40:
                    k_ = F(self._stiff(jn, np.ones(len(jn), bool), self.hinge[jn])); P0 = (forces(u[:1], k_)-k_*self._own(F(Q[:1]), k_, *at))[0, :, 0]; shut = gap & (P0 > w)
                    if shut.any():
                        if bk >= 8: z = np.zeros(self.ns); np.maximum.at(z, self.st[c.jb[jn[shut]]], P0[shut]); shut &= P0 >= z[self.st[c.jb[jn]]]
                        self.on[jn[shut]] = True; came[shut] += 1; bk += 1; z = shut & (came >= 2); self.hinge[jn[z]] = True; self.grip[jn[z]] = 1e-7; loose |= z; was = None; continue
                # nothing lifts or turns any more: now the feet that would slide under weight alone. A building that slides as a whole is judged as a whole
                sl = loose & on & (N > w*.02); H = np.hypot(Q[0, :, 1], Q[0, :, 2]); mu = c.lim[jn, 3]
                if not (sl & (H > 1.02*mu*np.maximum(N, 0))).any() and (self.grip[jn] == 1).all() or sk >= 60: break
                g = np.einsum('j,jk->jk', Q[0, :, 1], c.jf[jn, 1])+np.einsum('j,jk->jk', Q[0, :, 2], c.jf[jn, 2]); s_ = self.st[c.jb[jn]]; z = loose & on; net = np.hypot(np.bincount(s_, g[:, 0]*z, self.ns), np.bincount(s_, g[:, 2]*z, self.ns)); hold = np.bincount(s_, np.maximum(N, 0)*mu*z, self.ns); sl &= (net < hold)[s_] & (np.maximum(H, N*mu) > w*.02)
                new, moved, was = self._skate(sl, N, H, mu, self.grip[jn], was, sk); sk += 1
                if not moved.any(): break
                self.grip[jn] = new; continue
            self.on[jn[lift]] = False; self.raised[jn[lift]] = True; q = np.flatnonzero(turnj); self.hinge[jn[q], x2[q].argmax(1)] = True
        self.stuck = np.unique(self.st[c.jb[jn[sl & moved]]]) if sk >= 60 and moved.any() else np.zeros(0, int)      # feet that found no rest under weight alone
        if c.walls is not None:                                              # what stands on loose ground pushes on its walls: known only now
            full = np.zeros((c.nj, 6)); full[jn] = Q[0]; s = self._surcharge(full); d = s-self.sur
            if np.abs(d).max(initial=0) > 1: self.sur = s; f[0] += d; du, dQ = self._soft(C.c_void_p(self.solver), F(np.where(live[m][:, None], d[m], 0)[None]), k, *at); u[0] += du[0]; Q[0] += dQ[0]
        # leaning adds to itself
        t = time.time(); K = self._push_over(Q[0], jn, ja, jb, self.ra, self.rb, len(m)); d0 = F(u[:3]); tot = u.copy(); qt = Q.copy(); rad = np.where(cbl, 0, c.half[m].max(1)); size = lambda x: np.sqrt((x[1:, :, :3]**2).sum((0, 2))+(x[1:, :, 3:]**2).sum((0, 2))*rad**2); st, ns = self.st[m], self.ns; s0 = size(d0); ref = np.zeros(ns); np.maximum.at(ref, st, s0); prev = s0; rho = np.zeros(len(m))
        for it in range(4):
            r = np.zeros_like(d0); r[:, :, 3:] = np.einsum('nab,qnb->qna', K, d0[:, :, 3:]); r, qr = self._soft(C.c_void_p(self.solver), F(r), k, *at); qt[:3] += qr; same = np.bincount(st, (r[1:]*d0[1:]).sum((0, 2)), ns)[st]; d0 = r; s1 = size(r); rho = np.where(s1 > 1e-5*ref[st]+1e-7, s1/np.maximum(prev, 1e-12), 0); raw = rho; rho = np.where(same < 0, 0, rho); prev = s1; tot[:3] += np.clip(r, -1e3, 1e3)      # a hanging thing is steadied by its load: each step then points back
            if it and (s1 <= 1e-3*ref[st]+1e-6).all(): break             # nothing leans enough to matter
        j = jn[on & ~c.earth[jn]]; lab = connected_components(csr_matrix((np.ones(len(j)), (c.ja[j], c.jb[j])), (c.nb, c.nb)), False)[1][m]; peak = np.zeros(c.nb); np.maximum.at(peak, lab, s1); mild = s1 < .05*peak[lab]; self.rho = np.zeros(c.nb); self.rho[m] = np.where(mild, np.minimum(rho, .9), rho); self.sway = np.zeros(c.nb); self.sway[m] = np.where(mild, 0, rho)      # only the part that really moves
        # each building by itself: what is going over, or swings back harder each time, is judged as it stood; the rest gets all of its leaning, not only four steps of it
        bad = np.zeros(c.nb, bool); bad[lab[(self.rho[m] >= .95) | ((same < 0) & (raw >= .95))]] = True; top = np.zeros(c.nb); np.maximum.at(top, lab, ref[st])
        for it in range(16):
            now = np.zeros(c.nb); np.maximum.at(now, lab, s1); more = ~bad & (now > 1e-3*top+1e-6)
            if not more.any(): break
            d0 = F(d0*more[lab][None, :, None]); r = np.zeros_like(d0); r[:, :, 3:] = np.einsum('nab,qnb->qna', K, d0[:, :, 3:]); r, qr = self._soft(C.c_void_p(self.solver), F(r), k, *at); qt[:3] += qr; back = np.bincount(lab, (r[1:]*d0[1:]).sum((0, 2)), c.nb) < 0; d0 = r; s1 = size(r); nxt = np.zeros(c.nb); np.maximum.at(nxt, lab, s1); g = np.where(more, nxt/np.maximum(now, 1e-12), 0); tot[:3] += np.clip(r, -1e3, 1e3)
            if it == 15:                                                # hardly less each time: add the rest of the row at once, or it is going over after all
                go = more & (g >= .95) & ~back; z = go[lab] & (s1 >= .05*nxt[lab]); self.rho[m[z]] = self.sway[m[z]] = g[lab[z]]; bad |= more & (g >= .95); w_ = np.where(more & ~bad & ~back, g/np.maximum(1-g, .05), 0)[lab][None, :, None]; tot[:3] += r*w_; qt[:3] += qr*w_[:, jb]
        self.unleaned = np.zeros(c.nb, bool); self.unleaned[m] = bad[lab]      # these were judged without the load their leaning adds
        uu = F(np.where(bad[lab][None, :, None], u, tot)); Q = np.where(bad[lab][jb][None, :, None], Q, qt); self.tick('lean', t); self.u = np.zeros((nc, c.nb, 6)); self.u[:, m] = uu; self.f = f; full = np.zeros((nc, c.nj, 6)); full[:, jn] = Q; self.Q = F(full)      # when something is going over, judge the rest as it stood
        self.lin = np.zeros((nc, c.nb, 6)); self.lin[:, m] = u
        self.sunk = {}; j = np.flatnonzero(self.raised & ~self.on & live[c.jb] & (c.earth | live[c.ja]))
        if len(j): q = range(1 if self.look_at_gusts else len(self.mix)); self._sink(j, np.einsum('mc,cbk->mbk', self.mix[:len(q)], self.u), np.einsum('mc,cjk->mjk', self.mix[:len(q)], self.Q), q)      # the gusts look at the rest themselves

    def _open(self):
        """Joints that have lifted under weight alone. In a gust they may be pressed shut again."""
        c = self.c; return self.raised & ~self.on & (c.jt == 2) & ~c.cab & ~self.broke & self.alive[c.jb] & (c.earth & ~self.lost_ground[c.ja] | ~c.earth & self.alive[c.ja]) & ~self.tipped[c.jb]

    def _deep(self, j, u, Q):
        c = self.c; own = self._own(F(Q), np.ones((c.nj, 6)), np.arange(c.nj), I(np.where(c.earth, -1, c.ja)), I(c.jb), F(c.jf.reshape(-1, 9)), F(c.arm_a), F(c.arm_b), np.arange(c.nb))[:, j, 0]; at = lambda b, arm: u[:, b, :3]+np.cross(u[:, b, 3:], arm[None]); d = at(c.jb[j], c.arm_b[j]); e = ~c.earth[j]; d[:, e] -= at(c.ja[j][e], c.arm_a[j][e]); return -own-np.einsum('mjk,jk->mj', d, c.jf[j, 0])

    def _sink(self, j, u, Q, loads):
        """Joints that have lifted: how far does each end up inside what it stood on?"""
        c = self.c; deep = self._deep(j, u, Q)
        for q, i in zip(*np.nonzero(deep > SUNK)): b = int(j[i]); self.sunk[b] = max(self.sunk.get(b, (0, '')), (float(deep[q, i]), self._load(loads[q])))

    def _load(self, m):
        x = self.mix[m]; w = f'wind {"+-"[int(x[1] < 0)]}x' if x[1] else f'wind {"+-"[int(x[2] < 0)]}z' if x[2] else 'no wind'
        return w+(', streets empty' if len(x) > 3 and x[3] == -1 else f', crowd {m-self.nwind} of {len(self.mix)-self.nwind-1} one-sided ones' if m > self.nwind else '')

    def gusts(self):
        """Feet that would lift or turn on their edge in a gust, or under a one-sided crowd: the building is worked out again with those feet off the ground, one gust at a time."""
        c = self.c; t0 = time.time(); self.restless = np.zeros((len(self.mix), c.nb), bool); self.skids = np.zeros((len(self.mix), c.nj), bool); j = np.flatnonzero(self.on & (c.basal | c.lean | c.bearing | c.loose)); windy = (self.mix[:, 1:3] != 0).any(1)
        gap = self._open(); g = np.flatnonzero(gap); shut = (self._deep(g, np.einsum('mc,cbk->mbk', self.mix, self.u), np.einsum('mc,cjk->mjk', self.mix, self.Q)) if len(g) else np.zeros((len(self.mix), 0)))*c.k[g, 0] > .02*self.W[c.jb[g]]+.1; shut[0] = False
        if not (len(j) or len(g)) or len(self.mix) < 2: return None
        q = np.einsum('mc,cjk->mjk', self.mix, self.Q[:, j]); up = q[:, :, 0] < -(.02*self.W[c.jb[j]]+.1); ov = np.stack([self._rocking(j, x[:, 0], x[:, 4:], self.hinge[j], np.ones(len(j), bool)).max(1) > 1 for x in q]); sk_ = c.loose[j] & (q[:, :, 0] > .02*self.W[c.jb[j]]+.1) & (np.hypot(q[:, :, 1], q[:, :, 2]) > 1.02*c.lim[j, 3]*np.maximum(q[:, :, 0], 0)); bad = (up | ov | sk_) & ~(windy[:, None] & c.bearing[j]); bad[0] = False      # in wind the pins of a bearing hold it down
        j = np.concatenate([j, g]); bad = np.concatenate([bad, shut], 1)
        if not bad.any(): return None
        e = np.flatnonzero((self.on | gap) & ~c.earth); lab = connected_components(csr_matrix((np.ones(len(e)), (c.ja[e], c.jb[e])), (c.nb, c.nb)), False)[1]; use, why, gov = np.zeros(c.nj), np.zeros(c.nj, 'u1'), np.zeros((c.nj, 6)); cu, cw = np.zeros(c.nb), np.zeros(c.nb, 'u1'); tip = np.zeros(c.nb, bool); tl = np.zeros((c.nb, 3)); L = lib(); allb = np.isin(lab, np.unique(lab[c.jb[j[bad.any(0)]]])) & self.alive
        idx = np.flatnonzero(allb); loc = np.full(c.nb, -1, 'i4'); loc[idx] = np.arange(len(idx)); jn = np.flatnonzero((self.on | gap) & allb[c.jb]); ja, jb = I(np.where(c.earth[jn], -1, loc[c.ja[jn]])), I(loc[c.jb[jn]]); S = C.c_void_p(L.solver_new(len(idx), C.c_long(len(jn)), P(ja), P(jb))); fr, ra, rb = F(c.jf[jn].reshape(-1, 9)), F(c.arm_a[jn]), F(c.arm_b[jn]); W = np.maximum(self.W[idx], .5); D = 2*c.half[idx].max(1); dg = np.stack([W/2000]*3+[W*D*D/8000]*3, 1); cbl = c.bkind[idx] == c.kid['cable']; dg[cbl, 3:] *= 1000; dg = F(dg); rad = np.where(cbl, 0, c.half[idx].max(1)); foot = (c.basal | c.lean | c.loose)[jn]
        for m in np.flatnonzero(bad.any(1)):
            mine = np.isin(lab[idx], np.unique(lab[c.jb[j[bad[m]]]])); f = np.einsum('c,cbk->bk', self.mix[m], self.f)[idx]*mine[:, None]; on = self.on[jn].copy(); hinge = self.hinge[jn].copy(); of = lab[c.jb[jn]]; few = np.full(c.nb, 1 << 30); spare = np.full(c.nb, 5); lost = np.zeros(c.nb, bool); came, skid, grip, was = np.zeros(len(jn), int), c.loose[jn] & mine[jb], self.grip[jn].copy(), None; at = (jn, ja, jb, fr, ra, rb, idx)
            self.gusts_asked_ += 1
            def stiff(on): return self._stiff(jn, on, hinge, grip)
            if GUST_TRIES < 1: raise ValueError('GUST_TRIES must be at least 1: a gust that is never looked at proves nothing')
            for it in range(GUST_TRIES):
                k = stiff(on); r = self._factor(S, F(k), dg, *at)
                if r: raise RuntimeError(f'solve failed ({r})')
                u, Q1 = self._soft(S, F(f[None]), F(k), *at); u = F(u[0]); Q = np.zeros((len(jn), 6)); k0 = F(stiff(np.ones(len(jn), bool))); L.joint_forces(C.c_long(len(jn)), P(ja), P(jb), P(k0), P(fr), P(ra), P(rb), P(u), P(Q)); Q -= k0*self._own(Q1, k0, *at)[0]; w = .02*self.W[c.jb[jn]]+.1; rest = (foot if windy[m] else foot | c.bearing[jn]) & (c.jt[jn] == 2) | gap[jn]; lift = rest & on & (Q[:, 0] < -w); back = rest & ~on & (Q[:, 0] > w); x = self._rocking(jn, Q[:, 0], Q[:, 4:], hinge, on & rest & ~lift); turnj = x.max(1) > 1
                wrong = lift | back | turnj
                sl = skid & on & (Q[:, 0] > -w) & (np.maximum(np.hypot(Q[:, 1], Q[:, 2]), Q[:, 0]) > w); new, moved, was = self._skate(sl, Q[:, 0], np.hypot(Q[:, 1], Q[:, 2]), c.lim[jn, 3], grip, was if not wrong.any() else None, it)      # it grips with its share of the weight on it, no more
                if not wrong.any() and not moved.any(): self.skids[m, jn[sl & (grip < .999)]] = True; self.gusts_settled_ += 1; break
                grip = new
                # Feet that only push have one right answer, but changed all at once they can flip for ever. So: all at once while there are fewer wrong ones each time, else one at a time in each building, always the last on the list.
                n = np.bincount(of, wrong, c.nb); less = n < few; few = np.minimum(few, n); spare = np.where(less, 5, spare-1); last = np.full(c.nb, -1); z = np.flatnonzero(wrong); last[of[z]] = z; pick = wrong & ((spare[of] >= 0) | (np.arange(len(jn)) == last[of])); lift, back, turnj = lift & pick, back & pick, turnj & pick
                if it == GUST_TRIES-1: lost[of[wrong | moved]] = True; self.restless[m, np.isin(lab, np.unique(of[wrong | moved])) & self.alive] = True; break
                came[back] += 1; z = came >= 2; skid |= z; hinge[z] = True; grip[z & back] = 1e-7      # down it pulls, up it is pressed: a foot on its edge that has hardly any weight has no grip. It touches and slides, with the grip its weight gives it
                on[lift] = False; on[back] = True; z = np.flatnonzero(turnj); hinge[z, x[z].argmax(1)] = True
            Q[~on] = 0; K = self._push_over(Q, jn, ja, jb, ra, rb, len(idx)); d0 = u.copy(); tot = u.copy(); qt = Q1[0].copy(); size = lambda x: np.linalg.norm(x[:, :3], axis=1)+np.linalg.norm(x[:, 3:], axis=1)*rad; l = lab[idx]
            def peak(x): y = np.zeros(c.nb); np.maximum.at(y, l, size(x)); return y
            now = first = peak(u); more = np.bincount(l, minlength=c.nb) > 0; gone, swings = np.zeros(c.nb, bool), np.zeros(c.nb, bool)
            for it in range(20):                                        # leaning adds to itself, as in solve(): to the end, each building by itself
                r = np.zeros_like(d0); r[:, 3:] = np.einsum('nab,nb->na', K, d0[:, 3:]); r, qr = self._soft(S, F(r*more[l][:, None])[None], F(k), *at); r = r[0]; qt += qr[0]; nxt = peak(r); back = np.bincount(l, (r*d0).sum(1), c.nb) < 0; g = np.where(more, nxt/np.maximum(now, 1e-12), 0); tot += np.clip(r, -1e3, 1e3); d0, now = r, nxt; more &= nxt > 1e-3*first+1e-6
                if it >= 3: swings |= more & back & (g >= .95); gone |= more & ~back & (g >= .95); more &= ~gone & ~swings
                if not more.any(): break
            w_ = np.where(more & ~back, g/np.maximum(1-g, .05), 0)[l][:, None]; tot += r*w_; qt += qr[0]*w_[jb]; tot = np.where(swings[l][:, None], u, tot); qt = np.where(swings[l][jb][:, None], Q1[0], qt); QQ = np.zeros((1, c.nj, 6)); QQ[0, jn] = qt
            go, lin = size(tot), size(np.einsum('c,cbk->bk', self.mix[m], self.lin)[idx]); far, was = np.zeros(c.nb), np.zeros(c.nb); np.maximum.at(far, l, go*mine); np.maximum.at(was, l, lin); over = ((far > np.maximum(1., 4*was+.5)) | gone)[l] & mine & (go > .3*far[l]) & ~lost[l]
            z = np.flatnonzero(rest & ~on & ~lost[of]); U = np.zeros((1, c.nb, 6)); U[0, idx] = tot; ok_ = ~np.isin(l, np.unique(l[over])); z = z[ok_[jb[z]]]
            if len(z): self._sink(jn[z], U, QQ, [m])
            tip[idx[over]] = True; tl[idx[over]] = (tot[over, :3]*[1, 0, 1])/np.maximum(np.linalg.norm(tot[over, :3]*[1, 0, 1], axis=1), 1e-6)[:, None]; fine = mine & ~np.isin(l, np.unique(l[over])) & ~lost[l]; full = QQ; live = np.zeros(c.nj, bool); live[jn] = on & fine[jb]; lb = np.zeros(c.nb, bool); lb[idx] = fine; ex = np.zeros((1, c.nb, 6)); ex[0, idx] = f; one = F([[1.]])
            a, b, _ = self._judge1(live, F(full), None, one, c.fl, windy[m]); p, q = self._inside(lb & ~self.slack, F(full), None, one, F(ex)); p = np.minimum(p, self._straight_down(full, None, one)); a, b, _ = self._soft_sections(a, b, full, None, one)
            z = a > use; use[z], why[z], gov[z] = a[z], b[z], full[0, z]; z = p > cu; cu[z], cw[z] = p[z], q[z]
        L.solver_free(S); self.tick('gusts', t0); return use, why, gov, cu, cw, tip, tl

    # ---------------------------------------------------------------- against the limits
    def _judge(self, on, Q, Q0, mix, fl):
        """The pins of a bearing hold it down against wind, not against weight or a crowd on one side."""
        c = self.c; windy = (mix[:, 1:3] != 0).any(1); b = on & c.bearing
        if windy.all() or not b.any(): return self._judge1(on, Q, Q0, mix, fl, True)
        use, why, case = self._judge1(on, Q, Q0, mix, fl, True); rows = np.flatnonzero(~windy); u, y, k = self._judge1(b, Q, Q0, F(mix[rows]), fl | 4*B(b), False); z = b & (u > use); use[z], why[z], case[z] = u[z], y[z], rows[k[z]]; return use, why, case

    def _judge1(self, on, Q, Q0, mix, fl, pins):
        c = self.c; s = np.minimum(self.soften[c.jb], np.where(c.earth, 1, self.soften[c.ja])); lim = c.lim.copy(); lim[:, :3] *= s[:, None]; lim[self.slip, 1] = 1e9; lim[self.slid, 3] = 1e9; lim[c.bearing & (not pins), 1] = 5; use, why, case = np.zeros(c.nj), np.zeros(c.nj, 'u1'), np.zeros(c.nj, 'u1'); lib().check_joints(C.c_long(c.nj), P(B(on)), mix.shape[1], len(mix), P(mix), P(Q), P(Q0), P(self.jdaf), P(F(lim)), P(B(fl)), P(use), P(why), P(case)); use[c.cab] = 0; return np.minimum(use, 100), why, case

    def _inside(self, on, Q, Q0, mix, ex):
        c = self.c; l = c.inside*np.where(np.arange(10) < 9, self.soften[:, None], 1); cu, cw = np.zeros(c.nb), np.zeros(c.nb, 'u1'); lib().check_cuts(c.nb, P(B(on)), P(c.axes), P(F(c.rot.reshape(-1, 9))), P(F(c.half)), P(F(l)), mix.shape[1], len(mix), P(mix), P(ex), P(c.adj0), P(c.adj), P(c.adjs), C.c_long(c.nj), P(Q), P(Q0), P(F(self.daf)), P(F(c.jf.reshape(-1, 9))), P(F(c.arm_a)), P(F(c.arm_b)), P(c.w12), P(cu), P(cw)); return cu, cw

    def _mixed(self, j, Q, Q0, mix):
        """Force in some joints for every mixture: mixtures x joints x 6."""
        q = np.einsum('mc,cjk->mjk', mix, Q[:, j]); return q if Q0 is None else q+((self.jdaf[j]-1)[:, None]*(Q[0, j]-Q0[0, j]))[None]

    def _soft_sections(self, use, why, Q, Q0, mix):
        """A joint overstretched by the bending of the whole building is not lost while the building's full width can still take it.
        But each part must still carry its own, helped by no more than the shear between it and the next part."""
        c = self.c; s = c.sec; case = None
        if s is None: return use, why, case
        hot = np.zeros(s['n'], bool); hot[s['g'][(use[s['j']] > .4) & np.isin(why[s['j']], (2, 3, 4))]] = True
        if not hot.any(): return use, why, case
        m = hot[s['g']] & self.on[s['j']]; j = s['j'][m]
        if not len(j): return use, why, case
        _, g = np.unique(s['g'][m], return_inverse=True); n = g.max()+1; A = c.area[j]; tot = lambda x: np.bincount(g, x, n); area = tot(A); mid = np.stack([tot(c.jp[j, k]*A)/area for k in range(3)], 1); s1, s2 = s['s1'][m], s['s2'][m]; f1, f2, f0 = c.jf[j, 1]*s1[:, None], c.jf[j, 2]*s2[:, None], c.jf[j, 0]; r = c.jp[j]-mid[g]; x, z = (r*f1).sum(1), (r*f2).sum(1); w1, w2 = c.w1[j], c.w2[j]; hand = np.sign((np.cross(f2, f0)*f1).sum(1))
        own = lambda x, w: np.where(np.abs(x) >= w/2, np.abs(x), (x*x+w*w/4)/np.maximum(w, 1e-9)); ext = lambda i: np.einsum('nk,nk->n', np.abs(np.einsum('nxk,nx->nk', c.rot[i], f0)), c.half[i]); W1, W2 = 4*tot(A*own(x, w1))/area, 4*tot(A*own(z, w2))/area; lim = c.lim[j]*1.; soft = np.minimum(self.soften[c.jb[j]], np.where(c.earth[j], 1, self.soften[c.ja[j]])); fc, ft, v = lim[:, 0]*soft, lim[:, 1]*soft, lim[:, 2]*soft; Fc, Ft = tot(fc*A)/area, tot(ft*A)/area; by = lambda i: 2*ext(i)*c.mat[i, 3]*self.soften[i]; help_ = np.where(why[j] == 3, 0, 1/(1+np.maximum(w1, w2)*np.minimum(by(c.jb[j]), np.where(c.earth[j], 1e9, by(c.ja[j])))/(ft*A+1e-9))); new = np.zeros(len(j)); kind = np.full(len(j), 4, 'u1'); wide = lambda x, w: np.maximum.reduceat((x+w/2)[o_], cut_)-np.minimum.reduceat((x-w/2)[o_], cut_); o_ = np.argsort(g, kind='stable'); cut_ = np.searchsorted(g[o_], np.arange(n)); small = np.maximum(wide(x, w1), wide(z, w2)) <= 20      # no further than this can one part help another
        for q in self._mixed(j, Q, Q0, mix)*np.stack([1+0*s1, s1, s2, 1+0*s1, s1, s2], 1):
            N, a, b = q[:, 0], q[:, 4], q[:, 5]; N_ = tot(N); M1, M2 = tot(hand*z*N+a), tot(-hand*x*N+b); all_ = both(N_, M1, W2, M2, W1, area, Fc, Ft);
            part = use[j]*help_; squash = N/(fc*A); room = v*A+.6*np.maximum(N, 0)+1e-9; own_ = np.hypot(q[:, 1], q[:, 2])/room; one = np.hypot(tot(q[:, 1]), tot(q[:, 2]))/tot(room)+np.abs(tot(hand*(x*q[:, 2]-z*q[:, 1])+q[:, 3]))/tot(room*np.sqrt(x*x+z*z+(w1*w1+w2*w2)/12)); slide = np.where(small[g], np.minimum(one[g], own_), own_); y = np.maximum(np.maximum(np.maximum(all_[g], part), squash), slide); k = np.where(y <= squash, 1, np.where(y <= slide, 3, 4)); z_ = y > new; new[z_] = y[z_]; kind[z_] = k[z_]
        better = np.isin(why[j], (2, 3, 4)) & (new < use[j]); use = use.copy(); why = why.copy(); use[j[better]] = new[better]; why[j[better]] = kind[better]; return use, why, None

    def _straight_down(self, Q, Q0, mix):
        """How hard the ground is pressed if every load on a raft or footing goes straight down through it. Blocks that have no ground under them: very."""
        c = self.c; d = c.bed; out = np.full(c.nb, 1e6)
        if d is None: return out
        ok = d['on'].copy(); np.logical_and.at(ok, c.jb[d['foot']], self.on[d['foot']]); r = np.zeros(c.nb); j = d['j']; live = self.on[j]
        for q in self._mixed(j, Q, Q0, mix): N = np.maximum(q[:, 0], 0)*live; e = 1-np.minimum(2*np.maximum(np.abs(q[:, 4])/c.w2[j], np.abs(q[:, 5])/c.w1[j])/np.maximum(N, 1e-3), .9); np.maximum.at(r, d['b'], N/(d['a']*np.where(N > 0, e, 1)*d['q'][d['b']])); r = np.maximum(r, np.bincount(d['b'], N, c.nb)/np.maximum(np.minimum(np.bincount(d['b'], d['a'], c.nb), d['area'])*d['q'], 1e-9))
        for q in self._mixed(d['foot'], Q, Q0, mix): np.logical_and.at(ok, c.jb[d['foot']], (q[:, 0] >= 0) | (c.jt[d['foot']] == 2))      # but bolts in pull bend it all the same
        out[ok] = np.maximum(r[ok], .01); return out

    def _punch(self, use, why, Q, Q0, mix, bed):
        c = self.c; r = c.ring
        if r is None: return
        on = self.on[r['j']]; j = r['j']; p = np.zeros(r['n'])
        for q in self._mixed(j, Q, Q0, mix): net = np.bincount(r['node'], r['sign']*q[:, 0]*on, r['n']); tot = np.bincount(r['plate'], net, len(c.pieces))[r['plate']]; back = np.where(np.sign(tot) == np.sign(net), np.minimum(np.abs(tot)*r['share'], np.abs(net)), 0); p = np.maximum(p, (np.abs(net)-back)/r['cap'])
        x = p[r['node']]/np.maximum(np.minimum(self.soften[c.ja[j]], self.soften[c.jb[j]]), .05); x = np.minimum(x, np.minimum(bed[c.ja[j]], bed[c.jb[j]])); z = on & (x > use[j]); np.maximum.at(use, j[z], x[z]); why[j[z]] = 5

    def _stays(self, use, why, cu, cw):
        """Pull in a cable against its own strength, and against what the plate at each end is fixed to."""
        c = self.c; cab = np.flatnonzero(self.alive & (c.bkind == c.kid['cable'])); j = np.flatnonzero(self.on & c.cab)
        if not len(cab) or not len(j): return
        own = c.bkind[c.jb[j]] == c.kid['cable']; body = np.where(own, c.jb[j], c.ja[j]); it = np.where(own, c.ja[j], c.jb[j]); end = (((c.jp[j]-c.pos[body])*c.rot[body][:, :, 0]).sum(1) > 0).astype(int); key = body*2+end; pull = np.zeros(2*c.nb)
        for q in np.einsum('mc,cjk->mjk', self.mix, self.Q[:, j]): v = np.einsum('jm,jmk->jk', q[:, :3], c.jf[j])*np.where(own, 1, -1)[:, None]; pull = np.maximum(pull, np.linalg.norm(np.stack([np.bincount(key, v[:, k], 2*c.nb) for k in range(3)], 1), axis=1))
        T = np.maximum(pull[::2], pull[1::2]); cu[cab] = T[cab]/(c.mat[cab, 2]*4*c.half[cab, 1]*c.half[cab, 2]*self.soften[cab]); cw[cab] = 2
        thick = 2*c.half[body, 1]/.886; plate = np.array([c.pieces[p].get('plate', 0) for p in c.pc[body]], float); plate = np.where(plate > 0, plate, 3*thick)**2; h = np.sort(2*c.half[it], 1); face = h[:, 1]*h[:, 2]; plate = np.minimum(plate, face); hold = np.where(c.isground[it], np.where(c.soft[it], 1., ROCK_BOLT), c.mat[it, 2]*np.where(c.bkind[it] == c.kid['shell'], np.clip(np.sqrt(face/plate), 1, SEAT), 1)*self.soften[it]); best = np.zeros(2*c.nb); np.maximum.at(best, key, hold*plate); use[j] = pull[key]/best[key]; why[j] = 2

    def limits(self, dyn):
        c = self.c; t = time.time(); q0 = F(self.Q0) if dyn and self.Q0 is not None else None; ex = F(self.f); use, why, case = self._judge(self.on, self.Q, q0, self.mix, c.fl); use[c.bearing & (self.Q[0, :, 0] < .02*self.W[c.jb]) & (why == 3)] = 0; gov = np.einsum('jc,cjk->jk', self.mix[case], self.Q)      # a bearing with next to no weight on it just slides
        cu, cw = self._inside(self.alive & ~self.slack, self.Q, q0, self.mix, ex); use, why, _ = self._soft_sections(use, why, self.Q, q0, self.mix); bed = self._straight_down(self.Q, q0, self.mix); cu = np.minimum(cu, bed); self._punch(use, why, self.Q, q0, self.mix, bed); self._stays(use, why, cu, cw)
        # does the whole building tip? where the push of the ground lands under its feet
        ns, st = self.ns, self.st; tip = np.zeros(ns); self.sliding = np.zeros(ns, bool); tl = np.zeros((ns, 3)); b = np.flatnonzero(self.on & c.basal)
        if len(b):
            s = st[c.jb[b]]; f = c.jf[b]; hx = .5*(np.abs(f[:, 1, 0])*c.w1[b]+np.abs(f[:, 2, 0])*c.w2[b]); hz = .5*(np.abs(f[:, 1, 2])*c.w1[b]+np.abs(f[:, 2, 2])*c.w2[b]); x, z = c.jp[b, 0], c.jp[b, 2]
            lo = lambda v: self._ext(s, v, np.minimum, 1e9); hi = lambda v: self._ext(s, v, np.maximum, -1e9); x0, x1, z0, z1 = lo(x-hx), hi(x+hx), lo(z-hz), hi(z+hz)
            for q in np.einsum('mc,cjk->mjk', self.mix, self.Q[:, b]):
                fv = np.einsum('jm,jmk->jk', q[:, :3], f); mv = np.einsum('jm,jmk->jk', q[:, 3:], f); N = np.bincount(s, fv[:, 1], ns); X = np.bincount(s, fv[:, 1]*x+mv[:, 2], ns); Z = np.bincount(s, fv[:, 1]*z-mv[:, 0], ns); has = np.bincount(s, minlength=ns) > 0; Np = np.maximum(N, 1e-3); ex_ = (X/Np-(x0+x1)/2); ez = (Z/Np-(z0+z1)/2); ux, uz = np.abs(ex_)/np.maximum((x1-x0)/2, .01), np.abs(ez)/np.maximum((z1-z0)/2, .01); q = np.where(has, np.where(N <= 0, 9, np.maximum(ux, uz)), 0); hold = np.bincount(s, np.maximum(fv[:, 1], 0)*c.lim[b, 3], ns); Hx, Hz = np.bincount(s, fv[:, 0], ns), np.bincount(s, fv[:, 2], ns); push = np.where(has, np.minimum(np.hypot(Hx, Hz)/np.maximum(hold, 1e-3), 9), 0); m = (push > tip) & (push > q); tip[m] = push[m]; self.sliding[m] = True; tl[m] = np.stack([Hx, 0*Hx, Hz], 1)[m]/np.maximum(np.hypot(Hx, Hz), 1e-9)[m, None]; m = q > tip; self.sliding[m] = False; tip[m] = q[m]; tl[m] = np.stack([np.where(ux > uz, np.sign(ex_), 0), 0*ux, np.where(ux > uz, 0, np.sign(ez))], 1)[m]
        self.tick('limits', t); return use, why, gov, cu, cw, tip, tl

    def _slides_off(self):
        """An end that has slipped its pin holds only while it is still in its pocket or on its shelf."""
        c = self.c; j = np.flatnonzero(self.on & (self.slip | self.slid | c.loose & ~c.earth & (self.grip < .999))); out = np.zeros(c.nj, bool)
        if not len(j): return out
        mv = lambda b, arm: (lambda u: u[:, :, :3]+np.cross(u[:, :, 3:], arm[None]))(np.einsum('mc,cbk->mbk', self.mix, self.u[:, b])); d = mv(c.jb[j], c.arm_b[j]); e = ~c.earth[j]; d[:, e] -= mv(c.ja[j][e], c.arm_a[j][e]); f = c.jf[j]; away = np.einsum('mjk,jk->mj', d, f[:, 0]).max(0); s1, s2 = (np.abs(np.einsum('mjk,jk->mj', d, f[:, k])).max(0) for k in (1, 2))
        out[j] = np.where(self.slip[j], away > c.sink[j]-.02, (s1 > c.w1[j]/2) | (s2 > c.w2[j]/2)); return out

    # ---------------------------------------------------------------- one thing after another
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
        i = np.arange(self.c.nb)
        def most(x): far = np.zeros(self.ns, int); o = np.lexsort((-i, self.c.pos[:, 1].round(3), np.linalg.norm(x, axis=1).round(6))); far[self.st[o]] = o; return x[far]      # what moves most; of equals the highest, then the lowest number
        v, w = most(self.u[0, :, :3]*[1, 0, 1]), most(self.u[1, :, :3]*[1, 0, 1]); l = np.linalg.norm(v, axis=1); v = np.where((l > .01)[:, None] | (wind == 0), v, w); l = np.linalg.norm(v, axis=1); return (v/np.maximum(l, 1e-6)[:, None]*(l > 1e-3)[:, None])[self.st]

    def _axis(self, q): c = self.c; return (np.abs(q[:, 5])/c.w1 > np.abs(q[:, 4])/c.w2).astype(int)

    def _ext(self, s, v, fn, x): o = np.full(self.ns, x); fn.at(o, s, v); return o

    def _lean_on(self, m):
        """Before a building goes over it leans on what it touches. True if there is something it has not yet tried."""
        c = self.c; j = c.lean & ~self.on & ~self.tried & self.alive[c.ja] & self.alive[c.jb] & (m[c.ja] | m[c.jb])
        if not j.any(): return False
        self.on |= j; self.tried |= j; self._drop_solver(); return True

    def _drop_solver(self):
        if self.solver is not None: lib().solver_free(C.c_void_p(self.solver)); self.solver = None

    def land(self, new):
        """Rubble: what has just fallen lands on the first thing standing below it and stays there. A building that tips lands to one side.
        It hits as hard as a weight let go from that height on to something that gives GIVE metres, but never harder than it takes to crush it."""
        c = self.c; t = time.time(); q = np.repeat(c.pos[new], 5, 0).reshape(-1, 5, 3); h = np.minimum(c.half[new, 0], c.half[new, 2])*.6; q[:, 1:, 0] += h[:, None]*[1, 1, -1, -1]; q[:, 1:, 2] += h[:, None]*[1, -1, 1, -1]
        foot = np.full(self.ns, 1e9); np.minimum.at(foot, self.st[new], c.pos[new, 1]-c.half[new, 1]); y0 = foot[self.st[new]]; ht = c.pos[new, 1]-y0; tl = self.tilt[new]*np.array([w.startswith(('tips', 'sways')) for w in self.why[new]])[:, None]; go = np.abs(tl).sum(1) > .1
        for i, a in enumerate(np.radians([15, 30, 45, 60, 75])): q[go, i] = c.pos[new[go]]+tl[go]*(ht[go]*math.sin(a))[:, None]; q[go, i, 1] = y0[go]+ht[go]*math.cos(a)      # a toppling building sweeps an arc
        q = F(q.reshape(-1, 3)); hit, top = np.zeros(len(q), 'i4'), np.zeros(len(q)); lib().drop(C.c_void_p(c.box.t), len(q), P(q), P(B(self.there())), P(hit), P(top)); b = np.repeat(new, 5); w = (c.dead+self.rub)[b]/5; g = hit >= 0; g[g] = self.alive[hit[g]]; b, w, on = b[g], w[g], hit[g]
        low = c.pos[b, 1]-(np.abs(c.rot[b][:, 1])*c.half[b]).sum(1); fall = np.where(np.repeat(go, 5)[g], c.pos[b, 1], low)-top[g]; k = 1+np.sqrt(1+2*np.maximum(fall, 0)/GIVE); k = np.maximum(np.minimum(k, c.mat[b, 1]*c.vol[b]/(2*c.half[b, 1])/5/np.maximum(w, 1e-6)), 1.)
        self.rub += np.bincount(on, w, c.nb); self.hit += np.bincount(on, np.maximum(k/self.daf[on]-1, 0)*w, c.nb); self.rub[new] = 0; self.tick('rubble', t); self.landed = (hit.reshape(-1, 5)[:, 0], top.reshape(-1, 5)[:, 0])

    def bang(self, at, radius):
        """Everything within half the radius goes; from there to the full radius it is weakened, less and less."""
        c = self.c; at = np.array(at, float); d = np.einsum('nxk,nx->nk', c.rot, at-c.pos); q = np.maximum(np.abs(d)-c.half, 0); r = np.linalg.norm(q, axis=1); r = np.where(c.held, 1e9, r); gone = self.alive & (r <= radius/2); part = self.alive & ~gone & (r < radius); self.soften[part] = np.clip((r[part]-radius/2)/(radius/2), .05, 1); self.blown |= gone; self.take(gone, 'blown out', 0); return int(gone.sum()), int(part.sum())

    def go(self): self.tried = np.zeros(self.c.nj, bool); self.gusty = False; return self._blast() if self.blast is not None else self._rounds(0)

    def _blast(self):
        """First find out how the sound city carries its load, then blow the hole. What still acts: a share of the wind and of the crowd."""
        self.ws, self.livef = self.after_blast_wind, self.after_blast_crowd; self._mix(); self.mix = self.mix[:self.nwind+1]; self.cut(); r = self.reach(); self.take(~r & self.alive, 'no way down to the ground', 0); self.cut()
        if self.alive.any(): self.solve(0); self.Q0 = self.Q.copy()
        n, m = self.bang(*self.blast); self.log(f'  blast at {tuple(self.blast[0])} radius {self.blast[1]:g} m: {n} blocks gone, {m} weakened'); self.cut(); return self._rounds(1, True)

    def _slump(self, rnd, note):
        c = self.c; key = (int(self.alive.sum()), int(self.lost_ground.sum()))
        if c.lines is None or getattr(self, '_skey', None) == key: return
        bad, gentle = slumps(c, self.there(), self.alive & ~c.isground); names = {}
        if rnd == 0: self.gentle = gentle
        for b, (h, text) in bad.items():
            if c.held[b]: self.lost_ground[b] = True; self.fell[b] = rnd; self.why[b] = text.format(h)
            else: self.take(np.array([b]), text.format(h), rnd)
            names[c.pieces[c.pc[b]]['id']] = 1
        note += [f'{n} slumps' for n in names]; self._skey = (int(self.alive.sum()), int(self.lost_ground.sum())) if not bad else None

    def _give(self, rnd, use, why, gov, cu, cw, ti, tl, over, note):
        """What is past its limit goes: cracks turn, bearings slide, the rest breaks. (did anything go, how many joints only cracked or slid)"""
        c = self.c; top = self._around(use, np.where(self.alive, cu, 0))     # the worst of its neighbourhood gives first
        br = self.alive & (cu >= 1) & (cu >= .6*top); near = top[c.jb]; jo = self.on & (use >= 1) & (use >= .6*near); ax = self._axis(gov); hg = jo & (why == 4) & ~self.hinge[np.arange(c.nj), ax]; sl = jo & (why == 2) & c.slides & ~self.slip; sd = jo & (why == 3) & c.bearing & ~self.slid; off = jo & ~hg & ~sl & ~sd
        for w in np.unique(cw[br]): self.take(br & (cw == w), {4: 'snaps: too long or too thin for its load'}.get(int(w), WHY[int(w)]), rnd)
        self.hinge[np.flatnonzero(hg), ax[hg]] = True; self.slip |= sl; self.slid |= sd          # a bearing that is pushed sideways slides: the deck must be held somewhere else
        if off.any(): self.on &= ~off; self.broke |= off
        ti = ti & self.alive
        if ti.any(): b = (c.basal | c.bearing & ~ti[c.ja]) & ti[c.jb] & self.on; self.on &= ~b; self.tilt[ti] = tl[ti]; self.tipped |= ti; slid = self.sliding[self.st] & ti & (not self.gusty); self.shoved |= slid; note += [f'{self.sname(q)} {"slides away" if self.sliding[q] and not self.gusty else "tips over"}' for q in np.unique(self.st[ti])[:4]]
        if over.any(): self.take(over, 'sways over under its own weight', rnd, lean=self._way(1))
        self.smashed[c.jb[off]] = True; q = off & ~c.earth; self.smashed[c.ja[q]] = True; self.smashed |= br
        if off.any(): note.append(f'{int(off.sum())} joints break ({", ".join(f"{int((why[off] == w).sum())} {WHY[w]}" for w in WHY if (why[off] == w).any())})')
        return bool(br.any() or off.any() or ti.any() or over.any()), int(hg.sum()+sl.sum()+sd.sum())

    def _rounds(self, rnd, dyn=False):
        c = self.c; start = rnd; self.gentle = getattr(self, 'gentle', {})
        while rnd < self.max_rounds+start:
            self.norest = {}; before = self.alive.copy(); n_h = 0; note = []; self._slump(rnd, note); self.cut(); r = self.reach(); lost = self.alive & ~r
            if lost.any(): self._name_lost(lost, rnd)
            self.cut()
            if not self.alive.any(): self._note(rnd, before, note); break
            if self.solver is not None and self.alive[self.idx].mean() < .5: self._drop_solver()
            self.ns, self.st = c.structures(self.on); self.solve(rnd); size = lambda x: np.linalg.norm(x[..., :3], axis=-1)+np.linalg.norm(x[..., 3:], axis=-1)*np.where(c.bkind == c.kid['cable'], 0, c.half.max(1)); m = size(self.u[0])
            for x in self.mix[self.nwind+1:]: m = np.maximum(m, size(np.einsum('c,cbk->bk', x, self.u)))                # or with the crowd all on one side
            sag = self.alive & (m > 1.0) & ~self.slack; free = sag; near = sag
            if sag.any():                                                    # in each loose cluster the worst go first; what they were tied to is looked at again without them
                j = np.flatnonzero(self.on & ~c.earth); q = j[sag[c.ja[j]] & sag[c.jb[j]]]; lab = connected_components(csr_matrix((np.ones(len(q)), (c.ja[q], c.jb[q])), (c.nb, c.nb)), False)[1]; peak = np.zeros(c.nb); np.maximum.at(peak, lab, np.where(sag, m, 0)); free = sag & (m > .1*peak[lab]); near = sag.copy()
                for _ in range(2): w = near.copy(); np.logical_or.at(w, c.ja[j], near[c.jb[j]]); np.logical_or.at(w, c.jb[j], near[c.ja[j]]); near = w
                near |= self._with(sag) & ~np.isin(self.st, np.unique(self.st[sag]))                    # other buildings wait: loose parts are gone before they can push a neighbour over
            use, why, gov, cu, cw, tip, tl = self.limits(dyn); over = self.alive & (self.rho >= .95) & ~free; ti = (tip >= 1)[self.st] & self.alive; seen = dict(use=use.copy(), why=why.copy(), cut=cu.copy(), cutwhy=cw.copy(), tip=np.where(self.alive, tip[self.st], 0), slides=self.sliding[self.st], rho=self.rho.copy(), sway=self.sway.copy(), Q=self.Q.copy(), W=self.W.copy(), u=self.u.copy(), alive=before, reach=r, st=self.st.copy())
            if rnd == start: self.first = seen
            self.last = seen
            if self._lean_on(free | over | ti): self._note(rnd, before, note+['something leans on its neighbour'], 0); rnd += 1; continue
            if free.any(): self.take(free, 'hardly held: sags or swings more than a metre', rnd, lean=self._way(0)); self.cut()
            if near.any(): use, cu, over, ti = np.where(near[c.jb] | (~c.earth & near[c.ja]), 0, use), np.where(near, 0, cu), over & ~self._with(near), ti & ~np.isin(self.st, np.unique(self.st[near]))       # nobody next to something loose is judged yet
            off = self._slides_off() & self.on; use[off] = 9; why[off] = 6; self.slid &= ~off; self.slip &= ~off; moved, n_h = self._give(rnd, use, why, gov, cu, cw, ti, tl[self.st], over, note); self.slip |= off & self.on
            if not moved and not n_h and (self.alive == before).all() and not note:
                self.gusts_asked_ = self.gusts_settled_ = 0; g = self.gusts() if self.look_at_gusts else None; self.gusts_last_ = (self.gusts_asked_, self.gusts_settled_); self.gusts_all_ += self.gusts_asked_; self.gusts_open_ += self.gusts_asked_-self.gusts_settled_      # the last look counts
                self.norest = {self.sname(q): [self._load(m) for m in np.flatnonzero((self.restless & (self.st == q)).any(1))] for q in np.unique(self.st[self.restless.any(0)])}      # of the last look only: what stood then is what stands now
                for q in self.stuck: self.norest.setdefault(self.sname(q), []).insert(0, 'weight alone')
                self.gusts_who_ |= set(self.norest)
                if g is None: self._note(rnd, before, note); break
                gu, gy, gq, gc, gw, gt, gl = g; z = gu > seen['use']; seen['use'][z], seen['why'][z] = gu[z], gy[z]; z = gc > seen['cut']; seen['cut'][z], seen['cutwhy'][z] = gc[z], gw[z]; seen['tip'][gt] = np.maximum(seen['tip'][gt], 1.01)
                if gt.any() and self._lean_on(gt): self._note(rnd, before, ['something leans on its neighbour in the wind'], 0); rnd += 1; continue
                self.gusty = True; moved, n_h = self._give(rnd, gu, gy, gq, gc, gw, gt, gl, np.zeros(c.nb, bool), note); self.gusty = False
                if not moved and not n_h: self._note(rnd, before, note); break
            self.cut(); new = np.flatnonzero(before & ~self.alive); self.Q0 = self.Q.copy(); self.Q0[:, :, 4:][:, self.hinge] = 0; self.hit[:] = 0
            if len(new) and self.debris: self.land(new)
            dyn = len(new) > 0 or bool(note); self._note(rnd, before, note, n_h); rnd += 1
        else: self.stopped = True; self.log('  stopped: still moving after the last round')
        for name, loads in self.norest.items(): self.log(f'  NO REST FOUND for {name}: its feet still change after {GUST_TRIES} tries ({"; ".join(loads[:3])}). Nothing was dropped for it, so this run is no verdict on it')
        self.sunk = {j: x for j, x in self.sunk.items() if self.alive[c.jb[j]]}      # what fell in the same round doesn't count
        if self.gusts_open_: self.log(f'  {self.gusts_open_} of {self.gusts_all_} gust sums on the way had no end ({", ".join(sorted(self.gusts_who_))}). Nothing fell because of those, but how many fell in all is not certain')
        if self.sunk: b, (deep, load) = max(self.sunk.items(), key=lambda x: x[1][0]); self.log(f'  SUNK: {len(self.sunk)} feet that had lifted end up inside what they stood on, worst {c.pieces[c.pc[c.jb[b]]]["id"]} by {1000*deep:.0f} mm ({load}). This run is no verdict')
        self.rounds = rnd; self.soak(); self._drop_solver(); return self

    def soak(self):
        r = self.reach(); lost = self.alive & ~r
        if lost.any(): self._name_lost(lost, self.rounds)

    def _name_lost(self, lost, rnd):
        c = self.c; j = np.flatnonzero(self.on & ~c.earth); j = j[lost[c.ja[j]] & lost[c.jb[j]]]; n, lab = connected_components(csr_matrix((np.ones(len(j)), (c.ja[j], c.jb[j])), (c.nb, c.nb)), False); i = np.flatnonzero(lost); size = np.zeros(n, int); ps = np.unique(np.stack([lab[i], c.pc[i]], 1), axis=0); size[:] = np.bincount(ps[:, 0], minlength=n); s = size[lab[i]]; first = rnd == 0
        tipped = self.tipped[i]; shoved = self.shoved[i]; self.take(i[tipped & ~shoved], 'tips over', rnd); self.take(i[tipped & shoved], 'slides away', rnd); rest = ~tipped
        self.take(i[rest & (s <= 1)], 'nothing under it' if first else 'lost what held it', rnd)
        for q in np.unique(s[rest & (s > 1)]): self.take(i[rest & (s == q)], f'{q} pieces that hold up only each other' if first else 'lost what held it', rnd)

    def _note(self, rnd, before, note, hinged=0):
        n = int((before & ~self.alive).sum()); self.history.append(dict(round=rnd, fell=n, hinged=hinged, note=note, on=self.on.copy(), standing=int(self.alive.sum())))
        if n or note or hinged: self.log(f'  round {rnd}: {n} blocks fall, {hinged} joints crack{"; " if note else ""}{"; ".join(note[:6])}')

    def sname(self, s, st=None):
        c = self.c; i = np.flatnonzero((self.st if st is None else st) == s)
        if not len(i): return '?'
        p = c.pieces[c.pc[i[0]]]; return p.get('group') or p['id']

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
        c = self.c; f = self.view; np_ = len(c.pieces); out = []; use = np.zeros(np_); why = np.full(np_, '', object)
        for v, name in ((f['cut'], f['cutwhy']), (np.where(f['slides'], 0, f['tip']), 'tipping over'), (np.where(f['slides'], f['tip'], 0), 'sliding away'), (f['sway'], 'swaying over under its own weight')):
            i = np.argsort(v); i = i[v[i] > use[c.pc[i]]]
            for b in i: use[c.pc[b]] = v[b]; why[c.pc[b]] = WHY.get(int(name[b]), '') if not isinstance(name, str) else name
        o = np.argsort(f['use']); o = o[f['use'][o] > 0]
        for side in (c.jb, c.ja):
            q = o if side is c.jb else o[~c.earth[o]]; pcs = c.pc[side[q]]; u = f['use'][q]; m = u > use[pcs]
            for p_, x, w, e in zip(pcs[m], u[m], f['why'][q][m], c.foot[q][m]):
                if x > use[p_]: use[p_] = x; why[p_] = 'pressure on the ground' if e and w == 1 else 'pressure under its edge' if e and w == 4 else 'joint '+WHY.get(int(w), '')
        fell = np.bincount(c.pc, self.fell >= 0, np_); tot = np.maximum(np.bincount(c.pc, minlength=np_), 1); reason = {}
        for b in np.flatnonzero((self.fell >= 0)):
            p_ = c.pc[b]
            if p_ not in reason or self.fell[b] < reason[p_][0]: reason[p_] = (int(self.fell[b]), self.why[b])
        foot = c.foot; press = np.zeros(np_); q = np.flatnonzero(foot); np.maximum.at(press, c.pc[c.jb[q]], f['Q'][0][q, 0]/c.area[q])
        for p_ in range(np_):
            if c.pieces[p_].get('hidden'): continue
            out.append(dict(id=c.pieces[p_]['id'], kind=c.pieces[p_]['kind'], load=round(float(use[p_])*100, 1), limit=why[p_], fell=round(float(fell[p_]/tot[p_]), 3), round=reason.get(p_, (None, ''))[0], reason=reason.get(p_, (None, ''))[1], ground_kpa=round(float(press[p_]), 0) if press[p_] else None))
        return out

    def odd(self):
        """Not breaking, but not something people build."""
        c = self.c; msg = []; f = self.view; Q = f['Q'][0]
        for p_, h in self.gentle.items(): msg.append((c.pieces[p_]['id'], f'loose ground with a bare face {h:.1f} m high: stands only as a slope of steps, with nothing on the edge'))
        for p_ in np.flatnonzero(c.needle & (c.kinds == 'ground')):
            if not c.pfirm[p_] and not c.pieces[p_].get('hidden'): msg.append((c.pieces[p_]['id'], 'rock more than twice as tall as it is wide: judged as a pillar. If it only stands for the hill, draw the hill or mark it "firm": true'))
        for p_, p in enumerate(c.pieces):
            k = p['kind']; S = c.psize[p_]; b = np.flatnonzero(c.pc == p_) if k in ('bridge', 'truss', 'beam', 'stair', 'slab') and len(c.pieces) < 20000 else []
            if len(b) and np.any(Q):
                j = np.flatnonzero(np.isin(c.jb, b) & c.outer | np.isin(c.ja, b) & c.outer & ~c.earth); ax = c.prot[p_][:, 0 if S[0] >= S[2] or 'from' in p else 2]; L = S[0] if S[0] >= S[2] or 'from' in p else S[2]; Fy = Q[j, 0]*c.jf[j, 0, 1]+Q[j, 1]*c.jf[j, 1, 1]+Q[j, 2]*c.jf[j, 2, 1]; Fy = np.where(np.isin(c.jb[j], b), Fy, -Fy); j = j[Fy > max(.05*Fy.max(initial=0), 1)]; at = (c.jp[j]-c.pcen[p_])@ax; h = .5*(np.abs(c.jf[j, 1]@ax)*c.w1[j]+np.abs(c.jf[j, 2]@ax)*c.w2[j]); lo, hi = np.sort(np.clip(at-h, -L/2, L/2)), np.sort(np.clip(at+h, -L/2, L/2)); m = p.get('mat', KIND[k]['mat']); mx, rt = SPAN.get((k, m), (15, 26)); d = S[1]
                if len(at):
                    span = max([a-b_ for a, b_ in zip(lo[1:], np.maximum.accumulate(hi)[:-1])] or [0]); over = max(lo[0]+L/2, L/2-hi[-1])
                    if span > mx or span/d > rt: msg.append((p['id'], f'{k} spans {span:.0f} m, {span/d:.0f} times its depth; people build up to {mx} m and {rt} times'))
                    if k in ('slab', 'beam') and over/d > 10 or over > 12: msg.append((p['id'], f'{k} hangs out {over:.1f} m, {over/d:.0f} times its depth; 7 to 10 times is usual'))
            if k == 'column' and S[1]/min(S[0], S[2]) > 30: msg.append((p['id'], f'column is {S[1]/min(S[0], S[2]):.0f} times as tall as it is thick; 30 is the most for a post that nothing steadies, 60 the limit'))
        for s in np.unique(c.st[c.bkind == c.kid['shell']]):
            i = np.flatnonzero((c.st == s)); lo, hi = (c.pos[i]-c.half[i]).min(0), (c.pos[i]+c.half[i]).max(0); H = hi[1]-lo[1]; w = min(hi[0]-lo[0], hi[2]-lo[2])
            if H/w > 10: msg.append((self.sname(s, c.st), f'tower is {H/w:.0f} times as tall as it is wide; over 10 is a pencil tower'))
        return msg

    @property
    def verdict(self):
        """False: the run found no answer for something that still stands, or a sum had not settled, so 0 fallen proves nothing."""
        return not self.stopped and not self.norest and not self.sunk and self.gusts_last_[0] == self.gusts_last_[1] and self.sq_open_ == 0

    def summary(self):
        c = self.c; body = ~c.held; n = int(body.sum()); down = int((self.fell[body] >= 0).sum()); vol = c.vol[body]; share = float(vol[self.fell[body] >= 0].sum()/max(vol.sum(), 1e-9)); f = self.view; hard = np.concatenate([f['use'], f['cut'], f['tip'], f['sway'], [0]])
        return dict(name=c.name, pieces=len(c.pieces), blocks=c.nb, joints=c.nj, fell=down, ground_lost=int(self.lost_ground.sum()), blown=int(self.blown.sum()), of=n, share=share, rounds=self.rounds, broke=int(self.broke.sum()), hardest=float(hard.max()), cracked=int((self.hinge.any(1) & self.on & (c.jt == 0)).sum()), slipped=int((self.slip | self.slid).sum()), stopped=self.stopped, norest=len(self.norest), skids=int(self.skids.any(0).sum()), sunk=len(self.sunk), gusts=self.gusts_all_, gusts_open=self.gusts_open_, squeeze=(int(self.sq_most_), int(self.sq_open_)), repeatable=EARLY, verdict=self.verdict)


def load(path):
    with open(path) as f: return json.load(f)


def near_miss(city, run, reach=1.0):
    """Pieces that fell for want of a joint, and how far they were from the nearest piece: usually a drawing slip."""
    c = city; lost = np.unique(c.pc[(run.fell == 0) & ~c.held]); out = {}
    if not len(lost) or len(lost) > 5000: return out
    e = np.einsum('nkm,nm->nk', np.abs(c.rot), c.half); lo, hi = c.pos-e, c.pos+e
    for p in lost[:400]:
        b = np.flatnonzero(c.pc == p); l, h = lo[b].min(0), hi[b].max(0); o = np.flatnonzero(c.pc != p); d = np.maximum(np.maximum(lo[o]-h, l-hi[o]), 0); g = np.linalg.norm(d, axis=1); i = g.argmin()
        if GAP < g[i] <= reach: out[c.pieces[p]['id']] = (c.pieces[c.pc[o[i]]]['id'], round(float(g[i]), 2))
    return out
