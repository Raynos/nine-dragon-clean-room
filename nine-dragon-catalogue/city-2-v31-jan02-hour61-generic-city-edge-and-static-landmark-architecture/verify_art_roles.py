"""Independent actual embedded GLB local geometry, common bearing datum, open civic route and role checks."""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np,math
from PIL import Image
D=Path(__file__).resolve().parent;M=json.load(open(D/'manifest.json'));results=[];HASH=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=D/'models'/row['file'];b=p.read_bytes();assert HASH(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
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
 T,N,images=parse(row);B=[];R=[]
 if k==0:
  towers=[(-17.,9.2,9.,21.8,6,-.38),(-6.1,10.4,9.5,29.2,8,.03),(6.5,11.6,10.,24.9,7,.47),(18.5,9.,8.25,33.3,9,.76)];Y=.35
  for q,(x,w,d,H,levels,zz) in enumerate(towers):
   for a in [-w*.34,0,w*.34]:
    for z in [-d*.34,0,d*.34]:B.append(bearing(T,N,x+a,zz+z))
   h=(H-Y)/levels
   for f in [1,levels//2,levels-1]:
    y=Y+(f+.53)*h
    for i in range(3):
     xx=x-w/2+(i+.37)*w/3
     for e in [-1,1]:R.append(hit(T,N,[xx,y,zz+e*(d/2+.95)],[0,0,-e],1.6,['edge_dark_recess'],'actual recessed opaque facade aperture'))
    for e in [-1,1]:
     z=zz-d/2+d*.185;R.append(hit(T,N,[x+e*(w/2+.32),y,z],[-e,0,0],.85,['edge_dark_recess'],'actual side-window recess'))
   R.append(surface(T,N,x,H+.22,zz,['edge_roof']));R.append(surface(T,N,x,H+.80,zz+d*.5,['edge_slab']));
   for i in range(3):
    for f in range(levels):
     if (i+f+q)%7!=2:continue
     a=x-w/2+i*w/3+.24;b=x-w/2+(i+1)*w/3-.24;lo=Y+f*h+.56
     R.append(surface(T,N,(a+b)/2,lo+.01,zz+d/2+.48,['edge_slab']));R.append(hit(T,N,[a+.08,lo-.35,zz+d/2+.90],[0,0,-1],1.1,['edge_old_bronze'],'actual attached projecting balcony bracket'))
  for i in range(3):
   a=towers[i][0]+towers[i][1]/2;b=towers[i+1][0]-towers[i+1][1]/2;mid=(a+b)/2
   R.append(hit(T,N,[mid,7.2,3.5],[0,0,-1],4.0,['charred_brick'],'actual connected slit wall'));R.append(clear(T,N,[mid,7.2,5.5],[0,1,0],5.0,'actual free street-side slit approach'))
 elif k==1:
  R0=8.4;cy=7.6;Y=cy+10.1+1.15
  for x in [-11.5,11.5]:
   for a in [-1.9,0,1.9]:
    for z in [-2.6,0,2.6]:B.append(bearing(T,N,x+a,z))
   R.append(hit(T,N,[x,4.10,4.2],[0,0,-1],1.4,['arch_oxide_stone','arch_damp_stone'],'actual bearing pier face'))
  for x in [-6,-3,0,3,6]:
   for y in [1.1,4.4,7.2,11.5]:R.append(clear(T,N,[x,y,4.25],[0,0,-1],8.5,'actual open mineral arch passage'))
  for a in np.linspace(.38,math.pi-.38,19):
   x=9.24*math.cos(a);y=cy+9.24*math.sin(a)
   R.append(hit(T,N,[x,y,4.20],[0,0,-1],1.15,['arch_pale_stone','arch_oxide_stone'],'actual continuous load-arch mineral ring'))
  for x in np.linspace(-13.7,13.7,13):
   for z in [-2.0,0,2.0]:R.append(surface(T,N,x,Y+.77,z,['edge_slab']));R.append(clear(T,N,[x,Y+.91,z],[0,1,0],1.9,'actual unobstructed crest route'))
  for x in [-11.5,11.5]:
   for z in [-3.5,3.5]:R.append(hit(T,N,[x,Y+.80,z],[1,0,0],2.1,['ledge_steel'],'actual crest rail/post structure'))
 elif k==2:
  for x in [-3.5,3.5]:
   for z in [-3.5,3.5]:
    for dx,dz in [(0,0),(.38,.30),(-.42,.22)]:B.append(bearing(T,N,x+dx,z+dz))
  for y in [3.4,8.5,14.1,19.7,22.3]:
   r=3.5+(1.15-3.5)*(y-.65)/(23.7-.65)
   for s in [-1,1]:
    for t in [-1,1]:R.append(hit(T,N,[s*(r+.75),y,t*r],[-s,0,0],1.2,['landmark_red_iron'],'actual continuous lattice leg'))
  R.append(hit(T,N,[0,24.2,4.0],[0,0,-1],2.6,['landmark_burnished_gold'],'actual fixed head/wheel center'));R.append(surface(T,N,0,25.25,0,['landmark_burnished_gold']));
  for j in range(7):
   a=2*math.pi*j/7+.15;v=np.array([math.cos(a),math.sin(a)]);x,y=(np.array([0,24.2])+v*5.2).tolist();
   R.append(hit(T,N,[x,y,3.8],[0,0,-1],1.5,['landmark_aged_panel','landmark_burnished_gold','landmark_red_iron'],'actual stationary radial blade'))
   a+=math.pi/7;x=7.24*math.cos(a);y=24.2+7.24*math.sin(a);R.append(hit(T,N,[x,y,3.8],[0,0,-1],1.4,['landmark_red_iron'],'actual closed circumference ring'));x=4.6*math.cos(a);y=24.2+4.6*math.sin(a);R.append(clear(T,N,[x,y,3.8],[0,0,-1],1.0,'actual open space between radial blades'))
  R.append(hit(T,N,[.8,25.0,-5.25],[-1,0,0],1.6,['landmark_aged_panel'],'actual fixed tail decorative fin'))
 elif k==3:
  for x in [-18,-12,-6,0,6,12,18]:
   for z in [-4,-3.05]:B.append(bearing(T,N,x,z))
  for x in [-4,0,4]:
   for z in [-8.5,-7,-5.7]:B.append(bearing(T,N,x,z))
  for a,b in [(-20,-2.6),(2.6,20)]:
   for x in np.linspace(a,b,max(2,int((b-a)/.62)+1))[[2,5,9,12,16,19,23,26]]:
    for z in [-.85,1.25,2.85]:R.append(hit(T,N,[x,4.7,z],[0,-1,0],1.6,['edge_net_fibre'],'actual lower planar catch lattice'))
   for x in np.linspace(a+.15,b-.15,5):
    for p in [[x,1.22,-2.51],[x,1.18,-2.19]]:
     R.append(inside_join(T,N,p,['landmark_red_iron','ledge_mineral' if p[2]<-2.4 else 'edge_net_iron']))
  for x in [-1.6,0,1.6]:
   for z in [-.5,1.6,3.55]:R.append(clear(T,N,[x,4.6,z],[0,-1,0],2.0,'actual unfilled central stair-access gap'))
  for a,b,z0,z1 in [(-9,-5.75,-11.3,-5.30),(5.75,9,-11.3,-5.30),(-5.75,5.75,-13.65,-10.05)]:
   for x in np.linspace(a,b,max(2,int((b-a)/.67)+1))[1:-1:2]:
    for z in [z0+(z1-z0)*.28,z0+(z1-z0)*.71]:
     if abs(x)<6 and z>=-10:continue
     R.append(hit(T,N,[x,9.85,z],[0,-1,0],1.2,['edge_net_fibre'],'actual upper wrapped catch lattice'))
  for x in [-8.95,8.95]:
   for z in [-11.25,-8.40,-5.35]:
    a=np.array([math.copysign(5.88,x),6.65,max(-9.95,min(z,-2.55))]);b=np.array([x,9.15,z]);p=(a+(b-a)*.018).tolist();R.append(inside_join(T,N,p,['edge_net_iron','ledge_mineral']))
 elif k==4:
  Y=6.25
  for x in [-24,-18,-12,-6,0,6,12,18,24]:
   for z in [-1.3,-1.9,-.5]:B.append(bearing(T,N,x,z))
   # Actual intersection of the diagonal bearing member and the grounded pier.
   a=np.array([x,2,-.52]);b=np.array([x,Y-.70,3.94]);p=(a+(b-a)*.025).tolist();R.append(inside_join(T,N,p,['ledge_steel','arch_oxide_stone']))
   p=(a+(b-a)*.976).tolist();R.append(inside_join(T,N,p,['ledge_steel','ledge_wood']))
   R.append(inside_join(T,N,[x,Y-.21,-1.78],['wood_pale_worn','ledge_wood']))
  for x in np.linspace(-25.4,25.4,18):
   for z in [-1.70,.68,2.12,3.8]:R.append(surface(T,N,x,Y,z,['ledge_wood','wood_pale_worn']));R.append(clear(T,N,[x,Y+.17,z],[0,1,0],1.9,'actual continuous wide plank public route'))
  for x in np.linspace(-24,24,13):R.append(hit(T,N,[x,Y+1.15,4.5],[0,0,-1],.75,['ledge_steel'],'actual continuous outer top guardrail'))
 failures=[x for x in B+R if not x['pass']]
 results.append({'file':row['file'],'sha256':row['sha256'],'bearingTests':len(B),'independentRoleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes' for x in R),'failures':failures})
 print(row['file'],len(B),len(R),'failed',len(failures),failures[:4],flush=True)
Q={'scope':'Actual independent GLB ray/role local geometry tests. Not engineering certification, navigation, source installation or operations.','designs':len(results),'bearingTests':sum(x['bearingTests']for x in results),'roleTests':sum(x['independentRoleTests']for x in results),'closedVolumeContactTests':sum(x['closedVolumeContactTests']for x in results),'failureCount':sum(len(x['failures'])for x in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS'if Q['failureCount']==0 else 'HOLD',Q['failureCount']);assert Q['failureCount']==0
