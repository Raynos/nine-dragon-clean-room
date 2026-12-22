"""How wide is the way?   python wide.py [try]      (walk.py calls narrow(); by itself, after way.py: the eight main ways)
The lead's rule (22 December): a way counts if it is 0.9 m clear everywhere, because the game's body needs 0.64 m; the eight main ways need 2 m on streets, bridges and squares and 1.5 m on stairs. Where one is narrower, JOIN.md names the place and its width, and that is red for the lock.
walk.c steps from middle to middle of half-metre columns and takes a slit of 0.6 m for a lane. wide.c looks at his ground again every tenth of a metre. Walls, rails, thin things and edges all bound a way. A width is right, or up to 0.15 m too narrow where the way runs aslant or at the foot of a stair; so 0.15 m less than asked still passes on the main ways, and 0.12 m less than the body's 0.9 m.
A crack between two floors, up to 0.2 m wide, is stepped over like a joint in a pavement, unless something stands in it.
The way measured is the widest there is, not the shortest: each narrow spot named here is one that no other way goes round.
Doors and stairs inside houses (1.2 m) are not in the city's drawing yet, so nothing is said about them.
"try": lanes, a turned lane, a gap in a thin wall, a bridge and a stair of known width, a crack and a hole in a street, and a real landing beside a stair of the main tower (landing.json) that fooled the first version: open as it is, shut with a slit of 0.7 m across it."""
import json, math, os, subprocess, sys
import numpy as np
HERE_=os.path.dirname(os.path.abspath(__file__)); BODY=.9; MAIN=2.; STAIR=1.5; TINY=.15; NEAR=.12      # NEAR: the same for the body's 0.9 m, less, so that a slit of 0.7 m is shut wherever it lies
width=lambda d:np.where(np.asarray(d)>=130,9.,np.asarray(d,float)/50+.04)      # d: centimetres to where the ground ends, from the best of the points, which lies up to 5 cm beside the middle of the lane
def measure(tmp,start,targets=()):
    """for every place: the width of the widest way to it, and its own; for every target (x, y, z, how near): the way there, as x, y, z, width from the target back to the start"""
    with open(tmp+'/wide-in.bin','wb') as f: f.write(np.int32(len(targets)).tobytes()); f.write(np.asarray(targets,np.float32).reshape(-1,4).tobytes())
    exe=tmp+'/wide'; subprocess.run(['clang','-O3','-o',exe,HERE_+'/wide.c'],check=True); say=subprocess.run([exe,tmp+'/walk-in.bin',tmp+'/walk-out.bin',str(int(start)),tmp+'/wide-in.bin',tmp+'/wide-out.bin'],capture_output=True,text=True,check=True).stdout.strip()
    raw=open(tmp+'/wide-out.bin','rb').read(); n,t=np.frombuffer(raw,np.int32,2); w=np.frombuffer(raw,np.uint8,2*n,8); o=8+2*int(n); ways=[]
    for _ in range(t): k=int(np.frombuffer(raw[o:o+4],np.int32)[0]); p=np.frombuffer(raw[o+4:o+4+16*k],np.float32).reshape(-1,4).astype(float); o+=4+16*k; p[:,3]=width(p[:,3]); ways.append(p)
    return np.where(w[:n]>0,width(w[:n]),0.),np.where(w[n:]>0,width(w[n:]),0.),ways,say
def places(tmp):
    raw=open(tmp+'/walk-out.bin','rb').read(); n,nc=map(int,np.frombuffer(raw,np.int32,2)); return raw,n,nc,np.frombuffer(raw,np.int32,n,8),np.frombuffer(raw,np.float32,n,8+4*n),np.frombuffer(raw,np.int32,n,8+8*n)
