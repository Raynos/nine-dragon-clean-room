import core, game_city, numpy as np
from scipy.sparse import csr_matrix; from scipy.sparse.csgraph import connected_components
b=game_city.city('mega',streets=False); c=core.City(b.d); fell=np.load('out/mass_mega.npy'); print(len(fell),c.nb,(fell>=0).sum())
m=(fell>=0)&~c.held; j=np.flatnonzero(~c.earth); j=j[m[c.ja[j]]&m[c.jb[j]]]; n,l=connected_components(csr_matrix((np.ones(len(j)),(c.ja[j],c.jb[j])),(c.nb,c.nb)),False); z=np.bincount(l[m],minlength=n)
for q in np.argsort(-z)[:14]: i=l==q; lo,hi=(c.pos[i]-c.half[i]).min(0),(c.pos[i]+c.half[i]).max(0); print(z[q],'blocks',round(c.vol[i].sum()/125),'cells of 5 m','from',lo,'to',hi,'rounds',fell[i].min(),fell[i].max())
print((z>0).sum(),'separate falls; sizes',np.percentile(z[z>0],[50,90,99]))
# how far do bays stick out with nothing below, whole mass
S=np.fromfile('out/game.bin','u1').reshape(100,100,100).astype(bool); under=np.zeros_like(S); under[:,1:]=S[:,:-1]; hang=S.copy(); hang[:,0]=0; hang&=~under
from scipy.ndimage import distance_transform_cdt
out=[0]*12
for j in range(1,100):
    if hang[:,j].any():
        d=distance_transform_cdt(~(S[:,j]&under[:,j]),'chessboard')[hang[:,j]]
        for v in d: out[min(v,11)]+=1
print('cells with nothing below, by how many 5 m bays they stick out:',out)
solid=np.logical_and.accumulate(S,axis=1); tot=np.zeros(30,int); w=[]
for j in range(100):
    n_=S[:,j]&~solid[:,j]
    if n_.any(): d=distance_transform_cdt(~solid[:,j],'chessboard')*n_; tot+=np.bincount(d[n_].clip(0,29),minlength=30); q=np.unravel_index(d.argmax(),d.shape); w.append((d.max()*5,j*5,q[1]*5-190,q[0]*5-295))
print('all cells not straight above ground, by total stick-out in 5 m bays:',tot.tolist()); print('worst',sorted(w)[-5:]); print('share of cells with no straight line of building down to the ground %.1f%%'%(100*(S&~solid).sum()/S.sum()))
