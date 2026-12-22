"""A private copy of the tester in which marked pieces have their cuts moved by part of a block. For one question only: does a group stand because its joints lie exactly where the tester cuts?

    python movedcore.py make FROM TO      FROM: the folder of the frozen tester. TO: a new folder, the same but for core.py
    python movedcore.py check FROM TO [THE BRIDGES' COPY]     nothing changes for a piece that is not marked; a marked one is moved as it must be

A piece is marked with moved=.5, or by SHIFT='id1,id2' BY=.25 as in the bridges' own copy.
MOVED. The first block is BY of a block long, then whole ones, and the last is the rest: one block more. A slab is moved both ways. Pieces of one block have no cuts to move. What stands on the carrier and what is under it keep their cuts.
EDGES. edges={'0': [0, .., L], '2': [0, .., W]} gives the cuts along and across outright. This is what fourcut.py uses, for all its passes.
SETTLED. settle=[2, along, across] keeps 2 m whole at each end (a sixth of a short piece), so that no hinge lies on two blocks, and cuts what is between into lengths of at most that many metres, moved as well.
ENDS=2 MID=24 with SHIFT is the same for one piece, as in the bridges' own copy. They found that the answer for spans of about 40 m no longer changes from 3 m on.
READING IT. A fall with moved cuts is a question, not a proof: all the bending of a long stiff block sits in the one cut that now runs under a short stiff wall. No fall is no proof either. What still falls in the settled cut is a fault."""
import os; os.environ['VECLIB_MAXIMUM_THREADS'] = '1'
import json, subprocess, sys
AT = "            if nx*ny*nz == 1: pos.append(c); half.append("      # before it: a piece of one block can be given cuts too
NEW = """            sh = float(p.get('moved') or (os.environ.get('BY', .5) if p['id'] in os.environ.get('SHIFT', '').split(',') else 0))      # PRIVATE, movedcore.py: the cuts of this piece moved
            ed = p.get('edges')      # the cuts of a side given outright, in metres from its end: fourcut.py
            st = p.get('settle') or ([float(os.environ['ENDS']), None, None] if sh and 'ENDS' in os.environ else None)      # whole ends, and finer cuts between them
            def cuts(a, q):
                L = float(S[a])
                if ed and str(a) in ed: return np.array([0., *ed[str(a)][1:-1], L])
                fine = st and (a == 0 or a == 2 and k == 'slab' and L > 2*(st[1 + (a == 2)] or L))
                if fine: e = min(st[0], L/6) if 'ENDS' not in os.environ else st[0]; N_ = max(1, math.ceil((L-2*e)/st[1 + (a == 2)]-1e-9)) if st[1 + (a == 2)] else int(os.environ['MID']); return np.array([0., e]+[e+(j+sh)*(L-2*e)/N_ for j in range(N_) if j+sh > 0]+[L-e, L])
                return np.r_[0., (np.arange(q)+sh)*L/q, L] if a != 1 and q > 1 and sh else np.linspace(0, L, q+1)
            if (sh or st or ed) and k != 'ground' and (nx*nz > 1 or st or ed):
                E = [cuts(a, q) for a, q in enumerate((nx, ny, nz))]; nx, ny, nz = (len(e)-1 for e in E); print('MOVED', p['id'], nx, ny, nz) if 'SHIFT' in os.environ else None
                g = np.stack(np.meshgrid(np.arange(nx), np.arange(ny), np.arange(nz), indexing='ij'), -1).reshape(-1, 3); lo, hi = (np.stack([E[a][g[:, a]+o] for a in range(3)], 1) for o in (0, 1)); hh = (hi-lo)/2; w = c+((lo+hi)/2-np.array(S)/2)@R.T; m = len(g)
                pos.extend(w); half.extend(map(tuple, hh)); rot.extend([R]*m); pc.extend([i]*m); nib.extend([.15 if q[0] in (0, nx-1) else 0 for q in g] if line else [0]*m); end.extend([(q[0] == 0)+2*(q[0] == nx-1) for q in g] if line else [0]*m); ix = np.arange(m).reshape(nx, ny, nz)
                for ax, (A, Bb) in enumerate(((ix[:-1], ix[1:]), (ix[:, :-1], ix[:, 1:]), (ix[:, :, :-1], ix[:, :, 1:]))):
                    A, Bb = A.ravel(), Bb.ravel()
                    if A.size: mid = w[A]+R[:, ax]*hh[A][:, ax:ax+1]; inner.extend(zip(n+A, n+Bb, [ax]*A.size, *mid.T, 2*hh[A][:, (ax+1) % 3], 2*hh[A][:, (ax+2) % 3]))
                n += m; continue
"""


