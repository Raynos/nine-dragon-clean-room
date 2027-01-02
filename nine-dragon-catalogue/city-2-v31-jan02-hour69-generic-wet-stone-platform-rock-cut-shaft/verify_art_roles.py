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
def actual_ordered_closed_chunks(T,N,mat):
 # From exact emitted indexed triangle order: each closed shell terminates only when every undirected edge has exactly two incidences.
 # No model specification or source mesh required. This preserves separate adjoining wedge solids even when shared corners merge topological components.
 Q=T[N==mat];pts=np.rint(Q*1e6).astype('i8');edges=Counter();start=0;out=[];exposed=0;bad=0
 for i,tri in enumerate(pts):
  for j in range(3):
   e=tuple(sorted((tuple(tri[j]),tuple(tri[(j+1)%3]))));prev=edges[e];edges[e]+=1
   if prev==0:exposed+=1
   elif prev==1:exposed-=1
   elif prev==2:bad+=1
  if len(edges)>0 and not exposed and not bad:
   q=Q[start:i+1];out.append((q,q.min((0,1)),q.max((0,1))));start=i+1;edges=Counter();exposed=bad=0
 return out
_cache={}
def inside_join(T,N,point,materials):
 out=[]
 for mat in materials:
  key=(id(T),mat)
  if key not in _cache:_cache[key]=actual_ordered_closed_chunks(T,N,mat)+closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)+closed_chunks(T,N,mat,12)+(closed_sliding(T,N,mat,16) if mat in ('nave_red','nave_pale','nave_cast') else [])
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






def suite_components(T,N,materials):
 t=T[np.isin(N,materials)];return closed_components(t,np.full(len(t),'all'),'all')
def root_check(T,N,plants,base,material_bases=None):
 # Recover each independent actual foliage component from exact indexed triangles. Choose common positive interior points via parity.
 out=[];support=suite_components(T,N,base) if material_bases is None else None
 for ma in plants:
  for q,lo,hi in closed_components(T,N,ma):
   mid=(lo+hi)*.5;h=hi[1]-lo[1];candidates=[]
   for dy in [.15,.22,.31,.41]:
    for dx in [0,.08,-.08]:
     for dz in [0,.08,-.08]:
      p=[mid[0]+dx*(hi[0]-lo[0]),lo[1]+dy*h,mid[2]+dz*(hi[2]-lo[2])]
      if hit_inside_components([(q,lo,hi)],p):
       supp=hit_inside_components(support,p) if support is not None else bool(inside_join(T,N,p,material_bases)['pass'])
       if supp: candidates.append(p);break
     if candidates:break
    if candidates:break
   out.append({'role':'actual planted volume substrate contact','material':ma,'point':candidates[0]if candidates else mid.tolist(),'actual':bool(candidates),'pass':bool(candidates)})
 return out
row=M['models'][0];T,N,_=parse(row);B=[];R=[]
L=np.array([-6.6,-6.8,-7.5,-8.1,-8.0,-7.55,-7.1,-6.8,-6.4,-6.8,-7.2,-6.5,-6.0,-6.65]);U=np.array([6.2,6.5,6.9,7.6,7.25,7.75,8.0,8.2,7.8,7.4,7.7,6.75,6.45,6.4]);Z=np.linspace(-19.5,19.5,14)
mat=['yard_paver_buff','yard_paver_slate','yard_paver_warm','yard_paver_pale']
for i in range(13):
 for k in [.08,.25,.5,.75,.92]:
  x=((L[i]+L[i+1])*.5)*(1-k)+(U[i]+U[i+1])*.5*k;B.append(bearing(T,N,float(x),float((Z[i]+Z[i+1])*.5)))
 for j in range(3):
  t=(j+.5)/3;z=float(Z[i]*(1-t)+Z[i+1]*t);ks=[.046]+[(q+.38*(j%2))/9 for q in range(1,9)]+[.954]
  for a,b in zip(ks[:-1],ks[1:]):
   k=(a+b)*.5;x=float((L[i]*(1-t)+L[i+1]*t)*(1-k)+(U[i]*(1-t)+U[i+1]*t)*k)
   R.append(roof(T,N,x,1.6,z,mat,.004));R.append(clear(T,N,[x,1.66,z],[0,1,0],2.2,'actual completely open paving above each stone'))
 # Actual positive same-point paving/mortar and underlying continuous original local bearing volume.
 x=float((L[i]+L[i+1])*.25+(U[i]+U[i+1])*.25);z=float((Z[i]+Z[i+1])*.5+.17)
 hitmat=first(T,N,[x,1.9,z],[0,-1,0],.5)['material'];R.append(inside_join(T,N,[x,1.50,z],['yard_mortar',hitmat]));R.append(inside_join(T,N,[x,1.34,z],['yard_mortar','yard_core']));R.append(inside_join(T,N,[x,.30,z],['yard_core','yard_foundation']))
 for k in [.012,.988]:
  x=float((L[i]+L[i+1])*.5*(1-k)+(U[i]+U[i+1])*.5*k);z=float((Z[i]+Z[i+1])*.5)
  R.append(roof(T,N,x,1.82,z,['yard_coping'],.005));R.append(hit(T,N,[x,1.7,z],[0,-1,0],1.7,['yard_coping','yard_core','yard_edge'],'actual continuous mineral boundary'))
