"""The missing links that open the most streets.   JOIN_DIR=... CITY=city-XXXX.json OUTL=streets python missing.py [most=20] [try]      (after islands.py, homeways.py, plans.py)
islands.py knows the shortest gap from every piece of ground to the next one, all the way to the start. This goes through that tree and always takes next what opens most for each link that has to be built: a street behind two gaps counts half as much as one behind a single gap.
Streets are those of plans.py that are rows of floors with a front on them; stairs and strips along a single wall don't count. Homes are counted as for the lock (homeways.py): only as high as he can climb. A house that two grounds touch counts once.
Two lists, below and above the start, `most` links each. For each link: place on the ground he will have by then, the place across, metres along and up, what fits (a passage or a wall to take out, a bridge, a stair), streets, homes and mission places gained, the pieces on both sides and their owners, and "after", the link that has to come first.
Then the same gaps by kind: one rule in the drawing repeats itself at every storey and every row, so one change there mends all of its gaps. A kind is a pair of names with their numbers taken out, the owner's group of pieces kept: how many gaps, their usual size, the streets and homes right behind them, and the largest three. All of a kind closed opens only what the links before them reach too.
Writes missing.json. "try": a small street that hides a large one, and a middle one beside the start."""
import collections, json, math, os, sys
ARG=sys.argv[1:]; sys.argv=sys.argv[:1]
def order(par,gain,most,side=None):
    """par: {ground: the ground nearer the start, None for the start}; gain(grounds): what opening these brings. The links in the order to build them, each with what it opens. side: only packages whose last ground is in it"""
    done=set(); out=[]
    while len(out)<most:
        best=None
        for k in par:
            if k in done or side is not None and k not in side: continue
            way=[]; i=k
            while i is not None and i not in done: way.append(i); i=par.get(i)
            g=gain(done|set(way))-gain(done); r=(g/len(way),-len(way))
            if g>0 and (best is None or r>best[0]): best=(r,way[::-1])
        if not best: break
        for i in best[1]: out.append((i,gain(done|{i})-gain(done))); done.add(i)
    return out
def fits(along,up):
    if abs(up)<=.5: return 'a passage, or a wall or rail to take out' if along<1.6 else 'a bridge or a floor'
    return 'a step or a short stair' if abs(up)<3 else 'a stair' if abs(up)<16 else 'a long stair, or a lift with its emergency stair'
if ARG==['try']:
    n={1:1,2:30,3:12,4:0}; got=[k for k,_ in order({1:None,2:1,3:None,4:2},lambda s:sum(n[k] for k in s),9)]; ok=got==[1,2,3] and fits(.5,0)[:9]=='a passage' and fits(4,.2)[:8]=='a bridge' and fits(1,-9)=='a stair'; print(got,'as it should' if ok else 'WRONG: 1 and 2 bring 31 with two links, 3 brings 12 with one, 4 nothing'); sys.exit(not ok)
