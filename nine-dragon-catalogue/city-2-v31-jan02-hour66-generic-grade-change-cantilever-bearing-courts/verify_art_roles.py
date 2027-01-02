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
  if key not in _cache:_cache[key]=closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)+closed_chunks(T,N,mat,12)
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
# Actual local independently specified protected circulation and positive construction contacts.
row=M['models'][0];T,N,_=parse(row);B=[];R=[];x0=-9.;x1=6.4;L=3.2;H=9.36;n=28;d=(x1-x0)/n;r=(H-L)/n
f=lambda x:L+(H-L)*min(1,max(0,(x-x0)/(x1-x0)))
for x in [-12.3,-9.7,7.3,11.35]:
 for z in [-2.99,2.99]:
  B.append(bearing(T,N,x,z));R.append(inside_join(T,N,[x,f(x)-.53,z],['gang_foot','gang_jade']))
  R.append(inside_join(T,N,[x,f(x)-.32,math.copysign(2.57,z)],['gang_board','gang_jade']))
for x,y in [(x,L)for x in np.linspace(-12.75,-9.25,8)]+[(x,H)for x in np.linspace(6.65,11.75,10)]:
 for z in [-1.9,-1.2,0,1.2,1.9]:
  R.append(roof(T,N,x,y,z,['gang_board'],.010));R.append(clear(T,N,[x,y+.11,z],[0,1,0],2.18,'actual unobstructed public landing headroom'))
for i in range(n):
 x=x0+(i+.46)*d;y=L+(i+1)*r
 for z in [-1.90,-1.20,0,1.20,1.90]:
  R.append(roof(T,N,x,y,z,['gang_tread','gang_board'],.010));R.append(clear(T,N,[x,y+.11,z],[0,1,0],2.15,'actual unobstructed public stair headroom'))
 if i%2==0:
  x=x0+(i+.5)*d
  R.append(inside_join(T,N,[x,y-.46,0],['gang_rust','gang_board' if i%7==0 else 'gang_tread']))
  for z in [-2.99,2.99]:R.append(inside_join(T,N,[x,y-.60,z],['gang_rust','gang_dark']))
for x in [-12.3,-9.7,-6.5,-3.2,.10,3.5,7.3,11.35]:
 y=f(x);R.append(inside_join(T,N,[x,y+3.54,-3.18],['gang_bronze','gang_jade']))
 R.append(inside_join(T,N,[x,y-.41,-3.18],['gang_jade','gang_rust']))
for z in [-2.99,2.99]:
 for x in [7.34,11.31]:
  R.append(inside_join(T,N,[x,2.77,z],['gang_foot','gang_jade']))
  R.append(inside_join(T,N,[x,6.61,z],['gang_foot','gang_rust']))
append(row['file'],B,R)

row=M['models'][1];T,N,_=parse(row);B=[];R=[];Y=7.60
for z0,z1,front in [(-13,-1.1,8.0),(1.1,13,6.7)]:
 for x in np.linspace(-8.82,front-.40,10):
  for z in np.linspace(z0+.42,z1-.42,10):
   R.append(roof(T,N,x,Y,z,['yard_deck','yard_deck_warm','yard_deck_slate','yard_deck_treads'],.01));R.append(clear(T,N,[x,Y+.12,z],[0,1,0],2.14,'actual unobstructed paired platform path'))
for x in np.linspace(-8.8,-6.95,5):
 for z in np.linspace(-.82,.82,7):
  R.append(roof(T,N,x,Y,z,['yard_deck','yard_deck_warm','yard_deck_slate','yard_deck_treads'],.01));R.append(clear(T,N,[x,Y+.10,z],[0,1,0],2.20,'actual clear rear link between companion platforms'))
for x in np.linspace(-6.25,6.3,12):
 for z in [-.75,-.35,0,.35,.75]:
  R.append(clear(T,N,[x,Y+1.00,z],[0,-1,0],Y+1.16,'true unloaded open central slot, strict full vertical extent'))
