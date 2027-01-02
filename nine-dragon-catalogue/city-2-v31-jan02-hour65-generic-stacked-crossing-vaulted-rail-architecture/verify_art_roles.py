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
# 1. Three complete distinct grades. Each reaches its own grounded end mass, no functional load certification.
row=M['models'][0];T,N,_=parse(row);B=[];R=[]
grades=[(-7.8,10.6,22.8,2.55,2.6,'stack_oxide'),(0.0,21.0,25.5,2.75,3.1,'stack_teal'),(8.6,31.4,29.0,2.95,3.5,'stack_dark')]
for g,(z,Y,L,w,depth,ma) in enumerate(grades):
 bot=Y-depth;top=Y-.61;X=np.linspace(-L,L,13);pz=[z-w+.28,z+w-.28]
 for x in [-L+1.55,L-1.55]:
  for dx,dz in [(0,0),(-.4,-.65),(.67,.6)]:B.append(bearing(T,N,x+dx,z+dz))
  R.append(inside_join(T,N,[x,1.28,z],['stack_wet','stack_cast']))
  for zz in pz:R.append(inside_join(T,N,[x,bot,zz],['stack_pale',ma]))
 for x in np.linspace(-L+.60,L-.60,22):
  for zz in [z-w+.61,z-1.05,z,z+1.05,z+w-.61]:
   R.append(roof(T,N,float(x),Y,zz,['stack_deck']));R.append(clear(T,N,[float(x),Y+.22,zz],[0,1,0],2.10,'actual grade clear central visual route'))
 for zz in [z-1.1,z,z+1.1]:
  for y in [bot+.48,(bot+top)*.5,top-.40]:R.append(clear(T,N,[-L+5.0,y,zz],[1,0,0],L*2-10.,'actual clear open truss underbelly'))
 for zz in pz:
  for x in X:
   # Seat's physical interior: end material terminates exactly on x=±L. Witness 8cm inside,
   # within both the actual projected collar and the corresponding actual chord/deck volume.
   xc=np.sign(x)*min(abs(x),L-.08)
   R.append(inside_join(T,N,[float(xc),top+.08,zz],[ma,'stack_bearing']))
   R.append(inside_join(T,N,[float(xc),Y-.49,zz],['stack_cast','stack_bearing']))
   R.append(inside_join(T,N,[float(x),bot+.055,zz],['stack_dark','stack_bearing']))
  for i,(a,b) in enumerate(zip(X[:-1],X[1:])):
   if g!=1 or i in [0,1,4,7,10,11]:
    p,q=(bot,top)if (i+g)%2==0 else(top,bot);a=np.array([a,p,zz]);b=np.array([b,q,zz])
    for k in [.018,.982]:R.append(inside_join(T,N,(a+(b-a)*k).tolist(),[ma,'stack_bearing']))
 R.append(area(T,N,['stack_deck'],Y,2*L*2*w,'actual separate grade exposed full deck plane area'))
append(row['file'],B,R)

# 2. Complete vaulted hall, actual solid shell and true interior walking clearances.
row=M['models'][1];T,N,_=parse(row);B=[];R=[];L=17.2;r=7.65;A=8.55;S=5.5;plat=.89
for x in [-7.8,-5.0,0,5.0,7.8]:
 for z in [-15,0,15]:B.append(bearing(T,N,x,z))
B.append(bearing(T,N,6.3,19.2))
for x in [-5.8,-3.0,0,1.0]:
 for z in np.linspace(-16.1,16.1,17):
  R.append(roof(T,N,x,0,float(z),['station_floor']));R.append(clear(T,N,[x,.12,float(z)],[0,1,0],2.5,'actual clear main underground corridor'))
 for y in [.25,1.6,3.6]:R.append(clear(T,N,[x,y,-17.4],[0,0,1],34.8,'actual open axial through-vault rail corridor'))
for x in [2.75,3.65]:
 for z in np.linspace(-16.1,16.1,17):
  R.append(roof(T,N,x,plat,float(z),['station_platform','station_yellow'],.02));R.append(clear(T,N,[x,plat+.14,float(z)],[0,1,0],2.10,'actual free platform pedestrian lane'))
# Actual complete exposed arch shell exterior and mineral shoulders below it.
for t in np.linspace(.13,math.pi-.13,21):
 x=(r+A)*.5*math.cos(t);y=S+(r+A)*.5*.70*math.sin(t)
 R.append(hit(T,N,[x,y,-17.6],[0,0,1],1.2,['station_brick','station_cream'],'actual arch shell thickness at open end'))
ribs=np.linspace(-L+.35,L-.35,9)
for z in ribs[1:-1]:
 x=4.65
 R.append(inside_join(T,N,[x,plat-.019,float(z)],['station_steel','station_platform']))
 R.append(inside_join(T,N,[x,8.10,float(z)],['station_steel','station_bronze']))
 # Direct actual roof underside ray, then positive inside-volume roof seating check.
 rx=x+1;roofsel=np.isin(N,['station_brick','station_cream'])&(T[:,:,1].max(1)>8.0)
 h=first(T[roofsel],N[roofsel],[rx,8.35,float(z)],[0,1,0],4.0)
 R.append({'role':'actual roof bearing intersection sight','actual':h,'pass':h is not None})
 if h:
  pt=[rx,float(h['worldHit'][1])+.025,float(z)];R.append(station_roof_join(T,N,pt,h['material']))