if __name__=='__main__':
    import glob, struct
    import numpy as np
    from scipy.spatial import cKDTree
    from shapes import *
    import homeways as HW
    most=next((int(a[5:]) for a in ARG if a.startswith('most=')),20); P,_,_=load(); I=json.load(open(D+'/islands.json')); WK=json.load(open(D+'/walked.json')); assert I['version']==WK['version']==V['id'],'islands.py is of another join'
    raw=open(D+'/walk-out.bin','rb').read(); n,_=struct.unpack('ii',raw[:8]); col=np.frombuffer(raw,np.int32,n,8).astype(int); Y=np.frombuffer(raw,np.float32,n,8+4*n).astype(float); K=np.frombuffer(raw,np.int32,n,8+8*n); X=np.stack([(col%1000)*.5-249.75,Y,(col//1000)*.5-249.75],1); T=cKDTree(X); f=HW.field(X,K)
    home=collections.Counter(q['ground'] for q in WK['floors'] if q['how']=='reached' and q['ground'] is not None).most_common(1)[0][0]; L={q['ground']:q for q in I['islands']}; par={k:q['via'] for k,q in L.items()}
    streets=collections.Counter(); low={}      # the ground that most of a street's points lie on
    for p in glob.glob(os.environ['OUTL']+'/street-*.json'):
        J=json.load(open(p)); assert J['city']==V['id'],f'{p} is of another join'
        for q in J['plans']:
            if q['street'].startswith('along ') or q.get('stair'): continue      # ground along one wall, and flights: no street of their own in this count
            c=collections.Counter()
            for a,b in zip(q['way'],q['way'][1:]):
                for t in (.2,.5,.8):
                    m=[a['at'][i]+(b['at'][i]-a['at'][i])*t for i in (0,1,2)]; m[1]-=250; c.update(set(K[j] for j in T.query_ball_point(m,.8)))
            c={k:v for k,v in c.items() if k==home or k in L}
            if c and max(c,key=lambda k:c[k])!=home: streets[max(c,key=lambda k:c[k])]+=1
    H=[]      # houses: per house its homes and the highest place of each ground at its walls
    S=[q for q in P if q['kind']=='shell' and not HW.TOWERS.match(q['id'])]
    for l in ([S[i] for i in st] for st in HW.houses(P,S)):
        s=[t for q in l for t in HW.storeys(q)]
        if not s: continue
        o={k:y for k,y in HW.tops(l,f).items() if k==home or k in L}
        if o: H.append((s,o))
    by=collections.defaultdict(list); [by[k].append(i) for i,(_,o) in enumerate(H) for k in o if k!=home]
    def homes(done):
        t=0
        for i in {i for k in done for i in by[k]}: s,o=H[i]; a=HW.climbed(s,o.get(home)); t+=HW.climbed(s,max(y for k,y in o.items() if k==home or k in done))-a
        return t
    where={p['place']:p['links'] for p in I['places']}; level=collections.defaultdict(list); [level[q['ground']].append(q['at'][1]) for q in WK['floors'] if q['ground'] in L]; mid={k:float(np.median(level[k])) for k in L}; out={}
    for name,side in (('under',{k for k in L if mid[k]<0}),('upper',{k for k in L if mid[k]>=0})):
        o=order(par,lambda s:sum(streets[k] for k in s),most,side)[:most]; done=set(); rows=[]; no={k:i+1 for i,(k,_) in enumerate(o)}
        for k,g in o:
            q=L[k]; h=homes(done|{k})-homes(done); done.add(k); rows.append(dict(ground=k,streets=int(g),homes=round(h),places=[p for p,l in where.items() if l and l[-1]==k],here=q['there'],there=q['at'],along=q['level'],up=round(-q['up'],1),fits=fits(q['level'],q['up']),owner=q['owner'],other=q['other'],piece=q['own'],to=q['to'],after=no.get(q['via'])))
        out[name]=rows; print(f"\n{NAME}\n{name.upper()}: {len(rows)} links open {sum(r['streets'] for r in rows)} of the {sum(streets[k] for k in side)} streets that are cut off there, and {sum(r['homes'] for r in rows)} homes")
        for i,r in enumerate(rows): print(f"{i+1:3d}. +{r['streets']} streets, +{r['homes']} homes{', '+', '.join(r['places']) if r['places'] else ''}: from {r['here']} to {r['there']}, {r['along']} m along, {r['up']:+.1f} m up: {r['fits']}; {r['to']} [{r['other']}] to {r['piece']} [{r['owner']}]{'; after '+str(r['after']) if r['after'] else ''}")
    import re
    kin=lambda i:re.sub(r'\d+','#',i); kinds=collections.defaultdict(list); [kinds[tuple(sorted((kin(q['own']),kin(q['to']))))].append(k) for k,q in L.items() if streets[k]]
    alone={k:homes({k}) for k in L if streets[k]}; KN=[]
    for (a,b),l in kinds.items():
        l.sort(key=lambda k:-streets[k]); KN.append(dict(a=a,b=b,side='under' if sum(mid[k]<0 for k in l)*2>len(l) else 'upper',gaps=len(l),along=float(np.median([L[k]['level'] for k in l])),up=float(np.median([abs(L[k]['up']) for k in l])),streets=sum(streets[k] for k in l),homes=round(sum(alone[k] for k in l)),owners=sorted({L[k][t] for k in l for t in ('owner','other')}),such=[(L[k]['own'],L[k]['at'],L[k]['to'],L[k]['there']) for k in l[:3]]))
    KN.sort(key=lambda q:-q['streets']); out['kinds']=KN
    for name in ('under','upper'):
        print(f"\nBY KIND, {name}: {sum(q['side']==name for q in KN)} kinds of gap"); [print(f"  {q['streets']:4d} streets, {q['homes']:4d} homes behind {q['gaps']:3d} gaps, usually {q['along']:.1f} m along and {q['up']:.1f} m up: {q['a']} to {q['b']} {q['owners']}; such as {q['such'][0]}") for q in [q for q in KN if q['side']==name][:14]]
    with open(D+'/missing.json','w') as h: json.dump(dict(version=V['id'],streets_cut_off=sum(streets.values()),**out),h)
