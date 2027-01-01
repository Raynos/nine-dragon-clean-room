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
results=[]
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);cnt=Counter(N.tolist());checks=[];ground=[];actualDatum=float(T[:,:,1].min())
 assert abs(actualDatum-r['localBounds'][0][1])<1e-6
 if k==0:
  for i in range(8):
   t=2*math.pi*i/8;x,z=polar(10.5,t);ground.append(bearing(T,N,x,z))
   # Open ring lane with independent source-neutral geometry, far from rim and column.
   x,z=polar(9.60,t);checks.append(surface(T,N,x,.12,z,['weathered_sandstone']))
   checks.append(clear(T,N,[x,.25,z],[0,1,0],3.2))
   x,z=polar(3.4,t);checks.append(surface(T,N,x,1.36,z,['dyed_liquid_indigo']))
   x,z=polar(5.97,t);checks.append(surface(T,N,x,2.27,z,['dyed_wet_green']))
   x,z=polar(9.1,t+.195);checks.append(hit(T,N,[x,12.85,z],[0,-1,0],1.6,['dyed_stained_copper','trestle_darkwood','trestle_wood'],'actual radial structural crown ring'))
   # Real colored fabric hit facing radial outward; avoid folds at extreme edge.
   t=2*math.pi*(2*i+.5)/16;x,z=polar(7.63,t);checks.append(hit(T,N,[x,9.4,z],[math.cos(t),0,math.sin(t)],2.9,[a for a in cnt if a.startswith('dyed_') and a not in ('dyed_stained_copper','dyed_liquid_indigo','dyed_terracotta','dyed_wet_green')],'actual hanging dyed textile panel'))
  for k in range(4):
   t=math.pi/4+k*math.pi/2
   for j in range(4):
    x,z=polar(7.82-j*.34,t);checks.append(surface(T,N,x,.12+(j+1)*.535,z,['ochre_sandstone']))
    checks.append(bearing(T,N,x,z))
  checks.append(hit(T,N,[0,14.,0],[0,-1,0],2.,['warm_bolts','dyed_stained_copper'],'true suspended wheel mast cap'))
  threshold=sum(v for a,v in cnt.items() if a.startswith('dyed_'))>3500
 elif k==1:
  for x in [-12.2,-7.3,-2.4,2.4,7.3,12.2]:
   for z in [-7.9,7.9]:ground.append(bearing(T,N,x,z))
  for x in [-11,-6,.43,6,11]:
   for z in [-1.2,0,1.2]:checks.append(surface(T,N,x,.12,z,['weathered_sandstone']))
   for z in [-6.6,6.6]:checks.append(hit(T,N,[x,13.,z],[0,-1,0],4.0,['kite_roof_green','kite_roof_ochre'],'actual colored tile roof'))
  for z in [-1.2,0,1.2]:checks.append(clear(T,N,[-13.6,1.8,z],[1,0,0],27.2))
  for i,x in enumerate([-10.2,-5.1,0,5.1,10.2]):
   checks.append(hit(T,N,[x,5.1,-6.7],[0,0,1],2.1,[a for a in cnt if a.endswith('_paper')],'actual suspended colored paper panel'))
  # New actual support member extends through every independent hanging paper fixture's suspension top.
  for z,xs in [(-5.52,[-10.2,-5.1,0,5.1,10.2]),(4.55,[-9.7,-3.3,3.3,9.7])]:
   for x in xs:
    checks.append(hit(T,N,[x+.17,8.30,z],[0,1,0],.65,['kite_black_wood'],'actual continuous hung kite support beam'))
    checks.append(hit(T,N,[x,8.30,z-.10],[0,0,1],.2,['span_bamboo_dark'],'actual wire joined physically to transverse support'))
  threshold=cnt['kite_pillar_red']>200 and sum(v for a,v in cnt.items()if a.endswith('_paper'))>80
 elif k==2:
  for x in [-10.6,-5.4,0.,5.4,10.6]:
   for z in [-6.4,1.]:ground.append(bearing(T,N,x,z))
  for x,z in [(-14.3,-7.78)]+[(x,z)for z in [-3.5,.8,5.6]for x in [-15.23,-13.37]]:ground.append(bearing(T,N,x,z))
  for x in [-4.795,-2.336,0.123,2.582,5.041]:
   # separate planks have actual .012m seams, avoid exact boundary.
   for z in [-6.2,-.2,5.5,7.7]:checks.append(surface(T,N,x+.11,6.4,z,['trestle_wood','wood_pale_worn']))
  checks.extend(clear(T,N,[x,6.65,-7.8],[0,0,1],16.1)for x in [-4,0,4])
  for i in range(34):
   y=.12+(i+1)*6.28/34;z=-7.4+(i+.48)*15/34
   checks.append(surface(T,N,-14.30,y,z,['trestle_wood','wood_pale_worn']))
   checks.append(clear(T,N,[-14.30,y+.18,z],[0,1,0],1.75,'actual stair center headroom'))
  for i in range(3):
   z=3.0+i*1.65;y=6.4+.65+i*.65
   for x in [-8.6,8.6]:
    checks.append(surface(T,N,x,y,z,['trestle_wood']))
    checks.append(hit(T,N,[x+.24,y+1.55,z-.25],[0,0,1],1.,[a for a in cnt if a.endswith('_paper')],'actual lateral paper drying panel'))
    checks.append(hit(T,N,[x,y+1.55,z-.25],[0,0,1],1.,['span_bamboo_honey','span_bamboo_dark'],'actual lateral bamboo drying support'))
  threshold=cnt['trestle_wood']>500 and cnt['kite_pillar_red']>250
 elif k==3:
  # Whole court base, 8 seats, actual four sculpture island cardinal center and four frost columns.
  for s in [-1,1]:
   for x in [-9.3,-4.65,4.65,9.3]:ground.append(bearing(T,N,x,s*11.12))
  ground.extend(bearing(T,N,x,z)for x in [-12.,12.]for z in [-9.4,9.4])
  ground.extend(bearing(T,N,x,z)for x,z in [(0,3.4),(2,3.4),(-2,3.4),(0,1.4)])
  for x in [-9.4,-6.9,6.9,9.4]:
   for z in [-8,-3,4,8]:
    checks.append(surface(T,N,x,.25,z,['ice_glacial_lake']))
    checks.append(clear(T,N,[x,.40,z],[0,1,0],2.0,'open skating court'))
  for x,z in [(-3.45,3.4),(0,1.1),(3.45,3.4),(0,6.6)]:
   checks.append(hit(T,N,[x,2.65,z],[0,-1,0],.6,['ice_frost','ice_blue_solid'],'actual stepped sculptural landmark island'))
  for x,y,z in [(-3.7,10.30,3.4),(-1.5,10.55,3.4),(1.5,9.30,3.4),(3.7,6.75,3.4)]:
   checks.append(hit(T,N,[x,y,-.1],[0,0,1],6.,['ice_frost','ice_blue_solid','ice_deep_teal','ice_coral_reflection'],'actual curved giant frost carp body'))
  # Additional actual same-position attachment test using original free sculpt design analytically selected inside body.
  for t in [.20,.43,.68,.87]:
   x=(-4.55+9.3*t)*.91;z=3.40+(.30+.54*math.sin(math.pi*1.7*t))*.94
   h=10.15+1.6*math.sin(math.pi*t)-4.55*t**1.52;radius=.57+1.22*math.sin(math.pi*t)**.74;fac=1-.58*max(0,(t-.69)/.31);y=h-min(.50,radius*fac*.35)
   # Pole should have a real lower connection from plinth to sculpted body.
   for uu in [.12,.40,.72,.95]:
    yy=2.2+(y-2.2)*uu;phase=3.7*t;bow=math.sin(math.pi*uu);xx=x+.91*.55*bow*math.sin(phase+uu);zz=z+.94*1.02*bow*math.cos(phase+uu)
    checks.append(hit(T,N,[xx-1.2,yy,zz],[1,0,0],2.4,['ice_blue_solid','ice_frost','ice_deep_teal'],'actual curved sculptural wave through-sections'))
  threshold=cnt['ice_blue_solid']+cnt['ice_frost']>4000
 else:
  for x in [-14.6,-8.76,-2.92,2.92,8.76,14.6]:
   for z in [-6.25,6.25]:ground.append(bearing(T,N,x,z))
  for x in [-12,-6,0,6,12]:
   for z in [-2,0,2]:checks.append(surface(T,N,x,.12,z,['stop_conc_gray']))
   for z in [-5,5]:checks.append(surface(T,N,x,.94,z,['weathered_sandstone']))
  for z in [-1.7,0,1.7]:checks.append(clear(T,N,[-16.,1.7,z],[1,0,0],32.0,'actual full length open center market passage'))
  for x in np.linspace(-14.6,14.6,6):
   for z in [-5.2,0,5.2]:
    checks.append(hit(T,N,[float(x)+.86,10.9,z],[0,-1,0],5.0,['stop_roof_blue','stop_roof_sage','stop_roof_rust'],'actual comb roof cover'))
  for x in [-11.68,-5.84,0,5.84,11.68]:
   checks.append(clear(T,N,[x,7.50,0],[0,1,0],4.0,'actual daylight gap between comb roof teeth'))
  # Real full-depth connecting support brackets and roof-crossrib stringer columns, independently checked.
  for x in np.linspace(-14.6,14.6,6):
   for side in [-1,1]:
    for z in [side*6.75,side*7.50,side*8.36,side*9.20]:
     checks.append(hit(T,N,[float(x),4.84,z],[0,1,0],.40,['stop_rib_steel'],'actual awning support connected all along full depth'))
    for yy in [7.48,8.46,9.08]:
     checks.append(hit(T,N,[float(x)-.18,yy,side*3.22],[1,0,0],.40,['stop_rib_steel'],'actual elevated stringer continuously supported by roof crossrib'))
  threshold=sum(v for a,v in cnt.items()if a.startswith('stop_roof_'))>6000
 good=abs(actualDatum+.30)<.012 and all(q['pass']for q in ground+checks) and threshold
 rr={'file':r['file'],'sha256':r['sha256'],'status':'PASS'if good else'HOLD','actualLowestDatumM':actualDatum,'groundControlsPassed':sum(q['pass']for q in ground),'groundControls':len(ground),'geometryControlsPassed':sum(q['pass']for q in checks),'geometryControls':len(checks),'materialSilhouetteDensityGuard':bool(threshold),'actualEmbeddedSeamExactImages':imgs,'groundBearingTests':ground,'localRoleTests':checks}
 results.append(rr);print(r['file'],rr['status'],rr['groundControlsPassed'],len(ground),'role',rr['geometryControlsPassed'],len(checks),'datum',actualDatum,'density',threshold,flush=True)
 for q in ground+checks:
  if not q['pass']:print('FAILED',q,flush=True)
Q={'scope':'Actual standard exported independent generic static visual architecture checked with common ground bearing and local geometry role rays; no project source placement, navigation, collision, fluid or structural engineering claim.','status':'PASS'if all(x['status']=='PASS'for x in results)else'HOLD','models':results,'actualGenericGroundControls':sum(x['groundControls']for x in results),'actualGenericGroundPassed':sum(x['groundControlsPassed']for x in results),'actualGenericRoleControls':sum(x['geometryControls']for x in results),'actualGenericRolePassed':sum(x['geometryControlsPassed']for x in results)};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');assert Q['status']=='PASS'
