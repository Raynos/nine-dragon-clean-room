"""Independent actual binary material-level positive mount witnesses and floor-contact rays.
Local generic model support only; never a global manifold/source fit assertion."""
from pathlib import Path
import json,struct,hashlib,math,numpy as np
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text());records=[]
for item in M['models']:
 raw=(D/'models'/item['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==item['sha256'];n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[28+n:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];return np.frombuffer(b,dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],offset=v.get('byteOffset',0),count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]).reshape(a['count'],-1)
 mats={j['materials'][p['material']]['name']:acc(p['attributes']['POSITION'])[acc(p['indices']).reshape(-1,3)].astype(float) for p in j['meshes'][0]['primitives']}
 alltris=np.concatenate(list(mats.values()));allmat=np.concatenate([np.repeat(k,len(a))for k,a in mats.items()])
 def hits(T,o,d):
  l=np.asarray(d,float);l/=np.linalg.norm(l);A=T[:,0];E=T[:,1]-A;F=T[:,2]-A;Q=np.cross(np.broadcast_to(l,F.shape),F);de=np.einsum('ij,ij->i',E,Q);safe=np.where(np.abs(de)>1e-10,de,1);S=np.asarray(o)-A;u=np.einsum('ij,ij->i',S,Q)/safe;W=np.cross(S,E);v=W@l/safe;t=np.einsum('ij,ij->i',F,W)/safe
  a=np.sort(t[(np.abs(de)>1e-10)&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7)&(t>1e-6)])
  return a[np.r_[True,np.diff(a)>1e-5]]if len(a)else a
 def inside(mat,p):return len(hits(mats[mat],p,[.714,.327,-.619]))%2==1
 checks=[]
 def mount(role,a,b,p):
  A=inside(a,p);B=inside(b,p);assert A and B,(item['file'],role,a,b,p,A,B);checks.append(dict(kind='positive material overlap at mount',role=role,materials=[a,b],localWitness=p))
 def foot(role,mat,x,z,y=.015):
  # Exact support underside material hit y=0, and actual floor patch under its footprint.
  hits0=hits(mats[mat],[x,y,z],[0,-1,0]);assert len(hits0) and np.min(abs(hits0-y))<1.5e-4,(item['file'],role,mat,x,z,y,hits0[:3])
  floor_mats=[mats[k]for k in ('old_floor_gap','old_floor_pine','old_floor_pine_dark','aged_green_mosaic','old_company_checker')if k in mats];t=hits(np.concatenate(floor_mats),[x,.015,z],[0,-1,0]);assert len(t) and .0146<=t[0]<=.0191,(item['file'],role,t[:3]);checks.append(dict(kind='zero-height support underside and physical floor ray',role=role,mat=mat,footWitness=[x,y,z],floorHit=float(t[0]),supportHit=float(hits0[np.argmin(abs(hits0-y))])))
 def rot(x,z,angle,px,pz):
  a=angle*math.pi/180;c,s=math.cos(a),math.sin(a);return x+c*px+s*pz,z-s*px+c*pz
 def chest(role,x,z,w,d,h,ang=0):
  for a in [-1,1]:
   for b in [-1,1]:
    xx,zz=rot(x,z,ang,a*w*.31,b*d*.29);foot(role,'dark_walnut',xx,zz,.015)
  # Actual topmost rays through rendered binary lid surface, retaining raw hit multiplicity.
  # Candidate is never accepted if overlapping body/cap coplanar faces tie at the visible top.
  A=alltris[:,0];E=alltris[:,1]-A;F=alltris[:,2]-A;l=np.array([0,-1.,0]);Q=np.cross(np.broadcast_to(l,F.shape),F);de=np.einsum('ij,ij->i',E,Q);safe=np.where(abs(de)>1e-10,de,1);test=[]
  for ii,a in enumerate(np.linspace(-.39,.39,7)):
   for jj,b in enumerate(np.linspace(-.37,.37,5)):
    xx,zz=rot(x,z,ang,(a+.0011*(jj+1))*w,(b+.0017*(ii+1))*d);o=np.array([xx,h+.07,zz]);S=o-A;u=np.einsum('ij,ij->i',S,Q)/safe;W=np.cross(S,E);v=W@l/safe;t=np.einsum('ij,ij->i',F,W)/safe
    ok=(abs(de)>1e-10)&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(t>1e-6)
    assert ok.any();tm=t[ok].min();mask=ok&(abs(t-tm)<1e-6)
    assert abs(tm-.07)<1e-5 and mask.sum()==1 and allmat[mask][0]=='dark_walnut',(item['file'],role,xx,zz,tm,mask.sum(),allmat[mask])
    test.append([float(xx),float(zz),float(tm)])
  checks.append(dict(kind='actual topmost visible lid no coincident surface',role=role,probes=len(test),allSingleMaterialTriangle=True,witnessSHA256=hashlib.sha256(json.dumps(test).encode()).hexdigest()))
 name=item['file']
 if name.startswith('complete-old-gym'):
  for xx in [-2.0,-1.30]:foot('steel locker plinth','old_iron',xx,-1.45)
  for sx in [-1,1]:
   for sz in [-1,1]:
    xx,zz=rot(-1.93,.3,90,sx*.62,sz*.17);foot('training bench feet','dark_walnut',xx,zz)
    xx,zz=rot(1.93,.95,-90,sx*.55,sz*.21);foot('bottle rack steel feet','old_iron',xx,zz,.015)
  foot('zinc pail solid foot','steel_glass',1.85,-1.35)
  for a in [-1,1]:
   for b in [-1,1]:foot('gym steel stool formed leg','old_iron',1.8+a*.14,-.5+b*.14)
  mount('wall mirror casing','old_iron','hospital_green',[2.201,1.00,-.39]);mount('wall extractor fan case','old_iron','wall_gym_upper',[1.75,2.03,-1.706])
  for xx in [-.475,1.175]:mount('wall clothing rail bracket','old_iron','wall_gym_upper',[xx,2.21,-1.708])
  for xx in [-.646,.446]:mount('ceiling tube suspension','old_iron','wall_gym_upper',[xx,2.606,.35])
 elif name.startswith('complete-old-neighborhood'):
  for xx in [-1.3715,-.4285]:foot('clinic cupboard plinth','dark_walnut',xx,-1.33)
  for sx in [-1,1]:
   for sz in [-1,1]:
    xx,zz=rot(1.58,-.58,90,sx*.86,sz*.49);foot('iron cot rail foot','old_iron',xx,zz)
    xx,zz=rot(-1.92,.50,90,sx*.62,sz*.17);foot('waiting bench solid foot','dark_walnut',xx,zz)
  for dx in [-.29,.29]:
   xx,zz=rot(1.93,.99,-90,dx,0);foot('stone wash trough plinth','weathered_stone',xx,zz)
  for i in range(3):
   a=i*2*math.pi/3;foot('enamel basin tripod footing','old_iron',-1.9+.195*math.cos(a),-1.26+.195*math.sin(a))
  for xx in [1.58]:mount('medicine shelf back mounting strip','dark_walnut','wall_clinic_upper',[xx,1.575,-1.559])
  for xx in [-.783,.183]:mount('tube to ceiling suspension','old_iron','wall_clinic_upper',[xx,2.566,0])
  for xx in [-.695,.695]:
   X,Z=rot(.93,-.58,90,xx,0);foot('privacy rail support foot','old_iron',X,Z)
 elif name.startswith('complete-period'):
  for a in [-1,1]:
   for b in [-1,1]:foot('timber service workbench leg','dark_walnut',.8+a*(.8-.065),-.6+b*(.35-.065))
  for a in [-1,1]:
   for b in [-1,1]:foot('iron storage shelf leg','old_iron',-1.55+a*.40,-1.33+b*.18)
  foot('radio cabinet steel plinth','old_iron',-1.83,-.20)
  foot('carton stack supporting timber plinth','dark_walnut',-1.83,1.10)
  for dx in [-.24,.24]:
   xx,zz=rot(1.73,.80,-90,dx,0);foot('winding reel flat foot','old_iron',xx,zz)
  for a in [-1,1]:
   for b in [-1,1]:foot('service stool grounded leg','honey_timber',-.95+a*.14,-.35+b*.14)
  mount('switchboard fixed wall plate','dark_walnut','wall_repair_upper',[.80,1.52,-1.562])
  mount('telephone wall casing','radio_bakelite','wall_repair_upper',[-2.108,1.48,.55])
  for xx in [-.483,.483]:mount('tube support brackets','old_iron','wall_repair_upper',[xx,2.506,.14])
 else:
  foot('red lacquer altar plinth','dark_oxide',0,-1.34)
  for a in [-1,1]:
   for b in [-1,1]:foot('altar table timber leg','dark_walnut',a*.435,-.87+b*.16)
  for a in [-1,1]:
   X,Z=rot(-1.63,.25,90,a*.47,0);foot('stone sitting bench plinth','weathered_stone',X,Z)
  foot('earth-stone carved slab plinth','weathered_stone',1.64,.60)
  foot('glazed plant pot floor witness','enameled_jade',1.65,-1.30)
  mount('right wall altar candle shelf','dark_oxide','wall_shrine_upper',[1.905,1.082,-.40]);mount('left wall picture frame','dark_walnut','wall_shrine_upper',[-1.903,1.28,-.75])
  for X,Z in [(-.49,-.46),(.71,.76)]:mount('anchored ceiling lamp cord','old_iron','wall_shrine_upper',[X,2.603,Z])
 records.append(dict(file=name,SHA256=item['sha256'],supportContactTests=len(checks),allPassed=True,checks=checks));print(name,len(checks),'actual support witnesses',flush=True)
(D/'actual-local-support-contact-qa.json').write_text(json.dumps(dict(scope='Actual generic model binary local zero-height floor support rays and positive two-material wall/ceiling contact witnesses. Not source fit or globally nonintersecting manifold.',models=records),indent=2)+'\n')
