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
# 1. Whole fixed helical receiving hall. Actual genuine helical metal sections, supports, and clear lower and roof routes.
row=M['models'][0];T,N,_=parse(row);B=[];R=[];W=7.;D=6.1;Y=17.9;lo=1.48;hi=16.5;ri=2.45;ro=3.35;n=126;turns=3.12;a0=.60
def V(t,r,dy=0):
 a=a0+2*math.pi*turns*t;return np.array([r*math.cos(a),hi+(lo-hi)*t+dy,r*math.sin(a)])
for x in [-6.25,0,6.25]:
 for z in [-5.35,0,5.35]:B.append(bearing(T,N,x,z))
for x in [-6.25,6.25]:
 for z in [-5.35,5.35]:
  R.append(inside_join(T,N,[x,.61,z],['helix_foot','helix_mineral']))
  R.append(inside_join(T,N,[x-np.sign(x)*.12,Y-.72,z],['helix_oxide','helix_mineral']))
R.append(inside_join(T,N,[0,.80,0],['helix_foot','helix_mineral']))
for x in [-5.0,5.0]:
 for z in np.linspace(-4.35,4.35,13):
  R.append(roof(T,N,x,0,float(z),['helix_floor']));R.append(clear(T,N,[x,.14,float(z)],[0,1,0],2.25,'actual clear peripheral floor route'))
# Continuous actual top plate over every segment, both lips. Test chord midpoint independently from the actual arc sample law.
for j in range(n):
 t0=j/n;t1=(j+1)/n;t=(j+.5)/n;r=(ri+ro)*.5;p=(V(t0,r)+V(t1,r))*.5
 R.append(roof(T,N,float(p[0]),float(p[1]),float(p[2]),['helix_tin'],.037))
 if j%3==0:
  a=(V(t0,ro+.28,.19)+V(t1,ro+.28,.19))*.5;d=np.array([-a[0],0,-a[2]])
  R.append(hit(T,N,a.tolist(),d.tolist(),.40,['helix_trim'],'actual continuous outer metal rim'))
  a=(V(t0,ri-.19,.09)+V(t1,ri-.19,.09))*.5;d=np.array([a[0],0,a[2]])
  R.append(hit(T,N,a.tolist(),d.tolist(),.37,['helix_trim'],'actual continuous inner metal rim'))
# Positive material volume bearing arm to core and thin closed segment. The actual sheet is not made up of coplanar rectangles.
bank12={}
for ma in ['helix_tin','helix_bearing','helix_mineral']:
 bank12[ma]=closed_components(T,N,ma)+independent_axis_box_components(T,N,ma)+closed_sliding(T,N,ma,n=12)
for j in range(n):
 if j%9!=3:continue
 t=(j+.4)/n;p=V(t,.73,-.19);q=V(t,ro-.26,-.135)
 R.append(inside_join(T,N,p.tolist(),['helix_bearing','helix_mineral']))
 # Interior of actual plate/arm away from explicit endpoint, no boundary-only witness.
 v=p+(q-p)*.982+[0,.064,0];a=hit_inside_components(bank12['helix_bearing'],v);b=hit_inside_components(bank12['helix_tin'],v)
 R.append({'role':'actual same-point two distinct solid material volumes','point':v.tolist(),'materials':['helix_bearing','helix_tin'],'actual':[a,b],'pass':bool(a and b)})
inlet=V(0,(ri+ro)/2);cx=float(inlet[0]);cz=float(inlet[2]);half=1.08
for x in [-5,-3,-1,0,4.6,5.6]:
 for z in [-4,-2,0,3.5,4.5]:
  if abs(x-cx)<half+.10 and abs(z-cz)<half+.10:continue
  R.append(roof(T,N,x,Y,z,['helix_floor'],.035))
for dx in [-.70,0,.70]:
 for dz in [-.70,0,.70]:
  R.append(clear(T,N,[cx+dx,Y-.45,cz+dz],[0,1,0],1.1,'actual upper sleeve roof opening remains open'))
