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
  for x in [-13,-8.4,-3.6,2.2,7.7,12.9]:
   b.extend([bearing(T,N,x,-1.1),bearing(T,N,x,-6.50)])
   for z in [-1.15,-.60]:
    r.extend([surface(T,N,x+.18,1.38,z,['geology_wet_stone']),clear(T,N,[x+.18,1.55,z],[0,1,0],1.65,'edge-walk head clearance')])
   r.append(inside_join(T,N,[x+.025,.22,-4.85],['geology_deep_joint','anchor_rust_red']))
   sel=np.isin(N,['geology_strata','geology_deep_joint']);r.append(hit(T[sel],N[sel],[x,2.52,-1.70],[0,0,-1],5.0,['geology_strata','geology_deep_joint'],'actual continuous mineral backing behind independent greenery/anchors'))
 elif k==1:
  for x in [-14.25,-7.15,0,7.25,14.30]:
   b.extend([bearing(T,N,x,1.65),bearing(T,N,x,-7),bearing(T,N,x,3.7)])
   r.extend([surface(T,N,x+.35,8.05,-1.75,['waterline_damp_cast']),clear(T,N,[x+.35,8.20,-1.75],[0,1,0],1.65,'upper apron sky clearance'),clear(T,N,[x+.35,.26,3.7],[0,1,0],1.65,'lower waterfront route headroom')])
   r.append(inside_join(T,N,[x,.62,1.65],['waterline_slate','waterline_green_steel']))
  r+=stair_checks(T,N,[-15,.12,6.92],[12.5,8.05,6.92],34,['slate_tread','pale_stair_nosing'])
  for z in [3.0,4.0,5.5,6.92,7.65]:
   r.extend([surface(T,N,14.11,8.05,z,['waterline_old_granite']),clear(T,N,[14.11,8.2,z],[0,1,0],1.65,'continuous upper connector headroom')])
  for x in [-12.5,-4.2,4.2,12.5]:
   r.extend([clear(T,N,[x,9.25,-5.25],[0,0,-1],2.2,'actual recessed workshop access'),hit(T,N,[x,9.25,-5.25],[0,0,-1],3.3,['waterline_damp_cast'],'real recess back wall')])
 elif k==2:
  for t in np.linspace(-1.45,1.4,9):
   x,z=polar(8.0,t);b.append(bearing(T,N,x,z))
  for k2 in range(3):
   a=-1.54+k2*.79
   for i in range(14):
    t=a+(i+.5)*.65/14;y=.95+k2*2.12+(i+1)*2.12/14;x,z=polar(10.45,t)
    r.extend([surface(T,N,x,y,z,['rim_dark_granite','rim_mineral_light']),clear(T,N,[x,y+.15,z],[0,1,0],1.65,'actual tower-rim stair headroom')])
   x,z=polar(10.45,a+.65+.07);y=.95+(k2+1)*2.12;r.extend([surface(T,N,x,y,z,['rim_mineral_light']),clear(T,N,[x,y+.15,z],[0,1,0],1.65,'real curved intermediate landing')])
   t=a+1.5*.65/14;yt=.95+k2*2.12+2*2.12/14;x,z=polar(8.80,t);r.append(attach(T,N,[x,max(.18,yt-1.68)+.05,z],['rim_mineral_damp','rim_oxide_red'],.24))
  x,z=polar(10.45,-1.59);r.append(surface(T,N,x,.95,z,['rim_mineral_light']));x,z=polar(10.45,.99);r.append(surface(T,N,x,7.31,z,['rim_mineral_light']))
 elif k==3:
  for x in [-13.8,-10.3,-4.45,1.22,7.1,12.,13.8]:
   for z in [-5.2,0.2,4.3]:b.append(bearing(T,N,x,z))
  for x in [-4.45,7.1]:
   r.extend([clear(T,N,[x,1.6,.3],[0,0,-1],4.55,'actual open service room entry'),surface(T,N,x,.155,-2.8,['garden_stone']),hit(T,N,[x,1.6,.3],[0,0,-1],5.3,['garden_wall_damp'],'actual room recess back')])
  for x in [-10.3,1.22,12.01]:
   r.append(hit(T,N,[x,1.6,.2],[0,0,-1],2.6,['garden_opaque_olive','garden_oiled_timber'],'actual closed opaque door'))
  for x in [-12,-8,-3,1,5,9,13]:
   r.extend([surface(T,N,x,.12,4.4,['garden_stone']),clear(T,N,[x,.25,4.4],[0,1,0],1.65,'open garden front route')])
   r.append(hit(T,N,[x,4.56,-3],[0,1,0],2.8,['garden_tile_roof','garden_oiled_timber'],'actual open roof cover'))
  for x in [-13.8,-8.4,3.27,9.11,13.8]:r.append(attach(T,N,[x,4.52,-5.78],['garden_wall_lime','garden_oiled_timber'],.20))
 else:
  for x in [-13.,-6.5,0,6.5,13.]:
   b.extend([bearing(T,N,x,.9),bearing(T,N,x,-5.1)])
   r.extend([surface(T,N,x,4.25,4.3,['yard_wet_paving']),clear(T,N,[x,4.40,4.3],[0,1,0],1.65,'stone yard free corridor')])
   r.append(inside_join(T,N,[x,.56,.90],['yard_granite_dark','yard_mineral']))
  for i in range(3):
   t=i*2*math.pi/3+.3;x=-.95+2.15*math.cos(t);z=1.15+2.15*math.sin(t);r.append(inside_join(T,N,[x*.995+(-.95)*.005,4.45,z*.995+1.15*.005],['yard_granite_ochre','yard_wood_dark']))
  for x in [-12.2,-8.1,5.8,9.9]:
   r.extend([hit(T,N,[x+.33,5.2,-1.70],[0,0,-1],1.5,['yard_granite_dark','yard_granite_ochre'],'actual stored stone slab'),hit(T,N,[x,6.5,-1.0],[0,1,0],2.4,['waterline_green_steel','yard_wood_dark'],'actual fixed sheltered work canopy')])
 allr=b+r;f=[x for x in allr if not x['pass']];results.append({'file':row['file'],'sha256':row['sha256'],'bearingTests':len(b),'independentRoleTests':len(r),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes' for x in r),'failures':f,'checks':allr,'actualEmbeddedTextures':tex});print(row['file'],len(b),len(r),'fail',len(f),flush=True)
Q={'scope':'Actual exported generic GLB triangle-ray physical local architectural roles and independently freely selected metre datum, not engineering certification, navigation, source fit or game installation.','designs':len(results),'bearingTests':sum(x['bearingTests'] for x in results),'roleTests':sum(x['independentRoleTests'] for x in results),'closedVolumeContactTests':sum(x['closedVolumeContactTests'] for x in results),'failureCount':sum(len(x['failures']) for x in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS' if Q['failureCount']==0 else 'HOLD',Q['failureCount']);assert Q['failureCount']==0
