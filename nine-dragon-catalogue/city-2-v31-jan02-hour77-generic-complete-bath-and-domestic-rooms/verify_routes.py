"""Read actual final GLB binary, not generator mesh, for clear portals, route, window slots, enclosure.
Generic local proof only; no source runtime collision or source-placement claim."""
from pathlib import Path
import json,struct,hashlib,numpy as np
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text());C=json.loads((D/'local-room-contracts.json').read_text());records=[]
for item in M['models']:
 raw=(D/'models'/item['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==item['sha256'];n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[28+n:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];return np.frombuffer(b,dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],offset=v.get('byteOffset',0),count=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]).reshape(a['count'],-1)
 T=np.concatenate([acc(p['attributes']['POSITION'])[acc(p['indices']).reshape(-1,3)].astype(float) for p in j['meshes'][0]['primitives']])
 A=T[:,0];E=T[:,1]-A;F=T[:,2]-A
 def hit(o,d):
  l=np.array(d,float);l/=np.linalg.norm(l);Q=np.cross(np.broadcast_to(l,F.shape),F);det=np.einsum('ij,ij->i',E,Q);keep=np.abs(det)>1e-9;safe=np.where(keep,det,1);S=np.array(o)-A;u=np.einsum('ij,ij->i',S,Q)/safe;W=np.cross(S,E);v=W@l/safe;t=np.einsum('ij,ij->i',F,W)/safe;mask=keep&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1.0000001)&(t>1e-7)
  return float(t[mask].min())if mask.any()else 1e9
 c=C[Path(item['file']).stem];w,d,h=c['size'];end=c['centralRouteEndZ'];checks=[];window=c['window']
 def check(label,o,di,minimum,maximum):
  t=hit(o,di);assert minimum-1e-5<=t<=maximum+1e-5,(item['file'],label,o,t,minimum,maximum);checks.append({'label':label,'origin':list(o),'dir':list(di),'hitMetres':t})
 # True physical doorway, 0.78m conservative width and first-hits beyond the clear route.
 for x in np.linspace(-.39,.39,9):
  for y in [.08,.22,.55,.96,1.30,1.67,1.92]:
   check('clear-front-access-and-walkway',(float(x),y,d/2+.22),(0,0,-1),d/2+.22-end,1e9)
 for x in np.linspace(-.34,.34,7):
  for z in np.linspace(max(.4,end+.13),d/2-.12,6):
   check('floor-continuity',(float(x),.09,float(z)),(0,-1,0),.07,.10)
   check('ceiling-continuity',(float(x),2.05,float(z)),(0,1,0),.001,h-2.05+.145)
 # Actual outside rays to solid side and rear/front walls. Center portal/window openings intentionally skipped.
 for y in [.21,.54,1.19,1.85,2.34]:
  for z in np.linspace(-d/2+.20,d/2-.20,7):
   check('closed-left-exterior',(-w/2-.31,y,float(z)),(1,0,0),.185,.195)
   check('closed-right-exterior',(w/2+.31,y,float(z)),(-1,0,0),.185,.195)
  for x in np.linspace(-w/2+.20,w/2-.20,11):
   if window:
    wx,ww,y0,y1=window;rearOpen=wx-ww/2-.07<float(x)<wx+ww/2+.07 and y0-.06<y<y1+.08
   else:rearOpen=False
   if not rearOpen:check('closed-rear-exterior',(float(x),y,-d/2-.31),(0,0,1),.185,.195)
   if -.55<float(x)<.55 and y<2.19:continue
   check('closed-front-exterior',(float(x),y,d/2+.31),(0,0,-1),.185,.195)
 for x in np.linspace(-w/2+.15,w/2-.15,7):
  for z in np.linspace(-d/2+.15,d/2-.15,7):
   check('closed-roof',(float(x),h+.36,float(z)),(0,-1,0),.239,.241)
 if window:
  wx,ww,y0,y1=window
  # Actual left/right glass-opening slots: front wall is physically absent beyond frame.
  # Test ray first-hit certainly behind the exterior face and jambs, even if furniture sits inside.
  for i in [-1,1]:
   for x in np.linspace(wx+i*.12,wx+i*(ww/2-.11),5):
    for y in [y0+.13,y0+.29,y0+.52,y0+.90,y0+1.05,y1-.12]:
     # Exclude genuine crossbar, and locally authored curtain edges outside opening.
     check('independent-open-rear-window-slot',(float(x),float(y),-d/2-.23),(0,0,1),.255,1e9)
 bounds=[T.reshape(-1,3).min(0).tolist(),T.reshape(-1,3).max(0).tolist()]
 # No full-room candidate overrun beyond conservative physical local exterior envelope.
 assert bounds[0][0]>=-w/2-.121 and bounds[1][0]<=w/2+.121,(item['file'],bounds)
 assert bounds[0][2]>=-d/2-.121 and bounds[1][2]<=d/2+.121,(item['file'],bounds)
 assert bounds[0][1]>=-.101 and bounds[1][1]<=h+.121,(item['file'],bounds)
 records.append({'file':item['file'],'actualLocalBounds':bounds,'checks':len(checks),'allPassed':True,'portalWalkableWidthTestedMetres':.78,'routeEndZ':end,'sourceFitOrCollisionClaim':False,'checksByType':{k:sum(a['label']==k for a in checks)for k in sorted({a['label']for a in checks})},'sampleChecksSHA256':hashlib.sha256(json.dumps(checks,sort_keys=True).encode()).hexdigest()});print(item['file'],len(checks),'pass',flush=True)
(D/'actual-room-envelope-and-route-qa.json').write_text(json.dumps({'scope':'Actual binary local shell, floor, ceiling and genuine access/window openings. Local static model only; source placement and gameplay collision not claimed.','models':records},indent=2)+'\n')