for z,front in [(-11.1,8.0),(-6.5,8.0),(-2.35,8.0),(2.35,6.7),(6.5,6.7),(11.1,6.7)]:
 B.append(bearing(T,N,-9.1,z));R.append(inside_join(T,N,[-9.1,.51,z],['yard_wet','yard_mineral']))
 R.append(inside_join(T,N,[-9.1,6.50,z],['yard_trim','yard_mineral']))
 R.append(inside_join(T,N,[-4.50,7.30,z],['yard_steel','yard_wood']))
 R.append(inside_join(T,N,[front-1.25,7.30,z],['yard_steel','yard_wood']))
 a=-8.88;b=front-.25;xs=np.linspace(a+.18,b-.08,6)
 for j,x in enumerate(xs):
  R.append(inside_join(T,N,[x,3.85,z],['yard_steel','yard_trim']))
  if j<5:
   # Actual bronze diagonals embed in the lower trim and upper chord; positive contact witnesses a small step inside both beams.
   q=xs[j+1];lo=np.array([x,3.80 if j%2 else 7.12,z-.165]);hi=np.array([q,7.12 if j%2 else 3.80,z-.165]);P=lo+(hi-lo)*.012;Q=hi+(lo-hi)*.012
   R.append(inside_join(T,N,P.tolist(),['yard_bronze','yard_trim' if j%2 else 'yard_steel']))
   R.append(inside_join(T,N,Q.tolist(),['yard_bronze','yard_steel' if j%2 else 'yard_trim']))
append(row['file'],B,R)
row=M['models'][2];T,N,_=parse(row);B=[];R=[];lo=4.90;hi=8.40
for k,(a,b,Y) in enumerate([(-14.,-6.,hi),(-6.,6.,lo),(6.,14.,hi)]):
 for x in np.linspace(a+.5,b-.5,5):
  for z in [-5,-2.5,0,2.5,5]:
   B.append(bearing(T,N,x,z));R.append(inside_join(T,N,[x,.43,z],['archfoot_damp','archfoot_cast']))
 # Every segment of large exposed face is real solid pigment and joint penetration into core.
 xs=np.linspace(a,b,5 if k!=1 else 7)
 for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
  ma='archfoot_moss' if (i+k)%3!=2 else 'archfoot_weather'
  for sg in [-1,1]:
   R.append(inside_join(T,N,[(x0+x1)/2,1.12,sg*5.85],[ma,'archfoot_cast']))
   R.append(hit(T,N,[(x0+x1)/2,1.12,sg*6.80],[0,0,-sg],1.5,[ma],'actual visible cast-in-lift weathered face'))
 for x in np.linspace(a+.48,b-.48,11):
  for z in [-4.94,-3.8,-2.3,-.8,.8,2.3,3.8,4.94]:
   # Central court excludes independently defined solid stair envelopes.
   if k==1 and ((x<-.60 and abs(z+3.80)<.95)or(x>.60 and abs(z-3.80)<.95)):continue
   R.append(roof(T,N,x,Y,z,['archfoot_coping','archfoot_red','archfoot_paving'],.012))
   R.append(clear(T,N,[x,Y+.12,z],[0,1,0],2.24,'actual true upper and lower terrace circulation'))
for sg,z in [(-1,-3.8),(1,3.8)]:
 for i in range(18):
  x=sg*(.60+(6.-.60)*(i+.47)/18);y=lo+(hi-lo)*(i+1)/18
  for zz in [z-.52,z,z+.52]:
   R.append(roof(T,N,x,y,zz,['archfoot_coping'],.01));R.append(clear(T,N,[x,y+.12,zz],[0,1,0],2.15,'actual true stair access headroom'))
  R.append(inside_join(T,N,[x,y-.15,z],['archfoot_coping','archfoot_weather']))
 # Outward and inward broad side returns truly have fitted mineral solids outside the protected stair mouth.
 for zz in [-4.9,-1.3,1.3,4.9]:
  R.append(inside_join(T,N,[sg*13.96,1.0,zz],['archfoot_cast','archfoot_moss']))
  if abs(zz-z)>1.06:
   R.append(inside_join(T,N,[sg*6.03,lo+.60,zz],['archfoot_weather','archfoot_cast']))
append(row['file'],B,R)
Q={'scope':'Independent exported static geometry. Local bearing, true unobstructed walking routes and openings, exposed planes and positive closed-volume construction contacts. No actual gameplay, engineering or source fit.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],[{k:v for k,v in x.items()if k!='actual'}|{'actual':x['actual']if isinstance(x.get('actual'),(dict,float,int))or x.get('actual')is None else [bool(q)for q in x.get('actual',[])]}for x in r['failures'][:25]],flush=True)
assert Q['failureCount']==0
