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
def norm(v):
 v=np.asarray(v,float);return v/np.linalg.norm(v)
def roof(T,N,x,y,z,mats,tol=.035):
 R=surface(T,N,x,y,z,mats,tol);R['role']='actual exposed roof or deck plane';return R
def downward(T,N,x,y,z,dist,mats,role):return hit(T,N,[x,y,z],[0,-1,0],dist,mats,role)
def append(name,B,R):
 results.append({'file':name,'bearingTests':len(B),'roleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes'for x in R),'exposedPlaneTests':sum('plane'in x['role'] for x in R),'failureCount':sum(not x['pass']for x in B+R),'failures':[x for x in B+R if not x['pass']]})
def area(T,N,mats,y,expected,role):
 cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);sel=np.isin(N,mats)&(cross[:,1]>0)&(np.max(np.abs(T[:,:,1]-y),axis=1)<2e-5);ar=float(cross[sel,1].sum()/2)
 return {'role':role,'actual':ar,'expected':expected,'pass':bool(abs(ar-expected)<.003)}
# 1. Actual complete cantilever seats and clear top bays.
row=M['models'][0];T,N,_=parse(row);B=[];R=[];Y=9.8;w=2.55;L=17.5
for x in [-15.8,15.8]:
 for dx,dz in [(0,0),(-.55,.6),(.7,-.6)]:B.append(bearing(T,N,x+dx,dz))
 R.append(inside_join(T,N,[x,1.11,0],['ledge_mineral','ledge_dark_foot']))
 R.append(inside_join(T,N,[x,Y-3.60,0],['ledge_mineral','ledge_old_steel']))
 for e in [-1,1]:R.append(inside_join(T,N,[x,Y-.59,e*(w-.28)],['ledge_mineral','ledge_web_green']))
deck=['ledge_cream_tile','ledge_pale_paving']
for x in np.linspace(-16.6,16.6,19):
 for z in [-1.9,-.65,0,.65,1.9]:
  R.append(roof(T,N,float(x),Y,z,deck));R.append(clear(T,N,[float(x),Y+.17,z],[0,1,0],2.0,'actual central clear deck route'))
bays=[(-12.2,-4.5,-1),(3.1,12.8,-1),(3.1,12.8,1)];out=5.4
for a,b,e in bays:
 for x in np.linspace(a+.50,b-.50,8):
  for z in [3.1,4.0,4.9]:
   R.append(roof(T,N,float(x),Y,e*z,deck));R.append(clear(T,N,[float(x),Y+.15,e*z],[0,1,0],2.0,'actual lateral clear lookout shelf'))
 for x in [a+.40,(a+b)*.5,b-.40]:
  za=e*(w-.28);zo=e*(out-.28);p=np.array([x,Y-3.6,za]);q=np.array([x,Y-.39,zo]);
  # Exact positive-volume witnesses offset from literal member endpoints into both bearing volumes.
  for k in [.017,.981]:R.append(inside_join(T,N,(p+(q-p)*k).tolist(),['ledge_web_green','ledge_old_steel']))
  R.append(inside_join(T,N,[x,Y-.40,zo],['ledge_old_steel','ledge_mineral']))
R.append(area(T,N,deck,Y,2*L*2*w+sum((b-a)*(out-w)for a,b,e in bays),'actual combined central/side shelf projected plane area'))
append(row['file'],B,R)
# 2. Actual both closed irregular rock shells: explicit direct physical aperture through the entire pair.
row=M['models'][1];T,N,_=parse(row);B=[];R=[];X=np.array([-19,-16.,-12.5,-8.7,-4.65,4.65,8.4,12.,15.9,19.]);lo=2.35;hi=11.75;Z=18.3
rock=['cut_shale','cut_strata','cut_damp','cut_olive','cut_living_rock']
for side in [-1,1]:
 for x in [-16,-7,0,7,16]:B.append(bearing(T,N,x,side*21.3))
 for x in [-16,-9,0,9,16]:
  for zz in [20.0,22.,23.0]:R.append(roof(T,N,x,31.1,side*zz,rock,.015))
 # Actual behind and exterior closed mineral faces, with actual rectangular through-cut opening.
 for x in [-16,-8,-5.9,5.9,8,16]:
  for y in [3.8,7.8,12.5,18.1,25.6]:
   R.append(hit(T,N,[x,y,side*15],[0,0,side],11,rock+['cut_masonry','cut_stone_old'],'actual bounded rock face remains opaque'))
 for e in [-1,1]:
  x=e*(4.65+.53)
  for y in [4.2,6.9,10.3]:
   R.append(hit(T,N,[x,y,side*16.7],[0,0,side],3.6,['cut_masonry','cut_stone_old'],'actual dressed rectangular portal jamb'))
  R.append(hit(T,N,[x,11.98,side*16.7],[0,0,side],3.6,['cut_masonry','cut_stone_old'],'actual lintel shoulder bearing'))
 # Independent actual original-neutral rock closure contact; grouped only rock surface categories.
 nn=N.copy(); nn=np.array(['whole_rock_shell'if j in rock else str(j) for j in N])
 for x in [-5.18,5.18]:
  for y in [5.2,8.6]:
   R.append(inside_join(T,nn,[x,y,side*(Z+.55)],['whole_rock_shell','cut_masonry']))
for side in [-1,1]:
 for x in [-5.18,5.18]:
  for y in [4.5,7.5,10.5]:
   R.append(hit(T,N,[x,y,side*25.8],[0,0,-side],2.7,['cut_stone_old','cut_masonry'],'actual rear dressed portal surround'))
