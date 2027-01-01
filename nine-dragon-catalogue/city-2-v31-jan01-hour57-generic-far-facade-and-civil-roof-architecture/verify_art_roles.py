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
  Y=.12;HIGH=17.6;step=HIGH/5
  for x in [-10.20,-7.4,-3.1,0,3.7,8.4,10.3]:
   b.extend([bearing(T,N,x,-7.55),bearing(T,N,x,5.4)])
  for z in [-6.4,-3.3,.1,3.6,6.1]:b.append(bearing(T,N,-10.20,z))
  for y in [Y+i*step+1.35 for i in range(5)]:
   ed=np.linspace(-10.5,10.5,8)
   for a,c in zip(ed[:-1],ed[1:]):
    x=(a+c)*.5;r.extend([clear(T,N,[x,y,6.63],[0,0,-1],.54,'actual recessed stage-side facade aperture'),hit(T,N,[x,y,6.63],[0,0,-1],1.10,['theatre_dark_pane','theatre_timber_red'],'actual opaque pane at depth')])
   ed=np.linspace(-7.15,7.15,6)
   for a,c in zip(ed[:-1],ed[1:]):
    z=-.75-(a+c)*.5;r.extend([clear(T,N,[10.73,y,z],[-1,0,0],.54,'actual orthogonal gorge-side aperture'),hit(T,N,[10.73,y,z],[-1,0,0],1.15,['theatre_dark_pane','theatre_timber_red'],'actual opaque side pane')])
  for x in [-8.0,-4.0,0,4.0,8.0]:r.append(hit(T,N,[x,Y+HIGH+1.7,-1.9],[0,-1,0],2.8,['theatre_jade','theatre_warm_cast'],'actual complete roof cap'))
  for y in [Y+2.06,Y+5.85,Y+9.55,Y+13.25]:r.append(hit(T,N,[10.32,y,7.65],[0,0,-1],1.2,['theatre_aged_red','theatre_opaque_cream','theatre_oxide_gold'],'actual solid blank corner fascia'))
  for y in np.linspace(Y+1.72,Y+17.6-.95,7):r.append(hit(T,N,[10.95,float(y),7.65],[0,0,-1],.7,['theatre_aged_red','theatre_oxide_gold','theatre_opaque_cream'],'actual independent blank geometric marquee medallion'))
 elif k==1:
  Y=3.32
  for x in [-13.8,-7.3,0,7.3,13.8]:
   b.extend([bearing(T,N,x,-6.15),bearing(T,N,x,-4.6)]);r.append(inside_join(T,N,[x,.63,-4.6],['fish_wall_damp','fish_wall_mineral']))
  for x in [-13.6,-7,0,7,13.6]:
   r.append(inside_join(T,N,[x,.59,5.3],['fish_wall_damp','fish_wall_mineral']))
   r.append(inside_join(T,N,[x,Y-.44,5.3],['fish_wall_mineral']))
   for z in [.5,2.2,4.0,5.84]:r.extend([surface(T,N,x,Y,z,['fish_wall_mineral']),clear(T,N,[x,Y+.17,z],[0,1,0],1.65,'actual fish-market public quay route')])
  for a,c in [(-14.3,-9.95),(-9.75,-5.35),(-5.15,-.75),(.75,5.0),(5.2,9.6),(9.8,14.3)]:
   x=(a+c)*.5;r.extend([hit(T,N,[x,Y+1.5,-2.0],[0,1,0],2.4,['fish_canopy_blue','fish_canopy_red','fish_canopy_gold','fish_canopy_jade','fish_oiled_wood'],'actual fixed covered market shade'),surface(T,N,x,Y+.96,-2.72,['fish_wall_damp']),clear(T,N,[x,Y+.15,-.25],[0,1,0],1.65,'actual clear market walk before stall')])
 elif k==2:
  Y=3.45
  for x,z in [(-12.8,-9),(-5.3,-9),(5.3,-9),(12.8,-9),(-12.8,9),(-5.3,9),(5.3,9),(12.8,9),(-12.8,0),(12.8,0)]:
   b.append(bearing(T,N,x,z));r.append(inside_join(T,N,[x,.58,z],['market_roof_damp','market_roof_stone']))
  for x in [-6,-3,0,3,6]:
   for z in [-5.4,-2.3,0,2.3,5.1]:
    r.extend([surface(T,N,x,Y,z,['market_roof_stone']),clear(T,N,[x,Y+.16,z],[0,1,0],2.25,'actual reserved empty central market field')])
  for s in [-1,1]:
   for z in [-6.25,-1.55,3.50]:r.append(hit(T,N,[s*10.6,Y+1.2,z],[0,1,0],2.25,['market_roof_red','market_roof_blue','market_roof_yellow','market_roof_olive'],'actual open side market shelter roof'))
  for x in [-3.2,3.2]:r.append(hit(T,N,[x,Y+1.35,8.7],[0,1,0],2.7,['market_roof_olive','market_roof_blue'],'actual rear market shelter canopy'))
 elif k==3:
  Y=4.82
  for x,z in [(-12.75,-3.6),(-12.75,2.95),(-7.4,-3.6),(-7.4,2.95),(12.75,-3.6),(12.75,2.95),(7.4,-3.6),(7.4,2.95),(-2.4,5.75),(2.4,5.75)]:
   b.append(bearing(T,N,x,z));r.append(inside_join(T,N,[x,.61,z],['pier_stone_wet','pier_stone_warm']));r.append(inside_join(T,N,[x,Y-.51,z],['pier_stone_warm','pier_limestone']))
  for x in [-2.8,0,2.8]:b.append(bearing(T,N,x,-1.5))
  for x in [-12.6,-8.55,-4.4,4.4,8.55,12.6]:
   for z in [-3.15,-.5,2.8,3.75]:
    r.extend([surface(T,N,x,Y,z,['pier_limestone']),clear(T,N,[x,Y+.17,z],[0,1,0],1.65,'actual broad square beside bridge pier')])
  for x in [-3.3,-1.65,0,1.65,3.3]:
   for z in [3.0,4.1,5.5]:
    r.extend([surface(T,N,x,Y,z,['pier_limestone']),clear(T,N,[x,Y+.17,z],[0,1,0],1.65,'actual outer pier gallery circulation')])
  for x in [-4.0,-3.6,3.6,4.0]:r.append(surface(T,N,x,Y,3.55,['pier_limestone']))
  for x in [-2.4,0,2.4]:r.append(hit(T,N,[x,Y+1.7,3.5],[0,0,-1],2.2,['pier_stone_warm','pier_stone_wet','pier_ceramic_green','pier_limestone'],'actual huge retained pier body and attached mineral profile'))
  y=8.09;f=1-.08*(y-.77)/(15.8-.77);XF=3.675*f;ZF=-1.5+4.14*f
  for x in [-2.18,0,2.18]:r.append(inside_join(T,N,[x,y,ZF-.10],['pier_stone_warm','pier_limestone']))
  for side in [-1,1]:
   for z in [-3.58,-1.50,.57]:r.append(inside_join(T,N,[side*(XF-.10),y,z],['pier_stone_warm','pier_limestone']))
 else:
  top=6.87;low=1.36
  for x in [-13.8,-8.2,-2.6,3.5,9.2,13.9]:b.extend([bearing(T,N,x,-3.5),bearing(T,N,x,-1.72)])
  for x,z,y in [(-14.4,3.50,top),(-11.67,3.50,top),(11.05,5.23,low),(13.95,5.23,low),(13.95,.25,low)]:
   b.append(bearing(T,N,x,z));r.append(inside_join(T,N,[x,.37,z],['stair_damp_foot','stair_steel_oxide']))
  for i in range(28):
   x=-11.05+(10.08+11.05)*(i+.47)/28;y=top+(low-top)*i/28
   r.extend([surface(T,N,x,y,1.02,['dark_steel','oxide_red_iron']),clear(T,N,[x,y+.16,1.02],[0,1,0],1.65,'actual independent descending stair headroom')])
  for x in [-14.15,-12.80,-11.45]:
   for z in [.10,2.40]:r.extend([surface(T,N,x,top,z,['stair_steel_blue']),clear(T,N,[x,top+.16,z],[0,1,0],1.65,'actual upper arrival platform')])
  for x in [10.5,12.4,14.2]:
   for z in [.1,1.55,3.0,4.65]:r.extend([surface(T,N,x,low,z,['stair_steel_blue']),clear(T,N,[x,low+.16,z],[0,1,0],1.65,'actual lower turned landing')])
  for x in [10.7,12.6,14.2]:r.append(hit(T,N,[x,low+1.8,4.8],[0,1,0],2.4,['stair_roof_teal','stair_steel_teal','trestle_darkwood'],'actual low shelter roof'))
 allr=b+r;f=[x for x in allr if not x['pass']];results.append({'file':row['file'],'sha256':row['sha256'],'bearingTests':len(b),'independentRoleTests':len(r),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes' and len(x.get('materials',[]))==2 for x in r),'failures':f,'checks':allr,'actualEmbeddedTextures':tex});print(row['file'],len(b),len(r),'fail',len(f),flush=True)
Q={'scope':'Actual exported generic GLB triangle-ray physical local architectural roles and independently freely selected metre datum, not engineering certification, navigation, source fit or game installation.','designs':len(results),'bearingTests':sum(x['bearingTests'] for x in results),'roleTests':sum(x['independentRoleTests'] for x in results),'closedVolumeContactTests':sum(x['closedVolumeContactTests'] for x in results),'failureCount':sum(len(x['failures']) for x in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS' if Q['failureCount']==0 else 'HOLD',Q['failureCount']);assert Q['failureCount']==0
