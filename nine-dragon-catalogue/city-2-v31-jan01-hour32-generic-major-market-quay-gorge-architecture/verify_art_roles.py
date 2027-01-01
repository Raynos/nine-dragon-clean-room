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
# New independent generic civil-art role QA. All tests decode the actual exported GLB.
def underclear(T,N,x,y,z,allowed,H=2.1):
 r=first(T,N,[x,y+.42,z],[0,-1,0],.75)
 up=first(T,N,[x,y+.16,z],[0,1,0],H)
 return {'expectedLocalY':y,'actualFirstDeck':r,'openHeadroom':up is None,'headroomHit':up,'pass':bool(r and abs(r['worldHit'][1]-y)<.09 and r['material']in allowed and up is None)}
def polar(r,a):
 q=np.deg2rad(a);return r*np.sin(q),r*np.cos(q)
for k,row in enumerate(M['models']):
 T,N,imgs=parse(row);good=True;tests={};counts=Counter(N.tolist())
 if k==0:
  deck=[]
  for a in [-70,-49.5,-22.5,4.5,31.5,58]:
   for r,y,materials in [(11.6,.525,['quay_old_limestone']),(17.4,.49,['market_floor_sandstone']),(20.6,.49,['market_floor_sandstone']),(23.4,.515,['quay_old_limestone'])]:
    x,z=polar(r,a);deck.append(underclear(T,N,x,y,z,materials,1.85))
  caps=[surface(T,N,*[polar(r,a)[0],2.10,polar(r,a)[1]],['oiled_market_coping'])for a in [-63,-36,-9,18,45]for r in [17.2,20.4]]
  roof=[]
  for a in [-63,-36,-9,18,45]:
   x,z=polar(18.5,a);q=np.deg2rad(a);x-=np.cos(q)*1.15;z+=np.sin(q)*1.15;roof.append(first(T,N,[x,2.65,z],[0,1,0],3.0))
  tests={'actualFiveMarketShadeWingActualRoofRays':roof,'actualOpenRadialAndAnnularMarketWalkingDecks':deck,'actualFiveRadialWallCopingSamples':caps,'actualTealGreenCreamRedCeramicTriangles':sum(counts[x]for x in ['porcelain_teal','porcelain_green','porcelain_cream','porcelain_oxide_red']),'actualSupportMasonryAndDarkWoodTriangles':counts['quay_floodstone']+counts['quay_old_limestone']+counts['old_market_wood']}
  good=all(r['pass']for r in deck+caps)and tests['actualTealGreenCreamRedCeramicTriangles']>=120 and all(q and q['material'].startswith('canvas_')for q in roof)
 elif k==1:
  deck=[]
  for x in [-2.8,0,2.8]:
   for z in np.linspace(-16.55,16.55,23):
    # Long central deck includes real gaps between board ends, accepted stone lower by 5.5cm.
    y=6.005 if x==0 else 5.95;ms=['old_market_wood','oiled_market_coping','quay_old_limestone'] if x==0 else['quay_old_limestone']
    deck.append(underclear(T,N,x,y,float(z),ms,2.20))
  below=first(T,N,[0,1.4,-18.2],[0,0,1],36.4) is None
  roof=[first(T,N,[1.23,9.20,z],[0,1,0],3.1)for z in [-12,2.20,12]]
  vents=[first(T,N,[1.23,9.5,z],[0,1,0],3.2) is None for z in [-6.0,6.0]]
  tests={'actualClearPortersCenterAndTwoSideLoadingAprons':deck,'actualOpenUnderBridgeCenterRoute':below,'actualThreeCoveredRoofSurfaceRays':roof,'twoActualOpenVentilationRoofIntervals':vents,'actualClosedCorrugatedAndCanvasTriangles':sum(v for a,v in counts.items()if a.startswith(('sheet_','canvas_')))}
  good=all(r['pass']for r in deck) and below and all(q and q['material'].startswith(('sheet_','canvas_'))for q in roof)and all(vents)and tests['actualClosedCorrugatedAndCanvasTriangles']>1000
 elif k==2:
  opens=[]
  for x in [-12,-4,4,12]:
   for dx,y in [(0,1.2),(0,4.6),(-1.25,4.3),(1.25,4.3)]:
    h=first(T,N,[x+dx,y+.78,-3.40],[0,0,-1],2.12);opens.append({'x':x+dx,'height':y+.78,'actualBlocked':h,'pass':h is None})
  solid=[]
  for x in [-16,-8,0,8,16]:
   for y in [1.1,3.0,5.4,7.4]:
    r=first(T,N,[x,y+.78,-3.0],[0,0,-1],3.0);solid.append(r is not None)
  deck=[underclear(T,N,x,.78,z,['market_floor_sandstone'],1.9)for x in [-12,-4,4,12]for z in [-7.0,2.25,5.25]]
  edge=[surface(T,N,2.2,.78-(i+1)*.087,9.73+i*.36,['quay_old_limestone'])for i in range(3)]
  lower=surface(T,N,1.55,.519,11.7,['quay_green_watermark'])
  tests={'trueOpenFourWorkingQuayVaultBays':opens,'solidMainFloodVaultPierControls':solid,'openBackGalleryAndQuayApronDecks':deck,'threeActualDockEdgeShallowTreads':edge,'actualLowerDockPlatform':lower,'actualNetFrameFibreGeometryTriangles':counts['net_tarred_fibre']+counts['net_sunbleached_fibre'],'actualCanvasAwningTriangles':sum(v for a,v in counts.items()if a.startswith('canvas_'))}
  good=all(r['pass']for r in opens+deck+edge+[lower])and all(solid)and tests['actualNetFrameFibreGeometryTriangles']>1000 and tests['actualCanvasAwningTriangles']>1000
 elif k==3:
  bores=[]
  for x,z,r,end,turn in [(-10.1,-.72,.68,2.25,None),(-6.7,.61,.48,8.1,None),(-3.8,-.78,.79,4.5,1),(3.5,.68,.56,6.0,-1),(7.1,-.71,.70,1.9,None),(10.15,.68,.43,11.0,None)]:
   if turn is None:
    P=[x,end-.40,z];d=[0,1,0];edgeP=[x+r*.94,end-.40,z]
   else:
    ex=x+turn*((1.80 if turn==1 else 1.35)+1.40);P=[ex+turn*.40,end,z];d=[-turn,0,0];edgeP=[ex+turn*.40,end+r*.95,z]
   h=first(T,N,P,d,1.15);cap=first(T,N,edgeP,d,1.15);bores.append({'actualOpenBoreCenterRay':h is None,'actualAnnularOutletWallRay':cap,'pass':h is None and cap is not None})
  openbase=first(T,N,[0,.75,-6],[0,0,1],12) is None
  mainbeams=[first(T,N,[x,y+1.0,-1.75],[0,-1,0],1.5)for x in [-8,-2,2,8]for y in [9.,18.,28.9]]
  tests={'actualSixHollowPipeBoreAndAnnularOutletRays':bores,'actualOpenCentralUnderframeBase':openbase,'carrierStructuralBeamPhysicalControls':mainbeams,'actualHollowMetalPipeAndFlangeTriangles':sum(v for a,v in counts.items()if a.startswith('pipe_'))}
  good=all(t['pass']for t in bores)and openbase and all(mainbeams)and tests['actualHollowMetalPipeAndFlangeTriangles']>2000
 elif k==4:
  door=[]
  for x in [-1.1,-.5,0,.5,1.1]:
   for y in [.85,1.55,2.55,3.28]:
    h=first(T,N,[x,y,-4.0],[0,0,1],8.0);door.append({'x':x,'y':y,'actualBlockedHit':h,'pass':h is None})
  solid=0;through=[];seen=[]
  from math import sqrt
  top=lambda x:21.7+6.6*sqrt(max(0,1-(x/12.9)**2))
  for x in np.linspace(-12.55,12.55,63):
   for y in np.linspace(2,27.6,47):
    if y>=top(x)-.35 or (abs(x)<1.70 and y<4.0):continue
    solid+=1;h=first(T,N,[x,y,-2.0],[0,0,1],2.35)
    if h is None:through.append([float(x),float(y)])
    else:seen.append(h['material'])
  clearcap=[first(T,N,[x,top(x)+.45,-3.0],[0,0,1],6.)is None for x in [-11,-8,-4,0,4,8,11]]
  floor=[surface(T,N,x,.48,z,['quay_old_limestone'])for x in [-.9,0,.9]for z in [-1.55,1.55]]
  rear=[]
  for x in [-12.35,-8.25,-4.13,4.13,8.25,12.35]:
   for y in [.68,7.48,14.28]:
    h=first(T,N,[x,y,4.10],[0,0,-1],1.5);rear.append({'actualBraceEndRearSupport':h,'pass':bool(h and h['material'] in ['dark_steel','gorge_rust_seam','gorge_wet_dark','painted_iron_teal'])})
  tests={'actualAllKneeEndsSupportedBySecondaryRearFrame':rear,'trueClearCentralMaintenancePortalFrontToRear':door,'closedContinuousScreenFirstFaceControlSamples':solid,'unexpectedOpenScreenFrontControl':through,'actualProfileArchTopClearAboveContour':clearcap,'clearServiceDoorLocalFloor':floor,'actualClosedCorrugatedSheetMeshTriangles':sum(v for a,v in counts.items()if a.startswith('sheet_')),'actualOpaqueScreenVisibleFirstFaceMaterialNames':dict(Counter(seen))}
  good=all(t['pass']for t in door+floor+rear)and not through and all(clearcap)and solid>2000 and tests['actualClosedCorrugatedSheetMeshTriangles']>4000
 rr={'file':row['file'],'actualSHA256':row['sha256'],'actualEmbeddedImageEdgesByteExact':imgs,'roleTests':tests,'status':'PASS'if good else 'HOLD'};results.append(rr);print(row['file'],rr['status'],{z:(sum(q['pass']for q in v),len(v))if isinstance(v,list)and v and isinstance(v[0],dict)and 'pass'in v[0]else v if not isinstance(v,list)or len(v)<15 else f'{len(v)} samples'for z,v in tests.items()},flush=True)
assert len(results)==5;(D/'art-role-geometry-validation.json').write_text(json.dumps({'scope':'Actual generic exported standard GLB local floor/headroom/opening, wall/roof, pipe annular bore and PBR edge checks. No source project collision, gameplay placement, structural engineering or hydraulic claim.','models':results,'allArtRoleChecksPassed':all(x['status']=='PASS'for x in results)},indent=2)+'\n')
if not all(x['status']=='PASS'for x in results):raise SystemExit(3)
