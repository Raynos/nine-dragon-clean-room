"""Independent actual exported binary source-neutral geometry ray and tile-edge art QA.
Checks independently authored true visual openings, landscape decks, planting and pool/jar surfaces only; no source placement, pathfinding, flow simulation or engineering claims.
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
 T,N,imgs=parse(row);tests={};good=True;counts=Counter(N.tolist());vegetation=sum(v for a,v in counts.items()if a.startswith(('pine_','hedge_','leaf_','lotus_','lily_','crop_')))
 if k==0:
  clear=[]
  for x in [-10.5,-3.5,3.5,10.5]:
   for dx,y in [(0,1.7),(0,4.6),(-1.4,4.5),(1.4,4.5)]:
    h=first(T,N,[x+dx,y,-8.0],[0,0,1],16.0);clear.append({'x':x+dx,'height':y,'actualBlockedHit':h,'pass':h is None})
  tops=[surface(T,N,0,8.05,0,['ivory_arch_stone']),surface(T,N,12.7,8.05,0,['ivory_arch_stone']),surface(T,N,-5.5,8.22,-3.0,['garden_turf'])];solid=0;unexpected=[]
  for x in np.arange(-14.35,14.35,.14):
   for y in np.arange(3.55,7.03,.27):
    if min((x-c)**2+(y-3.38)**2 for c in [-10.5,-3.5,3.5,10.5])<(2.62+.02)**2:continue
    solid+=1;h=first(T,N,[x,y,-8.0],[0,0,1],1.25)
    if h is None:unexpected.append([float(x),float(y)])
  tests={'trueOpenArcadeCrossCourtRays':clear,'clearDeckAndLawnTop':tops,'actualPlantedTreeAndHedgeTriangles':vegetation,'solidArchSpandrelOutsideOpeningRayCount':solid,'unexpectedOpenSolidSpandrelRays':unexpected};back=0;back_unexpected=[]
  for x in np.arange(-14.35,14.35,.14):
   for y in np.arange(3.55,7.03,.27):
    if min((x-c)**2+(y-3.38)**2 for c in [-10.5,-3.5,3.5,10.5])<(2.62+.02)**2:continue
    back+=1;h=first(T,N,[x,y,8.0],[0,0,-1],1.25)
    if h is None:back_unexpected.append([float(x),float(y)])
  tests.update({'solidRearSpandrelOutsideOpeningRayCount':back,'unexpectedOpenRearSolidSpandrelRays':back_unexpected,'trueFrontAndRearFaceDepthMaxM':1.25})
  good=all(q['pass']for q in clear+tops)and vegetation>4000 and solid==1513 and back==1513 and not unexpected and not back_unexpected
 elif k==1:
  clear=[]
  for x,y in [(0,.85),(0,1.8),(0,3.25),(-1.05,1.6),(1.05,1.6),(0,2.65)]:
   h=first(T,N,[x,y,-4.3],[0,0,1],8.6);clear.append({'x':x,'height':y,'actualBlockedHit':h,'pass':h is None})
  wall=[first(T,N,[x,y,-3.0],[0,0,1],6.)for x,y in [(-5.5,1.4),(5.5,1.4),(0,4.45)]];tops=[surface(T,N,0,.275,-2.2,['white_veined_stone']),surface(T,N,0,.275,2.2,['white_veined_stone'])];tests={'trueUnblockedRoundMoonGateEntry':clear,'actualSolidWallControlRays':wall,'actualClearStoneApproachBothSides':tops,'actualGlazedCopingTriangles':counts['ceramic_green_glaze']+counts['ceramic_verdigris'],'actualPlantedSideGardenTriangles':vegetation};good=all(q['pass']for q in clear+tops)and all(wall)and tests['actualGlazedCopingTriangles']>2000 and vegetation>1000
 elif k==2:
  surface0=surface(T,N,0,4.33,0,['ornamental_pool_water']);tops=[surface(T,N,0,4.45,6.0,['ivory_arch_stone']),surface(T,N,0,4.45,-6.1,['ivory_arch_stone']),surface(T,N,6.0,4.45,0,['ivory_arch_stone'])];clear=first(T,N,[0,1.8,-7.1],[0,0,1],14.2)is None;tests={'trueRecessedOpenLotusWaterSurface':surface0,'perimeterClearPromenadeDecks':tops,'trueOpenElevatedUndercroftCenter':clear,'actualLotusLilyGeometryTriangles':counts['lily_leaf']+counts['lotus_pink']+counts['lotus_cream']+counts['lotus_gold'],'actualPlantedLandscapeTriangles':vegetation};good=surface0['pass']and all(t['pass']for t in tops)and clear and tests['actualLotusLilyGeometryTriangles']>800
 elif k==3:
  flights=[];flights.extend(stair_samples(T,N,[-9,.75,-4.60],[-9,2.65,-2.40],9,['slate_tread']));flights.extend(stair_samples(T,N,[-9,2.65,2.40],[-9,4.55,4.60],9,['slate_tread']));tops=[surface(T,N,-9,y,z,['weathered_sandstone'])for y,z in [(.75,-7.),(2.65,0.),(4.55,7.)]];slopes=[surface(T,N,3.0,1.555,-3.50,['garden_turf']),surface(T,N,3.0,3.455,3.50,['garden_turf'])];tests={'actualAllGardenBankStairTreadHeadroomRays':flights,'threeClearTerraceAccessDecks':tops,'actualContinuousPlantedSlopeTops':slopes,'actualVegetableCropMeshTriangles':vegetation,'actualRaisedSoilTriangles':counts['garden_soil'],'actualTallTrellisTriangles':counts['bamboo_dry']+counts['bamboo_green']};good=all(t['pass']for t in flights+tops+slopes)and vegetation>5000 and tests['actualTallTrellisTriangles']>1000
 elif k==4:
  samples=[]
  for x,z,h in [(-7.3,-2.95,1.36),(-3.1,-4.1,1.18),(5.0,-3.7,1.48),(7.8,-1.4,1.25),(6.8,4.85,1.42)]:samples.append(surface(T,N,x,.45+.16+h*.87,z,['clear_jar_water']))
  tops=[surface(T,N,0,.49,z,['white_veined_stone'])for z in [-5,0,5]];clear=first(T,N,[0,1.5,-7.1],[0,0,1],14.2)is None;tests={'fiveActualOpenCeramicVesselWaterSurfaces':samples,'actualClearCenterGardenCourt':tops,'clearEntryToFarCenterRoute':clear,'actualLargeCeramicShellTriangles':sum(counts[a]for a in ['ceramic_verdigris','ceramic_amber','ceramic_brown','ceramic_green_glaze']),'actualMossAndPlantedBorderTriangles':counts['moss_dark']+vegetation};good=all(t['pass']for t in samples+tops)and clear and tests['actualLargeCeramicShellTriangles']>1200 and tests['actualMossAndPlantedBorderTriangles']>1000
 rr={'file':row['file'],'actualSHA256':row['sha256'],'actualEmbeddedImageEdgesByteExact':imgs,'roleTests':tests,'status':'PASS'if good else 'HOLD'};results.append(rr);print(row['file'],rr['status'],{k:(sum(q['pass']for q in v),len(v))if isinstance(v,list)and v and isinstance(v[0],dict)and 'pass'in v[0]else v for k,v in tests.items()},flush=True)
assert len(results)==1;(D/'art-role-geometry-validation.json').write_text(json.dumps({'scope':'Independent standard generic art actual binary opening/deck/landscape/pool/vessel surface ray/role tests and decoded periodic image edge parity. Static planting and water art only; no engineering, accessibility, simulation, source fit or navigation/gameplay.','models':results,'allArtRoleChecksPassed':all(x['status']=='PASS'for x in results)},indent=2)+'\n');
if not all(x['status']=='PASS'for x in results):raise SystemExit(3)
