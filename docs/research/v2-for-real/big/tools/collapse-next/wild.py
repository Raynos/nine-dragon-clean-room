"""Random buildings. How much can each carry before something falls: cut as it comes, against cut fine, on 30b28315 and on the mended version?
NEW=folder OLD=folder python wild.py PART OF OUT.jsonl SECONDS [seed ...]      two folders with a core.py each; part i takes seeds i, i+OF, ...
WANT, written before the first run: the mended version, cut as it comes, breaks within 15 % of its own finely cut breaking load. More than 15 % above is a suspect for a wrong 'stands'."""
import sys, os, types, time, json, copy
sys.dont_write_bytecode = True; os.environ['VECLIB_MAXIMUM_THREADS'] = '1'; sys.path.insert(0, os.environ['NEW'])
import core, numpy as np
from build import Build
old = types.ModuleType('core_old'); old.__file__ = os.environ['OLD']+'/core.py'; exec(compile(open(old.__file__).read(), 'core_old', 'exec'), old.__dict__); q = lambda *a: None
FINE = dict(column=[1e9, 2, 1e9], wall=[2, 2, 1e9], beam=[1.5, 1e9, 1e9], slab=[2, 1e9, 2], shell=[3, 3, 3], foundation=[4, 1e9, 4])
def house(seed):
    """posts, beams, floors; slender or stout, some posts missing, some standing on a beam, some floors only resting, a heavy top"""
    g = np.random.default_rng(seed); wind = float(g.choice([0, 0, 1])); b = Build(f'wild{seed}', base=-40, wind=wind, edge=150); b.rock(0, 0, 200, 200, 0, 'rock', mat='rock_strong'); n, m, k = int(g.integers(2, 5)), int(g.integers(2, 4)), int(g.integers(1, 5)); sx, sz, h = g.uniform(4, 11), g.uniform(4, 9), g.uniform(3, 9); mat = str(g.choice(['rc', 'rc', 'rc', 'steel', 'timber', 'brick', 'stone'])); s = float(g.uniform(.25, 1.)); bd, bw = float(g.uniform(.35, 1.1)), float(g.uniform(.25, .6)); th = float(g.uniform(.15, .4)); loose = g.random() < .25; bm = 'rc' if mat in ('brick', 'stone') else mat; X = [(i-(n-1)/2)*sx for i in range(n)]; Z = [(j-(m-1)/2)*sz for j in range(m)]; gone = {(int(g.integers(0, n)), int(g.integers(0, m)), int(g.integers(0, k))) for _ in range(int(g.integers(0, 3)))}; y = .8
    have = np.ones((n, m), bool)
    for i in range(n):
        for j in range(m):
            if (i, j, 0) not in gone: b.add('foundation', f'pad{i}{j}', foot=(X[i], 0, Z[j]), size=(2.4, .8, 2.4), group='g', anchor=bool(g.random() < .5) or None)
    for f in range(k):
        gr = 'g' if not loose else f'g{f}'; gu = 'g' if not loose else (f'g{f-1}' if f else 'g')
        for i in range(n):
            for j in range(m):
                if (i, j, f) not in gone: b.add('column', f'c{f}.{i}{j}', foot=(X[i], y, Z[j]), size=(s, h, s), group=gr if f else 'g', mat=mat)
        t = y+h+bd
        for j in range(m): b.add('beam', f'bx{f}.{j}', **{'from': [X[0]-s/2, t, Z[j]], 'to': [X[-1]+s/2, t, Z[j]]}, size=[bw, bd], group=gr, mat=bm)
        for i in range(n):
            for j in range(m-1): b.add('beam', f'bz{f}.{i}{j}', **{'from': [X[i], t, Z[j]+bw/2], 'to': [X[i], t, Z[j+1]-bw/2]}, size=[bw, bd], group=gr, mat=bm)
        b.add('slab', f's{f}', foot=(0, t, 0), size=((n-1)*sx+s, th, (m-1)*sz+s), group=gr, mat=bm if bm != 'steel' else 'rc', live=5); y = t+th
    if g.random() < .6: b.add('shell', 'top', foot=(0, y, 0), size=((n-1)*sx*g.uniform(.4, 1), float(g.uniform(3, 25)), (m-1)*sz*g.uniform(.4, 1)), group='g' if not loose else 'top', mat=str(g.choice(['rc', 'rc_old', 'timber', 'steel'])))
    return b.d, dict(n=n, m=m, floors=k, mat=mat, post=round(s, 2), h=round(h, 1), sx=round(sx, 1), sz=round(sz, 1), beam=(round(bw, 2), round(bd, 2)), slab=round(th, 2), loose=bool(loose), wind=wind, gone=len(gone))
def fine(d):
    d = copy.deepcopy(d)
    for p in d['pieces']:
        if p['kind'] in FINE: p['cell'] = FINE[p['kind']]
    return d
def once(m, d, lam, wind):
    c = m.City(copy.deepcopy(d), log=q)
    if wind: c.qz = c.qz*lam
    else: c.dead = c.dead*lam; c.livew = c.livew*lam
    r = m.Run(c, log=q, max_rounds=14, debris=False).go(); s = r.summary(); return s['fell'] > 0, r, c      # 14 rounds: enough for cracks to become a fall
def limit(m, d, wind, lo=.02, hi=60.):
    """the load, as a multiple of the drawn one, at which something falls, cracks and all; None if it always or never does"""
    if once(m, d, lo, wind)[0]: return 0.
    if not once(m, d, hi, wind)[0]: return hi
    while hi/lo > 1.03: x = (lo*hi)**.5; lo, hi = (lo, x) if once(m, d, x, wind)[0] else (x, hi)
    return round((lo*hi)**.5, 3)
def main():
    part, of, out, lim = int(sys.argv[1]), int(sys.argv[2]), open(sys.argv[3], 'w'), float(sys.argv[4]); seeds = [int(x) for x in sys.argv[5:]] or range(int(os.environ.get('START', 0))+part, 10**6, of); t = time.time(); n = 0; bad = []
    for s in seeds:
        if time.time()-t > lim: break
        d, a = house(s); e = fine(d); w = a['wind'] > 0
        try: L = [limit(m, x, w) for m, x in ((core, d), (core, e), (old, d), (old, e))]
        except Exception as x: out.write(json.dumps(dict(seed=s, error=repr(x)[:200], **a))+'\n'); print('ERROR', s, repr(x)[:200]); continue
        n += 1; out.write(json.dumps(dict(seed=s, new=L[0], newfine=L[1], old=L[2], oldfine=L[3], **a))+'\n'); out.flush()
        if L[0] > 1.15*min(L[1], 60): bad.append(s)
    print(n, 'buildings, suspects', bad)
if __name__ == '__main__': main()
