"""Independent actual exported binary source-neutral geometry ray and tile-edge art QA.
Checks independently authored true visual openings, landscape decks, planting and pool/jar surfaces only; no source placement, pathfinding, flow simulation or engineering claims.
"""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,sys,numpy as np
from PIL import Image
D=Path(__file__).resolve().parent;M=json.load(open(D/'manifest.json'));results=[];H=lambda z:hashlib.sha256(z).hexdigest()
C=Path(sys.argv[1]).resolve();CM=json.load(open(C/'manifest.json'));CR=json.load(open(C/'art-role-geometry-validation.json'));assert CR['allArtRoleChecksPassed'] and len(CM['models'])==len(M['models'])==5
# All canonical local role controls and original triangle-count proxies already passed. LOD
# tessellation-independent role visibility requires >=97% actual closed triangle surface area
# of the corresponding broad material components, plus unchanged full local ray controls.
def area(T):return np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)*.5
def matched_area(T,N,ct,cn,prefix):
 a=np.isin(cn,[v for v in set(cn.tolist())if v.startswith(prefix)]);b=np.isin(N,[v for v in set(N.tolist())if v.startswith(prefix)]);ca=float(area(ct[a]).sum());la=float(area(T[b]).sum());assert ca>0;return {'canonicalActualArea':ca,'variantActualArea':la,'surfaceAreaRatio':la/ca,'minimum':.97,'pass':.97<=la/ca<=1.03}

