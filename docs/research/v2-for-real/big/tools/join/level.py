"""One mission's part of the joined city, as lists for the game.   JOIN_DIR=... CITY=city-XXXX.json OUTL=folder python level.py 1      or: level.py try
CITY is what togame.py wrote for the same join; no piece is changed here. All heights are the game's: the start square is at 250. x east, z south.
near.json    everything within 60 m of ground he stands on in the mission
  stand      the ground: levels with their area
  pieces     the measured pieces, as togame.py gives them
  fronts     every straight house wall that joined ground touches: id, house, left and right [x, z] as somebody in the street sees them, foot (ground at both ends), top (upper edge of the house, blocks above it included), deep,
             storeys, storey (height of one), free (clear width of the ground before it, 1.9 m high), over (metres from the ground to the next ceiling; missing: open sky), open (street front cut out: how deep, how high), doors: always empty
  openings   the doorways in the thick walls of the halls: wall, c (middle of the sill), wide, high, yaw
  missing    what the drawing does not hold
far.json     all the rest, for the view from the cable car, as plain boxes, nothing merged and nothing twice
  houses     [x, y, z, along, up, across, yaw, storeys, r, g, b, metres to the cable's line], house by house
  big        the same without storeys for what else is more than 12 m long and more than 60 m3: streets, decks, piers, walls
  land       the rock: heights on a field of 2 m
  cable      the line as drawn, and what lies under the car on it
market.json  the near pieces and painted parts in the page's own shape (src/page/pieces.ts and drawn.ts), zero where he lies after the fall, with points and stalls; no rock
gorge.json   up to 3000 boxes along the cable, z along it, zero at the car's floor at the top station
hall.json    the room of the wreck as a street plan (src/look/street/plan.ts), written down by hand and compared with the pieces here
"try": a house on a street with a second one behind it, one 5 m above the ground, and a doorway between two jambs."""
import collections, json, math, os, re, sys
import numpy as np
UP=250.
LEVELS={1:dict(name='One Hand',box=(-48,48,62,158),y=[(-41.5,-36,'lower hall'),(-26,-21,'upper hall'),(-3,3,'start square')],stairs=(-41.5,3),near=60.)}
ROOF,FLOOR=2.6,-.2      # the drawn car hangs under the rope: its roof and its floor over the line's own height
def turn(q): a=math.radians(q['yaw']); return (math.cos(a),-math.sin(a)),(math.sin(a),math.cos(a))      # along, across
def fronts(shells,at,free=None,ceil=None,skip=0,out_to=(.4,.9,1.3)):
    """at(x, z): heights of joined ground there. skip: so many half metres of the wall may have something else before them, a stall or a post; out_to: where before the wall ground is looked for"""
    out=[]
    for q in shells:
        L,H,W=q['size']; u,v=turn(q); lo,hi=q['c'][1]-H/2,q['c'][1]+H/2; m_=lambda w:(-w[0],-w[1])
        for k,(half,d,run,s) in enumerate(((L/2,W/2,u,v),(L/2,W/2,u,m_(v)),(W/2,L/2,v,u),(W/2,L/2,v,m_(u)))):      # half the wall's length, how far it is from the middle, along it, outward
            t=np.arange(-half+.25,half,.5); g=[]; pt=lambda a,o:(q['c'][0]+a*run[0]+(d+o)*s[0],q['c'][2]+a*run[1]+(d+o)*s[1])
            for a in t: h=[y for o in out_to for y in at(*pt(a,o)) if lo-.6<=y<=hi-1.9]; g.append(min(h,key=lambda y:abs(y-lo)) if h else None)
            i=0
            while i<len(t):
                if g[i] is None: i+=1; continue
                j=i
                while (n:=next((m for m in range(j+1,min(len(t),j+2+skip)) if g[m] is not None),None)) is not None and abs(g[n]-g[j])<=.6: j=n
                if (j-i+1)*.5>=1.:
                    a,b=(-half if i==0 else t[i]-.25),(half if j==len(t)-1 else t[j]+.25); e=[pt(a,0),pt(b,0)]; f=[g[i],g[j]]
                    if (e[1][0]-e[0][0])*s[1]-(e[1][1]-e[0][1])*s[0]<0: e.reverse(); f.reverse()      # left to right for somebody outside who looks at the wall
                    m=pt((a+b)/2,.9); y=float(np.mean(f)); r=dict(id=f"{q['id']}/{k}"+(f'.{i}' if i else ''),house=q['g'],own=q['own'],left=[round(x,2) for x in e[0]],right=[round(x,2) for x in e[1]],foot=[round(float(x),2) for x in f],top=round(hi,2),deep=round(2*d,2))
                    r.update({n:q['homes'][n] for n in ('storeys','storey','open') if n in q.get('homes',())})
                    if free: r['free']=free(m[0],y,m[1])
                    c=ceil(m[0],y,m[1]) if ceil else None
                    if c: r['over']=c
                    r['doors']=[]; out.append(r)
                i=j+1
    return out
