"""Which homes have a way on foot to the start square?   python homeways.py [try] [most=20]      (after walk.py)
Homes are counted storey by storey, as under/homes.py and upper/homes.py do: a house of up to two floors and under 90 m2 is one home, in anything bigger one home for every 45 m2 of floor. Shops, piers and halls are none; in the upper city only a share of some buildings are homes (SHARE, from upper/homes.py). Halls, gates and offices the lanes don't count aren't counted here.
Each home falls into one of four, by what lies within 1.3 m of its house's walls:
  own floor    he can stand at its wall at the height of its own storey, on ground joined to the start
  inside       only at another storey of the same house: it needs a stair inside, and those are hardly drawn yet
  cut off      there is a walkable floor at the wall, but it isn't joined to the start: a gap, not a missing stair
  nothing      no walkable floor beside any storey, at most a ledge, a roof or bare rock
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
def field(X,K):
    """places sorted by half-metre column, and where each column begins"""
    c=(np.floor((X[:,2]+250)*2)*1000+np.floor((X[:,0]+250)*2)).astype(int); o=np.argsort(c,kind='stable'); return np.searchsorted(c[o],np.arange(1000001)),X[o,1],K[o]
if __name__=='__main__':
    most=next((int(a[5:]) for a in sys.argv[1:] if a.startswith('most=')),20)
    if 'try' in sys.argv[1:]:
        s=lambda x0,x1,y,k:([(x,y,z) for x in np.arange(x0,x1,.5) for z in np.arange(0,4,.5)],k); S=[s(0,40,0.,0),s(50,90,0.,1)]; X=np.array([p for l,_ in S for p in l]); K=np.array([k for l,k in S for _ in l]); f=field(X,K)
        house=lambda x,floors,z=-5.4:dict(id='d.hum0',kind='shell',size=[10.,2.95*floors,10.],c=[x,2.95*floors/2,z],yaw=0.); got=[[j[2] for j in judge(q,*f,0)] for q in (house(20,1),house(20,3),house(70,2),house(150,1))]; n=[round(sum(count(q)),2) for q in (house(0,3),dict(house(0,2),size=[6.,5.9,6.]),dict(house(0,1),id='d.hum0.shop1'))]
        ok=got==[['own floor'],['own floor','inside','inside'],['cut off','cut off'],['nothing']] and n==[6.67,1,0] and round(sum(count(dict(house(0,8),id='u.villa1'))),6)==1 and len(count(dict(house(0,8),id='u.v12')))==8; print(got,n,'as it should' if ok else 'WRONG'); sys.exit(not ok)
    from shapes import *
    F=json.load(open(D+'/walked.json')); assert F['version']==V['id'],'walk.py is of another join'; P,_,_=load()
    raw=open(D+'/walk-out.bin','rb').read(); n,_=struct.unpack('ii',raw[:8]); col=np.frombuffer(raw,np.int32,n,8).astype(int); f=field(np.stack([(col%1000)*.5-249.75,np.frombuffer(raw,np.float32,n,8+4*n).astype(float),(col//1000)*.5-249.75],1),np.frombuffer(raw,np.int32,n,8+8*n))
    real=np.zeros(f[2].max()+1,bool); real[[q['ground'] for q in F['floors'] if q['ground'] is not None]]=True; home=collections.Counter(q['ground'] for q in F['floors'] if q['how']=='reached' and q['ground'] is not None).most_common(1)[0][0]; T={w:collections.Counter() for w in ('below','above')}; B=collections.defaultdict(collections.Counter); G=collections.Counter(); at={}; by=collections.defaultdict(collections.Counter)
    def building(q):
        p=q['id'].split('.'); b=re.sub(r'^((?:tere|terw|[a-z]+)\d*).*',r'\1',p[1]) if p[0] in ('d','u') and len(p)>1 else ''
        return (f'{p[0]}.'+(p[1] if p[0]=='u' else b)) if b or p[0] in ('d','u') else '.'.join(p[:2]) if p[0]=='rise' else p[0]
    for q in P:
        for v,y,k,g in judge(q,*f,home,real):
            T['below' if y<0 else 'above'][k]+=v; b=building(q); B[b][k]+=v; by[q['own']][k]+=v; at.setdefault(b,[round(t) for t in q['c']])
            if g is not None: G[g]+=v
    big=json.load(open(D+'/grounds.json')) if os.path.exists(D+'/grounds.json') else {}; big=[g['ground'] for g in big.get('pieces',())] if big.get('version')==V['id'] else []; lack=lambda c:c['inside']+c['cut off']+c['nothing']
    all_=sum((T[w] for w in T),collections.Counter()); print(NAME); print(f'{sum(all_.values()):.0f} homes; with a way on foot from their own floor to the start: {all_["own floor"]:.0f}')
    for w in T: print(f'  {w} the start: {sum(T[w].values()):.0f} homes;',', '.join(f'{k} {T[w][k]:.0f}' for k in KINDS))
    for o,c in by.items(): print(f'  {o}: {sum(c.values()):.0f} homes;',', '.join(f'{k} {c[k]:.0f}' for k in KINDS))
    on=sum(G[g] for g in big); print(f'of the {sum(G.values()):.0f} homes that are cut off, {on:.0f} lie on the {len(big)} largest grounds of grounds.py, {sum(G.values())-on:.0f} on {sum(g not in big for g in G)} smaller ones')
    top=sorted(B.items(),key=lambda t:-lack(t[1]))[:most]; print(f'the {most} buildings with most homes without a way:')
    for b,c in top: print(f'  {b:14s} at {at[b]}: {lack(c):.0f} of {sum(c.values()):.0f};',', '.join(f'{k} {c[k]:.0f}' for k in KINDS[1:]))
    r=lambda c:{k:round(c[k]) for k in KINDS}
    with open(D+'/homeways.json','w') as h: json.dump(dict(version=V['id'],below=r(T['below']),above=r(T['above']),owner={o:r(c) for o,c in by.items()},cutoff=dict(large=round(on),small=round(sum(G.values())-on)),buildings=[dict(building=b,at=at[b],**r(c)) for b,c in top]),h)
