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





row=M['models'][0];T,N,_=parse(row);B=[];R=[]
for x in np.linspace(-1.7,1.7,7):
 for z in np.linspace(-1.6,1.6,6):B.append(bearing(T,N,float(x),float(z)))
for point,ma in [([0,1.10,0],['head_base','head_weather']),([0,1.76,0],['head_weather','head_cast']),([0,2.4,0],['head_cast','head_jade']),([0,9.65,0],['head_cast','head_pale']),([1.0,10.37,0],['head_pale','head_clay']),([2.2,11.045,0],['head_pale','head_cast']),([3.2,11.84,0],['head_cast','head_jade']),([3.8,12.09,0],['head_jade','head_pale']),([3.95,12.67,0],['head_pale','head_steel']),([4.55,12.86,0],['head_steel','head_deck']),([4.85,13.55,0],['head_deck','head_pale'])]:
 R.append(inside_join(T,N,point,ma))
for x in np.linspace(-1.7,5.2,13):
 for z in np.linspace(-2.55,2.55,11):R.append(roof(T,N,float(x),13.79,float(z),['head_pale'],.012))
for z in [-1.14,1.14]:
 R.append(inside_join(T,N,[1.15,9.12,z],['head_steel','head_ochre']))
 R.append(inside_join(T,N,[4.15,12.46,z],['head_steel','head_ochre']))
for x in [2.45,3.2,3.95,4.65,5.22]:
 for z in [-1.5,0,1.5]:
  R.append(clear(T,N,[x,.22,z],[0,1,0],7.0,'actual clear lower overhang space'))
append(row['file'],B,R)
def pos(r,a,y=0):return [r*math.cos(a),y,r*math.sin(a)]
row=M['models'][1];T,N,_=parse(row);B=[];R=[]
ri,ro=10,15.8;start=-.90;period=.375;land=.22;rise=.84;steps=6
for k in range(5):
 a=start+k*period;b=a+land;h=2.0+k*rise;mid=(a+b)*.5
 for r in [9.55,9.83,14.55]:
  for ang in ([mid] if r>14 else [a+.035,mid,b-.035]):
   x,_,z=pos(r,ang);B.append(bearing(T,N,x,z))
 R.append(inside_join(T,N,pos(14.55,mid,.46),['rise_base','rise_cast']))
 R.append(inside_join(T,N,pos(14.55,mid,.78),['rise_jade','rise_cast']))
 R.append(inside_join(T,N,pos(14.55,mid,h-.62),['rise_pale','rise_cast']))
 R.append(inside_join(T,N,pos(9.41,mid,h*.50),['rise_brick','rise_cast']))
 R.append(inside_join(T,N,pos(9.395,mid,.39+.018),['rise_base','rise_brick']))
 R.append(inside_join(T,N,pos(14.55,mid,h-.38),['rise_pale','rise_cast']))
 R.append(inside_join(T,N,pos(13.55,mid,h-.075),['rise_deck','rise_cast']))
 R.append(inside_join(T,N,pos(9.99,mid,h-.43),['rise_brick','rise_pale']))
 for ang in np.linspace(a+.014,b-.014,9):
  for r in [10.9,11.6,12.45,13.25,14.13,15.0]:
   p=pos(r,float(ang),h);R.append(roof(T,N,p[0],h,p[2],['rise_deck'],.014));R.append(clear(T,N,[p[0],h+.035,p[2]],[0,1,0],2.2,'clear local curved elevated street'))
  for r,y,name in [(10.02,h+.92,'rise_pale'),(15.73,h+.77,'rise_pale')]:
   p=pos(r,float(ang),y);R.append(roof(T,N,p[0],y,p[2],[name],.025))
 if k<4:
  d=(period-land)/steps
  for i in range(steps):
   t=b+i*d;u=t+d;y=h+rise*(i+1)/steps
   for ang in [t+.35*d,t+.70*d]:
    for r in [10.9,12.4,14.1,15.0]:
     p=pos(r,ang,y);R.append(surface(T,N,p[0],y,p[2],['rise_deck'],.013));R.append(clear(T,N,[p[0],y+.04,p[2]],[0,1,0],2.2,'clear actual rising stair treads'))
   R.append(inside_join(T,N,pos(12.5,(t+u)*.5,y-.07),['rise_cast','rise_deck']))
append(row['file'],B,R)
row=M['models'][2];T,N,_=parse(row);B=[];R=[];A=[-.70,-.35,0,.35,.70]
for r in [10.5,17.4]:
 for t in A:
  x,_,z=pos(r,t);B.append(bearing(T,N,x,z))
  for y,ma in [(.80,'crescent_base'),(1.43,'crescent_pale'),(1.92,'crescent_jade'),(7.75,'crescent_oxide'),(11.10,'crescent_pale')]:
   R.append(inside_join(T,N,pos(r,t,y),['crescent_cast',ma]))
  R.append(inside_join(T,N,pos(r,t,11.56),['crescent_pale','crescent_steel']))
  R.append(inside_join(T,N,pos(r,t,11.83),['crescent_oxide','crescent_steel']))
  R.append(inside_join(T,N,pos(r,t,12.26),['crescent_cast','crescent_oxide']))
  R.append(inside_join(T,N,pos(r,t,13.08),['crescent_jade','crescent_cast']))
  R.append(inside_join(T,N,pos(r,t,13.66),['crescent_pale','crescent_jade']))
for a,b in zip(A[:-1],A[1:]):
 mid=(a+b)*.5
 for y in [2,4,7,10]:
  p=pos(8.9,mid,y);v=[math.cos(mid),0,math.sin(mid)];R.append(clear(T,N,p,v,10.25,'true radial through-route between both curved columns'))
 for ang in np.linspace(a+.022,b-.022,6):
  for r in [9.75,11.5,13,14.5,16.1,18.2]:
   p=pos(r,float(ang),14.97);R.append(roof(T,N,p[0],14.97,p[2],['crescent_deck'],.013));R.append(inside_join(T,N,pos(r,float(ang),14.69),['crescent_cast','crescent_deck']))
 for r in [10.5,17.4]:
  # Longitudinal straight chord intersects curved deck near ends at exact shared local witness.
  p=np.asarray(pos(r,a+.015,14.10))*.88+np.asarray(pos(r,b-.015,14.10))*.12
  R.append(inside_join(T,N,p.tolist(),['crescent_steel','crescent_cast']))
append(row['file'],B,R)
Q={'scope':'Independent exported static architectural bearing joins, exposed surface and local through route tests. No source position, engineering or gameplay.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+chr(10));print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],r['failures'][:20],flush=True)
assert not Q['failureCount']
