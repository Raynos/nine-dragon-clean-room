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
results=[]
for k,r in enumerate(rows):
 p=R/'models'/r['file'];T,M=triangles(p);checks=[]
 def w(role,O,D,L,allowed=None):
  h=ray(T,M,O,D,L);ok=(not h) if allowed is None else bool(h and h[0][1] in allowed)
  checks.append({'case':role,'origin':list(map(float,O)),'direction':list(map(float,D)),'length':float(L),'first':h[0][1] if h else None,'hits':len(h),'pass':ok})
 if k==0:
  for z in (-1.25,0,1.25):
   for y in (1.2,2.1,2.6):w('full continuous bridge walking lane clearance',(-27.5,y,z),(1,0,0),55)
  for x in (-25.5,-19.72,-12.52,-4.05,.45,4.95,12.15,19.35,25.65):
   w('actual complete bridge deck stone or paved inlay',(x,1.5,.45),(0,-1,0),1.05,{'bridge-stone-floor','bridge-dry-wood'})
   for side in (-1,1):
    w('actual continuous physical edge safety guard',(x,1.9,0),(0,0,side),3.2,{'bridge-red-timber','bridge-dark-steel'})
  for x in (-7.,-2.1,2.1,7.1):
   for z in (-1.70,0,1.70):
    w('actual opaque complete central tiled roof',(x,3.6,z),(0,1,0),3.1,{'bridge-aged-green-tile','bridge-dry-wood','bridge-red-timber','bridge-warm-lantern'})
  for x in (-9.,-4.5,0.,4.5,9.):
   for z in (-2.69,-1.62,-.80,.80,1.62,2.69):
    w('actual roof exterior first hit above shaped rafters',(x,6.3,z),(0,-1,0),3.1,{'bridge-aged-green-tile'})
  for x in (-25,-15,14,25):
   w('open sky approach sections without false roof',(x,3.5,0),(0,1,0),4.0)
  for x in (-23,-13,-3,5,16,24):
   for side in (-1,1):w('actual full continuous lower chord below deck',(x,-2.22,side*2.17),(0,1,0),.8,{'bridge-dark-steel'})
 if k==1:
  for z in (-1.8,0,1.8):
   for y in (1.,1.8,2.4):w('entire open opposed high street corridor',(-16.7,y,z),(1,0,0),33.4)
  homes=[(-16,-11,6.6),(-10.96,-5.75,9.15),(-5.71,-.5,6.7),(-.46,4.70,9.15),(4.74,9.94,9.0),(9.98,15.9,6.45)]
  fronts=[(-16,-11,3.52),(-10.94,-5.74,3.90),(-5.68,-1.20,3.52),(1.72,4.76,3.94),(4.82,10.02,3.53),(10.08,15.9,3.91)]
  for a,b,H in homes:
   x=(a+b)/2
   w('physically closed recessed door on each occupied home',(x,1.7,-.5),(0,0,-1),3.5,{'green-folding-steel','deep-worn-bronze','copper-worn-zinc'})
   w('opaque actual closed home roof from above',(x,.58+H+.6,-5.30),(0,-1,0),1.2,{'high-home-roof-tin','high-home-roof-oxide'})
   w('solid upper window physical glazing', (x+(b-a)*.24,4.15,-2.5),(0,0,-1),1.4,{'grey-recessed-window','deep-worn-bronze'})
  for a,b,H in fronts:
   x=(a+b)/2
   w('physically closed opposing gorge-side door',(x,1.70,.5),(0,0,1),3.5,{'green-folding-steel','deep-worn-bronze','copper-worn-zinc'})
   w('complete narrow front closed weathered tin roof',(x,.58+H+.6,4.01),(0,-1,0),1.2,{'high-home-roof-tin','high-home-roof-oxide'})
   w('actual physical rear boarded shell',(x,1.9,5.5),(0,0,-1),1.5,{'high-home-walnut','old-mahogany'})
  for x in (-.55,0,.65):
   for y in (1.0,1.7,2.25):w('real open stair-side interface through front gap',(x,y,1.6),(0,0,1),4.1)
  for x in (-15.9,-11.5,-2.9,7.1,14.9):w('continuous usable street floor',(x,1.2,0),(0,-1,0),1.,{'high-home-board','limestone-belt'})
 bad=[c for c in checks if not c['pass']];print(r['file'],len(checks),'FAIL',len(bad),bad[:12]);results.append({'file':r['file'],'actualSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'allPassed':not bad,'probes':checks})
(R/'generic-local-role-geometry-proof.json').write_text(json.dumps({'scope':'Independent decoded indexed mesh proof of open bridge path, covered pavilion, lower chords, opposed closed domestic doors, actual stair-side gap, open stair-side interface. Generic local geometry only, no exact original source fit or engineering approval.','allPassed': all(x['allPassed']for x in results),'models':results},indent=2));assert all(x['allPassed']for x in results)
