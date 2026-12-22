import sys, numpy as np, core, game_city, collections
box=[float(v) for v in sys.argv[1].split(',')]; b=game_city.city('rc',box=box); c=core.City(b.d,log=print); print(len(c.pieces),'pieces',c.nb,'blocks',c.nj,'joints'); r=core.Run(c,max_rounds=int(sys.argv[2])).go(); s=r.summary(); print(s, {k:round(v,1) for k,v in r.t.items()})
rep=r.report(); K=collections.Counter((q['kind'],q['reason'] if q['fell'] else 'stands') for q in rep); print(K.most_common(20))
u=np.linalg.norm(r.first['u'][0,:,:3],axis=1); nm=core.near_miss(c,r); print('short of touching',len(nm),list(nm.items())[:12])
for q in [q for q in rep if q['kind'] not in('shell','ground')][:45]:
    i=c.index[q['id']]; m=c.pc==i; e=np.flatnonzero((np.isin(c.jb,np.flatnonzero(m))|(np.isin(c.ja,np.flatnonzero(m))&~c.earth))&c.outer); o=collections.Counter(c.kinds[c.pc[np.where(c.pc[c.jb[j]]==i,c.ja[j],c.jb[j])]] for j in e); print(q['id'],q['kind'],np.round(c.pcen[i],1).tolist(),np.round(c.psize[i],1).tolist(),'load',q['load'],q['limit'],'|',q['reason'],'| touches',dict(o),'moves %.3f'%u[m].max())
