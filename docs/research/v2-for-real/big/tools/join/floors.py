"""Which floors count?   python floors.py [try]      (after walk.py)
walk.py counts every floor alike. What the game needs is less and stricter:
  streets    every street, gallery, bridge, stair and path must be reached on foot from the start square
  missions   every place of the twenty missions, too (story-v2/CITY-MATCH.md). A place counts as reached when he can stand on one of its floors; a hall on bare ground (HALLS) when half of the ground under its roofs is joined to the start
  homes      a house needs a door to a reached street, not a walk through each room: he can stand within 1.3 m of its wall, at the height of one of its storeys
  ways       six walks through the whole city must work: from the lowest street to the start, twice (below), from the gorge's floor to the start, from inside the main tower to the start, from the start to the highest roof, and from the start to the edge of the city on all four sides
Bare rock steeper than 52 degrees is no way (walk.py). One limit: painted boxes stop him, but round rails and sloping bars don't. Where a way goes through one, only the game's own body will notice.
The lowest street lies in a hall that has one door, and that opens in mission 12 only (HID, LEAF). Door shut: the lowest street outside is reached, and nothing inside is. Door open: ground joined to the start on one side of the leaf, the hall's own ground on the other (d.nave, through the supper hall); without a leaf in the drawing that is a no.
Rooms and roofs are counted apart. Writes floors.json. Ends with 1 as long as one of the ways is missing.
"try" checks the kinds on known names and the door on a made-up street with three houses."""
import collections, json, math, os, re, struct, sys
from shapes import *
KIND=[('roof',r'\.rim\.|(^|\.)top\d*$|\.roof\d*$|^dam\.|^drum\.deck'),
      ('street',r'\.(street|gallery|road|deck|deck\d+|walk|ridge|land|flight\d+|market|sand|span\d+|ring\d+|ledge\d+|tongue\d*|st_\w+)$|^(zero|rail|ridge|arch|land|cross [EW]|low [EW]|high bridge [EW]|west road)\.|^(road|spur bridge|arch to gauge|lantern [EW]|gauge [EW]|well [SW]|drum [ES])|^d\.(black|slot|tie|arc|duck|legs|sump|nave)|^u\.(tower road|kite row|fan row|engine row|roofwalk|vplank|vpath|gold|cl[EW]\d+s|climb|ledge|kite|cablestep|sevenstair|gardenstair|footbridge|cloudbridge|bridgehead|gate)')]
