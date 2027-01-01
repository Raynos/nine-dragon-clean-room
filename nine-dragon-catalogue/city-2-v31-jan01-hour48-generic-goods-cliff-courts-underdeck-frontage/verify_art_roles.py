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
stairs=['slate_tread','pale_stair_nosing']
def sd(T,N,x,y,z,ma):return surface(T,N,x,y,z,ma,.035)
def xyz(cx,cz,theta,x,y,z):
 return [cx+x*math.sin(theta)+z*math.cos(theta),y,cz-x*math.cos(theta)+z*math.sin(theta)]
def dd(theta,x,y,z):return [x*math.sin(theta)+z*math.cos(theta),y,-x*math.cos(theta)+z*math.sin(theta)]
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);cnt=Counter(N.tolist());checks=[];ground=[]
 # Source-independent local art dimensions only; binary actual witnesses.
 if k==0:
  for x in [-18,-12,-6,0,6,12,18]:
   for z in [-13,-5,2.5,8]:ground.append(bearing(T,N,x,z))
  Y=1.28
  for x in [-14.6,-10,-5,0,5,10,14.6]:
   for z in [1.45,2.65,3.80]:checks.append(sd(T,N,x,Y,z,['depot_cast_plinth']))
  for z in [1.75,2.75,3.73]:
   checks.append(clear(T,N,[-14.95,Y+1.35,z],[1,0,0],29.8,'actual loading-dock longitudinal clear route'))
  for x in [-11.65,3.85,11.60]:
   checks.append(hit(T,N,[x,Y+1.40,1.95],[0,0,-1],1.3,['depot_oxide_shutter','depot_teal_shutter','trestle_darkwood'],'actual closed cargo shutter'))
  for dx in [-1.1,0,1.1]:
   checks.append(clear(T,N,[-3.9+dx,Y+1.4,1.86],[0,0,-1],5.8,'deep actual open cargo loading entry into depot'))
   checks.append(sd(T,N,-3.9+dx,Y,-2.2,['loft_timber_floor']))
  for x in [-12,-6,0,6,12]:checks.append(hit(T,N,[x,3.50,3.55],[0,1,0],1.45,['depot_tin_blue','trestle_darkwood','shaft_guard_dark'],'actual deep overhead loading canopy'))
  for s in [-1,1]:checks+=stair_checks(T,N,[s*18.25,.12,2.70],[s*15.70,Y,2.70],6,stairs)
  # Upper actual deep window and closed clay/stone wall banks verified through exterior ray.
  for x in [-11.65,-3.9,3.85,11.6]:
   checks.append(hit(T,N,[x,5.60,1.75],[0,0,-1],1.05,['market_dark_recess','cliff_window_frame','weathered_sandstone','market_shutter_teal','market_shutter_sienna'],'actual raised clerestory recessed frame'))
 elif k==1:
  for x in [-14,-9,-4,0,4,9,14]:
   for z in [-9,-3,2,8.8]:ground.append(bearing(T,N,x,z))
  beds=[(-11.7,11.7,3.42,.12,4.20),(11.7,-11.7,.58,4.20,8.28),(-11.7,11.7,3.42,8.28,12.36)]
  for a,b,z,y0,y1 in beds:
   checks+=stair_checks(T,N,[a,y0,z],[b,y1,z],24,stairs);lx=b+math.copysign(1.10,b)
   for zz in [.58,2.0,3.42]:
    checks.append(sd(T,N,lx,y1,zz,['depot_cast_plinth']))
   checks.append(clear(T,N,[lx,y1+.18,.58],[0,0,1],2.5,'actual uninterrupted return landing between flights'))
  for x in [-.9,3.2,8.5,11.3]:
   for z in [-1.8,-.28,.60]:
    checks.append(sd(T,N,x,12.36,z,['depot_cast_plinth']))
  for y in [2.02,4.36,7.39,9.2,10.52,14.7,16.98]:
   checks.append(hit(T,N,[0,y,9.35],[0,0,-1],2.2,['pier_old_cast_ochre','pier_collar_bronze'],'actual cylindrical train-bearing pier surface/collar'))
  checks.append(sd(T,N,0,19.44,7.28,['depot_cast_plinth']))
  # Actual physical positive-volume overlaps of closed pier and cap material components.
  banks={m:closed_components(T,N,m)for m in ['pier_wet_base','pier_old_cast_ochre','shaft_guard_dark','depot_cast_plinth']}
  for p,ma in [([0,1.30,7.28],['pier_wet_base','pier_old_cast_ochre']),([0,17.55,7.28],['pier_old_cast_ochre']),([0,18.10,7.28],['pier_old_cast_ochre'])]:
   e=[hit_inside_components(banks[z],p)for z in ma]
   checks.append({'role':'actual closed pier contact component witness','worldPoint':p,'materials':ma,'actual':e,'pass':all(bool(x)for x in e)})
 elif k==2:
  for x in [-15,-10,-5,0,5,10,15]:
   for z in [-8,-3,1,8]:ground.append(bearing(T,N,x,z))
  levels=[(-5.0,2.95,15.6,3.90),(4.0,9.25,17.2,2.60),(-1.6,16.1,13.2,4.45)]
  for i,(cx,y,w,zfront) in enumerate(levels):
   for dx in [-w*.39,-w*.15,0,w*.15,w*.39]:
    for z in [.46,1.22,min(2.1,zfront-.45)]:checks.append(sd(T,N,cx+dx,y,z,['depot_cast_plinth']))
   for z in [.70,1.58]:
    checks.append(clear(T,N,[cx-w*.32,y+1.3,z],[1,0,0],w*.64,'actual broad open finite court interior'))
   for dx in [-w*.3,0,w*.3]:
    checks.append(clear(T,N,[cx+dx,y+1.36,.70],[0,0,-1],2.05,'actual occupied cut-room approach'))
    checks.append(sd(T,N,cx+dx,y+.04,-1.0,['warm_street_stone']))
   for x in [cx-w*.4,cx+w*.4]:
    checks.append(hit(T,N,[x,y-1.12,-2.17],[0,0,-1],.75,['court_lime_ochre','court_deep_shade','crossstreet_deep_pier','corner_mineral_damp','corner_mineral_umber','corner_mineral_sage','corner_mineral_gold'],'actual bracket root into mineral retaining bank'))
    rootbank=closed_components(T,N,'court_deep_shade');bracketbank=closed_components(T,N,'court_lime_ochre');deckbank=closed_components(T,N,'depot_cast_plinth')
    A=np.array([x,y-2.28,-2.51]);B=np.array([x,y-.45,zfront-.24]);mid=(A+B)*.5
    a0=hit_inside_components(rootbank,A);a1=hit_inside_components(bracketbank,A+(B-A)*.025);a2=hit_inside_components(bracketbank,mid);a3=hit_inside_components(deckbank,B);a4=hit_inside_components(bracketbank,B-(B-A)*.010)
    checks.append({'role':'actual mineral cantilever closed root, span and deck attachment components','point':mid.tolist(),'pass':all(bool(q)for q in [a0,a1,a2,a3,a4]),'actual':[a0,a1,a2,a3,a4]})
 elif k==3:
  for x in [-15,-10,-5,0,5,10,15]:
   for z in [-13,-7,0,7,13]:ground.append(bearing(T,N,x,z))
  positions=[(-5.0,-9.0,math.pi/2),(5.0,-9.0,math.pi/2),(-11.8,-3.0,0),(-11.8,4.55,0),(11.8,-3.0,math.pi),(11.8,4.55,math.pi)]
  for x,z,t in positions:
   for dx in [-.96,0,.96]:
    checks.append(clear(T,N,xyz(x,z,t,dx,1.5,1.65),dd(t,0,0,-1),4.45,'actual open deep industrial portal entrance'))
    pos=xyz(x,z,t,dx,.4,-1.20);checks.append(sd(T,N,*pos,['depot_cast_plinth']))
   checks+=stair_checks(T,N,xyz(x,z,t,0,.12,1.42),xyz(x,z,t,0,.4,.32),2,stairs)
   checks.append(hit(T,N,xyz(x,z,t,0,3.8,.4),[0,1,0],.95,['depot_tin_blue','mould_ash_wall','mould_red_clinker','mould_cast_gold','trestle_darkwood','cliff_window_frame'],'actual fixed overhead industrial canopy'))
  for x in [-12,-6,0,6,12]:checks.append(hit(T,N,[x,5.55,-13.95],[0,0,1],1.2,['mould_red_clinker','mould_cast_gold'],'actual tall continuous industrial rear bank'))
  for side in [-1,1]:
   for z in [-10,-4,2,8]:checks.append(hit(T,N,[side*16.25,5.20,z],[-side,0,0],1.25,['mould_ash_wall','mould_cast_gold'],'actual closed structural industrial side bank'))
  for x in [-3,-1,1,3]:
   checks.append(clear(T,N,[x,1.45,-6.5],[0,0,1],18,'actual central shared industrial yard service lane clear'))
   for z in [-5,0,5,10]:checks.append(sd(T,N,x,.12,z,['weathered_sandstone']))
 elif k==4:
  for x in [-21,-15,-9,-3,3,9,15,21]:
   for z in [-8,-3,2,7]:ground.append(bearing(T,N,x,z))
  for z in [-.5,1.05,3.55]:
   for y in [1.25,2.55]:checks.append(clear(T,N,[-21.6,y,z],[1,0,0],43.2,'actual long first-street unobstructed cliff public route'))
   for x in [-20,-15,-10,-5,0,5,10,15,20]:checks.append(sd(T,N,x,.12,z,['weathered_sandstone']))
  for x in [-20,-15,-10,-5,0,5,10,15,20]:
   checks.append(hit(T,N,[x,3.10,1.20],[0,1,0],2.5,['sparrow_soffit_concrete'],'actual continuous heavy ceiling over public route'))
  for a,b in zip(np.linspace(-14.4,2.4,7)[:-1],np.linspace(-14.4,2.4,7)[1:]):
   x=(a+b)*.5
   for y in [1.1,2.5,3.7]:checks.append(hit(T,N,[x,y,-1.4],[0,0,-1],2.5,['sparrow_bay_weathered','court_deep_shade'],'actual original-role blind bay back, no invented aperture'))
  for i,(a,b,role) in enumerate([(-21.35,-14.65,'home'),(2.65,8.8,'home'),(9,15.15,'service'),(15.4,21.35,'home')]):
   cx=(a+b)*.5;w=b-a
   if role=='service':
    checks.append(clear(T,N,[cx,1.45,-1.4],[0,0,-1],3.15,'actual recessed service bay with deep unobstructed opening'))
   else:
    for dx in [-w*.28,w*.28]:checks.append(hit(T,N,[cx+dx,1.4,-1.4],[0,0,-1],1.6,['sparrow_red_door','market_shutter_teal','trestle_darkwood'],'actual closed home door panel'))
 fails=[x for x in ground+checks if not x['pass']];print(r['file'],len(ground),len(checks),'FAIL',len(fails),flush=True)
 for f in fails[:16]:print('FAIL',f,flush=True)
 results.append({'file':r['file'],'sha256':r['sha256'],'groundChecks':len(ground),'roleChecks':len(checks),'groundPass':all(x['pass']for x in ground),'rolePass':all(x['pass']for x in checks),'ground':ground,'roles':checks})
out={'scope':'Independent actual standalone standard GLB geometry ground datum, deep room openings, clear architectural route, stairs, occlusion, actual closed train bearing component contact. No source placement, operational route or engineering claim.','groundCheckTotal':sum(q['groundChecks']for q in results),'roleCheckTotal':sum(q['roleChecks']for q in results),'allGroundAndRolesPass':all(q['groundPass']and q['rolePass']for q in results),'models':results}
(D/'art-role-geometry-validation.json').write_text(json.dumps(out,indent=2)+'\n');assert out['allGroundAndRolesPass']
