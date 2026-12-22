"""The repaired tester, made quick enough for the whole city. It has no rules of its own.

    import fastcore
    c = fastcore.City(city); r = fastcore.Run(c).go(); r.summary(), r.report()      # just as with core.py

It loads ../collapse/core.py as it stands and changes nothing in it. core.py hands its equations to a small library; here it gets another one, keep.c, that solves the same
equations exactly but keeps its work, and redoes only what changed since the last time. So there is one set of rules, and what is mended in core.py is mended here.
both.py compares the two. To run any program that says "import core" with this one instead, change nothing in it:

    python fastcore.py PROGRAM.py its own words...       e.g. python ../collapse-fast/fastcore.py teststand.py prow"""
import ctypes as C, hashlib, importlib.util, json, os, subprocess, sys, tempfile, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)


def prints():
    """What an answer rests on: the rules, their library, the solver, and this file."""
    return {f: hashlib.sha256(open(f'{ROOT}/{f}', 'rb').read()).hexdigest()[:16] for f in ('collapse/core.py', 'collapse/fast.c', 'collapse-fast/keep.c', 'collapse-fast/fastcore.py')}


PASSED = HERE+'/passed.json'      # written by both.py when it has found the two testers the same
CHANGED = sorted(f for f, h in prints().items() if h != (json.load(open(PASSED))['files'] if os.path.exists(PASSED) else {}).get(f))
COMPARING = os.environ.get('FASTCORE_COMPARING') == '1'      # both.py is at work: every short cut is on, as that is what it has to judge
SHORT = COMPARING or not CHANGED      # short cuts that lean on how core.py is written are taken only with a core.py that both.py has passed
# Lines of core.py that say the same in less time: it looks through every contact for each joint that is asked for, two minutes in a city with 130,000 joints. If core.py no longer has them, it runs as it is.
QUICKER = [("z = key == min(x, y)*n_+max(x, y); ty = q['type']", "z = _order[np.searchsorted(_sorted, min(x, y)*n_+max(x, y)):np.searchsorted(_sorted, min(x, y)*n_+max(x, y), 'right')]; ty = q['type']"),
           ("if not z.any(): self.err.append(f\"joint between", "if not len(z): self.err.append(f\"joint between"),
           ("if ty == 'anchor': anchor |= z", "if ty == 'anchor': anchor[z] = True"),
           ("key = np.minimum(A_, B_)*n_+np.maximum(A_, B_)\n", "key = np.minimum(A_, B_)*n_+np.maximum(A_, B_); _order = np.argsort(key, kind='stable'); _sorted = key[_order]\n")]


def _core():
    """A copy of core.py of its own, so that the plain one can be used beside it."""
    f = ROOT+'/collapse/core.py'; m = importlib.util.module_from_spec(importlib.util.spec_from_file_location('core_kept', f)); src = open(f).read()
    if not SHORT: pass
    elif all(src.count(a) == 1 for a, _ in QUICKER):
        for a, b in QUICKER: src = src.replace(a, b)
    else: print('fastcore.py: core.py has changed, so a big city is read slowly. Look at QUICKER', file=sys.stderr)
    exec(compile(src, f, 'exec'), m.__dict__); return m


core = _core()
F, I, P = core.F, core.I, core.P
THREADS = int(os.environ.get('MINI_THREADS') or os.environ.get('THREADS') or 5)


def _keep():
    src, so = HERE+'/keep.c', HERE+'/keep.dylib'
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(src):
        with tempfile.TemporaryDirectory(dir=HERE) as t: subprocess.check_call(['clang', '-O3', '-mcpu=native', '-DACCELERATE_NEW_LAPACK', '-shared', '-fPIC', '-o', t+'/keep.dylib', src, '-framework', 'Accelerate']); os.replace(t+'/keep.dylib', so)
    L = C.CDLL(so); L.keep_new.restype = C.c_void_p; L.keep_threads(THREADS); return L


K = _keep(); FEW = .75     # when what hangs together has come apart to this share of what it was, the order of elimination is made afresh


