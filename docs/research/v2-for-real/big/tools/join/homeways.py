"""Which homes have a way on foot to the start square?   python homeways.py [try] [most=20]      (after walk.py)
Homes are counted storey by storey, as under/homes.py and upper/homes.py do: a house of up to two floors and under 90 m2 is one home, in anything bigger one home for every 45 m2 of floor. Shops, piers and halls are none; in the upper city only a share of some buildings are homes (SHARE, from upper/homes.py). Halls, gates and offices the lanes don't count aren't counted here.
Each home falls into one of four, by what lies within 1.3 m of its house's walls:
  own floor    he can stand at its wall at the height of its own storey, on ground joined to the start
  inside       only at another storey of the same house: it needs a stair inside, and those are hardly drawn yet
  cut off      there is a walkable floor at the wall, but it isn't joined to the start: a gap, not a missing stair
  nothing      no walkable floor beside any storey, at most a ledge, a roof or bare rock
For the lock only HOUSES count: a house is a stack of blocks, shops at its foot included, with at least one home in it, and it's reached as soon as one storey touches ground joined to the start. The stairs inside are drawn later, with its District. The big towers (TOWERS) are houses with streets of their own: for those it says how many of their street storeys he reaches.
A lift counts only where its shaft and its emergency stair are drawn. CORE names the towers that nobody could live in without one, and the pieces of their core: until such pieces are in the city, all homes in them count as not reached. In every other house the homes more than CLIMB metres above the highest ground he reaches at its walls don't count either; they are listed as "need a lift" (need_lift in homeways.json: house, homes too high, the highest ground he reaches at its walls, how high that lets him climb, the highest home, and the blocks they are in; heights with the start at 0).
So "cut off" asks for links between grounds (grounds.py), "inside" for stairs in houses, "nothing" for a street or a landing. A house that stands on another one's roof counts for itself.
Below and above are split at height 0, by the home's own floor. Writes homeways.json. "try" makes one house of each kind."""
import collections, json, math, re, struct, sys
import numpy as np
KINDS=('own floor','inside','cut off','nothing')
SHARE=(('u.v',1),('u.cl',1),('u.seven',1),('u.bridge',0.6),('u.gold',0.6),('u.shop',0.6),('u.rich',0.8),('u.gap',0.8),('u.kite',0.7),('u.tall',0.7),('u.kr',0.7),('u.W',0.8),('u.E',0.8),('u.laststair',0.6),('u.white',1),('u.villa',0),('u.new',0.5),('u.mover',0.7),('u.carpden',1))
UNDER=('hum','swi','fou','hea','las','fos','tem','cou','kit','lin','red','ter','blo','nex','spa','spr','pen','cof','hut','slo','lid','riv','kiu','yar')
ROOMS=re.compile(r'^(lantern|gauge|well|drum|rise)\b.*\.(homes|hut|out|side|st_roofhouse)\d*$')
SHOP=re.compile(r'\.(shops?|pier|under)\d*$')
def count(q):
    """homes on each storey, from the lowest up. Empty: no homes in it"""
    i=q['id']; s=1
    if q['kind']!='shell' or SHOP.search(i): return []
    if i.startswith('u.'):
        s=next((v for p,v in sorted(SHARE,key=lambda t:-len(t[0])) if i.startswith(p)),None)
        if s is None or i.startswith('u.v') and not i.startswith('u.villa') and not i[3:4].isdigit(): return []
    elif i.startswith('d.'):
        if i[2:5] not in UNDER: return []
    elif not ROOMS.match(i): return []
    L,H,W=q['size']; n=max(1,round(H/2.95)); A=L*W
    return [1/n]*n if not s or n<=2 and A<90 else [A*s/45]*n
