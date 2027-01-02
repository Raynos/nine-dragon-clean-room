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
 for a in [-1,1]:
  for b in [-1,1]:
   foot('game table timber leg','dark_walnut',.20+a*.35,-.35+b*.35)
   for x,z in [(.20,-1.35),(.95,-.35),(-.55,-.35)]:foot('individual steel stool leg','old_iron',x+a*.14,z+b*.14)
   X,Z=rot(1.83,-1.0,-90,a*.55,b*.205);foot('drinks bank steel upright','old_iron',X,Z)
 foot('transaction counter continuous plinth','dark_walnut',-1.78,-.80)
 foot('ticket pigeonholes closed plinth','dark_walnut',-1.85,1.10)
 foot('drinks crate base','dark_walnut',1.78,1.30)
 # A front table's dynamic tiles absent; stationary bottle and glass contact actual felt.
 for role,mat,X,Z in [('decorative bottle', 'jade_green_bottle',-.08,-.62),('decorative glass','clear_opaque_glass',.035,-.58)]:
  th=hits(mats[mat],[X,.758,Z],[0,-1,0]);tf=hits(mats['mahjong_dark_felt'],[X,.758,Z],[0,-1,0])
  assert len(th) and len(tf) and abs(th[0]-.014)<2e-4 and abs(tf[0]-.014)<2e-4,(role,th,tf)
  checks.append(dict(kind='real stationary vessel bottom on felt table',role=role,material=mat,footWitness=[X,.758,Z],vesselHit=float(th[0]),feltHit=float(tf[0])))
 for X in [-.55,.95]:mount('back cloth pole physical wall bracket','old_iron','pawn_plaster',[X,2.23,-1.658])
 mount('clock case actual rear wall penetration','dark_walnut','pawn_plaster',[-2.107,1.96,.10])
 mount('extractor case actual wall penetration','old_iron','pawn_plaster',[1.50,2.055,-1.655])
 mount('small wall shrine open cabinet mounted rear plate','pawn_red_lacquer','pawn_plaster',[2.104,1.55,.35])
 for X,Z in [(.20,-.35),(-1.05,.8)]:mount('ceiling pendant lamp cord','old_iron','pawn_plaster',[X,2.503,Z])
 records.append(dict(file=name,SHA256=item['sha256'],supportContactTests=len(checks),allPassed=True,checks=checks));print(name,len(checks),'actual support witnesses',flush=True)
(D/'actual-local-support-contact-qa.json').write_text(json.dumps(dict(scope='Actual generic model binary local zero-height floor support rays and positive two-material wall/ceiling contact witnesses. Not source fit or globally nonintersecting manifold.',models=records),indent=2)+'\n')
