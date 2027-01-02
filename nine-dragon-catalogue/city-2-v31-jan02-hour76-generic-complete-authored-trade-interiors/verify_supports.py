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
 if name.startswith('complete-occupied'):
  for x,z,a in [(-1.71,-.43,90),(-.99,-1.42,0)]:
   for sx in [-1,1]:
    for zz in [-.18,.17]:
     xx,zz0=rot(x,z,a,sx*.64,zz);foot('individual anchored stock rail pad','old_iron',xx,zz0,.008)
  mount('ceiling cord','old_iron','warm_lime',[.35,2.703,.1]);mount('secondary ceiling cord','old_iron','warm_lime',[-.77,2.703,-1.26])
  mount('rear cloth bolt shelf wall strip','dark_walnut','warm_lime',[0,1.989,-1.708])
  for i in range(5):mount('tailoring paper pattern metal wall pin','brass','warm_lime',[2.004,1.84,-.55+i*.25])
  mount('tear-off calendar metal wall pin','brass','warm_lime',[-2.004,1.802,.58])
  for sx in [-1,1]:mount('window curtain rod anchored at upper wall','brass','warm_lime',[1.13+sx*(.45+.062),2.142,1.709])
 elif name.startswith('complete-traditional'):
  chest('four under-chest timber feet and lid',-1.73,.65,.77,.45,.78,90)
  for y in [1.50,1.89]:mount('rear loaded medicine shelf wall strip','dark_walnut','aged_celadon',[1.2,y+.008,-1.808])
  mount('rear scroll wall pin','brass','aged_celadon',[-1.19,2.22,-1.819])
  mount('ceiling cord','old_iron','aged_celadon',[1.17,2.903,-.30]);mount('secondary ceiling cord','old_iron','aged_celadon',[-.6,2.903,1.20])
  for sx in [-1,1]:mount('window curtain rod anchored at upper wall','brass','aged_celadon',[1.25+sx*(.45+.062),2.142,1.809])
 elif name.startswith('complete-private'):
  for x,z,w,d,h,a in [(-1.70,-1.51,.75,.44,.77,0),(-.86,-1.51,.76,.44,.88,0),(1.75,-.70,.78,.45,.79,-90)]:chest('individual tea sample chest timber foot and lid',x,z,w,d,h,a)
  foot('brass urn integral floor pedestal','brass',1.35,-1.48,.018)
  for y in [1.55,1.91]:mount('rear cup and specimen jar shelf wall strip','dark_walnut','warm_lime',[.55,y+.008,-1.808])
  mount('wall scroll metal pin','brass','warm_lime',[-2.117,2.27,.50])
  mount('ceiling cord','old_iron','warm_lime',[.04,2.703,-.34]);mount('secondary ceiling cord','old_iron','warm_lime',[1.12,2.703,1.10])
  for sx in [-1,1]:mount('window curtain rod upper wall fixing','brass','warm_lime',[1.20+sx*(.55+.062),2.192,1.809])
 else:
  for X in [1.31,1.75]:
   for sx in [-1,1]:
    for sz in [-1,1]:foot('steel filing bank separate support pad','old_iron',X+.132*sx,-1.43+.128*sz,.015)
  foot('timber pigeonhole closed plinth','dark_walnut',-1.83,-.1,.01)
  for xx in [-1.58,-.45]:mount('record board rear wood mount','dark_walnut','blue_plaster',[xx,1.65,-1.708])
  mount('clock casing rear wall contact','dark_walnut','blue_plaster',[0,1.75,-1.703])
  mount('ceiling cord','old_iron','blue_plaster',[-1.35,2.803,-1.03])
 records.append(dict(file=name,SHA256=item['sha256'],supportContactTests=len(checks),allPassed=True,checks=checks));print(name,len(checks),'actual support witnesses',flush=True)
(D/'actual-local-support-contact-qa.json').write_text(json.dumps(dict(scope='Actual generic model binary local zero-height floor support rays and positive two-material wall/ceiling contact witnesses. Not source fit or globally nonintersecting manifold.',models=records),indent=2)+'\n')
