"""What is only painted: rails, parapets, roof plates, planters. For the game file (togame.py), and for the owners.   python drawn.py [try]
Nothing here carries load or stands in a test. But he bumps into it, and walk.py counts it as solid, so the game's body has to know it too.
There are about 900,000 painted parts. In the list goes every upright box and arch that is near enough to a place where one can stand: within a metre of it, from its floor up to 1.9 m above. That is exactly
where walk.py looks. Left out, and counted by reason: round things and sloping bars (walk.py skips them as well; those near a place are named by number), balls, people and plants, water, what is far from any place, and what lies outside the city.
BIG: painted parts more than 3 m wide both ways or high and wide. Each becomes a measured piece or goes; big.json lists them by owner.
"try": a floor with a rail on it, a painted roof 1.5 m over it, a sign 6 m up, a person and a wide roof plate far off."""
import collections, json, os, sys
import numpy as np
N=512; H=256
def space(P):
    """cells of a metre that lie within a metre of a place to stand, from 0.3 m under its floor to 1.9 m over it. P: x, y, z of the places"""
    S=np.zeros((N,N,N),bool); i=np.clip(np.floor(P[:,0]+H).astype(int),0,N-1); k=np.clip(np.floor(P[:,2]+H).astype(int),0,N-1)
    for u in (-.3,.4,1.1,1.85): S[i,np.clip(np.floor(P[:,1]+u+H).astype(int),0,N-1),k]=True
    T=S.copy(); T[1:]|=S[:-1]; T[:-1]|=S[1:]; S=T.copy(); S[:,:,1:]|=T[:,:,:-1]; S[:,:,:-1]|=T[:,:,1:]; return S
def touches(S,B):
    """for each box (x,y,z, half sizes, cos, sin): does any point of it, no more than 0.9 m apart, lie in such a cell?"""
    n=np.ceil(2*B[:,3:6]/.9).astype(int)+1; got=np.zeros(len(B),bool); key=n[:,0]*10**8+n[:,1]*10**4+n[:,2]; o=np.argsort(key,kind='stable'); cut=np.flatnonzero(np.diff(key[o]))+1
    for g in np.split(o,cut):
        if not len(g): continue
        a,b,c=(np.linspace(-1,1,v) for v in n[g[0]]); X,Y,Z=(v.ravel() for v in np.meshgrid(a,b,c,indexing='ij')); step=max(1,4_000_000//len(X))
        for s in range(0,len(g),step):
            q=B[g[s:s+step]]; u=q[:,3:4]*X; w=q[:,5:6]*Z; cs,sn=q[:,6:7],q[:,7:8]; x=q[:,0:1]+u*cs+w*sn; z=q[:,2:3]-u*sn+w*cs; y=q[:,1:2]+q[:,4:5]*Y
            I=np.clip(np.floor(np.stack([x,y,z])+H).astype(int),0,N-1); got[g[s:s+step]]=S[I[0],I[1],I[2]].any(1)
    return got
def pick(R,own,P):
    """R: rows of the painted parts in prims.npy, own: who drew each, P: places to stand. Gives the rows to write, the reasons for the rest, and the big ones"""
    t=R[:,0]; mat=R[:,9]; out=R[:,15]==22; box=np.isin(t,(0,1)); why=collections.Counter(); keep=np.zeros(len(R),bool); S=space(P)
    ok=box&~out&(mat!=12)&(mat!=7); ix=np.flatnonzero(ok); keep[ix[touches(S,R[ix,1:9])]]=True
    why['outside the city']=int(out.sum()); why['people, plants and small street life']=int((box&~out&(mat==12)).sum()); why['water']=int((box&~out&(mat==7)).sum()); why['far from any place to stand']=int((ok&~keep).sum())
    pipe=(t==2)&~out&(mat!=12); q=R[pipe]; m=np.zeros((len(q),8)); a,b=q[:,1:4],q[:,4:7]; m[:,:3]=(a+b)/2; m[:,3:6]=np.abs(a-b)/2+q[:,7:8]; m[:,6]=1; near=touches(S,m) if len(q) else np.zeros(0,bool); why['round or sloping bars, near a place']=int(near.sum()); why['round or sloping bars, elsewhere']=int((~near).sum())
    why['balls, small round things and bars of street life']=int(((t>2)|(t==2)&(mat==12)).sum()-((t>2)|(t==2)&(mat==12))[out].sum()); h=np.sort(2*R[:,4:7],1); big=ok&(h[:,1]>3.); return np.flatnonzero(keep),why,np.flatnonzero(big)
def load(D):
    A=D+'/all'; M=np.load(A+'/prims.npy',mmap_mode='r'); w=json.load(open(A+'/drawn.json')); n=len(w['own']); R=np.array(M[w['first']:w['first']+n],float); own=[]; last='skeleton'
    for o in w['own']: last=o or last; own.append(last)      # a part that was rebuilt later stands among its neighbours
    raw=open(D+'/walk-out.bin','rb').read(); k,_=np.frombuffer(raw,np.int32,2); c=np.frombuffer(raw,np.int32,k,8); y=np.frombuffer(raw,np.float32,k,8+4*k); return R,own,np.stack([(c%1000)*.5-250,y,(c//1000)*.5-250],1)
def write(D,V):
    R,own,P=load(D); keep,why,big=pick(R,own,P); say=lambda i:dict(own=own[i],surface=int(R[i,9]),at=[round(float(v),1) for v in R[i,1:4]],size=[round(2*float(v),1) for v in R[i,4:7]])
    by=collections.defaultdict(list); [by[own[i]].append(say(i)) for i in big]
    for v in by.values(): v.sort(key=lambda q:-q['size'][0]*q['size'][2])
    with open(D+'/big.json','w') as f: json.dump(dict(version=V['id'],big=by),f)
    return R,own,keep,why,by
if __name__=='__main__':
    if sys.argv[1:]==['try']:
        r=lambda t,x,y,z,hx,hy,hz,mat=0,dist=0:[t,x,y,z,hx,hy,hz,1,0,mat,0,0,0,0,0,dist]+[0]*6
        R=np.array([r(0,5.,.5,0,.05,.5,5.),r(0,0,1.7,0,5.,.1,5.),r(0,0,6.,0,1.,.5,.1),r(0,1.,.8,1.,.2,.8,.2,12),r(0,80.,60.,80.,19.,.1,19.),r(0,0,1.,0,1.,1.,1.,0,22)],float); x,z=np.meshgrid(np.arange(-5,5,.5),np.arange(-5,5,.5)); P=np.stack([x.ravel(),0*x.ravel(),z.ravel()],1)
        k,w,b=pick(R,['a']*6,P); ok=k.tolist()==[0,1] and b.tolist()==[1,4] and w['outside the city']==1 and w['people, plants and small street life']==1 and w['far from any place to stand']==2; print('in the list:',k.tolist(),'big:',b.tolist(),dict(w),'as it should' if ok else 'WRONG'); sys.exit(not ok)
    D=os.environ['JOIN_DIR'].rstrip('/'); V=json.load(open(D+'/versions.json')); R,own,keep,why,by=write(D,V); print(f"city {V['id']}: {len(R)} painted parts, {len(keep)} near a place to stand",dict(collections.Counter(own[i] for i in keep)),'\nleft out:',dict(why))
    for o,v in by.items():
        print(f'\nBIG, only painted, {o}: {len(v)}')
        for q in v[:25]: print(f"   {q['size'][0]:6.1f} x {q['size'][1]:5.1f} x {q['size'][2]:6.1f} m at {q['at']}, surface {q['surface']}")
