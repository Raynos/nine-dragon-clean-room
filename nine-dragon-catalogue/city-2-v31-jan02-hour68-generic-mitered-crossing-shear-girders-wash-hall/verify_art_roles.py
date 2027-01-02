"""Independent actual embedded GLB local geometry, common bearing datum, open civic route and role checks."""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np,math
from PIL import Image
ROOT=Path(__file__).resolve().parent;M=json.load(open(ROOT/'manifest.json'));results=[];HASH=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=ROOT/'models'/row['file'];b=p.read_bytes();assert HASH(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
 def access(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];typ={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.frombuffer(raw,typ,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
 for prim in j['meshes'][0]['primitives']:
  a=access(prim['attributes']['POSITION']);ix=access(prim['indices']).reshape(-1,3);q=a[ix].astype(float);tri.extend(q);names.extend([j['materials'][prim['material']]['name']]*len(q))
 for im in j['images']:
  v=j['bufferViews'][im['bufferView']];a=v.get('byteOffset',0);rgb=np.array(Image.open(io.BytesIO(raw[a:a+v['byteLength']])).convert('RGB'));assert rgb.shape==(128,128,3) and np.array_equal(rgb[0],rgb[-1]) and np.array_equal(rgb[:,0],rgb[:,-1])
 return np.array(tri),np.array(names),len(j['images'])
def first(T,N,o,d,maxdist=100):
 o=np.asarray(o,float);d=np.asarray(d,float);d/=np.linalg.norm(d);a=T[:,0];e1=T[:,1]-a;e2=T[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz);s=o-a;u=np.einsum('ij,ij->i',s,h)*iv;q=np.cross(s,e1);v=np.einsum('ij,j->i',q,d)*iv;t=np.einsum('ij,ij->i',e2,q)*iv;ok=nz&(u>-1e-8)&(v>-1e-8)&(u+v<1+1e-8)&(t>1e-6)&(t<maxdist);ix=np.flatnonzero(ok)
 if not len(ix):return None
 i=ix[np.argmin(t[ix])];return {'material':str(N[i]),'distance':float(t[i]),'worldHit':(o+t[i]*d).tolist()}
def surface(T,N,x,y,z,names,tol=.035):
 h=first(T,N,[x,y+.3,z],[0,-1,0],.65);return {'role':'actual deck/wet surface','expectedXYZ':[x,y,z],'actual':h,'pass':bool(h and abs(h['worldHit'][1]-y)<=tol and h['material']in names)}
def clear(T,N,o,d,dist,role='clear local visual route'):
 h=first(T,N,o,d,dist);return {'role':role,'origin':o,'actual':h,'pass':h is None}
def hit(T,N,o,d,dist,names,role):
 h=first(T,N,o,d,dist);return {'role':role,'origin':o,'actual':h,'pass':bool(h and h['material']in names)}
def bearing(T,N,x,z,datum=-.30):
 h=first(T,N,[x,datum-.1,z],[0,1,0],1.1);return {'role':'actual common ground contact','expectedXZ':[x,z],'actual':h,'pass':bool(h and abs(h['worldHit'][1]-datum)<=.01)}
def polar(r,t):return r*math.cos(t),r*math.sin(t)
def stair_checks(T,N,a,b,n,materials):
 a=np.array(a,float);b=np.array(b,float);d=b-a;dy=d[1];d[1]=0;L=np.linalg.norm(d);d/=L;rr=[]
 for i in range(n):
  p=a+d*((i+.48)*L/n);y=a[1]+(i+1)*dy/n;p[1]=y
  rr.append(surface(T,N,p[0],y,p[2],materials));rr.append(clear(T,N,(p+[0,.15,0]).tolist(),[0,1,0],1.65,'actual stair headroom'))
 return rr
def attach(T,N,p,ma,span=.10):
 # Actual interior cross-section ray witness exists in both joined materials. Used for physical static contact evidence.
 hits=[]
 for m in ma:
  sel=N==m;t=T[sel];n=N[sel];h=first(t,n,(np.asarray(p)-[span,0,0]).tolist(),[1,0,0],span*2)
  if not h:h=first(t,n,(np.asarray(p)-[0,span,0]).tolist(),[0,1,0],span*2)
  if not h:h=first(t,n,(np.asarray(p)-[0,0,span]).tolist(),[0,0,1],span*2)
  hits.append(h)
 return {'role':'actual joined architectural contact neighborhood','point':p,'materials':ma,'actual':hits,'pass':all(h is not None for h in hits)}
def closed_components(T,N,mat):
 Q=T[N==mat];n=len(Q);parent=list(range(n));seen={}
 def root(a):
  while parent[a]!=a:
   parent[a]=parent[parent[a]];a=parent[a]
  return a
 for i,tri in enumerate(np.rint(Q*1e6).astype('i8')):
  for v in tri:
   key=tuple(v.tolist());j=seen.get(key)
   if j is None:seen[key]=i
   else:
    a=root(i);b=root(j)
    if a!=b:parent[a]=b
 bins={}
 for i in range(n):bins.setdefault(root(i),[]).append(i)
 return [(Q[ix],Q[ix].min((0,1)),Q[ix].max((0,1)))for ix in bins.values()]
def independent_axis_box_components(T,N,mat):
 # Actual index stream, not builder metadata. Recover every exactly closed orthogonal 12-triangle box
 # using actual complete face incidence and eight-corner geometry. Shared neighboring corners can merge
 # disjoint/overlapping boxes in vertex-connectivity grouping, making a parity union unsuitable.
 Q=T[N==mat];out=[];seen=set()
 for i in range(len(Q)-11):
  q=Q[i:i+12];lo=q.min((0,1));hi=q.max((0,1))
  if np.any(hi-lo<1e-6):continue
  pts=np.rint(q*1e6).astype('i8');unique=np.unique(pts.reshape(-1,3),axis=0);L=np.rint(lo*1e6).astype('i8');H=np.rint(hi*1e6).astype('i8')
  if len(unique)!=8 or not np.all((unique==L)|(unique==H)):continue
  faces=Counter();edges=Counter();good=True
  for tri in pts:
   in_plane=[(k,sgn)for k in range(3)for sgn,plane in enumerate([L[k],H[k]])if np.all(tri[:,k]==plane)]
   if len(in_plane)!=1:good=False;break
   faces[in_plane[0]]+=1
   for j in range(3):edges[tuple(sorted((tuple(tri[j]),tuple(tri[(j+1)%3]))))]+=1
  if not good or len(faces)!=6 or set(faces.values())!={2} or set(edges.values())!={2}:continue
  key=tuple(L.tolist()+H.tolist());
  if key in seen:continue
  seen.add(key);out.append((q,lo,hi))
 return out

def hit_inside_components(bank,p):
 p=np.asarray(p,float);passed=[]
 for q,lo,hi in bank:
  if np.any(p<=lo+1e-6) or np.any(p>=hi-1e-6):continue
  a=q[:,0];e1=q[:,1]-a;e2=q[:,2]-a;ss=p-a;votes=[]
  for d in [[.998,.063,.028],[-.316,.827,.464],[.172,-.312,.935]]:
   d=np.asarray(d,float);d/=np.linalg.norm(d);h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz)
   u=np.einsum('ij,ij->i',ss,h)*iv;v=np.cross(ss,e1);w=v@d*iv;t=np.einsum('ij,ij->i',e2,v)*iv
   values=np.sort(t[nz&(u>=-1e-8)&(w>=-1e-8)&(u+w<=1+1e-8)&(t>1e-6)])
   count=int(len(values)>0)+int(np.count_nonzero(np.diff(values)>1e-6));votes.append(count%2==1)
  if all(votes):passed.append({'bounds':[lo.tolist(),hi.tolist()],'componentTriangles':len(q),'insideAllThreeActualRays':True})
 return passed



def closed_chunks(T,N,mat,size=16):
 Q=T[N==mat];bank=[]
 for i in range(0,len(Q)-size+1,size):
  q=Q[i:i+size];pts=np.rint(q*1e6).astype('i8');edges=Counter()
  for tri in pts:
   for j in range(3):edges[tuple(sorted((tuple(tri[j]),tuple(tri[(j+1)%3]))))]+=1
  if edges and set(edges.values())=={2}:bank.append((q,q.min((0,1)),q.max((0,1))))
 return bank
_cache={}
def inside_join(T,N,point,materials):
 out=[]
 for mat in materials:
  key=(id(T),mat)
  if key not in _cache:_cache[key]=closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)+closed_chunks(T,N,mat,12)+(closed_sliding(T,N,mat,16) if mat in ('nave_red','nave_pale','nave_cast') else [])
  out.append(hit_inside_components(_cache[key],point))
 return {'role':'actual same-point two distinct solid material volumes','point':point,'materials':materials,'actual':out,'pass':all(out)}
def norm(v):
 v=np.asarray(v,float);return v/np.linalg.norm(v)
def roof(T,N,x,y,z,mats,tol=.035):
 R=surface(T,N,x,y,z,mats,tol);R['role']='actual exposed roof or deck plane';return R
def downward(T,N,x,y,z,dist,mats,role):return hit(T,N,[x,y,z],[0,-1,0],dist,mats,role)
def closed_sliding(T,N,mat,n=16):
 Q=T[N==mat];out=[];seen=set()
 for i in range(len(Q)-n+1):
  q=Q[i:i+n];pts=np.rint(q*1e6).astype('i8');edges=Counter()
  for tri in pts:
   for j in range(3):edges[tuple(sorted((tuple(tri[j]),tuple(tri[(j+1)%3]))))]+=1
  if edges and set(edges.values())=={2}:
   key=tuple(sorted(tuple(a)for a in np.unique(pts.reshape(-1,3),axis=0)))
   if key in seen:continue
   seen.add(key);out.append((q,q.min((0,1)),q.max((0,1))))
 return out
_station_bank={}
def station_roof_join(T,N,p,ma):
 if ma not in _station_bank:_station_bank[ma]=closed_components(T,N,ma)+independent_axis_box_components(T,N,ma)+closed_sliding(T,N,ma)
 # Explicit both actual material volumes. Ring sector may have any primitive stream offset.
 if 'station_steel' not in _station_bank:_station_bank['station_steel']=closed_components(T,N,'station_steel')+independent_axis_box_components(T,N,'station_steel')
 a=hit_inside_components(_station_bank['station_steel'],p);b=hit_inside_components(_station_bank[ma],p)
 return {'role':'actual same-point two distinct solid material volumes','point':p,'materials':['station_steel',ma],'actual':[a,b],'pass':bool(a and b)}
def append(name,B,R):
 results.append({'file':name,'bearingTests':len(B),'roleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes'for x in R),'exposedPlaneTests':sum('plane'in x['role'] for x in R),'failureCount':sum(not x['pass']for x in B+R),'failures':[x for x in B+R if not x['pass']]})
