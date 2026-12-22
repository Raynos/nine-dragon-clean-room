"""The street doors of every house, and what is behind them.   JOIN_DIR=... CITY=city-XXXX.json python doors.py [try]      (after togame.py and floors.py, before plans.py)
Writes doors.json. fronts: {front: [door]}, a door as the street kit takes it (src/look/street/plan.ts, FrontDoor). list: one line per door, with
  house, front   the house block and its wall, named as in level.py's fronts
  at             x, height (the start square is at 250), z of the middle of the sill; faces: where one looks who comes out, 0 north, 90 east
  wide, high     the hole
  from           drawn: ground goes on through the wall there, so there is a hole in the drawing. proposed: nothing is drawn; by rule each house block with ground at its foot gets one, in the middle of its longest wall with ground, 1.2 x 2.5 m, or 0.9 m wide where the wall is under 1.6 m
  room           the mission place behind it, else the floor or house he comes into; "none": nothing is drawn behind it. A proposed door always has "none" and is shut
  reached        can one walk to it from the start square in this city
doorways: the holes drawn in walls that are no house block (theatre, station, halls): wall, at, wide, high, yaw, sides = what lies on either side of it, reached
bare: house blocks with ground at their foot and no wall long enough for a door.
"try": a hollow house with a hole of 2 m in its wall, a solid one, and one with a wall of 1 m."""
import collections, json, math, os, re, sys
import numpy as np
ASK=sys.argv[1:]; sys.argv=sys.argv[:1]
from level import UP, fronts, openings, stack
def doors(shells,at,joined,room):
    """at(x, z): heights one can stand at; joined(x, y, z): is that on foot from the start; room(x, y, z): name of what is there"""
    F=stack(fronts(shells,at),shells); out=[]; of=collections.defaultdict(list); bare=[]
    for f in F: of[f['id'].rsplit('/',1)[0]].append(f)
    for house,l in of.items():
        got=[]; size=[]
        for f in l:
            (x0,z0),(x1,z1)=f['left'],f['right']; L=math.hypot(x1-x0,z1-z0)
            if L<.01: continue
            r=((x1-x0)/L,(z1-z0)/L); s=(-r[1],r[0]); y_=lambda t:f['foot'][0]+(f['foot'][1]-f['foot'][0])*t/L; p=lambda t,o:(x0+r[0]*t+s[0]*o,z0+r[1]*t+s[1]*o); looks=round(math.degrees(math.atan2(s[0],-s[1]))%360); hit=lambda t,o:next((y for y in at(*p(t,o)) if abs(y-y_(t))<.45),None)
            T=np.arange(.25,L,.5); run=[]; way=lambda y,q:joined(q[0],y,q[1])
            for t in [*T,None]:      # through the wall: ground before it, in it and behind it, at one height
                if t is not None and all(hit(t,o) is not None for o in (.6,.1,-.4,-.9)): run.append(t); continue
                if len(run)>=2:
                    a=(run[0]+run[-1])/2; w=min(round(.5*len(run),2),L-.4); q=p(a,0); b=p(a,-.9); y=y_(a); high=round(min(2.5,f['top']-y-.2),2)
                    if w>=.8: got.append(dict(id=f"{f['id']}.door{len(got)}",house=house,front=f['id'],along=round(a,2),at=[round(q[0],2),round(y,2),round(q[1],2)],wide=round(w,2),high=high,faces=looks,room=room(b[0],y,b[1]) or house,reached=bool(way(y,p(a,.6))),**{'from':'drawn'}))
                run=[]
            t=L/2; size.append((bool(way(y_(t),p(t,.6))),L,f,p,y_,looks))
        if not got:
            fit=[z for z in size if z[1]>=1.3 and z[2]['top']-max(z[2]['foot'])>=3]
            if not fit: bare.append(house); continue
            j,L,f,p,y_,looks=max(fit,key=lambda z:(z[0],z[1])); t=L/2; q=p(t,0); got=[dict(id=f"{f['id']}.door",house=house,front=f['id'],along=round(t,2),at=[round(q[0],2),round(y_(t),2),round(q[1],2)],wide=1.2 if L>=1.6 else .9,high=2.5,faces=looks,room='none',reached=j,**{'from':'proposed'})]
        out+=got
    K=collections.defaultdict(list)
    for d in out: k=dict(id=d['id'],at=d['along'],y=d['at'][1],wide=d['wide'],high=d['high'],open=d['from']=='drawn'); K[d['front']].append(dict(k,to=d['room'],through=True) if k['open'] else k)
    return out,dict(K),bare
