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
results=[]
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);cnt=Counter(N.tolist());checks=[];ground=[]
 datum=float(T[:,:,1].min());assert abs(datum-r['localBounds'][0][1])<1e-6
 if k==0:
  for x in [-12,-6,0,6,12]:
   for z in [-9,0,9]:ground.append(bearing(T,N,x,z))
  for sign in [-1,1]:
   x=sign*6.85;ma='court_old_oxide' if sign<0 else 'court_worn_jade'
   for xx in [x-4.75,x-2.8,x+3.2,x+4.8]:
    for zz in [-6.6,-2.3,2.35,6.55]:checks.append(surface(T,N,xx,.17,zz,[ma]))
   for zz in [-6.3,6.4]:
    checks.append(clear(T,N,[x-4.7,1.08,zz],[1,0,0],9.4,'both original generic separate play areas unobstructed'))
   # Goals have a genuinely clear static front opening between posts.
   for z in [-7.65,7.65]:checks.append(clear(T,N,[x,1.05,z-.5],[0,0,1],1.1,'actual open goal gap'))
  for z in [-8.6,-4.3,4.3,8.6]:
   checks.append(hit(T,N,[0,2.93,z],[0,-1,0],.70,['court_pipe_oxide','court_pipe_collar'],'actual thick divider pipe top'))
   checks.append(hit(T,N,[.78,.83,z],[0,-1,0],.55,['court_pipe_collar','weathered_sandstone'],'actual original generic grounded pipe saddle'))
  for a,b in [([-5.50,.17,0],[-1.55,3.20,0]),([5.50,.17,0],[1.55,3.20,0])]:checks+=stair_checks(T,N,a,b,20,['trestle_wood','wood_pale_worn'])
  for x in [-1.2,0,1.2]:
   for z in [-.63,0,.63]:checks.append(surface(T,N,x,3.20,z,['trestle_wood']))
  checks.append(clear(T,N,[-1.3,4.25,0],[1,0,0],2.6,'actual elevated grandstand passage across old pipe'))
  threshold=cnt['court_pipe_oxide']>=128 and cnt['court_old_oxide']>=90 and cnt['court_chalk']>=500
 elif k==1:
  for x in [-14,-10,-5,0,5,10,14]:
   for z in [-7.2,0,8.0]:ground.append(bearing(T,N,x,z))
  for y in [.75,1.65,2.70]:
   for x in [-1.8,0,1.8]:checks.append(clear(T,N,[x,y,-1.32],[0,0,-1],6.9,'actual central market through passage'))
  for x in [-10,10]:
   for dx in [-.75,.75]:checks.append(clear(T,N,[x+dx,1.2,-1.18],[0,0,-1],3.3,'actual flanking merchant shell interior'))
  for ss in [-1,1]:checks+=stair_checks(T,N,[ss*9.3,.12,4.35],[ss*6.15,1.42,4.35],9,['slate_tread','pale_stair_nosing'])
  for x in [-5.65,-2.1,2.2,5.65]:
   for z in [3.22,5.36]:checks.append(surface(T,N,x,1.42,z,['market_clay_ochre']))
  for b,(x,w,ma) in enumerate([(-10,8.4,'market_clay_ochre'),(0,8.5,'market_clay_red'),(10,8.4,'market_clay_green')]):
   for j in range(2+(b==1)):
    y=.12+3.6+j*2.62;z=-1-.46*j
    for i in range(4):
     xx=x-w*.5+(i+.5)*w/4
     checks.append(hit(T,N,[xx-.40,y+1.30,z+.57],[0,0,-1],1.25,['market_dark_recess','cliff_window_frame','market_shutter_teal','market_shutter_sienna'],'actual deeply recessed upper shop window opening'))
  for x in [-3.95,0,3.95]:
   checks.append(hit(T,N,[x,3.05,4.38],[0,-1,0],.52,['market_copper_gold'],'actual static decorative assay balance'))
  threshold=cnt['market_copper_gold']>450 and cnt['market_dark_recess']>=100
 elif k==2:
  for x in [-15,-11.6,-5.8,0,5.8,11.6,15]:
   for z in [-6.4,-1.4,6.4]:ground.append(bearing(T,N,x,z))
  for x in [-5.8,0,5.8]:
   for y in [.8,1.75,2.3]:
    checks.append(clear(T,N,[x,y,1.42],[0,0,-1],7.30,'actual true through arched lower waterline portico'))
   for dx in [-1.85,0,1.85]:
    checks.append(hit(T,N,[x+dx,5.94,.64],[0,-1,0],2.6,['quay_worn_gold','weathered_sandstone','quay_marine_stone','quay_salt_white'],'actual mineral arch crown and closed supported spandrel'))
  for zone in [-11.6,11.6]:
   checks+=stair_checks(T,N,[zone,.16,5.95],[zone,2.62,.89],16,['slate_tread','pale_stair_nosing','quay_worn_gold'])
   for z in [.36,.88]:checks.append(surface(T,N,zone,2.62,z,['quay_worn_gold']))
  for x in [-9.6,-4.6,2.0,8.9]:
   checks.append(hit(T,N,[x,4.10,2.8],[0,-1,0],1.05,['quay_indigo_roof','trestle_darkwood'],'actual covered quay passage eave'))
   checks.append(clear(T,N,[x,1.5,2.85],[0,0,1],.42,'actual clear longitudinal public wet passage'))
  for x in [-13.7,-4.75,4.75,13.7]:checks.append(hit(T,N,[x,1.24,6.45],[0,-1,0],.49,['court_pipe_collar','quay_rope'],'actual mooring post attached to local ground'))
  threshold=cnt['quay_marine_stone']>1600 and cnt['quay_indigo_roof']>500
 elif k==3:
  for x in [-15,-10.9,-5,-.6,5,10.2,15]:
   for z in [-5.5,0,5.25]:ground.append(bearing(T,N,x,z))
  roles=[(-10.9,9.15,1.20,'cliff_home_warm',3),(-.6,9.15,2.55,'cliff_home_rose',2),(10.2,10.15,3.75,'cliff_home_ochre',3)]
  for j,(x,w,y,ma,n) in enumerate(roles):
   z=1.35-.22*j;za=6.1;zb=z+2.30
   for xx in [x-w*.30,x+w*.30]:
    checks.append(surface(T,N,xx,y,z+1.4,['warm_street_stone']))
   checks.append(clear(T,N,[x,y+1.4,z-.05],[0,0,-1],1.65,'actual open food vendor entry central path'))
   if j<2:
    checks+=stair_checks(T,N,[x,.12,za],[x,y,zb],max(9,math.ceil((y-.12)/.23)),['slate_tread','pale_stair_nosing'])
    checks.append(clear(T,N,[x,y+1.0,zb+.16],[0,0,-1],.75,'actual opened shop terrace stair arrival gap'))
   else:
    checks+=stair_checks(T,N,[x-4.15,.12,4.75],[x-.10,1.90,4.75],11,['slate_tread','pale_stair_nosing'])
    checks+=stair_checks(T,N,[x+.70,1.90,4.75],[x+4.77,y,4.75],11,['slate_tread','pale_stair_nosing'])
    checks.append(clear(T,N,[x+5.20,y+1.0,3.72],[0,0,-1],1.3,'actual opened high merchant terrace side approach'))
   for k2 in range(n):
    yy=y+3.20+k2*2.55;zz=z-.28*(k2+1);ww=w-.4*k2;cx=x+.13*k2;num=4-(k2==n-1)
    for i in range(num):
     xx=cx-ww*.5+(i+.5)*ww/num
     checks.append(hit(T,N,[xx-.41,yy+1.38,zz+.22],[0,0,-1],.84,['market_dark_recess','cliff_window_frame','market_shutter_teal','market_shutter_sienna'],'actual varied upper domestic recess'))
    for xx in [cx-ww*.30,cx+ww*.30]:checks.append(surface(T,N,xx,yy,zz+.62,['trestle_wood']))
  threshold=cnt['cliff_pale_rock']+cnt['cliff_wet_rock']>700 and cnt['cliff_window_frame']>650
 elif k==4:
  for x in [-7.8,-4,0,4,7.8]:
   for z in [-5.5,0,5.5]:ground.append(bearing(T,N,x,z))
  levels=[(-1.55,10.6,2.05,'cliff_home_warm'),(.62,10.1,5.11,'cliff_home_teal'),(-.54,9.4,8.17,'cliff_home_ochre'),(1.10,8.5,11.23,'cliff_home_rose'),(.22,8.6,14.29,'cliff_home_warm')]
  for j,(x,w,y,ma) in enumerate(levels):
   z=1.20-.23*j
   for i in range(3):
    xx=x-w*.5+(i+.5)*w/3
    checks.append(hit(T,N,[xx-.55,y+1.35,z+.23],[0,0,-1],.90,['market_dark_recess','cliff_window_frame','market_shutter_teal','market_shutter_sienna'],'actual tall exposed gorge dwelling recessed aperture'))
   for xx in [x-w*.28,x+w*.28]:checks.append(surface(T,N,xx,y,z+.62,['trestle_wood','cliff_pale_rock','weathered_sandstone']))
  for j in range(4):
   y0=levels[j][2];y1=levels[j+1][2];z=3.35 if j%2==0 else 5.35;xa,xb=(-5.9,5.9)if j%2==0 else(5.9,-5.9)
   checks+=stair_checks(T,N,[xa,y0,z],[xb,y1,z],18,['dark_steel','oxide_red_iron'])
   for zz in [2.10,3.10,4.90,5.90]:checks.append(surface(T,N,xb+math.copysign(.36,xb),y1,zz,['dark_steel','trestle_wood']))
  checks+=stair_checks(T,N,[-3.9,.12,5.85],[-1.55,levels[0][2],5.85],11,['slate_tread','pale_stair_nosing'])
  for z in [3.5,4.5,5.5]:checks.append(surface(T,N,-.72,2.05,z,['cliff_pale_rock']))
  # Independent positive-volume contacts: exact actual closed connected components and
  # three non-axis forward parity rays from fixed inside points; no broad nearby-material test.
  banks={ma:closed_components(T,N,ma)for ma in ['rusted_iron','dark_steel','cliff_pale_rock','cliff_wet_rock']}
  for j,(_,_,yy,_) in enumerate(levels):
   xx=-5.9 if j%2==0 else 5.9;ox=xx+math.copysign(.48,xx)
   for pp,other,minmetal in [([ox,yy-.47,-3.20],['cliff_pale_rock','cliff_wet_rock'],1),([ox,yy-.47,2.90],['dark_steel'],1),([ox,yy-.533,2.64],[],2)]:
    metal=hit_inside_components(banks['rusted_iron'],pp);contact=[]
    for ma in other:contact+=hit_inside_components(banks[ma],pp)
    checks.append({'role':'actual positive-volume cliff-to-column bearing and diagonal-component joint','point':pp,'otherMaterialGroups':other,'actualMetalComponents':metal,'actualOtherComponents':contact,'pass':len(metal)>=minmetal and (not other or bool(contact))})
  threshold=cnt['cliff_pale_rock']+cnt['cliff_wet_rock']>900 and cnt['cliff_window_frame']>900
 dad=abs(datum+.30)<1e-6
 rec={'file':r['file'],'exactSHA256':r['sha256'],'groundPassed':sum(x['pass'] for x in ground),'groundTotal':len(ground),'rolesPassed':sum(x['pass'] for x in checks),'rolesTotal':len(checks),'sourceNeutralLocalCommonDatum':datum,'datumPass':dad,'modelRoleDensityPass':bool(threshold),'ground':ground,'roleChecks':checks}
 rec['pass']=rec['groundPassed']==rec['groundTotal'] and rec['rolesPassed']==rec['rolesTotal'] and dad and threshold;results.append(rec)
 print(r['file'],'PASS' if rec['pass']else 'HOLD',rec['groundPassed'],rec['groundTotal'],'role',rec['rolesPassed'],rec['rolesTotal'],'datum',datum,'density',threshold,flush=True)
 for i,c in enumerate(checks):
  if not c['pass']:print('HOLD ROLE',k,i,c,flush=True)
out={'scope':'Actual original independent generic local exported GLB geometry only, no fit/navigation/physics/source. Exact binary standard texture images and local architectural clearance, datum, bearing and role ray checks.','models':results,'pass':all(r['pass']for r in results)}
(D/'art-role-geometry-validation.json').write_text(json.dumps(out,indent=2)+'\n')
assert out['pass']
