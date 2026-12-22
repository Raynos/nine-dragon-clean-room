"""Run two testers on the same cities and show every case where they differ: which pieces, which blocks, and by how much.

python both.py [set ...] [--with stand|fast] [--city FOLDER] [--limit SECONDS] [-v]
  sets: fooled (the reviewer's cities), sweep (the same drawn other ways), cases (this folder's own 66), city (real parts, made by cityparts.py), own (five sums by hand), rings (a round tower), loose (joints that slide), legs (two leaning legs that push apart), ledge (feet that lift and come down), rows (houses on legs), cast (walls cast together), feet (many separate feet in a storm)
  --with stand   the old C++ program, judged piece by piece
  --with fast    fastcore.py, judged block by block (the default when it is there)
The repaired tester in ../collapse is always the one to agree with. "kinder" means that something stands here that falls there. That must never happen. Exit 1 if anything differs.
A case is torn if core.py gives several answers when its figures change by a trillionth. It is not the same, and it is said on which side the fast tester is. On the kinder side it passes only if the fast tester itself says that its run is no answer; otherwise it counts as kinder.
A "tie" is a city where the same blocks fall, only in another round, and where the repaired tester itself gives more than one order in 40 runs: it counts as the same.
When fooled, sweep, cases, own, rings, loose, legs, ledge, rows, cast and feet all come out the same, the fingerprint of core.py, fast.c, keep.c and fastcore.py goes into passed.json. Without it fastcore.py says NOT COMPARED on every answer."""
import collections, copy, glob, json, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.dont_write_bytecode = True
sys.path.insert(0, HERE); sys.path.insert(0, ROOT+'/collapse')
os.environ['VECLIB_MAXIMUM_THREADS'] = '1'      # with more, Apple's solver under core.py gives other last digits each time, and a foot can hang on them. THREADS does not bind it
import numpy as np
os.environ['FASTCORE_COMPARING'] = '1'
import core, fastcore
AT_START = fastcore.prints()      # of the files as they were read, not as they are when all is done
TRUE = fastcore.hilly(core)      # the repaired tester with the word "hill", as teststand.py uses it
quiet = lambda *a: None


# ------------------------------------------------------------------ the cities: (set, name, city, blast)
def fooled_():
    import fooled
    for q in fooled.CASES:
        for twin in (False, True) if q['twin'] else (False,): yield q['name']+(' (twin)' if twin else ''), q['f'](int(twin)).d, dict(q['run'])


def sweep_():
    """sweep.py runs each city as it makes it. Here it only hands it over."""
    import sweep
    sweep.go = lambda b, **k: (copy.deepcopy(b.d), k)
    for n, f in sweep.S.items():
        for what, want, (d, k) in f(): yield f'{n}: {what}', d, k


def cases_():
    L = json.load(open(HERE+'/in/list.json'))
    for n, q in L.items():
        f = f'{HERE}/in/{n}.json'
        if os.path.exists(f): yield n, core.load(f), dict(blast=tuple(q['blast'])) if q['blast'] else {}


def city_(folder):
    for f in sorted(glob.glob(folder+'/*.json'), key=os.path.getsize): yield os.path.basename(f)[:-5], core.load(f), {}


def own_():
    import own
    for n, d, k in own.cities(): yield n, d, k


def rings_():
    """The tapering tower of test_collapse.py: a round wall of straight pieces that overlap at every corner, with walls let into it. Without wind, in wind, and with a load on top under which it falls."""
    import fooled
    def ring(b, tag, r0, r1, y0, H, n=24, edge=False, wd=None, kind='wall', **k):
        for i in range(n):
            a = 2*np.pi*(i+(0 if edge else .5))/n; rm = (r0+r1)/2; b.add(kind, f'{tag}{i}', foot=(np.cos(a)*rm, y0, np.sin(a)*rm), size=(wd or 2*r1*np.tan(np.pi/n)*1.002, H, r1-r0), yaw=90-np.degrees(a), group='t', **k)
    for ft in (1., 2., 3.):
        for wind, top in ((0, 0), (1, 0), (0, 4e4), (1, 4e4)):
            b = fooled.flat('tapering tower', wind=wind); ring(b, 'raft', 24, 43, 0, 3, kind='foundation'); [ring(b, f'out{q}', 35, 35+t, 3+20*q, 20) for q, t in enumerate((5, 4, 3))]; e = 35/np.cos(np.pi/24)+.3; ring(b, 'fin', e-9, e, 3, 60, edge=True, wd=ft)
            if top: ring(b, 'top', 33, 39, 63, 2, weight=top)
            yield f'walls {ft:g} m thick, wind {wind}, load on top {top:g}', b.d, {}