def area(T,N,mats,y,expected,role):
 cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);sel=np.isin(N,mats)&(cross[:,1]>0)&(np.max(np.abs(T[:,:,1]-y),axis=1)<2e-5);ar=float(cross[sel,1].sum()/2)
 return {'role':role,'actual':ar,'expected':expected,'pass':bool(abs(ar-expected)<.003)}


def A(r,t,y=0):return np.array([r*math.cos(t),y,r*math.sin(t)])
def slope2(a,b,c,d,lo,hi,steps):return [(a+(b-a)*i/steps,lo+(hi-lo)*i/steps)for i in range(steps+1)]


def miter(P,d):
 P=np.asarray(P,float);u=np.diff(P,axis=0);u/=np.linalg.norm(u,axis=1)[:,None];ns=np.c_[-u[:,1],u[:,0]];A=[]
 for i,v in enumerate(P):
  n=ns[0] if i==0 else ns[-1] if i==len(P)-1 else (ns[i-1]+ns[i])/np.dot(ns[i-1]+ns[i],ns[i])
  A.append(v+d*n)
 return np.asarray(A)
row=M['models'][0];T,N,_=parse(row);B=[];R=[];P=np.array([[-21,-9],[-10,-6],[1,3],[11,5],[21,0]],float);Y=10.8
for i,(x,z) in enumerate(P):
 for dx in [-.56,0,.56]:
  for dz in [-.56,0,.56]:B.append(bearing(T,N,x+dx,z+dz))
 R.append(inside_join(T,N,[x,.7,z],['cross_wet','cross_cast']))
 R.append(inside_join(T,N,[x,Y-1.55,z],['cross_cast','cross_pale']))
 shift=norm(P[min(i+1,4)]-P[i] if i<4 else P[i-1]-P[i])*.24
 R.append(inside_join(T,N,[x+shift[0],Y-.20,z+shift[1]],['cross_cast','cross_slate']))