def stack(F,shells):
    """a house is often several blocks above each other: its roof is the top of the highest one that stands on it without a gap"""
    S=sorted(shells,key=lambda q:q['c'][1]-q['size'][1]/2); ID={q['id']:q for q in shells}
    for f in F:
        q=ID[f['id'].rsplit('/',1)[0]]; top=f['top']
        for s in S:
            if s['g']==q['g'] and abs(s['c'][1]-s['size'][1]/2-top)<1.2 and math.hypot(s['c'][0]-q['c'][0],s['c'][2]-q['c'][2])<max(q['size'][0],q['size'][2])/2: top=s['c'][1]+s['size'][1]/2
        f['top']=round(top,2)
    return F
def openings(near):
    """between two jambs of the same wall there is a doorway, and the wall over them is its lintel"""
    J=collections.defaultdict(list); out=[]; ID={q['id']:q for q in near}
    for q in near:
        m=re.match(r'(.+)\.jamb-?\d+$',q['id'])
        if m: J[m[1]].append(q)
    for wall,l in J.items():
        w=ID.get(wall)
        if not w: continue
        (ux,uz),_=turn(w); at=sorted(((q['c'][0]-w['c'][0])*ux+(q['c'][2]-w['c'][2])*uz,q['size'][0]/2,q) for q in l); ends=[(-w['size'][0]/2,0,None)]+at+[(w['size'][0]/2,0,None)]
        for (a,ha,p),(b,hb,q) in zip(ends,ends[1:]):
            lo,hi=a+ha,b-hb; r=p or q; sill=r['c'][1]-r['size'][1]/2; head=w['c'][1]-w['size'][1]/2
            if hi-lo>=.6 and head-sill>=1.9: out.append(dict(wall=wall,c=[round(w['c'][0]+(lo+hi)/2*ux,2),round(sill,2),round(w['c'][2]+(lo+hi)/2*uz,2)],wide=round(hi-lo,2),high=round(head-sill,2),yaw=w['yaw']))
    return out
