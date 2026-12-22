"""Everything the tool claims, checked: python check.py [part of a name]. Needs numpy and ./stand (build.sh). Exit 1 if anything is wrong."""
import json, math, os, subprocess, sys, tempfile
import numpy as np
import cases, known
from build import Build
HERE = os.path.dirname(os.path.abspath(__file__)); TMP = tempfile.mkdtemp(); bad = n_done = 0; WANT = sys.argv[1] if len(sys.argv) > 1 else ''; KIND = 'shell slab bridge stair wall column pier foundation beam cable arch ground'.split()
FIXED, REST, PIN = 0, 1, 2


def ok(name, good, note=''):
    global bad, n_done
    n_done += 1; bad += not good; print('ok  ' if good else 'BAD ', name, note, flush=True)


class Got:
    """A run: s the summary, piece the report by id, d the raw arrays."""
    def __init__(self, city, blast=None, rounds=60, more=()):
        self.city = city = city.d if isinstance(city, Build) else city; f = TMP+'/city.json'; json.dump(city, open(f, 'w'), default=float); cmd = [HERE+'/stand', 'blast' if blast else 'check', f, '--quiet', '--report', TMP+'/o.json', '--state', TMP+'/o.bin', '--rounds', str(rounds), *more]
        if blast: cmd += ['--at', ','.join(map(str, blast[0])), '--radius', str(blast[1])]
        p = subprocess.run(cmd, capture_output=True, text=True); self.code, self.text = p.returncode, p.stdout
        if p.returncode > 1: raise SystemExit(f'{city.get("name")}: {p.stderr}')
        r = json.load(open(TMP+'/o.json')); self.s = r['summary']; self.piece = {q['id']: q for q in r['pieces']}; self.rounds = r['rounds']; self.d = {}
        b = open(TMP+'/o.bin', 'rb').read(); k = b.index(b'\n'); h = json.loads(b[:k]); o = k+1
        for name, ty, a, c in h['arrays']: self.d[name] = np.frombuffer(b, ty, a*c, o).reshape((a, c) if c > 1 else a); o += a*c*np.dtype(ty).itemsize
        self.kind = np.array([p['kind'] for p in city['pieces']]); d = self.d; self.kb = self.kind[d['pc'][d['jb']]]; self.ka = np.where(d['earth'] > 0, 'ground', self.kind[d['pc'][d['ja']]]); self.Q = d['Q'].reshape(-1, 3, 6) if 'Q' in d else None


def want(*names): return any(WANT in n for n in names)


# ---- planted junk and its sound twins
def planted():
    for group, table in (('', cases.ALL), ('known ', {k: (f, m, None) for k, (f, m) in known.ALL.items()})):
        for n, (f, must, stay) in table.items():
            for good in (False, True):
                if not want(n, 'planted'): continue
                r = Got(f(good)); s = r.s; fell = {k: q['fell'] for k, q in r.piece.items()}
                if good: g = s['fell'] == 0 and s['hardest'] < 1 and r.code == 0
                else: g = r.code == 1 and any(k.startswith(must) for k in fell) and all(v > 0 for k, v in fell.items() if k.startswith(must)) and all(v == 0 for k, v in fell.items() if stay and k.startswith(tuple(stay.split())))
                ok(('stands: ' if good else 'falls:  ')+s['name'], g, f"{s['fell']} of {s['of']} blocks fall")


# ---- sums anyone can do by hand
ROCK = {'id': 'rock', 'kind': 'ground', 'foot': [0, -10, 0], 'size': [400, 10, 400]}
def one(ps, wind=0., joints=()): return Got({'base': -10, 'wind': wind, 'pieces': [dict(ROCK)]+ps, 'joints': list(joints)}, rounds=1)
def hand(what, got, sum_, unit, tol): ok(f'hand sum: {what}', abs(got/sum_-1) <= tol, f'tool {got:.4g}, hand {sum_:.4g} {unit}, {100*(got/sum_-1):+.1f}%')
def split(f, lo, hi, steps=12):
    """The size at which f first reaches 1."""
    for _ in range(steps): m = (lo+hi)/2; lo, hi = (m, hi) if f(m) < 1 else (lo, m)
    return lo
