import scale,core,collections,numpy as np,sys
for fl in (5,10,20):
    b=scale.frames(3,fl); c=core.City(b.d); r=core.Run(c,log=lambda s:None).go(); f=r.first; print(fl,r.summary()['fell'],c.nb,collections.Counter(r.why[r.fell>=0].tolist()).most_common(4),'rho',f['rho'].max().round(2),'use',f['use'].max().round(2),'moves',np.abs(f['u'][:,:,:3]).max((1,2)).round(3),'ground',c.held.sum(), c.err[:3])
    i=f['rho'].argmax(); print('   worst',c.pieces[c.pc[i]]['id'],c.pos[i].round(1),'move',f['u'][:,i].round(3).tolist())
