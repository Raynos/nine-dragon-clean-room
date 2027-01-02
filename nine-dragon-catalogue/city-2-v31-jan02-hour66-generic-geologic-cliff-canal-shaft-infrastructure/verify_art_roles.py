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
  if key not in _cache:_cache[key]=closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)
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

# 1. Actual local cliff route, mineral anchorage, 80 discrete treads, four landings and real clear walking strip.
r=M['models'][0];T,N,_=parse(r);B=[];R=[];W=10.35;L=7.2;Z=2.16;h=.12;rise=3.6;n=20
for x in [-9.9,-4.7,0,4.7,9.9]:
 for z in [-3.1,-1.1,1.1,3.8]:B.append(bearing(T,N,x,z))
for j in range(4):
 side=-1 if j%2==0 else 1;a=side*L;b=-side*L;y=h+j*rise;Y=y+rise;zs=[.66,1.18,1.73] if j%2==0 else [2.95,3.43,3.95]
 for i in range(n):
  x=a+(b-a)*(i+.5)/n;yy=y+(i+1)*rise/n
  for z in zs:
   R.append(roof(T,N,x,yy,z,['valley_tread'],.008));R.append(clear(T,N,[x,yy+.12,z],[0,1,0],2.15,'actual free center tread circulation height'))
  # At the innermost original mineral/shelf overlap, not on shared boundary.
  if j%2==0:R.append(inside_join(T,N,[x,yy-.035,-.56],['valley_tread','valley_rock']))
  else:
   # Common solid outer-flight stringer and underside riser volume, midpoint inside both.
   R.append(inside_join(T,N,[x,yy-.28,2.52],['valley_riser','valley_oxide']))
  if i%4==1 and j%2==0:
   A=np.array([x,yy-.25,1.96]);Q=np.array([x,max(.05,yy-1.37),-.55]);v=A+(Q-A)*.984
   R.append(inside_join(T,N,v.tolist(),['valley_oxide','valley_rock']))
 end=-side;xl=end*L;xr=end*(W-.36)
 for t in [.20,.46,.70]:
  x=xl+(xr-xl)*t
  for z in [.65,1.18,1.68,2.92,3.48,3.93]:
   R.append(roof(T,N,x,Y,z,['valley_cap'],.008));R.append(clear(T,N,[x,Y+.12,z],[0,1,0],2.15,'actual landing circulation height'))
 for t in [.24,.75]:
  x=xl+(xr-xl)*t;A=np.array([x,Y-.20,1.94]);Q=np.array([x,Y-1.35,-.40]);v=A+(Q-A)*.985
  # independent direct support at landing above bracket endpoint
  R.append(inside_join(T,N,[x,Y-.060,-.56],['valley_cap','valley_rock']))
 # actual attached lantern post from landing, ray near interior of base; positive local support.
 lx=end*(W-.56);R.append(inside_join(T,N,[lx,Y-.035,Z-.24],['valley_cap','valley_oxide']))
# actual complete exposed rock top away from planters
for x in [-9.0,-5.5,-1.5,3.4,6.8,9.5]:
 R.append(roof(T,N,x,14.48,-.95,['valley_rock'],.01))
append(r['file'],B,R)

# 2. Both true bank stair approaches and static plankway above visible barrel supports.
r=M['models'][1];T,N,_=parse(r);B=[];R=[];W=10.8;Y=3.16;F=.66;z0=-1.18;z1=2.46;z2=5.02;n=14
for x in [-9.8,-4.3,0,4.3,9.8]:
 for z in [-4.0,-2.5]:B.append(bearing(T,N,x,z))
for xc in [-6.,6.]:
 for i in range(n):
  z=z0+(z1-z0)*(i+.5)/n;yy=Y-(i+1)*(Y-F)/n
  for x in [xc-.70,xc,xc+.70]:
   R.append(roof(T,N,x,yy,z,['quay_stair'],.008));R.append(clear(T,N,[x,yy+.13,z],[0,1,0],2.18,'actual open stair circulation'))
 for z in [z1+.18,z1+.65,z2-.26]:
  for x in [xc-.70,xc,xc+.70]:
   R.append(roof(T,N,x,F,z,['quay_wood','quay_wood_worn'],.01));R.append(clear(T,N,[x,F+.12,z],[0,1,0],2.18,'actual stair foot and receiving plankway free height'))