for x in [-2,-1,0,1,2]:
 for y in [1.66,2.4]:R.append(clear(T,N,[x,y,-20],[0,0,1],40,'true full longitudinal clear passage'))
append(row['file'],B,R)
row=M['models'][1];T,N,_=parse(row);B=[];R=[]
for x in np.linspace(-5.9,5.9,11):
 for z in np.linspace(-5.6,5.6,9):B.append(bearing(T,N,float(x),float(z)))
# Measured true dry floor perimeter and separate sunken lower basin, central shaft through its entire height.
for x in [.22,1.35,2.65,4.12]:
 for z in [-4.1,-2.0,0,2.0,4.1]:R.append(roof(T,N,x,1.56,z,['drain_stone'],.005));R.append(clear(T,N,[x,1.62,z],[0,1,0],2.0,'actual dry foot approach'))
for x in [-4.1,-2.7,-.9]:
 for z in [-1.6,-.7,.7,1.6]:R.append(surface(T,N,x,.40,z,['drain_wet'],.006))
for x in [-.8,.7,2.3,3.6]:
 for z in [-1.0,0,1.0]:R.append(clear(T,N,[x,29.8,z],[0,-1,0],26.9,'actual uninterrupted open vertical shaft'))
for x in [-.9,0,.9]:
 for y in [1.73,2.4,3.5]:R.append(clear(T,N,[x,y,6.90],[0,0,-1],4.1,'actual lower through-cut portal'))
 for y in [24.96,25.65,26.8]:R.append(clear(T,N,[x,y,-6.90],[0,0,1],3.7,'actual upper through-cut portal'))
 for z in [-5.9,-5.1,-4.2,-3.25]:R.append(roof(T,N,x,24.8,z,['drain_stone'],.008));R.append(clear(T,N,[x,24.88,z],[0,1,0],2.0,'actual complete clear upper threshold and landing'))
 for z in [4.9,5.7,6.15]:R.append(roof(T,N,x,1.56,z,['drain_stone'],.008))
for i,y in enumerate([5.7,11.6,17.4,23.2]):
 z=-2.55 if i%2==0 else 2.55
 for x in [-4.10,-3.4,-2.65]:
  for zz in [z-.88,z,z+.88]:R.append(roof(T,N,x,y,zz,['drain_stone'],.008));R.append(clear(T,N,[x,y+.07,zz],[0,1,0],1.85,'actual clear supported alternate ledge'))
 ma='drain_rock'
 R.append(inside_join(T,N,[-4.64,y-.25,z+.17],['drain_cast',ma]));R.append(inside_join(T,N,[-3.4,y-.08,z+.13],['drain_cast','drain_stone']))
 for zz in [z-.95,z+.95]:R.append(hit(T,N,[-3.4,y-.85,zz],[0,0,1],.24,['drain_yoke'],'actual underside diagonal support'))
for y in np.arange(1.80,24.8,.36):R.append(hit(T,N,[-3.75,float(y),0],[-1,0,0],.72,['drain_iron'],'actual static rung crossing'))
for y in [2.65,5.96,9.7,12.5,16.9,20.5,22.4,25.9,28.8]:
 for x,z,dx,dz in [(3.0,0,1,0),(-3.0,0,-1,0),(2.7,-2.9,0,-1),(2.7,2.9,0,1)]:R.append(hit(T,N,[x,y,z],[dx,0,dz],4.5,['drain_rock','drain_rock_dark','drain_shale','drain_iron','drain_yoke','drain_cast','drain_stone','drain_tile'],'actual closed side of rock-cut shaft'))
for x,z in [(-5.3,0),(5.3,0),(0,-5.3),(0,5.3)]:R.append(roof(T,N,x,30.93,z,['drain_stone'],.008))
append(row['file'],B,R)
Q={'scope':'Actual local static geometry: full paved circulation, true material bearing contact, shaft clear vertical volume, actual four ledges and lower/upper complete portal routes. No source fit, gameplay or engineering certification.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+chr(10));print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],r['failures'][:30],flush=True)
assert not Q['failureCount']