def hall(P):
    """the room of the wreck: the north room of the upper hall, open to the light well in the south and to the air in the north. Two walls with two doorways each; the stair to the square lies behind the first doorway in the east"""
    Y=226.; T=249.; door=lambda id,at,to:dict(id=id,at=at,y=Y,wide=3.4,high=4.6,open=True,to=to); wall=lambda id,l,r,doors:dict(id=id,left=l,right=r,foot=[Y,Y],top=T,deep=1.2,ground='shops',doors=doors)
    F=[wall('west',[-8.4,103.4],[-8.4,82.8],[door('west.south',4.4,'west hall'),door('west.north',14.4,'west hall')]),wall('east',[10.4,82.8],[10.4,103.4],[door('east.stair',6.2,'stair to the square and to the lower hall'),door('east.south',16.2,'east hall')]),
       dict(id='stall.west',left=[-.9,95.9],right=[-7.1,95.9],foot=[Y,Y],top=232.6,deep=6.2,ground='shops',doors=[]),dict(id='stall.east',left=[9.1,95.9],right=[2.9,95.9],foot=[Y,Y],top=232.6,deep=6.2,ground='shops',doors=[])]
    way=[]
    ST={q['id']:q for q in P if q['id'].startswith('prow.stair.')}
    for k in range(4,12):      # eight flights of 3 m, there and back, 24 m from the hall's floor to the square
        q=ST[f'prow.stair.f{k}']; g=q['steps']; a,b=g['first'],g['last']; n=g['n']+1; e=1 if b[0]>a[0] else -1; x=a[0]-e*g['deep']/2; sky={} if k>9 else dict(over=5.3)      # n treads, and one more step up on to the landing
        way+=[dict(at=[round(x,2),round(a[1]-g['rise'],2),a[2]],free=2.6,steps=n,**sky),dict(at=[round(x+e*(n*g['deep']+.01),2),round(b[1]+g['rise'],2),a[2]],free=2.6,**sky)]
    res=dict(plan=dict(id='m1.wreck',seed=1,way=[dict(at=[7.9,Y,88.4],free=4.2,over=23.),dict(at=[-6.,Y,88.4],free=4.2,over=23.)],fronts=F,bridges=[]),stair=dict(id='m1.stair',seed=2,way=way,fronts=[],bridges=[]),
        floor=[[-8.4,Y,82.8],[10.4,Y,82.8],[10.4,Y,104.],[-8.4,Y,104.]],pillars=[dict(kind='pillar',at=[1.,Y,z],turn=0,size=[1.26,24.,1.26]) for z in (84.,94.,104.)],beams='1.8 m deep, their lower edge at 247.2',
        grille=dict(at=[11.,Y,89.],wide=3.4,high=4.6,turn=90,note='the doorway to the stair; the wall is 1.2 m thick'),
        well=dict(corners=[[-8.4,104.6],[10.4,104.6],[10.4,123.4],[-8.4,123.4]],top=250.,bottom=211.,note='open to the sky through the square; no floor here on the square, in the upper or in the lower hall'),
        open_sides='north (z 82.8) into the open air over the gorge, south (z 104) into the light well; a rail or parapet there is painted, see city-drawn.json',missing=['the signs, the lamp post with the key, the tank, the shutters: not in the drawing'])
    ID={q['id']:q for q in P}; box=lambda i:[round(ID[i]['c'][n]+e*(ID[i]['size'][0] if (n==0)==(abs(ID[i]['yaw'])%180<1) else ID[i]['size'][2])/2,2) for n in (0,2) for e in (-1,1)]      # x0, x1, z0, z1
    assert box('prow.9.core4')==[-9.6,-8.4,82.8,103.4] and box('prow.9.core6')==[10.4,11.6,82.8,103.4] and box('prow.9.shop2.1')==[-7.1,-.9,95.9,102.1] and box('prow.9.shop3.1')==[2.9,9.1,95.9,102.1],'the room is not where hall() says: '+str([box(i) for i in('prow.9.core4','prow.9.core6','prow.9.shop2.1','prow.9.shop3.1')])
    O=sorted((o['wall'],round(o['c'][2],1),o['wide'],o['high'],o['c'][1]) for o in openings([q for q in P if q['id'].startswith(('prow.9.core4','prow.9.core6'))])); assert O==[(f'prow.9.core{k}',z,3.4,4.6,Y) for k in (4,6) for z in (89.,99.)],f'the doorways are elsewhere: {O}'
    return res
