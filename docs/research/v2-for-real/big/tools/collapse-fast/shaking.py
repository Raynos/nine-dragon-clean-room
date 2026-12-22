"""Does the answer still hold when every weight is off by a thousandth? One reading of the city, then the run as drawn and five shaken ones.

    python collapse-fast/shaking.py teststand.py 'arch*'         any script that says "import core", as with fastcore.py
    SHAKE=5 SHAKE_BY=0.001 SHAKE_CORE=1                        how often, by how much, and with core.py itself instead of fastcore.py
    python collapse-fast/shaking.py check

The run as drawn is what the script gets and prints. Before it, a line for each shaken run and one that sums them up are
printed. The seeds are fixed, 0 to 4: the same city gives the same lines. Each shake puts a normal error of the given
size on the weight of every block, and one of the same size on all blocks together: small errors block by block even out
over a large house, the common one does not. Wind, crowd, stiffness and strength stay as they are.
STANDS EVERY TIME needs 0 fallen and verdict True as drawn and in every shake. Anything else is said by name."""
import collections, os, sys, time
os.environ['VECLIB_MAXIMUM_THREADS'] = '1'
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path[:0] = [HERE, ROOT+'/collapse']; sys.dont_write_bytecode = True
import numpy as np


def errors(n, seed, by): R = np.random.default_rng(seed); return (1+by*R.standard_normal())*(1+by*R.standard_normal(n))


def shaking(Run, times, by, say=print):
    """The class Run, whose go() works the city out as drawn and then shaken. What it returns is the run as drawn. `shaken` on it holds the rest: [(seed, fallen, verdict, {piece: blocks}, seconds)]."""
    class Shaking(Run):
        alone = False      # a shaken run is of the very class the script made, so that a stricter verdict of its own (teststand.py has one) holds for it too

        def go(self):
            if self.alone: return super().go()
            r = super().go(); c = self.c; dead = c.dead; errs = list(c.err); down = lambda q: collections.Counter(c.pieces[p]['id'] for p in c.pc[q.fell >= 0]); L = []; opt = dict(self.asked)
            try:
                for seed in range(times):
                    t = time.time(); c.dead = dead*errors(c.nb, seed, by); q = type(self)(c, **opt); q.alone = True; q.go(); L.append((seed, int((q.fell >= 0).sum()), bool(q.verdict), dict(down(q)), time.time()-t))
            finally: c.dead = dead; c.err[:] = errs
            r.shaken = L; own = (int((r.fell >= 0).sum()), bool(r.verdict)); ok = own == (0, True) and all(x[1:3] == (0, True) for x in L); say(f'   as drawn: {own[0]} of {c.nb} fall, verdict {own[1]}')
            for seed, n, v, who, took in L: say(f'   shaken {seed}, weights off by {by:g}: {n} fall, verdict {v}, {took:.1f} s'+(f'; {", ".join(f"{i} {k}" for i, k in collections.Counter(who).most_common(6))}' if who else ''))
            say(f'   {"STANDS EVERY TIME" if ok else "DOES NOT STAND EVERY TIME"}: 0 fall with verdict True in {sum(x[1:3] == (0, True) for x in L)} of {len(L)} shaken runs, fallen {min([x[1] for x in L]+[own[0]])} to {max([x[1] for x in L]+[own[0]])}'); return r

        def __init__(self, c, **k): self.asked = {q: v for q, v in k.items()}; super().__init__(c, **k)
    return Shaking


def check():
    """Row 7, which hangs on a hair: must not come out as steady in either tester. The dam and a plain house must. The city is left as it was."""
    import both, core, fastcore; bad = 0; rows = {n: (d, k) for n, d, k in both.rows_()}; from build import Build
    b = Build('b'); b.rock(0, 0, 60, 60, 0, 'rock'); b.add('foundation', 'pad', foot=(0, 0, 0), size=(4, 8, 4), group='t'); import json
    dam = json.load(open(HERE+'/feet/dam.json')); dam = dam.get('city', dam) if isinstance(dam, dict) else dam
    for name, (d, k), must in (('row 7', rows['row 7'], False), ('a block on rock', (b.d, {}), True), ('the dam', (dam, {}), True)):
        for who, City, Run in (('core.py', both.TRUE, core.Run), ('fastcore.py', fastcore.City, fastcore.Run)):
            c, run = both.made(City, d, k); was = c.dead.copy(); out = []; r = shaking(Run, 5, 1e-3, out.append)(c, log=both.quiet, **run).go(); ok = out[-1].strip().startswith('STANDS') == must and np.array_equal(was, c.dead)
            again = [x[1:4] for x in shaking(Run, 5, 1e-3, both.quiet)(c, log=both.quiet, **run).go().shaken] == [x[1:4] for x in r.shaken]; bad += not (ok and again); print(f'{name}, {who}: {out[-1].strip()}'+('' if ok else '  WRONG')+('' if again else '  WRONG: not the same a second time'))
    print(bad, 'wrong'); return bad


if __name__ == '__main__':
    import runpy
    if len(sys.argv) < 2: sys.exit(__doc__)
    if sys.argv[1] == 'check': sys.exit(check() > 0)
    if os.environ.get('SHAKE_CORE') == '1': import core
    else: import fastcore; core = fastcore.use()
    core.Run = shaking(core.Run, int(os.environ.get('SHAKE', '5')), float(os.environ.get('SHAKE_BY', '0.001')), lambda *a: print(*a, file=sys.__stdout__, flush=True))
    sys.argv = sys.argv[1:]; sys.path.insert(0, os.path.dirname(os.path.abspath(sys.argv[0]))); runpy.run_path(sys.argv[0], run_name='__main__')