UNSURE='not sure: the walker still climbs bare rock steeper than the hero can walk, so a yes may be too kind; a no stays a no'      # until walk.py closes steep rock and says so with 'steep' in walked.json
def kind(i): return next((k for k,r in KIND if re.search(r,i)),'room')
# place, missions, floors by name, lowest and highest y. An empty name: looked for, and not in the model
PLACES=[('the start square','1 15',r'^zero\.',-3,5),('Night Market, upper hall','1 2',r'^prow\.',-26,-21),('Night Market, lower hall and valve hall','1 13 19',r'^prow\.',-41,-36),('the station, its hall','2 19',r'^station',0,3),('the station, its platform','2 19',r'^station',28,31),('the terminus in the rock','2 19',r'^terminus',-25,-23),
 ('Red Door, the stair street','3 4 5 7 8',r'^d\.terrace\.',-62,0),('Red Door block, its rooms','6',r'^d\.block\.',-60,-10),('Red Door block, its roof','5',r'^d\.block\.',-12,-4),('the old stair, the first shut gate at its foot','3',r'^d\.terrace\.',-62,0),('the dark street, its gate under the east cliff','3',r'^d\.shut\.Ebowl',-190,-170),('three bridges to the Drum, for the glide','4',r'^drum E-(54|100|147)$',-148,-53),('Black Streets','11',r'^d\.black\.',-245,-180),('the flooded hall','4',r'^d\.duck|^drum\.1\.',-190,-140),
 ('Hum Street, cable galleries','5',r'^d\.humm',-130,-50),('Hum Street, switch hall','5',r'^d\.switch\.',-180,-150),('the company lift','7','',0,0),('the changing room','7',r'^u\.staff',140,150),('Temple Street','8',r'^d\.tem',-142,-130),('the burial wall and stair','8',r'^d\.burial\.land',-188,-138),
 ('Riverside, the last street','9',r'^d\.last\.',-162,-138),('the foundry and its yard','10',r'^d\.(yard|fou)',-190,-130),('the gate and the hearth','10',r'^d\.(gate|hearth)',-190,-160),('the pump pit','11',r'^d\.pit',-190,-170),('First Station, the walkway','12 13',r'^d\.nave',-245,-195),
 ('Goodnight Bridge, the deck','13',r'^arch\.deck',55,92),('Goodnight Bridge, the studio','13 19',r'^u\.studio',88,120),('White Wards, the clinics','14',r'^gauge\.',0,131),('the Hanging Village','15',r'^u\.v(plank)?\d',80,145),('the Carp','15',r'^u\.carp\.[34]\.top',72,78),('the cold ledge','15',r'^u\.ledge',50,60),
 ('Kite Roofs, the ridge','16',r'^u\.kite',125,180),('the beach','16',r'^u\.beach\.',108,135),('the ballroom','17',r'^u\.richA\.',158,166),('the cells','17',r'^u\.gardenA\.f\d',150,164),('the footbridge','17',r'^u\.footbridge',140,172),('the last lawn','17',r'^u\.lastlawn',165,176),
 ('the New Tower, floor 40','18',r'^u\.floor40\.gallery',118,124),('the water main','19',r'^u\.watermain\.\d',2,40),('the storm doors','9 19 20',r'^storm',-1,2),('the last street of all','20',r'^u\.laststair',147,154),('the stairs with two landings','20',r'^u\.laststair',160,232),('the highest roof','20',r'^u\.laststair',235,250),('Engine Row','20',r'^u\.engine row',195,205)]
# halls that stand on bare ground: he has to stand under the hall's roof, on ground joined to the start. Place: names of the roofs, lowest and highest y of that ground
HALLS={'Hum Street, switch hall':(r'^d\.switch\.roof\d',-188,-183),'the gate and the hearth':(r'^d\.hearth\.roof\d|^d\.gate\.head$',-188,-183)}
EDGE={'west':[(-248,0,z) for z in range(-245,250,5)],'east':[(248,0,z) for z in range(-245,250,5)],'north':[(x,0,-248) for x in range(-245,250,5)],'south':[(x,0,248) for x in range(-245,250,5)]}
SPOTS={'the storm doors':(r'^storm\.leaf',(16.5,0.,83.4)),'the old stair, the first shut gate at its foot':(r'^d\.terrace',(179.3,-166.3,32.8)),'the dark street, its gate under the east cliff':(r'^d\.shut\.Ebowl\d+\.head',(120.,-186.,42.)),'the Carp':(r'^u\.carp\.[34]\.top',(-186.8,75.,-23.8))}      # no floor of its own name, but doors on somebody else's street, steps that are only painted, or a floor whose middle is taken: what has to be drawn, and where he stands
HID=r'^(d\.nave|supper)\.'; LEAF=r'^d\.nave\.leaf\d*$'
def leaf(q,X,K,home,inside):
    """does this shut door part the ground of the start from the ground inside? X, K: cells and the ground each belongs to"""
    l,h,w=q['size']; a=math.radians(q['yaw']); u,v=(math.cos(a),-math.sin(a)),(math.sin(a),math.cos(a)); d=X-q['c']; s=d[:,0]*u[0]+d[:,2]*u[1]; t=d[:,0]*v[0]+d[:,2]*v[1]
    if w>l: s,t,l,w=t,s,w,l
    n=(np.abs(s)<l/2+.3)&(np.abs(d[:,1]+h/2)<.7)&(np.abs(t)<w/2+1.3); side=[set(K[n&(t*e>0)].tolist()) for e in (1,-1)]; return any(home in p and inside&q_ for p,q_ in (side,side[::-1]))
