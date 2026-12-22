"""The planned city as triangles, for the air check, before any of it reaches the game.

    node tools/air.mjs --plan <a folder>     a city built there, such as the joined one: it holds pieces.json and prims.npy
    node tools/air.mjs --plan city           one designer's part, built in a copy (also: upper, under)

It takes the pieces that are meant to carry (pieces.json), each in the shape look.c draws it, and the land as it is drawn
(prims.npy). People, pipes, goods and signs are left out: there are a million of them, and none holds anything up. What a piece
says it stands on is not passed on. A folder that is already built is read where it lies; the designers' files are never written to.

Writes into the folder it is given, some 30 MB: tri.bin (nine float32 a triangle, the land first), row.bin (which piece each
came from), plan.json (how many are land, the open places, names and owners, which the check never sees, only the person who
reads it, and what each is made of where the plan says so: tm or strong) and lean.json (lean.py)."""
import collections, glob, hashlib, json, math, os, pickle, shutil, subprocess, sys, tempfile, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.normpath(HERE + '/../../../docs/research/v2-for-real/big/tools')
PARTS = dict(city='band', upper='band,upper', under='band,under')        # what city.py is asked for in each folder

def sources(part): return sorted(f for p in ('*.py', '*.txt', '*.json') for f in glob.glob(f'{TOOLS}/{part}/{p}') if os.path.basename(f) not in ('pieces.json', 'fixed.json', 'res.json'))
def stamp(files): return hashlib.sha1(b''.join(os.path.basename(f).encode() + open(f, 'rb').read() for f in files)).hexdigest()[:8]
def build(part, tmp):
    """a copy of one designer's folder as it is saved now, built. Copied again if a file was saved meanwhile"""
    to = f'{tmp}/{part}'
    for _ in range(5):
        shutil.rmtree(to, ignore_errors=True); os.makedirs(to); F = sources(part); s = stamp(F)
        for f in F: shutil.copy2(f, to)
        if stamp(sources(part)) == s == stamp(sorted(f'{to}/{os.path.basename(f)}' for f in F)): break
        time.sleep(2)
    else: sys.exit(f'{part} kept being saved while it was copied: try again')
    if os.path.isdir(f'{TOOLS}/{part}/proof'): shutil.copytree(f'{TOOLS}/{part}/proof', to + '/proof', ignore=shutil.ignore_patterns('out', '*.jpg', '*.png', '*.bin'))
    open(tmp + '/.city-root', 'w').close(); env = dict(os.environ, PYTHONDONTWRITEBYTECODE='1', CITY=PARTS[part])
    for cmd in (['join.py'] if part == 'upper' else []), ['scene.py']:
        if not cmd: continue
        p = subprocess.run([sys.executable, *cmd], cwd=to, env=env, capture_output=True, text=True)
        if p.returncode: sys.exit(f'{part} does not build:\n{p.stdout[-800:]}{p.stderr[-3000:]}')
    return to, s

# ---------------------------------------------------------------- shapes, as look.c draws them. Every corner is shared, so that a thing is one closed piece
BOX = np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]], float)
FACE = np.array([[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]])
def turned(local, r):
    """points round their own middle to the world: local (n,k,3), rows r (n,22)"""
    c, s = r[:, 7, None], r[:, 8, None]; x, y, z = local[..., 0], local[..., 1], local[..., 2]
    return np.stack([r[:, 1, None] + x*c + z*s, r[:, 2, None] + y, r[:, 3, None] - x*s + z*c], -1)
def boxes(r): return turned(BOX[None] * r[:, None, 4:7], r)[:, FACE].reshape(-1, 3, 3), np.repeat(np.arange(len(r)), 12)
def sides(r, least=6): return int(min(96, max(least, math.ceil(math.pi / math.acos(max(-1, 1 - .005 / max(r, .006)))))))
def hung(a, b, deep, wide):
    """the same under a line that is the middle of its top face"""
    a, b = np.array(a, float), np.array(b, float); d = (b - a)/np.linalg.norm(b - a); up = np.array([0, 1., 0]) - d*d[1]; n = np.linalg.norm(up); up = up/n if n > 1e-6 else up*0
    return beam(a - up*deep/2, b - up*deep/2, deep, wide)
def pipe(q):
    a, b, r = q[1:4], q[4:7], q[7]; d = b - a; l = np.linalg.norm(d)
    if l < 1e-6 or r <= 0: return None
    d = d / l; u = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); n = sides(r)
    w = 2*math.pi*np.arange(n)/n; ring = r*(np.cos(w)[:, None]*u + np.sin(w)[:, None]*v); A, B = a + ring, b + ring; j = (np.arange(n) + 1) % n
    return np.concatenate([np.stack([A, A[j], B[j]], 1), np.stack([A, B[j], B], 1), np.stack([np.broadcast_to(a, A.shape), A[j], A], 1), np.stack([np.broadcast_to(b, B.shape), B, B[j]], 1)])