def loose_():
    """Seven small cities in which joints turn, slide and give way lengthways, a shelter is lost, fill is loaded later. Each shows faults in what is kept between rounds that no other set shows: planted.py."""
    for q in json.load(open(HERE+'/loose.json')): yield q['name'], q['city'], {k: tuple(tuple(x) if isinstance(x, list) else x for x in v) if isinstance(v, list) else v for k, v in q['run'].items()}


def legs_():
    """Two leaning legs whose feet push apart under weight alone: loose, tied, bolted to the rock, and "fixed" to soil, which holds no better than loose. The frame is that of test_collapse.py, read as in feet_()."""
    import fooled
    src = open(ROOT+'/collapse/test_collapse.py').read(); a = src.index('def frame(x, t, top, how):'); space = dict(np=np, fooled=fooled); exec(src[a:src.index('\nfor t, top', a)], space)
    for x in (9, 12, 14, 16):
        for t in (1.3, 1.6, 2.2):
            for top in (4, 9, 14):
                for how in ('loose', 'tied', 'bolted', 'soil'):
                    for wind in (0, 1):
                        b = space['frame'](x, t, top, 'loose' if how == 'soil' else how); d = b.d; d['wind'] = wind
                        if how == 'soil':
                            f = fooled.flat('soil', wind=wind); f.rock(0, 0, 60, 60, 2, 'top', mat='soil'); up = lambda p: [p[0], p[1]+2, p[2]]
                            for p in d['pieces']:
                                if p['kind'] != 'ground': p.update({k: up(p[k]) for k in ('foot', 'from', 'to') if k in p}); f.d['pieces'].append(p)
                            for i in (-1, 1): f.join('top', f'pad{i}', 'fixed')
                            d = f.d
                        yield f'legs {x} m out, {t} m thick, {top} m of weight, {how}, wind {wind}', d, {}


def ledge_():
    """Boxes with a weight on a ledge to one side. Under weight their far feet lift, a storm presses them down again. By themselves, and two on one floor or side by side, where a seam between two buildings does the same."""
    import fooled
    def box(b, x, w, tag, base=0):
        for i in (-5, 0): b.add('foundation', f'{tag}pad{i}', foot=(x+i, base, 0), size=(2, 2, 10), group=tag, cell=99)
        b.add('foundation', f'{tag}deck', foot=(x-3.5, base+2, 0), size=(21, 5, 10), group=tag, cell=99); b.add('shell', f'{tag}box', foot=(x+1, base+7, 0), size=(12, 30, 10), group=tag, cell=99, mat='steel'); b.add('foundation', f'{tag}load', foot=(x-11, base+7, 0), size=(4, 4, 10), group=tag, cell=99, weight=w, gust=(0, 0))
    for how in ('alone', 'on one floor', 'side by side'):
        for w in (40, 95, 105, 115, 120, 125, 130, 180):
            for wind in (0, .8, 1, 1.2, 1.5, 2):
                b = fooled.flat('a box with a weight on a ledge', wind=wind)
                if how == 'on one floor': b.add('foundation', 'floor', foot=(10, 0, 0), size=(60, 3, 14), group='floor', cell=6)
                box(b, 0, w, 'g', 3 if how == 'on one floor' else 0)
                if how != 'alone': box(b, 21 if how == 'side by side' else 26, w*.8, 'h', 3 if how == 'on one floor' else 0)
                yield f'{how}, {w} on the ledge, wind {wind}', b.d, {}


