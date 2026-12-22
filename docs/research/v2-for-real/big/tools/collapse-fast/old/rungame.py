import sys, time, collections, numpy as np, core, game_city
mat=sys.argv[1]; wind=float(sys.argv[2]); t=time.time(); b=game_city.city(mat,wind=wind); print('made',round(time.time()-t,1)); t=time.time(); c=core.City(b.d,log=print); print(len(c.pieces),'pieces',c.nb,'blocks',c.nj,'joints read',round(time.time()-t,1))
t=time.time(); r=core.Run(c,max_rounds=int(sys.argv[3])).go(); print('ran',round(time.time()-t,1),{k:round(v,1) for k,v in r.t.items()}); print(r.summary()); f=r.first; m=c.bkind==c.kid['shell']
rep=r.report(); K=collections.Counter(); 
for q in rep:
    if q['kind'] not in('ground','shell'): K[(q['kind'],q['reason'] if q['fell'] else 'stands')]+=1
print(K.most_common(24)); print('pieces of street, first round load over 100%:',sum(q['load']>=100 for q in rep if q['kind'] not in('ground','shell'))); print(collections.Counter(r.why[(r.fell>=0)&m].tolist()).most_common(8)); print('mass use',np.percentile(f['use'],[50,90,99,99.9,100]).round(2)); print('core GB',core.lib().solver_size(core.C.c_void_p(r.solver))*8/1e9 if r.solver else None)
