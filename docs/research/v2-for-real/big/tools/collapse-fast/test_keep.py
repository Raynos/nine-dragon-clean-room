"""Tries to make keep.c give an old or a wrong answer.   python test_keep.py [rounds=60] [breaks] [bits]

Random bodies and joints go through what core.py does to them, in any order: joints change, break, come back, bodies fall, a few are worked out apart (a gust), the same question is asked twice,
the same place in the memory is asked something else, the order of elimination is made afresh in the middle. After every step the answer is compared with fast.c, which starts from nothing each time.
`breaks` puts ten faults into copies of keep.c, one at a time, and asks whether this test notices. Then two faults in how fastcore.py is used,
and a core.py that reads the wind and the crowd too early: fastcore.py must say that it was never compared, and must still give that core.py's own answer."""
import ctypes as C, json, os, shutil, subprocess, sys, tempfile
sys.dont_write_bytecode = True; os.environ['FASTCORE_COMPARING'] = '1'
import numpy as np, fastcore
core = fastcore.core; P, F, I, B = core.P, core.F, core.I, core.B; PLAIN = fastcore._lib.plain
FAULTS = {
    'a changed joint is not noticed by its upper body': ('if (b >= 0) q->bdirty[b] = 1; if (a >= 0) q->bdirty[a] = 1;', 'if (a >= 0) q->bdirty[a] = 1;'),
    'a changed joint is not noticed between its bodies': ('if (q->slot[j] >= 0) q->sdirty[q->slot[j]] = 1; };', '};'),
    'the fronts above a changed one are left as they were': ('if (q->par[s] >= 0) q->dirty[q->par[s]] = 1; }\n  q->done', '}\n  q->done'),
    'an old answer is used after the sum changed': ('int c = o->when[t] < 0 || o->when[t] < q->fver[s];', 'int c = o->when[t] < 0;'),
    'an old answer is used after the loads changed': ('c = memcmp(in+N*h+f, o->B+N*h+f, l) != 0;', 'c = 0;'),
    'what a changed front hands up is not passed on': ('if (redo[s] && q->par[s] >= 0) redo[q->par[s]] = 1;', ';'),
    'joints that a gust leaves out stay on': ('if (q->stamp[q->bj[e]] != st) { q->stamp[q->bj[e]] = st; set(q->bj[e], none); }', ';'),
    'joints that are off for the whole city stay on': ('for (long j = 0; j < q->nj; j++) if (q->stamp[j] != st) set(j, none);', ';'),
    'a joint without a place is looked for only if its stiffness changed': ('a != b))) lost = 1; if (!memcmp(q->k+6*j, v, 48)) return;', 'a != b)) && memcmp(q->k+6*j, v, 48)) lost = 1; if (!memcmp(q->k+6*j, v, 48)) return;'),
    'a joint that was given up holds and nobody hears of it': ('if (lost) return -4;', ';'),
}


def rebuilt(src):
    with tempfile.TemporaryDirectory() as t:
        open(t+'/k.c', 'w').write(src); subprocess.check_call(['clang', '-w', '-O2', '-DACCELERATE_NEW_LAPACK', '-shared', '-fPIC', '-o', t+'/k.dylib', t+'/k.c', '-framework', 'Accelerate']); L = C.CDLL(t+'/k.dylib'); L.keep_new.restype = C.c_void_p; L.keep_threads(4); return L


def fresh(idx, jn, ja, jb, k, f, ra, rb, d, x):
    """fast.c, from nothing."""
    loc = np.full(ja.max(initial=0)+jb.max()+2, -1, 'i4'); loc[idx] = np.arange(len(idx)); a, b = I(np.where(ja[jn] < 0, -1, loc[ja[jn]])), I(loc[jb[jn]]); s = C.c_void_p(PLAIN.solver_new(len(idx), C.c_long(len(jn)), P(a), P(b))); r = PLAIN.solver_factor(s, P(k), P(F(f[jn])), P(F(ra[jn])), P(F(rb[jn])), P(d)); u = x.copy(); PLAIN.solver_solve(s, P(u), len(u)); PLAIN.solver_free(s); return r, u