def make(a, b):
    a, b = os.path.abspath(a), os.path.abspath(b); s = open(a+'/core.py').read()
    if s.count(AT) != 1: sys.exit(f'{a}/core.py does not cut its pieces where this copy expects it: nothing made')
    s = s.replace(AT, NEW+AT); s = s if '\nimport os' in s else s.replace('\nimport ', '\nimport os\nimport ', 1); os.makedirs(b)
    for f in os.listdir(a):
        if f not in ('core.py', '__pycache__'): os.symlink(os.path.join(a, f), os.path.join(b, f))
    open(b+'/core.py', 'w').write(s); print('made', b)


ASK = """
import sys, json, os; sys.path.insert(0, sys.argv[1]); sys.dont_write_bytecode = True; import core, numpy as np
c = core.City(json.loads(sys.argv[2]), log=lambda *a: None); print(json.dumps([[round(float(v), 9) for v in np.asarray(x, float).ravel()] for x in (c.pos, c.half, c.nib, c.end, c.inner, c.vol)]))"""


def split(folder, d, **env): return json.loads(subprocess.run([sys.executable, '-B', '-c', ASK, folder, json.dumps(d)], env=dict(os.environ, **env), capture_output=True, text=True, check=True).stdout.splitlines()[-1])


def check(a, b, other=None):
    bad = 0
    def ask(what, got, want): nonlocal bad; bad += got != want; print('ok   ' if got == want else 'WRONG', what+':', got, '' if got == want else f'and it must be {want}')
    def case(**k):
        return dict(name='case', base=-60, wind=0., edge=80, joints=[], pieces=[dict(id='rock', kind='ground', mat='rock', mid=[0, -2., 0], size=[60., 4., 30.])]+[dict(id=f'leg{x}{z}', kind='column', mat='rc', foot=[x, 0, z], size=[.6, 4., .6]) for x in (-11., 11.) for z in (-3., 3.)]
                    +[dict(id='floor', kind='slab', mat='rc', foot=[0, 4., 0], size=[24., 1., 12.], yaw=20., live=0, **k), dict(id='beam', kind='beam', mat='rc', foot=[0, 5., 0], size=[24., .8, .6], yaw=20., live=0, **k), dict(id='wall', kind='wall', mat='rc', foot=[0, 5.8, 0], size=[4., 3., .4], yaw=20.)])
    ask('nothing marked: the same blocks and joints to the last bit', split(a, case()) == split(b, case()), True)
    x, y = split(a, case()), split(b, case(moved=.5)); vol = lambda q: round(sum(q[5]), 6); ask('marked: the same volume', vol(x) == vol(y), True)
    # by hand: the beam is 4 blocks of 6 m, moved 5: 3, 6, 6, 6, 3. The floor 4 by 2 becomes 5 by 3
    ask('   and as many blocks more as by hand, 1 for the beam and 7 for the floor', (len(y[5])-len(x[5])), 8)
    ask('   and the joints inside: beam 3 to 4, floor 10 to 22', (len(y[4])-len(x[4]))//8, 13)
    import numpy as np; h = np.array(y[1]).reshape(-1, 3); ask('   and the beam is 3, 6, 6, 6 and 3 m long', [round(float(2*v[0]), 3) for v in h if abs(2*v[1]-.8) < 1e-9 and abs(2*v[2]-.6) < 1e-9], [3., 6., 6., 6., 3.])
    if other:      # the bridges' own copy: the same beam, cut the same way, to the last bit
        for env in (dict(SHIFT='beam', BY='.25'), dict(SHIFT='beam', BY='.5'), dict(SHIFT='beam', BY='.25', ENDS='2', MID='8'), dict(SHIFT='beam', BY='.75', ENDS='2', MID='5')): ask(f'the same blocks and joints as the bridges for {env}', split(b, case(), **env) == split(other, case(), **env), True)
    w = split(b, case(edges={'0': [0., 1., 5., 24.]})); ask('cuts given outright: the beam is 1, 4 and 19 m, and the volume stays', ([round(float(2*v[0]), 3) for v in np.array(w[1]).reshape(-1, 3) if abs(2*v[1]-.8) < 1e-9 and abs(2*v[2]-.6) < 1e-9], vol(w) == vol(x)), ([1., 4., 19.], True))
    z = split(b, case(moved=.5, settle=[2., 3., 3.])); h = np.array(z[1]).reshape(-1, 3); ask('settled: the beam is 2 m, then 7 cuts of 2.857 m moved by half, then 2 m', [round(float(2*v[0]), 3) for v in h if abs(2*v[1]-.8) < 1e-9 and abs(2*v[2]-.6) < 1e-9], [2., 1.429]+[2.857]*6+[1.429, 2.]); ask('   and the same volume', vol(z) == vol(x), True)
    print(f'\n{bad} wrong'); return bool(bad)


if __name__ == '__main__': sys.exit(make(*sys.argv[2:4]) if sys.argv[1:2] == ['make'] else check(*sys.argv[2:5]) if sys.argv[1:2] == ['check'] else __doc__)
