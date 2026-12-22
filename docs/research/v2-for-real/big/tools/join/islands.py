"""What is still cut off, and which links would join it all.   python islands.py [try]      (after walk.py)
An island is one connected piece of ground with streets or places of the missions on it (floors.py) that he does not reach from the start square.
Out of all gaps between islands this picks the shortest set that joins everything to the start: a tree, so nothing is asked for twice. Each link says how far, how high, between what, and how many floors hang on it.
Then, for every place of the missions that is cut off, the links on its way to the start, nearest the start first.
Gaps are measured between places to stand, level and up apart: 3 m level and 0 up wants a bridge, 0 level and 4 up a flight. Good to about half a metre. Which island a gap of over 5 m leads to is chosen on a coarse grid, so another one may be a little nearer.
A link is only the shortest gap. Where a stair fits better a few metres further on, take that place.
Writes islands.json. "try" makes a home, two islands behind each other, a pair that are each other's nearest, and one far away."""
import collections, json, re, struct, sys
from shapes import *
from floors import kind, PLACES
from scipy.spatial import cKDTree
UP=1.5      # a metre up counts this much against a metre along: a stair needs 1.4 to 1.7 m of run for each metre
RINGS=(1.6,2.6,4.2,7.,12.,20.,34.,60.,120.,400.)
def links(xyz,K,home):
    """the shortest tree over all islands, seen from home: {island: what it hangs on, how far, the point there, the point here}"""
    s=np.array([1,UP,1]); ids=np.unique(K); k=np.searchsorted(ids,K); up=list(range(len(ids))); E=[]
    def root(i):
        while up[i]!=i: up[i]=up[up[i]]; i=up[i]
        return i
    for r in RINGS:                                         # near gaps first, on all points; for the far ones a coarse grid finds which islands, and the gap is measured again below
        rt=np.array([root(i) for i in range(len(ids))]); g=rt[k]
        if len(set(rt.tolist()))==1: break
        pick=np.arange(len(xyz))
        if r>5: _,pick=np.unique(np.concatenate([g[:,None],np.floor(xyz*s/(r/6)).astype(int)],1),axis=0,return_index=True)
        big=np.bincount(g,minlength=len(ids)).argmax(); small=pick[g[pick]!=big]; Q=cKDTree(xyz[small]*s).sparse_distance_matrix(cKDTree(xyz[pick]*s),r*(1.35 if r>5 else 1),output_type='coo_matrix'); a,b,d=small[Q.row],pick[Q.col],Q.data; m=g[a]!=g[b]; a,b,d=a[m],b[m],d[m]
        for j in np.argsort(d,kind='stable'):
            x,y=root(k[a[j]]),root(k[b[j]])
            if x!=y: up[x]=y; E.append((float(d[j]),k[a[j]],xyz[a[j]],k[b[j]],xyz[b[j]]))
    o=np.argsort(k,kind='stable'); lo=np.searchsorted(k[o],np.arange(len(ids))); hi=np.searchsorted(k[o],np.arange(len(ids)),side='right'); N=collections.defaultdict(list)
    for d,i,p,j,q in E:
        if d>4.2:
            A_,B_=xyz[o[lo[i]:hi[i]]],xyz[o[lo[j]:hi[j]]]; swap=len(A_)>len(B_)
            if swap: A_,B_=B_,A_
            u,v=(A_*s).min(0)-d,(A_*s).max(0)+d; B_=B_[((B_*s>=u)&(B_*s<=v)).all(1)]; dd,jj=cKDTree(B_*s).query(A_*s); m=int(dd.argmin()); d,p,q=float(dd[m]),A_[m],B_[jj[m]]
            if swap: p,q=q,p
        i,j,p,q=int(ids[i]),int(ids[j]),p.tolist(),q.tolist(); N[i].append((j,d,p,q)); N[j].append((i,d,q,p))
    par={}; todo=[home]; seen={home}
    while todo:
        i=todo.pop()
        for j,d,p,q in N[i]:
            if j not in seen: seen.add(j); todo.append(j); par[j]=dict(to=i,gap=d,there=p,here=q)
    return par
def way(k,par):
    o=[]
    while k in par: o.append(k); k=par[k]['to']
    return o[::-1]
