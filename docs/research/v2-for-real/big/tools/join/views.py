"""The houses one shot sees, with their windows, for a page that draws them plainly from afar.   CITY=city-XXXX.json OUTL=folder python views.py [m2-station ...]   (after cut.py; "try" tests itself)
Fields: x, y, z (middle, from the scene's zero point), along, up, across, yaw (as in the cut's far boxes), storeys, storey (height of one), first (where the first full storey starts above the bottom),
windows in a row on each long side, on each short side, glow (0 to 1, how many are lit), seed, r, g, b, seen (points of 0.25 degrees on which the shot sees it, from the best of its places). Most seen first.
Seen: rays from each place of the lens against every measured piece as a box. The natural rock and what is only painted hide nothing here, so a few houses too many are in it, none too few.
What stands within `near` of the lens hides nothing either: that is the scene's own building. What the cut has as a whole piece is left out."""
import json, math, os, sys
import numpy as np
VIEWS={'m2-station':dict(eyes=[(-6,2,4),(0,2,12),(6,2,4)],to=0,wide=55,low=-65,high=40,near=30,far=330)}      # to: 0 looks south, along +z
STEP=.25
def frames(P):
    c=np.array([p['c'] for p in P],float); s=np.array([p['size'] for p in P],float)/2; a=np.radians([p['yaw'] for p in P]); return c,s,np.cos(a),np.sin(a)
def seen(P,eye,v):
    """for each piece the number of rays that meet it first"""
    c,s,co,si=frames(P); az=np.radians(np.arange(v['to']-v['wide'],v['to']+v['wide'],STEP)); el=np.radians(np.arange(v['low'],v['high'],STEP)); best=np.full((len(el),len(az)),np.inf); who=np.full(best.shape,-1)
    d=c-np.array(eye,float); r=np.linalg.norm(s,axis=1); far=np.linalg.norm(d,axis=1)
    for i in np.argsort(far):
        if far[i]-r[i]<v['near'] or far[i]>v['far']: continue
        flat=math.hypot(d[i,0],d[i,2]); w=math.asin(min(1,r[i]/max(flat,r[i]))); m=math.atan2(d[i,0],d[i,2]); h=math.asin(min(1,r[i]/far[i])); e=math.asin(d[i,1]/far[i])
        a0,a1=np.searchsorted(az,[m-w,m+w]); e0,e1=np.searchsorted(el,[e-h,e+h])
        if a0==a1 or e0==e1: continue
        A,E=np.meshgrid(az[a0:a1],el[e0:e1]); x,y,z=np.sin(A)*np.cos(E),np.sin(E),np.cos(A)*np.cos(E); u=(x*co[i]-z*si[i],y,x*si[i]+z*co[i]); o=(-(d[i,0]*co[i]-d[i,2]*si[i]),-d[i,1],-(d[i,0]*si[i]+d[i,2]*co[i])); lo=np.zeros(A.shape); hi=np.full(A.shape,np.inf)
        for k in range(3):
            q=np.where(np.abs(u[k])<1e-9,1e-9,u[k]); p1,p2=(-s[i,k]-o[k])/q,(s[i,k]-o[k])/q; lo=np.maximum(lo,np.minimum(p1,p2)); hi=np.minimum(hi,np.maximum(p1,p2))
        hit=(hi>lo)&(lo>0)&(lo<best[e0:e1,a0:a1]); best[e0:e1,a0:a1][hit]=lo[hit]; who[e0:e1,a0:a1][hit]=i
    return np.bincount(who[who>=0],minlength=len(P))
def houses(P,v,skip=()):
    n=np.max([seen(P,e,v) for e in v['eyes']],0); R=[]
    for i in np.argsort(-n,kind='stable'):
        p=P[i]; h=p.get('homes')
        if not n[i]: break
        if h and 'storeys' in h and p['id'] not in skip: k=p['look']; R.append([round(x,2) for x in (*p['c'],*p['size'])]+[round(p['yaw'],1),h['storeys'],h['storey'],h['first'],*h['windows'],round(k['glow'],2),k['seed'],*(round(x,2) for x in k['colour']),int(n[i])])
    return R
if __name__=='__main__':
    if sys.argv[1:]==['try']:
        b=lambda id,z,w,x=0.,yaw=0.: dict(id=id,c=[x,0.,z],size=[w,20.,10.],yaw=yaw,homes=dict(storeys=6,storey=3.,first=1.,windows=[4,2]),look=dict(colour=[.5,.5,.5],glow=.4,seed=7))
        v=dict(eyes=[(0,0,0)],to=0,wide=50,low=-40,high=40,near=30,far=300); R=houses([b('behind',200,20.),b('front',100,40.),b('beside',150,20.,70.),b('own',10,60.),b('turned',150,60.,-90.,90.),b('cut',150,20.,110.)],v,('cut',)); x=[r[0] for r in R]
        want=[0.,70.,-90.]; ok=sorted(x)==sorted(want) and [r[2] for r in R if r[0]==0.]==[100.] and abs(R[0][-1]-math.degrees(2*math.atan(20/95))/STEP*math.degrees(2*math.atan(10/95))/STEP)<600; print(x,[r[-1] for r in R],'as it should' if ok else 'WRONG'); sys.exit(not ok)
    C=json.load(open(os.environ['CITY'])); O=os.environ['OUTL']
    for name in sys.argv[1:] or VIEWS:
        cut=json.load(open(f'{O}/{name}.json')); z=cut['zero']['city']; P=[]
        for p in C['pieces']:
            c=[round(p['c'][k]-z[k],3) for k in range(3)]
            if math.dist(c,(0,0,0))<VIEWS[name]['far']+60: P.append({**p,'c':c})
        R=houses(P,VIEWS[name],{p['id'] for p in cut['pieces']}); f=f'{O}/{name}-houses.json'
        head=dict(zero=cut['zero'],fields=['x','y','z','along','up','across','yaw','storeys','storey','first','windows along','windows across','glow','seed','r','g','b','seen']);
        with open(f,'w') as h: h.write(json.dumps(head)[:-1]+',"houses":[\n'+',\n'.join(json.dumps(r,separators=(',',':')) for r in R)+'\n]}\n')
        both=2*sum(r[7]*(r[10]+r[11]) for r in R); print(f"{name}: {len(R)} houses seen, of {sum(1 for p in P if p.get('homes'))} round about; {both} windows on all four sides; {os.path.getsize(f)/1e3:.0f} kB in {f}")
        want={tuple(b[:3]) for b in cut['far']['boxes'] if b[7]}; print('   of the far houses in the cut',len(want),'are among them',sum(any(math.dist(r[:3],w)<.05 for r in R) for w in want))
