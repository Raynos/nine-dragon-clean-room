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
def sd(T,N,x,y,z,ma,tol=.04):return surface(T,N,x,y,z,ma,tol)
def pp(r,t):return r*math.cos(t),r*math.sin(t)
def raydir(r,t,y):return [r*math.cos(t),y,r*math.sin(t)]
def ray_up(T,N,o,dist,ma,role):return hit(T,N,o,[0,1,0],dist,ma,role)
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);checks=[];ground=[];assert abs(float(T[:,:,1].min())+.30)<1e-5,(r['file'],float(T[:,:,1].min()))
 if k==0:
  for x in [-11.85,11.85]:
   for dx in [-.7,0,.7]:
    for z in [-2.2,-1.0,0,1.0,2.2]:ground.append(bearing(T,N,x+dx,z))
  for x in np.linspace(-12.91,12.91,18):
   for z in [-1.1,.23,1.1]:checks.append(sd(T,N,float(x),4.2,z,['canyon_oiled_board']))
  for x in [-11.1,-8,-5.0,5.0,8,11.1]:
   for z in [-1.1,0,1.1]:
    checks.append(clear(T,N,[x,4.42,z],[0,1,0],2.58,'actual clear headroom under covered ends'))
    checks.append(ray_up(T,N,[x,4.6,z],4.5,['canyon_galvanized','canyon_copper','canyon_dark_frame'],'actual physical tin canopy above sheltered route'))
  for x in [-3,-1.5,0,1.5,3]:
   for z in [-1.2,0,1.2]:checks.append(clear(T,N,[x,4.40,z],[0,1,0],7,'actual open middle bridge sky gap'))
  for x in [-6,-3,0,3,6]:checks.append(clear(T,N,[x,.6,0],[0,1,0],2.35,'actual clear central unsupported canyon span'))
 elif k==1:
  for t in np.linspace(-.78,.78,8):
   for rr in [16.6,17.4,18.2]:x,z=pp(rr,t);ground.append(bearing(T,N,x,z))
  for y,roof in [(2.5,'landing_orange'),(7.25,'landing_green')]:
   for t in np.linspace(-.78,.78,10):
    for rr in [12.8,14.2,15.4]:
     x,z=pp(rr,t);checks.append(sd(T,N,x,y,z,['landing_warm_stone']));checks.append(clear(T,N,[x,y+.22,z],[0,1,0],2.45,'actual open curved route headroom'));checks.append(ray_up(T,N,[x,y+.30,z],3.9,[roof,'landing_copper','landing_olive'],'actual independent sheltered roof above curved path'))
   for t in np.linspace(-.70,.7,7):
    x,z=pp(9.4,t);checks.append(clear(T,N,[x,y-.25,z],[0,1,0],5.2,'actual center shaft empty at both landings'))
 elif k==2:
  for x in [-7.2,-5.5,-3.2,-1.6,0,1.6,2.6]:
   for z in [-7.1,-3.4,0,3.4,7.1]:ground.append(bearing(T,N,x,z))
  Y=1.15;rise=3.05;X=[1.28,-1.28,1.28];Z=5.8
  for i,x in enumerate(X):
   a=[x,Y+i*rise,(-Z if i%2==0 else Z)];b=[x,Y+(i+1)*rise,(Z if i%2==0 else -Z)];checks+=stair_checks(T,N,a,b,16,['trestle_wood','wood_pale_worn'])
  for i,z in enumerate([-6.82,6.82,-6.82,6.82]):
   for x in [-1.6,-.6,0,.6,1.6]:checks.append(sd(T,N,x,Y+i*rise,z,['duct_tread']))
  for z in [-6.0,-3.0,0,3.0,6.0]:checks.append(hit(T,N,[-2.47,6.15,z],[-1,0,0],.9,['duct_pale_copper','duct_banding'],'actual fixed complete duct outside staircase clear envelope'))
 elif k==3:
  for z in [-11.4,-10.5,10.5,11.4]:
   for x in [-4.1,-2,0,2,4.0]:ground.append(bearing(T,N,x,z))
  for z in [-7,-3,0,3,7]:ground.append(bearing(T,N,5.5,z))
  for z in [-9.4,-5.1,-3.5,3.55,5.25,9.2]:
   for xx in np.linspace(-4.42,4.42,46)[4:-4:6]:checks.append(sd(T,N,float(xx),4.1,z,['service_grating','service_yellow']))
  xb=np.linspace(-4.42,4.42,46);zb=np.linspace(-11.89,11.89,36);xholes=(xb[:-1]+xb[1:])*.5;zholes=(zb[:-1]+zb[1:])*.5
  for x in xholes[[8,14,18,24,29,35]]:
   for z0 in zholes[[5,8,11,22,25,28]]:
    checks.append(clear(T,N,[float(x),4.41,float(z0)],[0,-1,0],.35,'actual open steel grating aperture'))
  for z in [-1.,-.4,0,.4,1.]:
   checks.append(sd(T,N,5.7,4.155,z,['service_yellow']));checks.append(clear(T,N,[2.3,4.39,z],[1,0,0],4.95,'actual open full-thickness fixed entrance frame and approach'))
 elif k==4:
  # Two independent wing transforms; source-neutral local dimensions fixed in independent test.
  for side in range(2):
   def w(x,z):return (x,z-5.55) if side==0 else (-11.0+z,3.0-x)
   for x in np.linspace(-10.5,10.5,6):
    gx,gz=w(float(x),-5.4);ground.append(bearing(T,N,gx,gz))
   for i,y in enumerate([.55,4.75,8.95]):
    for x in [-8,-4,0,4,8]:
     gx,gz=w(x,-1.7);checks.append(sd(T,N,gx,y,gz,['shaft_floor']));checks.append(clear(T,N,[gx,y+.20,gz],[0,1,0],2.5,'actual gallery clear headroom'))
    for j,x in enumerate(np.linspace(-9.15,9.15,5)):
     if side==1 and x>8:continue
     gx,gz=w(float(x),-3.1);d=[0,0,-1] if side==0 else [-1,0,0]
     if (j+i)%3!=1:checks.append(hit(T,N,[gx,y+1.42,gz],d,1.3,['shaft_green_shutter','shaft_gold'],'actual full shuttered occupied recess'))
     else:checks.append(clear(T,N,[gx,y+1.42,gz],d,2.35,'actual recessed open doorway depth'))
  for side in range(2):
   for x in ([-8.82,0,10.90] if side==0 else [-10.90,0,8.15]):
    gx,gz=(x,-.57-5.55) if side==0 else (-11.57,3.0-x);ground.append(bearing(T,N,gx,gz))
  for y in [.55,4.75,8.95]:
   for x,z in [(-10.2,-6.75),(-11.45,-5.75)]:
    checks.append(sd(T,N,x,y,z,['shaft_floor']));checks.append(clear(T,N,[x,y+.22,z],[0,1,0],2.5,'actual joined corner landing headroom'))
  for x in [-4,0,5,9]:
   for z in [0,4,8]:checks.append(clear(T,N,[x,.55,z],[0,1,0],15.0,'actual shaft corner open central vertical void'))
 # Independent exact actual closed-member interior witness, not a bounding-box-only attachment claim.
 if k==0:
  ma=['canyon_dark_frame','canyon_slate'];points=[[x,2.64,z]for x in [-11.72,11.72]for z in [-2.06,2.06]]
 elif k==1:
  ma=['landing_olive','landing_darkwall'];points=[]
  for y in [2.5,7.25]:
   for t in [-.425,.0,.425]:
    A=np.asarray(raydir(16.25,t,y-1.62));B=np.asarray(raydir(12.2,t,y-.23));points.append((A+.013*(B-A)).tolist())
 elif k==2:
  ma=['duct_oxide','duct_mineral'];points=[]
  for i,z in enumerate([-6.82,6.82,-6.82,6.82]):
   y=1.15+i*3.05;A=np.array([2.28,y-.24,z]);B=np.array([-5.44,max(.60,y-1.64),z]);points.append((B+.012*(A-B)).tolist())
 elif k==3:
  ma=['service_green','service_wall'];points=[]
  for z in [-10.7,-6.9,-2.3,2.3,6.9,10.7]:
   A=np.array([4.88,4.1-2.45,z]);B=np.array([-4.47,4.1-.37,z]);points.append((A+.011*(B-A)).tolist())
 else:
  ma=['shaft_cinnabar','shaft_floor'];points=[[0,y-.20,-6.12]for y in [.55,4.75,8.95]]+ [[-11.57,y-.20,3.0]for y in [.55,4.75,8.95]]
 banks={m:closed_components(T,N,m)for m in ma}
 if k==3:
  exact=independent_axis_box_components(T,N,'service_wall');assert len(exact)>=4
  banks['service_wall']=exact
 for point in points:
  witnesses=[hit_inside_components(banks[m],point)for m in ma]
  checks.append({'role':'actual closed connected member interior contact','point':point,'materials':ma,'actual':witnesses,'pass':all(bool(q)for q in witnesses)})
 fails=[x for x in ground+checks if not x['pass']];print(r['file'],len(ground),len(checks),'FAIL',len(fails),flush=True)
 for f in fails[:30]:print('FAIL',f,flush=True)
 results.append({'file':r['file'],'sha256':r['sha256'],'groundChecks':len(ground),'roleChecks':len(checks),'groundPass':all(x['pass']for x in ground),'rolePass':all(x['pass']for x in checks),'ground':ground,'roles':checks})
out={'scope':'Independent actual standard GLB local ground, deck, headroom, open covered route, grate aperture, shaft and occupied enclosure geometry. No source fit, installation, load engineering or native gameplay.','groundCheckTotal':sum(q['groundChecks']for q in results),'roleCheckTotal':sum(q['roleChecks']for q in results),'allGroundAndRolesPass':all(q['groundPass']and q['rolePass']for q in results),'models':results}
(D/'art-role-geometry-validation.json').write_text(json.dumps(out,indent=2)+'\n');assert out['allGroundAndRolesPass']
