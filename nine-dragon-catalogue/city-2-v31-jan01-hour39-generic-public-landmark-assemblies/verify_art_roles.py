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
results=[]
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);cnt=Counter(N.tolist());checks=[];ground=[];actualDatum=float(T[:,:,1].min());assert abs(actualDatum-r['localBounds'][0][1])<1e-6
 raw=(D/'models'/r['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];J=json.loads(raw[20:20+n]);em=[m['name']for m in J['materials']if 'emissiveFactor'in m];expect={0:['swallow_large_paper'],1:['moon_luminous_paper'],2:['moon_luminous_paper'],3:[],4:['hearth_ember_ceramic']}[k];assert sorted(em)==sorted(expect)
 for m in J['materials']:
  if m['name']in em:assert 0<=min(m['emissiveFactor']) and max(m['emissiveFactor'])<=.5 and m['emissiveTexture']['index']==m['pbrMetallicRoughness']['baseColorTexture']['index']
 if k==0:
  for x in [-15.6,-9.4,-3.1,3.1,9.4,15.6]:
   for z in [-3.45,2.55]:ground.append(bearing(T,N,x,z))
  for x in [-13.2,-6.6,0,6.6,13.2]:ground.append(bearing(T,N,x,4.20))
  ground.append(bearing(T,N,-18.8,-3.69))
  for x in [-19.00,-15.85]:ground.append(bearing(T,N,x,4.72))
  for z in [-.65,1.80]:
   for x in [-19.64,-17.96]:ground.append(bearing(T,N,x,z))
  for z in [-2.7,0,2.7]:
   for y in [6.70,7.50]:checks.append(clear(T,N,[-16.6,y,z],[1,0,0],33.2,'actual long open elevated public walkway lane'))
   for x in [-14.9,-8.4,-1.6,2.2,8.9,14.7]:checks.append(surface(T,N,x,5.65,z,['swallow_stone_gold']))
  for i,x in enumerate(np.linspace(-13.65,13.65,9)):
   for j,z in enumerate([-2.76,-1.39,0.,1.39,2.76]):
    large=j==2;rad=1.35+.16*(i%3)/2 if large else .70+.22*((i*4+j*3)%5)/4;y=5.65+3.25+.26*math.sin(i*1.32+j*.7)+(.75 if large else 0);xx=x+.20*math.sin(j*2.0+i)+(.64 if j%2 else -.24)
    checks.append(hit(T,N,[xx,y+.05*rad,z+.42], [0,0,-1],.84,['swallow_white_paper','swallow_large_paper','swallow_blue_edge','swallow_rose_edge'],'actual mounted folded-paper swallow body'))
    checks.append(hit(T,N,[xx-.10,10.67,z],[1,0,0],.20,['span_bamboo_dark'],'actual paper bird suspension wire'))
    checks.append(hit(T,N,[xx,11.35,z],[0,-1,0],.55,['trestle_darkwood','span_bamboo_dark'],'actual support rail above each paper bird'))
  checks+=stair_checks(T,N,[-18.8,.12,-3.30],[-18.8,5.65,4.30],30,['trestle_wood','wood_pale_worn'])
  for x,z in [(-18.8,4.72),(-17.2,4.70),(-16.7,4.12),(-16.1,3.95)]:checks.append(surface(T,N,x,5.65,z,['swallow_stone_gold']))
  for x in [-13.2,-6.6,0,6.6,13.2]:
   for yy,ma in [(.69,'damp_masonry'),(1.84,'ochre_sandstone'),(3.25,'market_base_green'),(4.56,'weathered_sandstone')]:
    checks.append(hit(T,N,[x+.25,yy,3.32],[0,0,1],.85,[ma],'actual broad raised mineral retaining wall band'))
  threshold=sum(v for a,v in cnt.items()if a.startswith('swallow_')and 'paper'in a)>6000
 elif k==1:
  for x in [-13.7,-6.85,0.,6.85,13.7]:
   for z in [-5.50,5.50]:ground.append(bearing(T,N,x,z))
  for z in [-3.,0,3.]:
   for y in [1.65,2.50]:checks.append(clear(T,N,[-15.4,y,z],[1,0,0],30.8,'actual open moon street center passage'))
   for x in [-13,-8,-3,3,8,13]:checks.append(surface(T,N,x,.12,z,['moon_road_bluestone']))
  for i,x in enumerate([-12.,-8.,-4.,0.,4.,8.,12.]):
   radius=1.07+.19*(i%3);y=5.43+.12*(i%2)
   checks.append(hit(T,N,[x,y,radius+0.3],[0,0,-1],radius+.5,['moon_luminous_paper','moon_cane_rib'],'actual large ribbed paper moon lantern shell'))
   checks.append(hit(T,N,[x,7.38,0],[0,-1,0],.55,['dark_steel'],'actual hanging transverse mount support'))
   for s in [-1,1]:
    xx=x+.28*s;zz=s*2.95;rx=.55+.08*((i+s)%3);checks.append(hit(T,N,[xx-.90,5.86,zz],[1,0,0],1.7,['moon_luminous_paper','moon_cane_rib'],'actual lateral paper moon shell'))
    checks.append(hit(T,N,[xx,7.38,zz],[0,-1,0],.55,['dark_steel'],'actual lateral moonstrand roof rail'))
  for x in [-12,-7,0,7,12]:
   for z in [-5.3,5.3]:checks.append(hit(T,N,[x,6.65,z],[0,-1,0],1.6,['moon_green_roof','dark_steel'],'actual sheltered food frontage roof'))
  for j in range(3):checks.append(surface(T,N,13.6,.12+(j+1)*.133,-3.17-j*.285-.135,['moon_stone_pale']))
  threshold=cnt['moon_luminous_paper']>6000
 elif k==2:
  for x in [-2.85,2.85]:
   for z in [-1.,1.]:ground.append(bearing(T,N,x,z))
  for x in [-7.4,7.4]:
   for xx in [x-.87,x+.87]:ground.append(bearing(T,N,xx,-6.62))
  for x,z in [(-10.3,5.40),(10.8,5.85),(-11.2,-.95)]:ground.append(bearing(T,N,x,z))
  for x in [-11.8,-9.44,-7.08,-4.72,-2.36,0.,2.36,4.72,7.08,9.44,11.8]:
   i=round((x+11.8)/1.18);z=-4.65+.48*math.sin(i*.45)
   checks.append(surface(T,N,x,.20,z,['boat_stone_edge']))
  # Actual hollow open boat well and floor, not filled solid from above. Cabin roofs checked independently.
  for x in [-1.15,.72,1.6]:
   for z in [-.55,.55]:
    h=first(T,N,[x,2.36,z],[0,-1,0],1.4);checks.append({'role':'actual open inner timber boat cavity','actual':h,'pass':bool(h and h['worldHit'][1]<1.7 and h['material']in ['boat_plank_honey','boat_timber_trim'])})
  for x in [-5.20,-3.70,-2.20]:
   for z in [-.95,.95]:checks.append(hit(T,N,[x,5.85,z],[0,-1,0],1.20,['boat_roof_green','boat_deep_lacquer'],'actual timber cabin roof'))
  for x in [-5.2,-3.65,-1.82,0.,1.84,3.65,5.27]:
   for s in [-1,1]:
    checks.append(hit(T,N,[x,2.00,s*3.2],[0,0,-s],3.1,['boat_ochre_hull','boat_indigo_hull','boat_deep_lacquer','boat_timber_trim'],'actual full thick external curved boat hull'))
  checks.append(hit(T,N,[0,9.,0],[0,-1,0],.8,['boat_deep_lacquer','boat_red_canvas'],'actual upright boat mast'))
  threshold=sum(v for a,v in cnt.items()if a.startswith('boat_'))>4000 and cnt['meadow_green_leaf']>2500
 elif k==3:
  for x in [-12.95,-6.45,0.,6.45,12.95]:
   for z in [3.25,7.70]:ground.append(bearing(T,N,x,z))
  for x in [-8.9,-3.,3.,8.9]:
   for z in [-4.32,-7.40]:ground.append(bearing(T,N,x,z))
  for x in [-10.70,-8.25]:
   for z in [-3.55,-1.89]:ground.append(bearing(T,N,x,z))
  ground.append(bearing(T,N,-4.26,-2.75))
  for x in [-13,-7,-3,3,7,13]:checks.append(clear(T,N,[x,-.1,0],[0,1,0],3.2,'actual open mineral separation between court quays'))
  for x in [-10.7,0,10.7]:
   for z in [-.95,0,.95]:
    checks.append(surface(T,N,x+.15,.35,z,['wood_pale_worn']))
    checks.append(surface(T,N,x,.32,z,['trestle_darkwood'])) # exact narrow independently authored plank seam over continuous true bridge slab
  for x in [-12,-7,-1,5,12]:
   checks.append(hit(T,N,[x,8.25,5.20],[0,-1,0],2.2,['return_roof_red','return_roof_jade'],'actual brass sorting hall thick cover'))
  for x in [-10.3,-3.45,3.45,10.3]:
   h=first(T,N,[x+.21,2.23,6.13],[0,-1,0],1.8);checks.append({'role':'actual open thick brass return sorting bin','actual':h,'pass':bool(h and h['worldHit'][1]<1.6 and h['material']in ['return_cast_brown','return_brass_gold','return_bronze_old'])})
  checks+=stair_checks(T,N,[-13.0,.32,-2.72],[-5.62,3.86,-2.72],19,['trestle_wood','wood_pale_worn'])
  for x in [-8.,-3.5,1.4,7.6]:
   for z in [-4.45,-6.25]:checks.append(surface(T,N,x,3.86,z,['return_tan_mineral']))
  threshold=cnt['return_roof_red']+cnt['return_roof_jade']>7500
 else:
  for x in [-12.4,12.4]:
   for z in [-7.2,-2.4,2.4,7.2]:ground.append(bearing(T,N,x,z))
  for x in [-4.,4.]:
   for z in [-5.65,-1.9,1.90,5.65]:ground.append(bearing(T,N,x,z))
  for x in [-7.2,7.2]:
   for z in [-7.13,7.13]:
    for xx in [x-1.7,x+1.7]:ground.append(bearing(T,N,xx,z))
  for x in [-7.85,7.85]:
   for z in [-3.85,3.65]:
    for a in [-2.,0,2.]:checks.append(surface(T,N,x+a,.95,z,['hearth_wash_water']))
    for s in [-1,1]:checks.append(surface(T,N,x,1.55,z+s*(1.5 if z<0 else 1.55),['hearth_teal_tile']))
  for z in [-5.55,0,5.55]:
   for x in [-.72,0,.72]:checks.append(surface(T,N,x,.76,z,['hearth_ember_ceramic']))
  for x in [-3.2,3.2]:
   for y in [1.45,2.6]:checks.append(clear(T,N,[x,y,-7.75],[0,0,1],15.5,'actual open communal yard pedestrian through route'))
  for z in [-5.65,-1.9,1.90,5.65]:
   for j in range(5):
    x=-3.20+j*1.60;checks.append(hit(T,N,[x,4.25,z-.27],[0,0,1],.54,['hearth_washing_cream','hearth_washing_red','hearth_washing_blue'],'actual hanging broad washing cloth panel'))
    checks.append(hit(T,N,[x,5.45,z],[0,-1,0],.55,['hearth_dark_timber'],'actual full-span overhead drying beam'))
  for x in [-12.4,-10.0,10.0,12.4]:
   for z in [-5.25,0,5.25]:checks.append(hit(T,N,[x,7.1,z],[0,-1,0],1.8,['hearth_roof_oxide','hearth_roof_jade','hearth_dark_timber'],'actual weathered washing yard canopy roof'))
  threshold=sum(v for a,v in cnt.items()if a.startswith('hearth_washing_'))>5000
 good=abs(actualDatum+.30)<.012 and all(q['pass']for q in ground+checks) and threshold
 rr={'file':r['file'],'sha256':r['sha256'],'status':'PASS'if good else'HOLD','actualLowestDatumM':actualDatum,'groundControlsPassed':sum(q['pass']for q in ground),'groundControls':len(ground),'geometryControlsPassed':sum(q['pass']for q in checks),'geometryControls':len(checks),'materialSilhouetteDensityGuard':bool(threshold),'actualEmbeddedSeamExactImages':imgs,'actualBoundedStandardEmissiveMaterials':em,'groundBearingTests':ground,'localRoleTests':checks}
 results.append(rr);print(r['file'],rr['status'],rr['groundControlsPassed'],len(ground),'role',rr['geometryControlsPassed'],len(checks),'datum',actualDatum,'density',threshold,flush=True)
 for q in ground+checks:
  if not q['pass']:print('FAILED',q,flush=True)
Q={'scope':'Actual standard exported independent generic static visual architecture checked with common ground bearing and local geometry role rays; no project source placement, navigation, collision, ride, boat operation, heat engineering or structural engineering claim.','status':'PASS'if all(x['status']=='PASS'for x in results)else'HOLD','models':results,'actualGenericGroundControls':sum(x['groundControls']for x in results),'actualGenericGroundPassed':sum(x['groundControlsPassed']for x in results),'actualGenericRoleControls':sum(x['geometryControls']for x in results),'actualGenericRolePassed':sum(x['geometryControlsPassed']for x in results)};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');assert Q['status']=='PASS'
