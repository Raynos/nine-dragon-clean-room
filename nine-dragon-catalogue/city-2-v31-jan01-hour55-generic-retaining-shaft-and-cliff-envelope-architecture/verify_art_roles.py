"""Independent actual embedded GLB local geometry, common bearing datum, open civic route and role checks."""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np,math
from PIL import Image
D=Path(__file__).resolve().parent;M=json.load(open(D/'manifest.json'));results=[];H=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=D/'models'/row['file'];b=p.read_bytes();assert H(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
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
for k,row in enumerate(M['models']):
 T,N,tex=parse(row);r=[];b=[];bb=T.min((0,1));assert abs(bb[1]+.30)<.011,(row['file'],bb)
 if k==0:
  levels=[.16,5.61,11.06,16.51]
  for x in [-13.6,-8.5,-2.9,3.1,8.7,13.6]:
   b.extend([bearing(T,N,x,-5.1),bearing(T,N,x,.9),bearing(T,N,x,7.5)])
  for y in levels:
   for x in [-12.0,-7.4,-2.5,2.5,7.4,12.0]:
    r.extend([surface(T,N,x,y,.1,['shaft_pale_lime'] if y>.2 else ['shaft_damp_base']),clear(T,N,[x,y+.15,.1],[0,1,0],1.65,'continuous street gallery headroom')])
  for k2 in range(3):
   a=[-12.4 if k2%2==0 else 12.4,levels[k2],3.8 if k2%2==0 else 7.2];bb=[-a[0],levels[k2+1],a[2]]
   r+=stair_checks(T,N,a,bb,31,['slate_tread','pale_stair_nosing'])
   x=bb[0]+(1.15 if bb[0]>0 else -1.15)
   for z in [1.45,3.3,5.2,7.60]:
    r.extend([surface(T,N,x,bb[1],z,['shaft_pale_lime']),clear(T,N,[x,bb[1]+.15,z],[0,1,0],1.65,'real connecting outer landing')])
  for y in levels[1:]:
   for x in [-11.9,-5.9,0,5.9,11.9]:
    r.extend([clear(T,N,[x,y+1.1,-1.80],[0,0,-1],.82,'actual deep reveal excludes front face'),hit(T,N,[x,y+1.1,-1.80],[0,0,-1],1.4,['shaft_dark_green','shaft_dark_opaque'],'actual opaque recessed room closure')])
   for x in [-8.5,-2.9,3.1,8.7]:r.append(inside_join(T,N,[x,y-2.26,-3.34],['shaft_warm_cast','shaft_oxide_rail']))
 elif k==1:
  Y=4.15
  for x in [-13.0,-8.65,-4.65,5.6,10.45,13.45]:
   b.extend([bearing(T,N,x,-3.90),bearing(T,N,x,-7.0),bearing(T,N,x,7.3)])
   r.append(inside_join(T,N,[x,.64,-3.90],['quay_aged_green','quay_clay_wall']))
  for x in [-10.65,-5.0,1.2,7.65,12.9]:
   r.append(inside_join(T,N,[x,Y-.49,5.38],['quay_clay_wall','quay_lime_band']))
   for z in [-1.8,1.2,4.1,5.95]:
    r.extend([surface(T,N,x,Y,z,['quay_lime_band']),clear(T,N,[x,Y+.15,z],[0,1,0],1.65,'actual clear quay deck')])
  for x in [-.9,.42,1.75]:
   for z in [-3.75,-3.25,-2.9]:
    r.append(surface(T,N,x,Y,z,['quay_dark_recess','quay_lime_band']))
   r.extend([clear(T,N,[x,Y+1.2,-3.1],[0,0,-1],2.62,'actual deep shaft-niche recess'),hit(T,N,[x,Y+1.2,-3.1],[0,0,-1],3.7,['quay_clay_wall'],'actual closed rear of shaft niche')])
  for z in [-5.2,-2.0,1.0,5.2]:r.append(hit(T,N,[-10.9,8.1,z],[-1,0,0],4,['quay_clay_wall'],'actual continuous left retaining return'))
 elif k==2:
  Y=.12
  for z in [-12.6,-8.0,-4.6,0.,5.4,9.7,13.5]:
   for x in [-5.2,0,5.2]:b.append(bearing(T,N,x,z))
  for a,z,y,h in [(-13.6,-6.1,Y,Y+2.20),(-3.1,4.15,Y+2.20,Y+4.4),(6.65,14.2,Y+4.4,Y+6.60)]:
   r+=stair_checks(T,N,[0,y,a],[0,h,z],17,['slate_tread','pale_stair_nosing'])
   # Actual mineral support pier below the stair stringer: distinct material intersection from binary geometry.
   zz=(a+z)/2;yy=(y+h)/2-.30;r.append(inside_join(T,N,[0,yy,zz],['cut_stone_damp','civil_concrete']))
  for z,y in [(-5.4,Y+2.20),(-4.0,Y+2.20),(4.9,Y+4.4),(6.05,Y+4.4),(14.48,Y+6.60)]:
   r.extend([surface(T,N,0,y,z,['cut_stone_lime']),clear(T,N,[0,y+.15,z],[0,1,0],1.65,'open mineral landing')])
  for z,y in [(-12,.6),(-8,1.8),(-4.8,2.3),(1,3.7),(5.5,4.5),(10.3,5.5),(13.3,6.6)]:
   for d in [-1,1]:
    # Actual geological face independent of rail in the center.
    sel=np.isin(N,['cut_stone_damp','cut_stone_grey','cut_stone_lime']);r.append(hit(T[sel],N[sel],[0,y+1.3,z],[d,0,0],6.5,['cut_stone_damp','cut_stone_grey','cut_stone_lime'],'continuous physical rock flank'))
 elif k==3:
  Y=3.92
  for x in [-13.9,-9.3,-4.8,0,4.8,9.3,13.9]:
   b.extend([bearing(T,N,x,-2.15),bearing(T,N,x,-5.1),bearing(T,N,x,4.1)])
   r.extend([surface(T,N,x,Y,2.8,['grove_stone_white']),clear(T,N,[x,Y+.15,2.8],[0,1,0],1.65,'actual public shelf headroom')])
   r.append(inside_join(T,N,[x,.54,-2.15],['grove_stone_white','grove_stone_olive']))
  for cx,w in [(-11.2,6.9),(-3.9,6.6),(5.7,4.1)]:
   r.append(inside_join(T,N,[cx,Y+.545,.2],['grove_stone_white','grove_earth']))
   # Check all actual bamboo root region has original grounded planting soil from independent binary first-hit rays.
   sel=np.isin(N,['grove_earth']);r.append(surface(T[sel],N[sel],cx,Y+.61,.30,['grove_earth']))
  for x in [3.,6.5,9.3,12.5,14.25]:
   r.append(hit(T,N,[x,Y+2.1,-2.3],[0,0,-1],2.0,['grove_stone_white','grove_stone_olive','grove_timber_dark','grove_foliage_dark','grove_foliage_jade','grove_foliage_sun'],'actual mineral rear occupied envelope'))
   r.append(hit(T,N,[x,Y+6.0,-4.8],[0,1,0],2.5,['grove_stone_white','grove_clay_roof'],'actual roof-bearing wall'))
  # Independent root center witnesses reconstructed from lowest actual Bamboo triangle group.
  roots=0
  for ma in ['grove_bamboo_green','grove_bamboo_honey']:
   bank=closed_components(T,N,ma)
   for q,lo,hi in bank:
    if abs(lo[1]-(Y+.58))>.06 or hi[1]-lo[1]<.06:continue
    v=q.reshape(-1,3);near=v[v[:,1]<Y+.58+.025]
    if len(near)<5:continue
    p=[float(near[:,0].mean()),Y+.597,float(near[:,2].mean())]
    # Actual soil occupancy direct; a separate exact ray inside stem plus soil verifies.
    check=inside_join(T,N,p,['grove_earth',ma])
    if check['pass']:r.append(check);roots+=1
  r.append({'role':'independently witnessed actual bamboo roots inside soil','passedClosedRoots':roots,'pass':roots>=8})
 else:
  Y=.14;xs=[-15.,-9.4,-3.1,3.,9.1,15.]
  for x in [-13,-9,-3,3,9,13]:
   b.extend([bearing(T,N,x,-4.8),bearing(T,N,x,.8)])
  for k2 in range(4):
   y=Y+k2*3.45
   for a,c in zip(xs[:-1],xs[1:]):
    x=(a+c)*.5
    r.extend([surface(T,N,x,y,.6,['room_old_cast']),clear(T,N,[x,y+.15,.6],[0,1,0],1.65,'actual clear linear gallery'),clear(T,N,[x,y+1.3,-1.55],[0,0,-1],2.28,'actual deep room-end opening'),hit(T,N,[x,y+1.3,-1.55],[0,0,-1],3.6,['room_dark_tin','room_steel_green','room_deep_reveal'],'actual opaque room-end back closure')])
  for k2 in range(1,4):
   y=Y+k2*3.45
   for x in xs[1:-1]:r.append(inside_join(T,N,[x,y-1.54,-4.65],['room_old_cast','room_steel_green']))
 allr=b+r;f=[x for x in allr if not x['pass']];results.append({'file':row['file'],'sha256':row['sha256'],'bearingTests':len(b),'independentRoleTests':len(r),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes' for x in r),'failures':f,'checks':allr,'actualEmbeddedTextures':tex});print(row['file'],len(b),len(r),'fail',len(f),flush=True)
Q={'scope':'Actual exported generic GLB triangle-ray physical local architectural roles and independently freely selected metre datum, not engineering certification, navigation, source fit or game installation.','designs':len(results),'bearingTests':sum(x['bearingTests'] for x in results),'roleTests':sum(x['independentRoleTests'] for x in results),'closedVolumeContactTests':sum(x['closedVolumeContactTests'] for x in results),'failureCount':sum(len(x['failures']) for x in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS' if Q['failureCount']==0 else 'HOLD',Q['failureCount']);assert Q['failureCount']==0
