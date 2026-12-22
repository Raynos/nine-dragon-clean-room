import core, numpy as np, collections
from build import Build
from core import City, Run
b=Build('b'); b.rock(0,0,300,300,0,'rock'); b.house('h',0,1,0,30,60,30)
for R in (12,):
    c=City(b.d); r=Run(c,blast=((15,4,15),R),log=print).go(); print(collections.Counter(r.why.tolist())); print([ (h['round'],h['note']) for h in r.history]); print('tip',r.last['tip'],'rho',r.last['rho'].max(), 'soften',np.unique(r.soften.round(2)))
    print(np.abs(r.u[0,:,:3]).max(0))