def sums():
    r = one([dict(id='t', kind='shell', foot=[0, 0, 0], size=[18, 90, 18])]); hand('push of a 90 m building on the ground', r.Q[r.d['earth'] > 0, 0, 0].sum(), 18*18*90*5.0, 'kN', .001)
    r = one([dict(id='a', kind='wall', foot=[-15, 0, 0], size=[1, 8, 4]), dict(id='b', kind='wall', foot=[15, 0, 0], size=[1, 8, 4]), {'id': 'd', 'kind': 'bridge', 'from': [-15.5, 9.5, 0], 'to': [15.5, 9.5, 0], 'size': [4, 1.5], 'cell': [3.1, 9, 9]}])
    q = np.flatnonzero((r.ka == 'bridge') & (r.kb == 'bridge')); w = (11*1.5+5)*4; m = np.abs(r.Q[q, 0, 4:]).max(1); i = m.argmax(); x = r.d['jp'][q[i], 0]; hand('bend near the middle of a 30 m bridge', m[i], w*(15**2-x**2)/2, 'kNm', .03)
    r = one([dict(id='h', kind='wall', mat='rc', foot=[0, 0, 0], size=[2, 12, 6]), dict(id='s', kind='slab', top=[2.5, 9, 0], size=[3, .3, 6], cell=1.0)]); q = (r.ka == 'wall') & (r.kb == 'slab') | (r.ka == 'slab') & (r.kb == 'wall'); hand('bend at the wall of a 3 m balcony', np.abs(r.Q[q, 0, 4:]).max(1).sum(), (24.5*.3+5)*6*3**2/2, 'kNm', .02)
    r = one([dict(id='l', kind='ground', mat='rock', foot=[-22, 0, 0], size=[20, 14, 14]), dict(id='r', kind='ground', mat='rock', foot=[22, 0, 0], size=[20, 14, 14]), {'id': 'arch', 'kind': 'arch', 'mat': 'stone', 'from': [-12, 6, 0], 'to': [12, 6, 0], 'rise': 6, 'size': [5, 1.1], 'parts': 20}])
    q = np.flatnonzero(r.d['earth'] == 0); W = r.d['W'][r.kind[r.d['pc']] == 'arch'].sum(); hand('sideways push of a 24 m stone arch', r.Q[q[np.abs(r.d['jp'][q, 0]).argmin()], 0, 0], W*24/(8*6), 'kN', .12)
    def tips(H): return one([dict(id='t', kind='shell', mat='mega', foot=[0, 0, 0], size=[9, H, 9])], wind=1.).d['tip'].max()
    def tips_hand(H): z = (np.arange(4000)+.5)*H/4000; q = 3.7*(np.maximum(z, 2.5)/500)**.16*1.3; return ((q*9*z).sum()*H/4000+9*9*H*6.5/200*H/2)/(9*9*H*6.5*4.5)
    hand('height at which wind tips a 9 m square tower', split(tips, 60, 200), split(tips_hand, 60, 300, 40), 'm', .10)       # by hand the tower does not lean, so the tool gives way a little sooner
    def sway(H): return one([dict(id='f', kind='foundation', foot=[0, -1, 0], size=[4, 1, 4], anchor=True), dict(id='p', kind='column', foot=[0, 0, 0], size=[.5, H, .5], cell=[1, H/8, 1]), dict(id='w', kind='foundation', foot=[0, H, 0], size=[2.5, 2.5, 2.5])]).d['rho'].max()
    N = 2.5**3*24.5; EI = 15e6*.5**4/12; hand('height at which a .5 m post buckles under 383 kN', split(sway, 10, 80), split(lambda H: (N*(1+1.25/H*1.5)+.25*H*24.5*.3)/(math.pi**2*EI/4/H**2), 5, 100, 60), 'm', .08)
    r = one([dict(id='m', kind='wall', foot=[0, 0, 0], size=[2, 30, 6], anchor=True), {'id': 'bm', 'kind': 'beam', 'from': [1, 10, 0], 'to': [13, 10, 0], 'size': [1, 1], 'live': 0}, {'id': 's', 'kind': 'cable', 'from': [1, 21.8, 0], 'to': [12.8, 10, 0], 'size': [.08]}], joints=[dict(a='bm', b='m', type='pin')])
    q = (r.kb == 'cable') | (r.ka == 'cable'); hand('pull in a stay at 45 degrees', np.linalg.norm(r.Q[q, 0, :3], axis=1).min(), 12*24.5*6/11.8*math.sqrt(2), 'kN', .05)