# Actual upward local surface and headroom throughout all mitered bends, including points just to either side of every seam.
for d,ma in [(0,'cross_slate'),(-1.10,'cross_slate'),(1.10,'cross_slate'),(-2.20,'cross_pale'),(2.20,'cross_pale'),(-3.00,'cross_red'),(3.00,'cross_red')]:
 A=miter(P,d)
 for a,b in zip(A[:-1],A[1:]):
  for t in np.linspace(.006,.994,14):
   x,z=a+(b-a)*t
   R.append(roof(T,N,float(x),Y,float(z),[ma],.014) if abs(d)<2.95 else hit(T,N,[float(x),Y+.5,float(z)],[0,-1,0],.6,['cross_red','cross_pale'],'actual deck edge or curb surface'))
   if abs(d)<2.7:R.append(clear(T,N,[float(x),Y+.10,float(z)],[0,1,0],2.4,'actual bent route clear headroom'))
for d in [-3.12,3.12]:
 Q=miter(P,d)
 for i,v in enumerate(Q):
  nxt=Q[i+1]if i<len(Q)-1 else Q[i-1];X,Z=v+norm(nxt-v)*.035
  R.append(inside_join(T,N,[float(X),Y+.17,float(Z)],['cross_pale','cross_green']))
# Positive cast deck body supports plus actual top miter seam verified by exact horizontal polygon clipping separately.
append(row['file'],B,R)