R.append(area(T,N,['helix_floor'],Y,2*W*2*D-(2*half)**2,'actual full roof plate excluding true aperture projected plane area'))
p=V(1,(ri+ro)/2);tx,tz=float(p[0]),float(p[2]);R.append(roof(T,N,tx,.45,tz,['helix_tin'],.03))
for x,z in [(tx+.64,tz+1.12),(tx-.64,tz-1.12)]:R.append(inside_join(T,N,[x,-.014,z],['helix_floor','helix_wood']))
append(row['file'],B,R)

# 2. Actual complete single practice room shell with a front door, no second exit, clear floor and complete roof.
row=M['models'][1];T,N,_=parse(row);B=[];R=[];W=3.75;D=3.28;H=3.35
for x in [-3.2,0,3.2]:
 for z in [-2.8,0,2.8]:B.append(bearing(T,N,x,z))
for x in [-3.2,-1.4,0,1.4,3.2]:
 for z in [-2.8,-1.6,0,1.6,2.8]:
  R.append(roof(T,N,x,H+.52,z,['practice_damp']))
for x in [-2.3,-1.14,0,1.14,2.3]:
 for z in np.linspace(-2.55,2.55,13):
  R.append(roof(T,N,x,0,float(z),['practice_floor']));R.append(clear(T,N,[x,.12,float(z)],[0,1,0],2.45,'actual clear central practice floor height'))
for x in [-.88,0,.88]:
 for y in [.18,1.35,2.22]:R.append(clear(T,N,[x,y,D+.65],[0,0,-1],2.0*D+.16,'actual open front doorway to free interior'))
for x in [-2.72,-1.36,0,1.36,2.72]:R.append(hit(T,N,[x,1.35,-D+.55],[0,0,-1],.70,['practice_pad'],'actual rear attached wall practice panel'))
for x in [-W,W]:
 R.append(inside_join(T,N,[x+np.sign(x)*.03,.45,0],['practice_mineral','practice_teal']))
for x in [-.88,0,.88]:R.append(roof(T,N,x,0,D+.28,['practice_cream']))
for x in [-2.84,2.84]:
 for z in [-2.1,-1.1,0,1.1,2.1]:R.append(roof(T,N,x,.006,z,['practice_marker'],.012))
for x in [-2.84,0,2.84]:
 for z in [-D+.62,D-.68]:R.append(roof(T,N,x,.006,z,['practice_marker'],.012))
R.append(area(T,N,['practice_damp'],H+.52,(2*W+.60)*(2*D+.60),'actual exposed roof whole plate area'))
# Actual rear of interior remains solid, no invented second exit.
for x in [-.65,0,.65]:R.append(hit(T,N,[x,1.30,-D-.52],[0,0,1],.75,['practice_cream'],'actual completely closed rear wall'))
append(row['file'],B,R)

# Local pose transform: source-neutral geometry without original coordinates, validated against actual exported triangles.
def at(cx,cz,theta,x,y,z):
 c=math.cos(theta);s=math.sin(theta);return [cx+x*c+z*s,y,cz-x*s+z*c]
# 3. Four independent full open-through rooftop court cells, actual complete slope roofs and solid roof post contacts.
row=M['models'][2];T,N,_=parse(row);B=[];R=[];Y=.18
positions=[(-5.0,-4.0,0,3.5,4.7),(4.8,-3.4,.04,3.65,5.4),(-4.7,4.9,-.035,3.45,4.2),(5.2,5.0,.05,3.6,4.8)]
for j,(cx,cz,theta,w,d) in enumerate(positions):
 x=w*.5;z=d*.5;h=3.45+(j%3)*.45;roofma='court_tin_green'if j%2==0 else 'court_tin_ochre'
 for X,Z in [(0,0),(-1.0,-.65),(1.0,.65)]:
  p=at(cx,cz,theta,X,0,Z);B.append(bearing(T,N,p[0],p[2]))
 for X in [-.85,0,.85]:
  for Z in np.linspace(-z+.35,z-.35,9):
   p=at(cx,cz,theta,X,Y,Z);R.append(roof(T,N,p[0],Y,p[2],['court_base'],.025));R.append(clear(T,N,(np.array(p)+[0,.12,0]).tolist(),[0,1,0],2.15,'actual clear open court circulation height'))
  for yy in [.42,1.48,2.53]:
   a=np.array(at(cx,cz,theta,X,yy,-z-.32));b=np.array(at(cx,cz,theta,X,yy,z+.32));delta=b-a;R.append(clear(T,N,a.tolist(),delta.tolist(),np.linalg.norm(delta),'actual two-end open through court route'))
 for e in [-1,1]:
  X=e*x;roofy=h+.10+.37*(X+x+.42)/(2*x+.84)
  for Z in [-z+.11,-z*.35,z*.35,z-.11]:
   p=at(cx,cz,theta,X,roofy+.023,Z)
   R.append(inside_join(T,N,p,['court_timber',roofma]))
 for X in [-x-.18,-x*.45,0,x*.45,x+.18]:
  yr=h+.10+.37*(X+x+.42)/(2*x+.84)+.13
  for Z in [-z+.16,0,z-.16]:
   p=at(cx,cz,theta,X,yr,Z);R.append(roof(T,N,p[0],yr,p[2],[roofma],.03))
cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);ix=np.isin(N,['court_tin_green','court_tin_ochre'])&(cross[:,1]>1e-9);ar=float(cross[ix,1].sum()/2);expected=sum((w+.84)*(d+.76)for _,_,_,w,d in positions)
R.append({'role':'actual four exposed sloped roof projected plane areas','actual':ar,'expected':expected,'pass':bool(abs(ar-expected)<.003)})
append(row['file'],B,R)

# 4. Pair of actual angled solid industrial cut chambers, both apertures true and independently clear.
row=M['models'][3];T,N,_=parse(row);B=[];R=[];banks=[(-5.5,0,.13,3.7,7.45),(5.35,.70,-.12,3.95,8.4)]
for j,(cx,cz,theta,w,d) in enumerate(banks):
 x=w/2;z=d/2;H=3.30+.25*j;f=.12
 for X,Z in [(0,0),(-1.0,-.65),(1.0,.65)]:
  p=at(cx,cz,theta,X,0,Z);B.append(bearing(T,N,p[0],p[2]))
 for X in [-.83,0,.83]:
  for Z in np.linspace(-z+.36,z-.36,13):
   p=at(cx,cz,theta,X,f,Z);R.append(roof(T,N,p[0],f,p[2],['cut_floor'],.025))
   R.append(clear(T,N,(np.array(p)+[0,.10,0]).tolist(),[0,1,0],2.18,'actual clear cut chamber circulation height'))
  for yy in [.32,1.5,2.21]:
   a=np.array(at(cx,cz,theta,X,yy,-z-.72));b=np.array(at(cx,cz,theta,X,yy,z+.72));delta=b-a;R.append(clear(T,N,a.tolist(),delta.tolist(),np.linalg.norm(delta),'actual complete two-sided open cut route'))
 for X in [-.39,.39]:
  for Z in np.linspace(-z+.35,z-.35,8):
   p=at(cx,cz,theta,X,f+.008,Z);R.append(roof(T,N,p[0],f+.008,p[2],['cut_bronze'],.015))
 for e in [-1,1]:
  X=e*x
  for Z in [-z+.65,0,z-.65]:
   R.append(inside_join(T,N,at(cx,cz,theta,X,H-.015,Z),['cut_cast','cut_roof']))
   R.append(inside_join(T,N,at(cx,cz,theta,X+e*.025,.48,Z),['cut_cast','cut_clay_tile']))
  for yy in [1.0,2.0]:
   a=np.array(at(cx,cz,theta,e*1.48,yy,-z-.55));b=np.array(at(cx,cz,theta,e*1.48,yy,-z+.02));R.append(hit(T,N,a.tolist(),(b-a).tolist(),.85,['cut_cast','cut_granite','cut_teal'],'actual bounded front mineral jamb'))
 for X in [-1.10,0,1.10]:
  for Z in np.linspace(-z+.2,z-.2,7):
   p=at(cx,cz,theta,X,H+.42,Z);R.append(roof(T,N,p[0],H+.42,p[2],['cut_roof']))
 R.append(area(T,N,['cut_roof'],H+.42,(w+1.06)*(d+.86),'actual opaque cut roof full projected plane area'))
append(row['file'],B,R)
Q={'scope':'Independent actual source-neutral model physical bearing, true volume contact, actual roof/route planes and protected local circulation. No source fit or actual city navigation/runtime claim.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],r['failures'][:5],flush=True)
assert Q['failureCount']==0