# ---- cities
def flat(name='flat'): b = Build(name, edge=400); b.rock(0, 0, 700, 700, 0, 'rock'); return b
def frames(n, floors):
    """n x n plots 24 m apart on terraces of rock. Each a frame of 9 columns a floor, with bridges every fifth floor."""
    b = Build(f'{n*n} frames of {floors} floors', edge=n*12); step = lambda i: 6*((i*3)//n)
    for i in range(3): w = [k for k in range(n) if (k*3)//n == i]; x0, x1 = (w[0]-n/2)*24, (w[-1]+1-n/2)*24; b.add('ground', f'hill{i}', mat='rock', foot=((x0+x1)/2, -10, 0), size=(x1-x0, 10+6*i, n*24))
    for i in range(n):
        for j in range(n):
            x, z, g = (i+.5-n/2)*24, (j+.5-n/2)*24, step(i); q = f'{i}.{j}'; b.add('foundation', f'r{q}', foot=(x, g, z), size=(19, 1.2, 19), group=q); h = g+1.2
            for f in range(floors):
                w = .9 if f < floors/3 else .75 if f < 2*floors/3 else .55
                for a in (-8, 0, 8):
                    for c in (-8, 0, 8): b.add('column', f'c{q}.{f}.{a}.{c}', foot=(x+a, h, z+c), size=(w, 3.2, w), group=q)
                b.add('slab', f's{q}.{f}', foot=(x, h+3.2, z), size=(18, .4, 18), live=2, group=q); h += 3.6
                if j and f % 5 == 4: b.add('bridge', f'b{q}.{f}', **{'from': (x, h, z-9), 'to': (x, h, z-15)}, size=(3, .5))
            b.add('wall', f'w1{q}', foot=(x+4, g+1.2, z+4.0), size=(6, 3.6*floors-.4, .4), group=q); b.add('wall', f'w2{q}', foot=(x-4, g+1.2, z-4), size=(.4, 3.6*floors-.4, 6), group=q)
    return b
def legs(n, w, H=50, top=3.0, W=24, leg=14):
    b = flat(f'tower on {n}x{n} legs'); b.add('foundation', 'raft', foot=(0, 0, 0), size=(W+2, 2, W+2), group='t'); xs = np.linspace(-(W/2-w/2), W/2-w/2, n)
    for i, (x, z) in enumerate([(x, z) for x in xs for z in xs if n < 3 or abs(x) == xs[-1] or abs(z) == xs[-1]]): b.add('column', f'leg{i}', foot=(x, 2, z), size=(w, leg, w), group='t')
    b.add('slab', 'transfer', top=(0, 2+leg+top, 0), size=(W, top, W), group='t'); b.add('shell', 'body', foot=(0, 2+leg+top, 0), size=(W, H, W), group='t'); return b
def rod(tied=False, hang=True):
    b = flat('rod under a bridge'); b.house('a', -14, 1, 0, 12, 40, 12); b.house('b', 14, 1, 0, 12, 40, 12); b.add('bridge', 'br', **{'from': (-8, 30, 0), 'to': (8, 30, 0)}, size=(3, .8))
    if hang: b.add('column', 'rod', mat='steel', foot=(0, 9.2, 0), size=(.2, 20, .2)); b.add('slab', 'lamp', mat='steel', top=(0, 9.2, 0), size=(2, .2, 2), live=0)
    if tied: b.join('rod', 'br', 'fixed')
    return b
def cities():
    if want('weight', 'cities'): r = Got(frames(6, 8)); j = np.flatnonzero(r.d['earth'] > 0); up = np.einsum('jm,jmk->jk', r.Q[j, 0, :3], r.d['frame'][j].reshape(-1, 3, 3))[:, 1].sum(); W = r.d['W'][r.d['held'] == 0].sum(); ok('the ground carries exactly the weight above it', abs(up/W-1) < .01 and r.s['fell'] == 0, f'{100*(up/W-1):+.3f}%')
    if want('frames', 'cities'):
        r = Got(frames(8, 8)); ok('64 frames of 8 floors keep to the working limit', r.s['fell'] == 0 and r.s['hardest'] <= .6, f"hardest {r.s['hardest']:.2f}")
        b = frames(8, 8); r = Got(b, blast=((-12, 5, -3), 8)); g = {p.get('group') for p in b.d['pieces'] if p.get('group') and r.piece[p['id']]['fell']}; ok('a blast at one frame leaves the others alone', len(g) == 1 and r.s['blown'] > 0, f"{r.s['fell']} blocks of {len(g)} building")
    for k, w, most, least in ((2, 3.2, 1, .9), (3, 2.4, .15, 0), (4, 1.8, .15, 0)):
        if want('leg', 'cities'): s = Got(legs(k, w), blast=((-12+w/2, 9, -12+w/2), 6)).s; ok(f'tower on {k}x{k} legs, one leg blown', s['blown'] > 0 and least <= s['share'] <= most, f"{100*s['share']:.1f}% lost")
    if want('corner', 'cities'): b = flat('solid block'); b.house('h', 0, 1, 0, 30, 60, 30); s = Got(b, blast=((15, 4, 15), 9)).s; ok('solid block, corner blown', 0 < s['share'] < .15, f"{100*s['share']:.1f}% lost")
    if want('rod', 'cities'):
        ok('bridge pinned between two buildings', Got(rod(hang=False)).s['fell'] == 0); ok('a rod that only touches the bridge from below falls', Got(rod()).s['fell'] == 4); ok('the same rod cast into the bridge hangs', Got(rod(True)).s['fell'] == 0)
    if want('firm', 'cities'):                                 # firm: a piece of ground that cannot move, though it stands on nothing
        def tower(firm): b = flat('deck off a floating block'); b.add('ground', 'g', mat='rock', foot=(0, 20, 0), size=(10, 10, 10), firm=firm); b.add('slab', 'd', mat='rc', top=(6, 30, 0), size=(2, .4, 6)); return b
        r = Got(tower(True)); ok('a firm block holds a deck', r.s['fell'] == 0); r = Got(tower(False)); ok('a floating one that is not firm falls, deck and all', r.piece['g']['fell'] > 0 and r.piece['d']['fell'] > 0)
    if want('contact', 'cities'):
        rng = np.random.default_rng(1); ps, area = [], []
        for q in range(400):
            t = math.radians(rng.uniform(5, 85)); a = rng.uniform(1, 8, 3); b = a if q % 2 else rng.uniform(1, 8, 3); mid = np.array([60.*(q % 20), 0, 60.*(q//20)]); s = (a[0]+b[0])/2; area.append(min(a[1], b[1])*min(a[2], b[2]))
            for i, (m, z) in enumerate(((mid, a), (mid+np.array([s*math.cos(t), 0, SIGN*s*math.sin(t)]), b))): ps.append(dict(id=f'{q}.{i}', kind='wall', mid=m.tolist(), size=z.tolist(), yaw=math.degrees(t), cell=99))
        r = Got(dict(base=-100, pieces=ps), rounds=1); got = np.zeros(400); np.add.at(got, r.d['pc'][r.d['jb']]//2, r.d['area']); e = np.abs(got/area-1).max(); ok('turned boxes touch over the right area', e < .01, f'worst {100*e:.2f}%')
SIGN = -1                                                      # which way a yaw turns


# ---- the program itself
def program():
    c = frames(6, 8); a, b, d = Got(c), Got(c), Got(c, more=('--threads', '1')); same = lambda x, y: x.s == y.s and x.piece == y.piece and all(np.allclose(x.d[k], y.d[k], 1e-9, 1e-6) for k in x.d); ok('the same city twice gives the same answer', same(a, b)); ok('so does one thread', same(a, d))
    f = TMP+'/keep.json'; json.dump(c.d, open(f, 'w')); env = dict(os.environ, HOME=TMP); os.makedirs(TMP+'/Library/Caches', exist_ok=True); run = lambda *q: subprocess.run([HERE+'/stand', 'check', f, '--quiet', '--times', '--report', TMP+'/r.json', *q], env=env, capture_output=True, text=True)
    x = run(); rx = open(TMP+'/r.json').read(); y = run(); ry = open(TMP+'/r.json').read(); ok('an unchanged city is answered from the last time', 'not changed' in y.stdout and rx == ry and x.returncode == y.returncode and x.stdout.splitlines()[:3] == y.stdout.splitlines()[:3])
    c.d['pieces'][9]['size'] = [.3, 3.2, .3]; json.dump(c.d, open(f, 'w')); ok('a changed one is worked out again', 'not changed' not in run().stdout); ok('--again works it out again', 'not changed' not in run('--again').stdout)
    r = subprocess.run([HERE+'/stand', 'check', TMP+'/none.json'], capture_output=True, text=True); ok('a missing file is an error', r.returncode == 2)
    q = Got(frames(6, 8), blast=((-12, 5, -3), 8)); z = Got(frames(6, 8), blast=((-12, 5, -3), 8), more=('--together',)); ok('structures solved apart give the same answer as all in step', (q.d['fell'] == z.d['fell']).all() and np.abs(q.d['use']-z.d['use']).max() < 1e-6, f"{q.s['fell']} blocks fall")


if __name__ == '__main__':
    planted()
    if want('hand', 'sums'): sums()
    cities()
    if want('program'): program()
    print('all good' if not bad else f'{bad} wrong', f'({n_done} checks)'); sys.exit(bool(bad))
