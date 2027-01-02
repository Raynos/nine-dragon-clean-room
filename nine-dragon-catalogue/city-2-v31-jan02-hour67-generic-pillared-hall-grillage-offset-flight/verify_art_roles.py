"""Independent actual embedded GLB local geometry, common bearing datum, open civic route and role checks."""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np,math
from PIL import Image
ROOT=Path(__file__).resolve().parent;M=json.load(open(ROOT/'manifest.json'));results=[];HASH=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=ROOT/'models'/row['file'];b=p.read_bytes();assert HASH(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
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
  if key not in _cache:_cache[key]=closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)+closed_chunks(T,N,mat,12)+(closed_sliding(T,N,mat,16) if mat in ('nave_red','nave_pale','nave_cast') else [])
  out.append(hit_inside_components(_cache[key],point))
 return {'role':'actual same-point two distinct solid material volumes','point':point,'materials':materials,'actual':out,'pass':all(out)}
def norm(v):
 v=np.asarray(v,float);return v/np.linalg.norm(v)
def roof(T,N,x,y,z,mats,tol=.035):
 R=surface(T,N,x,y,z,mats,tol);R['role']='actual exposed roof or deck plane';return R
def downward(T,N,x,y,z,dist,mats,role):return hit(T,N,[x,y,z],[0,-1,0],dist,mats,role)
def closed_sliding(T,N,mat,n=16):
 Q=T[N==mat];out=[];seen=set()
 for i in range(len(Q)-n+1):
  q=Q[i:i+n];pts=np.rint(q*1e6).astype('i8');edges=Counter()
  for tri in pts:
   for j in range(3):edges[tuple(sorted((tuple(tri[j]),tuple(tri[(j+1)%3]))))]+=1
  if edges and set(edges.values())=={2}:
   key=tuple(sorted(tuple(a)for a in np.unique(pts.reshape(-1,3),axis=0)))
   if key in seen:continue
   seen.add(key);out.append((q,q.min((0,1)),q.max((0,1))))
 return out
_station_bank={}
def station_roof_join(T,N,p,ma):
 if ma not in _station_bank:_station_bank[ma]=closed_components(T,N,ma)+independent_axis_box_components(T,N,ma)+closed_sliding(T,N,ma)
 # Explicit both actual material volumes. Ring sector may have any primitive stream offset.
 if 'station_steel' not in _station_bank:_station_bank['station_steel']=closed_components(T,N,'station_steel')+independent_axis_box_components(T,N,'station_steel')
 a=hit_inside_components(_station_bank['station_steel'],p);b=hit_inside_components(_station_bank[ma],p)
 return {'role':'actual same-point two distinct solid material volumes','point':p,'materials':['station_steel',ma],'actual':[a,b],'pass':bool(a and b)}
def append(name,B,R):
 results.append({'file':name,'bearingTests':len(B),'roleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes'for x in R),'exposedPlaneTests':sum('plane'in x['role'] for x in R),'failureCount':sum(not x['pass']for x in B+R),'failures':[x for x in B+R if not x['pass']]})
def area(T,N,mats,y,expected,role):
 cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);sel=np.isin(N,mats)&(cross[:,1]>0)&(np.max(np.abs(T[:,:,1]-y),axis=1)<2e-5);ar=float(cross[sel,1].sum()/2)
 return {'role':role,'actual':ar,'expected':expected,'pass':bool(abs(ar-expected)<.003)}


def A(r,t,y=0):return np.array([r*math.cos(t),y,r*math.sin(t)])
def slope2(a,b,c,d,lo,hi,steps):return [(a+(b-a)*i/steps,lo+(hi-lo)*i/steps)for i in range(steps+1)]
# Independent actual triangle and positive closed construction checks for broad static architecture.
row=M['models'][0];T,N,_=parse(row);B=[];R=[];X=9.55;Z=15.15;H=18.15;spr=4.52;r=1.88;ro=2.28;z0=-14.40
# Continuous low actual foundation, all pairs of substantial mineral pillars and true roof braces.
for x in np.linspace(-8.82,8.82,9):
 for z in [-14,-10,-4,0,4,10,14]:
  B.append(bearing(T,N,x,z))