# Station exit stair sampled at true step centers, actual protected headroom. No functional navigation.
z0=10.5;z1=L+.85;x0=5.5;x1=7.15;n=17;dy=2.70/n
for i in range(n):
 z=z0+(z1-z0)*(i+.5)/n;y=plat+(i+1)*dy
 for x in [5.83,6.33,6.83]:
  R.append(roof(T,N,x,y,z,['station_platform','station_yellow'],.025));R.append(clear(T,N,[x,y+.12,z],[0,1,0],1.95,'actual exit stair headroom'))
for x in [5.65,6.3,7.05]:
 for z in [z1+.2,z1+1.10,z1+2.15]:
  R.append(roof(T,N,x,plat+2.70,z,['station_platform'],.02));R.append(clear(T,N,[x,plat+2.84,z],[0,1,0],2.05,'actual raised exit landing clear headroom'))
# The added landing and its mineral support meet over full footprint. Check actual downward from center beneath roof vertex.
for x in [5.65,6.3,7.05]:
 for z in [z1+.25,z1+1.1,z1+2.1]:R.append(hit(T,N,[x,-.39,z],[0,1,0],.20,['station_cream'],'actual dedicated grounded exit support'))
append(row['file'],B,R)

# 3. Curved actual hewn shell. Centerline clearance verified along each individual curved segment.
row=M['models'][2];T,N,_=parse(row);B=[];R=[];zs=np.linspace(-18,18,33)
def frame(z):
 x=5.4*((z+18)/36)**2;d=2*5.4*(z+18)/(36*36);v=norm([1,0,-d]);return np.array([x,0,z]),v
for z in zs[1:-1]:
 c,U=frame(float(z))
 for x in [-3.0,0,3.0]:
  a=c+U*x;B.append(bearing(T,N,float(a[0]),float(a[2]),-.31))
  R.append(roof(T,N,float(a[0]),0,float(a[2]),['bend_floor'],.015))
 for x in [-2.0,0,2.0]:
  a=c+U*x+[0,.12,0];R.append(clear(T,N,a.tolist(),[0,1,0],5.25,'actual clear curved rail corridor headroom'))
for za,zb in zip(zs[:-1],zs[1:]):
 a,U=frame(float(za));b,V=frame(float(zb))
 for x in [-2.15,0,2.15]:
  for y in [.15,1.8,4.75]:
   p=a+U*x+[0,y,0];q=b+V*x+[0,y,0];delta=q-p
   R.append(clear(T,N,p.tolist(),delta.tolist(),np.linalg.norm(delta),'actual clear piecewise curved route segment'))
rock=['bend_rock','bend_floor','bend_lintel'];nn=np.array(['whole_hewn_closed_shell'if j in rock else str(j)for j in N]);sel=nn=='whole_hewn_closed_shell'
for i in [2,6,10,14,18,22,26,30]:
 z=float(zs[i]);c,U=frame(z)
 def at(x,y):return c+U*x+[0,y,0]
 for e in [-1,1]:
  R.append(inside_join(T,nn,at(e*3.77,-.065).tolist(),['whole_hewn_closed_shell','bend_collar']))
  R.append(inside_join(T,N,at(e*3.1,5.92).tolist(),['bend_steel','bend_collar']))
 # Actual cap I-section flanges form integral web contact on each side; positive interior overlap.
 for x in [-2.40,0,2.40]:
  for yy in [5.95-.136,5.95+.136]:R.append(inside_join(T,N,at(x,yy).tolist(),['bend_steel','bend_flange']))
 # actual fixed high side conduit bracket contact, measured on the collar and conduit solid.
 for y,ma in [(4.48,'bend_dark'),(4.78,'bend_flange'),(5.08,'bend_dark')]:
  # Longitudinal conduits are closed cylinders meeting at literal zero-thickness joint planes.
  # Test positive same-point material inside adjacent actual conduit segment and the actual broad transverse saddle.
  a=at(3.22,y);c1,U1=frame(float(zs[i+1]));b=c1+U1*3.22+[0,y,0];q=a+(b-a)*.045
  R.append(inside_join(T,N,q.tolist(),['bend_collar',ma]))
 for x in [-2.42,0,2.42]:
  p=at(x,6.15);h=first(T[sel],N[sel],p.tolist(),[0,1,0],2.5)
  R.append({'role':'actual rough ceiling above steel cap','actual':h,'pass':h is not None})
  if h:
   pt=at(x,float(h['worldHit'][1])+.025);R.append(inside_join(T,nn,pt.tolist(),['whole_hewn_closed_shell','bend_collar']))
append(row['file'],B,R)
Q={'scope':'Independently authored actual GLB route physical surfaces, bearing, geometric local clearances and actual solid contact only. No source fit, navigation/rail/functional engineering or gameplay.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(D/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],r['failures'][:5],flush=True)
assert Q['failureCount']==0