def cable(P,n=61):
    """the line as skeleton.py draws it: straight between the two stations, with 13 m of sag; what is next below the car's floor, and what stands in its way"""
    ID={q['id']:q for q in P}; A,B=[np.array(ID[i+'.floor']['c'])-[0,.4,0] for i in ('cable top','cable foot')]; c=np.array([q['c'] for q in P]); s=np.array([q['size'] for q in P])/2; t_=[turn(q) for q in P]; u=np.array([a for a,_ in t_]); v=np.array([b for _,b in t_]); bar=np.array([q['shape']=='bar' for q in P]); out=[]
    for t in np.linspace(0,1,n):
        p=A+(B-A)*t; p[1]-=52*t*(1-t); d=(p-c)[:,[0,2]]; m=~bar&(abs((d*u).sum(1))<=s[:,0]+2.2)&(abs((d*v).sum(1))<=s[:,2]+2.2); lo,hi=c[:,1]-s[:,1],c[:,1]+s[:,1]; b=np.flatnonzero(m&(hi<=p[1]+FLOOR)); w=np.flatnonzero(m&(hi>p[1]+FLOOR)&(lo<p[1]+4.))
        r=dict(at=[round(float(x),1) for x in p]);
        if len(b): i=b[np.argmax(hi[b])]; r.update(under=P[i]['id'],gap=round(float(p[1]+FLOOR-hi[i]),1))
        if len(w): r['in_the_way']=[P[i]['id'] for i in w[:6]]
        out.append(r)
    return dict(line=out,length=round(float(np.linalg.norm(B-A))),pylons=[],note='at: under the rope, 0.2 m over the floor of the drawn car, whose roof is 2.6 m higher and the rope 4 m. Two ropes, 2 m to each side of this line in x; two small cars are painted on them')
MARKS={'he lies':(-3.5,0,89,90),'his pillar':(2.1,0,94,60),'stair foot':(11,0,89,-90),'lamp post':(9.6,0,94,-90),'guard 1':(-7.6,0,88.2,90),'guard 2':(-7.6,0,89.9,90),'guard 3':(1,0,99,0),'guard 4':(9.75,0,95.2,-45)}      # x, z of the city and which way he looks: 0 north, 90 east. Chosen by hand
ROOM=(-8.4,10.4,82.8,95.8); BROKEN=[(-3.8,85.5),(-3.6,91.3),(-.5,91.3)]; MORE=[(5.7,85.5)]      # the aisle between two drawn rows of stalls. Ten stand here and the script breaks eleven, so one more goes into the gap; the three nearest to him are broken by the fall
def stalls(rows,bars):
    """the drawn stalls of the room (a counter of 2.4 x 1.5 m under five striped slats) as a list, and everything else that is painted. The two screens of wood down the middle of the aisle go: they stand where he falls"""
    inside=lambda x,z:ROOM[0]<x<ROOM[1] and ROOM[2]<z<ROOM[3]; low=lambda y:225.9<y<229.7; c=[r for r in rows if r[3:6]==[2.4,1.1,1.5] and inside(r[0],r[2]) and low(r[1]) and r[2]+.75<95.9]; L=[(r[0],r[2]) for r in c]
    his=lambda x,z:any(abs(x-a)<1.3 and abs(z-b)<1.3 for a,b in L); screen=lambda r:r[3:6]==[8.5,3.6,.3] and low(r[1]) and inside(r[0],r[2])
    R=[r for r in rows if not (low(r[1]) and (his(r[0],r[2]) or screen(r)))]; S=[b for b in bars if not (low((b[1]+b[4])/2) and his((b[0]+b[3])/2,(b[2]+b[5])/2))]; near_=[min(L,key=lambda p:math.dist(p,b)) for b in BROKEN]; assert len(set(near_))==3 and all(math.dist(a,b)<.6 for a,b in zip(near_,BROKEN)),f'the stalls stand elsewhere now: {L}'
    return [dict(state='broken' if p in near_ else 'whole',at=[p[0],226.,p[1]],turn=0,size=[2.4,2.6,1.5],drawn=p in L) for p in L+MORE],R,S
