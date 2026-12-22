"""Who leans on rock that is not there? The plan's collapse test is given blocks of solid rock to stand things on and bolt them to.
This holds every such block against the land that is drawn. A piece whose block has no land in it passed that test on nothing.

It asks the designers' own bridge (teststand.py in the built folder) for the blocks, reads the drawn land, and changes nothing.
Where a side of a piece touches a block, the land must be there, as high as that, within 1.5 m into the rock. Under a foot it must
come within 1 m. (The land is drawn on a grid of 2 m, so a cliff's face can be that far out.)"""
import collections, contextlib, functools, io, math, os, sys
import numpy as np
AIR = -1e8                                                                    # no land at all here

def axes(yaw): a = math.radians(yaw); return np.array([math.cos(a), -math.sin(a)]), np.array([math.sin(a), math.cos(a)])
def box_of(p):
    """middle, half sizes, yaw: also of a beam given by its two ends"""
    if 'mid' in p: return np.array(p['mid'], float), np.array(p['size'], float)/2, float(p.get('yaw', 0))
    if 'from' not in p: return None
    a, b = np.array(p['from'], float), np.array(p['to'], float); w, h = p['size'][0], p['size'][-1]; d = b - a; l = math.hypot(d[0], d[2]); rise = float(p.get('rise', 0))
    y0, y1 = min(a[1], b[1]) - h, max(a[1], b[1]) + rise; return np.array([(a[0]+b[0])/2, (y0+y1)/2, (a[2]+b[2])/2]), np.array([max(l, w)/2, (y1-y0)/2, w/2]), math.degrees(math.atan2(-d[2], d[0])) if l > .01 else 0.
def skin(c, h, yaw):
    """points about 1 m apart on every side but the top: place, the way out, the area each stands for"""
    U, V = axes(yaw); o = []; n = lambda s: max(2, min(12, int(round(2*s)))); g = lambda s: ((np.arange(n(s)) + .5)/n(s)*2 - 1)*s
    for ax, s in ((0, 1), (0, -1), (2, 1), (2, -1), (1, -1)):
        i, j = [k for k in (0, 1, 2) if k != ax]; A, B = np.meshgrid(g(h[i]), g(h[j])); L = np.zeros((A.size, 3)); L[:, i], L[:, j], L[:, ax] = A.ravel(), B.ravel(), s*h[ax]
        N = np.zeros(3); N[ax] = s; world = lambda L: np.stack([L[..., 0]*U[0] + L[..., 2]*V[0], L[..., 1], L[..., 0]*U[1] + L[..., 2]*V[1]], -1)
        o.append((world(L) + c, np.repeat(world(N)[None], len(L), 0), np.full(len(L), 4*h[i]*h[j]/len(L))))
    return tuple(np.concatenate([q[k] for q in o]) for k in range(3))

def look(folder, land_at):
    os.environ.setdefault('COLLAPSE', os.path.normpath(os.path.dirname(os.path.abspath(__file__)) + '/../../../docs/research/v2-for-real/big/tools/collapse')); here = os.getcwd(); os.chdir(folder); argv, sys.argv = sys.argv, ['teststand.py']; path = list(sys.path); sys.path[:0] = [folder, folder + '/proof/tester2']; notes = []
    try:
        with contextlib.redirect_stdout(io.StringIO()) as said:
            import teststand as T
            d, _ = T.export(T.PC, 'all')
            try:
                if os.path.exists('mytest.py'): import mytest; mytest.bolts(T.PC, d); mytest.beachrock(T.PC, d)      # the upper city's own bolts
            except Exception as e: notes.append(f'the upper city\'s bolts could not be read ({type(e).__name__}: {str(e)[:80]}): not looked at')
        notes += [l.strip() for l in said.getvalue().splitlines() if 'NO ROCK TO BOLT' in l]
    finally: os.chdir(here); sys.argv = argv; sys.path[:] = path
    return judge(d, land_at, {q['id']: q.get('own', '') for q in T.PC}, notes)

def judge(d, land_at, own=None, notes=None):
    own = own or {}; at = functools.lru_cache(None)(lambda i, j: max(land_at(i/2, j/2), AIR)); high = lambda x, z: at(round(x*2), round(z*2))
    rock = [p for p in d['pieces'] if p['kind'] == 'ground']; things = [p for p in d['pieces'] if p['kind'] != 'ground']; R = [box_of(p) for p in rock]; S = 12.; grid = collections.defaultdict(list)
    for i, (c, h, yaw) in enumerate(R):
        r = math.hypot(h[0], h[2])
        for x in range(math.floor((c[0]-r)/S), math.floor((c[0]+r)/S) + 1):
            for z in range(math.floor((c[2]-r)/S), math.floor((c[2]+r)/S) + 1): grid[(x, z)].append(i)
    free = {frozenset((j['a'], j['b'])) for j in d['joints'] if j['type'] == 'none'}; out = []; claimed = collections.defaultdict(float); real = collections.defaultdict(float)
    for p in things:
        b = box_of(p)
        if b is None: continue
        c, h, yaw = b; r = math.hypot(h[0], h[2]) + .2; near = {i for x in range(math.floor((c[0]-r)/S), math.floor((c[0]+r)/S) + 1) for z in range(math.floor((c[2]-r)/S), math.floor((c[2]+r)/S) + 1) for i in grid.get((x, z), ())}; pts = None; best = {}
        for i in near:
            g = rock[i]; n = g['id']
            if frozenset((p['id'], n)) in free or n.startswith('rock:') and n.split(':')[1] not in (p['id'], p['id'].rsplit('.jamb', 1)[0]): continue
            if pts is None: pts = skin(c, h, yaw)
            gc, gh, gy = R[i]; U, V = axes(gy); q = pts[0] + pts[1]*.2 - gc; hit = (abs(q[:, 0]*U[0] + q[:, 2]*U[1]) < gh[0]) & (abs(q[:, 1]) < gh[1]) & (abs(q[:, 0]*V[0] + q[:, 2]*V[1]) < gh[2])
            for k in np.flatnonzero(hit):
                if k not in best:
                    P, N = pts[0][k], pts[1][k]; best[k] = high(P[0], P[2]) >= P[1] - 1 if N[1] < -.5 else any(high(P[0] + N[0]*e, P[2] + N[2]*e) >= P[1] for e in (0, .5, 1, 1.5))
                claimed[i] += pts[2][k]; real[i] += pts[2][k]*best[k]
        if best:
            al = sum(pts[2][k] for k in best); ok = sum(pts[2][k] for k, v in best.items() if v)
            if ok < .5*al:
                bad = [pts[0][k] for k, v in best.items() if not v]; m = np.mean(bad, 0); y = high(m[0], m[2]); say = f'{al:.1f} m2 of rock is taken to hold it, {ok:.1f} m2 is drawn' + (f'; the land here is {m[1]-y:.1f} m lower' if y > AIR and m[1] > y else '; there is no land here at all' if y <= AIR else '')
                out.append(dict(id=p['id'], own=own.get(p['id'], ''), at=[round(float(v), 1) for v in m], claims=round(al, 1), real=round(ok, 1), say=say))
    out.sort(key=lambda o: o['real'] - o['claims']); used = [i for i in claimed]; empty = [i for i in used if real[i] < .05*claimed[i]]
    kinds = lambda L: dict(collections.Counter(rock[i]['id'].split(':')[0].split('.')[0] for i in L))
    return dict(pieces=out, blocks=len(used), empty=len(empty), kinds=kinds(used), emptyKinds=kinds(empty), emptyNames=[rock[i]['id'] for i in empty], looked=len(things), notes=notes or [])
