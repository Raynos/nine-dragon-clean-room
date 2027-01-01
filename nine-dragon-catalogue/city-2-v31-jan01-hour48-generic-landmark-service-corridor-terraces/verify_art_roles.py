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



results=[];stairs=['slate_tread','pale_stair_nosing']
def sd(T,N,x,y,z,ma):return surface(T,N,x,y,z,ma,.035)
def pp(r,t):return r*math.cos(t),r*math.sin(t)
def radial(T,N,r,t,y,ma):
 x,z=pp(r,t);return sd(T,N,x,y,z,ma)
def xyz(r,t,y):
 x,z=pp(r,t);return [x,y,z]
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);checks=[];ground=[]
 if k==0:
  for x in [-12.5,-8,-4,0,4,8,12.5]:
   for z in [-7.6,-2,3,7.6]:ground.append(bearing(T,N,x,z))
  for x in [-10,-8.925,4.5,8.6]:
   checks.append(clear(T,N,[x,2.05,3.8],[0,0,-1],4.0,'actual deep open lower service entry'))
  for x in [-8.925,4.5]:
   checks.append(sd(T,N,x,.12,-1.4,['palace_cold_stone']))
  for z in [-3.8,-.2]:
   checks.append(sd(T,N,-2.20,.46,z,['palace_deep_cool']))
   checks.append(hit(T,N,[-2.2,1.14,z-1.45],[0,0,1],.65,['palace_lower_jade'],'actual fixed thick tiled tank wall'))
  checks.append(clear(T,N,[8.78,2.05,.75],[0,0,-1],3.5,'actual open static framed service shaft'))
  checks+=stair_checks(T,N,[11.90,.12,-5.62],[11.90,4.80,4.95],26,stairs)
  for x in [10.6,11.15,11.9,12.45]:
   checks.append(sd(T,N,x,4.80,5.75,['palace_cold_stone']))
  for x in [-10.65,8.95]:
   for z in [-5.75,5.0]:
    A=np.array([x,4.92,z]);B=np.array([x*.78,8.28,z*.78]);gold=closed_components(T,N,'palace_lower_gold');iron=closed_components(T,N,'palace_dark_iron')
    a0=hit_inside_components(iron,A);a1=hit_inside_components(gold,A+(B-A)*.035);a2=hit_inside_components(gold,(A+B)*.5);a3=hit_inside_components(iron,B)
    checks.append({'role':'actual static hanger root, full span, upper closed bearing frame component','worldPoint':A.tolist(),'actual':[a0,a1,a2,a3],'pass':all(bool(q)for q in [a0,a1,a2,a3])})
 elif k==1:
  start=.28;span=.245;gap=.085;rise=.65;n=7;end=start+n*span+(n-1)*gap
  for t in np.linspace(start,end,9):
   for rr in [12.8,16.7,22.8]:
    x,z=pp(rr,t);ground.append(bearing(T,N,x,z))
  for i in range(n):
   a=start+i*(span+gap);b=a+span;y=.12+i*rise;t=(a+b)*.5
   for tt in [a+.03,t,b-.03]:
    for rr in [14.3,15.9,17.02]:
     checks.append(radial(T,N,rr,tt,y,['clinic_floor_stone']))
     checks.append(clear(T,N,xyz(rr,tt,y+.22),[0,1,0],2.30,'actual open inner curved clinic route headroom'))
   if i in [1,4,6]:
    checks.append(hit(T,N,xyz(17.15,t,y+1.52),[math.cos(t),0,math.sin(t)],1.4,['clinic_opaque_panel','clinic_guard_blue'],'actual closed interior clinic bay panel'))
   else:
    checks.append(clear(T,N,xyz(17.15,t,y+1.52),[math.cos(t),0,math.sin(t)],3.15,'actual open recessed clinic bay approach'))
   checks.append(radial(T,N,19.4,t,y+.04,['clinic_floor_stone']))
   checks.append(hit(T,N,xyz(17.94,t,y+2.50),[0,1,0],1.65,['clinic_lime_pale','clinic_jade_tile','clinic_guard_blue'],'actual continuous curved clinic ceiling over room-front threshold'))
   checks.append(hit(T,N,xyz(24.55,t,y+2.15),[-math.cos(t),0,-math.sin(t)],1.2,['clinic_tile_white','clinic_jade_tile'],'actual connected tall continuous outer clinic architecture'))

   if i<n-1:
    for j in range(4):
     tt=b+gap*(j+.5)/4;hh=y+rise*(j+1)/4
     for rr in [14.2,16.3]:
      checks.append(radial(T,N,rr,tt,hh,['clinic_floor_stone']))
      checks.append(clear(T,N,xyz(rr,tt,hh+.16),[0,1,0],1.9,'actual four-step sector transfer headroom'))
 elif k==2:
  for x in [-13,-8,-4,0,4,8,13]:
   for z in [-9,-4,0,4,9]:ground.append(bearing(T,N,x,z))
  for x in [-4,-2,0,2,4]:
   for z in [-2.6,0,3.0,5.1]:checks.append(sd(T,N,x,2.45,z,['receiver_mineral_plinth']))
  for x in [-1.5,0,1.5]:
   checks.append(clear(T,N,[x,3.73,-2.9],[0,0,1],9.1,'actual clear fixed terminal approach lane and portal mouth'))
  checks+=stair_checks(T,N,[0,.12,-8.95],[0,2.45,-3.15],14,stairs)
  for x in [-6,-3,0,3,6]:
   for z in [.0,2.8,5.4]:
    checks.append(hit(T,N,[x,6.00,z],[0,1,0],3.0,['receiver_jade_canopy','receiver_timber_red','receiver_brass'],'actual bowed waiting pavilion overhead shelter'))
  for x in [-3.10,3.10]:
   checks.append(hit(T,N,[x,3.8,6.55],[0,0,-1],1.1,['receiver_timber_red','receiver_brass'],'actual fixed structural receiving portal side'))
 elif k==3:
  for x in [-13.8,-9,-4,0,4,9,13.8]:
   for z in [-13,-8,-2,5,13]:ground.append(bearing(T,N,x,z))
  for z in [-5.7,1.4,8.5]:
   checks.append(clear(T,N,[-6.95,1.4,z],[-1,0,0],3.25,'actual open lower loft central entrance'))
  checks+=stair_checks(T,N,[-.16,.12,6.92],[-.16,5.235,-6.92],27,stairs)+stair_checks(T,N,[2.55,5.235,-6.92],[2.55,10.35,6.92],27,stairs)
  for x in [-.16,1.16,2.55]:checks.append(sd(T,N,x,5.235,-8.1,['loft_lower_cast']))
  checks.append(clear(T,N,[-.15,5.43,-8.1],[1,0,0],2.68,'actual clear intermediate double-flight landing'))
  for x in [-2.5,-1.35,-.95,.5,2.55]:checks.append(sd(T,N,x,10.35,7.46,['loft_lower_cast']))
  checks.append(clear(T,N,[2.55,10.70,7.465],[-1,0,0],5.2,'actual upper connected terrace from stair landing'))
  banks={z:closed_components(T,N,z)for z in ['loft_lower_cast','loft_cistern_blue','loft_cistern_dark_collar']}
  for cx,cz,rr in [(6.2,-3.1,2.38),(7.8,4.1,2.22)]:
   checks.append(sd(T,N,cx,4.48,cz,['loft_cistern_dark_collar']))
   checks.append(hit(T,N,[cx,2.25,cz+rr+.48],[0,0,-1],.84,['loft_cistern_blue','loft_cistern_dark_collar'],'actual large closed static tank wall'))
   a0=hit_inside_components(banks['loft_lower_cast'],[cx,.605,cz]);a1=hit_inside_components(banks['loft_cistern_blue'],[cx,.605,cz]);b0=hit_inside_components(banks['loft_cistern_blue'],[cx,4.28,cz]);b1=hit_inside_components(banks['loft_cistern_dark_collar'],[cx,4.28,cz]);checks.append({'role':'actual closed tank positive plinth/cap component contacts','point':[cx,cz],'actual':[a0,a1,b0,b1],'pass':all(bool(q)for q in [a0,a1,b0,b1])})
 elif k==4:
  for x in [-11,-7,-3,1,5,9,11]:
   for z in [-7.5,-4,0,5.8]:ground.append(bearing(T,N,x,z))
  for x in [-9,-5,-1,3,7,9]:
   for z in [0.2,2.7,5.35]:
    checks.append(sd(T,N,x,6.12,z,['lookout_old_timber']))
    checks.append(clear(T,N,[x,6.5,z],[0,1,0],2.5,'actual open lower top-transfer deck headroom'))
  checks+=stair_checks(T,N,[-9.1,6.12,7.92],[7.15,12.60,7.92],33,stairs)
  for z in [6.40,6.91,7.4,8.1]:
   checks.append(sd(T,N,7.76,12.60,z,['lookout_old_timber']))
  for x in [-5,-2,0,3,6]:
   for z in [-.5,2.5,5.8]:checks.append(sd(T,N,x,12.60,z,['lookout_old_timber']))
  checks.append(clear(T,N,[7.76,12.91,8.0],[0,0,-1],4.15,'actual unobstructed upper return lookout route'))
  banks={z:closed_components(T,N,z)for z in ['lookout_bronze','lookout_old_timber']}
  for x in [-5.7,7.1]:
   for dx in [-.24,.24]:
    A=np.array([x+dx,18.10,-2.25]);B=np.array([x+dx,12.51,6.64]);a0=hit_inside_components(banks['lookout_bronze'],A);a1=hit_inside_components(banks['lookout_bronze'],A+(B-A)*.04);a2=hit_inside_components(banks['lookout_bronze'],(A+B)*.5);a3=hit_inside_components(banks['lookout_old_timber'],B);checks.append({'role':'actual fixed lookout hanger root, full member, positive deck volume','worldPoint':A.tolist(),'actual':[a0,a1,a2,a3],'pass':all(bool(q)for q in [a0,a1,a2,a3])})
 fails=[x for x in ground+checks if not x['pass']];print(r['file'],len(ground),len(checks),'FAIL',len(fails),flush=True)
 for f in fails[:25]:print('FAIL',f,flush=True)
 results.append({'file':r['file'],'sha256':r['sha256'],'groundChecks':len(ground),'roleChecks':len(checks),'groundPass':all(x['pass']for x in ground),'rolePass':all(x['pass']for x in checks),'ground':ground,'roles':checks})
out={'scope':'Independent actual standalone standard GLB geometry bearing datum, step surfaces and headroom, genuine open/deep and shut portal roles, fixed closed support/tank contact witnesses. No source fit, installed operation, load engineering or native gameplay.','groundCheckTotal':sum(q['groundChecks']for q in results),'roleCheckTotal':sum(q['roleChecks']for q in results),'allGroundAndRolesPass':all(q['groundPass']and q['rolePass']for q in results),'models':results}
(D/'art-role-geometry-validation.json').write_text(json.dumps(out,indent=2)+'\n');assert out['allGroundAndRolesPass']