if ASK==['try']:
    b=lambda id,x,z,l,w:dict(id=id,g=id,own='x',kind='shell',c=[x,5.,z],size=[l,10.,w],yaw=0.)
    def at(x,z):
        if abs(z)<2 and abs(x)<40: return [0.]                                     # the street
        return [0.] if 2<=z<8 and abs(x)<1 or 3<z<7 and abs(x)<3 else []         # the hole and the room behind it
    d,K,bare=doors([b('hollow',0,5,8,6),b('solid',12,5,8,6),b('thin',20,5,1,6)],at,lambda x,y,z:x<15,lambda x,y,z:'the room'); print(json.dumps(d),bare)
    ok=[(q['house'],q['from'],q['room'],q['wide'],q['faces'],q['reached']) for q in d]==[('hollow','drawn','the room',2.0,0,True),('solid','proposed','none',1.2,0,True)] and d[0]['at']==[0.,0.,2.] and bare==['thin']
    print('as it should' if ok else 'WRONG'); sys.exit(not ok)
if __name__=='__main__':
    from scipy.spatial import cKDTree
    import wide; from floors import stand, PLACES; from plans import grid, on, top, FLOORS; from districts import DIST
    D=os.environ['JOIN_DIR'].rstrip('/'); C=json.load(open(os.environ['CITY'])); V=json.load(open(D+'/versions.json'))['id']; assert C['city']==V,'togame.py wrote this file for another join'; P=C['pieces']
    raw,n,nc,c,Y,K=wide.places(D); X=np.stack([(c%1000)*.5-249.75,Y+UP,(c//1000)*.5-249.75],1).astype(float); home=K==K[wide.begin(c,Y,K)]; every=stand(c,Y); at=lambda x,z:[float(y)+UP for y in every(x,z)]; T=cKDTree(X[home]); G=grid([q for q in P if q['kind'] in FLOORS and q['shape']!='bar'])
    joined=lambda x,y,z:bool(T.query((x,y,z))[0]<.8)
    def room(x,y,z):
        l=[q for q in G.get((math.floor(x),math.floor(z)),()) if on(q,x,z,.1) and abs(top(q)-y)<.5]
        if not l: return None
        q=min(l,key=lambda q:q['size'][0]*q['size'][2]); return next((m for m,_,r,lo,hi in PLACES if r and lo<=y-UP<=hi and re.search(r,q['g']+'.')),q['id'])
    out,fr,bare,rows=[],{},[],[]
    for k,name in enumerate(DIST):
        if name in('none','spare','outside'): continue
        S=[q for q in P if q['dist']==k and q['kind']=='shell']
        if not S: continue
        d,f,b=doors(S,at,joined,room); out+=[dict(q,district=name) for q in d]; fr.update(f); bare+=b; rows.append((name,len(S),len({q['house'] for q in d}),sum(q['from']=='drawn' for q in d),sum(q['from']=='proposed' for q in d),sum(q['reached'] for q in d),len(b)))
    ways=[]
    for q in openings(P):
        a=math.radians(q['yaw']); v=(math.sin(a),math.cos(a)); x,y,z=q['c']; e=[(x+v[0]*o,y,z+v[1]*o) for o in (-1.,1.)]; ways.append(dict(wall=q['wall'],at=q['c'],wide=q['wide'],high=q['high'],yaw=q['yaw'],sides=[room(*t) or 'none' for t in e],reached=all(joined(*t) for t in e)))
    with open(D+'/doors.json','w') as h: json.dump(dict(version=V,up=UP,fronts=fr,list=out,doorways=ways,bare=bare),h,separators=(',',':'))
    print(f"{'District':20s} blocks  with door  drawn  proposed  on foot  no room for one"); [print(f"{r[0]:20s}{r[1]:7d}{r[2]:11d}{r[3]:7d}{r[4]:10d}{r[5]:9d}{r[6]:17d}") for r in rows+[('all',*(sum(r[i] for r in rows) for i in range(1,7)))]]
    print(len(ways),'doorways in other walls,',sum(q['reached'] for q in ways),'on foot on both sides;',collections.Counter('.'.join(q['wall'].split('.')[:2]) for q in ways).most_common(12))
