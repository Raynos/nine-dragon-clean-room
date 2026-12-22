"""Pieces let into rock so deep that the tester thinks nothing is under them.   python sunk.py [try]
The tester says which way each contact faces. A piece sunk deeper than it is wide or thick meets the rock only at its side, so its foot carries nothing there and it falls with "nothing under it", though in life it could not be firmer.
Here: a piece touches rock, no contact with rock faces up, and the middle of its underside is inside a block of rock. A piece that lies on another piece, or is bolted or cast to something ("anchor", "fixed"), is left alone.
"try" puts a 3 m column 6 m deep into rock, one 1 m deep and one that stands on it: only the first may be named."""
import collections, contextlib, io, json, os, sys
TRY=sys.argv[1:]==['try']
from shapes import *
os.environ.setdefault('COLLAPSE',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse'); os.chdir(A); sys.argv=['teststand.py']; import teststand as T
def sunk(d):
    c=T.City(json.loads(json.dumps(d)),log=lambda *a:None); con=c.con; gnd=c.isground; pc=c.pc; a,b=con['a'],con['b']; m=gnd[a]!=gnd[b]; a,b=a[m],b[m]; ny=np.abs(con['f'][m].reshape(-1,3,3)[:,0,1]); own=np.where(gnd[a],b,a); rock=np.where(gnd[a],a,b)
    up=set(pc[own[ny>.7]].tolist()); side=collections.defaultdict(set); [side[int(pc[o])].add(int(r)) for o,r,n in zip(own,rock,ny) if n<=.7]
    fixed={j[k] for j in d['joints'] if j['type'] in('fixed','anchor') for k in 'ab'}; out=[]
    a,b=con['a'],con['b']; ny=np.abs(con['f'].reshape(-1,3,3)[:,0,1]); hi=np.where(c.pos[a][:,1]>c.pos[b][:,1],a,b); m=(ny>.7)&(pc[a]!=pc[b])&~gnd[hi]; up|=set(pc[hi[m]].tolist())      # or it lies on another piece
    for p,rs in side.items():
        q=c.pieces[p]
        if p in up or q['id'] in fixed or 'mid' not in q: continue
        f=np.array([q['mid'][0],q['mid'][1]-q['size'][1]/2,q['mid'][2]]); deep=0.
        for r in rs:
            v=c.rot[r]@(f-c.pos[r])
            if (np.abs(v)<=c.half[r]+1e-6).all(): deep=max(deep,float(c.pos[r][1]+c.half[r][1]-f[1]))
        if deep>0: out.append((round(deep,1),q['id'],q['kind'],[round(float(v),1) for v in q['mid']],[round(float(v),1) for v in q['size']]))
    return sorted(out,reverse=True)
if TRY:
    rock=dict(id='r',kind='ground',mat='rock',hill=True,mid=[0,-10,0],size=[60,20,60],yaw=0); col=lambda i,x,s:dict(id=i,group=i,kind='column',mid=[x,5-s,0],size=[3,10,3],yaw=0)
    r=sunk(dict(name='try',base=-20,pieces=[rock,col('six deep',-15,6),col('one deep',0,1),col('stands on it',15,0)],joints=[])); print('named:',[x[1] for x in r]); sys.exit([x[1] for x in r]!=['six deep'])
with contextlib.redirect_stdout(io.StringIO()): d=T.export([dict(q) for q in T.PC],'all')[0]
r=sunk(d); print(f'{NAME}: {len(r)} pieces sunk so deep in rock that nothing holds them from below')
g=collections.defaultdict(list); [g[''.join(ch for ch in x[1] if not ch.isdigit())].append(x) for x in r]
for k,l in sorted(g.items(),key=lambda t:-len(t[1])): print(f'   {len(l):4d} like {l[0][1]} ({l[0][2]}) at {l[0][3]}, size {l[0][4]}: {l[0][0]} m deep')
with open(D+'/sunk.json','w') as f: json.dump(dict(version=V['id'],pieces=r),f)