def rows_():
    """Sixty rows of houses on eight legs each, thrown together, in a storm. One hangs on the last digit: core.py itself gives now one answer, now the other."""
    def pad(id, x, z, w): return dict(id=id, group='r', kind='foundation', foot=[x, 0., z], size=[1.2, .6, 1.2], weight=w)
    rng = np.random.default_rng(3); R = []
    for i in range(60):
        P = [dict(id='rock', kind='ground', mat='rock', foot=[0, -20., 0], size=[160, 20., 160])]; w = rng.uniform(4, 9); xs = np.cumsum(rng.uniform(3, 8, 4)); hs = rng.uniform(2, 14, 4)
        for a, x in enumerate(xs):
            for z in (-3., 3.): P += [pad(f'pad{a}{z}', float(x), z, w), dict(id=f'leg{a}{z}', group='r', kind='column', mat='rc', foot=[float(x), .6, z], size=[.7, 3., .7], weight=w)]
        P += [dict(id='deck', group='r', kind='slab', foot=[float(xs.mean()), 3.6, 0], size=[float(xs[-1]-xs[0]+2), .6, 8.], live=0, weight=w)]+[dict(id=f'room{a}', group='r', kind='shell', foot=[float(x), 4.2, 0], size=[2.6, float(h), 6.], weight=float(rng.uniform(.5, 5)), live=0, gust=[float(rng.uniform(.5, 3))]*2) for a, (x, h) in enumerate(zip(xs, hs))]
        R.append(P)
    for i, P in enumerate(R): yield f'row {i}', dict(name='row', base=-20., wind=1., edge=80, pieces=P, joints=[]), {}


def cast_():
    """Two equal walls, side by side or with a beam between them, cast together, whose blocks end at other heights. Both shorten alike, so nothing should tear between them."""
    rock = lambda: [dict(id='rock', kind='ground', mat='rock', mid=[0, -20, 0], size=[60, 40, 60])]; H = 184.; d = lambda ps, wind: dict(name='cast', base=-40, wind=wind, edge=250, pieces=ps, joints=[]); top = dict(group='t', kind='wall', mat='rc', weight=1024.5, cell=[99]*3)
    for wind in (0, 1):
        for h, off in ((23., 0.), (23., .96), (23., 5.), (23., 11.5), (7.667, 0.), (7.667, 3.8), (7.667, .96)):
            ps = rock()
            for w, x, o in (('a', -4., 0.), ('b', 4., off)):
                cuts = [0.]+[y for y in np.arange(h, H-.5, h)+o if .5 < y < H-.5]+[H]; ps += [dict(id=f'{w}{k}', group='t', kind='wall', mat='rc', mid=[x, (p+q)/2, 0], size=[8., q-p, 4.], cell=[99]*3) for k, (p, q) in enumerate(zip(cuts, cuts[1:]))]+[dict(top, id=f'{w}top', mid=[x, H+1, 0], size=[8., 2., 4.])]
            yield f'side by side, joints every {h:g} m, moved by {off:g} m, wind {wind}', d(ps, wind), {}
        for y in (19.17, 16.9, 15.9, 15.33, 14.8):
            ps = rock(); cuts = [*np.arange(0, H-.5, 7.667), H]
            for w, x in (('a', -4.75), ('b', 4.75)): ps += [dict(id=f'{w}{k}', group='t', kind='wall', mat='rc', mid=[x, (p+q)/2, 0], size=[1.5, q-p, 6.5], cell=[99]*3) for k, (p, q) in enumerate(zip(cuts, cuts[1:]))]+[dict(top, id=f'{w}top', mid=[x, H+1, 0], size=[1.5, 2., 6.5])]
            yield f'beam at {y:g} m, wind {wind}', d(ps+[dict(id='beam', group='t', kind='beam', mat='rc', mid=[0, y, 0], size=[8., 2.2, 1.4], cell=[99]*3)], wind), {}


def feet_():
    """Buildings on many separate feet in a storm. In all the other sets a gust is summed 18 times, and the feet rest after one step. Each file: city, and the wind on every block as the drawing lays it on (wx, wz)."""
    for f in sorted(glob.glob(HERE+'/feet/*.json')): q = json.load(open(f)); yield os.path.basename(f)[:-5], q['city'], dict(laid=(q['wx'], q['wz'])) if 'wx' in q else {}
    # 200 buildings of test_collapse.py, thrown together: up to 24 legs on pads, in up to 2.2 times the storm. Its text is read, as importing it runs all its checks
    from build import Build
    src = open(ROOT+'/collapse/test_collapse.py').read(); a = src.index('def feet(seed):'); space = dict(np=np, Build=Build); exec(src[a:src.index('\nfor seed in', a)], space)
    for seed in range(200): yield f'random legs {seed}', space['feet'](seed).d, dict(debris=False)


