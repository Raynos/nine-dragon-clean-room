"""What is only painted: rails, parapets, roof plates, planters. For the game file (togame.py), and for the owners.   python drawn.py [try]
Nothing here carries load or stands in a test. But he bumps into it, and walk.py counts it as solid, so the game's body has to know it too.
There are about 900,000 painted parts. In the list goes every upright box and arch that is near enough to a place where one can stand: within a metre of it, from its floor up to 1.9 m above. That is exactly
where walk.py looks. Left out, and counted by reason: round things and sloping bars (walk.py skips them as well; those near a place are named by number), balls, people and plants, water, what is far from any place, and what lies outside the city.
For the game that list gets shorter: no trim under half a metre, and nothing that lies flush, all of it inside one measured piece or less than 0.05 m out of it. It goes into city-drawn.json, beside the game's city.json, with
(OUTC=file.json writes the same once more with each part's colour instead of its owner, for whoever shows the city) the round and sloping bars as a list of their own: with them the game's body sees what walk.py misses.
BIG: painted parts over 3 m in two directions that are not just the skin of one measured piece (0.3 m). Each becomes a measured piece or goes; big.json lists them by owner.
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
def flush(M,B,out=.05):
    """which boxes B lie wholly inside one box of M, or less than this much out of it? Rows: x,y,z, half sizes, cos, sin"""
    C=8.; cell=collections.defaultdict(list); got=np.zeros(len(B),bool)
    for i,(x,z) in enumerate(np.floor(B[:,[0,2]]/C).astype(int).tolist()): cell[x,z].append(i)
    cell={k:np.array(v) for k,v in cell.items()}; u=np.array([[a,b,c] for a in (-1,1) for b in (-1,1) for c in (-1,1)],float)
    P=B[:,None,3:6]*u; cs,sn=B[:,6:7],B[:,7:8]; X=B[:,0:1]+P[...,0]*cs+P[...,2]*sn; Y=B[:,1:2]+P[...,1]; Z=B[:,2:3]-P[...,0]*sn+P[...,2]*cs
    for x,y,z,a,b,c,co,si in M.tolist():
        ex=abs(a*co)+abs(c*si)+out; ez=abs(a*si)+abs(c*co)+out; l=[cell[k] for i in range(int((x-ex)//C),int((x+ex)//C)+1) for j in range(int((z-ez)//C),int((z+ez)//C)+1) if (k:=(i,j)) in cell]
        if not l: continue
        i=np.concatenate(l); i=i[(np.abs(B[i,1]-y)<=b+out)&(np.abs(B[i,0]-x)<=ex)&(np.abs(B[i,2]-z)<=ez)&~got[i]]
        if len(i): dx,dz=X[i]-x,Z[i]-z; got[i]|=((np.abs(dx*co-dz*si)<=a+out)&(np.abs(dx*si+dz*co)<=c+out)&(np.abs(Y[i]-y)<=b+out)).all(1)
    return got
OWN=['skeleton','under','upper','band']
def game(R,own,keep,why,P,M,up=250.,paint=False):
    """the two lists of city-drawn.json, and the reasons for what is not in them. paint: its colour, 0xrrggbb as a number, stands where the owner's number was"""
    why=collections.Counter(why); q=R[keep]; s=2*q[:,4:7]; L=s.max(1); small=(L<.5)|(s[:,1]<.55)&(L<1.); why['trim under half a metre, or flat and under a metre (walk.py counts it)']=int(small.sum()); keep=keep[~small]; fl=flush(M[M[:,0]==0][:,1:9],R[keep,1:9]); why['flush with one measured piece']=int(fl.sum()); keep=keep[~fl]
    o=(lambda i:sum(int(round(min(1.,max(0.,float(R[i,10+k])))**.5*255))<<(16-8*k) for k in (0,1,2))) if paint else lambda i:OWN.index(own[i]) if own[i] in OWN else 0; n=lambda *v:[round(float(x),2) for x in v]; rows=[]
    for i in keep.tolist(): x=R[i]; rows.append(n(x[1],x[2]+up,x[3],2*x[4],2*x[5],2*x[6],np.degrees(np.arctan2(x[8],x[7])))+[o(i),int(x[9]),2 if x[0]==1 else 1]+(n(*x[16:19]) if x[0]==1 else []))
    b=np.flatnonzero((R[:,0]==2)&(R[:,15]!=22)&(R[:,9]!=12)); a,e=R[b,1:4],R[b,4:7]; m=np.zeros((len(b),8)); m[:,:3]=(a+e)/2; m[:,3:6]=np.abs(a-e)/2+R[b,7:8]; m[:,6]=1; ok=np.linalg.norm(a-e,axis=1)>.5; thin=2*R[b,7]<.03; near=touches(space(P),m); c=collections.Counter({'half a metre or shorter':int((near&~ok).sum()),'thinner than 0.03 m':int((near&ok&thin).sum()),'far from any place to stand':int((~near).sum())}); b=b[near&ok&~thin]
    return rows,[n(x[1],x[2]+up,x[3],x[4],x[5]+up,x[6],2*x[7])+[o(i),int(x[9])] for i,x in zip(b.tolist(),R[b])],why,c