def beam(a, b, deep, wide):
    """a straight length from a to b, its depth square to it in the upright plane"""
    a, b = np.array(a, float), np.array(b, float); d = b - a; l = np.linalg.norm(d); d = d/l; w = np.cross(d, [0, 1, 0]); n = np.linalg.norm(w); w = w/n if n > 1e-6 else np.array([0, 0, 1.]); u = np.cross(w, d)
    return ((a + b)/2 + BOX[:, :1]*d*l/2 + BOX[:, 1:2]*u*deep/2 + BOX[:, 2:]*w*wide/2)[FACE]
def panel(q):
    """a wall with an arched opening through it: half width a, springing at sp, rising ri, shifted by of, on a sill si"""
    W, H, D = q[4], 2*q[5], q[6]; a, sp, ri, of, si = q[16:21]; x0, x1 = max(-W, of - a), min(W, of + a); si = min(max(si, 0), H)
    if a <= 0 or x1 <= x0 or min(W, H, D) <= 0: return None
    n = 12; X = [float(x0 + (x1 - x0)*(1 - math.cos(math.pi*i/n))/2) for i in range(n + 1)]; cells = []
    top = [float(min(H, max(si, sp + ri*math.sqrt(max(0, 1 - ((x - of)/a)**2))))) for x in X]; W, H, si = float(W), float(H), float(si)
    def cell(*p):
        p = [v for i, v in enumerate(p) if v != p[i-1]]
        if len(p) > 2: cells.append(p)
    for u, v, e in ((-W, X[0], 0), (X[n], W, n)):                              # the two jambs, cut where the wall over the opening meets them
        ys = sorted({0., si, top[e], H})
        if v - u > 1e-6:
            for y, z in zip(ys, ys[1:]): cell((u, y), (v, y), (v, z), (u, z))
    for i in range(n):
        u, v = X[i], X[i+1]
        if si > 1e-3: cell((u, 0.), (v, 0.), (v, si), (u, si))
        if min(top[i], top[i+1]) < H - 1e-6: cell((u, top[i]), (v, top[i+1]), (v, H), (u, H))
    edge = set(); P3 = lambda p, s: (p[0], p[1] - q[5], s*D); o = []
    for p in cells:
        for i in range(1, len(p) - 1): o += [(P3(p[0], 1), P3(p[i], 1), P3(p[i+1], 1)), (P3(p[0], -1), P3(p[i+1], -1), P3(p[i], -1))]
        for i in range(len(p)): edge.add((p[i-1], p[i]))
    for u, v in edge:
        if (v, u) not in edge: o += [(P3(u, 1), P3(u, -1), P3(v, -1)), (P3(u, 1), P3(v, -1), P3(v, 1))]
    return turned(np.array(o, float).reshape(1, -1, 3), q[None])[0].reshape(-1, 3, 3) if o else None

def pierced(tri, holes):
    """the land's skin with the openings cut out of it: x y z, half sizes, cos, sin"""
    for h in np.asarray(holes, float):
        c, s = h[6], h[7]; L = np.stack([(tri[..., 0]-h[0])*c - (tri[..., 2]-h[2])*s, tri[..., 1]-h[1], (tri[..., 0]-h[0])*s + (tri[..., 2]-h[2])*c], -1)
        hit = np.all((L.min(1) < h[3:6]) & (L.max(1) > -h[3:6]), 1); out = [tri[~hit]]
        for t, l in zip(tri[hit], L[hit]):
            poly = [np.append(l[i], t[i]) for i in range(3)]                    # each corner: its place in the opening, then in the world
            for k, sg in ((k, sg) for k in range(3) for sg in (1, -1)):
                keep, rest = [], []
                for i in range(len(poly)):
                    p, q = poly[i-1], poly[i]; dp, dq = sg*p[k] - h[3+k], sg*q[k] - h[3+k]
                    if dp*dq < 0: m = p + (q - p)*dp/(dp - dq); keep.append(m); rest.append(m)
                    (keep if dq <= 0 else rest).append(q)
                out += [np.array([[rest[0][3:], rest[i][3:], rest[i+1][3:]]]) for i in range(1, len(rest) - 1)]
                poly = keep
                if len(poly) < 3: break
        tri = np.concatenate(out)
    return tri

