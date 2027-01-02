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
  if key not in _cache:_cache[key]=closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)+closed_chunks(T,N,mat,12)+(closed_sliding(T,N,mat,16) if mat in ('portal_ochre','portal_cream') else [])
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
# Actual independent local support, exposed plane, route openings and material-volume checks.
row=M['models'][0];T,N,_=parse(row);B=[];R=[];a=.65;ang=1.50;ri=15.0;base=25.2;Y=[-.30,4.6,9.25,13.9,18.55,23.20,27.85]
def A(r,t,y=0):return np.array([r*math.cos(t),y,r*math.sin(t)])
for t in np.linspace(a+.05,a+ang-.05,25):
 for rad in [15.8,19.2,24.3]:
  p=A(rad,t);B.append(bearing(T,N,p[0],p[2]))
for j,(y0,y1) in enumerate(zip(Y,Y[1:])):
 ro=base-j*.68;ma='ring_wet' if j==0 else 'ring_damp' if j==1 else 'ring_ochre' if j==3 else 'ring_cast'
 for k in range(8):
  t=a+ang*(k+.5)/8
  # Angled ribs are embedded into actual core material.
  if ma!='ring_ochre':R.append(inside_join(T,N,A(ro-.10,t,(y0+y1)*.5).tolist(),[ma,'ring_ochre']))
  mp='ring_damp' if j<2 else 'ring_ochre'
  if ma!=mp:R.append(inside_join(T,N,A(ri+.07,t,(y0+y1)*.5).tolist(),[ma,mp]))
  p=A(ro+1.7,t,(y0+y1)*.5);R.append(hit(T,N,p.tolist(),(-A(1,t)).tolist(),2.1,['ring_ochre'],'actual exterior physical projecting angled rib'))
  # Broad upper level coping sampled outside next core and between buttress bays.
  t0=a+ang*k/8+.020;top=y1+.14 if j<5 else y1+.29;p=A(ro-.34,t0,top)
  R.append(roof(T,N,p[0],top,p[2],['ring_pale']if j<5 else ['ring_coping'],.025))
 # Exterior faces between ribs actual exposed course.
 for t in np.linspace(a+.025,a+ang-.025,8):
  # Use selected explicit boundary rays at each bay gap rather than possible rib shadowing.
  pass
 for k in range(8):
  t=a+ang*k/8+.022;p=A(ro+1.8,t,(y0+y1)*.5);R.append(hit(T,N,p.tolist(),(-A(1,t)).tolist(),2.3,[ma],'actual exterior broad solid cast course'))
  p=A(ri-.89,t,(y0+y1)*.5);R.append(hit(T,N,p.tolist(),A(1,t).tolist(),1.35,[ma],'actual interior continuous civil wall course'))
for t in np.linspace(a+.035,a+ang-.035,24):
 for rad in [15.70,18.0,21.1]:
  p=A(rad,t,28.14);R.append(roof(T,N,p[0],28.14,p[2],['ring_coping'],.026))
append(row['file'],B,R)

row=M['models'][1];T,N,_=parse(row);B=[];R=[]
for cx,cz,theta,D,H in [(-7.8,-.40,math.pi/2-.08,7.9,17.35),(0,0,math.pi/2+.02,9.1,19.15),(7.8,.80,math.pi/2+.13,10.3,21.10)]:
 x0=-2.7;x1=2.7;z0=-D*.5;z1=D*.5;levels=[5.30,10.90,H]
 def W(x,y,z):return [cx+x*math.sin(theta)+z*math.cos(theta),y,cz-x*math.cos(theta)+z*math.sin(theta)]
 for x in [x0+.22,x1-.22]:
  for z in [z0+.22,z1-.22]:
   p=W(x,0,z);B.append(bearing(T,N,p[0],p[2]));R.append(inside_join(T,N,W(x,.34,z),['frame_wet','frame_cast']))
 for j,y in enumerate(levels):
  # Actual uninterrupted central part of each independent floor, opposed exterior rails, upper bearing.
  for x in [-1.65,-.82,0,.82,1.65]:
   for z in [-D*.34,-D*.18,0,D*.18,D*.34]:
    p=W(x,y,z);R.append(roof(T,N,p[0],p[1],p[2],['frame_deck'],.014));R.append(clear(T,N,W(x,y+.12,z),[0,1,0],2.20,'actual open clear central frame floor'))
  for x in [x0+.22,x1-.22]:
   for z in [z0+.22,z1-.22]:
    R.append(inside_join(T,N,W(x,y-.50,z),['frame_dark','frame_cast']))
    R.append(inside_join(T,N,W(x,y-.32,z),['frame_jade','frame_deck']))
   # Diagonal composes actual material overlap with each upright, not screen approximation.
   L=.40 if j==0 else levels[j-1]+.12
   aa=np.array([x,L,z0+.22]);bb=np.array([x,y-.51,z1-.22])
   cc=np.array([x,L+.13,z1-.22]);dd=np.array([x,y-.62,z0+.22])
   for A0,A1,ma in [(aa,bb,'frame_rust'),(cc,dd,'frame_bronze')]:
    for p in [A0+(A1-A0)*.018,A1+(A0-A1)*.018]:R.append(inside_join(T,N,W(*p),[ma,'frame_cast']))
 for y in [1.3,3.1]:
  # Ground central longitudinal path deliberately ends before actual rear shear wall.
  start=W(0,y,z1-.18);end=W(0,y,z0+.95);v=np.asarray(end)-np.asarray(start);R.append(clear(T,N,start,v.tolist(),float(np.linalg.norm(v)),'actual unobstructed lower central cell interior'))
