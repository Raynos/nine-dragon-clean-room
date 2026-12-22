import spots,core,numpy as np
film=spots.film; keepr={}
R=core.Run.go
def go(self,*a,**k): r=R(self,*a,**k); keepr['r']=r; return r
core.Run.go=go
spots.RAILS[:]=['portals']
class S(Exception): pass
def stop(*a,**k): raise S
film.film=stop
try: spots.rail()
except S: pass
r=keepr['r']; print(r.summary()); print([ (h['round'],h['fell'],h['hinged'],h['note']) for h in r.history][:12])
print('first max',np.nanmax(r.first['use']),np.nanmax(r.first['cut']),'last max',np.nanmax(r.last['use']),np.nanmax(r.last['cut']))
c=r.c; g=lambda x:c.pieces[c.pc[x]]
for j in np.flatnonzero(r.broke): a,b=c.ja[j],c.jb[j]; print('broke',g(a)['id'] if a>=0 else 'ground',g(b)['id'],'at',c.jp[j].round(1),'patch',c.jw[j].round(2) if hasattr(c,'jw') else c.area[j].round(2),'first use',r.first['use'][j].round(2),'why',r.first['why'][j],'type',c.jt[j])
for n in ('track30','track31','track32','track49','track50','track51','track52','leg20','leg21','cross7'):
    p=c.pieces[c.index[n]]; print(n,{k:np.round(v,1).tolist() if isinstance(v,(list,tuple)) else v for k,v in p.items() if k in('from','to','size','foot')})