def under(roofs,at,lo,hi):
    """half-metre cells under these roofs: how many of all he can stand on, and the one nearest the middle of those"""
    got=set(); every=set()
    for q in roofs:
        L,_,W=q['size']; a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a)
        for u in np.arange(-L/2+.25,L/2,.5):
            for v in np.arange(-W/2+.25,W/2,.5):
                x=math.floor((q['c'][0]+u*c+v*s)*2)/2+.25; z=math.floor((q['c'][2]-u*s+v*c)*2)/2+.25; h=at(x,z); h=h[(h>=lo)&(h<=hi)]; every.add((x,z))
                if len(h): got.add((x,z,round(float(h[0]),2)))
    if not got: return 0,len(every),None
    m=np.mean([p[:2] for p in got],axis=0); x,z,y=min(got,key=lambda p:(p[0]-m[0])**2+(p[1]-m[1])**2); return len(got),len(every),[x,y,z]
def planned(p):
    """is this point in a room that the plan names but nobody has cut out of the rock? voids.npy names rooms, holes.npy cuts them"""
    from shapes import A,height
    v=np.load(A+'/voids.npy').reshape(-1,9); h=np.load(A+'/holes.npy').reshape(-1,8) if os.path.exists(A+'/holes.npy') else np.zeros((0,8)); x,y,z=p[0],p[1]+1.,p[2]
    if not ((v[:,0]<=x)&(x<=v[:,1])&(v[:,2]<=y)&(y<=v[:,3])&(v[:,4]<=z)&(z<=v[:,5])).any() or float(np.ravel(height(np.array([x]),np.array([z]),False)[0])[0])<y: return False
    dx,dz=x-h[:,0],z-h[:,2]; return not ((abs(dx*h[:,6]-dz*h[:,7])<=h[:,3])&(abs(dx*h[:,7]+dz*h[:,6])<=h[:,5])&(abs(y-h[:,1])<=h[:,4])).any()
def foot(p,at,far=1.5):
    """the spot to stand on that is nearest to this point, no more than 1.5 m away; None if there is none, and then the point is at fault"""
    b=None; k=int(far*2)
    for i in range(-k,k+1):
        for j in range(-k,k+1):
            x=math.floor((p[0]+i*.5)*2)/2+.25; z=math.floor((p[2]+j*.5)*2)/2+.25
            for y in at(x,z):
                d=math.dist((x,y,z),p)
                if d<=far and (b is None or d<b[0]): b=(d,[round(x,2),round(float(y),2),round(z,2)])
    return b and b[1]
def places(F,P=(),at=None,every=None):
    """every: the same lookup over all ground, also what he does not reach"""
    steps={q['id'] for q in P if q['kind']=='flight'}
    out=[]
    for n,m,r,lo,hi in PLACES:
        l=[q for q in F if r and re.search(r,q['id']) and lo<=q['at'][1]<=hi]; ok=sum(q['how']=='reached' for q in l); out.append(dict(place=n,missions=m,floors=len(l),reached=ok,how='not in the model' if not r else 'no floor to stand on' if not l else 'reached' if ok else 'cut off'))
        if at and n in HALLS:
            e,a,b=HALLS[n]; roofs=[q for q in P if re.search(e,q['id'])]; g,t,p=under(roofs,at,a,b); out[-1].update(roofs=len(roofs),ground=[g,t],point=p,how='not in the model' if not roofs else 'reached' if 2*g>=t else 'cut off')
        r_=out[-1]
        if at and n in SPOTS:
            e,p=SPOTS[n]; got=foot(p,at) or foot(p,every); r_.update(stand=got,how='not in the model' if not any(re.search(e,q['id']) for q in P) else 'reached' if foot(p,at) else 'cut off' if got else 'no floor to stand on')
            continue
        if at and r_.get('point'): r_['stand']=r_['point']
        elif at and l:      # the floor nearest the middle of the place, of those he reaches if he reaches any: both walkers go to this one
            l=[q for q in l if q['how']=='reached'] or l; c=np.mean([q['at'] for q in l],axis=0); l=sorted(l,key=lambda q:(q['id'] in steps or bool(re.search(r'flight\d*$',q['id'])),math.dist(q['at'],c)))      # a landing or a floor before a flight of steps, where nobody waits
            r_['stand']=next((s for s in (foot(q['at'],at if ok else every) for q in l[:40]) if s),None)
            if n=='the start square': r_['stand']=foot((-9.1,0.,75.6),at) or r_['stand']      # where the game begins, not the middle of all streets at 0
            if r_['how']!='reached' and any(planned(q['at']) for q in l[:40]): r_['how']='planned'
            if r_['stand'] is None: r_['fault']='no floor within 1.5 m of the point'
    return out