KEEP=('id','kind','g','dist','shape','c','size','yaw','arch','ends','thick','steps','mat','look','homes')      # what the page reads (src/page/pieces.ts); what carries what stays in city.json
def market(near,rows,bars,cam):
    """the near pieces and painted parts as in city.json and city-drawn.json, with the zero point on the floor where he lies"""
    ox,oy,oz=MARKS['he lies'][0],226.,MARKS['he lies'][2]; mv=lambda c:[round(c[0]-ox,2),round(c[1]-oy,2),round(c[2]-oz,2)]; r2=lambda v:[round(x,2) for x in v]; P=[]; ST,rows,bars=stalls(rows,bars)
    for q in near:
        q=dict(q,c=mv(q['c']))
        if q.get('ends'): q['ends']=[mv(e) for e in q['ends']]
        if q.get('steps'): t=dict(q['steps']); t.update({k:mv(t[k]) for k in ('first','last') if k in t}); t.update({'uneven':[mv(e) for e in t['uneven']]} if 'uneven' in t else {}); q['steps']=t
        q.update(size=r2(q['size']),yaw=round(q['yaw'],2),look=dict(surface=q['look']['surface'],colour=r2(q['look']['colour']),glow=q['look']['glow'],seed=q['look']['seed'])); P.append({k:q[k] for k in KEEP if k in q})
    R=[mv(r)+r2(r[3:7])+r[7:] for r in rows]; S=[mv(b)+mv(b[3:6])+b[6:] for b in bars]
    return dict(zero=dict(city=[ox,oy,oz]),counts=dict(pieces=len(P),rows=len(R),bars=len(S)),pieces=P,rows=R,bars=S,marks={k:dict(at=mv((x,226.+y,z)),looks=f) for k,(x,y,z,f) in MARKS.items()},stalls=[dict(q,at=mv(q['at'])) for q in ST],car=dict(over=mv(cam),note='the cable passes here, nearest to the light well'),made_up=['marks but for the stair foot','one stall of the eleven (drawn: false)'],left_out='two painted screens of wood, 8.5 x 3.6 m, along the middle of the aisle')
FAR=['x','y','z','along','up','across','yaw','storeys (0: no house)','r','g','b']
def boxes(P,L,f,h=(0.,1.)):
    """[how large it looks from the points L, its row], for every house and every other big piece. f moves a point, h is the direction in x and z that becomes z"""
    G=collections.defaultdict(list); big=[]
    for q in P:
        if q['kind']=='shell' and max(q['size'][0],q['size'][2])<60: G[re.sub(r'\d+','#',q['g']),round(q['c'][0]/3),round(q['c'][2]/3),round(q['yaw']/10)].append(q)
        elif max(q['size'])>14 and np.prod(q['size'])>150: big.append(q)
    out=[]
    def add(c,s,yaw,storeys,col,own):
        a=math.radians(yaw); u=(math.cos(a),-math.sin(a)); n=np.linalg.norm(L-c,axis=1).min(); out.append((max(s[0],s[2])*s[1]/max(n,8)**2,[*f(c),*(round(float(v),1) for v in s),round(math.degrees(math.atan2(-(u[0]*h[0]+u[1]*h[1]),u[0]*h[1]-u[1]*h[0])),1),storeys,*(round(v,2) for v in col)]))
    for l in G.values():      # blocks of one house straight above each other become one box
        l.sort(key=lambda q:q['c'][1]); run=[]
        for q in l+[None]:
            if run and (q is None or q['c'][1]-q['size'][1]/2>run[-1]['c'][1]+run[-1]['size'][1]/2+1.5): lo=run[0]['c'][1]-run[0]['size'][1]/2; hi=run[-1]['c'][1]+run[-1]['size'][1]/2; w=max(run,key=lambda q:q['size'][0]*q['size'][2]); add([w['c'][0],(lo+hi)/2,w['c'][2]],[w['size'][0],hi-lo,w['size'][2]],w['yaw'],max(1,round((hi-lo)/3)),w['look']['colour'],w['own']); run=[]
            if q: run.append(q)
    for q in big: add(q['c'],q['size'],q['yaw'],0,q['look']['colour'],q['own'])
    return out
