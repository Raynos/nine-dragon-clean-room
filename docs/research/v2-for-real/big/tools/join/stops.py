"""What stops him, and whose is it?   python stops.py [try]      (after floors.py, homeways.py and islands.py)
Two lists for the lock. First every place of the missions he doesn't reach, with the first thing on the way there that stops him. Then the closed homes, sorted by the one link that would open most of them.
The way to a closed ground is the one islands.py picks: the shortest links that join everything. A house opens with one storey on joined ground, so a house with closed ground at its wall opens with that ground's links; one with no ground at all needs a landing of its own. A big tower is one house.
A link counts first for the homes that open if nothing else is built, and then for those that still need another link behind it.
What stops him is a thing if one stands across the gap, else it is missing floor. Writes stops.json.
A third list: the places narrower than 0.9 m (wide.py), sorted by the ground and the homes behind each, and the same by kind of drawing, because one mend may help fifty places. "try" makes a chain of two grounds with houses on both."""
import collections, json, math, os, re, sys
import numpy as np
def credit(houses,via):
    """houses: [(homes, [closed grounds at its wall])]; via: {ground: the closed ground it hangs on, or None}. {ground: [homes its own link opens by itself, homes that hang on it in all]} and the homes with none"""
    def chain(g):
        o=[]
        while g is not None: o.append(g); g=via[g]
        return o
    C=collections.defaultdict(lambda:[0.,0.]); bare=0.
    for n,l in houses:
        l=[chain(g) for g in l if g in via]
        if not l: bare+=n; continue
        c=min(l,key=lambda c:(len(c),c)); [C[g].__setitem__(1,C[g][1]+n) for g in c]
        if len(c)==1: C[c[0]][0]+=n
    return dict(C),bare
if __name__=='__main__' and sys.argv[1:]==['try']:
    got=credit([(10,[1]),(5,[2]),(3,[2,1]),(4,[]),(7,[9])],{1:None,2:1}); ok=got==({1:[13.,18.],2:[0.,5.]},11.); print(got,'as it should' if ok else 'WRONG'); sys.exit(not ok)