for t in [-10.9,-3.65,3.65,10.9]:
 for x in [-4.68,4.68]:
  R.append(inside_join(T,N,[x,.23,t],['nave_floor','nave_wet']))
  R.append(inside_join(T,N,[x,.68,t],['nave_wet','nave_cast']))
  R.append(inside_join(T,N,[x,H-1.08,t],['nave_cast','nave_iron']))
  R.append(inside_join(T,N,[x,H-.48,t],['nave_iron','nave_floor']))
for sg in [-1,1]:
 for t in [-11.4,-5.71,0,5.71,11.4]:
  # Truly attached full depth structural pilaster, roof side, and ceramic lower cladding.
  R.append(inside_join(T,N,[sg*9.51,13.10,t],['nave_pale','nave_cast']))
 for t in [-10,-4,4,10]:
  R.append(inside_join(T,N,[sg*9.52,2.55,t],['nave_cast','nave_jade']))
  R.append(inside_join(T,N,[sg*9.52,5.12,t],['nave_cast','nave_red']))
  R.append(inside_join(T,N,[sg*8.94,2.46,t],['nave_cast','nave_jade']))
  R.append(inside_join(T,N,[sg*8.94,4.82,t],['nave_cast','nave_red']))
  R.append(inside_join(T,N,[sg*9.26,H-.47,t],['nave_cast','nave_pale']))
 for x in [sg*4.20,sg*7.30]:
  R.append(inside_join(T,N,[x,H-.47,z0],['nave_cast','nave_floor' if abs(x)<6.75 else 'nave_pale']))
# Actual front and rear openings are true straight-through, no falsely complete playable route claimed.
for x in [-1.48,-.80,0,.80,1.48]:
 for Y in [1.10,2.60,4.75]:
  R.append(clear(T,N,[x,Y,-15.45],[0,0,1],30.95,'actual protected tall arch and true open hall corridor'))
for x in [-.70,0,.70]:
 for Y in [5.76,6.08]:
  R.append(clear(T,N,[x,Y,-15.45],[0,0,1],30.95,'actual curved arch crown clear opening'))
for x in [-1.45,-.75,0,.75,1.45]:
 for z in np.linspace(-14.30,14.30,20):
  R.append(roof(T,N,x,.25,z,['nave_pale'],.012));R.append(clear(T,N,[x,.36,z],[0,1,0],2.50,'actual uninterrupted central hall walking surface'))
for sidez in [z0-.56,z0+.56]:
 for sg in [-1,1]:
  # True inside same closed ring volumes, not surface proximity.
  R.append(inside_join(T,N,[sg*2.24,spr+.095,sidez],['nave_pale','nave_red']))
# Actual roof plane and rear supporting upper wall.
for x in [-8.65,-5.2,-3.1,0,3.1,5.2,8.65]:
 for z in np.linspace(-13.95,13.95,13):
  R.append(roof(T,N,x,H,z,['nave_pale','nave_floor','nave_roof'],.01))
for x in [-5,0,5]:
 R.append(inside_join(T,N,[x,H-.495,14.75],['nave_cast','nave_roof' if x==0 else 'nave_floor']))
append(row['file'],B,R)

row=M['models'][1];T,N,_=parse(row);B=[];R=[];Y=11.65;Xs=[-10.1,-3.35,3.35,10.1];Zs=[-12.9,-6.45,0,6.45,12.9]
for x in Xs:
 for z in Zs:
  B.append(bearing(T,N,x,z))
  R.append(inside_join(T,N,[x,.28,z],['grid_wet','grid_cast']))
  R.append(inside_join(T,N,[x+.29,.83,z],['grid_cast','grid_jade']))
  R.append(inside_join(T,N,[x+.225,3.08,z],['grid_dark','grid_jade']))
  R.append(inside_join(T,N,[x+.29,Y-1.30,z],['grid_jade','grid_rust']))
  R.append(inside_join(T,N,[x,Y-.84,z],['grid_rust','grid_jade']))
  ma='grid_wood' if abs(x)>8.85 else 'grid_lane' if abs(x)<=3.35 else 'grid_deck'
  # Shared top segmentation at x±3.35: evaluate a positive interior either side, not at boundary.
  xp=x-.045 if x==3.35 else x+.045 if x==-3.35 else x
  R.append(inside_join(T,N,[xp,Y-.49,z+.041],['grid_jade',ma]))
for x in np.linspace(-10.70,10.70,22):
 for z in np.linspace(-13.1,13.1,21):
  R.append(roof(T,N,x,Y,z,['grid_wood','grid_lane','grid_deck'],.012))
  R.append(clear(T,N,[x,Y+.14,z],[0,1,0],2.15,'actual uninterrupted top industrial deck'))