def begin(c,Y,K,at=(-9.1,0.,75.6)):
    i=np.flatnonzero((abs((c%1000)*.5-249.75-at[0])<1)&(abs((c//1000)*.5-249.75-at[2])<1)&(abs(Y-at[1])<.8)); k=np.bincount(K[i]).argmax(); i=i[K[i]==k]; return int(i[np.argmin(abs((c[i]%1000)*.5-249.75-at[0])+abs((c[i]//1000)*.5-249.75-at[2]))])
def narrow(tmp):
    """takes from the start's ground everything the walker only gets to through less than 0.9 m; what is left is written back, and every other check reads that"""
    raw,n,nc,c,Y,K=places(tmp); s=begin(c,Y,K); w,own,_,say=measure(tmp,s); off=(K==K[s])&(w<BODY-NEAR); K=K.copy()
    if off.any():
        from way import links; from scipy.sparse.csgraph import connected_components
        i=np.flatnonzero(off); o=np.argsort(c[i],kind='stable'); m,l=connected_components(links(c[i].astype(np.int64),Y[i])[2],directed=False); lab=np.empty(len(i),int); lab[o]=l      # links() gives its places in the order of their columns
        size=np.bincount(lab)*.25; big=[int(k) for k in np.argsort(-size)[:250] if size[k]>=8]; X=np.stack([(c[i]%1000)*.5-249.75,Y[i],(c[i]//1000)*.5-249.75],1); at=[X[j[np.argmax(own[i[j]])]] for j in (np.flatnonzero(lab==k) for k in big)]; _,_,ways,_=measure(tmp,s,[(*p,.3) for p in at])
        L=[dict(ground=nc+k,area=float(size[k]),like=p.round(1).tolist(),pinch=t[-1] if (t:=spots(q,BODY) if len(q) else []) else None,more=t[:-1],apart=not len(q)) for k,p,q in zip(big,at,ways)]; K[i]=nc+lab; nc+=m      # spots() runs from the far end to the start: the last one is the first he comes to
    else: L=[]
    with open(tmp+'/narrow.json','w') as f: json.dump(dict(ground=int(K[s]),pieces=L),f)
    with open(tmp+'/walk-out.bin','wb') as f: f.write(np.int32([n,nc]).tobytes()); f.write(raw[8:8+8*n]); f.write(K.astype(np.int32).tobytes()); f.write(raw[8+12*n:])
    np.save(tmp+'/own.npy',own.astype(np.float32)); return f'{say}\n'+'\n'.join(f"{q['area']:.0f} m2 like {q['like']} behind {q['pinch']['width']} m at {q['pinch']['at']}" for q in L[:12] if q['pinch'])+f"\n{sum(q['area'] for q in L if q['apart']):.0f} m2 of that in {sum(q['apart'] for q in L)} pieces have no way at all on the fine grid: a crack of a tenth of a metre or a fault here; the largest: {[(round(q['area']),q['like']) for q in L if q['apart']][:4]}"+f'\n{off.sum()*.25:.0f} m2 are only reached through less than {BODY} m and do not count'
def needed(p):
    """what a main way needs at each of its points: a stair, its landings too, is where it climbs more than half a metre within four metres either way, so that a landing counts as stair"""
    g=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[:,:3],axis=0),axis=1))]; a,b=np.searchsorted(g,g-4.),np.minimum(np.searchsorted(g,g+4.),len(p)-1); return np.where(np.maximum(abs(p[a,1]-p[:,1]),abs(p[b,1]-p[:,1]))>.5,STAIR,MAIN)
def spots(p,need=MAIN):
    """the places on a way that are narrower than this: middle of the narrowest point, its width, how long it stays so"""
    out=[]; bad=p[:,3]<need-(NEAR if np.ndim(need)==0 and need==BODY else TINY); g=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[:,:3],axis=0),axis=1))]; i=0
    while i<len(p):
        if not bad[i]: i+=1; continue
        j=i
        while j+1<len(p) and (bad[j+1:j+11]).any(): j+=1      # a metre of wider ground between two narrow spots does not make them two
        k=i+int(np.argmin((p[:,3]-need)[i:j+1])); out.append(dict(need=float(np.broadcast_to(need,len(p))[k]),at=[round(v,2) for v in p[k,:3].tolist()],width=round(float(p[k,3]),1),metres=round(float(g[j]-g[i]),1))); i=j+1
    return out