def parse(row,root=D):
 p=root/'models'/row['file'];b=p.read_bytes();assert H(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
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
# Actual exported binary, generic coordinate checks, no source placement, nav, collision or engineering claim.
def clear(T,N,o,d,maximum):
 h=first(T,N,o,d,maximum);return {'expectedOpenSegment':o,'actualObstruction':h,'pass':h is None}
def roof(T,N,o,names,maxdist=10):
 h=first(T,N,o,[0,1,0],maxdist);return {'expectedOverheadCoverAt':o,'actualFirstHit':h,'pass':bool(h and h['material']in names)}
for k,row in enumerate(M['models']):
 T,N,imgs=parse(row);CT,CN,_=parse(CM['models'][k],C);assert row['file']==CM['models'][k]['file'].replace('.glb','-far-lod.glb') and set(N)==set(CN);cnt=Counter(N.tolist());t={};checks=[]
 if k==0:
  deck=[surface(T,N,x,7.65,z,['trestle_wood','wood_pale_worn'])for x in [-13.3,-7.1,-1.1,4.4,10.6,14.5]for z in [-2.15,0,2.15]]
  through=[clear(T,N,[-16.2,8.8,z],[1,0,0],32.4)for z in [-1.8,0,1.8]]
  lower=[clear(T,N,[-16.2,y,0],[1,0,0],32.4)for y in [1.3,3.9]]
  covers=[roof(T,N,[x,9.,z],[a for a in cnt if a.startswith('canopy_')],5.8)for x in [-12.12,-6.13,6.14,12.13]for z in [-1.22,1.33]]
  openbay=[clear(T,N,[.36,9.2,z],[0,1,0],8)for z in [-1.37,1.38]]
  t={'genuineUsablePlankDeck':deck,'fullLengthOpenUnderCanopyPassage':through,'openBelowElevatedStreet':lower,'actualDrapedRoofCover':covers,'intentionalOpenCanopyBay':openbay,'bambooStructureTriangles':sum(v for a,v in cnt.items() if a.startswith('span_bamboo_'))}
  checks=deck+through+lower+covers+openbay;threshold=t['bambooStructureTriangles']>3000
 elif k==1:
  openings=[clear(T,N,[x,y,-6.8],[0,0,1],13.6)for x in [-11.25,-3.75,3.75,11.25]for y in [.8,2.65,4.5]]
  floor=[surface(T,N,x,.08,z,['market_floor_ochre'])for x in [-11.25,-3.75,3.75,11.25]for z in [-2.7,0,2.7]]
  solid=[first(T,N,[x,y,-6.8],[0,0,1],13.6)for x in [-15,-7.5,0,7.5,15]for y in [1.9,3.1,5.0,8.55,10.15]]
  caps=[first(T,N,[x,8.70,-6.8],[0,0,1],13.6)for x in [-11.25,-3.75,3.75,11.25]]
  shades=[roof(T,N,[x,4.7,-5.45],[a for a in cnt if a.startswith('canopy_')],2)for x in [-11.25,-3.75,3.75,11.25]]
  t={'actualClearPermanentFullDepthMasonryPortals':openings,'actualUndercroftPassageFloor':floor,'solidColumnAndUpperWallControls':solid,'actualSolidHeaderAcrossPortals':caps,'actualAttachedMarketShade':shades,'mineralMasonryTriangles':sum(v for a,v in cnt.items()if a.startswith('market_mineral')or a=='market_cornice_gold')}
  checks=openings+floor+shades;threshold=all(solid)and all(caps)and t['mineralMasonryTriangles']>600
 elif k==2:
  lower=stair_samples(T,N,[-6.55,.04,-1.73],[3.55,3.02,-1.73],16,['slate_tread','pale_stair_nosing'])
  upper=stair_samples(T,N,[3.55,3.02,1.74],[-6.55,6.,1.74],16,['slate_tread','pale_stair_nosing'])
  landing=[surface(T,N,x,3.02,z,['market_floor_ochre'])for x in [4.2,5.7,7.0]for z in [-1.5,0,1.5]]
  slab=[surface(T,N,x,6.,z,['market_floor_ochre'])for x in [-7.4,0,8.0]for z in [-4.10,4.10]]
  void=[clear(T,N,[x,5.45,z],[0,1,0],1.4)for x in [-4.95,-.8,5.55]for z in [-1.73,-.05]]
  # Actual grille is not a solid proxy; rods physically present between clear line segments.
  openbars=[clear(T,N,[x,6.7,-3.25],[0,0,1],.43)for x in [-6.02,-5.66,-2.08,3.0,6.51]]
  t={'actualLowerStairAllTreadsAndFreeHeadroom':lower,'actualReturnStairAllTreadsAndFreeHeadroom':upper,'actualIntermediateLanding':landing,'actualUpperSlabSurround':slab,'actualOpenUpperSlabAperture':void,'actualSparseGrilleClearGapProbes':openbars,'guardRailAndGrilleTriangles':cnt['stair_verdigris_rail']+cnt['blackened_iron']}
  checks=lower+upper+landing+slab+void+openbars;threshold=t['guardRailAndGrilleTriangles']>2000
 elif k==3:
  deck=[surface(T,N,x,1.3,z,['loft_timber_floor'])for x in [-9.8,-4.1,0,4.1,9.8]for z in [-3.5,-.6,2.0]]
  openstage=[clear(T,N,[x,2.8,-5.5],[0,0,1],7.4)for x in [-9.8,-5.1,0,5.1,9.8]]
  roofcover=[roof(T,N,[x,10.8,z],[a for a in cnt if a.startswith('festival_')],4.1)for x in [-11.3,-5.9,-2.1,2.0,6.5,11.4]for z in [-1.8,1.8]]
  masks=[]
  for x,y in [(-9.10,7.12),(-3.05,7.04),(3.10,7.05),(9.02,7.13)]:
   for dx,dy in [(0,0),(-.80,.20),(.76,.25),(0,-1.04),(0,1.0)]:
    h=first(T,N,[x+dx,y+dy,-.15],[0,0,1],4.2);masks.append({'actualLargeScenicMaskFaceHit':h,'pass':bool(h and h['material'].startswith('festival_'))})
  t={'actualUnobstructedPerformanceFloor':deck,'clearStageAcrossFront':openstage,'actualColorfulClothRoofCoverage':roofcover,'actualFourGiantModeledScenicMasks':masks,'actualFestivalPigmentGeometryTriangles':sum(v for a,v in cnt.items()if a.startswith('festival_'))}
  checks=deck+openstage+roofcover+masks;t['actualLargeFestivalPigmentSurfaceAreaVsCanonical']=matched_area(T,N,CT,CN,'festival_');threshold=t['actualLargeFestivalPigmentSurfaceAreaVsCanonical']['pass']
 else:
  lower=[clear(T,N,[-13.5,y,z],[1,0,0],27)for y in [1.4,3.0]for z in [-2.3,0]]
  deck=[surface(T,N,x,7.55,z,['loft_timber_floor'])for x in [-10,-5,0,8.4,11.95]for z in [-3.6,-.5]]
  stairs=stair_samples(T,N,[1.,4.55,2.58],[10.98,7.55,2.58],16,['dark_steel','oxide_red_iron'])
  lowerStair=stair_samples(T,N,[-10.85,.05,2.58],[-1.60,4.55,2.58],22,['dark_steel','oxide_red_iron'])
  landing=[surface(T,N,x,4.55,2.58,['loft_timber_floor'])for x in [-1.43,-.41,.84]]
  opening=[clear(T,N,[x,8.2,-5.9],[0,0,1],1.2)for x in [-10.15,-6.1,-1.95,2.15,6.25,10.35]]
  pane=[]
  for x in [-10.92,-2.70,5.50]:
   h=first(T,N,[x,10.8,-5.85],[0,0,1],.70);pane.append({'actualRealOpenClerestoryPaneGap':h,'pass':h is None})
  cover=[]
  for x in [-10,-4,0,4,10]:
   for z in [-2.2,2.2]:
    h=first(T,N,[x,19.35,z],[0,-1,0],5.0);cover.append({'actualExteriorThickRoofSkinHit':h,'pass':bool(h and h['material']in ['loft_roof_blue','loft_roof_clay'])})
  insideRafters=[first(T,N,[0,14.88,z],[0,1,0],3.0)for z in [-2.2,2.2]]
  t={'actualOpenStreetUnderRoofHeightLoft':lower,'actualMainRehearsalDeck':deck,'actualIndependentRearUpperStairTreadsHeadroom':stairs,'actualIndependentRearLowerStairTreadsHeadroom':lowerStair,'actualConnectedMidLanding':landing,'actualClerestoryOpenPaneGaps':pane,'actualThickGableRoofCoverageAboveInteriorTieBeams':cover,'actualIndependentInteriorRafterSupportBelowRoofAtSameCoordinates':insideRafters,'actualRoofSkinTriangles':cnt['loft_roof_blue']+cnt['loft_roof_clay']}
  checks=lower+deck+stairs+lowerStair+landing+pane+cover;t['actualThickRoofSkinSurfaceAreaVsCanonical']=matched_area(T,N,CT,CN,'loft_roof_');threshold=t['actualThickRoofSkinSurfaceAreaVsCanonical']['pass'] and all(h and h['material']=='loft_timber_red' for h in insideRafters)
 good=all(v['pass']for v in checks)and threshold
 t['actualEmbeddedTextureImageEdgesExactlyRepeat']=imgs
 res={'file':row['file'],'sha256':row['sha256'],'actualBinaryTriangles':len(T),'status':'PASS'if good else'HOLD','tests':t,'genericControlCount':len(checks),'genericControlsPassed':sum(v['pass']for v in checks),'materialTopologyGuardPassed':bool(threshold)}
 results.append(res);print(row['file'],res['status'],res['genericControlsPassed'],len(checks),'materialTopology',threshold,flush=True)
 for z in checks:
  if not z['pass']:print('FAILED',z,flush=True)
assert len(results)==5;(D/'art-role-geometry-validation.json').write_text(json.dumps({'scope':'Actual exported generic GLB local structural visual opening/deck/headroom/material checks. No source collision, gameplay, placement, engineering or simulation claim.','models':results,'allArtRoleChecksPassed':all(x['status']=='PASS'for x in results)},indent=2)+'\n')
if not all(x['status']=='PASS'for x in results):raise SystemExit(3)