class Kept:
    """The sum for one run of one city: every block that can move, every joint it could ever have."""
    def __init__(self, run):
        c = self.c = run.c; self.p = C.c_void_p(K.keep_new(c.nb, C.c_long(c.nj), P(I(np.where(c.earth, -1, c.ja))), P(I(c.jb)), P(F(c.jf.reshape(-1, 9))), P(F(c.arm_a)), P(F(c.arm_b)))); self.lump = 0; self.orders = 0; self.step = 0

    def size(self, alive, may):
        c = self.c; j = np.flatnonzero(may & ~c.earth); lab = core.connected_components(core.csr_matrix((np.ones(len(j), 'i1'), (c.ja[j], c.jb[j])), (c.nb, c.nb)), False)[1]; return float((np.bincount(lab[alive]).astype(float)**1.5).sum())

    def look(self, run):
        """Before each round: has the city come apart enough for a new order? Only joints that hold, or may yet be leant on, or that weight has lifted and a gust may press shut again, count."""
        c = self.c; may = run.on | c.lean & ~run.tried & run.alive[c.jb] & run.alive[c.ja] | run._open(); z = self.size(run.alive, may); self.step = 0
        if not self.lump or z < FEW*self.lump: self.order(run.alive, may); self.lump = z

    def order(self, alive, may):
        r = K.keep_order(self.p, P(core.B(alive)), P(core.B(may))); self.orders += 1; self.bare = True      # until a whole sum has gone through the new order
        if r: raise RuntimeError(f'no order of elimination ({r})')

    def facts(self): o = np.zeros(16); K.keep_facts(self.p, P(o)); return dict(zip(('bodies', 'fronts', 'bytes', 'more', 't_order', 't_blocks', 't_factor', 't_solve', 'fronts_done', 'factors', 'solves', 'top', 'jobs', 'trees', 'work', 'skipped'), o.tolist()), orders=self.orders)

    def __del__(self):
        if self.p: K.keep_free(self.p); self.p = None


class Lib:
    """What core.py sees as its library: fast.c for everything but the solving."""
    def __init__(self, plain): self.plain, self.open, self.n, self.put_off = plain, {}, 0, False

    def __getattr__(self, name): return getattr(self.plain, name)

    def contacts(self, n, pos, half, rot, flat, pc, near, out):
        """A drawing with "rock_apart" asks only what touches rock, never for a sum: rock against rock is then not looked for. The library leaves out touches inside one piece, so all rock goes in as one piece.
        In a sum it is needed: a strip that two overlapping posts of rock both touch counts once. See lighter()."""
        city = sys._getframe(1).f_locals.get('self')
        if city is not None and getattr(city, 'data', {}).get('rock_apart') and len(city.isground) == n: one = I(np.where(city.isground, -1, city.pc)); pc = P(one)
        return self.plain.contacts(n, pos, half, rot, flat, pc, near, out)

    def solver_new(self, n, nj, ja, jb):
        """core.py numbers the bodies of each sum afresh. Which blocks and joints of the city they are is read from the caller, and checked against what it handed over."""
        f = sys._getframe(1); run = f.f_locals['self']; whole = f.f_code.co_name == 'solve'; idx, jn = (run.idx, run.jn) if whole else (f.f_locals['idx'], f.f_locals['jn']); c = run.c; nj = getattr(nj, 'value', nj)
        a, b = (np.ctypeslib.as_array(C.cast(x, C.POINTER(C.c_int)), (nj,)) if nj else np.zeros(0, 'i4') for x in (ja, jb))
        if len(idx) != n or len(jn) != nj or (idx[b] != c.jb[jn]).any() or (np.where(a < 0, -1, idx[a]) != np.where(c.earth[jn], -1, c.ja[jn])).any(): raise RuntimeError('fastcore.py does not understand how core.py numbers its blocks any more')
        if not hasattr(run, 'kept'): run.kept = Kept(run)
        self.n += 1; self.open[self.n] = (run, I(idx).copy(), np.ascontiguousarray(jn, 'i8').copy(), whole); return self.n

    def solver_free(self, s): self.open.pop(getattr(s, 'value', s), None)

    def solver_factor(self, s, k, f, ra, rb, d):
        run, idx, jn, whole = self.open[s.value]; q = run.kept
        if whole and sys._getframe(1).f_locals.get('it', 0) == 0: q.look(run)
        if not whole and q.bare: raise RuntimeError('fastcore.py: a part is asked for straight after a new order. keep.c would not say if a joint of the rest has no place in it')
        r = K.keep_factor(q.p, len(idx), P(idx), C.c_long(len(jn)), P(jn), k, d, int(whole))
        if r == -4: q.order(run.alive, np.ones(run.c.nj, bool)); q.lump = 0; r = K.keep_factor(q.p, len(idx), P(idx), C.c_long(len(jn)), P(jn), k, d, int(whole))
        if not r: q.bare = False      # after -4 every joint has a place
        return r

    def solver_solve(self, s, x, m):
        run, idx, jn, whole = self.open[s.value]; q = run.kept; place = -1
        if SHORT and whole and m > 3 and not self.put_off:                                                  # core.py asks for every load case each time it lets something lift, and looks at the first alone until nothing lifts any more: the rest is worked out then, once
            f = sys._getframe(1).f_locals; u = f.get('u')
            if u is not None and u.shape == (m, len(idx), 6) and u.ctypes.data == x.value: run.later = (s, u, u[1:].copy()); u[1:] = np.nan; m = 1; place = 0      # not a number until they are worked out, so that nothing can take them for no load
        elif whole: q.step = 1 if self.put_off else q.step+1; place = q.step if q.step < 32 else -1      # each question of a round has its own place in the memory
        if K.keep_solve(q.p, len(idx), P(idx), x, m, place): raise RuntimeError('solve failed')
        if len(idx) and not np.isfinite(np.ctypeslib.as_array(C.cast(x, C.POINTER(C.c_double)), (m*len(idx)*6,)).sum()): raise RuntimeError('the solver gave something that is not a number')      # it would count as not over any limit

    def solver_size(self, s): return self.open[s.value][0].kept.facts()['bytes']/8