def made(City, d, run):
    """The city as blocks, with the wind laid on by hand if the case brings its own."""
    c = City(copy.deepcopy(d), log=quiet); run = dict(run); laid = run.pop('laid', None)
    if laid: x, z = (np.asarray(w, float) for w in laid); assert x.shape == c.wx.shape, 'cut into other blocks than when the wind was kept'; c.wx, c.wz = x, z
    return c, run


# ------------------------------------------------------------------ the testers: one answer each, in the same shape
def answer(c, r):
    s = r.summary(); rep = [q for q in r.report()]
    return dict(fell=s['fell'], of=s['of'], ground=s['ground_lost'], share=s['share'], rounds=s['rounds'], hardest=s['hardest'], err=list(c.err), piece={q['id']: q for q in rep}, blocks=r.fell.copy(), pos=c.pos, why=r.why, pc=c.pc, ids=[p['id'] for p in c.pieces], broke=s['broke'], stopped=s['stopped'], use=r.view['use'], cut=r.view['cut'], held=c.held, moves=bool(r.raised.any() or r.skids.any() or (r.grip < .999).any()), sums=getattr(r, 'sums', []), end=(s['verdict'], {k: sorted(v) for k, v in r.norest.items()}, s['skids'], s['gusts'], s['gusts_open'], sorted((int(j), round(1000*float(x[0]))) for j, x in r.sunk.items())))


def told(Run):
    """The same run, which writes down the sums of every round and of every look at the gusts: a wrong sum need not change who falls."""
    class Told(Run):
        def solve(self, rnd):
            super().solve(rnd); self.__dict__.setdefault('sums', []).append(np.concatenate([np.sqrt((self.Q**2).sum((1, 2))), np.sqrt((self.u**2).sum((1, 2))), [min(self.rho.max(initial=0), 9)]]))

        def gusts(self):
            g = super().gusts()
            if g is not None: self.__dict__.setdefault('sums', []).append(np.array([np.sqrt((np.minimum(g[0], 9)**2).sum()), np.sqrt((g[2]**2).sum()), np.sqrt((np.minimum(g[3], 9)**2).sum()), g[5].sum(), self.skids.sum(), self.restless.sum()]))
            return g
    return Told


def repaired(d, run):
    c, run = made(TRUE, d, run); return answer(c, told(core.Run)(c, log=quiet, **run).go())


def nudged(d, run, x=0, z=0, seed=None):
    """core.py with a trillionth more wind one way, or with every weight and every joint's stiffness off by a ten-trillionth at random, as another solver's last digits would have it. Where a joint is loaded exactly alike in two ways, that decides which way it turns first."""
    c, run = made(TRUE, d, run); g = c.gale; c.gale = lambda *a: tuple(w*(1+e) for w, e in zip(g(*a), (x, z))); c.wx, c.wz = c.wx*(1+x), c.wz*(1+z)
    if seed is not None: R = np.random.default_rng(seed); c.dead = c.dead*(1+1e-13*R.standard_normal(len(c.dead))); c.k = c.k*(1+1e-13*R.standard_normal(c.k.shape))
    return answer(c, told(core.Run)(c, log=quiet, **run).go())


def word_(a): return tuple(a['blocks'].tolist()), a['end'][0], a['end'][2]      # who falls and when, is it an answer, how many feet slide


NUDGES = [dict(x=1e-12), dict(z=1e-12)]+[dict(seed=i) for i in range(24)]


def stand_(d, run):
    import stand
    more = [a for k, v in run.items() if k == 'daf' for a in ('--sudden', str(v))]; a = stand.run(d, blast=run.get('blast'), rounds=run.get('max_rounds', 500), more=more); s = a.summary()
    return dict(fell=s['fell'], of=s['of'], ground=s.get('ground_lost', 0), share=s['share'], rounds=s['rounds'], hardest=s['hardest'], err=a.err, piece={q['id']: q for q in a.report()})


def fast_(d, run):
    import fastcore
    c, run = made(fastcore.City, d, run); return answer(c, told(fastcore.Run)(c, log=quiet, **run).go())


