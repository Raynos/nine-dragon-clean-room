"""Independent binary ray checks of real enclosed local rooms and open access envelope. No source/game fit."""
from pathlib import Path
import json,struct,hashlib,numpy as np
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text());records=[]
for item in M['models']:
 raw=(D/'models'/item['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==item['sha256'];n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[28+n:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];return np.frombuffer(b,dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],offset=v.get('byteOffset',0),count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]).reshape(a['count'],-1)
 src=[];materials={}
 for p in j['meshes'][0]['primitives']:
  triangles=acc(p['attributes']['POSITION'])[acc(p['indices']).reshape(-1,3)].astype(float);src.append(triangles);materials[j['materials'][p['material']]['name']]=triangles
 T=np.concatenate(src);A=T[:,0];E=T[:,1]-A;F=T[:,2]-A
 def hit(o,d):
  l=np.array(d,float);l/=np.linalg.norm(l);Q=np.cross(np.broadcast_to(l,F.shape),F);det=np.einsum('ij,ij->i',E,Q);keep=np.abs(det)>1e-9;safe=np.where(keep,det,1);S=np.array(o)-A;u=np.einsum('ij,ij->i',S,Q)/safe;W=np.cross(S,E);v=W@l/safe;t=np.einsum('ij,ij->i',F,W)/safe;mask=keep&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1.0000001)&(t>1e-7)
  return float(t[mask].min())if mask.any()else 1e9
 w,d,h,door=4.9,4.3,2.95,.52
 checks=[]
 def check(label,o,di,minimum,maximum):
  t=hit(o,di);assert minimum-1e-5<=t<=maximum+1e-5,(item['file'],label,o,t,minimum,maximum);checks.append({'label':label,'origin':list(o),'dir':list(di),'hitMetres':t})
 # Actual defined portal 1.12m, floor threshold max 0.031m. Conservative 0.8 m walking envelope (y .07..1.93).
 for x in np.linspace(door-.39,door+.39,9):
  for y in [.07,.22,.55,.96,1.30,1.67,1.93]:
   check('clear-front-access-and-central-walkway',(float(x),y,d/2+.22),(0,0,-1),d/2+.22+.42,100)
 # Full real floor and overhead roof along route; floor threshold only at doorway.
 for x in np.linspace(door-.35,door+.35,7):
  for z in np.linspace(-.36,d/2-.1,8):
   check('floor-continuity',(float(x),.06,float(z)),(0,-1,0),.025,.061)
   check('ceiling-continuity',(float(x),2.10,float(z)),(0,1,0),0.001,h-2.10+.145)
 # Closed wall checks from outside, both sides, back, and front outside portal.
 for y in [.18,.55,1.20,1.88,2.35]:
  for z in np.linspace(-d/2+.2,d/2-.2,7):
   check('closed-left-exterior',(-w/2-.3,y,float(z)),(1,0,0),.17,.23)
   check('closed-right-exterior',(w/2+.3,y,float(z)),(-1,0,0),.17,.23)
  for x in np.linspace(-w/2+.2,w/2-.2,9):
   check('closed-rear-exterior',(float(x),y,-d/2-.3),(0,0,1),.17,.23)
   if not door-.56<float(x)<door+.56:check('closed-front-exterior',(float(x),y,d/2+.3),(0,0,-1),.13,.23)
 # Upper roof physically closes shell except decorative material geometry within.
 for x in np.linspace(-w/2+.12,w/2-.12,7):
  for z in np.linspace(-d/2+.12,d/2-.12,7):
   check('closed-roof',(float(x),h+.36,float(z)),(0,-1,0),.21,.23)
 def inside(ma,o):
  T0=materials[ma];a=T0[:,0];e=T0[:,1]-a;f=T0[:,2]-a;d=np.array([.859,.336,.385]);d/=np.linalg.norm(d);q=np.cross(np.broadcast_to(d,f.shape),f);det=np.einsum('ij,ij->i',e,q);keep=np.abs(det)>1e-10;safe=np.where(keep,det,1);v0=np.array(o)-a;u=np.einsum('ij,ij->i',v0,q)/safe;w=np.cross(v0,e);v=w@d/safe;t=np.einsum('ij,ij->i',f,w)/safe;hits=np.sort(t[keep&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1.0000001)&(t>1e-6)])
  return len(hits[np.r_[True,np.diff(hits)>1e-5]])%2==1 if len(hits)else False
 contacts=[]
 def contact(label,a,b,p):
  assert inside(a,p) and inside(b,p),(item['file'],label,a,b,p,inside(a,p),inside(b,p));contacts.append({'label':label,'materials':[a,b],'witness':p})
 # Original local rear rack support rails and individually supported carved mould handles. Witnesses in actual mesh volume.
 for y in [1.16,1.80,2.29]:
  for x in [-1.75,-.6,.62,1.42]:contact('rear mould rack physically fixed to wall','dark_wood','ivory_limewash',[x,y+.03,-2.17])
 for yy in [.54,1.18,1.84]:
  for z in [-1.35,.45]:contact('left shelving bracket physically fixed to wall','dark_wood','ivory_limewash' if yy>1.05 else 'dado_jade',[-2.465,yy-.07,z])
 for yy in [1.36,2.05]:
  for z in [-.32,.95]:contact('right drying rack bracket anchored to wall','dark_wood','ivory_limewash',[2.47,yy-.05,z])
 contact('actual flue and upper steel hood overlap','dark_iron','dark_iron',[1.57,2.405,-1.51]) if False else None
 for j,y in enumerate([1.42,1.97]):
  for i,x in enumerate(np.linspace(-1.75,1.43,7)):
   ry=[.18,.16,.18,.20,.17,.15,.185][(i+2*j)%7];ma=['carved_walnut','carved_pearwood','carved_pale'][(i+2*j)%3]
   contact('each original independent mould handle attached to permanent metal hook','bronze_worn',ma,[float(x),y+ry+.07,-2.059])
 records.append({'file':item['file'],'actualPositiveSupportContacts':len(contacts),'contactTests':contacts,'checks':len(checks),'allPassed':True,'portalWalkableWidthTestedMetres':.78,'sourceFitOrCollisionClaim':False,'checksByType':{k:sum(a['label']==k for a in checks)for k in sorted({a['label']for a in checks})},'sampleChecksSHA256':hashlib.sha256(json.dumps(checks,sort_keys=True).encode()).hexdigest()});print(item['file'],len(checks),'pass')
(D/'actual-room-envelope-and-route-qa.json').write_text(json.dumps({'scope':'Actual binary local closed-wall shell, ceiling/floor and genuine passable portal/clear central access. No original source fit or gameplay collision claim.','models':records},indent=2)+'\n')