if __name__=='__main__':
    if 'try' in sys.argv[1:]:
        g=lambda x0,y,n:[[x0+i*.5,y,j*.5] for i in range(n) for j in range(n)]; L=[g(0,0,20),g(12,0,8),g(18,3,8),g(18,4.2,8),g(100,50,8)]; par=links(np.array(sum(L,[]),float),np.repeat([7,1,2,3,4],[len(l) for l in L]),7)
        got={k:(v['to'],round(v['gap'],1)) for k,v in par.items()}; good=len(got)==4 and got[1]==(7,2.5) and got[2]==(1,5.1) and got[3]==(2,1.8) and got[4] in ((3,104.2),(2,105.5)) and way(4,par)[:2]==[1,2]; print(got,'as it should' if good else 'WRONG: 1 hangs on the start (7) by 2.5, 2 on 1 by 5.1, 3 on 2 by 1.8, 4 on 3 by 104.2 or on 2 by 105.5'); sys.exit(not good)
    P,_,_=load(); WK=json.load(open(D+'/walked.json')); assert WK['version']==V['id'],'walk.py is of another join'; own={q['id']:q['own'] for q in P}
    raw=open(D+'/walk-out.bin','rb').read(); n,nc=struct.unpack('ii',raw[:8]); col=np.frombuffer(raw,np.int32,n,8); Y=np.frombuffer(raw,np.float32,n,8+4*n); K=np.frombuffer(raw,np.int32,n,8+8*n)
    def who(i):
        while i and i not in own: i=i.rpartition('.')[0]
        return own.get(i,'skeleton')
    F=WK['floors']; home=collections.Counter(q['ground'] for q in F if q['how']=='reached' and q['ground'] is not None).most_common(1)[0][0]
    place=lambda q:any(r and re.search(r,q['id']) and lo<=q['at'][1]<=hi for _,_,r,lo,hi in PLACES); I=collections.defaultdict(list); [I[q['ground']].append(q) for q in F if q['how']=='cut off']; I={k:l for k,l in I.items() if any(kind(q['id'])=='street' or place(q) for q in l)}
    k_=np.isin(K,[home,*I]); col,Y,K=col[k_],Y[k_],K[k_]; xyz=np.stack([(col%1000)*.5-250,Y,(col//1000)*.5-250],1).astype(float); par=links(xyz,K,home); G=collections.defaultdict(list); [G[q['ground']].append(q) for q in F]
    near=lambda p,k:min(G[k],key=lambda q:sum((a-b)**2 for a,b in zip(q['at'],p)))['id']
    hang=collections.Counter()
    for k in I:
        for j in way(k,par): hang[j]+=len(I[k])
    out={}
    for k,v in par.items():
        a,b=v['here'],v['there']; i,j=near(a,k),near(b,v['to']); out[k]=dict(ground=k,owner=who(i),other=who(j),floors=len(I[k]),brings=hang[k],own=i,at=[round(x,1) for x in a],to=j,there=[round(x,1) for x in b],level=round(math.hypot(a[0]-b[0],a[2]-b[2]),1),up=round(b[1]-a[1],1),via=None if v['to']==home else v['to'])
    L=sorted(out.values(),key=lambda q:-q['brings']); say=lambda q:f"{q['own']} at {[round(v) for v in q['at']]} to {q['to']}: {q['level']} m along, {q['up']:+.1f} m up"; PW=[]
    for n_,m,r,lo,hi in PLACES:
        l=[q for q in F if r and re.search(r,q['id']) and lo<=q['at'][1]<=hi]
        if not l or any(q['how']=='reached' for q in l): continue
        g=[q['ground'] for q in l if q['ground'] in par]
        if g: k=min(g,key=lambda k:(sum(par[j]['gap'] for j in way(k,par)),k)); PW.append(dict(place=n_,missions=m,links=way(k,par)))
    PW.sort(key=lambda p:(len(p['links']),sum(par[j]['gap'] for j in p['links'])))
    with open(D+'/islands.json','w') as f: json.dump(dict(version=V['id'],islands=L,places=PW),f)
    c=collections.Counter(q['how'] for q in F); print(NAME); print(f"{c['reached']} of {len(F)} floors reached; {len(out)} islands with streets or mission places, {sum(q['floors'] for q in L)} floors on them. {len(L)} links would join them all:",', '.join(f"{sum(lo<=par[q['ground']]['gap']<hi for q in L)} {t}" for lo,hi,t in ((0,2,'under 2 m'),(2,5,'2 to 5 m'),(5,12,'5 to 12 m'),(12,1e9,'longer'))))
    print('\nThe links that bring most:')
    for q in L[:60]: print(f"  {q['brings']:5d} floors  {say(q)}   [{q['owner']}, {q['other']}]")
    print('\nCut-off places of the missions, and the links on their way, nearest the start first:')
    for p in PW: print(f"  {p['place']} (M{p['missions'].replace(' ',', ')}): {len(p['links'])} links"); [print('      ',say(out[k])) for k in p['links']]
