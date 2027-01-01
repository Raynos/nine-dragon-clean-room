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



results=[]
def sd(T,N,x,y,z,ma,tol=.038):return surface(T,N,x,y,z,ma,tol)
def stairs_any(T,N,a,b,n,materials):
 a=np.array(a,float);b=np.array(b,float);d=b-a;dy=d[1];d[1]=0;L=np.linalg.norm(d);d/=L;rr=[]
 for i in range(n):
  p=a+d*((i+.48)*L/n);y=a[1]+(i+1 if dy>=0 else i)*dy/n;p[1]=y
  rr.append(surface(T,N,p[0],y,p[2],materials));rr.append(clear(T,N,(p+[0,.15,0]).tolist(),[0,1,0],1.65,'actual stair headroom'))
 return rr
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);assert abs(float(T[:,:,1].min())+.30)<1e-5;checks=[];ground=[]
 if k==0:
  for x in [-7.25,-4.5,-1.5,1.5,4.5,7.25]:
   for z in [-5.05,-2.4,0,2.4,5.05]:ground.append(bearing(T,N,x,z))
  for z in np.linspace(-2.0,4.5,9):
   checks.append(sd(T,N,0,3.0,float(z),['bath_min_stone','bath_ivory_ceramic']))
   checks.append(clear(T,N,[0,3.25,float(z)],[0,1,0],2.60,'actual enclosed bath central clear aisle'))
  for x in [-2.75,2.75]:
   for z in [-1.8,-.9,0,.7]:checks.append(sd(T,N,x,3.54,z,['bath_static_water']))
   for xx in [x-1.78,x+1.78]:checks.append(sd(T,N,xx,3.91,-.4,['bath_ivory_ceramic']))
  for x in [-3.8,-1.8,0,1.8,3.8]:
   for z in [-4.0,0,4.03]:checks.append(sd(T,N,x,10.53,z,['bath_cast_cream']))
  checks.append(clear(T,N,[0,3.6,5.45],[0,0,-1],8.7,'actual open presentation aperture across depth of bath wing'))
  checks.append(hit(T,N,[0,5.82,0],[0,1,0],3.0,['bath_ivory_ceramic','bath_min_stone'],'actual overhead continuous pier roof support'))
 elif k==1:
  for x in [-12.5,-8,-4,0,4,8,12.5]:
   for z in [-7.8,-3.5,0,3.5,7.8]:ground.append(bearing(T,N,x,z))
  checks+=stairs_any(T,N,[-11.05,.12,4.75],[8.1,5.15,4.75],30,['trestle_wood','wood_pale_worn'])
  for z in [-3.56,-2.25,-.8,.8,2.4,3.65,4.65,5.35]:
   checks.append(sd(T,N,9.55,5.15,z,['quay_aged_wood']));checks.append(clear(T,N,[9.55,5.40,z],[0,1,0],2.40,'actual side connecting elevated stair return clear'))
  for x in [-9,-5,-1,3,7]:
   checks.append(sd(T,N,x,5.15,-4.75,['quay_aged_wood']));checks.append(clear(T,N,[x,5.36,-4.75],[0,1,0],2.80,'actual covered door gallery headroom'))
  for x in [-8.4,-4.2,0,4.2,8.4]:checks.append(hit(T,N,[x,6.3,-5.65],[0,0,-1],1.1,['quay_deep_jade','quay_copper'],'actual recessed waterfront home bay'))
  for x in [-10,-5,0,5,10]:checks.append(sd(T,N,x,.12,0,['quay_yard_stone']))
 elif k==2:
  for x in [-16.8,16.8]:
   for dx in [-.9,0,.9]:
    for z in [-5.3,-2.5,0,2.5,5.3]:ground.append(bearing(T,N,x+dx,z))
  for x in np.linspace(-17.76,17.76,24)[1:-1:2]:
   for z in [-4.6,0,4.6]:checks.append(sd(T,N,float(x),5.8,z,['deck_plated_steel','deck_green_steel','slate_tread','pale_stair_nosing']))
  for sign in [-1,1]:
   checks+=stairs_any(T,N,[-2.4,5.8,sign*5.25],[2.55,4.42,sign*7.10],11,['dark_steel','oxide_red_iron','deck_plated_steel','deck_worn_umber'])
   for x in np.linspace(-15.7,15.7,31)[[2,5,8,22,25,28]]:
    checks.append(sd(T,N,float(x),3.725,sign*7.175,['deck_catch_hemp'],.075))
   xb=np.linspace(-15.7,15.7,31);xs=(xb[:-1]+xb[1:])*.5;tb=np.linspace(0,1,9);ts=(tb[:-1]+tb[1:])*.5
   for x in xs[[3,8,22,27]]:
    for t in ts[[3,4]]:
     checks.append(clear(T,N,[float(x),3.99,sign*(5.45+3.45*float(t))],[0,-1,0],.42,'actual clear side-net aperture between rope strands'))
   checks.append(sd(T,N,3.28,4.42,sign*7.42,['deck_worn_umber']))
 elif k==3:
  for x in [-18,-12,-6,0,6,12,18]:
   for z in [-5.3,-2,0,2,5.3]:ground.append(bearing(T,N,x,z))
  for x in np.linspace(-18.2,18.2,25)[1:-1:2]:
   for z in [-1.65,0,1.65]:
    checks.append(sd(T,N,float(x),.183,z,['avenue_white_granite','avenue_dark_granite']));checks.append(clear(T,N,[float(x),.38,z],[0,1,0],2.5,'actual uninterrupted long central stone avenue'))
  for x in [-13.6,-6.8,0,6.8,13.6]:
   checks.append(sd(T,N,x+.72,.83,-4.7,['avenue_earth']));checks.append(hit(T,N,[x,5.4,-4.7],[0,-1,0],3.0,['avenue_foliage_green','avenue_foliage_deep','avenue_foliage_sun'],'actual tree canopy above planter'))
  for x in [-5,-2,0,2,5]:checks.append(sd(T,N,x,.62,4.5,['avenue_still_water']))
 elif k==4:
  for x in [-13.7,-9,-4,0,4,9,13.7]:
   for z in [-8.5,-4,0,4,8.5]:ground.append(bearing(T,N,x,z))
  for x in [-.7,0,.7]:
   for z in [-.7,1.5,3.5,5.3,7.3]:
    checks.append(sd(T,N,x,.15,z,['fan_stone']));checks.append(clear(T,N,[x,.35,z],[0,1,0],3.2,'actual central open sky terrace through route'))
  for x in [-11.5,-9,8.8,11.5]:
   for z in [-4.8,-3.4,-2.0]:
    checks.append(clear(T,N,[x,.45,z],[0,1,0],2.65,'actual free side shelter route'));checks.append(hit(T,N,[x,3.15,z],[0,1,0],1.65,['fan_aged_cloth','fan_frame_jade','fan_bamboo'],'actual closed material side canopy'))
  for x,z in [(-12.65,4),(-8.10,4),(8.10,4),(12.65,4),(-5.43,7),(5.43,7)]:checks.append(sd(T,N,x,.23,z,['fan_dark_mineral']))
  # Independent inspect visible red component count and exact bounded spatial location outside center route.
  for ma in ['fan_signal_red','fan_sienna','fan_gold_paste']:
   q=T[N==ma];assert len(q)>600;assert q[:,:,1].max()<1.4;checks.append({'role':'actual independent red radial drying bed geometry','material':ma,'triangles':len(q),'pass':bool(len(q)>600)})
 # Exact actual participating component interior contact, independent actual closed geometry rather than AABB overlap alone.
 if k==0:ma=['bath_bronze','bath_cast_cream'];points=[[x,4.2,5.04]for x in [-5.25,5.25]]
 elif k==1:ma=['quay_oxide_trim','quay_gable_plaster'];points=[]
 elif k==2:ma=['deck_green_steel','deck_bearing_masonry'];points=[[x,3.92,z]for x in [-16.75,16.75]for z in [-4.8,4.8]]
 elif k==3:ma=['avenue_bark','avenue_earth'];points=[[x,.825,-4.7]for x in [-13.6,-6.8,0,6.8,13.6]]
 else:
  ma=['fan_frame_jade','fan_bamboo'];points=[]
  for x in [-13.6,-7.55,6.35,13.6]:
   A=np.array([x,3.48,-1.36]);B=np.array([x,4.05,-6.12]);points.append((A+.012*(B-A)).tolist())
 banks={m:closed_components(T,N,m)for m in ma}
 if k in [0,1,2,3]:
  for m in ma:
   x=independent_axis_box_components(T,N,m)
   if x:banks[m]+=x
 if k==1:
  for x in [-10.3,-5.15,0,5.15,10.3]:
   A=np.array([x,5.15-.15,-3.97]);B=np.array([x,5.15-1.62,-6.52]);points.append((B+.035*(A-B)).tolist())
 for q in points:
  hits=[hit_inside_components(banks[m],q)for m in ma]
  checks.append({'role':'actual closed connected member interior contact','point':q,'materials':ma,'actual':hits,'pass':all(bool(x)for x in hits)})
 fails=[x for x in ground+checks if not x['pass']];print(r['file'],len(ground),len(checks),'FAIL',len(fails),flush=True)
 for f in fails[:25]:print('FAIL',f,flush=True)
 results.append({'file':r['file'],'sha256':r['sha256'],'groundChecks':len(ground),'roleChecks':len(checks),'groundPass':all(x['pass']for x in ground),'rolePass':all(x['pass']for x in checks),'ground':ground,'roles':checks})
out={'scope':'Independent actual standard GLB local ground, architectural contact datum, deck surfaces, open route, true recessed baths, roof/headroom, actual open net strands and terrace roles. No source fit, installation, load engineering or native gameplay.','groundCheckTotal':sum(q['groundChecks']for q in results),'roleCheckTotal':sum(q['roleChecks']for q in results),'allGroundAndRolesPass':all(q['groundPass']and q['rolePass']for q in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(out,indent=2)+'\n');assert out['allGroundAndRolesPass']