for x in [-6.7,0,6.7]:
 for y in [1.4,5.7,8.5]:R.append(clear(T,N,[x,y,-11.92],[0,0,1],23.84,'actual open lower central structural aisles'))
for z in [-9.6,-3.2,3.2,9.6]:
 for y in [1.4,5.7,8.5]:R.append(clear(T,N,[-9.1,y,z],[1,0,0],18.2,'actual open lower transverse aisle'))
for x in [Xs[0],Xs[-1]]:
 for a,b in [(Zs[0],Zs[1]),(Zs[-2],Zs[-1])]:
  for start,end in [([x,1.20,a],[x,Y-1.41,b]),([x,1.34,b],[x,Y-1.53,a])]:
   p=np.array(start)+(np.array(end)-start)*.009
   R.append(inside_join(T,N,p.tolist(),['grid_rust','grid_dark']))
append(row['file'],B,R)

row=M['models'][2];T,N,_=parse(row);B=[];R=[];N0=15;W=2.48;L=4.65;J=2.62;G=2.50;centers=[0.,0.,1.65,1.65,-.65];x0=-18.05;B0=1.68
for k in range(6):
 x=x0-2.60 if k==0 else x0+(k-1)*(L+J)+L;y=B0+k*G
 zA=centers[max(0,k-1)];zB=centers[min(4,k)];a=min(zA,zB)-W/2;b=max(zA,zB)+W/2;d=2.60 if k==0 else J;cx=x+d*.5
 for z in [a+.15,b-.15]:
  B.append(bearing(T,N,cx,z))
  R.append(inside_join(T,N,[cx,.30,z],['flight_wet','flight_cast']))
  R.append(inside_join(T,N,[cx,y-.54,z],['flight_oxide','flight_cast' if k<=2 else 'flight_jade']))
  R.append(inside_join(T,N,[cx,y-.35,z],['flight_oxide','flight_board']))
  R.append(inside_join(T,N,[cx,y-.36,z],['flight_dark','flight_board']))
 for u in np.linspace(.15,.85,10):
  for off in [-.65,-.35,0,.35,.65]:
   z=zA+(zB-zA)*u+off
   R.append(roof(T,N,x+d*u,y,z,['flight_board'],.012));R.append(clear(T,N,[x+d*u,y+.12,z],[0,1,0],2.15,'actual widened continuous offset grade landing'))
for k,z in enumerate(centers):
 x=x0+k*(L+J);y=B0+k*G;rise=G/N0;step=L/N0
 for i in range(N0):
  a=x+i*step;X=a+step*.48;Y=y+(i+1)*rise
  for q in [-.82,-.42,0,.42,.82]:
   R.append(roof(T,N,X,Y,z+q,['flight_tread'],.012));R.append(clear(T,N,[X,Y+.13,z+q],[0,1,0],2.15,'actual protected stair treads and headroom'))
  if i%2==0:
   R.append(inside_join(T,N,[X,Y-.40,z],['flight_tread','flight_oxide']))
   for sg in [-1,1]:
    R.append(inside_join(T,N,[X,Y-.54,z+sg*(W/2-.05)],['flight_dark','flight_oxide']))
 for sg in [-1,1]:
  if k>=2:
   oldz=centers[k-1];A=min(z,oldz)-W/2+.15;C=max(z,oldz)+W/2-.15;P0=A if sg<0 else C;zz=z+sg*(W/2-.05)
   start=np.array([x-J*.5,y-3.15,P0]);end=np.array([x+L*.53,y+G*.53-.49,zz])
   q=start+(end-start)*.015;p=end+(start-end)*.012
   R.append(inside_join(T,N,q.tolist(),['flight_oxide','flight_cast' if k<=2 else 'flight_jade']))
   R.append(inside_join(T,N,p.tolist(),['flight_oxide','flight_dark']))
append(row['file'],B,R)
Q={'scope':'Independent actual exported static geometry proof; true open grade transitions, bearing and positive closed construction contacts, exposed planes. Not source placement, engineering or gameplay.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+chr(10));print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],[{k:v for k,v in x.items()if k!='actual'}|{'actual':x['actual']if isinstance(x.get('actual'),(dict,float,int))or x.get('actual')is None else [bool(q)for q in x.get('actual',[])]}for x in r['failures'][:30]],flush=True)
assert Q['failureCount']==0
