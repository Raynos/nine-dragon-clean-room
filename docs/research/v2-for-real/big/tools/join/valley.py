"""What stands round the railway's open stretch, as plain boxes for a ride.   CITY=city-XXXX.json python valley.py out.json     ("try" tests itself)
Frame: x east as in the city, y 0 is 214 m under the rails, z south from the track's middle. boxes: middle x, y, z; along, up, across; yaw (degrees, the long side turned from east towards north); pitch (degrees, its east end up when yaw is 0);
storeys (0: no house); colour 0xrrggbb as a number; kind (number in `kinds`). Arches are cut into eight upright slices, so that their opening stays open.
Within 40 m of the rails (in the cross-section, not only sideways) every measured piece; further off the largest as seen from the rails, until `most` is reached. ground: the natural rock's heights, a point every 8 m, x fastest.
near: what comes closer than 6 m to the rails' middle line, with its distance; own: true for the railway's own pieces."""
import json, math, os, sys
import numpy as np
RAIL=278.; HIGH=214.; Z=-.7; X=(-203.,201.); SIDE=250.; NEAR=40.; KINDS=['house','walkway','stair','roof','wall','frame','bridge']
def sort(p):
    k,i=p['kind'],p['id'].lower()
    if k=='shell': return 0
    if k=='flight': return 2
    if k=='slab': return 3 if 'roof' in i else 1
    if k=='wall': return 4
    return 6 if k in('truss','bridge','arch','archrib') else 5
def boxes(p):
    """its boxes in the city's frame: middle, size, yaw, pitch"""
    c,s,w=p['c'],p['size'],p['yaw']
    if p['shape']=='bar':
        a,b=p['ends']; d=[b[k]-a[k] for k in range(3)]; f=math.hypot(d[0],d[2]); return [([(a[k]+b[k])/2 for k in range(3)],[math.dist(a,b),*p['thick']],math.degrees(math.atan2(-d[2],d[0])) if f>1e-3 else w,math.degrees(math.atan2(d[1],f)))]
    if p['shape']!='arch': return [(c,s,w,0.)]
    h,straight,rise=p['arch']; R=[]; n=8; t=s[0]/n; co,si=math.cos(math.radians(w)),math.sin(math.radians(w))
    for i in range(n):
        u=-s[0]/2+(i+.5)*t; o=straight+rise*math.sqrt(max(0.,1-(u/h)**2)) if abs(u)<h else 0.; up=s[1]-o
        if up>.05: R.append(([c[0]+u*co,c[1]+s[1]/2-up/2,c[2]-u*si],[t,up,s[2]],w,0.))
    return R
def off(b,x=None):
    """how far the box is from the rails' middle line"""
    c,s,w,q=b; x=np.arange(X[0],X[1]+.1,.25) if x is None else x; d=np.stack([x-c[0],0*x+RAIL-c[1],0*x+Z-c[2]]); w,q=math.radians(w),math.radians(q); co,si=math.cos(w),math.sin(w)
    f=d[0]*co-d[2]*si; u=(f*math.cos(q)+d[1]*math.sin(q),-f*math.sin(q)+d[1]*math.cos(q),d[0]*si+d[2]*co); return float(np.sqrt(sum(np.maximum(np.abs(v)-s[k]/2,0)**2 for k,v in enumerate(u))).min())
def make(P,most=5900):
    A,B,N=[],[],[]
    for p in P:
        if abs(p['c'][2]-Z)-p['size'][0]/2>SIDE or p['c'][0]+p['size'][0]/2<X[0] or p['c'][0]-p['size'][0]/2>X[1]: continue
        l=boxes(p); m=min(off(b) for b in l); k=p['look']['colour']; h=(p.get('homes') or {}).get('storeys',0); col=sum(int(round(min(1.,max(0.,v))**.5*255))<<(16-8*i) for i,v in enumerate(k))
        r=[[round(b[0][0],2),round(b[0][1]-RAIL+HIGH,2),round(b[0][2]-Z,2),*(round(v,2) for v in b[1]),round(b[2],1),round(b[3],1),h,col,sort(p)] for b in l]
        if m<6: N.append(dict(id=p['id'],kind=KINDS[sort(p)],off=round(m,2),own=p['id'].startswith(('rail.','line.')),at=r[0][:3]))
        s=sorted(p['size']); (A if m<=NEAR else B).append((s[1]*s[2]/max(m,1)**2,r))
    B.sort(key=lambda q:-q[0]); R=[b for _,r in A for b in r]; near=len(R)
    for _,r in B:
        if len(R)+len(r)>most: break
        R+=r
    return R,near,sorted(N,key=lambda q:q['off']),len(A)+len(B)
if __name__=='__main__':
    q=lambda id,c,s,yaw=0.,shape='box',**k: dict(id=id,kind=k.pop('kind','beam'),shape=shape,c=list(c),size=list(s),yaw=yaw,look=dict(colour=[1.,.25,0.]),**k)
    if sys.argv[1:]==['try']:
        P=[q('a',(0,278,9.3),(10,4,10)),q('b',(0,268,Z),(40,4,2),30.),q('rail.0',(0,275,Z),(20,6,8)),q('far',(0,100,200),(20,60,20),kind='shell',homes=dict(storeys=20)),q('out',(0,100,300),(20,60,20)),q('bar',(0,260,Z),(20,1,1),0.,'bar',ends=[[-10,250,Z],[10,270,Z]],thick=[1,1]),q('arch',(0,240,Z),(20,10,4),0.,'arch',arch=[10,0,9.])]
        R,n,N,_=make(P); o={k['id']:k['off'] for k in N}; ok=o=={'a':5.,'rail.0':0.} and len(R)==n+1 and R[-1][8]==20 and R[-1][9]==0xff8000 and sum(r[10]==5 for r in R)==12 and abs(off(boxes(P[5])[0])-7.65)<.05 and any(r[7]==45. for r in R); print(o,n,len(R),round(off(boxes(P[5])[0]),2),'as it should' if ok else 'WRONG'); sys.exit(not ok)
    C=json.load(open(os.environ['CITY'])); R,near,N,al=make(C['pieces']); g=C['land']['heights']; s=4; row=range(0,251,s)
    head=dict(about='what stands round the open railway in the drawn city, metres',city=C['city'],frame='x east as in the city; y 0 is 214 m under the rails; z south from the middle of the track',line=dict(points=[[X[0],HIGH,0.],[X[1],HIGH,0.]],city=[[X[0],RAIL,Z],[X[1],RAIL,Z]]),kinds=KINDS,fields=['x','y','z','along','up','across','yaw','pitch','storeys','colour','kind'],ground=dict(step=8,n=len(row),x0=-250.,z0=round(-250.-Z,2),heights=[round(g[i][j]-RAIL+HIGH,1) for i in row for j in row]),near=N)
    with open(sys.argv[1],'w') as f: f.write(json.dumps(head)[:-1]+',"boxes":[\n'+',\n'.join(json.dumps(r,separators=(',',':')) for r in R)+'\n]}\n')
    print(f"city {C['city'] if not isinstance(C['city'],dict) else ''}: {len(R)} boxes, {near} of them within {NEAR:.0f} m of the rails; {al} pieces lie in the strip; {os.path.getsize(sys.argv[1])/1e3:.0f} kB"); print('closer than 6 m, not the railway\'s own:',[(q['id'],q['off'],q['at']) for q in N if not q['own']])
