import time, numpy as np, core
from core import City, Run
# size test: many towers of blocks joined by bridges
import sys
n=int(sys.argv[1]); H=float(sys.argv[2])
ps=[{'id':'rock','kind':'ground','foot':[0,-10,0],'size':[2000,10,2000]}]
for i in range(n):
    for j in range(n):
        ps.append({'id':f't{i}_{j}','kind':'shell','foot':[i*24-n*12,0,j*24-n*12],'size':[18,H,18],'group':f't{i}_{j}'})
        if i: ps.append({'id':f'b{i}_{j}','kind':'bridge','from':[i*24-n*12-15.05,H/2,j*24-n*12],'to':[i*24-n*12-8.95,H/2,j*24-n*12],'size':[3,.6]})
        if j: ps.append({'id':f'c{i}_{j}','kind':'bridge','from':[i*24-n*12,H/3,j*24-n*12-15.05],'to':[i*24-n*12,H/3,j*24-n*12-8.95],'size':[3,.6]})
t=time.time(); c=City({'base':-10,'pieces':ps}); print('read',round(time.time()-t,1),'pieces',len(ps),'blocks',c.nb,'joints',c.nj)
t=time.time(); r=Run(c).go(); print('run',round(time.time()-t,1),r.summary()); print({k:round(v,2) for k,v in r.t.items()}); print('factor GB',core.lib().solver_size(core.C.c_void_p(r.solver))*8/1e9)
