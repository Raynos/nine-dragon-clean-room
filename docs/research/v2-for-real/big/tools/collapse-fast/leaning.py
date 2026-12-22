"""Is the extra load from leaning counted? core.py drops it for a whole city when one figure anywhere passes .95 (`wild` in Run.solve), and says nothing. A run where nothing falls is only proved where it was counted.

    python leaning.py FOLDER [name=parts ...] [mend=1]     runs parts of the skeleton in FOLDER (city/ or a copy with its pieces.json) and tells, round by round, whether it was dropped and which block did it
    dropped(r)                                             for any finished run of core.py or fastcore.py: was it dropped in the last round?

mend=1: the same runs once more with the switch for each building by itself, set only by blocks that core.py itself then calls falling. A TRIAL, not core.py's rule. core.py is not changed: its text is read, and one method is made anew for this run only."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
A = "wild |= bool((rho >= .95).any()); rho = np.where(same < 0, 0, rho)"
B = "uu = F(u if wild else tot)"


def dropped(r): return bool(np.array_equal(r.u, r.lin))


def watch(core, Base, mend=False):
    """core.py's Run.solve, saying what set the switch; with mend, one switch for each building."""
    src = open(core.__file__).read(); i = src.index('    def solve(self, rnd'); src = 'class X:\n'+src[i:src.index('\n    def ', i+10)]+'\n'
    for a in (A, B): assert src.count(a) == 1, 'core.py has changed: look at leaning.py'
    src = src.replace(A, "raw = rho; wild |= bool((rho >= .95).any()); rho = np.where(same < 0, 0, rho); self.seen.append((it, m, raw, same < 0, s1/np.maximum(ref[st], 1e-12)))")
    src = src.replace(B, "own = np.isin(lab, np.unique(lab[self.rho[m] >= .95])); self.lean_round(wild, m, mild); uu = F("+("np.where(own[None, :, None], u, tot)" if mend else "u if wild else tot")+")")
    space = {}; exec(compile(src, core.__file__, 'exec'), core.__dict__, space); solve = space['X'].__dict__['solve']; plain = [k for k in Base.__mro__ if 'solve' in k.__dict__][-1]

    class Watched(Base):
        def __init__(self, *a, **k): super().__init__(*a, **k); self.seen = []; self.leans = []

        def solve(self, rnd):
            self.seen = []; old = plain.solve; plain.solve = solve
            try: return super().solve(rnd)
            finally: plain.solve = old

        def lean_round(self, wild, m, mild):
            """Kept for each sum: which blocks passed .95, in which pass, and why core.py does not call them falling."""
            who, kinds, all_ = [], {}, set()
            for it, m_, raw, back, move in self.seen:
                z = np.flatnonzero(raw >= .95)
                for q in z[np.argsort(-raw[z])]:
                    k = 'falls' if self.rho[m_[q]] >= .95 else 'hangs, steadied by its load' if back[q] else 'hardly moves' if mild[q] else 'only in an early pass'
                    if m_[q] not in all_: all_.add(int(m_[q])); kinds[k] = kinds.get(k, 0)+1; who.append((it+1, int(m_[q]), float(raw[q]), k, float(move[q])))
            some = [w for k in kinds for w in [x for x in who if x[3] == k][:3]]; self.leans.append(dict(wild=wild, by=len(all_), kinds=kinds, rho=float(self.rho[m].max(initial=0)), at=int(m[self.rho[m].argmax()]) if len(m) else 0, who=some))
    return Watched


def say(r, ids):
    """The lines for a table: of the last sum, on which a zero rests, and how often before."""
    L = r.leans; z = L[-1]; c = r.c
    return [f"Leaning load in the last round: {'DROPPED, a zero is open' if z['wild'] else 'counted'}. Dropped in {sum(q['wild'] for q in L)} of {len(L)} sums. Highest figure that counts, last round: {z['rho']:.2f} at {ids[c.pc[z['at']]]}"]+([f"   set by {z['by']} blocks: {', '.join(f'{v} {k}' for k, v in z['kinds'].items())}"] if z['wild'] else [])+[f"   {k}: {ids[c.pc[b]]} at {c.pos[b].round(0).astype(int).tolist()}, pass {it}, figure {raw:.2f}, moves {move:.1e} of the most in its building" for it, b, raw, k, move in z['who']]


def runs(where, names, mend):
    import contextlib, io, time, fastcore; core = fastcore.use(); sys.path.insert(0, ROOT+'/city'); os.environ.setdefault('COLLAPSE', ROOT+'/collapse'); os.chdir(where); sys.path.insert(0, where); sys.argv = ['teststand.py']; import teststand as T
    Base = core.Run
    for name, parts in names:
        for m in (False, True) if mend else (False,):
            keep = {}

            class R(watch(core, Base, m)):
                def go(self): keep['r'] = self; return super().go()
            core.Run = R; t = time.time(); text = io.StringIO(); no = ''
            try:
                with contextlib.redirect_stdout(text): T.run(parts, name=name)
            except SystemExit as e: no = str(e)[:160]
            r = keep.get('r')
            if r is None: print(f'{name}: no run. {no}'); continue
            c = r.c; ids = [p['id'] for p in c.pieces]; fell = int(((r.fell >= 0) & ~c.held).sum()); print(f"{name}{' MENDED' if m else ''}: {fell} of {int((~c.held).sum())} fall, {r.rounds} rounds, {time.time()-t:.0f} s {no}"); [print('  ', x) for x in say(r, ids)]; sys.stdout.flush()
            if fell and m: seen = {}; [seen.setdefault(ids[c.pc[b]], (int(r.fell[b]), str(r.why[b]))) for b in np.flatnonzero(r.fell >= 0)[np.argsort(r.fell[r.fell >= 0], kind='stable')]]; print('      falls:', list(seen.items())[:8])


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    a = sys.argv[1:]; runs(os.path.abspath(a[0]), [x.split('=', 1) for x in a[1:] if '=' in x and not x.startswith('mend=')], 'mend=1' in a)
