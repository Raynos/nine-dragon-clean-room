"""Counts taken from the data, not by eye: levels at named spots, walkable ground per district, places to enter, fill, height shares."""
import pickle, json, math, numpy as np, collections, os
H=os.path.dirname(os.path.abspath(__file__)); os.chdir(H)
W=pickle.load(open('walk.pkl','rb')); PC=json.load(open('pieces.json'))
from city import DIST
from ground import ground,G,FLOOR
def near(x,z,r):
    """heights of every walkable patch that comes within r of the upright line through x,z"""
    ys=[]
    for (cx,cy,cz,hx,hz,yw,d,id) in W:
        a=math.radians(yw); c,s=math.cos(a),math.sin(a); dx,dz=x-cx,z-cz; u=dx*c-dz*s; v=dx*s+dz*c; e=math.hypot(max(abs(u)-hx,0),max(abs(v)-hz,0))
        if e<=r: ys.append((round(float(cy),1),DIST[d]))
    out=[]
    for y,d in sorted(ys):
        if not out or y-out[-1][0]>2.9: out.append((y,d))                       # floors less than a storey apart count once
    return out
def spots(S):
    for n,(x,y,z) in S.items():
        a,b=near(x,z,3.),near(x,z,25.); f=lambda L:(sum(q>y+2.9 for q,_ in L),sum(q<y-2.9 for q,_ in L)); print(f'{n:34s} at {y:7.1f}  straight over/under {f(a)}  within 25 m {f(b)}  districts within 25 m: {len(set(d for _,d in b))}  span {b[0][0] if b else 0}..{b[-1][0] if b else 0}')
def area():
    A=collections.Counter(); N=collections.Counter(); lo={}; hi={}
    for (cx,cy,cz,hx,hz,yw,d,id) in W:
        if max(abs(cx),abs(cz))>250: continue
        A[d]+=4*hx*hz; lo[d]=min(lo.get(d,9e9),cy); hi[d]=max(hi.get(d,-9e9),cy)
    F=collections.Counter()
    for q in PC:
        if q['kind']=='shell' and max(abs(q['c'][0]),abs(q['c'][2]))<250: L,h,D=q['size']; F[q['dist']]+=L*D*max(1,h/3.); N[q['dist']]+=max(1,int(L*D/60))   # one place to enter for each 60 m2 of ground floor
    return A,F,N,lo,hi
if __name__=='__main__':
    A,F,N,lo,hi=area(); print('district                 streets m2   floors m2  ground-floor units   low   high'); 
    for d in sorted(A,key=lambda d:-A[d]): print(f'{d:2d} {DIST[d]:22s}{A[d]:9.0f}{F[d]:12.0f}{N[d]:12d}{lo[d]:12.0f}{hi[d]:7.0f}')
    print('total streets',round(sum(A.values())),'floors in buildings',round(sum(F.values())),'units',sum(N.values()))
    v=sum(q['size'][0]*q['size'][1]*q['size'][2] for q in PC if q['kind']=='shell' and max(abs(q['c'][0]),abs(q['c'][2]))<250); rock=float((G-FLOOR+10).mean()*250000); print(f'buildings fill {v/125e6*100:.1f}% of the cube, rock {rock/125e6*100:.1f}%, air {100-(v+rock)/125e6*100:.1f}%')
    print('ground runs from',G.min(),'to',G.max(),'; highest street',max(w[1] for w in W),'; highest building top',max(q['c'][1]+q['size'][1]/2 for q in PC if q['kind']=='shell'))
    spots({'Start: gate bridge':(2,0,75),'Lantern, west ring':(-34,-54,20),'Great arch over the fork':(2,87.8,-61),'Coffin Row, west cliff':(-76,-91.5,-122),'Black Lotus, east cliff':(77,-79,-122),'Gauge, spiral':(22,-10,-126),'Well, ring street':(-134,-108,146),'Under the rail truss':(-134,-86,106),'Drum, station':(146,-28,144),'Prow hall':(2,-119,112),'Furnace Row':(-60,-108,164),'Sparrow Town':(62,-100,160)})
