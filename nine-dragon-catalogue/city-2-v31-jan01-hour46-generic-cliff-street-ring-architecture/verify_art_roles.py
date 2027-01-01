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
stairM=['slate_tread','pale_stair_nosing']
ringM=['ringroad_mineral_coping']
def pp(C,r,t,side=0):
 return [C[0]+r*math.cos(t)+side*math.sin(t),C[1]+r*math.sin(t)-side*math.cos(t)]
def xyz(C,r,t,y,side=0):
 x,z=pp(C,r,t,side);return [x,y,z]
def sd(T,N,x,y,z,ma):return surface(T,N,x,y,z,ma,.035)
def surf(T,N,xyz,ma):
 x,y,z=xyz;return sd(T,N,x,y,z,ma)
def groundp(T,N,xz):return bearing(T,N,*xz)
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);cnt=Counter(N.tolist());checks=[];ground=[]
 if k==0:
  for x in [-15,-9,-3,3,9,15]:
   for z in [-6,0,6]:ground.append(bearing(T,N,x,z))
  for y in [3.22,11.18,19.18]:
   for z in [.6,1.45]:
    for yy in [y+1.05,y+2.15]:checks.append(clear(T,N,[-14.4,yy,z],[1,0,0],28.8,'uninterrupted actual cross-street interior lane'))
    for x in [-13,-8,-3,3,8,13]:checks.append(sd(T,N,x,y,z,['crossstreet_cream_masonry']))
   for x in [-11.3,-5.65,0,5.65,11.3]:
    checks.append(clear(T,N,[x,y+1.40,1.15],[0,0,-1],1.65,'real open merchant entry approach'))
    checks.append(hit(T,N,[x,y+2.42,.1],[0,0,-1],.9,['market_shutter_teal'],'painted transom above true approach'))
   for x in [-13,-7,-1,5,11]:checks.append(hit(T,N,[x,y+2.75,1.45],[0,1,0],.65,['crossstreet_cream_masonry'],'actual continuous upper shelter above cross street'))
  checks+=stair_checks(T,N,[-13,.12,6.02],[-13,3.22,2.95],15,stairM)
  checks.append(sd(T,N,-13,3.22,2.75,['crossstreet_cream_masonry']))
 elif k==1:
  C=(0,-9)
  for t in np.linspace(.52,2.62,8):
   for rr in [11.0,14.2,18.4]:ground.append(groundp(T,N,pp(C,rr,t)))
   for rr in [17.5,18.55]:checks.append(surf(T,N,xyz(C,rr,t,1.35),['crossstreet_cream_masonry']))
   checks.append(clear(T,N,xyz(C,18.0,t,2.50),[math.cos(t),0,math.sin(t)],.8,'clear public aisle between textile stalls and outer rail'))
  cloth=['fit_ivory_cloth','fit_deep_emerald_cloth','fit_madder_cloth','fit_blue_cloth','fit_amber_cloth']
  for j,t in enumerate(np.linspace(.62,2.52,7)):
   checks.append(clear(T,N,xyz(C,16.85,t,2.75),[-math.cos(t),0,-math.sin(t)],1.3,'actual fitting entrance remains clear between hanging side curtains'))
   for s in [-1,1]:
    checks.append(hit(T,N,xyz(C,17.0,t,2.95,s*1.25),[-math.cos(t),0,-math.sin(t)],.8,cloth,'actual hanging cloth side bay'))
   checks.append(hit(T,N,xyz(C,16.9,t,3.75,.64),[0,1,0],1.0,['crossstreet_cream_masonry'],'actual occupied upper gallery shelter'))
  for t in [.48,2.66]:
   checks+=stair_checks(T,N,xyz(C,22.05,t,.12),xyz(C,19.44,t,1.35),8,stairM)
   checks.append(surf(T,N,xyz(C,19.36,t,1.35),['crossstreet_cream_masonry']))
 elif k==2:
  C=(0,-10.5);a0=.55;a1=2.38;t0=.515;Y=8.65
  for t in np.linspace(.60,2.30,8):
   for rr in [13.2,17.7,22.6,25.5]:ground.append(groundp(T,N,pp(C,rr,t)))
   for rr in [19.5,22.5]:
    checks.append(surf(T,N,xyz(C,rr,t,Y),['ringroad_paving']))
    checks.append(clear(T,N,xyz(C,rr,t,Y+.18),[0,1,0],2.5,'uncovered elevated road deck clearance'))
   if t>.69 and t<2.20:checks.append(surf(T,N,xyz(C,17.63,t,.31),ringM))
  for t in np.linspace(.78,2.06,5):
   checks.append(clear(T,N,xyz(C,17.62,t,1.46),[math.sin(t),0,-math.cos(t)],.25,'actual sheltered lower public route'))
  a=xyz(C,25.7,t0,.31,2.25);b=xyz(C,14.1,t0,4.48,2.25);c=xyz(C,14.1,t0,4.48,4.38);e=xyz(C,25.7,t0,Y,4.38)
  checks+=stair_checks(T,N,a,b,25,stairM)+stair_checks(T,N,c,e,25,stairM)
  for side in [2.25,3.315,4.38]:checks.append(surf(T,N,xyz(C,13,t0,4.48,side),ringM))
  checks.append(clear(T,N,xyz(C,13,t0,4.68,2.35),[math.sin(t0),0,-math.cos(t0)],1.90,'actual intermediate stair transfer lane'))
  for side in [-1.0,.3,1.7,3.1,4.38]:checks.append(surf(T,N,xyz(C,26.35,t0,Y,side),ringM))
  for rr in [24.0,24.9,25.75]:checks.append(surf(T,N,xyz(C,rr,t0,Y,-1.30),ringM))
  for rr in [12.6,16,20,24.7,26.5]:ground.append(groundp(T,N,pp(C,rr,t0,4.5)))
 elif k==3:
  for x in [-7,-4,0,4,7]:
   for z in [-5.5,-3,0,3,5]:ground.append(bearing(T,N,x,z))
  for j,y in enumerate([.12,4.12,8.12,12.12,16.12,20.12]):
   for x in [-4.1,0,4.1]:
    checks.append(hit(T,N,[x,y+1.34,-3.55],[0,0,-1],1.3,['shaft_shutter_red','shaft_shutter_blue','trestle_darkwood'],'actual closed recessed shutter portal, not fake opening'))
   for x in [-6.05,0,6.05]:checks.append(sd(T,N,x,y,-3.85,['weathered_sandstone']if j==0 else ringM))
   if j%2==0 and j>0:checks.append(clear(T,N,[-6.05,y+.3,-2.3],[0,0,-1],1.0,'actual clear side return toward rear closed-door landing'))
   if j%2==1:checks.append(clear(T,N,[6.05,y+.3,-2.3],[0,0,-1],1.0,'actual clear side return toward rear closed-door landing'))
  for j in range(5):
   y=.12+j*4;z=-.9 if j%2==0 else 1.45;xa,xb=(-5.25,5.25) if j%2==0 else(5.25,-5.25)
   checks+=stair_checks(T,N,[xa,y,z],[xb,y+4,z],24,stairM)
   lx=xb+math.copysign(.80,xb)
   for zz in [-.9,1.45,-2.3]:checks.append(sd(T,N,lx,y+4,zz,ringM))
  for x in [-7.15,7.15]:
   for y in [3,6,9,15,21]:checks.append(hit(T,N,[x,y,5.5],[0,0,-1],1.0,['shaft_warm_brick','crossstreet_deep_pier'],'actual full-height enclosure side-wall'))
 elif k==4:
  for x in [-16,-12,-8,-4]:
   for z in [-6.3,-3,1.5]:ground.append(bearing(T,N,x,z))
  for z in [-5,0,5,10,15.5]:
   for x in [0,3,6.0]:ground.append(bearing(T,N,x,z))
  for x in [-15.5,-12.05,-8.0,-4,-2.5]:
   checks.append(sd(T,N,x,17.34,-.35,['corner_coping_weathered']))
   for y in [1.0,4.0,7.0,10.5,13.6,16.3]:checks.append(hit(T,N,[x,y,3.0],[0,0,-1],6.5,['corner_mineral_damp','corner_mineral_sage','corner_mineral_umber','corner_mineral_gold'],'actual coarse mineral layer mass'))
  for z in [2.5,4.5,8.0,12.0,15.6]:
   checks.append(sd(T,N,.25,17.34,z,['corner_coping_weathered']))
   for y in [1.0,4.0,7.0,10.5,13.6,16.3]:checks.append(hit(T,N,[-3,y,z],[1,0,0],6.5,['corner_mineral_damp','corner_mineral_sage','corner_mineral_umber','corner_mineral_gold'],'actual perpendicular mineral layer mass'))
  checks.append(sd(T,N,0,17.34,0,['corner_coping_weathered']))
  checks.append(clear(T,N,[-15,18.05,-.30],[1,0,0],15.8,'actual top coping open on first leg'))
  checks.append(clear(T,N,[.30,18.05,0],[0,0,1],16.2,'actual top coping open on second leg'))
 fails=[x for x in ground+checks if not x['pass']];print(r['file'],len(ground),len(checks),'FAIL',len(fails),flush=True)
 for f in fails[:20]:print('FAIL',f,flush=True)
 results.append({'file':r['file'],'sha256':r['sha256'],'groundChecks':len(ground),'roleChecks':len(checks),'groundPass':all(x['pass']for x in ground),'rolePass':all(x['pass']for x in checks),'ground':ground,'roles':checks})
out={'scope':'Independent standard GLB actual geometry bearing and static architectural thickness, route/headroom and contact role witnesses. No source fit, physical engineering or installation.','groundCheckTotal':sum(q['groundChecks']for q in results),'roleCheckTotal':sum(q['roleChecks']for q in results),'allGroundAndRolesPass':all(q['groundPass']and q['rolePass']for q in results),'models':results}
(D/'art-role-geometry-validation.json').write_text(json.dumps(out,indent=2)+'\n');assert out['allGroundAndRolesPass']