# Adjacent three independent cell frames are physically separate, not a falsely joined original assembly.
for x in [-3.88,3.90]:
 for z in [-1,0,1]:
  R.append(clear(T,N,[x,-.12,z],[0,1,0],22.5,'actual inter-cell vertical structural separating gap'))
append(row['file'],B,R)

row=M['models'][2];T,N,_=parse(row);B=[];R=[];Y=8.9
for x in [-6.6,0,6.6]:
 for z in [-3.10,3.10]:
  B.append(bearing(T,N,x,z));R.append(inside_join(T,N,[x,.44,z],['portal_wet','portal_cast']))
  R.append(inside_join(T,N,[x,Y-.61,z],['portal_cast','portal_ochre']))
  R.append(inside_join(T,N,[x,Y-.46,z],['portal_cast','portal_deck']))
# Actual lower paired portals and full open route between each separate supporting frame.
for x in [-4.7,-3.25,-1.82,1.82,3.25,4.7]:
 for y in [1.25,3.50,6.50]:
  R.append(clear(T,N,[x,y,-4.10],[0,0,1],8.2,'actual open lower underdeck portal through gap'))
for x in np.linspace(-7.8,7.8,19):
 for z in [2.0,2.55]:
  R.append(roof(T,N,x,Y,z,['portal_deck'],.012));R.append(clear(T,N,[x,Y+.10,z],[0,1,0],2.20,'actual main service floor clear approach'))
xc=-3.60;r=2.10;ro=2.65
for base,spring,top in [(Y,11.20,14.30),(14.30,16.45,19.50)]:
 for x in [xc-1.40,xc-.70,xc,xc+.70,xc+1.40]:
  for dy in [1.1,2.0,3.0]:
   R.append(clear(T,N,[x,base+dy,-3.48],[0,0,1],4.15,'actual two-grade clear arched through opening'))
 for z in [-3.04,.42]:
  for sg in [-1,1]:
   x=xc+sg*(ro-.28);R.append(inside_join(T,N,[x,spring+.04,z],['portal_cast','portal_ochre']))
   R.append(inside_join(T,N,[xc+sg*2.61,spring+.03,z],['portal_cream','portal_ochre']))
  R.append(inside_join(T,N,[xc+.075,spring+ro-.09,z],['portal_cast','portal_ochre']))
 for x in np.linspace(-6.78,-.50,11):
  for z in [-2.62,-1.2,.02]:
   # Lower top has upper arch frame; sample only between structural posts and avoid the next vertical columns.
   if top==14.30 and (abs(x-(xc-ro+.28))<.59 or abs(x-(xc+ro-.28))<.59)and any(abs(z-zz)<.42 for zz in [-3.04,.42]):continue
   R.append(roof(T,N,x,top,z,['portal_deck'],.012))
# Sloped real mixed roof closed volume and independent bearing legs. Real roof plane above protected route.
NN=np.where(np.isin(N,['portal_red','portal_beam']),'mixed_canopy',N)
for x in [.73,7.15]:
 for z in [-3.02,3.13]:
  R.append(inside_join(T,NN,[x,13.01,z],['portal_jade','mixed_canopy']))
for x in np.linspace(.45,7.50,15):
 for z in [-3.30,-2.2,-1.1,.90,2.1,3.30]:
  y=12.96+.87*(1-abs(z)/3.58);R.append(roof(T,N,x,y,z,['portal_red'],.015))
for x in [1.3,2.6,4.,5.4,6.6]:
 for z in [-2.25,-1.1,0,1.1,2.25]:
  R.append(clear(T,N,[x,Y+.13,z],[0,1,0],2.5,'actual independent open canopy clear walking area'))
append(row['file'],B,R)
Q={'scope':'Independent actual exported static geometry proof of bearing, real exposed planes, positive closed-volume construction contacts, open frames and actual protected local routes; not source fit, engineering or gameplay.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+chr(10));print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],[{k:v for k,v in x.items()if k!='actual'}|{'actual':x['actual']if isinstance(x.get('actual'),(dict,float,int))or x.get('actual')is None else [bool(q)for q in x.get('actual',[])]}for x in r['failures'][:32]],flush=True)
assert Q['failureCount']==0
