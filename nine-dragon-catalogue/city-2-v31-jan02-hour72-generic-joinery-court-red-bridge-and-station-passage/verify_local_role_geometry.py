from pathlib import Path
import json,struct,numpy as np,hashlib
R=Path(__file__).parent
rows=json.loads((R/'authoring-receipt.json').read_text())
def triangles(p):
 raw=p.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);B=raw[28+n:]
 def read(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC3':3}[a['type']];d={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
  return np.frombuffer(B,dtype=d,count=a['count']*k,offset=v['byteOffset']+a.get('byteOffset',0)).reshape(-1,k)
 T=[];M=[]
 for p in j['meshes'][0]['primitives']:
  a=p['attributes'];V=read(a['POSITION']);idx=read(p['indices']).reshape(-1,3);T.extend(V[idx]);M.extend([j['materials'][p['material']]['name']]*len(idx))
 return np.asarray(T,float),np.asarray(M)
def ray(T,M,O,D,L):
 O=np.asarray(O,float);D=np.asarray(D,float);D/=np.linalg.norm(D)
 e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];h=np.cross(np.broadcast_to(D,e2.shape),e2);a=(e1*h).sum(1);ok=abs(a)>1e-9;inv=np.zeros(len(a));inv[ok]=1/a[ok];s=O-T[:,0];u=(s*h).sum(1)*inv;q=np.cross(s,e1);v=(q*D).sum(1)*inv;d=(q*e2).sum(1)*inv
 m=ok&(u>=-1e-7)&(v>=-1e-7)&((u+v)<=1+1e-7)&(d>1e-5)&(d<L-1e-5)
 hits=np.flatnonzero(m);hits=hits[np.argsort(d[hits])];return [(float(d[i]),str(M[i]))for i in hits]
import math
R=Path(__file__).parent; results=[]
for k,r in enumerate(rows):
 p=R/'models'/r['file'];T,M=triangles(p);checks=[]
 def witness(role,O,D,L,allowed=None):
  h=ray(T,M,O,D,L);ok=(not h) if allowed is None else bool(h and h[0][1] in allowed)
  checks.append({'case':role,'origin':list(map(float,O)),'direction':list(map(float,D)),'length':L,'first':h[0][1]if h else None,'hits':len(h),'pass':ok})
 if k==0:
  for z in (-.48,0,.48):
   for y in (.72,1.45,2.02):witness('entire opposing open through-route clear',(-6.8,y,z),(1,0,0),13.6)
  for n in range(12):
   t=n*math.pi/6
   if n in (0,6):continue
   for y in (.6,1.22,1.66):
    witness('physical closed radial closet leaf',(0,y,0),(math.cos(t),0,math.sin(t)),5.5,{'jade-joinery-leaf','dark-walnut-joinery','amber-frosted-pane','muted-frosted-pane'})
  for n in range(12):
   t=(n+.5)*math.pi/6
   witness('solid polygonal joinery wall between openings',(0,2.66,0),(math.cos(t),0,math.sin(t)),5.5,{'pale-joinery-panel','dark-walnut-joinery'})
  for x,z in ((1.7,.6),(-2.,1.2),(2.5,-.8),(-.7,-1.8),(0,-3.9)):
   witness('closed opaque ceiling from interior',(x,3.8,z),(0,1,0),1.5,{'dark-walnut-joinery','dark-red-lacquer-timber'})
   witness('actual continuous inner paved floor',(x,.85,z),(0,-1,0),1.1,{'worn-station-granite'})
 if k==1:
  for z in (-1.05,0,1.05):
   for y in (1.10,1.85,2.43):witness('entire bridge open central path',(-20,y,z),(1,0,0),40)
  for x in (-13.3,-12.85,-12.4):
   for y in (1.10,1.55,1.83):witness('actual missing side rail at landing interface',(x,y,-.6),(0,0,-1),3.2)
  for x in (-17,-8,0,8,17):
   for side in (-1,1):
    witness('continuous neighbouring handrail outside side opening',(x,1.84,0),(0,0,side),2.7,{'lacquer-red-timber','dark-red-lacquer-timber'})
  for x in (-16.65,-11.89,16.65):
   witness('complete real transverse timber portal overhead',(x,3.40,0),(0,1,0),1.2,{'lacquer-red-timber','dark-red-lacquer-timber','dark-bronze','amber-paper-opaque'})
  for x in (-18,-9,0,9,18):
   witness('actual solid runway decking',(x,1.4,0),(0,-1,0),1.3,{'warm-oiled-oak','old-mahogany'})
  for x in (-14,-5.5,5.5,14):
   witness('true open sky between overhead portal frames',(x,3.1,0),(0,1,0),2.6)
 if k==2:
  z1=3.6;z2=11.6;z3=15.8;floor=.38+3.15
  for x in (-2.,0,2.):
   for z in (-14,-7,2.8):
    witness('real lower corridor floor',(x,1.3,z),(0,-1,0),1.6,{'worn-station-granite'})
    witness('lower corridor clear headroom',(x,1.0,z),(0,1,0),2.6)
   for i in range(16):
    z=z1+(i+.5)*(z2-z1)/16;top=.38+3.15*(i+1)/16
    witness('each physically distinct rising stair tread',(x,top+.83,z),(0,-1,0),1.3,{'worn-station-granite','ochre-station-brass'})
    if x==0:witness('actual stepped-route clear overhead clearance',(x,top+.90,z),(0,1,0),2.2)
  for y in (4.2,5.2,6.1):
   witness('clear upper longitudinal approach into turning room',(0,y,12.0),(0,0,1),6.9)
   witness('real orthogonal side exit open across chamber',(0,y,19.66),(1,0,0),10.0)
  for z in (-12.,0.,7.2,13.6,19.6):
   y=.38+(0 if z<=z1 else 3.15 if z>=z2 else 3.15*(z-z1)/(z2-z1))
   witness('actual continuous closed corridor or chamber roof',(0,y+3.8,z),(0,1,0),1.6,{'damp-mineral-bearing','warm-sandstone-memorial','amber-paper-opaque','ochre-station-brass'})
 bad=[c for c in checks if not c['pass']]
 print(r['file'],len(checks),'FAIL',len(bad),bad[:12]);results.append({'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent exact decoded indexed triangle local ray probes of true generic opposing throughways, closed closet leaf/walls, complete roof, bridge fixed interrupted side rail and open-sky portals, entire stair grade and turning room side exit. No original source fit, game collision, dynamic leaves, gameplay or engineering approval.','allPassed':all(x['allPassed']for x in results),'models':results},indent=2));assert all(x['allPassed']for x in results)
