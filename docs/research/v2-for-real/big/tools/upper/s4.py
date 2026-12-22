from study import *
def first(r,n=8):
    c=r.c; u=r.first['use']; j=np.argsort(-u)[:n]
    for k in j: a,b=c.ja[k],c.jb[k]; print('      ',round(100*u[k]),core.WHY.get(int(r.first['why'][k]),'?'),'|',c.pieces[c.pc[a]]['id'],'->',c.pieces[c.pc[b]]['id'],'y',round(float(c.jp[k,1]),1),'area',round(float(c.area[k]),1),'type',int(c.jt[k]),flush=True)
import numpy as np
d=data('u.richA'); r=go('A alone',d); first(r); r=go('A no wind',d,wind=0.); first(r)
d=data('u.mover'); r=go('mover',d); first(r)