if __name__=='__main__':
    from shapes import *; import homeways as H, struct
    J=lambda n:json.load(open(D+'/'+n+'.json')); F,W,I,HW=J('floors'),J('walked'),J('islands'),J('homeways'); assert {q['version'] for q in (F,W,I,HW)}=={V['id']},'the lists are of another join'; P,_,_=load(); own={q['id']:q['own'] for q in P}
    def who(i):
        while i and i not in own: i=i.rpartition('.')[0]
        return own.get(i,'skeleton')
    BX=[(b,q['id']) for q in P for b in boxes(q,.5 if q['id'].endswith('rail') else 1.)]; X=np.array([b[:7] for b,_ in BX]); R=np.load(A+'/prims.npy',mmap_mode='r'); Q=np.array(R[:,:9]); thin=np.flatnonzero((Q[:,0]<=1)&(np.minimum(Q[:,4],Q[:,6])<.25)&(np.array(R[:,15])!=22)); Q=Q[thin]; DR=json.load(open(A+'/drawn.json'))
    def across(a,b):
        """the pieces that stand between two places to stand, knee to head"""
        f=max(a[1],b[1]); out=[]; T_=np.linspace(0,1,9)
        for M,names in ((X,None),(np.c_[Q[:,1],Q[:,3],Q[:,4],Q[:,6],np.arctan2(Q[:,8],Q[:,7]),Q[:,2]-Q[:,5],Q[:,2]+Q[:,5]],thin)):
            m=np.flatnonzero((abs(M[:,0]-(a[0]+b[0])/2)<M[:,2]+M[:,3]+2)&(abs(M[:,1]-(a[2]+b[2])/2)<M[:,2]+M[:,3]+2)&(M[:,5]<f+1.9)&(M[:,6]>f+.5))
            for t in T_:
                p=(a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t); u,v=p[0]-M[m,0],p[1]-M[m,1]; c,s=np.cos(M[m,4]),np.sin(M[m,4])
                for i in m[(abs(u*c-v*s)<M[m,2]+.05)&(abs(u*s+v*c)<M[m,3]+.05)]:
                    k=BX[i][1] if names is None else 'something painted by '+((DR['own'][names[i]-DR['first']] or 'nobody') if DR['first']<=names[i]<DR['first']+len(DR['own']) else 'nobody')
                    if k not in out: out.append(k)
        return ([k for k in out if not k.startswith('something')] or out)[:2]
    L={q['ground']:q for q in I['islands']}; NW={q['ground']:q['pinch'] for q in json.load(open(D+'/narrow.json'))['pieces'] if q['pinch']} if os.path.exists(D+'/narrow.json') else {}
    MM=np.c_[Q[:,1],Q[:,3],Q[:,4],Q[:,6],np.arctan2(Q[:,8],Q[:,7]),Q[:,2]-Q[:,5],Q[:,2]+Q[:,5]]
    def near(p,w):
        """the pieces that leave a way only this wide at this point: what stands within half its width of the middle. If none does, the painted things; if none of these, it lies between edges"""
        for M,names in ((X,None),(MM,thin)):
            u,v=p[0]-M[:,0],p[2]-M[:,1]; c,s=np.cos(M[:,4]),np.sin(M[:,4]); r=np.hypot(np.maximum(abs(u*c-v*s)-M[:,2],0),np.maximum(abs(u*s+v*c)-M[:,3],0)); r[(M[:,5]>p[1]+1.9)|(M[:,6]<p[1]+.5)|(r>w/2+.12)]=9; k=[]
            for i in np.argsort(r)[:40]:
                n=BX[i][1] if names is None else 'something painted by '+((DR['own'][names[i]-DR['first']] or 'nobody') if DR['first']<=names[i]<DR['first']+len(DR['own']) else 'nobody')
                if r[i]<9 and n not in k: k.append(n)
            if k: return k[:2]
        return []
    def floor_at(p):
        """the piece he stands on there"""
        u,v=p[0]-X[:,0],p[2]-X[:,1]; c,s=np.cos(X[:,4]),np.sin(X[:,4]); m=np.flatnonzero((abs(u*c-v*s)<X[:,2]+.3)&(abs(u*s+v*c)<X[:,3]+.3)&(abs(X[:,6]-p[1])<.6)); return BX[m[np.argmin(abs(X[m,6]-p[1]))]][1] if len(m) else 'rock'
    def tell(q):
        """one link in words: where it stops, by what"""
        if q['ground'] in NW and q['via'] is None:      # there is floor all the way, but not wide enough
            n=NW[q['ground']]; p=n['at']; k=near(p,n['width']); return dict(at=p,to=q['at'],along=0.,up=0.,by=k[:2],width=n['width'],piece=k[0] if k else q['own'],owner=who(k[0]) if k else q['owner'],floors=[q['to'],q['own']])
        a,b=q['there'],q['at']; t=across(a,b) if q['level']<=2.5 and abs(q['up'])<=2.5 else []; return dict(at=a,to=b,along=q['level'],up=q['up'],by=t,piece=t[0] if t else q['own'],owner=who(t[0]) if t and not t[0].startswith('something') else t[0].split()[-1] if t else q['owner'],floors=[q['to'],q['own']])
    places=[]; PW={p['place']:p for p in I['places']}
    for p in F['places']:
        if p['how']=='reached': continue
        r=dict(place=p['place'],missions=p['missions'],how=p['how']); w=PW.get(p['place'])
        if w and w['links']: r.update(tell(L[w['links'][0]]),links=len(w['links']))
        places.append(r)
    raw=open(D+'/walk-out.bin','rb').read(); n,_=struct.unpack('ii',raw[:8]); col=np.frombuffer(raw,np.int32,n,8).astype(int); K=np.frombuffer(raw,np.int32,n,8+8*n); f=H.field(np.stack([(col%1000)*.5-249.75,np.frombuffer(raw,np.float32,n,8+4*n).astype(float),(col//1000)*.5-249.75],1),K); home=collections.Counter(q['ground'] for q in W['floors'] if q['how']=='reached' and q['ground'] is not None).most_common(1)[0][0]
    S=[q for q in P if q['kind']=='shell' and not H.TOWERS.match(q['id'])]; TW=collections.defaultdict(list); [TW[H.TOWERS.match(q['id'])[1]].append(q) for q in P if q['kind']=='shell' and H.TOWERS.match(q['id'])]; at={q['house']:q for q in HW['all_shut']}; rows=[]; bare=[]
    for l in [*([S[i] for i in st] for st in H.houses(P,S)),*TW.values()]:
        v=sum(sum(H.count(q)) for q in l)
        if not v: continue
        g={int(k) for q in l for k in H.beside(q,*f)[1]}
        if home in g: continue
        low=min(l,key=lambda q:q['c'][1]); t=H.TOWERS.match(low['id']); rows.append((v,sorted(g))); 
        if not any(k in L for k in g):
            b=HW['big'].get(t[1]) if t else None; h=at.get(low['id'],{}); a,z=(b[3],b[2]) if b else (h.get('near'),h.get('at')); bare.append(dict(homes=round(v),behind=round(v),at=a,to=z,along=round(math.hypot(z[0]-a[0],z[2]-a[2]),1) if a else None,up=round(z[1]-a[1],1) if a else None,by=[],piece=t[1]+', its door' if t else low['id'],owner=low['own']))
    C,none=credit(rows,{k:q['via'] for k,q in L.items()}); links=[dict(homes=round(a),behind=round(b),**tell(L[g])) for g,(a,b) in C.items()]+bare; links.sort(key=lambda q:(-q['homes'],-q['behind'])); shut=sum(v for v,_ in rows)
    NA=json.load(open(D+'/narrow.json'))['pieces'] if os.path.exists(D+'/narrow.json') else []; by={}; HM=collections.Counter()
    for v,g in rows:
        m=[k for k in g if k in NW]
        if m and not any(k in L and k not in NW and L[k]['via'] is None and L[k]['level']<1 for k in g): HM[min(m)]+=v
    for q in NA:
        if not q['pinch']: continue
        p=q['pinch']; k=next((k for k in by if math.dist(k,p['at'])<1.5),tuple(p['at'])); r=by.setdefault(k,dict(at=p['at'],width=p['width'],metres=p['metres'],area=0.,homes=0.,grounds=0)); r['area']+=q['area']; r['homes']+=HM[q['ground']]; r['grounds']+=1; r['width']=min(r['width'],p['width'])
    fam=lambda i:re.sub(r'-?\d+','N',i)
    for r in by.values(): b=near(r['at'],r['width']); f_=floor_at(r['at']); r.update(by=b,floor=f_,owner=who(b[0]) if b and not b[0].startswith('something') else b[0].split()[-1] if b else who(f_),kind=(fam(b[0]) if b else 'edge')+' / '+fam(f_))
    narrow=sorted(by.values(),key=lambda r:-(r['area']+45*r['homes'])); KD=collections.defaultdict(list); [KD[r['owner'],r['kind']].append(r) for r in narrow]; kinds=sorted((dict(owner=o,kind=k,places=len(l),area=sum(r['area'] for r in l),homes=round(sum(r['homes'] for r in l)),width=[min(r['width'] for r in l),max(r['width'] for r in l)],example=l[0]['at'],by=l[0]['by'],floor=l[0]['floor']) for (o,k),l in KD.items()),key=lambda q:-(q['area']+45*q['homes']))
    with open(D+'/stops.json','w') as h: json.dump(dict(version=V['id'],narrow=narrow,kinds=kinds,places=places,links=links,shut=round(shut),landing=round(none)),h)
    gap=lambda q:'' if q.get('along') is None else f"at {[round(v,1) for v in q['at']]}: "+(f"only {q['width']} m wide"+(f" beside {' and '.join(q['by'])}" if q['by'] else ', between edges') if 'width' in q else f"{' and '.join(q['by'])} in the way" if q['by'] else f"no floor for {q['along']} m along, {q['up']:+} m up, to {q['piece']}")
    print(NAME); print(f"{len(narrow)} places narrower than 0.9 m with ground behind them, in {len(kinds)} kinds. By kind:")
    for r in kinds[:25]: print(f"  [{r['owner']}] {r['kind']}: {r['places']} places, {r['width'][0]} to {r['width'][1]} m; behind them {r['area']:.0f} m2, {r['homes']} homes; first at {[round(v,1) for v in r['example']]}, {' and '.join(r['by']) or 'edges'} on {r['floor']}")
    print('and one by one:')
    for r in narrow[:25]: print(f"  {r['width']} m at {[round(v,1) for v in r['at']]} [{r['owner']}] {' and '.join(r['by']) or 'between edges'} on {r['floor']}: {r['area']:.0f} m2, {r['homes']:.0f} homes")
    print(f"{len(places)} mission places he does not reach, and what stops him first")
    for r in places: print(f"  {r['place']} (M{r['missions'].replace(' ',', ')}): {r['how']}"+(f"; [{r['owner']}] {gap(r)}; {r['links']} link{'s' if r['links']>1 else ''} in all" if 'along' in r else ''))
    print(f"{shut:.0f} homes are closed; {none:.0f} of them have no closed ground at the wall either and need a landing or a door. The links that open most:")
    for r in links[:40]: print(f"  {r['homes']:5d} homes, {r['behind']:5d} with what lies behind  [{r['owner']}] {r['piece']} {gap(r)}")