def put(f,V,rows,bars,why,c,paint=False):
    head=dict(city=V['id'],heights='0 to 500; the start is 250',fields=['x','y','z','length','height','width','yaw','owner','surface','solid','arch: half width','arch: straight','arch: rise'],solid={'1':'a box, he bumps into it','2':'an arch, with its opening behind'},bar_fields=['x1','y1','z1','x2','y2','z2','thickness','owner','surface'],owners=OWN,note='only painted: nothing here carries load or stands in a test. walk.py stops at the rows, not at the bars',counts=dict(rows=len(rows),bars=len(bars),left_out=dict(why),bars_left_out=dict(c)))
    if paint: head.update({k:['colour' if v=='owner' else v for v in head[k]] for k in ('fields','bar_fields')}); head['owners']=[]
    with open(f+'.new','w') as h: h.write(json.dumps(head)[:-1]+', "rows": [\n'+',\n'.join(json.dumps(q,separators=(',',':')) for q in rows)+'\n], "bars": [\n'+',\n'.join(json.dumps(q,separators=(',',':')) for q in bars)+'\n]}\n')
    os.replace(f+'.new',f)
def load(D):
    A=D+'/all'; M=np.load(A+'/prims.npy',mmap_mode='r'); w=json.load(open(A+'/drawn.json')); n=len(w['own']); R=np.array(M[w['first']:w['first']+n],float); own=[]; last='skeleton'
    for o in w['own']: last=o or last; own.append(last)      # a part that was rebuilt later stands among its neighbours
    raw=open(D+'/walk-out.bin','rb').read(); k,_=np.frombuffer(raw,np.int32,2); c=np.frombuffer(raw,np.int32,k,8); y=np.frombuffer(raw,np.float32,k,8+4*k); return R,own,np.stack([(c%1000)*.5-250,y,(c//1000)*.5-250],1),np.array(M[:w['first']],float)
def write(D,V):
    R,own,P,M=load(D); keep,why,big=pick(R,own,P); skin=flush(M[M[:,0]==0][:,1:9],R[big,1:9],.3); big=big[~skin]; print(f'{int(skin.sum())} painted sheets over 3 m are the skin of one measured piece, no more than 0.3 m out of it; {len(big)} are not'); say=lambda i:dict(own=own[i],surface=int(R[i,9]),at=[round(float(v),1) for v in R[i,1:4]],size=[round(2*float(v),1) for v in R[i,4:7]])
    by=collections.defaultdict(list); [by[own[i]].append(say(i)) for i in big]
    for v in by.values(): v.sort(key=lambda q:-q['size'][0]*q['size'][2])
    with open(D+'/big.json','w') as f: json.dump(dict(version=V['id'],big=by),f)
    return R,own,keep,why,by,P,M
if __name__=='__main__':
    if sys.argv[1:]==['try']:
        r=lambda t,x,y,z,hx,hy,hz,mat=0,dist=0:[t,x,y,z,hx,hy,hz,1,0,mat,0,0,0,0,0,dist]+[0]*6
        R=np.array([r(0,5.,.5,0,.05,.5,5.),r(0,0,1.7,0,5.,.1,5.),r(0,0,6.,0,1.,.5,.1),r(0,1.,.8,1.,.2,.8,.2,12),r(0,80.,60.,80.,19.,.1,19.),r(0,0,1.,0,1.,1.,1.,0,22)],float); x,z=np.meshgrid(np.arange(-5,5,.5),np.arange(-5,5,.5)); P=np.stack([x.ravel(),0*x.ravel(),z.ravel()],1)
        k,w,b=pick(R,['a']*6,P); ok=k.tolist()==[0,1] and b.tolist()==[1,4] and w['outside the city']==1 and w['people, plants and small street life']==1 and w['far from any place to stand']==2; p=lambda a,b,r_:[2,*a,*b,r_,0,0]+[0]*12; G=np.vstack([R,r(0,0,-.03,0,1.,.05,1.),r(0,4.9,-.03,0,1.,.05,1.),p((0,1.,0),(4.,1.,0),.03),p((0,1.,0),(.3,1.,0),.03)]); M=np.array([r(0,0,-.5,0,5.,.5,5.)],float)
        K,W,_=pick(G,None,P); rows,bars,W,C=game(G,['skeleton']*len(G),K,W,P,M); ok&=[q[0] for q in rows]==[5.,0,4.9] and len(bars)==1 and W['flush with one measured piece']==1; G[0,10:13]=(1.,.25,0.); ok&=game(G,['skeleton']*len(G),K,W,P,M,paint=True)[0][0][7]==0xff8000 and rows[0][7]==0; print('for the game: a rail, a roof, paving over the edge:',rows,'; paving on the floor left out; bars:',bars)
        print('in the list:',k.tolist(),'big:',b.tolist(),dict(w),'as it should' if ok else 'WRONG'); sys.exit(not ok)
    D=os.environ['JOIN_DIR'].rstrip('/'); V=json.load(open(D+'/versions.json')); R,own,keep,why,by,P,M=write(D,V); print(f"city {V['id']}: {len(R)} painted parts, {len(keep)} near a place to stand",dict(collections.Counter(own[i] for i in keep)),'\nleft out:',dict(why))
    f=os.environ.get('OUTD') or D+'/city-drawn.json'; rows,bars,why,c=game(R,own,keep,why,P,M); put(f,V,rows,bars,why,c); print(f'for the game: {len(rows)} boxes and arches, {len(bars)} bars, {os.path.getsize(f)/1e6:.1f} MB in {f}\nleft out:',dict(why),dict(c))
    if os.environ.get('OUTC'): q=game(R,own,keep,why,P,M,paint=True); put(os.environ['OUTC'],V,*q,paint=True); print('with colours, without owners:',os.environ['OUTC'])
    for o,v in by.items():
        print(f'\nBIG, only painted, {o}: {len(v)}')
        for q in v[:25]: print(f"   {q['size'][0]:6.1f} x {q['size'][1]:5.1f} x {q['size'][2]:6.1f} m at {q['at']}, surface {q['surface']}")