def beside(q,first,Y,K):
    """(height, ground) of every place to stand within 1.3 m of its walls"""
    L,H,W=q['size']; x,y,z=q['c']; a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a); u=np.arange(-L/2+.4,L/2,1.); v=np.arange(-W/2+.4,W/2,1.); E=[]
    for o in (.4,.9,1.3):
        for e in (1,-1): E+=[np.stack([u,np.full(len(u),e*(W/2+o))],1),np.stack([np.full(len(v),e*(L/2+o)),v],1)]
    E=np.vstack(E); i=np.floor((x+E[:,0]*c+E[:,1]*s+250)*2).astype(int); j=np.floor((z-E[:,0]*s+E[:,1]*c+250)*2).astype(int); m=(i>=0)&(i<1000)&(j>=0)&(j<1000); hs,ks=[],[]
    for k in set((j[m]*1000+i[m]).tolist()):
        t=slice(first[k],first[k+1]); h=Y[t]; w=(h>=y-H/2-.6)&(h<=y+H/2-1.9); hs.append(h[w]); ks.append(K[t][w])
    return (np.concatenate(hs),np.concatenate(ks)) if hs else (np.zeros(0),np.zeros(0,int))
def judge(q,first,Y,K,home,real=None):
    """[(homes, floor height, kind, the ground at its wall that isn't joined)] for each storey"""
    n=count(q)
    if not n: return []
    h,k=beside(q,first,Y,K); H=q['size'][1]; low=q['c'][1]-H/2; st=H/len(n); mine=h[k==home]; other=k[(k!=home)&(True if real is None else real[k])]; g=int(np.bincount(other).argmax()) if len(other) else None; out=[]
    for i,v in enumerate(n):
        f=low+i*st; own=((mine>=f-.6)&(mine<f+st-.6)).any(); out.append((v,f,'own floor' if own else 'inside' if len(mine) else 'cut off' if g is not None else 'nothing',None if own or len(mine) else g))
    return out
TOWERS=re.compile(r'^(gauge|lantern|well|drum|u\.new)\b'); STREETS=re.compile(r'^(gauge|lantern|well|drum)\.(\d+)\..*street$|^(u\.new)\.(\d+).*(street|gallery|floor|deck)$')
DECK=re.compile(r'(deck|road|street|bridge|way|platform|walk|^prow\.\d+\.floor|^zero|^square|^u\.mover|^d\.tie|^d\.lid|^d\.duck)'); APART={'foundation','truss','bridge','flight','raker','arch','archrib'}
CORE={'u.new':re.compile(r'^u\.new\.(core|lift|shaft)')}; CLIMB=24.
def climbed(l,top):
    """homes of one house that he can climb to from ground at the height `top` at its walls. l: (homes, height of its floor) for each storey; top None: he reaches none of it"""
    return sum(v for v,f in l if f<=top+CLIMB) if top is not None else 0
def tops(l,f):
    """{ground: the highest place on it at the walls of this house's blocks}"""
    o={}
    for q in l:
        for h,k in zip(*beside(q,*f)): o[int(k)]=max(o.get(int(k),-1e9),float(h))
    return o
def storeys(q):
    """(homes, height of the floor) of each storey of a block"""
    n=count(q); y,H=q['c'][1],q['size'][1]; return [(v,y-H/2+i*H/len(n)) for i,v in enumerate(n)]
