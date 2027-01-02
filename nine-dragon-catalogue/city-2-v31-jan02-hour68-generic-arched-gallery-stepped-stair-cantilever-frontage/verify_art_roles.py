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



row=M['models'][0];T,N,_=parse(row);B=[];R=[];X=6.95;D=3.95;G=4.46;N0=6
for x in np.linspace(-6.6,6.6,11):
 for z in [-3.75,-2.0,0,2,3.75]:B.append(bearing(T,N,float(x),z))
for k in range(N0):
 y=.25+k*G;top=y+G
 for x in [-6.6,0,6.6]:
  R.append(inside_join(T,N,[x,y+.10,3.50],['gallery_cast','gallery_deck']))
  R.append(inside_join(T,N,[x,y+.62,3.82],['gallery_cast','gallery_jade']))
  R.append(inside_join(T,N,[x,top-.47,3.50],['gallery_cast','gallery_pale']))
 for x in [-5.3,-3.3,0,3.3,5.3]:
  R.append(inside_join(T,N,[x,y+.11,-3.58],['gallery_cast','gallery_deck']))
 for xc in [-3.24,3.24]:
  for sg in [-1,1]:
   R.append(inside_join(T,N,[xc+sg*2.22,y+.12,3.50],['gallery_pale','gallery_deck']))
   # Genuine extrados edge seated into actual distinct cast side pier, sample strictly inside wedge and side bearing.
   R.append(inside_join(T,N,[xc+sg*2.411,y+1.36,3.5],['gallery_red' if sg>0 else 'gallery_pale','gallery_cast']))
  for x in np.linspace(xc-1.24,xc+1.24,7):
   for dy in [1.42,1.72,2.10,2.46]:
    R.append(clear(T,N,[float(x),y+dy,2.52],[0,0,1],1.94,'actual clear double arch aperture above solid rail'))
  # true local interior front gallery deck and open standing clearance with no original inter-level stair claim
  for x in np.linspace(xc-1.5,xc+1.5,5):
   for z in [-1.9,-.7,.6,1.9,2.6]:
    R.append(roof(T,N,float(x),y+.14,z,['gallery_deck'],.012))
    R.append(clear(T,N,[float(x),y+.23,z],[0,1,0],2.35,'actual local clear floor gallery'))
top=.25+N0*G
for x in np.linspace(-6.7,6.7,9):
 for z in np.linspace(-3.75,3.75,7):R.append(roof(T,N,float(x),top+.23,float(z),['gallery_deck'],.014))
append(row['file'],B,R)

row=M['models'][1];T,N,_=parse(row);B=[];R=[];G=2.95;N0=8;L=6.4;W=1.70;B0=.70;zs=[-1.23,1.23]
for x in [-5.36,5.36]:
 for z in [-2.63,2.63]:
  B.append(bearing(T,N,x,z))
  R.append(inside_join(T,N,[x,.48,z],['stair_wet','stair_jade']))
for x in [-4.8,-2.4,0,2.4,4.8]:
 for z in [-4.35,-3.50]:B.append(bearing(T,N,x,z))
for k in range(N0+1):
 y=B0+k*G;right=k%2==1;x=4.19 if right else -4.19;sg=1 if right else -1
 for z in [-2.63,2.63]:R.append(inside_join(T,N,[sg*5.36,y-.26,z],['stair_jade','stair_dark']))
 for z in [-1.90,1.90]:R.append(inside_join(T,N,[x,y-.22,z],['stair_oxide','stair_landing']))
 for xq in [x-.43,x,x+.43]:
  for z in np.linspace(-1.65,1.65,12):
   R.append(roof(T,N,xq,y,float(z),['stair_landing'],.012))
   R.append(clear(T,N,[xq,y+.12,float(z)],[0,1,0],2.3,'clear true full-width alternating stair landing'))
for k in range(N0):
 y=B0+k*G;z=zs[k%2];sg=1 if k%2==0 else -1;start=-3.2 if sg>0 else 3.2;run=L/16;rise=G/16
 for j in range(16):
  X=start+sg*(j+.5)*run;Y=y+(j+1)*rise
  for zz in [-.45,0,.45]:
   R.append(roof(T,N,X,Y,z+zz,['stair_tread'],.012));R.append(clear(T,N,[X,Y+.13,z+zz],[0,1,0],2.15,'actual full stair tread headroom'))
  if j%2==0:
   R.append(inside_join(T,N,[X,Y-.39,z],['stair_tread','stair_oxide']))
   for s in [-1,1]:R.append(inside_join(T,N,[X,Y-.53,z+s*(W/2-.05)],['stair_dark','stair_oxide']))
append(row['file'],B,R)

row=M['models'][2];T,N,_=parse(row);B=[];R=[];X=5.65;G=4.9;B0=3.15
for x in np.linspace(-5.40,5.40,11):
 for z in [-3.1,-2.25,-1.0]:B.append(bearing(T,N,float(x),z))
for x in [-4.35,0,4.35]:R.append(inside_join(T,N,[x,.58,-3.14],['wing_cast','wing_pale']))
for k in range(5):
 y=B0+k*G;depth=[3.0,3.4,3.85,3.5,3.18][k];front=depth-.72
 for x in [-4.11,4.11]:
  R.append(inside_join(T,N,[x,y-.40,1.3],['wing_steel','wing_cast']))
  R.append(inside_join(T,N,[x,y-.62,1.3],['wing_steel','wing_rust']))
  R.append(inside_join(T,N,[x,y-2.49,-.94],['wing_cast','wing_gold']))
  R.append(inside_join(T,N,[x,y-2.48,-.94],['wing_gold','wing_rust']))
  R.append(inside_join(T,N,[x,y-.63,depth-.14],['wing_steel','wing_rust']))
 for x in np.linspace(-5.3,5.3,15):
  for z in [depth-.10,depth+.10]:
   R.append(roof(T,N,float(x),y+.055,z,['wing_floor'],.012));R.append(clear(T,N,[float(x),y+.15,z],[0,1,0],2.30,'actual open outer standing gallery'))
 for i,(a,b,z) in enumerate([(-5.43,-2.28,front-.55),(-2.28,2.28,front),(2.28,5.43,front-.40)]):
  C=(a+b)*.5;w=(b-a-.6)*.5;lo=y+.05;hi=y+3.53+[0,.16,.08][i]
  for u in [-1,1]:
   xx=C+u*(w*.5+.04)
   for dy in [1.12,1.64,2.44]:
    R.append(hit(T,N,[xx,lo+dy,z+.51],[0,0,-1],1.0,['wing_dark','wing_timber','wing_pale'],'actual recessed opaque window face'))
  for x in [a+.33,C,b-.33]:
   R.append(roof(T,N,x,hi+.13,z-.4,['wing_roof'],.012))
top=B0+5*G
for x in np.linspace(-5.5,5.5,8):
 for z in [-3,-2,-1]:R.append(roof(T,N,float(x),top+.45,z,['wing_pale'],.012))
append(row['file'],B,R)
Q={'scope':'Independent actual exported static geometry proof; true arch apertures, bearing connections, open gallery floors, continuous switchback stairs, closed opaque window faces and roof planes. Not engineering, original placement, game collision or playability.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+chr(10));print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'], [{k:v for k,v in x.items()if k!='actual'}|{'actual':x['actual']if isinstance(x.get('actual'),(dict,float,int))or x.get('actual')is None else [bool(q)for q in x.get('actual',[])]}for x in r['failures'][:25]],flush=True)
assert Q['failureCount']==0
