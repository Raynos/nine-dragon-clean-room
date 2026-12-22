import spots,core,numpy as np,collections
class S(Exception): pass
G=core.Run.go; k={}
def go(self,*a,**kw): r=G(self,*a,**kw); k['r']=r; return r
core.Run.go=go
def stop(*a,**kw): raise S
spots.film.film=stop; spots.RAILS[:]=['ground']
try: spots.rail()
except S: pass
r=k['r']; c=r.c; rep=[q for q in r.report() if q['fell']>0]; print(collections.Counter(q['id'].rstrip('0123456789.-') for q in rep)); print([(q['id'],q['round'],q['reason'][:30]) for q in sorted(rep,key=lambda q:q['round'])[:14]]); print([(q['id'],q['load'],q['fell']) for q in r.report() if q['id'].startswith(('hanger','top'))])