for x in np.linspace(-6.92,6.92,37):
 for z in [z1+.48,(z1+z2)/2,z2-.48]:
  R.append(roof(T,N,float(x),F,z,['quay_wood','quay_wood_worn'],.008));R.append(clear(T,N,[float(x),F+.12,z],[0,1,0],2.18,'actual unobstructed floating plank circulation'))
 for z in [z1+.29,z2-.29]:
  hitx=float(x);ma=first(T,N,[hitx,F-.105,z],[0,-1,0],.25)
  # Actual positive overlap of plank and under-stringer, independently sample off any plank edge.
  if abs((hitx+7.22)/(14.44/48)-round((hitx+7.22)/(14.44/48)))>.01:
   top=first(T,N,[hitx,F+.10,z],[0,-1,0],.3)
   if top:R.append(inside_join(T,N,[hitx,F-.10,z],[top['material'],'quay_tar']))
for j,x in enumerate(np.linspace(-7.22+.56,7.22-.56,11)):
 ma='quay_blue'if j%3 else 'quay_rust'
 for z in [z1+.29,z2-.29]:
  R.append(inside_join(T,N,[float(x),.43,z],[ma,'quay_tar']))
for x in [-9,-3,0,3,9]:
 R.append(roof(T,N,x,Y,-2.4,['quay_coping'],.008))
append(r['file'],B,R)

# 3. Tall static illuminated side frame: open lower arrival and a full clear vertical shaft envelope, positive attachments.
r=M['models'][2];T,N,_=parse(r);B=[];R=[];T0=31.75;X=2.45;z=-2.30;M0=3.54
for x in [-3.8,-1.2,0,1.2,3.8]:
 for zz in [-4.0,-1.0,2.4]:B.append(bearing(T,N,x,zz))
for x in [-1.25,-.60,0,.60,1.25]:
 for zz in [-1.35,-.55,0,.65,1.35,2.45]:
  R.append(roof(T,N,x,.06,zz,['hoist_pale'],.008));R.append(clear(T,N,[x,.18,zz],[0,1,0],2.12,'actual lower approach route free height'))
 for zz in [-1.35,-.55,0,.65]:
  R.append(clear(T,N,[x,.20,zz],[0,1,0],31.28,'actual unobstructed entire vertical central shaft'))
for e in [-1,1]:
 for zz in [-2.3,.92]:
  R.append(inside_join(T,N,[e*X,.05,zz],['hoist_red'if zz<0 else 'hoist_iron','hoist_pale']))
for y in [3.55,7.45,11.35,15.25,19.15,23.05,26.95,30.85]:
 for e in [-1,1]:
  x=e*X;xx=e*M0
  # true attached rear rung and side guide post; both are red continuous boxes, with brassy collar also in same volume.
  R.append(inside_join(T,N,[x,y,z],['hoist_red','hoist_gold']))
  A=np.array([x,y,z]);D0=np.array([xx,y-.68,-3.36]);p=A+(D0-A)*.965;R.append(inside_join(T,N,p.tolist(),['hoist_iron','hoist_mineral']))
 for x in [-1.58,0,1.58]:
  R.append(hit(T,N,[x,y-.69,-1.86],[0,0,-1],.75,['hoist_amber','hoist_red'],'actual visible warm lantern envelope'))
append(r['file'],B,R)
Q={'scope':'Actual independent generic local geometry, bearing, positive material contact and clear route tests; no engineering, original placement, physics, runtime or navigability claim.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],[{k:v for k,v in q.items()if k!='actual'}|{'actual':q['actual'] if isinstance(q.get('actual'),dict)else [bool(v)for v in q.get('actual',[])]}for q in r['failures'][:12]],flush=True)
assert Q['failureCount']==0
