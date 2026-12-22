"""Any scene's part of the joined city, for a page of its own.   JOIN_DIR=... CITY=city-XXXX.json OUTL=folder python cut.py [m3-stair ...]      (after togame.py and drawn.py; none named: all of CUTS)
Mission 1 has its own script, level.py; the shape is the same as its market.json. x east, y up, z south, metres, from the scene's zero point.
zero      city: the zero point in the city, x, height 0 to 500, z. turned: always 0, the axes are the city's
counts, pieces, rows, bars, fields, bar_fields, solid     as in market.json (src/page/pieces.ts and drawn.ts): what stands within `near` metres of the scene's own line
marks     points with the way one looks there, in degrees: 0 north, 90 east, 180 south. floor false: nothing to stand on is drawn within 1.5 m of it
spots     every floor in it that has a name: id, x, y, z, can he walk there from the start square in this city
fronts, openings     house walls along ground, and doorways in thick walls, as level.py explains them. doors are never drawn
rock      the natural rock from above, a field of `step` metres from x0, z0, x fastest; rooms: what is cut out of it (c, half, yaw)
far       fields, boxes: everything else as plain boxes, houses with storeys, the largest as seen from the scene's line, up to `most`
says      what whoever uses it has to know"""
import collections, json, math, os, re, sys
import numpy as np
NAMES=[a for a in sys.argv[1:]]; sys.argv=sys.argv[:1]
import level, wide
from level import UP, KEEP, fronts, stack, openings, turn, gorge
from floors import stand
LUCKY=(172.7,38.9,132.8)      # the Red Door block's own frame: u along it, v into the hill
def rd(u,v): a=math.radians(LUCKY[2]); return LUCKY[0]+u*math.cos(a)+v*math.sin(a),LUCKY[1]-u*math.sin(a)+v*math.cos(a)
at=lambda u,v,y:(rd(u,v)[0],y,rd(u,v)[1]); OUT=227.2      # and the way out of its front door
DOOR=at(-6,-7,-57.26)
CUTS={
 'm3-stair':dict(line=[DOOR,at(-6,-25,-58)],near=38,y=(-85,-20),zero=DOOR,most=1500,marks={'the theatre door, on its sill':(*DOOR,OUT),'before the door':(*at(-6,-11,-58),OUT-180),'top of the wall stair':(137.7,-58,29.,60),'head of the old stair':(*at(0,11.5,-58),OUT-180)},
   says='The terrace before the theatre is level at -58. The long stair street of the story, from -8 or up from below, is not drawn: only the wall stair at x 138, z 29, which climbs 68 m in the open from -126 to this level. The head of the old stair is shut by a wall in this city'),
 'm3-gate':dict(line=[at(0,14,-166.3),at(0,-27,-182)],near=16,y=(-196,-150),zero=at(0,6.2,-166),most=0,marks={'before the gate':(*at(0,9,-166),OUT),'foot of the old stair':(*at(0,14,-166.3),OUT),'behind the gate':(*at(0,3.6,-167),OUT),'end of the drawn street':(*at(0,-24.5,-181),OUT)},
   says='The gate and the street behind it are only painted: look for them in rows, not in pieces. The gate is a solid wall 6.8 m wide and 5.2 m high without a leaf that opens. The street goes down 16 m over 34 m in broad steps of 0.94 m, too high to climb back up; the story wants more of it than is drawn'),
 'm2-station':dict(line=[(190,-24,12),(192,45,12)],near=38,y=(-40,60),zero=(194.,29.1,12.),most=2000,marks={'platform':(194,29.1,12,0),'the platform edge':(193.6,29.1,2.2,0),'the track goes into the rock':(200.,28.,-.7,90),'head of the porters\' stair, planned':(196.3,29.1,11.9,90),'the hall':(194,1.4,12,270),'street before the station':(186,0,12,90)},
   says='The wall below the station with the climb, and the station on it. The track lies north of the platform along x, its middle at z -12.7, its deck 1.1 m under the platform; it comes in the open from the west and goes into the rock at x 6. No footbridge is drawn over it anywhere. The stair for the porters from the hall up to the platform is being drawn and not in this city'),
 'm2-terminus':dict(line=[(-4,-24,140),(-4,-24,222)],near=16,y=(-32,-8),zero=(3.,-24.4,187.),most=0,marks={'east platform':(3,-24.4,187,0),'west platform':(-11,-24.4,187,0),'way out to the market':(-4,-24,141,0)},says='In the rock behind the market: platforms on both sides of one track, 66 m long, the market hall lies at the north end'),
 'm5-roof':dict(line=[at(-10,0,-8),at(10,0,-8)],near=35,y=(-45,30),zero=at(-9,-5.5,-8.),most=3000,marks={'at the front parapet':(*at(-9,-5.5,-8.),215),'middle of the roof':(*at(2,-3,-8.),215)},
   says='The front of the block looks to 227 degrees. The middle of the New Tower stands at 211 degrees, 106 m away, and the gallery of its floor 40 at 222, 97 m away and 128 m higher (floor40). This roof is not on a way from the start square in this city'),
 'm5-hum':dict(line=[(74,-121,-70),(74,-60,-175)],near=26,y=(-135,-40),zero=(69.4,-102.0,-147.4),most=1500,marks={'a deck of the galleries':(69.4,-102.0,-147.4,0)},says='The cable galleries of Hum Street: decks on brackets along the cliff, 7 m each; most are not joined to each other in this city'),
 'm5-switch':dict(line=[(64,-186,-58),(68,-186,-94)],near=22,y=(-194,-140),zero=(64.,-186.,-76.),most=0,marks={'middle of the hall':(64,-186,-76,0)},says='The switch hall: rows of cabinets between two lines of columns, ribs across it, on bare ground'),
 'm4-hall':dict(line=[(119,-186,140),(121,-186,140)],near=48,y=(-196,-138),zero=(120.,-186.,140.),most=1200,marks={'middle of the hall':(120,-186,140,0),'foot of the east stair':(142.6,-186,140,270),'foot of the west stair':(97.4,-186,140,90),'the ring above it':(122.75,-147,112.75,180)},says='The foot of the Drum: a round hall, 32 thick walls in a ring, duckboards over the water. Two stairs, drum.st0.0 and drum.st0.16, lead from the ring street at -147 down to its edge, with their feet at (22.6, 0, 0) and (-22.6, 0, 0). The middle of the floor and the duckboards, 1.5 m up, are not joined to them in this city'),
 'm4-glide':dict(line=[at(0,-7,-8),(180,-54,134),(169,-100,114),(175,-147,145),(140,-180,142)],near=20,y=(-190,10),zero=at(-9,-5.5,-8.),most=2500,marks={'start on the roof':(*at(-9,-5.5,-8.),215),'first bridge':(179.4,-54,134,280),'second bridge':(169.4,-100,113.7,280),'third bridge':(175,-147,145.4,280)},
   says='The story wants three footbridges; what is drawn there are three bridges to the Drum at these heights. The first and the third have walls and a roof 3.5 m over the deck: leave out some of their .hall pieces where he lands and jumps off'),
 'm6-block':dict(line=[at(0,0,-58),at(0,0,-5)],near=30,y=(-70,8),zero=DOOR,most=1500,marks={'the front door':(*DOOR,OUT),'before the door':(*at(-6,-11,-58),OUT-180),'middle of the roof':(*at(2,-3,-8.),215)},
   says='18 floors of 2.78 m, 24 x 14 m. In this city the inner walls are drawn shut and one stair is missing, so nobody gets in; both are mended in the under city and come with the next one. The block belongs to the pieces d.block.<floor>'),
}
def track(p,q,n=60): return [tuple(a+(b-a)*t for a,b in zip(p,q)) for t in np.linspace(0,1,n)]
def reach(q,L,far):
    """how far a piece is from the points L, in space; stops at far"""
    if min(math.dist(q['c'],p) for p in L[::4])>far+20+max(q['size'])/2: return 1e9
    (ux,uz),(vx,vz)=turn(q); g=[np.linspace(-a/2,a/2,min(40,max(1,int(a/3)))+1) for a in q['size']]; a,h,b=(v.ravel() for v in np.meshgrid(*g)); X=np.stack([q['c'][0]+a*ux+b*vx,q['c'][1]+h,q['c'][2]+a*uz+b*vz],1); return min(float(np.linalg.norm(X-p,axis=1).min()) for p in L)