def spots(W,own,up=250.,halls=()):
    """the same places for the game: one point each, the middle of the floor that lies nearest the middle of the place. W is walk.json: (x, y, z, .., id). No point where the model has none"""
    out=[]
    for n,m,r,lo,hi in PLACES:
        l=[(w[7],w[0],w[1],w[2]) for w in W if r and re.search(r,w[7]) and lo<=w[1]<=hi]; q=dict(id=re.sub(r'[^a-z0-9]+','-',re.sub(r'^the ','',n.lower())).strip('-'),name=n,missions=[f'M{v}' for v in m.split()])
        if l:
            c=[sum(v[k] for v in l)/len(l) for k in (1,2,3)]; b=min(l,key=lambda v:sum((v[k+1]-c[k])**2 for k in range(3))); i=b[0]
            while i and i not in own: i=i.rpartition('.')[0]
            q.update(point=[round(b[1],2),round(b[2]+up,2),round(b[3],2)],floor=b[0],own=own.get(i,'skeleton'),floors=len(l))
        h=next((p for p in halls if p['place']==n and p.get('point') and p['how']=='reached'),None); f=next((p for p in halls if p['place']==n),{})
        if h: q.update(point=[round(h['point'][0],2),round(h['point'][1]+up,2),round(h['point'][2],2)],floor='bare ground under the roof',own=q.get('own','under'))
        elif not l: q['missing']='no floor to stand on' if r else 'not in the model'
        if f.get('stand'): q['stand']=q['point']=[round(f['stand'][0],2),round(f['stand'][1]+up,2),round(f['stand'][2],2)]
        q['verdict']=f.get('how'); q.update({'fault':f['fault']} if f.get('fault') else {}); out.append(q)
    return out
def stand(col,Y):
    """a lookup: heights he can stand at in the half-metre field (x, z)"""
    o=np.argsort(col,kind='stable'); c,y=col[o],Y[o]; first=np.searchsorted(c,np.arange(1000001)); return lambda x,z:y[first[j]:first[j+1]] if 0<=(j:=int((z+250)/.5)*1000+int((x+250)/.5))<1000000 and 0<=x+250<500 else y[:0]
def door(q,at):
    L,H,D=q['size']; x,y,z=q['c']; a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a)
    for o in (.4,.9,1.3):
        for u,v in [(u,e*(D/2+o)) for u in np.arange(-L/2+.4,L/2,1.) for e in (1,-1)]+[(e*(L/2+o),v) for v in np.arange(-D/2+.4,D/2,1.) for e in (1,-1)]:
            h=at(x+u*c+v*s,z-u*s+v*c)
            if len(h) and ((h>=y-H/2-.6)&(h<=y+H/2-1.9)).any(): return True
    return False
