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
def actual_ordered_closed_chunks(T,N,mat):
 # From exact emitted indexed triangle order: each closed shell terminates only when every undirected edge has exactly two incidences.
 # No model specification or source mesh required. This preserves separate adjoining wedge solids even when shared corners merge topological components.
 Q=T[N==mat];pts=np.rint(Q*1e6).astype('i8');edges=Counter();start=0;out=[];exposed=0;bad=0
 for i,tri in enumerate(pts):
  for j in range(3):
   e=tuple(sorted((tuple(tri[j]),tuple(tri[(j+1)%3]))));prev=edges[e];edges[e]+=1
   if prev==0:exposed+=1
   elif prev==1:exposed-=1
   elif prev==2:bad+=1
  if len(edges)>0 and not exposed and not bad:
   q=Q[start:i+1];out.append((q,q.min((0,1)),q.max((0,1))));start=i+1;edges=Counter();exposed=bad=0
 return out
_cache={}
def inside_join(T,N,point,materials):
 out=[]
 for mat in materials:
  key=(id(T),mat)
  if key not in _cache:_cache[key]=actual_ordered_closed_chunks(T,N,mat)+closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)+closed_chunks(T,N,mat,12)+(closed_sliding(T,N,mat,16) if mat in ('nave_red','nave_pale','nave_cast') else [])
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






def suite_components(T,N,materials):
 t=T[np.isin(N,materials)];return closed_components(t,np.full(len(t),'all'),'all')
def root_check(T,N,plants,base,material_bases=None):
 # Recover each independent actual foliage component from exact indexed triangles. Choose common positive interior points via parity.
 out=[];support=suite_components(T,N,base) if material_bases is None else None
 for ma in plants:
  for q,lo,hi in closed_components(T,N,ma):
   mid=(lo+hi)*.5;h=hi[1]-lo[1];candidates=[]
   for dy in [.15,.22,.31,.41]:
    for dx in [0,.08,-.08]:
     for dz in [0,.08,-.08]:
      p=[mid[0]+dx*(hi[0]-lo[0]),lo[1]+dy*h,mid[2]+dz*(hi[2]-lo[2])]
      if hit_inside_components([(q,lo,hi)],p):
       supp=hit_inside_components(support,p) if support is not None else bool(inside_join(T,N,p,material_bases)['pass'])
       if supp: candidates.append(p);break
     if candidates:break
    if candidates:break
   out.append({'role':'actual planted volume substrate contact','material':ma,'point':candidates[0]if candidates else mid.tolist(),'actual':bool(candidates),'pass':bool(candidates)})
 return out
row=M['models'][0];T,N,_=parse(row);B=[];R=[]
for x in np.linspace(-11,11,9):
 for z in [-10,-7,-4,-1,2,5,8.5]:
  B.append(bearing(T,N,float(x),z))
for z,y in [(6.25,2.42),(.70,4.94),(-4.61,7.78)]:
 for x in [-6.5,-3.8,3.8,6.5]:
  R.append(surface(T,N,x,y,z,['bank_ledge'],.04))
  R.append(clear(T,N,[x,y+.08,z],[0,1,0],1.7,'clear finite mineral terrace shelf'))
# Bounded earth body first-hit evidence on both sides and actual datum/ledge roots.
for x in [-11,-7,-3,0,3,7,11]:
 for y in [1.1,4.1,6.4]:
  R.append(hit(T,N,[x,y,12],[0,0,-1],23,['bank_wet','bank_stone','bank_ochre','bank_shale','bank_ledge','bank_moss','bank_soil','bank_fern','bank_leaf','bank_deep_leaf'],'actual varied front mineral terrain body'))
  R.append(hit(T,N,[x,y,-14],[0,0,1],23,['bank_wet','bank_stone','bank_ochre','bank_shale','bank_ledge','bank_moss','bank_soil','bank_fern','bank_leaf','bank_deep_leaf'],'actual varied rear mineral terrain body'))
R.extend(root_check(T,N,['bank_leaf','bank_fern','bank_deep_leaf'],['bank_wet','bank_shale','bank_stone','bank_ochre','bank_ledge','bank_soil','bank_moss']))
append(row['file'],B,R)
row=M['models'][1];T,N,_=parse(row);B=[];R=[]
for x in np.linspace(-9.8,9.8,11):
 for z in np.linspace(-6.6,6.6,9):B.append(bearing(T,N,float(x),float(z)))
# Actual central axial entry and open cross-strip interior route; only two perimeter entry openings.
for z in np.linspace(-6.8,6.8,19):
 for x in [-1.0,-.3,.3,1.0]:
  R.append(surface(T,N,x,1.05,float(z),['court_paving'],.012));R.append(clear(T,N,[x,1.10,float(z)],[0,1,0],2.0,'clear open planted roof approach'))
for x in np.linspace(-9.6,9.6,12):
 for z in [-.8,0,.8]:
  R.append(surface(T,N,float(x),1.05,z,['court_paving'],.012));R.append(clear(T,N,[float(x),1.12,z],[0,1,0],1.8,'clear cross court between all six actual beds'))
