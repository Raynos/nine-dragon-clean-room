"""Do core.py and fastcore.py tip to the same side where a hair decides?

    python shaken.py [cases=10] [shakes=20]

Every small city of both.py is worked out once by core.py, which notes how near any joint or block came to its limit
in any round. The nearest ones, and the cases known to be torn, are then shaken by both testers with the same random
numbers, in two strengths:
  last digit    weights and stiffness off by a ten-trillionth. Only an exact tie can tip from that
  to the limit  weights, wind and stiffness off by about as much as the case is from its limit, so that it does tip
For each shake: do the same number of blocks fall? If not, on whose side do fewer fall? A tester that leans to the kind
side shows it here even where every single case of both.py agrees.
Last, the same with a fastcore.py that is spoilt on purpose: its city weighs less by the distance to the limit. If that
does not show as kinder, the test proves nothing."""
import collections, os, sys
os.environ['VECLIB_MAXIMUM_THREADS'] = '1'
import both, core, fastcore
import numpy as np
SETS = ['fooled', 'sweep', 'cases', 'own', 'rings', 'loose', 'legs', 'ledge', 'rows', 'cast', 'feet']; TORN = ('row 7',)


def near(d, run):
    """The least distance of anything to its limit, in any round or look at the gusts, as a share of the limit."""
    best = [9.]
    def note(x, limit): x = np.asarray(x, float).ravel(); x = x[np.isfinite(x) & (x > 0)]; best[0] = min(best[0], np.abs(x/limit-1).min(initial=9.))
    class Near(core.Run):
        def limits(self, *a, **k): out = super().limits(*a, **k); note(out[0][self.on], 1); note(self.rho[self.alive], .95); return out

        def gusts(self):
            g = super().gusts()
            if g is not None: note(g[0][self.on], 1)
            return g
    c, run = both.made(both.TRUE, d, run); r = Near(c, log=both.quiet, **run); r.go(); return best[0]


def shake(City, Run, d, run, seed, size, less=0.):
    c, run = both.made(City, d, run); R = np.random.default_rng(seed); w, x, z = (1+size*R.standard_normal(3)) if size > 1e-12 else (1, 1, 1); c.dead = c.dead*w*(1-less)*(1+size*R.standard_normal(len(c.dead))); c.k = c.k*(1+size*R.standard_normal(c.k.shape))
    g = c.gale; c.gale = lambda *a: tuple(q*e for q, e in zip(g(*a), (x, z))); c.wx, c.wz = c.wx*x, c.wz*z
    r = Run(c, log=both.quiet, **run).go(); return int((r.fell >= 0).sum()), bool(r.verdict)


def main(cases=10, shakes=20):
    all_ = []
    for s in SETS:
        for name, d, run in getattr(both, s+'_')(): all_.append((near(d, run), f'{s}: {name}', d, run))
    all_.sort(key=lambda q: q[0]); pick = all_[:cases]; pick += [q for q in all_[cases:] if q[1].endswith(TORN)]; tot = {}
    print(f'{len(all_)} cities; nearest to a limit {all_[0][0]:.1e}, the {cases}th {all_[cases-1][0]:.1e}, half of them nearer than {all_[len(all_)//2][0]:.1e}\n')
    for far, name, d, run in pick:
        print(f'{name[:88]}, {far:.1e} from a limit')
        for what, size, less in (('last digit', 1e-13, 0), ('to the limit', max(2*far, 1e-13), 0), ('fastcore.py spoilt: lighter', max(2*far, 1e-13), max(2*far, 1e-9))):
            A = [shake(both.TRUE, core.Run, d, run, s, size) for s in range(shakes)]; B = [shake(fastcore.City, fastcore.Run, d, run, s, size, less) for s in range(shakes)]; t = tot.setdefault(what, collections.Counter())
            same, kind, hard = sum(a == b for a, b in zip(A, B)), sum(b[0] < a[0] for a, b in zip(A, B)), sum(b[0] > a[0] for a, b in zip(A, B)); loud = sum(b[0] < a[0] and b[1] for a, b in zip(A, B)); t.update(n=shakes, same=same, kinder=kind, harder=hard, loud=loud, a=sum(a[0] > 0 for a in A), b=sum(b[0] > 0 for b in B))
            show = lambda L: ', '.join(f'{n} fall{"" if v else " (no verdict)"} {k}x' for (n, v), k in sorted(collections.Counter(L).items()))
            print(f'   {what:28} core.py {show(A)} | fastcore.py {show(B)} | shake by shake: {same} the same, {kind} kinder, {hard} harder', flush=True)
    print()
    for what, t in tot.items(): print(f'{what}: of {t["n"]} shakes something falls in {t["a"]} by core.py, in {t["b"]} by fastcore.py; shake by shake {t["same"]} the same, {t["kinder"]} kinder ({t["loud"]} of them called an answer), {t["harder"]} harder')
    t = tot['fastcore.py spoilt: lighter']; ok = t['kinder'] > t['harder']; print('The spoilt one shows as kinder' if ok else 'THE SPOILT ONE DOES NOT SHOW: this test proves nothing'); return not ok


if __name__ == '__main__': o = dict(a.split('=') for a in sys.argv[1:]); sys.exit(main(**{k: int(v) for k, v in o.items()}))
