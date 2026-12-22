"""Buildings with dense open rows: legs, props and beams close behind each other.   python rows.py [write]
The wind rule gives nothing to a thing that stands 0.3 to 3 m behind another. Behind an open row that is too kind. This sums what half a share for them would add, never more than the solid box of the building.
Whoever gets over 10% more is on the list in ../../city/JOIN.md and has its last run with WIND=1.5. Not on the list and over 10%: a warning, and it ends with 1. "write" puts the list of this city into the page."""
import sys, os, json, io, contextlib, collections, math, re
WRITE='write' in sys.argv[1:]
from shapes import *
PAGE=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/city/JOIN.md'; os.environ.setdefault('COLLAPSE',os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/collapse')
os.chdir(A); sys.argv=['teststand.py']; import teststand as T, wind as W
DH,DV=W.DH,W.DV
with contextlib.redirect_stdout(io.StringIO()): d,_=T.export([json.loads(json.dumps(p)) for p in T.PC],'all')
ps=[p for p in d['pieces'] if p['kind']!='ground']; F,_=W.push(ps); OPEN={'column','beam','bridge','truss','pier','raker','arch'}; who=np.array([W.house(p) for p in ps]); num={k:i for i,k in enumerate(dict.fromkeys(who))}; root=np.array([num[k] for k in who]); isopen=np.array([p['kind'] in OPEN for p in ps])
add=np.zeros((len(ps),2)); base=np.zeros((len(num),2)); np.add.at(base,root,F); box=np.zeros((len(num),2))
for ax in (0,1):
    c=W.rays(ps,ax); c=c[np.lexsort((c[:,2],c[:,1],c[:,0]))]; h,y=(c[:,0]+.5)*DH,(c[:,1]+.5)*DV; new=np.r_[True,(np.diff(c[:,0])!=0)|(np.diff(c[:,1])!=0)]; cell=np.cumsum(new)-1; far=np.maximum.accumulate(c[:,3]+cell*1e4)-cell*1e4; gap=np.r_[1e9,np.where(new[1:],1e9,c[1:,2]-far[:-1])]
    p=c[:,5].astype(int); near=(gap>.3)&(gap<=W.GAP); before=np.r_[False,isopen[p[:-1]]]; r0=W.hill(h,c[:,2],y,ax,-1); hit=near&before&isopen[p]&~r0      # an open thing close behind an open thing, with no rock before it
    np.add.at(add[:,ax],p[hit],(.5*1.3*W.q(y)*DH*DV*c[:,4])[hit])
    R=root[p]; key=R*10000+np.floor(y/W.BAND).astype(int)+500
    for k in np.unique(key[hit]):
        m=key==k; n0,n1=c[m,0].min(),c[m,0].max()+1; v0,v1=c[m,1].min(),c[m,1].max()+1; box[int(k//10000),ax]+=1.3*float(W.q((v0+v1)/2*DV))*(n1-n0)*DH*(v1-v0)*DV
A_=np.zeros((len(num),2)); np.add.at(A_,root,add); nm=list(num); L=[]
for ax in (0,1):
    for i in range(len(num)):
        if A_[i,ax]>50: L.append((A_[i,ax]/max(base[i,ax],1),nm[i],'xz'[ax],round(base[i,ax]),round(A_[i,ax])))
L=sorted((l for l in L if l[0]>.1),reverse=True); t=open(PAGE).read(); M=('<!-- dense: written by tools/join/rows.py -->','<!-- /dense -->')
print(f"{NAME}: half a share for what stands behind open rows would add {A_[:,0].sum()/base[:,0].sum()*100:.1f}% along x and {A_[:,1].sum()/base[:,1].sum()*100:.1f}% along z; over 10%: {len(L)} buildings and directions")
for r,n,x,b,a in L: print(f'   {n:22s} along {x}: {b:7d} kN today, {a:6d} more, {r*100:4.0f}%')
if WRITE:
    i,j=t.index(M[0])+len(M[0]),t.index(M[1]); rows=['','','| Building       | Wind along | kN today | More |','|----------------|------------|---------:|-----:|']+[f'| {"`"+n+"`":14s} | {x:10s} | {b:8d} | {round(r*100):3d}% |' for r,n,x,b,a in L]+['','City `'+V['id']+'`.','']
    with open(PAGE,'w') as f: f.write(t[:i]+'\n'.join(rows)+t[j:])
    print('written to JOIN.md'); sys.exit()
listed=set(re.findall(r'^\| `(\S+)`\s*\| ([xz]) ',t[t.index(M[0]):t.index(M[1])],re.M)) if M[0] in t else set(); new=[l for l in L if (l[1],l[2]) not in listed]
for r,n,x,b,a in new: print(f'WARNING: {n} would get {r*100:.0f}% more wind along {x} and is not on the list in JOIN.md: its last run needs WIND=1.5')
sys.exit(bool(new))