for x in np.linspace(-4.24,4.24,9):
 for y in np.linspace(2.68,11.48,9):
  R.append(clear(T,N,[float(x),float(y),-26.0],[0,0,1],52.0,'actual clear tunnel opening through both rock faces'))
# Exact actual top projected area: both rock walls no portal holes at top; variable front contour, sum integral by same actual X grid.
def expected_width(side):
 x0=np.array([-19,-16.,-12.5,-8.7,-4.65,4.65,8.4,12.,15.9,19.])
 X=np.array([float(a+(b-a)*k/3)for a,b in zip(x0[:-1],x0[1:])for k in range(3)]+[19.0]);width=[]
 for x in X:
  y=31.1;near=min(1,math.hypot(max(0,abs(x)-4.65),max(0,lo-y,y-hi))/4.5);bed=y+x*.105+1.45*math.sin(x*.16+side*.8)
  f=near*(.84*math.sin(x*.39+bed*.18+side)+.49*math.cos(x*.17-bed*.65)+.38*math.sin(x*.91+y*.43+side)+.17*math.sin(x*1.7-y*.91));b=near*(.57*math.sin(x*.49+bed*.32-side)+.35*math.cos(x*.25-bed*.51)+.20*math.sin(x*1.13+y*.53+side))
  width.append(6.1+b-f)
 return float(np.sum(np.diff(X)*(np.array(width[:-1])+np.array(width[1:]))*.5))
R.append(area(T,N,rock,31.1,expected_width(-1)+expected_width(1),'actual complete exposed top rock plane projected area'))
append(row['file'],B,R)
# 3. Open-spandrel upper arch and independently grounded front lower crossing.
row=M['models'][2];T,N,_=parse(row);B=[];R=[];r=25.5;A=28.45;S=5.;oval=.96;Y=35.9;zs=[-3.22,3.22];L=30.5;W=4.50;front=8.6;low=13.2
for x in [-28,28]:
 for dx,z in [(0,0),(-.75,-1.1),(.75,1.1)]:B.append(bearing(T,N,x+dx,z))
 R.append(inside_join(T,N,[x,1.35,0],['rail_arch_wet','rail_arch_cast']))
 for z in zs:R.append(inside_join(T,N,[x,5.45,z],['rail_arch_turn','rail_arch_cast']))
for x in [-25.6,-11.7,11.7,25.6]:
 for z in [front-1.9,front+1.9]:
  for dx,dz in [(0,0),(.48,.50),(-.50,-.43)]:B.append(bearing(T,N,x+dx,z+dz))
  if abs(x)>20:R.append(inside_join(T,N,[x,1.1,z],['rail_arch_wet','rail_arch_cast']))
  else:
   R.append(inside_join(T,N,[x,1.28,z],['rail_arch_wet','rail_arch_turn']))
   for e in [-1,1]:
    p=np.array([x+e*1.55,1.78,z]);q=np.array([x+e*4.10,low-1.05,z])
    for k in [.017,.983]:R.append(inside_join(T,N,(p+(q-p)*k).tolist(),['rail_arch_oxide','rail_arch_bearing']))
    R.append(inside_join(T,N,[float(q[0]),low-1.22,z],['rail_arch_bearing','rail_arch_cast']))
# Upper arch bounds, true beyond-lip view rays, actual open central void below crown.
for t in np.linspace(.15,math.pi-.15,25):
 x=(r+A)*.5*math.cos(t);y=S+(r+A)*.5*oval*math.sin(t)
 # Front upper arch face must be seen as real casting, not a painted arch; lower deck may occlude below its top.
 R.append(hit(T,N,[x,y,4.6],[0,0,-1],2.3,['rail_arch_cast','rail_arch_turn','rail_arch_light'],'actual upper concrete arch rib face'))
for x in np.linspace(-14,14,11):
 for y in [7.0,11.0,17.0]:
  R.append(clear(T,N,[float(x),y,-4.8],[0,0,1],9.6,'actual open interior upper arch central void'))
for x in np.linspace(-29,29,26):
 for z in [-3.75,-1.9,0,1.9,3.75]:
  R.append(roof(T,N,float(x),Y,z,['rail_arch_deck']));R.append(clear(T,N,[float(x),Y+.2,z],[0,1,0],2.5,'actual upper deck unobstructed visual path'))
 for z in [front-1.8,front,front+1.8]:
  R.append(roof(T,N,float(x),low,z,['rail_arch_deck']));R.append(clear(T,N,[float(x),low+.2,z],[0,1,0],2.5,'actual separate lower deck visual path'))
for x in [-22.4,-16.8,-11.2,-5.6,0,5.6,11.2,16.8,22.4]:
 for z in zs:
  R.append(inside_join(T,N,[x,Y-.87,z],['rail_arch_cast','rail_arch_light']))
 # Actual post from underside bearing to crown; use three actual silhouette samples and no inferred load capacity.
 h=S+oval*math.sqrt(max(0,A*A-x*x))
 for z in zs:
  # Select front of each individual rib from inside open space between them.
  orig=[x,h-.41,0];side=-1 if z<0 else 1
  R.append(hit(T,N,orig,[0,0,side],4.5,['rail_arch_cast','rail_arch_turn','rail_arch_light'],'actual arch/spandrel contact region'))
R.append(area(T,N,['rail_arch_deck'],Y,2*L*2*W,'actual independent upper deck whole projected plane area'))
R.append(area(T,N,['rail_arch_deck'],low,2*L*6.2,'actual independent lower deck whole projected plane area'))
append(row['file'],B,R)
Q={'scope':'Actual original-neutral architecture closed local geometry, independently measured bearing/support volumes, true rock void, open arch and separate deck planes. Not source fit or functional engineering.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(D/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],r['failures'][:5],flush=True)
assert Q['failureCount']==0
