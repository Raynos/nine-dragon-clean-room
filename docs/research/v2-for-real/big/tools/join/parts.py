"""Cut the joined city into collapse tests without cutting through anything.   python parts.py [most pieces in a test, 2500]
An island is every piece that is joined to another by its list of supports, down to the rock and up to the roof. No island is ever split.
A test counts the islands it was made for, and also takes in, whole, every small island that touches one of them (0.12 m): those stand there as neighbours, and are counted in a test of their own.
So each piece is counted once, with all that carries it and all that rests on it. What stays outside: two islands that share nothing but rock are judged apart, so nobody adds up what they do to the same rock.
Writes tests.json: name, count (the ids it answers for), beside (the ids of the neighbours), seams (joints between two owners inside it)."""
import collections, json, sys
from shapes import *
P,_,_=load(); ID={q['id']:q for q in P}; MOST=int(sys.argv[1]) if len(sys.argv)>1 else 2500; BIG=1000
par={i:i for i in ID}
def root(i):
    while par[i]!=i: par[i]=par[par[i]]; i=par[i]
    return i
for q in P:
    for o in q['on']:
        if o in ID: par[root(q['id'])]=root(o)
    if q.get('raw') is not None: par[root(q['id'])]=root(next(p['id'] for p in P if p['g']==q['g'] and p.get('raw') is not None))      # one prototype building stands in for all of these
isl=collections.defaultdict(list); [isl[root(i)].append(i) for i in ID]
# which islands touch
B=[]; who=[]
for q in P:
    for b in boxes(q): B.append(b); who.append(root(q['id']))
N=Near(B); touch=collections.defaultdict(set)
for i,b in enumerate(B):
    for j in N.of(b,.12):
        if j>i and who[j]!=who[i] and who[j] not in touch[who[i]] and depth(b,B[j])>-.12: touch[who[i]].add(who[j]); touch[who[j]].add(who[i])
mid={r:np.mean([ID[i]['c'] for i in l],0) for r,l in isl.items()}
# the big ones each alone; the rest in bundles, neighbours first, walked in 60 m squares so that a bundle is one corner of the city
tests=[]; big=sorted((r for r in isl if len(isl[r])>=BIG),key=lambda r:-len(isl[r])); left=set(isl)-set(big)
for r in big: tests.append([r])
order=sorted(left,key=lambda r:(*(int((v+250)//s) for v,s in zip((mid[r][0],mid[r][2],mid[r][1]),(125,125,60))),r)); done=set()
cur=[]; n=0
for s in order:
    if s in done: continue
    st=[s]; done.add(s)
    while st:
        r=st.pop(0)
        if n+len(isl[r])>MOST and cur: tests.append(cur); cur=[]; n=0
        cur.append(r); n+=len(isl[r])
        for t in sorted(touch[r]):
            if t in left and t not in done: done.add(t); st.append(t)
if cur: tests.append(cur)
out=[]
for k,T in enumerate(tests):
    S=set(T); near={t for r in T for t in touch[r]}-S; nb={t for t in near if len(isl[t])<BIG}; far=[t for t in near if len(isl[t])>=BIG]
    c=[i for r in T for i in isl[r]]; g=collections.Counter(ID[i]['g'].split('.')[0] if ID[i]['g'][:2] not in('u.','d.') else '.'.join(ID[i]['g'].split('.')[:2]).rstrip('0123456789') for i in c)
    m=np.array([ID[i]['c'] for i in c]); seams=[(i,o) for i in c for o in ID[i]['on'] if o in ID and ID[o]['own']!=ID[i]['own']]
    out.append(dict(name=f'{k:02d} '+' '.join(x for x,_ in g.most_common(3)),count=c,beside=[i for t in nb for i in isl[t]],seams=seams,left_out=[isl[t][0] for t in far]))
    print(f"{out[-1]['name']:44.44s} counts {len(c):5d} in {len(T):4d} islands, beside it {len(out[-1]['beside']):5d}, joints between owners {len(seams):3d}, x {m[:,0].min():.0f} to {m[:,0].max():.0f}, y {m[:,1].min():.0f} to {m[:,1].max():.0f}, z {m[:,2].min():.0f} to {m[:,2].max():.0f}"+(f'; touches a big island that is not in it: {len(far)}' if far else ''))
c=collections.Counter(i for t in out for i in t['count']); assert set(c)==set(ID) and max(c.values())==1; own={(i,o) for t in out for i,o in t['seams']}; assert own=={(q['id'],o) for q in P for o in q['on'] if o in ID and ID[o]['own']!=q['own']}
with open(D+'/tests.json','w') as f: json.dump(dict(version=V['id'],tests=out),f)
print(f"{NAME}: {len(P)} pieces in {len(isl)} islands, {len(out)} tests; every piece counted once, and all {len(own)} joints between owners are inside a test")
