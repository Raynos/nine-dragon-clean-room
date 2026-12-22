"""Run the present tool (frozen copy in old/) on test cities and keep everything it says, with counts and CPU seconds.   python refrun.py [names]"""
import sys, os, json, time, resource
HERE = os.path.dirname(os.path.abspath(__file__)); OLD, REF = os.environ.get('OLD', 'old'), os.environ.get('REF', 'ref'); sys.path.insert(0, HERE+'/'+OLD); sys.dont_write_bytecode = True
import numpy as np, core
CPU = {}; N = {}; now = time.process_time
def wrap(o, n, k=None):
    f = getattr(o, n); k = k or n
    def g(*a, **q):
        t = now(); w = time.time()
        try: return f(*a, **q)
        finally: CPU[k] = CPU.get(k, 0)+now()-t; N[k] = N.get(k, 0)+1; CPU[k+'_wall'] = CPU.get(k+'_wall', 0)+time.time()-w
    setattr(o, n, g)
class Lib:
    def __init__(s, L): s.L = L
    def __getattr__(s, n):
        f = getattr(s.L, n)
        def g(*a):
            t = now(); w = time.time(); r = f(*a); CPU['C.'+n] = CPU.get('C.'+n, 0)+now()-t; N['C.'+n] = N.get('C.'+n, 0)+1; CPU['C.'+n+'_wall'] = CPU.get('C.'+n+'_wall', 0)+time.time()-w; return r
        return g
real = Lib(core.lib()); core.lib = lambda: real
for n in ('_split', '_touch', '_joints'): wrap(core.City, n, 'city.'+n)
for n in ('reach', 'faces', 'loads', 'solve', 'limits', 'land', '_around', '_with', '_way', 'bang', '_name_lost'): wrap(core.Run, n, 'run.'+n)
if __name__ == '__main__':
    L = json.load(open(HERE+'/in/list.json')); names = sys.argv[1:] or list(L)
    for n in names:
        CPU.clear(); N.clear(); q = L[n]; t0, w0 = now(), time.time(); d = core.load(f'{HERE}/in/{n}.json'); c = core.City(d); t1 = now(); lines = []
        r = core.Run(c, log=lines.append, blast=q['blast'], max_rounds=int(os.environ.get('ROUNDS', q['rounds']))).go(); s = r.summary(); t2, w2 = now(), time.time(); f = getattr(r, 'view', r.first)
        gb = real.L.solver_size(core.C.c_void_p(r.solver))*8/1e9 if r.solver else 0
        np.savez_compressed(f'{HERE}/{REF}/{n}.npz', pos=c.pos, half=c.half, pc=c.pc, fell=r.fell, why=r.why.astype(str), ja=c.ja, jb=c.jb, jt=c.jt, earth=c.earth, jp=c.jp, k=c.k, lim=c.lim, on0=r.history[0]['on'], use=f['use'], usewhy=f['why'], case=f['case'], cut=f['cut'], cutwhy=f['cutwhy'], tip=f['tip'], rho=f['rho'], Q=f['Q'].astype('f4'), u=f['u'].astype('f4'), W=f['W'], st=c.st, wx=c.wx, wz=c.wz, basal=c.basal, foot=c.foot, held=c.held)
        out = dict(name=n, summary=s, cpu=t2-t0, wall=w2-w0, read_cpu=t1-t0, peak_gb=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1e9, factor_gb=gb, history=[{k: v for k, v in h.items() if k != 'on'} for h in r.history], log=lines, CPU=CPU, N=N, report=r.report() if c.nb < 30000 else None, odd=r.odd() if c.nb < 30000 else None)
        json.dump(out, open(f'{HERE}/{REF}/{n}.json', 'w'), default=float)
        print(f"{n:26s} {len(c.pieces):6d} pc {c.nb:6d} bl {c.nj:6d} jt fell {s['fell']:6d}/{s['of']:6d} rounds {s['rounds']:3d} factor {N.get('C.solver_factor', 0):4d} solve {N.get('C.solver_solve', 0):4d} | cpu {out['cpu']:8.1f} wall {out['wall']:7.1f} peak {out['peak_gb']:.2f} GB L {gb:.2f} GB | factor {CPU.get('C.solver_factor', 0):.1f} solves {CPU.get('C.solver_solve', 0):.1f} py-solve {CPU.get('run.solve', 0)-sum(v for k, v in CPU.items() if k in ('C.solver_factor', 'C.solver_solve', 'C.joint_forces', 'C.solver_new')):.1f} limits {CPU.get('run.limits', 0):.1f}", flush=True)
        if r.solver: real.L.solver_free(core.C.c_void_p(r.solver))