def things(P):
    """(triangles, the piece each came from, how many had no size), each piece as rows() in scene.py hands it to the renderer"""
    tri, row, none, odd = [], [], 0, set()
    for i, q in enumerate(P):
        s, y = q['size'], math.radians(q['yaw']); r = np.array([0, *q['c'], *[v/2 for v in s], math.cos(y), math.sin(y), *[0]*7, *[float(v) for v in (*(q.get('arch') or ()), 0, 0, 0, 0, 0, 0)][:6]], float); t = None
        if not np.isfinite(r).all() or min(s) <= 0: none += 1; continue
        # a strut that leans: its middle and size only say where, and how it lies is in `raw`
        slant = next((w for w in q.get('raw') or () if 'from' in w), None) if q['kind'] == 'raker' else None
        if slant and slant['kind'] == 'truss': t = hung(slant['from'], slant['to'], slant['size'][1], slant['size'][0])
        elif slant and slant['kind'] == 'beam': t = pipe(np.array([2, *slant['from'], *slant['to'], min(slant['size'])/2], float))
        elif slant: odd.add(slant['kind'])
        elif q['kind'] == 'flight' and q.get('truss') and q.get('ends3'): t = hung(*q['ends3'], s[1], s[2])    # (stairs and their rails, which stairs.py draws)
        if t is None and q.get('ends3'): a, b = q['ends3']; t = pipe(np.array([2, *a, *b, s[1]/2], float))
        elif t is None and q.get('seg'): a, b, deep, wide = q['seg']; t = beam(a, b, deep, wide)
        elif t is None and q.get('arch') and q['kind'] != 'x' and not q.get('truss'): t = panel(r)
        if t is None: t = boxes(r[None])[0]                                    # (a truss is as deep as it is drawn, and solid here)
        tri.append(np.asarray(t, np.float32)); row.append(np.full(len(t), i, np.int32))
    if odd: print(f'pieces that lean in a way not known here ({", ".join(sorted(odd))}): taken as level boxes, so do not believe what is said of them')
    return np.concatenate(tri), np.concatenate(row), none
def ground(prims, holes, tri):
    """the land as it is drawn: a grid of 2 m over the city, then coarse hills outside it"""
    a = np.asarray(prims[(prims[:, 0] == 5) & (prims[:, 9] == 5)], float); g = a; land = np.stack([g[:, 1:4], g[:, 1:4] + g[:, 4:7], g[:, 1:4] + np.stack([g[:, 7], g[:, 8], g[:, 16]], 1)], 1)
    # the hills run in under the edge of the fine grid. Kept: what lies past that edge, as far as the city goes
    fine = np.abs(np.stack([g[:, 4], g[:, 7], g[:, 6], g[:, 16]])).max(0) < 4; hills = land[~fine]; land = land[fine]
    if len(land) and len(hills):
        lo, hi = land.min((0, 1)), land.max((0, 1)); far = np.concatenate([tri.reshape(-1, 3), land.reshape(-1, 3)])[:, [0, 2]]; a0, a1 = far.min(0) - 6, far.max(0) + 6
        hills = hills[(hills[..., 0].max(1) > a0[0]) & (hills[..., 0].min(1) < a1[0]) & (hills[..., 2].max(1) > a0[1]) & (hills[..., 2].min(1) < a1[1])]
        m, h = (lo + hi)/2, (hi - lo)/2; hills = pierced(hills, [[m[0], 0, m[2], h[0], 1e5, h[2], 1, 0]])
        # the two do not meet: along the edge stands a face of rock, from the lower of them to the higher, or the air would be let in under the hills
        face = []; hill = heights(hills); past = lambda p, k, e: [p[0], hill(*(p[[0, 2]] + np.sign(e)*.01*np.array([k == 0, k == 2]))), p[2]]
        for k, e in ((0, lo[0]), (0, hi[0]), (2, lo[2]), (2, hi[2])):
            on = np.abs(land[..., k] - e) < .01
            for t, o in zip(land[on.sum(1) == 2], on[on.sum(1) == 2]): a, b = t[o]; c, d = past(a, k, e), past(b, k, e); face += [[a, b, c], [b, d, c]] if min(c[1], d[1]) > -1e8 else []
        land = np.concatenate([land, hills, np.array(face).reshape(-1, 3, 3)])
    return pierced(land, holes).astype(np.float32)

def heights(land):
    """the drawn land from above: a function of x, z giving its height, or -inf"""
    D = 2.; cell = collections.defaultdict(list); lo, hi = np.floor(land.min(1)[:, [0, 2]]/D).astype(int), np.floor(land.max(1)[:, [0, 2]]/D).astype(int)
    for t in range(len(land)):
        for i in range(lo[t, 0], hi[t, 0] + 1):
            for j in range(lo[t, 1], hi[t, 1] + 1): cell[(i, j)].append(t)
    def at(x, z):
        best = -math.inf
        for t in cell.get((math.floor(x/D), math.floor(z/D)), ()):
            a, b, c = land[t].astype(float); d = (b[0]-a[0])*(c[2]-a[2]) - (c[0]-a[0])*(b[2]-a[2])
            if abs(d) < 1e-9: continue
            u = ((x-a[0])*(c[2]-a[2]) - (c[0]-a[0])*(z-a[2]))/d; v = ((b[0]-a[0])*(z-a[2]) - (x-a[0])*(b[2]-a[2]))/d
            if u >= -1e-6 and v >= -1e-6 and u + v <= 1 + 1e-6: best = max(best, a[1] + u*(b[1]-a[1]) + v*(c[1]-a[1]))
        return best
    return at

