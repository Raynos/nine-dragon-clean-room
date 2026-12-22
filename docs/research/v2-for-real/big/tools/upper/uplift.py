"""The collapse tester lifts nothing: wind only pushes sideways there. So this sum is done apart, for every roof of mine that stands under the open sky.
    uplift.py [FOLDER with pieces.json]      a table: roof, its own weight, the pull, how many bolts
Pull = SAFE x CP x gust x area. CP 1.5: the mean of a flat roof with its corners and edges at 2.0 to 2.5 (EN 1991-1-4, zones F, G and H, with no wall below that lets wind in). SAFE 1.5. Against it 0.9 of its dead weight, never the people on it.
A bolt is 20 mm of steel, 60 kN of daily pull with its cone in concrete or timber plate"""
import os,sys,json,collections,math,re
F=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else 't/dev'); os.chdir(F); sys.path.insert(0,F)
import numpy as np, teststand as T, core
SAFE,CP,BOLT=1.5,1.5,60.
q=lambda y:3.7*((y+262)/500)**.16
sel=[json.loads(json.dumps(p)) for p in T.pick('u.*')]; d,_=T.export(sel,'u.*'); c=T.City(d,log=lambda *a:None)
ids=[p['id'] for p in c.pieces]; W=np.bincount(c.pc,weights=c.dead,minlength=len(ids)); by={i:w for i,w in zip(ids,W)}
P=[p for p in sel if p.get('own')=='upper' and p['kind'] in('slab','shell') and not p.get('ends3')]; A=[p for p in sel if not p.get('ends3')]
C=np.array([p['c'] for p in A]); H=np.array([p['size'] for p in A])/2; out=[]
for p in P:
    x,y,z=p['c']; L,h,D=p['size']; top=y+h/2; m=(np.hypot(C[:,0]-x,C[:,2]-z)<.3*min(L,D)+.45*np.minimum(H[:,0],H[:,2])*2)&(C[:,1]-H[:,1]>top-.3)&(C[:,1]-H[:,1]<top+6)
    if m.any() or p['id'] not in by: continue
    pull=SAFE*CP*q(top)*L*D; w=.9*by[p['id']]; net=pull-w
    out.append((net,p['id'],p['kind'],p.get('strong'),L*D,w,pull,math.ceil(max(0,net)/BOLT),bool(p.get('bolts')),p.get('fix')))
gr={p['id']:p.get('g') for p in sel}; tied=lambda o:'bolted to rock' if o[8] else 'bolted' if o[9] else 'cast on' if any(gr.get(b)==gr[o[1]] for b in on_[o[1]]) else 'RESTS'; on_={p['id']:p['on'] if isinstance(p.get('on'),(list,tuple)) else [p.get('on')] for p in sel}
K_=collections.defaultdict(list)
for o in out: K_[re.sub(r'\d+','#',o[1]),o[2],o[3],tied(o)].append(o)
print(len(out),'roofs under the sky,',sum(o[0]>0 for o in out),'of them would lift without bolts')
print('that only rest and need bolts:',sum(o[0]>0 and tied(o)=='RESTS' for o in out)); print('kind of roof | how many | need bolts | worst: m2, weight kN, pull kN | bolts each')
for k,v in sorted(K_.items(),key=lambda t:-sum(o[0]>0 for o in t[1])):
    b=max(v,key=lambda o:o[7]); n=sum(o[0]>0 for o in v)
    if n: print(f'{k[0][:34]:34s} {k[1]:5s} {str(k[2]):7s}| {len(v):4d} | {n:4d} | {b[4]:6.0f} {b[5]:7.0f} {b[6]:7.0f} | {b[7]:3d}  {b[1]}  {k[3]}')
