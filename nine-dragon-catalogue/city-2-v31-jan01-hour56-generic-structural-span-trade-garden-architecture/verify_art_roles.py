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
for k,row in enumerate(M['models']):
 T,N,tex=parse(row);r=[];b=[];bb=T.min((0,1));assert abs(bb[1]+.30)<.011,(row['file'],bb)
 if k==0:
  Y=5.22
  for x in [-14.65,-9.5,-4.25,1.,6.25,11.45,14.65]:
   b.extend([bearing(T,N,x,-1.95),bearing(T,N,x,-4.4)])
   r.append(inside_join(T,N,[x,Y-2.32,-2.48],['forge_wall_slate','forge_steel_oxide']))
  for x in [-14.35,-7.6,0.,7.6,14.35]:
   b.append(bearing(T,N,x,4.73));r.append(inside_join(T,N,[x,.51,4.73],['forge_ash_stone','forge_steel_oxide']))
  for x in [-14.2,-12.3,-10.1,-8.45,-7.45,-4.7,-2.05,-.2,.66,3.2,5.45,7.32,8.36,10.1,12.34,14.35]:
   for z in [1.55,2.1]:
    r.extend([surface(T,N,x,Y,z,['forge_steel_blue'],.025),clear(T,N,[x,Y+.17,z],[0,1,0],1.70,'actual clear central forge gantry bypass')])
  for a,c,z0,z1 in [(-10.4,-8.18,2.58,5.15),(-2.3,.25,-1.82,.90),(6.4,8.66,2.50,5.15)]:
   x=a+(c-a)*2/9;z=z0+(z1-z0)*4/9
   r.extend([clear(T,N,[x,Y+.12,z],[0,-1,0],.50,'actual absent floor panel (no fake cavity)'),hit(T,N,[x,Y+.12,z],[0,-1,0],2.20,['forge_hemp_net'],'actual suspended catch rope below cut')])
   for xx,zz in [(a+.14,z0+.15),(c-.14,z1-.15)]:r.append(clear(T,N,[xx,Y+.10,zz],[0,-1,0],.35,'actual floor cut inner margin'))
  for x in [-12.4,-6.1,0.35,4.8,10.8,13.1]:r.append(hit(T,N,[x,Y+3.60,.50],[0,1,0],2.0,['forge_roof_tin','forge_steel_blue','trestle_darkwood'],'actual covered fixed gantry roof'))
 elif k==1:
  Y=.12
  for x in [-15.0,-8.10,0,7.35,15.0]:
   for z in [-6.2,-.4,6.3]:b.append(bearing(T,N,x,z))
  for j,(cx,w,d,levels) in enumerate([(-8.1,12.1,8.15,[.12,3.28,6.44,9.60]),(7.35,13.25,9.15,[.12,3.10,6.08,9.06,12.04])]):
   z0=-d/2-.48;z1=d/2-.48;ed=np.linspace(cx-w/2+.31,cx+w/2-.31,4 if j==0 else 5)
   for k2,y in enumerate(levels[:-1]):
    for side,z in [(-1,z0),(1,z1)]:
     for a,c in zip(ed[:-1],ed[1:]):
      x=(a+c)/2;yy=y+(1.15 if k2==0 else 1.35);origin=[x,yy,z+side*.26]
      r.extend([clear(T,N,origin,[0,0,-side],.66,'actual two-sided door or window recess before opaque infill'),hit(T,N,origin,[0,0,-side],1.20,['trade_shutter_red','trade_shutter_teal','trade_pane_dark'],'actual opaque pane or shutter')])
   for x in [cx-w*.34,cx,cx+w*.34]:
    r.extend([hit(T,N,[x,levels[-1]+2.2,-.48],[0,-1,0],3.,['trade_tin_jade','trade_roof_clay'],'actual full roof ridge and shell'),surface(T,N,x,Y,6.15,['trade_wall_jade']),clear(T,N,[x,Y+.16,6.15],[0,1,0],1.65,'clear river promenade')])
  for z in [-5.0,-2.,0,2.5,5.7]:r.extend([surface(T,N,-.62,Y,z,['trade_wall_jade']),clear(T,N,[-.62,Y+.17,z],[0,1,0],1.65,'actual open lane between houses')])
 elif k==2:
  Y=3.18
  for x,z in [(-14.2,-4.68),(-9.2,-4.68),(-3.5,-4.68),(-14.2,3.70),(-7.9,3.70),(-1.45,3.70),(1.65,-4.95),(8,-4.95),(14.2,-4.95),(1.65,7.6),(8,7.6),(14.2,7.6)]:
   b.append(bearing(T,N,x,z));r.append(inside_join(T,N,[x,.445,z],['link_mineral_damp','link_plaster_white']))
   r.append(inside_join(T,N,[x,Y-.50,z],['link_plaster_white','link_stone_warm']))
  for cx,z,w,d in [(-12,-3.64,4.3,2.5),(-6.28,-3.64,4.4,2.4),(-11.8,2.3,4.8,2.75),(-5.65,2.3,4.5,2.7),(3.55,-3.71,4.6,2.60),(10.1,-3.66,5.3,2.7),(4.2,6.52,5.15,2.5),(11.0,6.45,5.7,2.65)]:
   r.append(inside_join(T,N,[cx,Y+.545,z],['link_plaster_white','link_earth']))
   Q=N=='link_earth';r.append(surface(T[Q],N[Q],cx,Y+.61,z,['link_earth']))
  for cx in [-10.1,.2,10.35]:r.append(inside_join(T,N,[cx,Y+.455,-5.56],['link_ceramic_jade','link_earth']))
  for cx,z in [(-12,-3.64),(-5.65,2.3),(3.55,-3.71),(11.,6.45)]:r.append(inside_join(T,N,[cx,Y+.599,z],['link_earth','garden_oiled_timber']))
  # Actual clear raised garden path; base continuity holds across irregular decorative flag gaps.
  points=[[-15.1,-.80],[-8.8,-.60],[-1.25,-.16],[4.4,1.15],[10.6,2.66],[15.2,3.02]]
  for (a,c),(d,e) in zip(points[:-1],points[1:]):
   for t in np.linspace(.05,.95,7):
    x=a+(d-a)*t;z=c+(e-c)*t;h=first(T,N,[x,Y+.35,z],[0,-1,0],.70)
    r.append({'role':'actual continuous planted connector top (base stone or 45mm raised decorative flag)','point':[x,Y,z],'actual':h,'pass':bool(h and h['material']in ['link_stone_warm','link_stone_red'] and Y-.005<=h['worldHit'][1]<=Y+.050)})
    r.append(clear(T,N,[x,Y+.17,z],[0,1,0],1.70,'actual garden walkway clear above paving'))
 elif k==3:
  Y=7.42
  for x,z in [(-15.8,0),(15.8,0),(18.8,1.45),(22.2,3.1)]:
   b.append(bearing(T,N,x,z));r.append(inside_join(T,N,[x,.72 if abs(x)<16 else .695,z],['bridge_earthen_base','bridge_pale_cast']))
  for x in [-15.8,15.8]:r.append(inside_join(T,N,[x,Y-2.2,0],['bridge_pale_cast','bridge_jade_iron']))
  for x,z in [(18.8,1.45),(22.2,3.1)]:r.append(inside_join(T,N,[x,Y-.76,z],['bridge_pale_cast','bridge_polished_lime']))
  for x in np.linspace(-15.3,15.3,22):
   for z in [0.,-2.0,2.0]:
    r.extend([surface(T,N,float(x),Y,z,['bridge_dark_stone','bridge_polished_lime','bridge_bronze_red'],.027),clear(T,N,[float(x),Y+.15,z],[0,1,0],1.70,'actual clear pale urban span')])
  for t in np.linspace(.10,.95,10):
   x=16+(24.35-16)*t;z=4.18*t
   r.extend([surface(T,N,x,Y,z,['bridge_polished_lime']),clear(T,N,[x,Y+.16,z],[0,1,0],1.70,'actual angled arrival continuous walkway')])
  for x in np.linspace(-14.95,14.95,9):
   for side in [-1,1]:
    r.append(hit(T,N,[float(x),Y-2.2,side*4.4],[0,0,-side],3.2,['bridge_pale_cast','bridge_jade_iron'],'deep actual side structural girder body and ribs'))
 elif k==4:
  Y=.14;levels=[Y,Y+3.42,Y+6.84]
  for e in [-1,1]:
   cx=e*9.95;x0=cx-4.15;x1=cx+4.15;face=x1 if e<0 else x0;sgn=1 if e<0 else -1
   for x in [x0+.28,x1-.28]:
    for z in [-5.0,2.0]:
     b.append(bearing(T,N,x,z));r.append(inside_join(T,N,[x,.46,z],['gallery_end_stone','gallery_end_steel_red']))
   for y in levels:
    for z in [-2.85,-1.85,-.70,.60,1.45]:
     r.extend([surface(T,N,face+sgn*1.12,y,z,['gallery_end_wood'] if y>.3 else ['gallery_end_stone']),clear(T,N,[face+sgn*1.12,y+.18,z],[0,1,0],1.65,'actual projecting occupied end balcony headroom')])
    for z in [-2.6,-1.7,-.70]:
     r.extend([clear(T,N,[face+sgn*1.70,y+1.40,z],[-sgn,0,0],3.13,'actual full side-facing occupied portal recess'),hit(T,N,[face+sgn*1.70,y+1.40,z],[-sgn,0,0],4.20,['gallery_end_teal','gallery_end_mahogany'],'actual deep opaque side room back')])
    for z in [-3.32,-.77,1.70]:
     if y>.30:r.append(attach(T,N,[face+sgn*2.27,y-.29,z],['gallery_end_steel_red','gallery_end_wood'],.22))
  for y in [2.1,5.6,8.9]:
   for z in [-2.0,.3]:r.append(clear(T,N,[0,y,z],[0,1,0],2.0,'actual protected central empty shaft gap between end rooms'))
 allr=b+r;f=[x for x in allr if not x['pass']];results.append({'file':row['file'],'sha256':row['sha256'],'bearingTests':len(b),'independentRoleTests':len(r),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes' for x in r),'failures':f,'checks':allr,'actualEmbeddedTextures':tex});print(row['file'],len(b),len(r),'fail',len(f),flush=True)
Q={'scope':'Actual exported generic GLB triangle-ray physical local architectural roles and independently freely selected metre datum, not engineering certification, navigation, source fit or game installation.','designs':len(results),'bearingTests':sum(x['bearingTests'] for x in results),'roleTests':sum(x['independentRoleTests'] for x in results),'closedVolumeContactTests':sum(x['closedVolumeContactTests'] for x in results),'failureCount':sum(len(x['failures']) for x in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS' if Q['failureCount']==0 else 'HOLD',Q['failureCount']);assert Q['failureCount']==0