def places(folder, at):
    """where he starts and can come from: the start square, the lowest street, and the four ways out, all at 0 m (SKELETON.md)"""
    # (in the open: no rock within 4 m, or the air would be let in behind the cliff's face)
    clear = lambda x, z, y: all(at(x + a, z + b) < y for a in (-4, 0, 4) for b in (-4, 0, 4))
    want = [('the start', -9.1, .9, 75.6), ('the way out north, over the dam', 0, 1, -240), ('the way out south, along the ridge', 0, 1, 246), *((n, next((x for x in range(e, 0, 1 if e < 0 else -1) if clear(x, -55, .8)), e), 1, -55) for n, e in (('the west gate', -179), ('the east gate', 177)))]
    W = json.load(open(folder + '/walk.json')) if os.path.exists(folder + '/walk.json') else pickle.load(open(folder + '/walk.pkl', 'rb')) if os.path.exists(folder + '/walk.pkl') else []
    for w in sorted(W, key=lambda w: w[1]):                                   # the lowest floor anybody walks on that is not in the rock
        x, y, z = map(float, w[:3])
        if clear(x, z, y + .5): want.append((f'the lowest street ({w[7]})', x, y + 1, z)); break
    return [dict(name=n, at=[x, y, z], buried=not clear(x, z, y)) for n, x, y, z in want]

def caves(folder, holes):
    """the rooms cut in the rock: the openings, and the rooms behind them (voids.npy: x0 x1 y0 y1 z0 z1). A room that is only the
    upright box round a turned opening is left out: its corners are rock"""
    out = [[float(v) for v in h] for h in holes]; f = folder + '/voids.npy'
    for v in np.load(f).astype(float) if os.path.exists(f) else []:
        m, h = (v[[0, 2, 4]] + v[[1, 3, 5]])/2, (v[[1, 3, 5]] - v[[0, 2, 4]])/2
        if any(np.abs(m - o[:3]).max() < .1 and abs(h[1] - o[4]) < .1 and max(abs(abs(o[6])*o[3] + abs(o[7])*o[5] - h[0]), abs(abs(o[7])*o[3] + abs(o[6])*o[5] - h[2])) < .5 for o in out[:len(holes)]): continue
        out.append([*m, *h, 1., 0.])
    return out
def export(folder, out, version):
    prims = np.load(folder + '/prims.npy', mmap_mode='r'); holes = np.load(folder + '/holes.npy') if os.path.exists(folder + '/holes.npy') else np.zeros((0, 8))
    with open(folder + '/pieces.json') as f: P = json.load(f)
    tri, row, none = things(P); land = ground(prims, holes, tri); at = heights(land); os.makedirs(out, exist_ok=True)
    with open(out + '/tri.bin', 'wb') as f: f.write(land.tobytes()); f.write(tri.tobytes())
    row.tofile(out + '/row.bin')
    with open(out + '/plan.json', 'w') as f: json.dump(dict(version=version, land=len(land), none=none, open=places(folder, at), caves=caves(folder, holes), names=[q['id'] for q in P], own=[q.get('own', '') for q in P], made=[q['strong'] if q.get('strong') and (q['kind'] == 'shell' or q['strong'] == 'steel') else q.get('tm') or q.get('strong') for q in P]), f)
    return land, tri, at

if __name__ == '__main__':
    what, out = sys.argv[1], os.path.abspath(sys.argv[2]); tmp = None
    if os.path.exists(what + '/prims.npy'):
        v = json.load(open(what + '/../versions.json')).get('id', '') if os.path.exists(what + '/../versions.json') else ''; folder = os.path.abspath(what)
    elif what in PARTS: tmp = tempfile.TemporaryDirectory(); folder, v = build(what, tmp.name)
    else: sys.exit(f'{what}: not one of {", ".join(PARTS)}, nor a folder with a built city in it (pieces.json and prims.npy)')
    t = time.time(); land, tri, at = export(folder, out, v); print(f'{what} {v}: {len(land)} triangles of land, {len(tri)} of city, {time.time()-t:.0f} s')
    try:
        sys.path.insert(0, HERE); import lean
        said = lean.look(folder, at)
        with open(out + '/lean.json', 'w') as f: json.dump(said, f)
    except (Exception, SystemExit) as e: print(f'which pieces lean on rock that is not there: NOT LOOKED AT ({type(e).__name__}: {str(e)[:200]})')
    if tmp: tmp.cleanup()
