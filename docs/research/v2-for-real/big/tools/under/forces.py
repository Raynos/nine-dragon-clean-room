"""forces.py part[,part] piece [piece ...] [load=2] : every joint of a piece as first drawn: push, shear, bending, how hard it works, and what it is joined to.
A piece may end in * . Reads the last build here (run quick.py's build first with keep=DIR, or python sight.py in a copy)."""
import sys, os, json, numpy as np
import teststand as T, core
def look(d):
    c=T.wind.put(T.City(d,log=lambda *a:None)); r=core.Run(c,log=lambda *a:None,max_rounds=1).go(); return c,r
if __name__=='__main__':
    A=[a for a in sys.argv[1:] if '=' not in a]; d,_=T.export([json.loads(json.dumps(q)) for q in T.pick(A[0])],A[0])
    if os.environ.get('FINE','0') not in ('','0'): d=T.fine(d)
    d=T.people(d); c0=T.City(json.loads(json.dumps(d)),log=lambda *a:None); T.touching(d,c0); T.feet_lost(d,c0,T.export.uncut)      # the same clean-up as the real test, or these would be the forces of another model
    T.set_wind(d,c0); d=T.double(d,float(os.environ.get('LOAD','1'))); c,r=look(d); F=r.first
    for a in A[1:]:
        for i,p in enumerate(c.pieces):
            if not(p['id']==a or (a.endswith('*') and p['id'].startswith(a[:-1]))): continue
            bl=np.flatnonzero(c.pc==i); S=c.psize[i]; print(f"-- {p['id']} {p['kind']} {p.get('mat','')} at {np.round(c.pcen[i],1)} size {np.round(S,2)} blocks {len(bl)} weight {c.dead[bl].sum():.0f}+{c.livew[bl].sum():.0f} moves {np.round(F['u'][0,bl,:3].mean(0)*1000,1)} mm, inside {F['cut'][bl].max()*100:.0f}%")
            for j in np.flatnonzero(np.isin(c.jb,bl)|(np.isin(c.ja,bl)&~c.earth)):
                Q=F['Q'][:,j]; me=c.pc[c.jb[j]]==i; o=c.pc[c.ja[j]] if me else c.pc[c.jb[j]]
                if o==i and '-a' not in sys.argv: continue
                w=np.abs(Q[1:]).max(0); print(f"    {'on' if me else 'under'} {c.pieces[o]['id']:28s} {('fixed','pin','rest')[c.jt[j]]} {c.w1[j]:.2f}x{c.w2[j]:.2f} N {Q[0,0]:.0f}±{w[0]:.0f} V {np.hypot(Q[0,1],Q[0,2]):.0f}±{np.hypot(w[1],w[2]):.0f} T {Q[0,3]:.0f} M {Q[0,4]:.0f},{Q[0,5]:.0f} ±{w[4]:.0f},{w[5]:.0f}  {F['use'][j]*100:.0f}% {core.WHY.get(int(F['why'][j]),'')}")
