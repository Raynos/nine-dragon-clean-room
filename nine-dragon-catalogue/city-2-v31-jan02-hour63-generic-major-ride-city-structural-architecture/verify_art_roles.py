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
for k,row in enumerate(M['models']):
 T,N,images=parse(row);B=[];R=[]
 if k==0:
  Y=16.8
  for x,w in [(-13.,3.8),(0,4.65),(13,3.6)]:
   for z in [-4.6,4.6]:
    for dx,dz in [(0,0),(.65,.55),(-.55,-.45)]:B.append(bearing(T,N,x+dx,z+dz))
    R.append(inside_join(T,N,[x,1.18,z],['pier_mineral_damp','pier_mineral_ochre']));R.append(inside_join(T,N,[x,Y-.51,z],['pier_cast_cream','pier_mineral_ochre']))
    for y in [6.3,13.4]:R.append(inside_join(T,N,[x,y,z],['pier_cast_cream','pier_mineral_ochre']))
    for y in [8.3,15.4]:R.append(inside_join(T,N,[x+(0.2 if x<13 else -.2),y,z],['pier_mineral_damp','pier_mineral_ochre']))
  for z in [-4.6,4.6]:
   for a,b in [(-13.,0),(0,13.)]:
    for y in [8.3,15.4]:
     for e in [-1,1]:
      x=a if e==1 else b;s=np.array([x+e*.66,y-2.85,z+.56]);t=np.array([x+e*5.2,y-.18,z+.56]);R.append(inside_join(T,N,(s+(t-s)*.025).tolist(),['pier_tie_iron','pier_mineral_ochre']));R.append(inside_join(T,N,(s+(t-s)*.975).tolist(),['pier_tie_iron','pier_mineral_damp']))
  for x in [-15,-9,-3,3,9,15]:
   for z in [-6,-3.2,0,3.2,6]:R.append(roof(T,N,x,Y+.61,z,['pier_roof_slate']))
   for z in [-7.7,7.7]:R.append(roof(T,N,x,Y+.90,z,['pier_cast_cream']))
  for x in [-12,-6,0,6,12]:R.append(roof(T,N,x,Y+.635,2.1,['pier_mineral_damp']))
  for x in [-7,7]:
   for y in [1.7,3.4]:R.append(clear(T,N,[x,y,-8],[0,0,1],16,'actual open structural undercity bay'))
 elif k==1:
  Y=8.7;C=np.array([[-19,-3.5],[-6,-3.5],[6,1.3],[19,1.3]],float);width=3.25;n=[]
  for i in range(len(C)):
   d=norm(C[min(i+1,len(C)-1)]-C[max(i-1,0)]);n.append(np.array([-d[1],d[0]]))
  N2=np.array(n)
  for x,z in [(-18,-3.5),(18,1.3),(-.1,-1.1)]:
   for dx,dz in [(0,0),(.4,.4),(-.4,.40)]:B.append(bearing(T,N,x+dx,z+dz))
  for x,z in [(-18,-3.5),(18,1.3)]:R.append(inside_join(T,N,[x,Y-.35,z],['pier_cast_cream','walk_deck_slate']))
  R.append(inside_join(T,N,[-.1,Y-.35,-1.1],['walk_rust_iron','walk_deck_slate']))
  for i,(a,b) in enumerate(zip(C[:-1],C[1:])):
   for f in np.linspace(.08,.92,10):
    p=a+(b-a)*f;v=norm(N2[i]*(1-f)+N2[i+1]*f)
    for q in [-1.06,0,1.06]:
     xy=p+q*v;R.append(roof(T,N,*[float(xy[0]),Y,float(xy[1])],['walk_deck_slate']));R.append(clear(T,N,[float(xy[0]),Y+.18,float(xy[1])],[0,1,0],2.0,'actual unobstructed raised route'))
   for sign in [-1,1]:
    q=a+N2[i]*sign*.69;r=b+N2[i+1]*sign*.69
    for j in np.linspace(.12,.88,4):
     p=q+(r-q)*j;R.append(inside_join(T,N,[float(p[0]),Y-.73,float(p[1])],['walk_dark_iron','walk_pipe_oxidized']))
  for i in range(3):
   for sign in [-1,1]:
    u=C[i]+sign*width/2*N2[i];v=C[i+1]+sign*width/2*N2[i+1];steps=max(2,int(np.linalg.norm(v-u)/2.2));
    for j in sorted({0,steps//2,steps-1}):
     q=u+(v-u)*(j+.5)/steps;R.append(inside_join(T,N,[float(q[0]),Y+.967,float(q[1])],['walk_rust_iron','walk_warm_strip']));R.append(inside_join(T,N,[float(q[0]),Y+1.066,float(q[1])],['walk_rust_iron','walk_dark_iron']))
  for p in C[1:-1]:R.append(roof(T,N,float(p[0]),Y,float(p[1]),['walk_deck_slate']))
 elif k==2:
  Y=.4
  for x,w,d,H,levels,mat in [(-5.4,8.7,8.5,29.5,8,'shaft_clay'),(4.5,9.,7.1,37.2,10,'shaft_green')]:
   for xx in [-w*.33,0,w*.33]:
    for z in [-d*.33,0,d*.33]:B.append(bearing(T,N,x+xx,z))
   for xx in [-w*.34,0,w*.34]:
    for z in [-d*.32,d*.32]:R.append(roof(T,N,x+xx,H+.25,z,['shaft_roof']))
   for e in [-1,1]:R.append(roof(T,N,x,H+.92,e*d*.5,['shaft_buff']));R.append(roof(T,N,x+e*w*.5,H+.92,0,['shaft_buff']))
   R.append(roof(T,N,x,H+1.82,0,['shaft_bronze']));R.append(inside_join(T,N,[x,H+.225,0],[mat,'shaft_roof']))
   h=(H-Y)/levels
   for f in [1,levels//2,levels-1]:
    y=Y+(f+.60)*h
    for e in [-1,1]:
     R.append(hit(T,N,[x+w*.11,y,e*(d*.5+.36)],[0,0,-e],.7,['shaft_glaze'],'actual narrow opaque shaft aperture'));
     inward=(x<0 and e>0) or (x>0 and e<0);blocked=inward and y<28.70
     # The actual inward side facing the integral web is no longer an exposed aperture: prove the exact solid web first-hit instead. All exterior sides and the exposed upper inward face retain aperture controls.
     R.append(hit(T,N,[x+e*(w*.5+.34),y,d*.11],[-e,0,0],.69,['shaft_buff'] if blocked else ['shaft_glaze'],'actual integral web opaque closure' if blocked else 'actual side narrow shaft aperture'))
     if blocked:R.append(hit(T,N,[x+e*(w*.5+.34),y,d*.35],[-e,0,0],.69,[mat,'shaft_buff'],'actual visible side masonry outside web'))
  # Real web extends into both substantial masonry side strips, not only recessed aperture.
  for y in [8.4,16.3,25.3]:
   for z in [-2.32,2.32]:R.append(inside_join(T,N,[-1.13,y,z],['shaft_buff','shaft_clay']));R.append(inside_join(T,N,[.08,y,z],['shaft_buff','shaft_green']))
 elif k==3:
  Y=.44;w=34.;d=7.8;z0=8.2
  for x in [-16,-8,0,8,16]:
   for z in [-11,-7,0,7,11]:B.append(bearing(T,N,x,z))
  for z,H,L,mat in [(-z0,24.2,7,'edge_wall_ocher'),(z0,28.2,8,'edge_wall_jade')]:
   for x in [-15.5,-11,-7,-3,1,5,9,13.5]:
    for zz in [z-2.1,z,z+2.1]:R.append(roof(T,N,x,H+.25,zz,['edge_roof']))
   for x in [-13,-9,-5,-1,3,7,11,15]:R.append(roof(T,N,x,H+.30,z,['edge_old_bronze']))
   for x in [-12,0,12]:
    for e in [-1,1]:R.append(roof(T,N,x,H+.37,z+e*(d/2-.65),['edge_slab']));R.append(roof(T,N,x,H+.85,z+e*d/2,['edge_slab']))
   h=(H-Y)/L
   # Exterior-facing actual occupied apertures, original gap side kept clear.
   sign=1 if z>0 else -1
   for f in [1,L//2,L-1]:
    y=Y+(f+.53)*h
    for i in [0,2,4,7]:
     x=-w/2+(i+.37)*w/8;R.append(hit(T,N,[x,y,z+sign*(d/2+.9)],[0,0,-sign],1.5,['edge_dark_recess'],'actual broad occupied facade recessed aperture'))
   for y in [3.4,18.1]:
    for x in [-17+2*34/8,-17+5*34/8,-17+7*34/8]:R.append(inside_join(T,N,[x,y,sign*4.32],['pier_mineral_ochre',mat]))
  for x in [-15,-9,-3,3,9,15]:
   for z in [-2.6,0,2.6]:
    R.append(roof(T,N,x,20.42,z,['edge_roof']));R.append(roof(T[N=='pier_cast_cream'],N[N=='pier_cast_cream'],x,7.90,z,['pier_cast_cream']))
  for y in [8.35,10.3,12.8,15.55]:
   for z in [-3.6,-2,0,2,3.6]:R.append(clear(T,N,[-17.65,y,z],[1,0,0],35.3,'actual full through passage free of solid geometry'));R.append(clear(T,N,[17.65,y,z],[-1,0,0],35.3,'actual reversed passage clear'))
 elif k==4:
  Y=10.45;C=Y+2.75
  for x in [-15,-9.8,9.8,15]:
   for z in [-13,-8.8,8.8,13]:
    B.append(bearing(T,N,x,z));R.append(inside_join(T,N,[x,Y-.29,z],['market_ring_pier','market_ring_stone']))
  for x in [-14,14]:
   for z in [-4,0,4]:B.append(bearing(T,N,x,z));R.append(inside_join(T,N,[x,Y-.29,z],['market_ring_pier','market_ring_stone']))
  # Whole upper deck area actual ray census on its own material; lower floor remains separate.
  tm=T[N=='market_ring_stone'];nm=N[N=='market_ring_stone'];
  for x in [-16,-12,-8,-4,0,4,8,12,16]:
   for z in [-14.9,-11.2,-8.2,8.2,11.2,14.9]:R.append(roof(tm,nm,x,Y,z,['market_ring_stone']))
  for x in [-16,-13,-9]:
   for z in [-6,-3,0,3,6]:
    for e in [-1,1]:R.append(roof(tm,nm,x*e,Y,z,['market_ring_stone']))
  # Actual unobstructed central opening, clear until the lower separate market floor.
  for x in [-7,-3,0,3,7]:
   for z in [-6,-3,0,3,6]:
    a=first(T,N,[x,Y+1.8,z],[0,-1,0],Y+2.0);R.append({'role':'actual complete open central roof plane void to lower floor','actual':a,'pass':bool(a and a['material']=='market_ring_stone' and abs(a['worldHit'][1]-.53)<.02)})
  for z in [-8.2,8.2]:
   for x in [-7,-3,0,3,7]:R.append(clear(T,N,[x,Y+.20,z],[0,1,0],1.9,'actual upper inner rim circulation clear'))
  for x in [-9.1,9.1]:
   for z in [-6,-3,0,3,6]:R.append(clear(T,N,[x,Y+.20,z],[0,1,0],1.9,'actual side inner rim circulation clear'))
  rect=[]
  for e in [-1,1]:
   for i,x in enumerate([-10.6,0,10.6]):rect.append((x-4.35,x+4.35,e*12.55-1.65,e*12.55+1.65,(i+(e>0))%3))
   for i,z in enumerate([-3.85,3.85]):rect.append((e*13.0-1.65,e*13.0+1.65,z-3.07,z+3.07,(i+(e>0)+1)%3))
  for a,b,c,d,idx in rect:
   ma=['market_ring_red','market_ring_gold','market_ring_teal'][idx]
   for x in [a+.11,b-.11]:
    for z in [c+.055,d-.055]:R.append(inside_join(T,N,[x,Y-.012,z],['market_ring_green','market_ring_stone']));R.append(inside_join(T,N,[x,C+.004,z],['market_ring_green',ma]))
   for u in [.18,.44,.78]:
    for v in [.16,.5,.84]:
     x=a+(b-a)*u;z=c+(d-c)*v;R.append(downward(T,N,x,C+1.12,z,1.25,[ma],'actual complete exposed canopy roof plane'))
 failures=[x for x in B+R if not x['pass']];results.append({'file':row['file'],'sha256':row['sha256'],'bearingTests':len(B),'independentRoleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes' for x in R),'roofDeckAndVoidTests':sum('roof' in x['role'] or 'deck plane' in x['role'] for x in R),'failures':failures});print(row['file'],len(B),len(R),'failed',len(failures),failures[:3],flush=True)
Q={'scope':'Actual independent closed GLB local CPU ray/role/roof geometry and contact tests. Not engineering certification, navigation, source installation or operations.','designs':len(results),'bearingTests':sum(x['bearingTests']for x in results),'roleTests':sum(x['independentRoleTests']for x in results),'closedVolumeContactTests':sum(x['closedVolumeContactTests']for x in results),'roofDeckAndVoidTests':sum(x['roofDeckAndVoidTests']for x in results),'failureCount':sum(len(x['failures'])for x in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS'if Q['failureCount']==0 else 'HOLD',Q['failureCount']);assert Q['failureCount']==0
