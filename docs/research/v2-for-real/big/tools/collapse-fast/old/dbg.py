import numpy as np, core
from core import City, Run
G={'id':'rock','kind':'ground','foot':[0,-10,0],'size':[200,10,200]}
ps=[{'id':'p1','kind':'wall','foot':[-15,0,0],'size':[1,8,4]},{'id':'p2','kind':'wall','foot':[15,0,0],'size':[1,8,4]},{'id':'b','kind':'bridge','from':[-15.5,9.5,0],'to':[15.5,9.5,0],'size':[4,1.5]}]
c=City({'base':-10,'pieces':[G]+ps}); r=Run(c,max_rounds=1); r.go()
for j in range(c.nj): print(j,c.pieces[c.pc[c.ja[j]]]['id'],c.pieces[c.pc[c.jb[j]]]['id'],'t',c.jt[j],'earth',c.earth[j],'hinge',r.hinge[j],'w',c.w1[j].round(2),c.w2[j].round(2),'Q',r.Q[0,j].round(1),'Wx',r.Q[1,j].round(1))
print(r.rho.round(3)); print(r.u[1,:,:3].round(4))
f=r.first; print('tip',f['tip'],'use',f['use'].round(2),f['why'],'cut',f['cut'].round(2)); print([ (h['round'],h['fell'],h['note']) for h in r.history]); print(r.why)
for j in (0,2,): print('case',f['case'][j],'G',f['Q'][0,j].round(1),'Wz',f['Q'][2,j].round(1),'lim',c.lim[j].round(2))