row=M['models'][1];T,N,_=parse(row);B=[];R=[];Y=13.7;zs=[-10,-6,-2,2,6,10];bases=[8.2,6.5,4.8,3.0,1.4,0.]
for z,b in zip(zs,bases):
 for x in [-11.5,-9.6,-7.5,8.7,10.5]:B.append(bearing(T,N,x,z))
 R.append(inside_join(T,N,[-9.6,b+.29,z],['shear_wet','shear_cast']))
 R.append(inside_join(T,N,[-8.55,Y-1.19,z],['shear_cast','shear_buff']))
 R.append(inside_join(T,N,[-8.55,Y-.79,z],['shear_dark','shear_rust']))
 R.append(inside_join(T,N,[8.72,Y-.79,z],['shear_buff','shear_rust']))
 R.append(inside_join(T,N,[8.72,Y-.47,z],['shear_dark','shear_blue']))
 for x in np.linspace(-8.05,8.05,17):
  R.append(roof(T,N,float(x),Y+.23,z,['shear_dark'],.018))
  R.append(inside_join(T,N,[float(x),Y-.74,z],['shear_blue','shear_rust']))
  R.append(inside_join(T,N,[float(x),Y+.01,z],['shear_blue','shear_dark']))
 for x in np.arange(-7.5,8,2.5):R.append(inside_join(T,N,[float(x),Y-.28,z],['shear_gold','shear_blue']))
for z in [-8,-4,0,4,8]:
 for x in [-4.,0,4.]:
  for y in [2.0,5.0,9.0,11.0]:R.append(clear(T,N,[x,y,z],[0,1,0],1.7,'actual clear intervals between six parallel girders'))
append(row['file'],B,R)

row=M['models'][2];T,N,_=parse(row);B=[];R=[];X=7.7;L=9.5;Y=4.8
for x in np.linspace(-7.8,7.8,11):
 for z in [-9.7,-6,-3,0,3,6,9.7,12.5]:B.append(bearing(T,N,float(x),z))
for z in [-8,-4,0,4,8]:
 for sg in [-1,1]:
  R.append(inside_join(T,N,[sg*7.84,-.025,z],['wash_mineral','wash_cream']))
  R.append(inside_join(T,N,[sg*7.80,.255,z],['wash_cream','wash_jade']))
  R.append(inside_join(T,N,[sg*7.80,Y-.018,z],['wash_mineral','wash_plaster']))
for x in np.linspace(-7.6,7.6,11):
 for z in np.linspace(-9.6,9.6,12):
  R.append(roof(T,N,float(x),Y+.61,float(z),['wash_mineral'],.014))
for x in [-2.8,-1.7,0,1.7,2.8]:
 for z in np.linspace(-8.9,8.9,27):
  R.append(clear(T,N,[x,.24,float(z)],[0,1,0],2.4,'actual central wash-hall circulation'))
  if abs(x)>.65 or abs(z)>.65:R.append(roof(T,N,x,.12,float(z),['wash_floor'],.014))
for x in [-.92,-.48,0,.48,.92]:
 for y in [.45,1.25,2.15]:
  R.append(clear(T,N,[x,y,-L-.75],[0,0,1],1.8,'actual open front door'))
for x in [-4,4]:
 for dx in [-.78,0,.78]:
  for y in [.45,1.25,2.15]:R.append(clear(T,N,[x+dx,y,L-.8],[0,0,1],4.30,'actual two continuous rear passages'))
 for z in [L+.62,L+1.65,L+2.55]:
  R.append(roof(T,N,x,.12,z,['wash_floor'],.014))
  R.append(clear(T,N,[x,.24,z],[0,1,0],2.25,'actual rear passage headroom'))
for x in [-5.86,5.86]:
 for z in [-5.0,-4.0,-2.3,-1.1,1.1,2.3,4.0,5.0]:
  R.append(roof(T,N,x+.27,.23,z,['wash_basin'],.014))
  R.append(inside_join(T,N,[x-.54,.21,z],['wash_basin','wash_cream']))
  R.append(inside_join(T,N,[x-.62,.79,z],['wash_cream','wash_brown']))
 for z in [-5.8,0,5.8]:R.append(inside_join(T,N,[x,.218,z],['wash_basin','wash_iron']))
append(row['file'],B,R)
Q={'scope':'Independent actual exported static geometry proof; ground contacts, connected supports, true mitered circulation, two actual empty basins and open rear passages, exposed surfaces. Not engineering, source placement or gameplay.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+chr(10));print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'], [{k:v for k,v in x.items()if k!='actual'}|{'actual':x['actual']if isinstance(x.get('actual'),(dict,float,int))or x.get('actual')is None else [bool(q)for q in x.get('actual',[])]}for x in r['failures'][:25]],flush=True)
assert Q['failureCount']==0