if __name__=='__main__' and sys.argv[1:]==['try']:
    import tempfile; src=open(HERE_+'/walk.c').read(); bx=lambda x,y,z,hx,hy,hz,a=0.:[0,x,y,z,hx,hy,hz,math.cos(a),math.sin(a),0,0,0]; got={}
    def world(more,deck=None,A=None,a=(-10.,0.,0.),b=((10.,0.,0.,1.5),(10.,2.,0.,1.5))):
        """two floors of 12 x 12 m with 8 m between them, joined by what is given"""
        A=A+more if A else [bx(-10,-1,0,6,1,6),bx(10,-1,0,6,1,6)]+(deck or [bx(0,-1,0,4,1,6)])+more
        with tempfile.TemporaryDirectory() as t:
            with open(t+'/walk-in.bin','wb') as f: f.write(np.int32(len(A)).tobytes()); f.write(np.asarray(A,np.float32).tobytes()); f.write(np.full((251,251),-200.,np.float32).tobytes())
            subprocess.run(['clang','-O3','-o',t+'/walk',HERE_+'/walk.c'],check=True); subprocess.run([t+'/walk',t+'/walk-in.bin',t+'/walk-out.bin'],check=True,capture_output=True); _,n,nc,c,Y,K=places(t); _,_,w,_=measure(t,begin(c,Y,K,a),b); w=max(w,key=len); return round(float(w[:,3].min()),2) if len(w) else 0.
    def lane(w,a=0.,off=.13,hx=3.):
        c,s=math.cos(a),math.sin(a); return [bx(e*(w/2+4)*s,1.5,off+e*(w/2+4)*c,hx,1.5,4,a) for e in (-1,1)]
    want={f'a lane of {w} m':(w,world(lane(w))) for w in (.6,.95,1.4,2.05)}; want.update({f'a turned lane of {w} m':(w,world(lane(w,.4))) for w in (.65,.95,2.1)})
    want['a gap of 0.7 m in a wall 4 cm thick']=(.7,world(lane(.7,0.,.13,.02))); want['a bridge of 1.5 m without a wall']=(1.5,world([],[bx(0,-1,.1,4,1,.75)])); want['a stair of 1.6 m at 45 degrees']=(1.6,world([bx(10,1,0,6,1,6)],[bx(-4+(i+.5)*.25,-1+(i+1)*.25-(max(0,i-7))*.25,.1,.125,1,.8) for i in range(32)])); want['two lanes, 0.7 and 1.6 m']=(1.6,world([bx(0,1.5,-3.65,3,1.5,2.35),bx(0,1.5,.3+.0,3,1.5,.9),bx(0,1.5,4.4,3,1.5,1.6)]))
    want['a street of 6 m with a crack of 0.12 m across it']=(9.,world([],[bx(-2.06,-1,0,1.94,1,3),bx(2.06,-1,0,1.94,1,3)]));      # 9 stands for anything over 2.6 m
    want['the same with a hole of 0.45 m across it']=(0.,world([],[bx(-2.225,-1,0,1.775,1,3),bx(2.225,-1,0,1.775,1,3)]))
    LAND=[[0,*b,0,0,0] for b in json.load(open(HERE_+'/landing.json'))['boxes']]; walls=lambda w,x=-10.46,z=-26.22,t=math.radians(22.5):[[0,x+e*(w/2+2)*math.cos(t),-129.,z-e*(w/2+2)*math.sin(t),2.,1.,.05,math.cos(t),math.sin(t),0,0,0] for e in (-1,1)]
    for name,w,more in (('the landing of the main tower, as it is',1.36,[]),('the same with a slit of 1.1 m',1.1,walls(1.1)),('the same with a slit of 0.7 m',.7,walls(.7))): want[name]=(w,world(more,None,LAND,(-11.75,-130.,-28.5),[(-10.3,-130.,-25.2,.6)]))
    got=want['the same with a slit of 0.7 m'][1]; print('  the slit of 0.7 m is',('shut','OPEN')[got>=BODY-NEAR],'and the landing',('SHUT','open')[want['the landing of the main tower, as it is'][1]>=BODY-NEAR])
    bad=[k for k,(a,b) in want.items() if not -.17<b-a<.05]; [print(f'  {k}: measured {b}') for k,(a,b) in want.items()]; print('as it should' if not bad else f'WRONG: {bad}'); sys.exit(bool(bad))