def differ(a, b, tol=.01):
    """a: the repaired one, b: the other. Pieces that fall in one only, pieces whose load is more than tol off, and blocks if both have them."""
    A, B = a['piece'], b['piece']; down = lambda q: q['fell'] > 0; out = dict(only_a=[i for i in A if down(A[i]) and not (i in B and down(B[i]))], only_b=[i for i in B if down(B[i]) and not (i in A and down(A[i]))], load=[], blocks=None)
    for i in A:
        if i in B:
            x, y = A[i]['load'], B[i]['load']
            if abs(x-y) > max(100*tol*.5, tol*max(x, y)) and min(x, y) < 900: out['load'].append((abs(x-y), i, x, y))
    out['load'].sort(reverse=True)
    if 'blocks' in b:
        if len(a['blocks']) != len(b['blocks']): out['blocks'] = ('cut differently', len(a['blocks']), len(b['blocks']))
        else: f, g = a['blocks'], b['blocks']; out['blocks'] = (int(((f >= 0) & (g < 0)).sum()), int(((f < 0) & (g >= 0)).sum()), int((f != g).sum()))
    out['sums'] = 0.
    if 'sums' in a and 'sums' in b: x, y = a['sums'], b['sums']; out['sums'] = max([float((np.abs(i-j)/(1e-3+np.maximum(np.abs(i), np.abs(j)))).max()) for i, j in zip(x, y)] or [0.]) if [len(i) for i in x] == [len(i) for i in y] else 9.
    word = lambda q: 'falls' if q['fell'] or q['ground'] else 'stands'; out['verdict'] = word(a), word(b)
    # what counts as the same: the same pieces down, the same blocks where both have blocks, and loads within tol
    out['same'] = not out['only_a'] and not out['only_b'] and not out['load'] and (out['blocks'] is None or out['blocks'] == (0, 0, 0)) and out['verdict'][0] == out['verdict'][1] and a.get('end') == b.get('end', a.get('end')) and out['sums'] < 1e-3
    out['kinder'] = bool(out['only_a']) or out['verdict'] == ('falls', 'stands') or bool(out['blocks'] and out['blocks'][0] not in (0, 'cut differently')) or ('end' in b and b['end'][0] and not a['end'][0]); out['end'] = a.get('end'), b.get('end'); return out


