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
def norm(v):v=np.asarray(v,float);return v/np.linalg.norm(v)
for k,row in enumerate(M['models']):
 T,N,images=parse(row);B=[];R=[]
 if k==0:
  for x in [-16,-10,-2,8,16]:
   B.append(bearing(T,N,x,-3.0));B.append(bearing(T,N,x,2.15))
   for z in [1.0,2.6,5.0]:
    if (abs(x+9.1)<2.2 or abs(x-7.75)<2.5):continue
    R.append(hit(T,N,[x,1.6,z],[0,-1,0],1.6,['tidal_quay_gravel','tidal_quay_silt'],'actual variable gravel bar'))
  for a,b in [(-17,-11.1),(-7.1,5.5),(10.0,17)]:
   for x in np.linspace(a+.25,b-.25,6):
    R.append(surface(T,N,float(x),4.32,.20,['tidal_quay_coping']));R.append(hit(T,N,[float(x),1.6,1.0],[0,0,-1],1.4,['tidal_quay_damp_mineral'],'actual water-stain bank'))
    R.append(surface(T,N,float(x),4.24,-2.0,['tidal_quay_paving']));R.append(clear(T,N,[float(x),4.40,-2.0],[0,1,0],1.8,'clear quay route'))
  for a,b in [(-11.1,-7.1),(5.5,10.0)]:
   x=(a+b)/2;w=b-a-.30
   R+=stair_checks(T,N,[x,.95,4.04],[x,4.24,.36],15,['slate_tread','pale_stair_nosing'])
   R.append(surface(T,N,x,.95,4.58,['tidal_quay_coping']));R.append(surface(T,N,x,4.24,.12,['tidal_quay_coping','tidal_quay_paving']))
   # Grounded lower landing and independently sampled continuous mineral supporting stair mass.
   R.append(hit(T,N,[x,.28,4.58],[0,1,0],.8,['tidal_quay_damp_mineral','tidal_quay_coping','tidal_quay_gravel','tidal_quay_silt'],'actual lower landing underside'))
   for z in [1.3,2.5,3.5]:
    R.append(hit(T,N,[x,.04,z],[0,1,0],2.25,['tidal_quay_gravel','tidal_quay_silt','tidal_quay_old_mineral','tidal_quay_damp_mineral','civil_concrete'],'actual stair lower mineral bearing'))
 elif k==1:
  y=.45;Y=4.01
  for x in [-2.92,2.92]:
   for z in [-10.98,-6.65,-2.7,1.6,6.2,10.62]:
    B.append(bearing(T,N,x,z))
    R.append(hit(T,N,[x*1.15,1.2,z],[-1 if x>0 else 1,0,0],1.0,['connector_stone'],'grounded enclosing side pier'))
  R+=stair_checks(T,N,[0,y,-5],[0,Y,5.6],21,['slate_tread','pale_stair_nosing'])
  for a,b,h in [(-10.7,-5.1,y),(5.75,10.5,Y)]:
   for z in np.linspace(a,b,7):
    R.append(surface(T,N,0,h,float(z),['connector_paving']));R.append(clear(T,N,[0,h+.18,float(z)],[0,1,0],2.7,'full enclosed public passage clearance'))
    R.append(hit(T,N,[0,h+2.9,float(z)],[0,1,0],2.3,['connector_roof_dark','connector_red_trim'],'actual tunnel roof'))
  for z in np.linspace(-4.6,5.2,14):
   h=y+(Y-y)*(z+5)/10.6
   R.append(clear(T,N,[0,h+.35,float(z)],[0,1,0],2.95,'true rising corridor headroom'))
   R.append(hit(T,N,[0,h+3.15,float(z)],[0,1,0],1.55,['connector_roof_dark','connector_red_trim'],'actual rising roof follows stairs'))
   for e in [-1,1]:R.append(hit(T,N,[0,h+1.7,float(z)],[e,0,0],3.2,['connector_inner_tile'],'actual tiled inner wall'))
  for z,h,d in [(-11.5,y,1),(11.15,Y,-1)]:
   for x in [-1.5,0,1.5]:R.append(clear(T,N,[x,h+1.3,z],[0,0,d],1.6,'open portal mouth'))
 elif k==2:
  for x in [-9.8,-5.85,5.85,9.8]:
   B.append(bearing(T,N,x,1.1))
   R.append(hit(T,N,[x,6.20,9.0],[0,0,-1],4.5,['sea_terrace_stone'],'actual broad sea terrace retaining support'))
  for x in [-10,-6,0,6,10]:
   B.append(bearing(T,N,x,-.9))
   for z in [-5.6,-2.1,0.0,1.6,4.0]:
    if abs(x)>9 and z==4:continue
    if abs(x) in [6,10] and z==1.6:continue
    R.append(surface(T,N,x,6.8,z,['sea_terrace_warm_paving','sea_terrace_slate'],.14));R.append(clear(T,N,[x,7.0,z],[0,1,0],1.65,'open sea outlook'))
  for x,z in [(-9.6,2.6),(9.6,2.6),(-6.5,6.2),(6.5,6.2)]:
   R.append(hit(T,N,[x+.15,8.7,z],[0,-1,0],2.3,['sea_terrace_leaf','sea_terrace_leaf_dark','sea_terrace_soil'],'actual planted terrace'))
   R.append(inside_join(T,N,[x,7.33,z],['sea_terrace_soil','sea_terrace_ceramic']))
  for x in [-5,0,5]:R.append(hit(T,N,[x,7.90,8.9],[0,0,-1],1.6,['sea_terrace_green_iron'],'protective sea-edge rail'))
 elif k==3:
  Y=7.4
  for x in [-10.9,-5.6,0,5.6,10.9]:
   B.append(bearing(T,N,x,2.75));B.append(bearing(T,N,x,-4.2))
   R.append(inside_join(T,N,[x,.45,2.75],['balcony_damp_stone','balcony_dark_timber']))
   R.append(hit(T,N,[x+.50,4.4,2.75],[-1,0,0],1.0,['balcony_dark_timber'],'actual grounded timber support'))
  for x in np.linspace(-11.5,11.5,15):
   for z in [1.14,2.12]:
    R.append(surface(T,N,float(x),Y+.055,z,['balcony_worn_plank','balcony_dark_timber'],.06));R.append(clear(T,N,[float(x),Y+.21,z],[0,1,0],1.83,'clear upper terrace'))
   R.append(hit(T,N,[float(x),Y+4.2,-1.72],[0,-1,0],2.75,['balcony_roof_ochre'],'actual sheltered kitchen canopy'))
  for x in [-10.8,-5.5,-.1,5.25,10.75]:
   for z in [2.2,-2.3]:R.append(hit(T,N,[x,Y-1.55,z],[0,1,0],.62,['balcony_lamp_honey'],'actual sheltered underbalcony amber light'))
  for x in [-10,-5,0,5,10]:R.append(clear(T,N,[x,2.4,1.1],[0,1,0],2.8,'clear lower route before timber supports'))
 elif k==4:
  for i,x in enumerate([-10,-5,0,5,10]):
   for v in [x-1.70,x+1.70]:
    for z in [-.67,.67]:
     B.append(bearing(T,N,v,z));R.append(inside_join(T,N,[v,.29,z],['kiosk_civic_paving',['kiosk_timber_red','kiosk_timber_teal','kiosk_timber_warm'][i%3]]))
   for sign in [-1,1]:
    for xx in [x-1.1,x,x+1.1]:
     R.append(surface(T,N,xx,.14,sign*1.52,['kiosk_civic_paving']));R.append(clear(T,N,[xx,.31,sign*1.52],[0,1,0],2.05,'open double-sided kiosk counter approach'))
     R.append(hit(T,N,[xx,3.95,sign*1.45],[0,-1,0],1.2,['kiosk_madder_cloth','kiosk_jade_cloth','kiosk_gold_cloth','kiosk_indigo_cloth','kiosk_cream_cloth'],'actual supported cloth canopy'))
     R.append(surface(T,N,xx,1.0,sign*.60,['kiosk_timber_red','kiosk_timber_teal','kiosk_timber_warm']))
  for x in [-7.5,-2.5,2.5,7.5]:
   for z in [-1.8,0,1.8]:R.append(clear(T,N,[x,.32,z],[0,1,0],2.1,'independent clear transverse kiosk route'))
 failures=[x for x in B+R if not x['pass']];results.append({'file':row['file'],'sha256':row['sha256'],'bearingTests':len(B),'independentRoleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes' for x in R),'failures':failures})
 print(row['file'],len(B),len(R),'failed',len(failures),failures[:4],flush=True)
Q={'scope':'Actual exported generic GLB ray tests of independent local architectural roles; no engineering certification, navigation or source fit.','designs':len(results),'bearingTests':sum(x['bearingTests']for x in results),'roleTests':sum(x['independentRoleTests']for x in results),'closedVolumeContactTests':sum(x['closedVolumeContactTests']for x in results),'failureCount':sum(len(x['failures'])for x in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS'if Q['failureCount']==0 else 'HOLD',Q['failureCount']);assert Q['failureCount']==0
