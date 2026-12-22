import core, game_city, numpy as np, collections
b=game_city.city('mega'); c=core.City(b.d); st=np.isin(c.kinds,['slab','stair']); hard=np.isin(c.kinds,['shell','ground','wall','column'])
A,B_=c.pc[c.ja],c.pc[c.jb]; o=c.outer; solid=np.zeros(len(c.pieces),bool); nh=np.zeros(len(c.pieces),int); under=np.zeros(len(c.pieces))
for a,q in ((A,B_),(B_,A)):
    m=o&st[a]&hard[q]; np.add.at(nh,a[m],1)
j=np.flatnonzero(o&st[B_]&hard[A]&(c.jf[:,0,1]>.7)); np.add.at(under,B_[j],c.area[j])
s=np.flatnonzero(st); print('street pieces',len(s),'touching anything solid',(nh[s]>0).sum(),'with something solid under them',(under[s]>0).sum()); plan=c.psize[:,0]*c.psize[:,2]
sh=under[s]/plan[s]; print('share of own plan resting on something: >50%',(sh>.5).sum(),' 5-50%',((sh>.05)&(sh<=.5)).sum(),' <5%',(sh<=.05).sum())
from scipy.sparse import csr_matrix; from scipy.sparse.csgraph import connected_components
m=o&st[A]&st[B_]; n,l=connected_components(csr_matrix((np.ones(m.sum()),(A[m],B_[m])),(len(c.pieces),)*2),False); z=np.bincount(l[s]); z=np.sort(z[z>0])[::-1]; print('networks of decks that touch each other',z[:12],'...',len(z))
# distance from each street piece to nearest mass
S=np.fromfile('out/game.bin','u1').reshape(100,100,100).astype(bool); org=np.array([-190,0,-295]); q=np.argwhere(S)[:, ::-1]*5+org+2.5
g=[]
for i in s:
    if nh[i]: continue
    lo=c.pcen[i]-c.psize[i]/2; hi=c.pcen[i]+c.psize[i]/2; d=np.maximum(np.maximum(lo-(q+2.5),(q-2.5)-hi),0); g.append(np.linalg.norm(d,axis=1).min())
g=np.array(g); print('gap from the rest to the nearest mass: median %.2f, under 0.5 m: %d, 0.5-2 m: %d, over 2 m: %d'%(np.median(g),(g<.5).sum(),((g>=.5)&(g<2)).sum(),(g>=2).sum()))