def show(sets, other, folder=None, verbose=False, tol=.01):
    tot = dict(n=0, same=0, kinder=0, wrong=0, torn=0, softer=0); ta = tb = 0
    for s in sets:
        n = same = kind = wrong = torn = soft = 0
        for name, d, run in (city_(folder) if s == 'city' else globals()[s+'_']()):
            t = time.time(); a = repaired(d, run); t1 = time.time(); word = None
            try: b = other(d, run)
            except Exception as e: b = None; word = f'{type(e).__name__}: {str(e)[:120]}'
            t2 = time.time(); ta += t1-t; tb += t2-t1; n += 1
            if b is None: print(f'NO ANSWER {s} {name}: {word}', flush=True); kind += 1; wrong += 1; continue
            if a.get('moves') and other is fast_:      # feet that lift or slide can hang on the last digit
                if any(word_(x) != word_(b) or not all(np.array_equal(i, j) for i, j in zip(x['sums'], b['sums'])) for x in (other(d, run), other(d, run))): print(f'UNSTEADY {s} {name}: the fast tester gives another answer the second or third time', flush=True); kind += 1
                own = [a]+[nudged(d, run, **w) for w in NUDGES[:4]]
                if word_(b) not in {word_(x) for x in own}: own += [nudged(d, run, **w) for w in NUDGES[4:]]
                if len({word_(x) for x in own}) > 1:
                    q = next((q for q in (differ(x, b, tol) for x in own) if q['same']), None); torn += 1; mild = differ(a, b, tol)['kinder']; soft += mild; kind += mild and b['end'][0]; print(f"torn   {s} {name}: core.py disagrees with itself when its figures change by a trillionth: {collections.Counter((int((x['blocks'] >= 0).sum()), x['end'][0]) for x in own).most_common()} (fallen, is it an answer). The fast tester {'gives one of these' if q else 'GIVES NONE OF THESE'}: fallen {int((a['blocks'] >= 0).sum())} there as it is, {int((b['blocks'] >= 0).sum())} here{', THE KINDER SIDE' if mild else ''}; an answer {a['end'][0]} there, {b['end'][0]} here", flush=True)
                    if q: continue
            q = differ(a, b, tol); same += q['same']; kind += q['kinder']; wrong += q['verdict'][0] != q['verdict'][1]
            if not q['same'] and not (q['only_a'] or q['only_b'] or q['load']) and q['blocks'] and q['blocks'][:2] == (0, 0) and q['verdict'][0] == q['verdict'][1] and any((repaired(d, run)['blocks'] != a['blocks']).any() for _ in range(40)): q['same'] = True; same += 1; print(f'tie    {s} {name}: the same blocks fall, and the repaired tester itself does not always give one order')
            if not q['same'] and q['sums'] >= 1e-3 and not (q['only_a'] or q['only_b'] or q['load']) and q['blocks'] == (0, 0, 0) and q['end'][0] == q['end'][1] and any(differ(nudged(d, run, **w), b, tol)['same'] for w in NUDGES): q['same'] = True; same += 1; print(f'tie    {s} {name}: a joint loaded alike in two ways; core.py gives these very sums when its figures change by a trillionth')
            if q['same'] and not verbose and s != 'city': continue
            print(f"{'same  ' if q['same'] else 'KINDER' if q['kinder'] else 'differ'} {s} {name}: {q['verdict'][0]} / {q['verdict'][1]}, fell {a['fell']} / {b['fell']} of {a['of']} / {b['of']}, hardest {100*a['hardest']:.0f}% / {100*b['hardest']:.0f}%, rounds {a['rounds']} / {b['rounds']}, {t1-t:.1f} s / {t2-t1:.1f} s"+(f", blocks down only there {q['blocks'][0]}, only here {q['blocks'][1]}, in another round {q['blocks'][2]}" if q['blocks'] else ''), flush=True)
            if q['same']: continue
            if q['sums'] >= 1e-3: print(f"         the sums of a round or a gust are off by {100*q['sums']:.2g}%")
            if q['end'][1] and q['end'][0] != q['end'][1]: print(f"         is it an answer, no rest for, feet that slide, feet sunk (mm): {str(q['end'][0])[:200]} / {str(q['end'][1])[:200]}")
            for k, w in (('only_a', 'falls there, stands here'), ('only_b', 'falls here, stands there')):
                if q[k]: print(f"         {w}: {len(q[k])} pieces {', '.join(q[k][:5])}{' ...' if len(q[k]) > 5 else ''}")
            if q['load']: print(f"         load off by more than {100*tol:g}%: {len(q['load'])} pieces, worst "+', '.join(f'{i} {x:.0f}% / {y:.0f}%' for _, i, x, y in q['load'][:3]))
        print(f'-- {s}: {n} cities, {same} the same, {n-same-torn} differ{f', {torn} torn in core.py itself, on {soft} of them the fast tester is on the kinder side' if torn else ''}, {wrong} with another verdict, {kind} kinder than the repaired tester', flush=True)
        for k, v in (('n', n), ('same', same), ('kinder', kind), ('wrong', wrong), ('torn', torn), ('softer', soft)): tot[k] += v
    print(f"{tot['same']} of {tot['n']} the same, {tot['torn']} torn in core.py itself (the fast tester on the kinder side in {tot['softer']}), {tot['wrong']} with another verdict, {tot['kinder']} kinder; {ta:.0f} s there, {tb:.0f} s here"); return tot


if __name__ == '__main__':
    A = sys.argv[1:]; opt = {}
    for k in ('--with', '--city', '--tol'):
        if k in A: i = A.index(k); opt[k] = A[i+1]; del A[i:i+2]
    v = '-v' in A; sets = [a for a in A if a != '-v'] or ['fooled', 'sweep', 'cases']+(['city'] if '--city' in opt else [])+(['own'] if os.path.exists(HERE+'/own.py') else [])+['rings', 'loose', 'legs', 'ledge', 'rows', 'cast', 'feet']
    w = opt.get('--with') or ("fast" if os.path.exists(HERE+'/fastcore.py') else 'stand'); t = show(sets, dict(stand=stand_, fast=fast_)[w], opt.get('--city'), v, float(opt.get('--tol', .01))); 
    if w == 'fast' and t['same']+t['torn'] == t['n'] and not t['kinder'] and {'fooled', 'sweep', 'cases', 'own', 'rings', 'loose', 'legs', 'ledge', 'rows', 'cast', 'feet'} <= set(sets) and '--tol' not in opt: json.dump(dict(files=AT_START, day=time.strftime('%Y-%m-%d'), cities=t['n']), open(fastcore.PASSED, 'w'), indent=1); print('passed.json written: fastcore.py may be used with this core.py' if fastcore.prints() == AT_START else 'passed.json written, BUT A FILE HAS CHANGED SINCE THE START: run both.py again')
    sys.exit(t['same']+t['torn'] != t['n'] or t['kinder'] > 0)
