"""What a shot sees of the city, and all it stands on, down to the rock: no house hangs in the air.   CITY=city-XXXX.json python whole.py m6-house out.json     ("try" tests itself)
Frame: the scene's own. `turn` degrees and `at` are how it lies in the city: city (x, z) = at + the scene's (x, z) turned by `turn` from x towards z; heights at[1] + y.
rows: x, y, z (middle), long, high, wide, turn, r, g, b, is, storeys, tilt: as src/one/m6/city.json, one number more. is: h house, c concrete, m steel, w timber. tilt: degrees a sloping bar's end leans up, 0 for all others; tilt first, then turn.
part 'seen' first, then from `feet_from` on what is there only because something seen stands on it. ground: the natural rock's heights in the scene's frame, z fastest inside x, ready for a mesh; what stands on rock stands on it.
Seen as views.py has it: rays from the shot's places, natural rock and painted parts hide nothing."""
import json, math, os, sys
import numpy as np
from views import seen
SHOTS={'m6-house':dict(turn=47.19028,at=(173.397,242.,38.189),skip=('d.block.','d.terrace.'),far=[dict(to=90,wide=90,far=260,low=-70,high=70),dict(to=-90,wide=90,far=80,low=-80,high=70)],near=16,eyes=[(4,0,3),(4,-14,5),(4,-30,5),(4,-44,5)],ground=(-90,260,-260,260,5),least=3)}
def into(P,s):
    a=math.radians(s['turn']); c,k=math.cos(a),math.sin(a); X,Y,Z=s['at']; R=[]
    f=lambda q:[(q[0]-X)*c+(q[2]-Z)*k,q[1]-Y,-(q[0]-X)*k+(q[2]-Z)*c]
    for p in P:
        q=dict(p,c=f(p['c']),yaw=(p['yaw']+s['turn']+180)%360-180)
        if p['shape']=='bar': q['ends']=[f(e) for e in p['ends']]
        R.append(q)
    return R
def row(p):
    c,s,w,t=p['c'],p['size'],p['yaw'],0.
    if p['shape']=='bar': a,b=p['ends']; d=[b[k]-a[k] for k in range(3)]; g=math.hypot(d[0],d[2]); c=[(a[k]+b[k])/2 for k in range(3)]; s=[math.dist(a,b),*p['thick']]; w=math.degrees(math.atan2(-d[2],d[0])) if g>1e-3 else w; t=math.degrees(math.atan2(d[1],g))
    h=(p.get('homes') or {}).get('storeys',0); return [*(round(float(v),2) for v in (*c,*s)),round(w,1),*(round(v,2) for v in p['look']['colour']),'h' if p['kind']=='shell' else 'm' if p.get('mat') in('steel','lattice') else 'w' if p.get('mat')=='timber' else 'c',h,round(t,1)]
def whole(P,s):
    """the pieces a shot sees, then what those stand on, all in the scene's frame"""
    Q=[p for p in into(P,s) if not p['id'].startswith(s['skip'])]; n=np.zeros(len(Q),int)
    for v in s['far']:
        for e in s['eyes']: n=np.maximum(n,seen(Q,e,{**v,'near':s['near']}))
    ix={p['id']:i for i,p in enumerate(Q)}; A=[i for i in np.argsort(-n,kind='stable') if n[i]>=s['least']]; got=set(A); todo=list(A); F=[]
    while todo:
        for o in Q[todo.pop()]['on']:
            j=ix.get(o)
            if j is not None and j not in got: got.add(j); todo.append(j); F.append(j)
    return [Q[i] for i in A],[Q[i] for i in F]
def rock(s,land):
    g=np.array(land['heights']); x0,x1,z0,z1,t=s['ground']; a=math.radians(s['turn']); X,Z=np.meshgrid(np.arange(x0,x1+.1,t),np.arange(z0,z1+.1,t),indexing='ij'); cx=s['at'][0]+X*math.cos(a)-Z*math.sin(a); cz=s['at'][2]+X*math.sin(a)+Z*math.cos(a)
    i=np.clip((cz+250)/2,0,249.99); j=np.clip((cx+250)/2,0,249.99); u,v=i.astype(int),j.astype(int); f,h=i-u,j-v; H=(g[u,v]*(1-f)+g[u+1,v]*f)*(1-h)+(g[u,v+1]*(1-f)+g[u+1,v+1]*f)*h-s['at'][1]; return X,Z,H
