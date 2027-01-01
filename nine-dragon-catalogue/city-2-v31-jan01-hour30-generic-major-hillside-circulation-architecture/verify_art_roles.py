"""Independent actual exported binary source-neutral geometry ray and tile-edge art QA.
Checks designed visual openings and channel tops only; no source placement, pathfinding or engineering claims.
"""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np
from PIL import Image
D=Path(__file__).resolve().parent;M=json.load(open(D/'manifest.json'));results=[];H=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=D/'models'/row['file'];b=p.read_bytes();assert H(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
 def access(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];typ={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.frombuffer(raw,typ,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
 for prim in j['meshes'][0]['primitives']:
  a=access(prim['attributes']['POSITION']);ix=access(prim['indices']).reshape(-1,3);q=a[ix].astype(float);tri.extend(q);names.extend([j['materials'][prim['material']]['name']]*len(q))
 for im in j['images']:
  v=j['bufferViews'][im['bufferView']];a=v.get('byteOffset',0);rgb=np.array(Image.open(io.BytesIO(raw[a:a+v['byteLength']])).convert('RGB'));assert rgb.shape==(128,128,3) and np.array_equal(rgb[0],rgb[-1]) and np.array_equal(rgb[:,0],rgb[:,-1]),'actual embedded texture edge byte mismatch'
 return np.array(tri),np.array(names),len(j['images'])
def first(T,N,o,d,maxdist=100):
 o=np.asarray(o,float);d=np.asarray(d,float);d/=np.linalg.norm(d);a=T[:,0];e1=T[:,1]-a;e2=T[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz);s=o-a;u=np.einsum('ij,ij->i',s,h)*iv;q=np.cross(s,e1);v=np.einsum('ij,j->i',q,d)*iv;t=np.einsum('ij,ij->i',e2,q)*iv;ok=nz&(u>-1e-8)&(v>-1e-8)&(u+v<1+1e-8)&(t>1e-6)&(t<maxdist);ix=np.flatnonzero(ok)
 if not len(ix):return None
 i=ix[np.argmin(t[ix])];return {'material':str(N[i]),'distance':float(t[i]),'worldHit':(o+t[i]*d).tolist()}
def grid_open(T,N,x0,x1,y0,y1,samples=(19,13)):
 z=[first(T,N,[x,y,-10],[0,0,1],20) is None for x in np.linspace(x0,x1,samples[0])for y in np.linspace(y0,y1,samples[1])];return sum(z)/len(z)
def stair_samples(T,N,a,b,n,material,positions=(.12,.29,.48,.71,.88)):
 a=np.array(a,float);b=np.array(b,float);u=b-a;dy=u[1];u[1]=0;L=np.linalg.norm(u);u/=L;res=[]
 for i in range(n):
  t=(i+.48)/n;x=a+u*(t*L);expected=a[1]+((i+1)if dy>=0 else i)*dy/n;x[1]=expected
  origin=x+np.array([0,.32,0]);r=first(T,N,origin,[0,-1,0],.55);head=first(T,N,x+np.array([0,.15,0]),[0,1,0],1.75)
  valid=bool(r and abs(r['worldHit'][1]-expected)<.055 and r['material']in material and head is None);res.append({'treadIndex':i,'expectedLocalTopM':x.tolist(),'actualTreadTop':r,'genericHeadroomRayClear1p75M':head is None,'headroomObstruction':head,'pass':valid})
 return res

def surface(T,N,x,y,z,names):
 h=first(T,N,[x,y+.35,z],[0,-1,0],.65);return {'expectedGenericDeckY':y,'actualTop':h,'pass':bool(h and abs(h['worldHit'][1]-y)<.085 and h['material']in names)}
for k,row in enumerate(M['models']):
 T,N,imgs=parse(row);good=True;tests={};flights=[]
 if k==0:
  base=1.;rise=4.15
  for i in range(4):
   for lane in [-1,1]:
    sign=1 if lane<0 else -1;z=lane*2.25;flights.extend(stair_samples(T,N,[-sign*5.15,base+i*rise,z],[sign*5.15,base+(i+1)*rise,z],24,['dark_steel']))
  openfrac=grid_open(T,N,-7.7,7.7,2.0,16.7);tests={'dualDepthSeparatedActualStairTreads':flights,'openFrameFrontRayFraction':openfrac};good=all(x['pass']for x in flights) and openfrac>.24
 elif k==1:
  flights.extend(stair_samples(T,N,[-8,2.25,0],[3.35,7.36,0],26,['dark_steel']));flights.extend(stair_samples(T,N,[6.82,7.36,0],[18.5,12.65,0],28,['slate_tread']));tops=[surface(T,N,-12.,2.25,0,['trestle_wood','wood_pale_worn']),surface(T,N,5.02,7.36,0,['warm_street_stone']),surface(T,N,20.32,12.65,0,['warm_street_stone'])];tests={'bothRealMaterialTransitionStairTreads':flights,'truePlankIntermediateAndUpperDecks':tops};good=all(x['pass']for x in flights+tops)
 elif k==2:
  flights.extend(stair_samples(T,N,[-12.05,.65,-1.2],[-.35,7.10,-1.2],31,['slate_tread']));flights.extend(stair_samples(T,N,[1.02,7.10,-.20],[1.02,11.66,4.55],24,['dark_steel']));tops=[surface(T,N,1.02,7.10,-1.2,['warm_street_stone']),surface(T,N,1.02,11.66,5.16,['warm_street_stone','grey_roadstone']),surface(T,N,0,11.56,10.0,['grey_roadstone'])];clear=first(T,N,[-8.,2.1,10.0],[1,0,0],16.) is None;tests={'actualStairIntoInnerRoadOpening':flights,'middleRoadAndUpperTransitionDecks':tops,'clearLowerCrossStreetCenterRay':clear};good=all(x['pass']for x in flights+tops)and clear
 elif k==3:
  flights.extend(stair_samples(T,N,[-10.1,13.60,-6.55],[8.2,7.45,-5.0],31,['slate_tread']));flights.extend(stair_samples(T,N,[8.2,7.45,4.85],[-9.9,1.35,7.9],31,['slate_tread']));tops=[surface(T,N,0,13.64,-11.0,['worn_terracotta_tile']),surface(T,N,0,7.49,0,['worn_terracotta_tile']),surface(T,N,0,1.39,12.8,['worn_terracotta_tile'])];clear=first(T,N,[0,2.7,-2.0],[0,0,1],5.0)is None;tests={'twoActualTerraceDescentTreads':flights,'threeActualCrossStreetTerraces':tops,'actualOpenLowerStreetGatewayCenterRay':clear};good=all(x['pass']for x in flights+tops)and clear
 elif k==4:
  flights.extend(stair_samples(T,N,[-17.0,.72,-12.0],[-7.0,4.16,-12.0],20,['dark_steel']));flights.extend(stair_samples(T,N,[-5.5,4.16,-10.5],[-5.5,7.7,-3.25],20,['dark_steel']));tops=[surface(T,N,-5.5,4.16,-12.,['warm_street_stone']),surface(T,N,-5.5,7.7,-3.03,['warm_street_stone']),surface(T,N,0,7.7,4.65,['warm_street_stone']),surface(T,N,6.50,7.7,0,['warm_street_stone'])];clear=first(T,N,[0,2.0,5.0],[0,0,1],4.0)is None;tests={'twoRealCornerAccessStairTreads':flights,'actualThreeSidedGalleryAndLandingDecks':tops,'actualOpenUndercroftCenterRay':clear};good=all(x['pass']for x in flights+tops)and clear
 r={'file':row['file'],'actualSHA256':row['sha256'],'actualEmbeddedImageEdgesByteExact':imgs,'roleTests':tests,'status':'PASS'if good else 'HOLD'};results.append(r);print(row['file'],r['status'],'treads',sum(x['pass']for x in flights),'/',len(flights),'other role checks',{a:b for a,b in tests.items() if a not in ('dualDepthSeparatedActualStairTreads','bothRealMaterialTransitionStairTreads','actualStairIntoInnerRoadOpening','twoActualTerraceDescentTreads','twoRealCornerAccessStairTreads')},flush=True)
assert len(results)==5;(D/'art-role-geometry-validation.json').write_text(json.dumps({'scope':'Independent standard generic art actual binary ray intersection visual-role checks: discrete treads and nominal generic headroom center rays, open undercroft and deck surfaces. No engineering or source route/navigation/physical fit claim. Actual decoded embedded material tile-edge byte parity.','models':results,'allArtRoleChecksPassed':all(x['status']=='PASS'for x in results)},indent=2)+'\n')
if not all(x['status']=='PASS'for x in results):raise SystemExit(3)