def houses(P,S):
    """which blocks are one house: all that stand on or are cast to each other, through any wall, beam or floor between them; blocks that lie straight on one another as well.
    Not over a road, a street's deck, a bridge, a strut or a common foot: there two houses meet. Returns lists of indices into S"""
    from scipy.spatial import cKDTree
    ID={q['id']:i for i,q in enumerate(P)}; shut=[q['kind']!='shell' and bool(DECK.search(q['id']) or q['kind'] in APART or q.get('street')) or bool(TOWERS.match(q['id'])) for q in P]; up=list(range(len(P)))
    def root(i):
        while up[i]!=i: up[i]=up[up[i]]; i=up[i]
        return i
    for i,q in enumerate(P):
        for n in [] if shut[i] else [*(q.get('on') or ()),*(q.get('fix') or ())]:
            j=ID.get(n if isinstance(n,str) else n[0])
            if j is not None and not shut[j]: up[root(i)]=root(j)
    c=np.array([q['c'] for q in S]); h=np.array([q['size'] for q in S])
    for i,j in cKDTree(c[:,[0,2]]).query_pairs(6.) if len(S)>1 else ():
        lo,hi=(i,j) if c[i,1]<c[j,1] else (j,i); gap=(c[hi,1]-h[hi,1]/2)-(c[lo,1]+h[lo,1]/2)
        if -.6<=gap<=.3 and math.hypot(c[i,0]-c[j,0],c[i,2]-c[j,2])<=min(h[i,0],h[i,2],h[j,0],h[j,2])/2: up[root(ID[S[i]['id']])]=root(ID[S[j]['id']])
    G=collections.defaultdict(list); [G[root(ID[q['id']])].append(i) for i,q in enumerate(S)]; return list(G.values())
def walls(q):
    """the middle of each side at each storey, half a metre out"""
    L,H,W=q['size']; x,y,z=q['c']; a=math.radians(q['yaw']); c,s=math.cos(a),math.sin(a); n=max(1,round(H/2.95)); return [(x+u*c+v*s,y-H/2+k*H/n,z-u*s+v*c) for k in range(n) for u,v in ((0,W/2+.5),(0,-W/2-.5),(L/2+.5,0),(-L/2-.5,0))]
def field(X,K):
    """places sorted by half-metre column, and where each column begins"""
    c=(np.floor((X[:,2]+250)*2)*1000+np.floor((X[:,0]+250)*2)).astype(int); o=np.argsort(c,kind='stable'); return np.searchsorted(c[o],np.arange(1000001)),X[o,1],K[o]