if __name__=='__main__':
    if 'try' in sys.argv[1:]:
        want={'lantern.3.4.street':'street','zero.W3':'street','lantern.rim.3':'roof','d.kit1.1.top':'roof','u.E3a2.0.7.over':'room','d.block.17.floor5':'room','rise.Earm3.0.3.st_l5':'street','d.tie24.26.161':'street','u.clE423s.20':'street','u.clE513h5.floor':'room','drum.out3.29.31.gallery':'street'}
        bad={i:kind(i) for i,k in want.items() if kind(i)!=k}; g=[(x*.5+.25,z*.5+.25) for x in range(-20,20) for z in range(-4,4)]; at=stand(np.array([int((z+250)/.5)*1000+int((x+250)/.5) for x,z in g],np.int32),np.zeros(len(g)))
        h=lambda x,z,y=1.5:dict(size=[4.,3.,4.],c=[x,y,z],yaw=0.); got=[door(h(0,4.3),at),door(h(0,9.),at),door(h(0,4.3,9.),at)]; half=[(lambda t:2*t[0]>=t[1])(under([dict(size=[w,1.,2.],c=[0.,5.,0.],yaw=0.)],at,lo,lo+1)) for w,lo in ((20.,-.5),(60.,-.5),(20.,3.))]; X_=np.array([(.25,0.,k*.5+.25) for k in range(-4,4)]); L_=dict(size=[1.4,2.4,.1],c=[.2,1.2,0.],yaw=0.); d_=[leaf(L_,X_,np.array(k),1,{7}) for k in ([7]*4+[1]*4,[7]*4+[2]*4,[1]*8)]; ok=not bad and got==[True,False,False] and half==[True,False,False] and d_==[True,False,False]; print('a door between the hall and the start, between the hall and other ground, with the start on both sides:',d_); print('halls: ground under all of it, a third of it, at another height:',half); print('kinds and doors as they should' if ok else f'WRONG {bad} {got}, should be beside: True, 5 m off: False, 7 m up: False'); sys.exit(not ok)
    P,_,_=load(); WK=json.load(open(D+'/walked.json')); assert WK['version']==V['id'],'walk.py is of another join'; F=WK['floors']; own={q['id']:q['own'] for q in P}
    def who(i):
        while i and i not in own: i=i.rpartition('.')[0]
        return own.get(i,'skeleton')
    raw=open(D+'/walk-out.bin','rb').read(); n,nc=struct.unpack('ii',raw[:8]); col=np.frombuffer(raw,np.int32,n,8); Y=np.frombuffer(raw,np.float32,n,8+4*n); K=np.frombuffer(raw,np.int32,n,8+8*n)
    home=collections.Counter(q['ground'] for q in F if q['how']=='reached' and q['ground'] is not None).most_common(1)[0][0]; m=K==home; at=stand(col[m],Y[m]); res={}; print(NAME)
    for k,name in (('street','streets, galleries, bridges, stairs and paths'),('room','rooms and halls'),('roof','roofs')):
        c=collections.defaultdict(collections.Counter); [c[who(q['id'])].update([q['how']]) for q in F if kind(q['id'])==k]; t=sum(c.values(),collections.Counter()); res[k]=dict(t); print(f"{name}: {t['reached']} of {sum(t.values())} reached;",', '.join(f"{o} {v['reached']} of {sum(v.values())}" for o,v in c.items()))
    c=collections.defaultdict(lambda:[0,0])
    for q in P:
        if q['kind']=='shell': v=c[q['own']]; v[1]+=1; v[0]+=door(q,at)
    res['homes']=[sum(v[0] for v in c.values()),sum(v[1] for v in c.values())]; print(f"house blocks with a reached street at the wall: {res['homes'][0]} of {res['homes'][1]};",', '.join(f'{o} {v[0]} of {v[1]}' for o,v in c.items()))
    pl=places(F,P,at,stand(col,Y)); res['places']=pl; print(f"places of the missions: {sum(p['how']=='reached' for p in pl)} of {len(pl)} reached{'' if WK.get('steep') else ' ('+UNSURE+')'}")
    print('   points with no floor within 1.5 m, a fault of the point:',', '.join(p['place'] for p in pl if p.get('fault')) or 'none')
    for h in ('planned','cut off','no floor to stand on','not in the model'): print(f'   {h}:',', '.join(f"{p['place']} (M{p['missions'].replace(' ',', ')})" for p in pl if p['how']==h) or 'none')
    for p in pl:
        if 'ground' in p: print(f"   {p['place']}: judged by the bare ground under its {p['roofs']} roofs, not by a floor: {p['ground'][0]} of {p['ground'][1]} half-metre cells joined to the start, half are needed")
    y=Y[m]; x=(col[m]%1000)*.5-250; z=(col[m]//1000)*.5-250; reach=lambda r,lo,hi:any(q['how']=='reached' and re.search(r,q['id']) and lo<=q['at'][1]<=hi for q in F); low=min((q for q in F if kind(q['id'])=='street' and q['how']!='blocked' and not re.search(HID+r'|\.wet\d*$',q['id'])),key=lambda q:q['at'][1]); hid=[q for q in F if re.search(HID,q['id'])]; out_=[q['id'] for q in hid if q['how']=='reached']; lv=[q for q in P if re.search(LEAF,q['id'])]; X_=np.stack([(col%1000)*.5-249.75,Y,(col//1000)*.5-249.75],1); inn={q['ground'] for q in hid if q['ground'] is not None and q['id'].startswith('d.nave.')}-{home}
    ring=[f'lantern.{j}' for j in range(1,8) if reach(rf'^lantern\.{j}\.\d+\.street$',-200,0)]
    deep=(Y<-180)&(Y>-195); i_=np.flatnonzero(deep); deep[i_]=np.abs(Y[i_]-height((col[i_]%1000)*.5-250,(col[i_]//1000)*.5-250,False)[0])<.35; on=deep&m; area=[on.sum()*.25,deep.sum()*.25]      # bare rock beside the open river: water is no ground, so what is under it isn't in here
    W=[(f"from the lowest street to the start, mission 12's door shut ({low['id']}, {low['at'][1]:.0f} m)",low['how']=='reached' and not out_,f'he gets down to {y.min():.0f} m'+(f'; he gets in without the door: {out_[0]}' if out_ else '')),("from the lowest street to the start, mission 12's door open",any(leaf(q,X_,K,home,inn) for q in lv),'' if lv else 'no door is drawn yet'),('from the floor of the gorge, beside the open river, to the start',bool(area[0]>=100),f'{area[0]:.0f} of {area[1]:.0f} m2 of it reached'),('from every ring inside the main tower to the start',len(ring)==7,f'{len(ring)} of 7 rings'),('from the start to the highest roof (+240)',reach(r'^u\.laststair',235,250),f'he gets up to {y.max():.0f} m')]+[(f'from the start to the {n_} edge of the city',bool(b.any()),'') for n_,b in (('west',(x<-246)&(abs(y)<8)),('east',(x>246)&(abs(y)<8)),('north',z<-246),('south',z>246))]
    W=[(t,ok,d if ok or 'to the ' not in t or not t.endswith('edge of the city') else 'a tunnel is planned there, but nothing cuts it' if any(planned(p) for p in EDGE[t.split()[-5]]) else d) for t,ok,d in W]
    print('the whole way on foot'+('' if WK.get('steep') else ' ('+UNSURE+')')+':'); [print(f"   {'yes' if ok else 'NO '} {t}{'; '+d if d else ''}") for t,ok,d in W]; res.update(ways=[[t,bool(ok),d] for t,ok,d in W],version=V['id'],steep=WK.get('steep'))
    with open(D+'/floors.json','w') as f: json.dump(res,f)
    sys.exit(not all(ok for _,ok,_ in W))
