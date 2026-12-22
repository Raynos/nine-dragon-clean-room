"""Pieces that hang from what they should carry.   python hang.py [try]
A piece says in 'on' what it lies on. If it touches none of that in the tester, and every neighbour it does touch names IT in its own 'on', then the thing above holds the thing below. The tester lets that pass as long as the thing above is held somewhere else.
The rule is the skeleton helper's; here it runs over the whole joined city in one export. A wrong name in 'on' while the piece lies on something else is counted, but is no fault.
It goes by name, so a piece the export cuts up is matched by its stem, and it does not see a piece that lies on its support with only a sliver.
Writes hang.json. Ends with 1 when it finds one. "try" hangs a leg 0.4 m over its foot from the beam it should carry."""
import collections, contextlib, io, json, os, sys
TRY=sys.argv[1:]==['try']
from shapes import *
os.environ.setdefault('COLLAPSE',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse'); os.chdir(A); sys.argv=['teststand.py']; import teststand as T
STEM=lambda i:i.split('#')[0].split('~')[0]
def hanging(P):
    """(hanging pieces with their neighbours, how many touch none of what they name)"""
    q=lambda *a,**k:None
    with contextlib.redirect_stdout(io.StringIO()): d,_=T.export([json.loads(json.dumps(p)) for p in P],'all'); c=T.City(json.loads(json.dumps(d)),log=q); T.touching(d,c); c=T.City(json.loads(json.dumps(d)),log=q)
    ID={p['id'] for p in P}; ON={p['id']:p['on'] for p in P}; raw={r['id']:p['id'] for p in P for r in (p.get('raw') or ()) if 'id' in r}
    def owner(i):
        """the drawn piece this tested one belongs to; rock keeps its own name"""
        s=raw.get(i,STEM(i))
        while s and s not in ID: s=s.rpartition('.')[0]
        return s or i
    ids=[p['id'] for p in c.pieces]; rock={p['id'] for p in c.pieces if p['kind']=='ground'}; t=collections.defaultdict(set)
    for a,b in zip(c.ja,c.jb):
        a,b=ids[c.pc[a]],ids[c.pc[b]]
        for x,y in ((a,b),(b,a)):
            if x in rock: continue
            u=owner(x); v='rock' if y in rock else owner(y)
            if u!=v: t[u].add(v)
    none=[i for i in ON if t[i] and not any(o in t[i] for o in ON[i])]; return [(i,sorted(t[i])) for i in none if 'rock' not in t[i] and all(i in ON.get(n,()) for n in t[i])],len(none)
if TRY:
    b=dict(yaw=0.,arch=None,own='x',dist=5); mk=lambda id,kind,c,size,on:dict(b,id=id,g=id,kind=kind,c=c,size=size,on=on); x,z=-150.,190.; y=float(ground(x,z))
    P=lambda air:[mk('t.foot','foundation',(x,y+.5,z),(3.,1.,3.),['rock']),mk('t.leg','column',(x,y+1.+air/2+4.,z),(1.,8.-air,1.),['t.foot']),mk('t.beam','beam',(x+5.,y+9.5,z),(12.,1.,1.),['t.leg','t.leg2']),mk('t.foot2','foundation',(x+10.,y+.5,z),(3.,1.,3.),['rock']),mk('t.leg2','column',(x+10.,y+5.,z),(1.,8.,1.),['t.foot2'])]
    a,g=hanging(P(.4))[0],hanging(P(0.))[0]; ok=[i for i,_ in a]==['t.leg'] and not g; print('a leg 0.4 m over its foot:',a,'; on its foot:',g,'; as it should' if ok else '; WRONG'); sys.exit(not ok)
P,_,_=load(); own={q['id']:q['own'] for q in P}; at={q['id']:[round(v,1) for v in q['c']] for q in P}; H,none=hanging(P); print(NAME); print(f'hang from what they should carry: {len(H)}',dict(collections.Counter(own[i] for i,_ in H)),f'; touch none of what they name, mostly a wrong name: {none}')
for i,n in H[:60]: print(f"   {own[i]:8s} {i} at {at[i]}, said to lie on {', '.join(next(q['on'] for q in P if q['id']==i)[:3])}; hangs from {', '.join(n[:4])}")
with open(D+'/hang.json','w') as f: json.dump(dict(version=V['id'],hang=[dict(piece=i,owner=own[i],at=at[i],by=n) for i,n in H],wrong_name=none),f)
sys.exit(bool(H))