def gorge(P,line,most=3000):
    """what the car passes: x to the side of the far car, y up, z ahead; zero = the floor of the car at the top station. The scenery stands still, the car goes along `line`"""
    A,B=(np.array(line['line'][i]['at'])+[0,FLOOR,0] for i in (0,-1)); h=(B-A)[[0,2]]; h/=np.linalg.norm(h); f=lambda p:[round(float((p[0]-A[0])*h[1]-(p[2]-A[2])*h[0]),1),round(float(p[1]-A[1]),1),round(float((p[0]-A[0])*h[0]+(p[2]-A[2])*h[1]),1)]
    out=boxes(P,np.array([p['at'] for p in line['line']]),f,h)
    n=len(out); out=[r for _,r in sorted(out,key=lambda t:-t[0])[:most]]; T=[np.array(f(np.array(p['at'])+[0,FLOOR,0])) for p in line['line']]; run=np.r_[0,np.cumsum([np.linalg.norm(b-a) for a,b in zip(T,T[1:])])]
    return dict(fields=FAR,boxes=out,left_out=n-len(out),line=[dict(gone=round(float(g),1),at=t.tolist()) for g,t in zip(run,T)],river=round(12.-A[1],1),market=dict(square=f((0,250.,95.)),lies=f((MARKS['he lies'][0],226.,MARKS['he lies'][2])),well=[f((x,250.,z)) for x,z in ((-8.4,104.6),(10.4,104.6),(10.4,123.4),(-8.4,123.4))]),note='the drawn line is this long and no longer; no pylon is drawn')
if 'try' in sys.argv:
    b=lambda id,x,y,z,l,h,w,yaw=0.,**k:dict(id=id,g=id.split('.')[0],own='x',kind='shell',c=[x,y,z],size=[l,h,w],yaw=yaw,**k); street=lambda x,z:[250.] if abs(x)<20 and 3<z<9 else []
    H=[b('a.0',0,253,0,8,6,6),b('a.1',0,258.5,0,8,5,6),b('b.0',0,253,-7,8,6,6),b('c.0',12,258,0,6,6,6),b('t.0',-10,253,12.1,6,6,6,90.)]; F=stack(fronts(H,street),H); D_=openings([b('w.0',0,256,0,10,4,1),b('w.0.jamb0',-3.5,252,0,3,4,1),b('w.0.jamb1',2.,252,0,6,4,1)])
    near_=lambda a,b_:np.allclose(a,b_,atol=.01); print([(f['id'],f['left'],f['right'],f['foot'],f['top']) for f in F],D_)
    ok=[f['id'].split('/')[0] for f in F]==['a.0','t.0'] and near_(F[0]['left'],[-4,3]) and near_(F[0]['right'],[4,3]) and F[0]['top']==261. and near_(F[1]['left'],[-7,9.1]) and near_(F[1]['right'],[-13,9.1]) and [(o['wide'],o['high'],o['c']) for o in D_]==[(1.,4.,[-1.5,250.,0.])]
    print('as it should' if ok else 'WRONG'); sys.exit(not ok)
