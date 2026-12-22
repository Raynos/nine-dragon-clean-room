"""Which way does the walker go?   python way.py [try]      (after walk.py and floors.py)
For the game's real body, so that it walks the same way: from the start square to the floor of the gorge, to the four edges of the city, to the highest place he reaches, and to every place of the missions he reaches.
The way is a short one that keeps half a metre from edges and walls where it can. Points are x, height (0 to 500, the start is 250), z: every half-metre step of the walker, because a straight line between two points further apart can run through the rail between two flights. Writes ways.json, each way with the floors it crosses.
"try": two floors joined by a ramp, and a third one that nothing joins."""
import collections, json, os, re, sys
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
N=1000; STEP=.505; HOME=(-9.1,0.,75.6)
def links(col,Y,nar=None):
    """steps between places to stand in neighbouring half-metre columns, both ways, as walk.c takes them; dearer beside an edge or a wall"""
    o=np.argsort(col,kind='stable'); c,y=col[o],Y[o]; v=np.zeros(len(c),bool) if nar is None else nar[o].astype(bool); first=np.searchsorted(c,np.arange(N*N+1)); A=[]; B=[]; many=int(np.diff(first).max()); deg=np.zeros(len(c),int)
    for d,ok in ((1,c%N<N-1),(N,c//N<N-1)):
        i=np.flatnonzero(ok); e=c[i]+d; lo,hi=first[e],first[e+1]
        for k in range(many):
            m=lo+k<hi; a,b=i[m],(lo+k)[m]; m=np.abs(y[a]-y[b])<=np.where(v[a]|v[b],.55,STEP)+1e-6; A.append(a[m]); B.append(b[m])
    a,b=np.concatenate(A),np.concatenate(B); np.add.at(deg,a,1); np.add.at(deg,b,1); w=1.+1.5*((deg[a]<4)|(deg[b]<4)); n=len(c); return c,y,csr_matrix((np.r_[w,w],(np.r_[a,b],np.r_[b,a])),shape=(n,n))
def trace(c,y,G,start):
    cost,back=dijkstra(G,indices=start,return_predecessors=True); X=np.stack([(c%N)*.5-250+.25,y,(c//N)*.5-250+.25],1)
    def to(k):
        p=[k]
        while back[p[-1]]>=0: p.append(back[p[-1]])
        return X[p[::-1]]
    return cost,X,to
if __name__=='__main__':
    if sys.argv[1:]==['try']:
        f=lambda x0,x1,y:[(x,z,y(x)) for x in np.arange(x0,x1,.5) for z in np.arange(0,4,.5)]; Q=f(0,10,lambda x:0.)+f(10,20,lambda x:(x-9.5)*.5)+f(20,30,lambda x:5.)+f(40,50,lambda x:5.); col=np.array([int((z+250)/.5)*N+int((x+250)/.5) for x,z,_ in Q]); Y=np.array([q[2] for q in Q])
        c,y,G=links(col,Y); at=lambda x:int(np.argmin(abs((c%N)*.5-250-x)+abs((c//N)*.5-250-2))); cost,X,to=trace(c,y,G,at(1)); p=to(at(28)); ok=np.isfinite(cost[at(28)]) and not np.isfinite(cost[at(45)]) and abs(p[-1][1]-5)<.01 and np.linalg.norm(np.diff(p,axis=0),axis=1).max()<=.76; print('up the ramp:',bool(np.isfinite(cost[at(28)])),'to the floor nothing joins:',bool(np.isfinite(cost[at(45)])),'as it should' if ok else 'WRONG'); sys.exit(not ok)
    from shapes import A, D, V, height
    raw=open(D+'/walk-out.bin','rb').read(); n,_=np.frombuffer(raw,np.int32,2); col=np.frombuffer(raw,np.int32,n,8).astype(np.int64); Y=np.frombuffer(raw,np.float32,n,8+4*n).astype(float); K=np.frombuffer(raw,np.int32,n,8+8*n); NAR=np.frombuffer(raw,np.int8,n,8+12*n)      # places on a tread of a stair
    s=np.flatnonzero((abs((col%N)*.5-250-HOME[0])<1)&(abs((col//N)*.5-250-HOME[2])<1)&(abs(Y-HOME[1])<.8)); m=K==np.bincount(K[s]).argmax(); c,y,G=links(col[m],Y[m],NAR[m]); X=np.stack([(c%N)*.5-250,y,(c//N)*.5-250],1); start=int(np.argmin(np.linalg.norm(X-HOME,axis=1))); cost,X,to=trace(c,y,G,start)
    W=json.load(open(A+'/walk.json')); F=json.load(open(D+'/floors.json')); T=json.load(open(D+'/walked.json')); assert F['version']==T['version']==V['id']; got=[q for q in T['floors'] if q['how']=='reached']; P=np.array([q['at'] for q in got]); from floors import PLACES
    def near(mask): i=np.flatnonzero(mask&np.isfinite(cost)); return int(i[np.argmin(cost[i])]) if len(i) else None
    bare=abs(y-height(X[:,0],X[:,2],False)[0])<.35; goal=[('the floor of the gorge, beside the open river',near(bare&(y<-180)&(y>-195)))]+[(f'the {k} edge',near(v)) for k,v in (('west',(X[:,0]<-246)&(abs(y)<8)),('east',(X[:,0]>246)&(abs(y)<8)),('north',X[:,2]<-246),('south',X[:,2]>246))]+[('the highest place he reaches',int(np.argmax(np.where(np.isfinite(cost),y,-1e9))))]
    for name,_,r,lo,hi in PLACES:
        l=[q['at'] for q in got if r and re.search(r,q['id']) and lo<=q['at'][1]<=hi]
        h=next((p for p in F['places'] if p['place']==name and p.get('point')),None)
        if h and h['how']=='reached': l=[h['point']]
        elif h: l=[]
        if h is None: h=next((p for p in F['places'] if p['place']==name and p.get('stand')),None); l=[h['stand']] if h and l else l      # one point for both walkers, this one and the game's body
        if l: goal.append((name,min((near((abs(X[:,0]-a[0])<1.3)&(abs(X[:,2]-a[2])<1.3)&(abs(y-a[1])<1.)) for a in l),key=lambda k:cost[k] if k is not None else 1e18)))
    out=[]
    for name,k in goal:
        if k is None: print(f'NO  {name}'); continue
        p=to(k); d=np.linalg.norm(p[::4,None]-P[None],axis=2); hit=[got[j]['id'] for j,v in zip(d.argmin(1),d.min(1)) if v<4]; ids=[i for i,b in zip(hit,[None]+hit) if i!=b]; long=float(np.linalg.norm(np.diff(p,axis=0),axis=1).sum()); out.append(dict(to=name,metres=round(long),points=[[round(v[0],2),round(v[1]+250,2),round(v[2],2)] for v in p],floors=ids)); print(f"yes {name}: {long:.0f} m, ends at ({p[-1][0]:.0f}, {p[-1][1]:.0f}, {p[-1][2]:.0f}); over {', '.join(ids[:6])}{' ...' if len(ids)>6 else ''}")
    with open(D+'/ways.json','w') as f: json.dump(dict(version=V['id'],steep=F.get('steep'),start=[round(X[start][0],2),round(X[start][1]+250,2),round(X[start][2],2)],heights='0 to 500; the start is 250',ways=out),f)