def cut(name,C,DR,ground):
    K=CUTS[name]; o=[K['zero'][0],K['zero'][1]+UP,K['zero'][2]]; to=lambda c:[round(float(c[k]-o[k]),2) for k in (0,1,2)]; r2=lambda v:[round(x,2) for x in v]
    L=np.array([p for a,b in zip(K['line'],K['line'][1:]) for p in track(a,b,max(2,int(math.dist(a,b)/3)))])+[0,UP,0]; lo,hi=(y+UP for y in K['y']); P=C['pieces']
    near=[q for q in P if q['c'][1]+q['size'][1]/2>lo and q['c'][1]-q['size'][1]/2<hi and reach(q,L,K['near'])<K['near']]; ids={q['id'] for q in near}; gap=lambda x,y,z:float(np.linalg.norm(L-[x,y,z],axis=1).min()); inside=lambda x,y,z:lo<y<hi and gap(x,y,z)<K['near']
    out=[]
    for q in near:
        q=dict(q,c=to(q['c']),size=r2(q['size']),yaw=round(q['yaw'],2),look=dict(surface=q['look']['surface'],colour=r2(q['look']['colour']),glow=q['look']['glow'],seed=q['look']['seed']))
        if q.get('ends'): q['ends']=[to(e) for e in q['ends']]
        if q.get('steps'): t=dict(q['steps']); t.update({k:to(t[k]) for k in ('first','last') if k in t}); t.update({'uneven':[to(e) for e in t['uneven']]} if 'uneven' in t else {}); q['steps']=t
        out.append({k:q[k] for k in KEEP if k in q})
    R=[to(r)+r2(r[3:7])+r[7:] for r in DR['rows'] if inside(*r[:3])]; S=[to(b)+to(b[3:6])+b[6:] for b in DR['bars'] if inside(*((x+y)/2 for x,y in zip(b[:3],b[3:6])))]
    X,home,at_=ground; G=np.array([X[:,1]>lo-1,X[:,1]<hi]).all(0); snap=lambda p:(lambda d:(int(d.argmin()),float(d.min())))(np.linalg.norm((X-p)*[1,.7,1],axis=1)); M={}
    for n,(x,y,z,looks) in K['marks'].items(): i,d=snap(np.array([x,y+UP,z])); M[n]=dict(at=to(X[i]) if d<1.5 else to((x,y+UP,z)),looks=round(looks%360),floor=d<1.5,joined=bool(home[i]) if d<1.5 else False)
    shells=[q for q in near if q['kind']=='shell']; F=stack(fronts(shells,at_),shells); O=openings(near); u=lambda p:[round(p[0]-o[0],2),round(p[1]-o[2],2)]
    F=[dict(f,left=u(f['left']),right=u(f['right']),foot=[round(y-o[1],2) for y in f['foot']],top=round(f['top']-o[1],2)) for f in F if inside(f['left'][0],f['foot'][0],f['left'][1])]; O=[dict(q,c=to(q['c'])) for q in O]
    SP=[[q['id'],*to([q['at'][0],q['at'][1]+UP,q['at'][2]]),q['how']=='reached'] for q in WALKED if inside(q['at'][0],q['at'][1]+UP,q['at'][2])]
    H=np.array(C['land']['heights']); m=K['near']+6; i0,i1=(int((v+250)//2) for v in (L[:,0].min()-m,L[:,0].max()+m)); j0,j1=(int((v+250)//2) for v in (L[:,2].min()-m,L[:,2].max()+m)); i0,j0=max(0,i0),max(0,j0); g=H[j0:j1+1,i0:i1+1]-o[1]
    rock=dict(step=2,x0=round(i0*2-250-o[0],2),z0=round(j0*2-250-o[2],2),nx=g.shape[1],nz=g.shape[0],heights=np.round(g,1).ravel().tolist(),rooms=[dict(r,c=to(r['c'])) for r in C['land'].get('rooms',()) if gap(*r['c'])<m+max(r['half'])])
    far=None
    if K['most']:
        cam=dict(line=[dict(at=list(p)) for p in L]); B=level.boxes([q for q in P if q['id'] not in ids],L,to); far=dict(fields=level.FAR,boxes=[r for _,r in sorted(B,key=lambda t:-t[0])[:K['most']]],left_out=max(0,len(B)-K['most']))
    res=dict(city=C['city'],scene=name,zero=dict(city=[round(v,2) for v in o],turned=0),near=K['near'],counts=dict(pieces=len(out),rows=len(R),bars=len(S)),fields=DR['fields'],bar_fields=DR['bar_fields'],solid=DR['solid'],pieces=out,rows=R,bars=S,marks=M,spots=SP,fronts=F,openings=O,rock=rock,far=far,says=K['says'])
    if name in('m5-roof','m4-glide'): t=[q for q in P if q['g'].startswith('u.floor40')]; res['floor40']=dict(at=to(np.mean([q['c'] for q in t],axis=0)),pieces=[dict(id=q['id'],c=to(q['c']),size=r2(q['size']),yaw=q['yaw']) for q in t])
    f=f"{os.environ['OUTL']}/{name}.json"
    with open(f,'w') as h: json.dump(res,h,separators=(',',':'))
    print(f"{name:12s}{os.path.getsize(f)/1e6:5.2f} MB; {len(out)} pieces, {len(R)} painted, {len(S)} bars, {len(F)} fronts, {len(O)} doorways, {len(SP)} floors, {sum(s[-1] for s in SP)} on a way, far {len(far['boxes']) if far else 0};",'; '.join(f"{n} {'joined' if v['joined'] else 'floor' if v['floor'] else 'NO FLOOR'} {v['at']}" for n,v in M.items()))
if __name__=='__main__':
    D=os.environ['JOIN_DIR'].rstrip('/'); os.makedirs(os.environ['OUTL'],exist_ok=True); C=json.load(open(os.environ['CITY'])); DR=json.load(open(os.environ['CITY'].replace('city-','city-drawn-'))); V=json.load(open(D+'/versions.json'))['id']; assert C['city']==DR['city']==V,'these files are of another join'
    WALKED=json.load(open(D+'/walked.json'))['floors']; raw,n,nc,c,Y,K_=wide.places(D); X=np.stack([(c%1000)*.5-249.75,Y+UP,(c//1000)*.5-249.75],1).astype(float); home=K_==K_[wide.begin(c,Y,K_)]; every=stand(c,Y); at_=lambda x,z:[float(y)+UP for y in every(x,z)]
    for n in NAMES or CUTS: cut(n,C,DR,(X,home,at_))
