"""Independent actual embedded GLB local geometry, common bearing datum, open civic route and role checks."""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np,math
from PIL import Image
D=Path(__file__).resolve().parent;M=json.load(open(D/'manifest.json'));results=[];HASH=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=D/'models'/row['file'];b=p.read_bytes();assert HASH(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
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
  if key not in _cache:_cache[key]=closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)
  out.append(hit_inside_components(_cache[key],point))
 return {'role':'actual same-point two distinct solid material volumes','point':point,'materials':materials,'actual':out,'pass':all(out)}
def norm(v):
 v=np.asarray(v,float);return v/np.linalg.norm(v)
def roof(T,N,x,y,z,mats,tol=.035):
 R=surface(T,N,x,y,z,mats,tol);R['role']='actual exposed roof or deck plane';return R
def downward(T,N,x,y,z,dist,mats,role):return hit(T,N,[x,y,z],[0,-1,0],dist,mats,role)
def append(name,B,R):
 results.append({'file':name,'bearingTests':len(B),'roleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes'for x in R),'exposedPlaneTests':sum('plane'in x['role'] for x in R),'failureCount':sum(not x['pass']for x in B+R),'failures':[x for x in B+R if not x['pass']]})
# 1. Closed arch screen, material support independently ray-traced on complete actual triangles.
row=M['models'][0];T,N,_=parse(row);B=[];R=[];r=11.8;S=16.2
for x in [-13.5,13.5]:
 for dx,dz in [(0,0),(-.75,.68),(.67,-.8)]:B.append(bearing(T,N,x+dx,dz))
 R.append(inside_join(T,N,[x,1.03,0],['end_arch_wet','end_arch_mineral']))
 R.append(inside_join(T,N,[x,S-.10,0],['end_arch_lime','end_arch_mineral']))
for x in [-10.5,0,10.5]:B.append(bearing(T,N,x,0))
# The actual sheet surface is closed under the entire arch, both sight directions.
sheets=['end_sheet_green','end_sheet_blue','end_sheet_rust','end_ribs','end_rivet']
for x in np.linspace(-11.25,11.25,23):
 top=S+r*math.sqrt(max(0,1-(x/r)**2))
 for f in [.055,.2,.38,.59,.76,.91]:
  y=.56+(top-.85)*f
  for side in [-1,1]:R.append(hit(T,N,[float(x),float(y),side*2.38],[0,0,-side],3.0,sheets,'actual continuous closed iron plate line'))
for y in [4.5,8.9,13.6,17.8,22.3,26.1]:
 half=r*math.sqrt(max(0,1-(max(y-S,0)/r)**2))-.055
 for x in np.linspace(-half+.4,half-.4,7):
  for side in [-1,1]:R.append(hit(T,N,[float(x),y,side*1.5],[0,0,-side],1.4,['end_ribs','end_rivet'],'actual front or rear attachment stiffening rail'))
for a in np.linspace(.09,math.pi-.09,18):
 x=13.6*math.cos(a);y=S+13.6*math.sin(a)
 R.append(hit(T,N,[x,y,2.3],[0,0,-1],1,['end_arch_mineral','end_arch_lime','end_arch_wet'],'actual mineral arch bearing ring'))
# No plate outside the arch above the crown (free surrounding air).
for x in [-9,-4,0,4,9]:R.append(clear(T,N,[x,31.7,2.6],[0,0,-1],5.2,'above arch silhouette clear'))
# Check closed dual-volume at bottom horizontal rigid ribs and actual panel centers, independent material first hit.
X=np.linspace(-11.82,11.82,16)
for i in [2,4,6,8,10,12]:
 x=(X[i]+X[i+1])*.5;j=0;mtl=['end_sheet_green','end_sheet_blue','end_sheet_green','end_sheet_rust','end_sheet_green'][(i*7+j*3+i*j)%5]
 R.append(inside_join(T,N,[x,4.49,.23],[mtl,'end_ribs']))
append(row['file'],B,R)
# 2. Rigid step route, each step top and headroom, actual bottom struts and supporting roof blocks.
row=M['models'][1];T,N,_=parse(row);B=[];R=[];a=-12.5;b=12.5;base=5.4;top=12.1;w=3.35;n=38
Y=lambda x:base+(top-base)*(x-a)/(b-a)
for x in [-14.5,-6.55,5.85,14.5]:
 for dx,z in [(0,0),(-1,.7),(1,-.7)]:B.append(bearing(T,N,x+dx,z))