for x in [-.9,0,.9]:
 for y in [1.2,2.3]:R.append(clear(T,N,[x,y,-7.8],[0,0,1],15.6,'unblocked complete longitudinal court entry'))
beds=[(-7,-4,4,2.9),(-7,4,4,2.9),(7,-4,4,2.9),(7,4,4,2.9),(-3.3,-3.7,2.4,2.2),(3.3,3.7,2.4,2.2)]
for x,z,w,l in beds:
 R.append(inside_join(T,N,[x,1.02,z],['court_brick','court_paving']))
 R.append(inside_join(T,N,[x,1.365,z],['court_brick','court_earth']))
 for xx in [x-w/2+.1,x+w/2-.1]:
  R.append(inside_join(T,N,[xx,1.35,z],['court_brick','court_jade']));R.append(inside_join(T,N,[xx,1.88,z],['court_jade','court_coping']))
# exact distinct closed soil pieces recovered from embedded geometry.
earth=actual_ordered_closed_chunks(T,N,'court_earth')
for ma in ['court_plant','court_lightleaf','court_deepleaf']:
 for q,lo,hi in closed_components(T,N,ma):
  mid=(lo+hi)*.5;ok=[]
  for f in [.14,.20,.28,.38]:
   for dx in [0,.07,-.07]:
    for dz in [0,.07,-.07]:
     p=[mid[0]+dx*(hi[0]-lo[0]),lo[1]+f*(hi[1]-lo[1]),mid[2]+dz*(hi[2]-lo[2])]
     if hit_inside_components([(q,lo,hi)],p) and hit_inside_components(earth,p):ok.append(p)
   if ok:break
  R.append({'role':'actual planter rooted plant volume','point':ok[0]if ok else mid.tolist(),'actual':bool(ok),'pass':bool(ok)})
append(row['file'],B,R)
row=M['models'][2];T,N,_=parse(row);B=[];R=[]
for x in np.linspace(-9.6,9.6,11):
 for z in np.linspace(-8.5,8.5,10):B.append(bearing(T,N,float(x),float(z)))
for x in [-9.1,-7.5,7.5,9.1]:
 for z in np.linspace(-8.3,8.3,13):
  R.append(surface(T,N,x,1.10,float(z),['tank_paver'],.018));R.append(clear(T,N,[x,1.15,float(z)],[0,1,0],2.1,'actual clear continuous raised dry perimeter'))
for z in [-7.9,-6.2,6.2,7.9]:
 for x in np.linspace(-5.7,5.7,12):
  R.append(surface(T,N,float(x),1.10,z,['tank_paver'],.018));R.append(clear(T,N,[float(x),1.15,z],[0,1,0],2.1,'actual clear connected dry cistern perimeter'))
for x in [-4.95,-2.2,0,2.2,4.95]:
 for z in [-4.35,-1.15,1.15,4.35]:
  R.append(surface(T,N,x,.43,z,['tank_dark'],.018))
  R.append(clear(T,N,[x,.49,z],[0,1,0],2.2,'actual dry unobstructed basin surface'))
for x in [-3.9,3.9]:
 for z in [-3.1,3.1]:
  R.append(inside_join(T,N,[x,.17,z],['tank_ground','tank_dark']))
  R.append(inside_join(T,N,[x,1.09,z],['tank_dark','tank_wall']))
  R.append(inside_join(T,N,[x,1.71,z],['tank_wall','tank_jade']))
  R.append(inside_join(T,N,[x,6.55,z],['tank_wall','tank_pale']))
  R.append(inside_join(T,N,[x,6.72,z],['tank_pale','tank_cast']))
for x in [-1.1,0,1.1]:
 for y in [1.25,2.1,2.9]:R.append(clear(T,N,[x,y,-9.45],[0,0,1],3.7,'true front doorway opening'))
for z in [2.70,3.7,4.72]:
 for y in [1.26,2.1,2.9]:R.append(clear(T,N,[10.65,y,z],[-1,0,0],3.2,'true side doorway opening'))
for x in [-9,-7.6,-4.0,-2.1,2.2,4.0,7.0,9.0]:
 for z in np.linspace(-8.6,8.6,12):R.append(roof(T,N,x,7.12,float(z),['tank_cast'],.015))
for x,z in [(-6.55,4.8),(-.70,-.7)]:
 R.append(clear(T,N,[x,7.4,z],[0,-1,0],.86,'actual open grate slot passes through roof'))
 R.append(hit(T,N,[x-.08,7.4,z],[0,-1,0],.80,['tank_darkiron'],'actual physically barred roof vent next to slot'))
append(row['file'],B,R)
Q={'scope':'Independent exact actual geometry checks: lumpy continuous terrain, rooted vegetation, broad roof court circulation, independent cistern actual depth/roof/perimeter/door openings. No source fit, engineering or gameplay.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+chr(10));print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],r['failures'][:20],flush=True)
assert not Q['failureCount']