if __name__=='__main__':
    from scipy.spatial import cKDTree
    import wide; from floors import stand
    k=int(sys.argv[1]); M=LEVELS[k]; D=os.environ['JOIN_DIR'].rstrip('/'); OUT=os.environ['OUTL']; os.makedirs(OUT,exist_ok=True); C=json.load(open(os.environ['CITY'])); V=json.load(open(D+'/versions.json'))['id']; assert C['city']==V,'togame.py wrote this file for another join'; P=C['pieces']
    def write(n,o):
        with open(f'{OUT}/{n}.json','w') as f: json.dump(dict(city=V,up=UP,**o),f,separators=(',',':'))
        print(f'{OUT}/{n}.json',round(os.path.getsize(f'{OUT}/{n}.json')/1e6,2),'MB')
    raw,n,nc,c,Y,K=wide.places(D); X=np.stack([(c%1000)*.5-249.75,Y+UP,(c//1000)*.5-249.75],1).astype(float); home=K==K[wide.begin(c,Y,K)]; x0,x1,z0,z1=M['box']; s=home&(X[:,0]>x0)&(X[:,0]<x1)&(X[:,2]>z0)&(X[:,2]<z1)&(Y>M['stairs'][0])&(Y<M['stairs'][1]); T=cKDTree(X[s]); at_=stand(c[home],Y[home]); at=lambda x,z:[float(y)+UP for y in at_(x,z)]
    def dist(q): (ux,uz),(vx,vz)=turn(q); g=[np.linspace(-a/2,a/2,max(1,int(a/6))+1) for a in q['size']]; a,h,b=(v.ravel() for v in np.meshgrid(*g)); return T.query(np.stack([q['c'][0]+a*ux+b*vx,q['c'][1]+h,q['c'][2]+a*uz+b*vz],1),distance_upper_bound=M['near'])[0].min()
    near=[q for q in P if dist(q)<M['near']]; ids={q['id'] for q in near}; own=np.load(D+'/own.npy'); OT=cKDTree(X[home]); OW=own[home]
    free=lambda x,y,z:round(float(OW[OT.query_ball_point((x,y,z),1.5)].max(initial=0)),1)
    bc=np.array([q['c'] for q in near]); bs=np.array([q['size'] for q in near])/2; cu=np.array([turn(q)[0] for q in near]); cv=np.array([turn(q)[1] for q in near]); solid=np.array([q['shape']!='bar' for q in near])
    def ceil(x,y,z): d=np.stack([x-bc[:,0],z-bc[:,2]],1); m=solid&(abs((d*cu).sum(1))<=bs[:,0])&(abs((d*cv).sum(1))<=bs[:,2])&(bc[:,1]-bs[:,1]>y+1.8); return round(float((bc[m,1]-bs[m,1]).min()-y),2) if m.any() else None
    shells=[q for q in near if q['kind']=='shell']; F=stack(fronts(shells,at,free,ceil),shells); O=openings(near)
    lv=[dict(name=nm,y=round(float(np.median(X[g,1])),2),area=round(float(g.sum())*.25)) for lo,hi,nm in M['y'] if (g:=s&(Y>lo)&(Y<hi)).any()]
    write('near',dict(mission=k,name=M['name'],near=M['near'],stand=lv,counts=dict(pieces=len(near),fronts=len(F),openings=len(O),by_shape=dict(collections.Counter(q['shape'] for q in near))),pieces=near,fronts=F,openings=O,
        missing=['doors of houses: none is drawn, so no sill, no width, no place behind it','which front is a shop and which is homes, except where a street front is cut out (open)','stalls, signs, lamps and people: only painted, not measured (city-drawn.json has the solid ones)']))
    print(len(near),'pieces near,',len(F),'fronts,',len(O),'doorways',lv)
    line=cable(P); L=cKDTree(np.array([p['at'] for p in line['line']])); r1=lambda v:round(float(v),1); row=lambda q:[*map(r1,q['c']),*map(r1,q['size']),r1(q['yaw'])]; tail=lambda q:[*(round(v,2) for v in q['look']['colour']),round(float(L.query(q['c'])[0]))]
    H=[row(q)+[q.get('homes',{}).get('storeys',max(1,round(q['size'][1]/3)))]+tail(q) for q in P if q['kind']=='shell' and q['id'] not in ids]; big=[row(q)+tail(q) for q in P if q['kind']!='shell' and q['id'] not in ids and max(q['size'])>12 and np.prod(q['size'])>60]
    write('far',dict(houses=H,big=big,land={n:C['land'][n] for n in ('step','n','order','heights')},cable=line)); print(len(H),'houses and',len(big),'big pieces far off; cable', [(p['at'],p.get('under'),p.get('gap'),p.get('in_the_way','')) for p in line['line'][46:]])
    DR=json.load(open(os.environ['CITY'].replace('city-','city-drawn-'))); assert DR['city']==V
    keep=lambda x,y,z:T.query((x,y,z))[0]<M['near']
    if k==1: write('hall',dict(hall(P),stalls=[dict(q,kind='stall') for q in stalls(DR['rows'],[])[0]]))
    R=[r for r in DR['rows'] if keep(*r[:3])]; S=[r for r in DR['bars'] if keep(*((a+b)/2 for a,b in zip(r[:3],r[3:6])))]; at_=min((p['at'] for p in line['line']),key=lambda p:math.hypot(p[0]-1,p[2]-114)); write('market',dict(fields=DR['fields'],bar_fields=DR['bar_fields'],solid=DR['solid'],**market(near,R,S,at_)))
    g=gorge(P,line); write('gorge',g); print(len(R),'painted parts and',len(S),'bars near;',len(g['boxes']),'boxes in the gorge,',g['left_out'],'smaller or farther ones left out; line',g['line'][0],g['line'][len(g['line'])//2],g['line'][-1],'river at',g['river'],g['market'])