for i in range(n):
 x=a+(i+.5)*(b-a)/n;y=base+(i+1)*(top-base)/n
 for z in [-.95,0,.95]:
  R.append(roof(T,N,x,y,z,['rise_tread','rise_worn'],.025));R.append(clear(T,N,[x,y+.12,z],[0,1,0],1.95,'actual stair clear head space'))
for x,y in [(-14.5,base),(14.5,top)]:
 for dx,z in [(-1,0),(0,0),(1,0),(0,-2.0),(0,2.0)]:R.append(roof(T,N,x+dx,y,z,['rise_platform']))
 R.append(inside_join(T,N,[x,y-.315,0],['rise_platform','rise_cast']))
for j,x in enumerate([-6.55,5.85]):
 floor=2.8+j*1.5;crest=Y(x)
 for dx,z in [(0,0),(-1.8,-1.8),(1.8,1.8)]:R.append(roof(T,N,x+dx,floor+.13,z,['rise_cast']))
 for e in [-1,1]:
  z=e*(w/2-.14);R.append(inside_join(T,N,[x-.45,floor+.065,e*.65],['rise_cast','rise_iron_green']))
  R.append(inside_join(T,N,[x,crest-.21,z],['rise_iron_oxide','rise_iron_green']))
 for z in [-.9,0,.9]:R.append(clear(T,N,[x,crest-1.20,z],[1,0,0],1.2,'actual clear underside between side struts'))
# Exact whole projected actual solid roof plate areas independent of builder manifest.
def rect_area(ma,y,expected,role):
 cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);sel=(N==ma)&(cross[:,1]>0)&(np.max(np.abs(T[:,:,1]-y),axis=1)<2e-5);area=float(cross[sel,1].sum()/2)
 return {'role':role,'actual':area,'expected':expected,'pass':bool(abs(area-expected)<.001)}
for x,y in [(-14.5,base),(14.5,top)]:R.append(rect_area('rise_platform',y,(4.36 if y==base else 4.16)*5.44,'actual end bearing exposed platform plane area'))
for j,x in enumerate([-6.55,5.85]):R.append(rect_area('rise_cast',2.8+j*1.5+.13,4.40*5.10,'actual lower roof bearing exposed plane area'))
append(row['file'],B,R)
# 3. Staggered ascending flight structure. Verified local open clearances, not gameplay navigation.
row=M['models'][2];T,N,_=parse(row);B=[];R=[];rise=3.1;L=6.5;w=1.95;steps=17;count=8;levels=[.52+i*rise for i in range(count+1)]
for x in [-4,4]:
 for z in [-3.15,3.15]:
  for dx,dz in [(0,0),(.37,.41),(-.42,-.37)]:B.append(bearing(T,N,x+dx,z+dz))
  R.append(inside_join(T,N,[x,.83,z],['stair_wet_foot','stair_timber_dark']))
  for y in levels[1:]:
   R.append(inside_join(T,N,[x,y-.26,z],['stair_strap','stair_timber_dark']))
for x in [-3.8,0,3.8]: B.append(bearing(T,N,x,-4.21))
for i,y in enumerate(levels):
 x=-L/2-.7 if i%2==0 else L/2+.7
 for dx,z in [(0,0),(.5,-1.3),(-.5,1.3)]:
  R.append(roof(T,N,x+dx,y,z,['stair_floor_pale']));R.append(clear(T,N,[x+dx,y+.17,z],[0,1,0],2.1,'actual clear landing head space'))
 for z in [-3.15,3.15]:R.append(inside_join(T,N,[x,y-.23,z],['stair_oxide','stair_wet_foot' if i==0 else'stair_timber_dark']))
 R.append(inside_join(T,N,[x,y-.275,-4.10],['stair_oxide','stair_ground']))
 R.append(rect_area('stair_floor_pale',y,1.4*5.5,'actual full closed landing upper plane area'))
for i in range(count):
 a=-L/2 if i%2==0 else L/2;b=-a;z=-1.28 if i%2==0 else 1.28;y=levels[i]
 for j in range(steps):
  x=a+(b-a)*(j+.5)/steps;t=y+(j+1)*rise/steps
  for dz in [-.4,0,.4]:
   R.append(roof(T,N,x,t,z+dz,['stair_tread_gold','stair_floor_pale'],.022));R.append(clear(T,N,[x,t+.10,z+dz],[0,1,0],2.1,'actual clear stair head space'))
append(row['file'],B,R)
Q={'scope':'Independent actual local GLB architecture roles, bearing, opaque screen, routes, roof planes, and true dual material volumes. No source fit or functional engineering claim.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'failureCount':sum(r['failureCount']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results)}
(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],r['failures'][:5],flush=True)
assert Q['failureCount']==0
