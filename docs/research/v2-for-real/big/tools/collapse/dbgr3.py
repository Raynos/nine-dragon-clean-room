import numpy as np, core, spots_t, film
film.film=lambda *a,**k:('',[]); film.sheet=lambda *a,**k:0; R=[]
orig=core.Run.go
def go(self): r=orig(self); R.append(r); return r
core.Run.go=go
class D:
    pass
import sys
film.camera=lambda *a,**k:0
spots_t.rail(); r=R[0]; c=r.c; f=r.first; name=lambda b:c.pieces[c.pc[b]]['id']
print([(h['round'],h['fell'],h['hinged'],h['note'][:2]) for h in r.history][:12])
j=np.argsort(-f['use'])[:14]
for k in j: print(name(c.ja[k]),name(c.jb[k]),'type',c.jt[k],'bearing',c.bearing[k],'use',f['use'][k].round(2),core.WHY.get(int(f['why'][k])),'Q',f['Q'][0,k].round(0),'wind',np.abs(f['Q'][1:,k]).max(0).round(0),'area',c.area[k].round(2),'n',c.jf[k,0].round(2),'sink',)
print('-----')
for h in r.history[:14]: q=np.flatnonzero(r.fell==h['round']); print(h['round'],h['fell'],h['hinged'],h['note'][:2],[(name(b),r.why[b][:14]) for b in q[:9]])
f=r.last
