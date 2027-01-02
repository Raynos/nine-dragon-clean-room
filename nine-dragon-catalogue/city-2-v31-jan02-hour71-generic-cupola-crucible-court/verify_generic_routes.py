"""Actual emitted generic model triangle ray floor, body clearance checks. No source fit or physical certification."""
from pathlib import Path
import json,struct,hashlib,numpy as np,math
D=Path(__file__).parent;M=json.load(open(D/'manifest.json'))
def load(row):
 raw=(D/'models'/row['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==row['sha256'];n=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+n]);b=raw[n+28:]
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k=v.get('byteOffset',0);return np.frombuffer(b[k:k+v['byteLength']],dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]).reshape(a['count'],-1)
 return np.concatenate([acc(p['attributes']['POSITION'])[acc(p['indices']).reshape(-1,3)]for p in d['meshes'][0]['primitives']]).astype(float)
def ray(t,x,z):
 q=t[:,:, [0,2]];u=q[:,1]-q[:,0];v=q[:,2]-q[:,0];a=np.array([x,z])-q[:,0];den=u[:,0]*v[:,1]-u[:,1]*v[:,0];good=np.abs(den)>1e-9;u=u[good];v=v[good];a=a[good];den=den[good];l=(a[:,0]*v[:,1]-a[:,1]*v[:,0])/den;r=(u[:,0]*a[:,1]-u[:,1]*a[:,0])/den;hit=(l>=-1e-8)&(r>=-1e-8)&(l+r<=1+1e-8);Y=t[good][hit,:,1];l=l[hit];r=r[hit];return Y[:,0]*(1-l-r)+Y[:,1]*l+Y[:,2]*r
def check(t,x,z,floor,low,high):
 y=ray(t,x,z);assert np.any(abs(y-floor)<3e-4),(x,z,floor,y);assert not np.any((y>low)&(y<high)),(x,z,floor,low,high,y)
counts={}
for row in M['models']:
 t=load(row);name=row['file'];n=0
 if name.startswith('twin-metal'):
  for i in range(22):
   z=-9.84+.28*i;y=.20*(i+1)+.1
   for x in np.linspace(-.82,.82,9):check(t,x,z,y,y+.035,y+2.0);n+=1
  deck=0
  for x in np.linspace(-5.7,5.7,29):
   for z in np.linspace(-3.45,-2.10,10):check(t,x,z,4.50,4.54,6.50);deck+=1
  counts[name]={'actualOpenStairTreadAndHeadroomRays':n,'actualServiceDeckFloorAndHeadroomRays':deck,'localSelectedStairHeadroomM':1.965}
 else:
  for side in [-1,1]:
   for i in range(12):
    x=side*(10.03-.26*i);y=.20*(i+1)+.035
    for z in np.linspace(-.5,.74,9):check(t,x,z,y,y+.01,y+2.0);n+=1
  upper=0
  for x in np.arange(-6.93,7.0,.28):
   for z in np.linspace(-.55,.75,7):check(t,x,z,2.4,2.42,4.40);upper+=1
  low=0
  for e in [-1,1]:
   for x in np.linspace(-9.5,9.5,23):
    for z in e*np.linspace(2.45,3.33,4):check(t,x,z,0,.02,2.10);low+=1
  mouths=0
  for x in [-4.25,0,4.25]:
   for a in np.arange(18)*math.tau/18:
    q=x+.91*math.cos(a);z=.15+.91*math.sin(a);y=ray(t,q,z);assert np.any(abs(y-.19)<3e-4)and not np.any((y>1.12)&(y<1.90)),(q,z,y);mouths+=1
  counts[name]={'actualRaisedBridgeEndStairTreadAndHeadroomRays':n,'actualUpperCrossingFloorAndHeadroomRays':upper,'actualLowerSideRoutesFloorAndHeadroomRays':low,'actualOpenRefractoryWellInteriorRays':mouths}
(D/'actual-generic-route-validation.json').write_text(json.dumps({'scope':'Actual emitted generic model triangle-ray local floor, selected clearance and open pit aperture. No source fit, functional engineering or physical collision certification/install.','models':counts},indent=2)+'\n');print(counts)