if __name__=='__main__':
    most=next((int(a[5:]) for a in sys.argv[1:] if a.startswith('most=')),20)
    if 'try' in sys.argv[1:]:
        s=lambda x0,x1,y,k:([(x,y,z) for x in np.arange(x0,x1,.5) for z in np.arange(0,4,.5)],k); S=[s(0,40,0.,0),s(50,90,0.,1)]; X=np.array([p for l,_ in S for p in l]); K=np.array([k for l,k in S for _ in l]); f=field(X,K)
        house=lambda x,floors,z=-5.4:dict(id='d.hum0',kind='shell',size=[10.,2.95*floors,10.],c=[x,2.95*floors/2,z],yaw=0.); got=[[j[2] for j in judge(q,*f,0)] for q in (house(20,1),house(20,3),house(70,2),house(150,1))]; box=lambda i,y,on,kind='shell',x=0.,h=2.95:dict(id=i,kind=kind,c=[x,y+h/2,0.],size=[10.,h,10.],on=on); TT=[box('d.a.raft',-1,[],'foundation'),box('d.a.0',0,['d.a.raft']),box('d.a.floor',3.6,['d.a.0'],'slab',h=.4),box('d.a.1',4,['d.a.floor']),box('d.a.2',6.95,[]),box('d.b.deck',11,['d.a.2'],'slab',h=1.),box('d.b.0',12,['d.b.deck']),box('d.c.0',0,['d.a.raft'],x=30.),box('d.c.wing',0,['d.a.raft'],x=41.)|dict(fix=['d.c.0'])]; st=sorted(map(len,houses(TT,[q for q in TT if q['kind']=='shell']))); print('stacks:',st); n=[round(sum(count(q)),2) for q in (house(0,3),dict(house(0,2),size=[6.,5.9,6.]),dict(house(0,1),id='d.hum0.shop1'))]
        tall=[(1,3.*i) for i in range(20)]; ok=climbed(tall,3.)==10 and climbed(tall[:5],3.)==5 and climbed(tall,None)==0 and CORE['u.new'].match('u.new.core.w3') is not None and CORE['u.new'].match('u.new.24.wall') is None and st==[1,2,3] and got==[['own floor'],['own floor','inside','inside'],['cut off','cut off'],['nothing']] and n==[6.67,1,0] and round(sum(count(dict(house(0,8),id='u.villa1'))),6)==1 and len(count(dict(house(0,8),id='u.v12')))==8; print(got,n,'as it should' if ok else 'WRONG'); sys.exit(not ok)
    from shapes import *
    F=json.load(open(D+'/walked.json')); assert F['version']==V['id'],'walk.py is of another join'; P,_,_=load()
    raw=open(D+'/walk-out.bin','rb').read(); n,_=struct.unpack('ii',raw[:8]); col=np.frombuffer(raw,np.int32,n,8).astype(int); f=field(np.stack([(col%1000)*.5-249.75,np.frombuffer(raw,np.float32,n,8+4*n).astype(float),(col//1000)*.5-249.75],1),np.frombuffer(raw,np.int32,n,8+8*n))
    real=np.zeros(f[2].max()+1,bool); real[[q['ground'] for q in F['floors'] if q['ground'] is not None]]=True; home=collections.Counter(q['ground'] for q in F['floors'] if q['how']=='reached' and q['ground'] is not None).most_common(1)[0][0]; T={w:collections.Counter() for w in ('below','above')}; B=collections.defaultdict(collections.Counter); G=collections.Counter(); at={}; by=collections.defaultdict(collections.Counter)
    def building(q):
        p=q['id'].split('.'); b=re.sub(r'^((?:tere|terw|[a-z]+)\d*).*',r'\1',p[1]) if p[0] in ('d','u') and len(p)>1 else ''
        return (f'{p[0]}.'+(p[1] if p[0]=='u' else b)) if b or p[0] in ('d','u') else '.'.join(p[:2]) if p[0]=='rise' else p[0]
    OWN=collections.Counter()      # homes with a way from their own floor, per District: for later, not for the lock
    for q in P:
        for v,y,k,g in judge(q,*f,home,real):
            T['below' if y<0 else 'above'][k]+=v; OWN[q['dist']]+=v*(k=='own floor'); b=building(q); B[b][k]+=v; by[q['own']][k]+=v; at.setdefault(b,[round(t) for t in q['c']])
            if g is not None: G[g]+=v
    big=json.load(open(D+'/grounds.json')) if os.path.exists(D+'/grounds.json') else {}; big=[g['ground'] for g in big.get('pieces',())] if big.get('version')==V['id'] else []; lack=lambda c:c['inside']+c['cut off']+c['nothing']
    all_=sum((T[w] for w in T),collections.Counter()); print(NAME); print(f'{sum(all_.values()):.0f} homes; with a way on foot from their own floor to the start: {all_["own floor"]:.0f}')
    for w in T: print(f'  {w} the start: {sum(T[w].values()):.0f} homes;',', '.join(f'{k} {T[w][k]:.0f}' for k in KINDS))
    for o,c in by.items(): print(f'  {o}: {sum(c.values()):.0f} homes;',', '.join(f'{k} {c[k]:.0f}' for k in KINDS))
    on=sum(G[g] for g in big); print(f'of the {sum(G.values()):.0f} homes that are cut off, {on:.0f} lie on the {len(big)} largest grounds of grounds.py, {sum(G.values())-on:.0f} on {sum(g not in big for g in G)} smaller ones')
    top=sorted(B.items(),key=lambda t:-lack(t[1]))[:most]; print(f'the {most} buildings with most homes without a way:')
    for b,c in top: print(f'  {b:14s} at {at[b]}: {lack(c):.0f} of {sum(c.values()):.0f};',', '.join(f'{k} {c[k]:.0f}' for k in KINDS[1:]))
    whole=lambda c:{k:round(c[k]) for k in KINDS}
    from scipy.spatial import cKDTree
    X=np.stack([(col%1000)*.5-249.75,np.frombuffer(raw,np.float32,n,8+4*n).astype(float),(col//1000)*.5-249.75],1)[np.frombuffer(raw,np.int32,n,8+8*n)==home]; tree=cKDTree(X*[1,2,1]); S=[q for q in P if q['kind']=='shell' and not TOWERS.match(q['id'])]; HO=[]
    for st in houses(P,S):
        v=sum(sum(count(S[i])) for i in st)
        if not v: continue
        low=min(st,key=lambda i:S[i]['c'][1]); r=dict(house=S[low]['id'],homes=round(v),low=round(S[low]['c'][1]-S[low]['size'][1]/2,1),blocks=len(st),reached=any((beside(S[i],*f)[1]==home).any() for i in st))
        if not r['reached']: w=np.array([p for i in st for p in walls(S[i])]); d,i=tree.query(w*[1,2,1]); j=int(d.argmin()); a,b=X[i[j]],w[j]; r.update(at=b.round(1).tolist(),near=a.round(1).tolist(),along=round(float(np.hypot(b[0]-a[0],b[2]-a[2])),1),up=round(float(b[1]-a[1]),1))
        r['own']=S[low]['own']; HO.append(r)
    # the lock's rule: at least 90% of all homes in houses that touch joined ground, no District under 80%. A big tower is one house here. A block counts for the District it stands in
    need=[]; bare_=[]; walk_=0; DS=collections.defaultdict(lambda:[0.,0.]); TW=collections.defaultdict(list); [TW[TOWERS.match(q['id'])[1]].append(q) for q in P if q['kind']=='shell' and TOWERS.match(q['id'])]; big_={}
    for l in [*([S[i] for i in st] for st in houses(P,S)),*TW.values()]:
        v=[(q['dist'],sum(count(q))) for q in l]
        if not sum(n_ for _,n_ in v): continue
        ok=any((beside(q,*f)[1]==home).any() for q in l); t=TOWERS.match(l[0]['id']); c_=CORE.get(t[1]) if t else None
        if c_ and not any(c_.match(q['id']) for q in P): ok=False; bare_.append(t[1])
        at_top=tops(l,f).get(home) if ok else None; up_=sum(n_ for _,n_ in v)-climbed([t_ for q in l for t_ in storeys(q)],at_top) if ok else 0; walk_+=sum(n_ for _,n_ in v)*ok
        if up_>=1: lo_=min(l,key=lambda q:q['c'][1]); need.append(dict(homes=round(up_),house=lo_['id'],own=lo_['own'],at=[round(t_,1) for t_ in lo_['c']],reached=round(at_top,1),climbs_to=round(at_top+CLIMB,1),highest_home=round(max(f_ for q in l for _,f_ in storeys(q)),1),blocks=sorted({q['id'] for q in l if any(f_>at_top+CLIMB for _,f_ in storeys(q))})))
        big_.update({t[1]:[round(sum(n_ for _,n_ in v)),bool(ok)]} if t else {})
        for q in l: DS[q['dist']][0]+=sum(count(q)); DS[q['dist']][1]+=climbed(storeys(q),at_top)
    for k,l in TW.items():      # a big tower without a door: where the nearest reached ground is
        if big_.get(k,(0,True))[1] or k in bare_: continue
        w=np.array([p for q in l for p in walls(q)]); d,i=tree.query(w*[1,2,1]); j=int(d.argmin()); big_[k]+=[w[j].round(1).tolist(),X[i[j]].round(1).tolist()]; print(f"   {k}: its wall at {big_[k][2]}, nearest ground he reaches {big_[k][3]}")
    al_=sum(v[0] for v in DS.values()); re_=sum(v[1] for v in DS.values()); print(f"FOR THE LOCK: {re_:.0f} of {al_:.0f} homes, {100*re_/al_:.0f}%, can be reached on foot; {walk_:.0f} ({100*walk_/al_:.0f}%) are in houses he can walk up to. 90% are needed, and 80% in every District. The big towers, each as one house: "+', '.join(f"{k} {v[0]} homes {'yes' if v[1] else 'NO'}" for k,v in big_.items()))
    if bare_: print('   no core with a lift and a stair is drawn, all homes count as not reached:',', '.join(bare_))
    need.sort(key=lambda q:-q['homes']); print(f'   need a lift that is not drawn, not counted as reached: {sum(q['homes'] for q in need)} homes in {len(need)} houses, more than {CLIMB:.0f} m above the highest ground he reaches there:',', '.join(f"{q['house']} {q['homes']}" for q in need[:12]))
    from districts import DIST
    for d_,(n_,g_) in sorted(DS.items(),key=lambda t:t[1][1]/max(t[1][0],1e-9)): print(f'   {DIST[d_]:20s} {g_:6.0f} of {n_:6.0f}  {int(100*g_/max(n_,1e-9)):3d}%{"" if g_>=.8*n_ else "  under 80%"}')
    tell=lambda l:dict(houses=len(l),reached=sum(r['reached'] for r in l),homes=sum(r['homes'] for r in l),homes_reached=sum(r['homes'] for r in l if r['reached'])); HS=dict(below=tell([r for r in HO if r['low']<0]),above=tell([r for r in HO if r['low']>=0])); shut=sorted((r for r in HO if not r['reached']),key=lambda r:-r['homes'])
    for w in HS: print(f"HOUSES {w} the start: {HS[w]['reached']} of {HS[w]['houses']} touch ground joined to the start; they hold {HS[w]['homes_reached']} of {HS[w]['homes']} homes")
    far=collections.Counter('under 2 m' if r['along']<2 and abs(r['up'])<2 else 'up to 5 m' if r['along']<5 and abs(r['up'])<5 else 'up to 12 m' if r['along']<12 and abs(r['up'])<12 else 'further' for r in shut); print('gap to the nearest reached ground, houses without:',dict(far))
    for r in shut[:most]: print(f"  {r['house']:24s} {r['homes']:4d} homes, at {r['at']}, nearest {r['near']}: {r['along']} m along, {r['up']:+} up")
    TS={}
    for q in F['floors']:
        m=STREETS.match(q['id'])
        if m: t=TS.setdefault(m[1] or m[3],{}).setdefault(int(m[2] or m[4]),[0,0]); t[0]+=q['how']=='reached'; t[1]+=1
    TS.setdefault('u.new',{}); TS={t:dict(storeys=len(s),reached=sum(a>=.5*b for a,b in s.values()),part=[f'{a}/{b}' for _,(a,b) in sorted(s.items())]) for t,s in TS.items()}
    for t,s in TS.items(): print(f"  {t}: {s['reached']} of {s['storeys']} street storeys reached by half or more; floors reached on each, from the lowest: {' '.join(s['part'])}" if s['storeys'] else f'  {t}: no street of its own in the model')
    with open(D+'/homeways.json','w') as h: json.dump(dict(version=V['id'],districts=[[DIST[d_],round(n_),round(g_),round(OWN[d_])] for d_,(n_,g_) in sorted(DS.items(),key=lambda t:-t[1][0])],big=big_,lock=[round(re_),round(al_)],walk_up=round(walk_),need_lift=need,houses=HS,gaps=dict(far),shut=shut[:most],all_shut=[{k:q[k] for k in ('house','own','homes','at','near','along','up')} for q in shut],towers=TS,below=whole(T['below']),above=whole(T['above']),owner={o:whole(c) for o,c in by.items()},cutoff=dict(large=round(on),small=round(sum(G.values())-on)),buildings=[dict(building=b,at=at[b],**whole(c)) for b,c in top]),h)
