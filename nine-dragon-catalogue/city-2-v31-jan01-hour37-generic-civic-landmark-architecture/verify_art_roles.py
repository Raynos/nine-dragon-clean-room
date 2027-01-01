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
  rr.append(surface(T,N,p[0],y,p[2],materials))
  rr.append(clear(T,N,(p+[0,.15,0]).tolist(),[0,1,0],1.75,'actual discrete stair headroom'))
 return rr
results=[]
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);cnt=Counter(N.tolist());checks=[];ground=[];actualDatum=float(T[:,:,1].min())
 assert abs(actualDatum-r['localBounds'][0][1])<1e-6
 if k==0:
  angles=np.linspace(.10*math.pi,.90*math.pi,9)
  for t in angles:
   x,z=polar(11.55,t);ground.append(bearing(T,N,x,z))
  for x in [-2.7,2.7]:
   for z in [-1.5,1.5]:ground.append(bearing(T,N,x,z))
  for x in [-5.7,5.7]:
   for z in [-4.7,-3.9]:ground.append(bearing(T,N,x,z))
  for x in [-4.25,4.25]:
   checks.append(clear(T,N,[x,1.6,-11.8],[0,0,1],19.5,'actual central public bypass beside large bell frame'))
  for t in np.linspace(.13*math.pi,.87*math.pi,7):
   x,z=polar(7.15,t);checks.append(surface(T,N,x,.12,z,['weathered_sandstone']))
  # Great hollow bell mouth, test visible internal shell from low inside and true bronze lip.
  for t in [0,math.pi/2,math.pi,math.pi*1.5]:
   x,z=polar(1.20,t);h=first(T,N,[x,2.37,z],[0,1,0],5.1);checks.append({'role':'actual hollow bronze bell interior vertical far shell','pass':bool(h and h['worldHit'][1]>3.5 and h['material']in ['bell_bronze_deep','bell_brass_warm']),'actual':h})
   x,z=polar(2.03,t);checks.append(hit(T,N,[x,2.18,z],[0,1,0],.4,['bell_bronze_deep','bell_brass_warm'],'actual thick bronze bell lower lip'))
  checks.append(hit(T,N,[0,1.80,0],[0,1,0],.6,['bell_bronze_deep','bell_brass_warm'],'actual bronze clapper center'))
  for i,(a,b) in enumerate(zip(angles[:-1],angles[1:])):
   v=np.array(polar(11.55,a));w=np.array(polar(11.55,b))
   for f in [.20,.50,.80]:
    c=v+(w-v)*f;x,z=c.tolist();y=4.70+.40*math.sin(i*1.72+f*4.0);rad=.46+.20*((i+int(f*10))%3)/2;h=1.03+.36*((i+int(f*10))%4)/3
    R=np.array([math.cos((a+b)/2),0,math.sin((a+b)/2)]);origin=np.array([x,y+.43*h,z])+R*(rad+.62);checks.append(hit(T,N,origin.tolist(),(-R).tolist(),rad+.90,[a for a in cnt if a.startswith('bell_ceramic_')],'actual colored enamel bell shell through mid-height independent radial ray'))
    checks.append(hit(T,N,[x-.21,6.92,z],[1,0,0],.42,['bell_bronze_deep'],'actual miniature bell top suspension rod'))
    checks.append(hit(T,N,[x,8.08,z],[0,-1,0],1.0,['trestle_darkwood','bell_bronze_deep'],'actual arc timber upper suspension beam'))
    checks.append(hit(T,N,[x-.1,y-.055,z],[1,0,0],.2,['bell_bronze_deep'],'actual streamer tied to hollow-bell clapper'))
  threshold=cnt['bell_bronze_deep']>3000 and sum(v for a,v in cnt.items()if a.startswith('bell_ceramic_'))>8000
 elif k==1:
  ground.append(bearing(T,N,0,0))
  for x in [-8.2,8.2]:
   for z in [-7.45,-2.50,2.50,7.45]:ground.append(bearing(T,N,x,z))
  for x in [-3.25,3.25]:
   checks.append(clear(T,N,[x,1.75,-8.5],[0,0,1],17.,'actual open center street bypass around mast'))
   for z in [-7,-3,0,3,7]:checks.append(surface(T,N,x,.12,z,['key_plaster_sand']))
  for z in [-6.9,-3.5,1.0,6.4]:
   for x in [-7.1,7.1]:
    checks.append(hit(T,N,[x,6.65,z],[0,-1,0],1.5,['key_roof_green'],'actual sheltered street roof cover'))
  checks.append(hit(T,N,[0,15.20,0],[0,-1,0],.7,['key_aged_shipwood'],'actual central maritime mast upper surface'))
  for j,(y,radius,n) in enumerate([(7.0,4.35,15),(9.35,3.45,13),(11.65,2.52,10),(13.55,1.56,7)]):
   for k in range(n):
    t=2*math.pi*(k+.27*j)/n;rad=np.array([math.cos(t),0,math.sin(t)]);u=np.array([-rad[2],0,rad[0]]);l=.74+.22*((k*3+j)%5)/4;top=y-.41-.28*((k+j)%4);c=rad*(radius-.02);c[1]=top;rr=l*.23
    checks.append(clear(T,N,(c+rad*.14).tolist(),(-rad).tolist(),.28,'actual decorative key open bow through hole'))
    p=c+u*rr*.75;checks.append(hit(T,N,(p+rad*.15).tolist(),(-rad).tolist(),.30,['key_yellow_brass','key_oxidized_copper','key_silver_old','key_oxide_brass'],'actual decorative metal key bow annulus'))
    h=(top+rr+y-.02)*.5;v=rad*(radius-.01);v[1]=h;checks.append(hit(T,N,(v+u*.12).tolist(),(-u).tolist(),.24,['key_red_silk'],'actual red cord suspension'))
   x,z=polar(radius,math.pi*.22);checks.append(hit(T,N,[x,y+.3,z],[0,-1,0],.7,['key_maritime_iron'],'actual metal memory hoop upper rim'))
  threshold=sum(v for a,v in cnt.items()if a.startswith('key_') and a not in ('key_roof_green',))>9000
 elif k==2:
  for x in [-13.6,-8.2,-2.7,2.7,8.2,13.6]:
   for z in [-4.35,3.75]:ground.append(bearing(T,N,x,z))
  ground.append(bearing(T,N,-17.1,-5.42))
  for x in [-17.78,-14.10]:ground.append(bearing(T,N,x,5.68))
  for x in [-17.10,-15.85,-14.30]:checks.append(surface(T,N,x,6.25,5.56,['rope_loft_gold']))
  for z in [-2.8,.25,3.2]:
   for x in [-17.9,-16.3]:ground.append(bearing(T,N,x,z))
  for x in [-12.6,-7.2,-1.12,2.62,7.70,13.24]:
   for z in [-4.05,-2.2,0]:checks.append(surface(T,N,x,6.25,z,['rope_loft_gold','wood_pale_worn','rope_loft_dark']))
   for z in [1.1,3.8]:checks.append(hit(T,N,[x,11.5,z],[0,-1,0],2.1,['rope_loft_tin','key_roof_green','rope_loft_gold'],'actual sloped weather roof cover'))
  for z in [-4.,-2.2,-.7]:checks.append(clear(T,N,[-14.65,7.65,z],[1,0,0],29.25,'actual full open upper covered lane'))
  for x in [-7.64,-3.80,3.80,7.64]:
   for y in [7.30,8.25]:checks.append(clear(T,N,[x,y,.35],[0,0,1],5.2,'actual true rear room crossing aperture'))
  for x in [-11.45,0,11.45]:checks.append(hit(T,N,[x,8.6,3.9],[0,0,1],1.0,['rope_loft_cream'],'actual enclosed trade/residence rear wall'))
  checks+=stair_checks(T,N,[-17.1,.12,-5.0],[-17.1,6.25,5.0],32,['trestle_wood','wood_pale_worn'])
  threshold=cnt['rope_loft_dark']+cnt['rope_loft_gold']>1800
 elif k==3:
  for x in [-16.3,-10.9,-5.45,0.,5.45,10.9,16.3]:
   for z in [-8.92,8.92]:ground.append(bearing(T,N,x,z))
  for side in [-1,1]:
   z=side*7.1;ground.append(bearing(T,N,-16.58,z))
   for x in [-13.2,-9.9]:
    for zz in [z-.82,z+.82]:ground.append(bearing(T,N,x,zz))
   checks+=stair_checks(T,N,[-16.2,.12,z],[-6.73,4.53,z],22,['dark_steel','oxide_red_iron'])
   for x in [-5.1,0,5.1,10.6,16.1]:checks.append(surface(T,N,x,4.53,z,['firehall_tan_cast']))
  for z in [-4.0,-2.1,0,2.1,4.0]:
   for y in [1.3,2.9,7.8]:checks.append(clear(T,N,[-17.15,y,z],[1,0,0],34.30,'actual unobstructed machine-hall interior aisle'))
   for x in [-15.3,-8.2,-2.1,3.3,10.3,15.5]:checks.append(surface(T,N,x,.12,z,['firehall_tan_cast']))
  for x in [-13.3,-7.8,-2.2,2.2,7.8,13.3]:
   for z in [-6.,-.75,.75,6.]:checks.append(hit(T,N,[x,17.1,z],[0,-1,0],6.,['firehall_grayroof','firehall_clayroof','firehall_ceramic_blue'],'actual industrial thick roof skin'))
  for x in [-13.3,-7.8,-2.2,2.2,7.8,13.3]:
   for s in [-1,1]:checks.append(clear(T,N,[x,14.49,s*1.50],[0,0,-s],.45,'actual high ridge monitor vent gap'))
  threshold=cnt['firehall_grayroof']+cnt['firehall_clayroof']+cnt['firehall_ceramic_blue']>20000
 else:
  ground.append(bearing(T,N,0,0))
  for t in np.linspace(0,2*math.pi,10,endpoint=False):
   x,z=polar(8.20,t);ground.append(bearing(T,N,x,z))
  for k2 in range(6):
   t=2*math.pi*(k2+.20)/6;x,z=polar(5.13,t);ground.append(bearing(T,N,x,z))
   # Actual animal body is physically mounted to a real pole, distinguish sculpture face from its pole.
   rad=np.array([math.cos(t),0,math.sin(t)]);c=np.array([x,2.10,z]);checks.append(hit(T,N,(c+rad*1.64).tolist(),(-rad).tolist(),3.2,['ride_cream_gold','ride_white','ride_russet','ride_teal','ride_blue','ride_pink','ride_lapis'],'actual mounted carved animal body'))
   c[1]=5.30;checks.append(hit(T,N,(c+rad*.25).tolist(),(-rad).tolist(),.50,['ride_gold'],'actual brass animal mounting pole'))
   c[1]=8.78;checks.append(hit(T,N,c.tolist(),[0,-1,0],1.10,['ride_gold','ride_wood_dark','ride_roof_red','ride_roof_cream','ride_roof_teal','ride_roof_blue'],'actual overhead mounted animal connection'))
  for t in np.linspace(.15,2*math.pi-.15,12):
   x,z=polar(3.15,t);checks.append(surface(T,N,x,.82,z,['ride_wood_deck']))
   x,z=polar(7.25,t);checks.append(surface(T,N,x,.82,z,['ride_wood_deck']))
   checks.append(hit(T,N,[x,10.8,z],[0,-1,0],4.8,['ride_roof_red','ride_roof_cream','ride_roof_teal','ride_roof_blue','ride_wood_dark'],'actual thick radial striped carousel roof'))
  for t in [math.pi*.30,math.pi,math.pi*1.70]:
   for j in range(3):
    x,z=polar(9.92-.39*j,t);checks.append(surface(T,N,x,.24+(j+1)*.193,z,['ochre_sandstone']));ground.append(bearing(T,N,x,z))
  threshold=sum(v for a,v in cnt.items()if a.startswith('ride_'))>40000
 good=abs(actualDatum+.30)<.012 and all(q['pass']for q in ground+checks) and threshold
 rr={'file':r['file'],'sha256':r['sha256'],'status':'PASS'if good else'HOLD','actualLowestDatumM':actualDatum,'groundControlsPassed':sum(q['pass']for q in ground),'groundControls':len(ground),'geometryControlsPassed':sum(q['pass']for q in checks),'geometryControls':len(checks),'materialSilhouetteDensityGuard':bool(threshold),'actualEmbeddedSeamExactImages':imgs,'groundBearingTests':ground,'localRoleTests':checks}
 results.append(rr);print(r['file'],rr['status'],rr['groundControlsPassed'],len(ground),'role',rr['geometryControlsPassed'],len(checks),'datum',actualDatum,'density',threshold,flush=True)
 for q in ground+checks:
  if not q['pass']:print('FAILED',q,flush=True)
Q={'scope':'Actual standard exported independent generic static visual architecture checked with common ground bearing and local geometry role rays; no project source placement, navigation, collision, fluid, ride, machinery or structural engineering claim.','status':'PASS'if all(x['status']=='PASS'for x in results)else'HOLD','models':results,'actualGenericGroundControls':sum(x['groundControls']for x in results),'actualGenericGroundPassed':sum(x['groundControlsPassed']for x in results),'actualGenericRoleControls':sum(x['geometryControls']for x in results),'actualGenericRolePassed':sum(x['geometryControlsPassed']for x in results)};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');assert Q['status']=='PASS'