class Quick:
    """numpy, but for the few sums that core.py does over every joint for every mixture of loads: the same sums, by Apple's library."""
    def __getattr__(self, n): return getattr(np, n)

    @staticmethod
    def einsum(what, *a, **k):
        if what == 'mc,cjk->mjk' and a[1].flags.c_contiguous: return (a[0]@a[1].reshape(len(a[1]), -1)).reshape(len(a[0]), *a[1].shape[1:])
        if what == 'c,cbk->bk' and a[1].flags.c_contiguous: return (a[0]@a[1].reshape(len(a[1]), -1)).reshape(a[1].shape[1:])
        return np.einsum(what, *a, **k)


_lib = Lib(core.lib()); core.lib = lambda: _lib; core.np = Quick()
KIND, MAT, SHELL, WORK, near_miss, load = core.KIND, core.MAT, core.SHELL, core.WORK, core.near_miss, core.load


def hilly(core_):
    """The City of a tester with the word "hill" that teststand.py adds to it: read from there, so that it is written down once."""
    src = open(ROOT+'/city/teststand.py').read(); a = src.index('class City('); space = dict(core=core_, np=np); exec(src[a:src.index('CAVE=', a)], space); return space['City']


def lighter(teststand):
    """teststand.py reads the city once more with its posts of rock at full height, only to name the pieces that lost their rock when it was cut to the hill. Uncut, the posts run through each other: 34 GB of touches in the city of 22 December. Here that one reading goes without rock against rock; the names stay the same."""
    old = teststand.feet_lost; teststand.feet_lost = lambda d, c, uncut: old(dict(d, rock_apart=True), c, uncut)


class Run(core.Run):
    """core.py's own, but for the moment at which the load cases that were put off are worked out: before it looks at leaning, the first thing that needs them."""
    later = None

    def go(self):
        """A run that is cut short by the limit on rounds never reads as "stands": it is an error, and the lanes print those."""
        self.c.err[:] = [e for e in self.c.err if not str(e).startswith(('NOT COMPARED', 'NOT FINISHED'))]      # said by a run before on the same city
        try: r = super().go()
        finally: self.__dict__.pop('kept', None)      # half a gigabyte for a city, and nobody asks it again
        if CHANGED and not COMPARING: self.c.err.append(f'NOT COMPARED: {", ".join(CHANGED)} changed since both.py last found this tester the same as the repaired one. Run both.py'); print('fastcore.py:', self.c.err[-1], file=sys.stderr)
        if self.stopped: self.c.err.append(f'NOT FINISHED: things still gave way after {self.max_rounds} rounds, so this is no verdict'); print('fastcore.py:', self.c.err[-1], file=sys.stderr)
        return r

    def solve(self, rnd):
        super().solve(rnd)
        if self.later is not None: raise RuntimeError('fastcore.py put off the wind and the crowd, and core.py never came by the place where they are worked out')

    def _push_over(self, *a):
        if self.later is not None:      # whoever asks, also a method that somebody has put round this one: they are put off only inside solve()
            s, u, f = self.later; self.later = None; _lib.put_off = True
            try: _lib.solver_solve(s, P(f), len(f)); u[1:] = f
            finally: _lib.put_off = False
        return super()._push_over(*a)


City = hilly(core); core.Run = Run


def use():
    """From here on "import core" gives this one."""
    sys.modules['core'] = core; return core


if __name__ == '__main__':
    import runpy
    if len(sys.argv) < 2: sys.exit(__doc__)
    sys.modules['fastcore'] = sys.modules['__main__']; use(); sys.argv = sys.argv[1:]; sys.path[0] = os.path.dirname(os.path.abspath(sys.argv[0])); runpy.run_path(sys.argv[0], run_name='__main__')
