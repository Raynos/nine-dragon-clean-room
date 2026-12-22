"""Where two buildings meet: who carries whom.   python seams.py [first-causes.txt] [try]
Looks at every pair of buildings whose pieces touch or go into each other, though neither names the other as its support. Three kinds:
  IN   they share room by more than 5 cm: a joint can't mend that, one of the two has to change its form
  LIE  one lies on top of the other without saying so: it needs a real seat there, or a support of its own
  SIDE they only touch side by side: a gap of 0.2 m, or a joint that says so. Nothing rests on such a face, so a gap is safe to ask for
Who gives way: the one that carries less. With a table of first causes only the joints that break are listed, with the blocks they bring down.
Writes seams.json. "try" makes one pair of each kind, one that names its support and one far away."""
import collections, json, re, sys
ARG=sys.argv[1:]; TRY='try' in ARG
from shapes import *
from feet import loads
IN=.05
def kind(a,b):
    """the closest of all their boxes: how far in, and whether they meet flat, one above the other"""
    best=(-9,None,0)
    for p in boxes(a):
        for r in boxes(b):
            d=depth(p,r)
            if d>best[0]: best=(d,'LIE' if min(p[6],r[6])-max(p[5],r[5])<=d+1e-6 else 'SIDE',float(clip(corners(p),corners(r))[0]))
    d,k,m=best; return ('IN' if d>IN else k if d>-.03 else 'APART'),d,m
def body(g): w=g.split('.'); return '.'.join(w[:2]) if w[0] in('u','d','rise','zero','ridge','ridgeback','line','high','land','road','rail') else w[0]
def find(P,only=None):
    ID={q['id']:q for q in P}; LD=loads(P); out=[]
    if only is None:
        B=[]; who=[]
        for q in P:
            for b in boxes(q): B.append(b); who.append(q['id'])
        N=Near(B); only=set()
        for i,b in enumerate(B):
            for j in N.of(b,.05):
                if j>i and body(ID[who[i]]['g'])!=body(ID[who[j]]['g']) and depth(b,B[j])>-.03: only.add(tuple(sorted((who[i],who[j]))))
    for a,b in sorted(only):
        a,b=ID[a],ID[b]
        if b['id'] in a['on'] or a['id'] in b['on']: continue
        k,d,m=kind(a,b); lite,big=sorted((a,b),key=lambda q:LD[q['id']])
        out.append(dict(a=lite['id'],b=big['id'],kind=k,deep=round(float(d),2),m2=round(m,1),mn=[round(LD[q['id']]/1000,2) for q in (lite,big)],owners=[lite['own'],big['own']],at=[round(v) for v in lite['c']],on=[lite['on'][:3],big['on'][:3]],said=[k_ for k_ in ('clear','fix','pin','lean') if b['id'] in (a.get(k_) or ()) or a['id'] in (b.get(k_) or ())]))
    return out
if __name__=='__main__':
    if TRY:
        mk=lambda id,x,y,on,s=4.: dict(id=id,g=id,own='x',kind='column',c=(x,y,0.),size=(s,s,s),yaw=0.,on=on,arch=None)
        R={(q['a'],q['b']):q['kind'] for q in find([mk('big',0,0,['rock'],5.),mk('in',3,0,['rock']),mk('lies',0,4,[],3.),mk('side',-4,0,['rock'],3.),mk('said',0,-4,['big'],3.),mk('far',20,0,['rock'])])}
        good=R=={('in','big'):'IN',('lies','big'):'LIE',('side','big'):'SIDE'}; print(R,'as it should' if good else 'WRONG'); sys.exit(not good)
    P,_,_=load(); names={q['id'] for q in P}; T={}
    def own(i):
        i=re.sub(r'^(grout|stub|pad|peg)\.','',i)
        while i and i not in names: i=i.rpartition('.')[0]
        return i
    if ARG:
        for l in open(ARG[0]):
            m=re.match(r'\s+(\d+) \| x([\d.]+)\s*\|(?:.*\| )?([a-z ]+?) joint (.+?) on (.+?)\s*(?:\||$)',l)      # blocks | times breaking | ... | sheared joint A on B
            if m and own(m[4]) and own(m[5]) and body(own(m[4]))!=body(own(m[5])): T[tuple(sorted((own(m[4]),own(m[5]))))]=(int(m[1]),float(m[2]),m[3])
        if not T: sys.exit(f'{ARG[0]} names no joint between two buildings: has the form of the table changed?')
    R=find(P,T if ARG else None); [q.update(falls=T.get(tuple(sorted((q['a'],q['b']))))) for q in R]
    with open(D+'/seams.json','w') as f: json.dump(dict(version=V['id'],pairs=R),f)
    print(NAME); print(len(R),'pairs of pieces of two buildings that meet and do not name each other as a support:',dict(collections.Counter(q['kind'] for q in R)),'; between two lanes:',dict(collections.Counter(q['kind'] for q in R if len(set(q['owners']))>1)))
    for q in sorted(R,key=lambda q:(-len(set(q['owners'])),-(q['falls'] or (0,))[0],-q['deep']))[:60]:
        print(f"{q['kind']:5s} {(q['falls'] or ('',))[0]!s:>4s} {' '.join(q['owners']):18.18s} {q['a']} ({q['mn'][0]} MN, on {', '.join(q['on'][0])}) | {q['b']} ({q['mn'][1]} MN): {q['deep']} m, {q['m2']} m2, at {q['at']}"+(f", said: {q['said']}" if q['said'] else ''))
