import time, numpy as np, core
from core import City, Run
n=17;H=180
ps=[{'id':'rock','kind':'ground','foot':[0,-10,0],'size':[2000,10,2000]}]
for i in range(n):
    for j in range(n):
        ps.append({'id':f't{i}_{j}','kind':'shell','mat':'mega','foot':[i*24-n*12,0,j*24-n*12],'size':[18,H,18],'group':f't{i}_{j}'})
        if i: ps.append({'id':f'b{i}_{j}','kind':'bridge','from':[i*24-n*12-15.05,H/2,j*24-n*12],'to':[i*24-n*12-8.95,H/2,j*24-n*12],'size':[3,.6]})
c=City({'base':-10,'pieces':ps}); r=Run(c,max_rounds=1,log=lambda *a:0).go()
Q=r.first['Q'];W=r.first['W'][~c.held].sum(); e=c.earth
F=np.einsum('jm,jmk->jk',Q[0,:,:3],c.jf); print('weight',W,'ground pushes back',F[e].sum(0), 'stabiliser share', 1-F[e,1].sum()/W)
Fx=np.einsum('jm,jmk->jk',Q[1,:,:3],c.jf); print('wind',r.f[1,:,0].sum(),'ground',Fx[e].sum(0))
# every block: forces sum to zero
b=np.zeros((c.nb,3)); np.add.at(b,c.jb,F); np.add.at(b,c.ja[~e],-F[~e]); b[:,1]-=r.first['W']; print('worst block imbalance kN',np.abs(b[~c.held]).max(),'typical block weight',np.median(r.first['W'][~c.held]))

print('faces', c.wx.sum(), 'hand', 289*2*18*180*.5*1.3*3.7*(90/500)**.16, 'half pct', r.W.sum()/200); i=np.flatnonzero(c.pc==1); print(c.wx[i][:10], c.half[i][:2], c.pos[i][:10])
print('sway m',r.u[1,:,0].max())