def go(K, seed, steps=40):
    """The worst gap between the two, over a run of random steps."""
    R = np.random.default_rng(seed); n = int(R.integers(8, 260)); parts = R.integers(1, 6); home = R.integers(0, parts, n); rows = [(-1, b) for b in range(n) if R.random() < .3 or b < 6]
    for b in range(n): m = np.flatnonzero(home[:b] == home[b]); rows += [(int(a), b) for a in (R.choice(m[-12:], min(len(m), int(R.integers(1, 4))), False) if len(m) else [])]
    for _ in range(n//8): a, b = sorted(R.integers(0, n, 2).tolist()); rows += [(a, b)] if a != b else []
    ja, jb = I([q[0] for q in rows]), I([q[1] for q in rows]); nj = len(rows); f = F(np.linalg.qr(R.normal(size=(nj, 3, 3)))[0].reshape(nj, 9)); ra, rb = F(R.normal(size=(nj, 3))*2), F(R.normal(size=(nj, 3))*2); stiff = F(10**R.uniform(3, 6, (nj, 1))*R.uniform(.3, 1, (nj, 6)))
    p = C.c_void_p(K.keep_new(n, C.c_long(nj), P(ja), P(jb), P(f), P(ra), P(rb))); alive = np.ones(n, bool); on = R.random(nj) < .9; dg = F(R.uniform(1, 50, (n, 6))); may = on | (R.random(nj) < .5); K.keep_order(p, P(B(alive)), P(B(may))); asked = {}; worst = 0.
    for step in range(steps):
        what = R.integers(0, 8)
        if what == 0: j = R.integers(0, nj, int(R.integers(1, 5))); stiff[j] *= 10**R.uniform(-1, 1, (len(j), 1))
        elif what == 1: on[R.integers(0, nj, int(R.integers(1, 6)))] = False
        elif what == 2: on[R.integers(0, nj, int(R.integers(1, 6)))] = True
        elif what == 3 and alive.sum() > 5: alive[R.choice(np.flatnonzero(alive), int(R.integers(1, 4)), False)] = False
        elif what == 4: dg[R.integers(0, n, 3)] *= R.uniform(.5, 2)
        elif what == 5: K.keep_order(p, P(B(alive)), P(B(on)))                       # only what holds now: what comes back later must be noticed
        elif what == 6: K.keep_order(p, P(B(alive)), P(B(on & (R.random(nj) < .9))))      # a joint that still holds, as stiff as before, has no place in the new order
        ok = on & alive[jb] & ((ja < 0) | alive[ja]); whole = R.random() < .75
        if whole: idx = np.flatnonzero(alive | (R.random(n) < .02)); jn = np.flatnonzero(ok)
        else: h = home == R.integers(0, parts); h |= R.random(n) < .1; h &= alive; idx = np.flatnonzero(h); jn = np.flatnonzero(ok & h[jb] & ((ja < 0) | h[ja])); jn = jn[R.random(len(jn)) < .9]
        if not len(idx): continue
        idx = I(idx); jn = np.ascontiguousarray(jn, 'i8'); k = F(stiff[jn]); d = F(np.where(alive[idx][:, None], dg[idx], 1)); args = (p, len(idx), P(idx), C.c_long(len(jn)), P(jn), P(k), P(d), int(whole)); r = K.keep_factor(*args)
        if r == -4: K.keep_order(p, P(B(alive)), P(B(np.ones(nj, bool)))); r = K.keep_factor(*args)
        for _ in range(int(R.integers(1, 4))):
            place = int(R.choice([-1, 0, 1, 2, 9, 31])) if whole else -1; m = int(R.integers(1, 5)); old = asked.get(place); x = np.zeros((m, n, 6)); x[:] = R.normal(size=(m, n, 6))*(R.random((1, n, 1)) < R.choice([.05, 1.]))
            if old is not None and R.random() < .7: x = old.copy(); m = len(x); i = R.integers(0, n, 2); x[:, i] += R.random() < .5
            asked[place] = x.copy(); x = F(np.where(alive[idx][None, :, None], x[:, idx], 0)); u = x.copy(); r1 = K.keep_solve(p, len(idx), P(idx), P(u), m, place); r2, v = fresh(idx, jn, ja, jb, k, f, ra, rb, d, x)
            if r or r1 or r2: return np.inf if not r2 else worst
            worst = max(worst, float(np.abs(u-v).max()/(np.abs(v).max()+1e-30)))
            if not np.isfinite(worst): return np.inf
    K.keep_free(p); return worst


EARLY = ("N = Q[0, :, 0]; w = ", "N = Q[:, :, 0].min(0); w = ")      # what only rests now lifts if ANY load case pulls it up: a rule that needs all of them at once
ASK = """import sys, json; sys.path[:0] = [sys.argv[1]+'/collapse-fast', sys.argv[1]+'/collapse', sys.argv[2]]; import numpy as np, core, fastcore, own
assert core.__file__.startswith(sys.argv[1]) and fastcore.HERE.startswith(sys.argv[1]), 'not the copies'
q = lambda *a: None; out = []
for n, d, k in own.cities():
    row = []
    for m in (core, fastcore):
        c = m.City(json.loads(json.dumps(d)), log=q)
        try: r = m.Run(c, log=q).go(); row.append([r.fell.tolist(), [round(float(x), 6) for x in np.minimum(r.view['use'], 9)], [e for e in c.err if 'NOT COMPARED' in e]])
        except RuntimeError as e: row.append(['error', str(e), []])
    out.append(row)
print(json.dumps(out))"""


def hole():
    """Two blocks, one on the other, and a joint that holds but has no place in the order: keep.c must say so (-4), else the upper block hangs from the earth. One case it does not see: fastcore.py must refuse that one."""
    K = fastcore.K; ja, jb = I([-1, 0]), I([0, 1]); f = F(np.stack([np.eye(3)[[1, 0, 2]]]*2).reshape(2, 9)); ra, rb = F([[0, 0, 0], [0, .5, 0]]), F([[0, -.5, 0], [0, -.5, 0]]); k = F(np.full((2, 6), 1e6)); d = F(np.full((2, 6), .05)); bad = 0
    def fac(p, idx, jn, whole): idx = I(idx); j = np.array(jn, 'i8'); return K.keep_factor(p, len(idx), P(idx), C.c_long(len(j)), P(j), P(F(k[j])), P(F(d[:len(idx)])), whole)
    for what, first, idx, jn, whole in (('held, then an order without it, the whole', 1, [0, 1], [0, 1], 1), ('never held, asked twice', 0, [0, 1], [0, 1], 1), ('held, then an order without it, a part that names it', 1, [1], [1], 0)):
        p = C.c_void_p(K.keep_new(2, C.c_long(2), P(ja), P(jb), P(f), P(ra), P(rb))); yes = np.ones(2, bool)
        if first: K.keep_order(p, P(B(yes)), P(B(yes))); fac(p, [0, 1], [0, 1], 1)
        K.keep_order(p, P(B(yes)), P(B(np.array([True, False])))); r = 0 if first else fac(p, [0, 1], [0, 1], 1); r = fac(p, idx, jn, whole); K.keep_free(p); bad += r != -4; print('refused ' if r == -4 else 'ACCEPTED', 'a joint without a place in the order: '+what)
    return bad


def bits(planted=False):
    """Whole runs of real cases, once as they are and once with everything forgotten at each step (keep_forget): the same to the last bit, with no other tester asked. Many rounds, which random steps on small heaps do not have."""
    import both; L = [(n, d, k) for s in ('feet', 'own', 'fooled') for n, d, k in getattr(both, s+'_')()]; plain = fastcore.K

    def run(d, k, forget):
        fastcore.K.keep_forget(forget); c, k = both.made(fastcore.City, d, k); r = fastcore.Run(c, log=lambda *a: None, **k); sums = []; old = r.limits
        def limits(dyn): sums.append(r.Q.copy()); return old(dyn)
        r.limits = limits; r.go(); fastcore.K.keep_forget(0); return r.fell, sums

    def off():
        n = 0; most = 0
        for name, d, k in L:
            a, b = run(d, k, 0), run(d, k, 1); most = max(most, len(a[1])); n += not ((a[0] == b[0]).all() and len(a[1]) == len(b[1]) and all(np.array_equal(x, y) for x, y in zip(a[1], b[1])))
        return n, most
    n, most = off(); print('right ' if not n else 'WRONG ', f'{len(L)} whole runs of up to {most} rounds, what is kept against everything afresh: {n} differ in any bit of any sum'); bad = n > 0
    if planted:
        src = open(fastcore.HERE+'/keep.c').read()
        for what, (a, b) in FAULTS.items():
            assert src.count(a) == 1, what; fastcore.K = rebuilt(src.replace(a, b))
            try: n, _ = off(); word = f'{n} runs differ'
            except RuntimeError as e: n = 1; word = str(e)
            print('noticed ' if n else 'MISSED  ', what+': '+word); bad += not n; fastcore.K = plain
    return bad


def early():
    """In a copy of both folders, with the fingerprint of today's files beside a core.py that has since been changed."""
    top = os.path.dirname(fastcore.HERE); bad = 0
    with tempfile.TemporaryDirectory() as t:
        for d in ('collapse', 'collapse-fast', 'city'): os.mkdir(f'{t}/{d}')
        for f in ('collapse/fast.c', 'collapse/build.py', 'collapse-fast/fastcore.py', 'collapse-fast/keep.c', 'city/teststand.py'): shutil.copy(f'{top}/{f}', f'{t}/{f}')
        json.dump(dict(files=fastcore.prints()), open(t+'/collapse-fast/passed.json', 'w')); src = open(top+'/collapse/core.py').read(); assert src.count(EARLY[0]) == 1
        for what, text in (('core.py as it was', src), ('core.py that reads the loads too early', src.replace(*EARLY))):
            open(t+'/collapse/core.py', 'w').write(text)
            for how in ('0', '1'):
                p = subprocess.run([sys.executable, '-B', '-c', ASK, t, fastcore.HERE], env=dict(os.environ, FASTCORE_COMPARING=how), capture_output=True, text=True); assert not p.returncode, p.stderr[-2000:]
                L = json.loads(p.stdout.splitlines()[-1]); same = sum(a[:2] == b[:2] for a, b in L); said = sum(bool(b[2]) for a, b in L); new = text != src; ok = (same == len(L) and said == (len(L) if new else 0)) if how == '0' else (same < len(L)) == new; bad += not ok
                print(f"{'right ' if ok else 'WRONG '} {what}, {'as both.py runs it, short cuts on' if how == '1' else 'as anybody runs it'}: {same} of {len(L)} the same as that core.py, {said} marked NOT COMPARED")
    return bad


def notices(K, rounds): return next(((s, w) for s in range(rounds) for w in [go(K, s)] if not w < 1e-6), None)


if __name__ == '__main__':
    A = dict(a.split('=') for a in sys.argv[1:] if '=' in a); N = int(A.get('rounds', 60)); W = [go(fastcore.K, s) for s in range(N)]; bad = sum(not w < 1e-6 for w in W); print(f'{N} random runs of 40 steps: worst gap to fast.c {max(W):.1e} of the largest movement, {bad} over a millionth')
    if 'breaks' in sys.argv:
        src = open(fastcore.HERE+'/keep.c').read()
        for name, (a, b) in FAULTS.items(): assert src.count(a) == 1, (name, src.count(a)); q = notices(rebuilt(src.replace(a, b)), N); bad += q is None; print(f'{"noticed" if q else "MISSED "}  {name}{f": run {q[0]}, gap {q[1]:.1e}" if q else ""}')
    import both; name, d, k = next(both.own_()); quiet = lambda *a: None

    def refused(what, spoil):
        global bad
        c = fastcore.City(d, log=quiet); r = fastcore.Run(c, log=quiet); undo = spoil(r)
        try: r.go(); ok = False
        except RuntimeError as e: ok = True; what += f': {e}'
        undo(); bad += not ok; print('refused ' if ok else 'ACCEPTED', what)
    def nan(r): c = r.c; c.jf = c.jf.copy(); c.jf[-1] = np.nan; return lambda: None
    def forgets(r): r._push_over = lambda *a: fastcore.Run.__mro__[1]._push_over(r, *a); return lambda: None      # goes round fastcore.py's own
    x, y = fastcore.Run(fastcore.City(d, log=quiet), log=quiet), fastcore.Run(fastcore.City(d, log=quiet), log=quiet); y._push_over = lambda *a: fastcore.Run._push_over(y, *a); x.go(); y.go(); ok = (x.fell == y.fell).all() and np.array_equal(x.first['Q'], y.first['Q']); bad += not ok; print('right ' if ok else 'WRONG ', 'a method put round _push_over: the same answer to the last bit')
    refused('a joint whose direction is not a number', nan); refused('core.py no longer comes by the place where the wind and the crowd are worked out', forgets)
    import both; name, d, k = next(q for q in both.feet_() if q[0] == 'random legs 175')
    def reorder(r): old = r.gusts; r.gusts = lambda: (r.kept.order(r.alive, r.on & (np.arange(r.c.nj) % 7 > 0)), old())[1]; return lambda: None
    refused('a gust summed straight after a new order', reorder); bad += hole()
    if 'breaks' in sys.argv: bad += early()
    bad += bits('bits' in sys.argv)
    sys.exit(bad > 0)