def floating(L,X,Z,H,t,slack=1.):
    """pieces that stand on rock and end higher than `slack` over the ground given, everywhere under them and up to a metre beside them: they would look as if in the air"""
    B=[]
    for p in L:
        if 'rock' not in p['on']: continue
        r=row(p); a=math.radians(r[6]); l,w=r[3]/2+1,r[5]/2+1; tilt=abs(math.sin(math.radians(r[12])))*r[3]/2; low=r[1]-max(r[4]/2,tilt); ok=False
        for u in np.linspace(-l,l,5):
            for v in np.linspace(-w,w,5):
                x=r[0]+u*math.cos(a)+v*math.sin(a); z=r[2]-u*math.sin(a)+v*math.cos(a); i,j=(x-X[0,0])/t,(z-Z[0,0])/t
                if not(0<=i<H.shape[0]-1 and 0<=j<H.shape[1]-1): ok=True; continue
                m,n=int(i),int(j); f,g=i-m,j-n; h=(H[m,n]*(1-f)+H[m+1,n]*f)*(1-g)+(H[m,n+1]*(1-f)+H[m+1,n+1]*f)*g; ok|=low<=h+slack
        if not ok: B.append(p['id'])
    return B
if __name__=='__main__':
    if sys.argv[1:]==['try']:
        b=lambda id,c,s,on,kind='column',**k: dict(id=id,kind=kind,shape='box',c=list(c),size=list(s),yaw=0.,on=on,look=dict(colour=[.5]*3),**k)
        P=[b('house',(0,50,100),(20,20,10),['leg'],'shell',homes=dict(storeys=6)),b('leg',(0,20,104),(2,40,2),['foot']),b('foot',(0,-1,104),(3,4,3),['rock']),b('screen',(0,30,60),(60,60,1),['rock'],'wall'),b('hidden',(0,10,120),(5,10,5),['rock']),b('own.x',(0,50,40),(60,60,1),['rock'],'wall'),b('air',(30,60,90),(5,5,5),['rock'])]; P[3]['size'][1]=60.; P[3]['c'][1]=15.
        s=dict(turn=90.,at=(0.,40.,0.),skip='own.',far=[dict(to=90,wide=90,far=260,low=-70,high=70)],near=5,eyes=[(0,10,0)],ground=(0,200,-100,100,5),least=3); land=dict(heights=[[0.]*251]*251); A,F=whole(P,s); X,Z,H=rock(s,land); r=row(A[[p['id'] for p in A].index('house')])
        a=[p['id'] for p in A]; f=[p['id'] for p in F]; fl=floating(A+F,X,Z,H,5); ok=set(a)=={'house','screen','air'} and set(f)=={'leg','foot'} and [round(v) for v in r[:3]]==[100,10,0] and r[6]==90. and fl==['air']; print(a,f,r,fl,'as it should' if ok else 'WRONG'); sys.exit(not ok)
    name,out=sys.argv[1:3]; s=SHOTS[name]; C=json.load(open(os.environ['CITY'])); A,F=whole(C['pieces'],s); X,Z,H=rock(s,C['land']); fl=floating(A+F,X,Z,H,s['ground'][4]); R=[row(p) for p in A+F]; x0,x1,z0,z1,t=s['ground']
    head=dict(turn=s['turn'],at=s['at'],fields=['x','y','z','long','high','wide','turn','r','g','b','is','storeys','tilt'],feet_from=len(A),ground=dict(x0=x0,z0=z0,step=t,nx=H.shape[0],nz=H.shape[1],heights=[round(float(v),1) for v in H.ravel()]))
    with open(out,'w') as f: f.write(json.dumps(head)[:-1]+',"rows":[\n'+',\n'.join(json.dumps(r,separators=(',',':')) for r in R)+'\n]}\n')
    hs=[p for p in A if p['kind']=='shell']; print(f'{name}: {len(A)} pieces seen, {len(hs)} of them houses; {len(F)} more under them, {sum(p["kind"]=="shell" for p in F)} of them houses; boxes {12*len(R)} triangles, ground {2*(H.shape[0]-1)*(H.shape[1]-1)}; {os.path.getsize(out)/1e3:.0f} kB'); print('on rock, yet more than a metre over the ground given:',len(fl),'of',sum('rock' in p['on'] for p in A+F),fl[:12])
    old=os.environ.get('ROWS')
    if old:
        q=json.load(open(old)); T={}; [T.setdefault((round(r[0]),round(r[2])),[]).append(r) for r in R]; near=lambda o:any(math.dist(o[:3],r[:3])<.3 for i in(-1,0,1) for j in(-1,0,1) for r in T.get((round(o[0])+i,round(o[2])+j),[])); h=[o for o in q if o[10]=='h']; m=[o for o in h if near(o)]; print(f'of the {len(h)} houses in {os.path.basename(old)} {len(m)} are here too, same place; e.g. turn there and here',[(o[6],r[6],o[3:6],r[3:6]) for o in m[:3] for r in R if math.dist(o[:3],r[:3])<.3][:3])