if __name__=='__main__':
    from shapes import *
    W=json.load(open(D+'/ways.json')); F=json.load(open(D+'/floors.json')); assert W['version']==F['version']==V['id']; P,_,_=load(); raw,n,nc,c,Y,K=places(D); s=begin(c,Y,K)
    main=[w for w in W['ways'] if w['to'].startswith(('the floor of the gorge','the west','the east','the north','the south','the highest place'))]; goal=[(w['to'],[w['points'][-1][0],w['points'][-1][1]-250,w['points'][-1][2]]) for w in main]; FL_=json.load(open(D+'/walked.json'))['floors']; import re
    for j in range(1,8):
        l=[q for q in FL_ if re.match(rf'lantern\.{j}\.\d+\.street$',q['id']) and q['how']=='reached']; goal+=[(f'ring {j} inside the main tower',l[0]['at'])] if l else []
    low=min((q for q in FL_ if q['how']!='blocked' and __import__('floors').kind(q['id'])=='street'),key=lambda q:q['at'][1]); goal+=[('the lowest street',low['at'])] if low['how']=='reached' else []; nm=len(goal)
    goal+=[(f"{q['place']}",q['stand']) for q in F['places'] if q.get('stand') and q['how']=='reached']
    w,own,ways,say=measure(D,s,[(*p,1.5) for _,p in goal]); print(say); B=[(b,q['id']) for q in P for b in boxes(q,1.)]; X=np.array([b[:7] for b,_ in B])
    def beside(p):
        """the two pieces nearest to this point that stand in the way of a body here"""
        u,v=p[0]-X[:,0],p[2]-X[:,1]; ca,sa=np.cos(X[:,4]),np.sin(X[:,4]); r=np.hypot(np.maximum(abs(u*ca-v*sa)-X[:,2],0),np.maximum(abs(u*sa+v*ca)-X[:,3],0)); r[(X[:,5]>p[1]+1.9)|(X[:,6]<p[1]+.5)|(r>1.3)]=9; out=[]
        for i in np.argsort(r)[:40]:
            if r[i]<9 and B[i][1] not in out: out.append(B[i][1])
        return out[:2]
    out=[]; MW={n_ for n_,_ in goal[:nm]}
    for (name,_),p in zip(goal,ways):
        l=spots(p,needed(p)) if len(p) else []; [q.update(beside=beside(q['at'])) for q in l]; out.append(dict(to=name,main=name in MW,width=round(float(p[:,3].min()),1) if len(p) else 0.,ok=bool(len(p)) and not l,narrow=l if name in MW else sorted(l,key=lambda q:q['width'])[:1]))
    with open(D+'/wide.json','w') as f: json.dump(dict(version=V['id'],body=BODY,main=MAIN,ways=out),f)
    print(f"{NAME}\nthe main ways, each the widest there is; {MAIN} m are needed, {STAIR} m on stairs")
    for q in out:
        if q['main']:
            print(f"  {'yes' if q['ok'] else 'RED'} {q['to']}: narrowest {'2 m or more' if q['width']>=MAIN else str(q['width'])+' m'}")
            for h in sorted(q['narrow'],key=lambda h:h['width'])[:12]: print(f"        {h['width']} m where {h['need']} are needed, for {h['metres']} m at {h['at']}, beside {', '.join(h['beside']) or 'an edge'}")
    print('mission places by the width of their way:',', '.join(f"{q['to']} {'2+' if q['width']>=2 else q['width']}" for q in out if not q['main']))
