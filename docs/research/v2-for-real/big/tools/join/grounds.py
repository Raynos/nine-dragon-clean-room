"""The largest pieces of ground he can't reach, and how near they come.   python grounds.py [try] [most=15]      (after walk.py)
islands.py picks the links that join everything, counted in floors. This one is simpler and comes first in every join's report: each separate piece of ground by its area, its lowest and highest point, the place nearest to it that he does reach, and how far that is.
"Level" is the nearest pair where a street could lead over: a metre up counts like 20 m along. "Any" is the nearest pair however steep, 0.5 m along and 1 m up for instance, where a stair or a missing step is likely the cure.
Only pieces with a walkable floor on them; roofs and bare rock without one are counted in the last line. Writes grounds.json. "try" makes a street, one 6 m beside it, one 12 m above it, and a bare rock."""
import collections, json, os, struct, sys
import numpy as np
from scipy.spatial import cKDTree
def grounds(X,K,home,most=15,floors=None):
    """X: places to stand, half a metre apart; K: which piece of ground each belongs to; floors: {piece: [floor ids]}, only these are listed"""
    m=K==home; H=X[m]; T={w:cKDTree(H*[1,w,1]) for w in (20,1)}; size=np.bincount(K)*.25; out=[]; o=np.argsort(K,kind='stable'); at=np.searchsorted(K[o],np.arange(len(size)+1))
    for k in np.argsort(-size):
        if k==home or size[k]==0 or floors is not None and k not in floors: continue
        q=X[o[at[k]:at[k+1]]]; r=dict(ground=int(k),area=float(size[k]),low=float(q[:,1].min()),high=float(q[:,1].max()))
        for w,name in ((20,'level'),(1,'any')):
            d,i=T[w].query(q*[1,w,1]); j=int(d.argmin()); a,b=H[i[j]],q[j]; r[name]=dict(here=a.round(1).tolist(),there=b.round(1).tolist(),along=round(float(np.hypot(b[0]-a[0],b[2]-a[2])),1),up=round(float(b[1]-a[1]),1))
        out.append(r)
        if len(out)==most: break
    return out,float(size[home]),size
if __name__=='__main__':
    most=next((int(a[5:]) for a in sys.argv[1:] if a.startswith('most=')),15)
    if 'try' in sys.argv[1:]:
        f=lambda x0,x1,y:[(x,y,z) for x in np.arange(x0,x1,.5) for z in np.arange(0,10,.5)]; S=[f(0,20,0.),f(25.5,65,0.),f(0,15,12.),f(100,200,3.)]; X=np.array(sum(S,[])); K=np.repeat([0,1,2,3],[len(s) for s in S]); G,h,_=grounds(X,K,0,floors={1:['a'],2:['b']})
        ok=[g['ground'] for g in G]==[1,2] and h==200 and G[0]['level']['along']==6 and G[0]['level']['up']==0 and G[1]['any']['up']==12 and G[1]['any']['along']==0; print([(g['ground'],g['area'],g['level']['along'],g['level']['up'],g['any']['up']) for g in G],'as it should' if ok else 'WRONG'); sys.exit(not ok)
    from shapes import *
    F=json.load(open(D+'/walked.json')); assert F['version']==V['id'],'walk.py is of another join'
    who=lambda i:'under' if i.startswith('d.') else 'upper' if i.startswith('u.') else 'stairs' if i.startswith('rise') else 'skeleton'
    raw=open(D+'/walk-out.bin','rb').read(); n,_=struct.unpack('ii',raw[:8]); col=np.frombuffer(raw,np.int32,n,8).astype(int); Y=np.frombuffer(raw,np.float32,n,8+4*n).astype(float); K=np.frombuffer(raw,np.int32,n,8+8*n); X=np.stack([(col%1000)*.5-249.75,Y,(col//1000)*.5-249.75],1)
    fl=collections.defaultdict(list); [fl[q['ground']].append(q['id']) for q in F['floors'] if q['ground'] is not None]; home=collections.Counter(q['ground'] for q in F['floors'] if q['how']=='reached' and q['ground'] is not None).most_common(1)[0][0]
    G,area,size=grounds(X,K,home,most,fl); bare=[k for k in np.flatnonzero(size) if k!=home and k not in fl]
    for g in G: c=collections.Counter(who(i) for i in fl[g['ground']]); g.update(floors=len(fl[g['ground']]),owner=c.most_common(1)[0][0],example=fl[g['ground']][0])
    st=F.get('steep') or {}; how=f"rock up to {st['degrees']} degrees, single steps up to {st['step']:.1f} m" if st else 'steep rock NOT closed'; rest=sum(k!=home for k in fl)-len(G)
    print(NAME); print(f'Walker: {how}. He reaches {area:.0f} m2. The largest pieces with floors that he does not:')
    for g in G: a,b=g['level'],g['any']; print(f"  {g['area']:7.0f} m2, {g['low']:.0f} to {g['high']:.0f} m, {g['floors']} floors, {g['owner']}, like {g['example']}: level from {a['here']} to {a['there']}, {a['along']} m along, {a['up']:+} up; any: {b['here']} to {b['there']}, {b['along']} along, {b['up']:+} up")
    print(f'{rest} smaller pieces with floors on them; {len(bare)} without any, {size[bare].sum():.0f} m2, are roofs, bare rock and the like')
    with open(D+'/grounds.json','w') as f: json.dump(dict(version=V['id'],walker=how,reached=area,pieces=G,smaller=rest,bare=[len(bare),float(size[bare].sum())]),f)
