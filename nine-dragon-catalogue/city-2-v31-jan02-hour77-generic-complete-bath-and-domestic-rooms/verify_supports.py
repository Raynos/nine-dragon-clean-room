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
 def rear_mount(role,a,b,p):
  # Use outward normal here to avoid parity ambiguity across adjacent opaque shell box seams.
  A=len(hits(mats[a],p,[0,0,-1]))%2==1;B=len(hits(mats[b],p,[0,0,-1]))%2==1
  assert A and B,(item['file'],role,a,b,p,A,B)
  checks.append(dict(kind='positive material overlap along rear wall normal',role=role,materials=[a,b],localWitness=p))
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
 if name.startswith('complete-traditional-coopered'):
  foot('open stave bath solid base','bath_wet_wood',1.58,-.65)
  foot('coopered vat solid base','bath_wet_wood',-1.65,-1.15)
  for xx in [-.99,-.41]:foot('stone wash trough foot','weathered_stone',xx,-1.34)
  for a in [-1,1]:
   X,Z=rot(-1.93,.55,90,a*.60,0);foot('stone bench pillar foot','weathered_stone',X,Z)
  for a in [-1,1]:
   for b in [-1,1]:
    X,Z=rot(1.93,.93,-90,a*.60,b*.20);foot('rail wide steel floor pad','old_iron',X,Z)
    foot('bamboo stool solid leg','honey_timber',.8+a*.14,-1.05+b*.14)
  foot('zinc wash pail bottom','steel_glass',.8,-.45)
  mount('long mirror wall casing','old_iron','bath_wall',[-2.204,1.3,-.3])
  mount('round clock wood case','dark_walnut','bath_wall',[-.70,1.98,-1.656])
  mount('shelf wall mounting strip','dark_walnut','bath_wall',[-1.55,1.51,-1.65-.008])
  for X in [.51,1.99]:mount('towel rail rear wall bracket','old_iron','bath_wall',[X,2.40,-1.658])
  mount('ceiling lamp cord','old_iron','bath_wall',[-.50,2.603,.20])
 else:
  for x in [-.88,.88]:
   for z in [-.5,.5]:
    X,Z=rot(1.58,-.63,90,x,z);foot('brass bed foot','aged_brass',X,Z)
  for x in [-.41,.41]:
   X,Z=rot(-1.90,-1.05,90,x,0);foot('mirrored wardrobe timber feet','dark_walnut',X,Z)
  foot('clay cooker solid plinth','weathered_stone',-1.90,.15)
  for a in [-1,1]:
   for b in [-1,1]:
    foot('household table leg','dark_walnut',.45+a*.385,-.30+b*.385)
    X,Z=rot(1.78,1.15,-90,a*.335,b*.175);foot('television stand leg','honey_timber',X,Z)
    foot('household timber stool leg','honey_timber',-.35+a*.14,-.85+b*.14)
  for x in [-1.72,-1.28,.63,1.07]:rear_mount('rear window curtain upper rail wall fixing','old_iron','tea_house_wall',[x,2.36,-1.608])
  rear_mount('window frame fixed timber jamb','honey_timber','tea_house_wall',[-1.374,2.0,-1.608])
  mount('wall calendar backing','dark_walnut','tea_house_wall',[-2.205,1.6,.95])
  for X,Z in [(.47,.56),(-1.18,-.36)]:mount('ceiling lamp cord','old_iron','tea_house_wall',[X,2.603,Z])
 records.append(dict(file=name,SHA256=item['sha256'],supportContactTests=len(checks),allPassed=True,checks=checks));print(name,len(checks),'actual support witnesses',flush=True)
(D/'actual-local-support-contact-qa.json').write_text(json.dumps(dict(scope='Actual generic model binary local zero-height floor support rays and positive two-material wall/ceiling contact witnesses. Not source fit or globally nonintersecting manifold.',models=records),indent=2)+'\n')
