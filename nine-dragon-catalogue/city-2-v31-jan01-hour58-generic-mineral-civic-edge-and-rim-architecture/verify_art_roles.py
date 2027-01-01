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
def norm(v):v=np.asarray(v,float);return v/np.linalg.norm(v)
def placed(cx,cz,t,x,z):return cx+x*math.sin(t)+z*math.cos(t),cz-x*math.cos(t)+z*math.sin(t)
def pair(a):return zip(a[:-1],a[1:])
for k,row in enumerate(M['models']):
 T,N,images=parse(row);B=[];R=[]
 if k==0:
  for x in [-11,-6.3,-1.7,3.4,8.3,11]:
   B.append(bearing(T,N,x,3.5))
   R.append(inside_join(T,N,[x,.36,3.5],['wash_damp_stone','wash_river_timber']))
   R.append(hit(T,N,[x+.40,2.8,3.5],[-1,0,0],.8,['wash_river_timber'],'actual stage bearing timber'))
  for x in np.linspace(-10.9,10.9,15):
   for z in [.80,1.92,3.25]:
    R.append(surface(T,N,float(x),3.25,float(z),['wash_court_granite','wash_river_timber'],.06));R.append(clear(T,N,[float(x),3.39,float(z)],[0,1,0],2.05,'open wash/landing route'))
  for x in [-8.,0.,8.]:
   B.append(bearing(T,N,x,-3.74));R.append(surface(T,N,x,4.23,-3.74,['wash_pool_opaque']))
   for t in np.linspace(0,math.tau,9)[:-1]:
    R.append(surface(T,N,x+.97*math.cos(t),4.59,-3.74+.97*math.sin(t),['wash_vat_copper']))
   R.append(inside_join(T,N,[x+.96,4.13,-3.74],['wash_vat_brick','wash_vat_copper']))
  for x in [-9,-3,2,8]:
   R.append(hit(T,N,[x,8,-3],[0,-1,0],2,['wash_oxidized_roof'],'actual continuous rain canopy'))
  for x in [-11.5,-5.8,5.8,11.5]:
   for z in [-6.1,-1.1]:R.append(inside_join(T,N,[x,3.23,z],['wash_river_timber','wash_court_granite']))
 elif k==1:
  for cx,cz,theta,w,top in [(-10.75,-3.55,1.3,10.1,7.05),(.15,-5.15,math.pi/2,10.5,7.62),(11.15,-2.95,1.98,10.4,6.88)]:
   for xx in np.linspace(-w/2+.55,w/2-.55,4):
    x,z=placed(cx,cz,theta,xx,.73);B.append(bearing(T,N,x,z));R.append(inside_join(T,N,[x,.36,z],['rim_mineral_damp','rim_bronze']))
   for j in range(4):
    xx=-w/2+(j+.5)*w/4;x,z=placed(cx,cz,theta,xx,1.0)
    R.append(surface(T,N,x,2.55,z,['rim_mineral_light']))
    R.append(clear(T,N,[x,2.75,z],[0,1,0],1.60,'open court-side passage'))
    h=top-2.55
    for lev in range(1):
     xx2=xx-.28;x,z=placed(cx,cz,theta,xx2,.66)
     R.append(hit(T,N,[x,2.55+lev*h+1.26,z],[-math.cos(theta),0,-math.sin(theta)],1.5,['rim_house_recess'],'actual deep window recess'))
     x,z=placed(cx,cz,theta,xx,-2.2);R.append(hit(T,N,[x,top+2.0,z],[0,-1,0],4,['rim_house_roof'],'actual complete roof'))
   for xx in [-w*.34,0,w*.34]:
    x,z=placed(cx,cz,theta,xx,-2.2);B.append(bearing(T,N,x,z))
 elif k==2:
  C=np.array([[-16,-1],[-5,-1],[6,1.2],[16,4.4]],float);U=[]
  for i,p in enumerate(C):
   v=norm(C[min(i+1,len(C)-1)]-C[max(i-1,0)]);U.append(np.array([-v[1],v[0]]))
  for i,(a,b) in enumerate(pair(C)):
   n0,n1=U[i],U[i+1];E=a+2.7*n0;F=b+2.7*n1
   for f in [.16,.5,.84]:
    p=E+(F-E)*f;v=norm(n0*(1-f)+n1*f);q=p-.07*v
    B.append(bearing(T,N,float(q[0]),float(q[1])))
    R.append(inside_join(T,N,[float(q[0]),.45,float(q[1])],['road_mineral_damp','road_mineral_warm']))
   for f in np.linspace(.1,.9,6):
    p=a+(b-a)*f;v=norm(n0*(1-f)+n1*f)
    for dx in [-1.65,0,1.24]:
     q=p+dx*v;R.append(surface(T,N,float(q[0]),4.1,float(q[1]),['road_paved_slate']));R.append(clear(T,N,[float(q[0]),4.32,float(q[1])],[0,1,0],1.85,'clear continuous road'))
    q=E+(F-E)*f-.19*v;R.append(surface(T,N,float(q[0]),5.48,float(q[1]),['road_mineral_coping']))
 elif k==3:
  X=[-16,-9,-3,2,8,16];Z=[-12,-7,-1,5,10,13];hole={(1,2),(3,1)}
  for x,z in [(-14,-10),(-14,0),(-14,11),(-1,-10),(-1,11),(14,-10),(14,0),(14,11),(-5,9),(6,-10)]:
   B.append(bearing(T,N,x,z));R.append(hit(T,N,[x+.65,4.6,z],[-1,0,0],1.3,['civic_structure_stone'],'actual supporting pier'));R.append(clear(T,N,[x+1.15,1.2,z],[0,1,0],2.2,'open underdeck gallery'))
  for i,(a,b) in enumerate(pair(X)):
   for j,(c,d) in enumerate(pair(Z)):
    for q in [.21,.50,.79]:
     x=a+(b-a)*q;z=c+(d-c)*.42+.035
     if (i,j) in hole:R.append(clear(T,N,[x,7.0,z],[0,-1,0],3.3,'genuine full depth deck void'))
     else:R.append(surface(T,N,x,5.55,z,['civic_path_pale','civic_slate_warm','civic_slate_deep','civic_slate_terra','civic_structure_stone','civic_brass_band'],.17))
  for z in np.arange(-11.2,13,1.7):
   R.append(surface(T,N,-2.72,5.575,float(z),['civic_brass_band']));R.append(clear(T,N,[-.6,5.74,float(z)],[0,1,0],2.0,'open processional court path'))
  for x in [-10,0,10]:
   R.append(hit(T,N,[x,4.93,13.9],[0,0,-1],1.1,['civic_fascia_red'],'actual red structural edge finish'))
 elif k==4:
  for x in np.linspace(-13.9,13.9,9):
   B.append(bearing(T,N,float(x),.0));R.append(hit(T,N,[float(x)+.7,4.2,1.0],[-1,0,0],1.4,['ledge_stone_sienna'],'cliff support buttress'))
   R.append(inside_join(T,N,[float(x),7.70,1.97],['ledge_stone_sienna','ledge_paving_warm']))
  for x in np.linspace(-14.7,14.7,19):
   for z in [-.70,.4,1.9]:
    R.append(surface(T,N,float(x),8.2,z,['ledge_paving_warm']));R.append(clear(T,N,[float(x),8.4,z],[0,1,0],1.75,'continuous cliff ledge clear route'))
  for i in range(24):
   x=-15+(i+.5)*1.25;R.append(surface(T,N,x,8.27,2.55,['ledge_coping_pale','ledge_paving_warm']))
  for x in [-12.4,-5.2,4.1,11.6]:
   B.append(bearing(T,N,x,-4));R.append(hit(T,N,[x,6.8,5],[0,0,-1],10,['ledge_stone_olive','ledge_stone_sienna','ledge_stone_ochre'],'lower weathered structural geological layer'))
 failures=[x for x in B+R if not x['pass']]
 results.append({'file':row['file'],'sha256':row['sha256'],'bearingTests':len(B),'independentRoleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes' for x in R),'failures':failures})
 print(row['file'],len(B),len(R),'failed',len(failures),failures[:4],flush=True)
Q={'scope':'Actual exported generic GLB triangle-ray local architectural roles and independently freely selected metre datum; not engineering certification, navigation, source fit or game installation.','designs':len(results),'bearingTests':sum(x['bearingTests']for x in results),'roleTests':sum(x['independentRoleTests']for x in results),'closedVolumeContactTests':sum(x['closedVolumeContactTests']for x in results),'failureCount':sum(len(x['failures'])for x in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS'if Q['failureCount']==0 else 'HOLD',Q['failureCount']);assert Q['failureCount']==0
