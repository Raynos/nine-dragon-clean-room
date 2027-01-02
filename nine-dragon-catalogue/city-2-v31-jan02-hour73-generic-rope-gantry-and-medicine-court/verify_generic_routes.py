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
 t=load(row); name=row['file']
 if name.startswith('long-'):
  n=0
  for x in np.linspace(-2.9,2.9,17):
   for z in np.linspace(-15.7,15.7,51):
    yy=ray(t,float(x),float(z));assert ((abs(yy)<.0003)|(abs(yy+.18)<.0003)).any(),(x,z,yy);assert not ((yy>.10)&(yy<3.1)).any(),(x,z,yy);n+=1
  counts[name]={'centralOpenDeckFloorAndHeadroomRays':n}
 else:
  n=stairs=openings=0
  for x in np.linspace(-3.1,3.1,17):
   for z in np.linspace(-2.7,9,29):
    yy=ray(t,float(x),float(z));assert ((abs(yy)<.0003)|(abs(yy-.025)<.0003)).any();assert not ((yy>.09)&(yy<2.5)).any();n+=1
  for k in range(12):
   for x in [-4.8,-4.4,4.4,4.8]:
    yy=ray(t,x,8.5-k*.42);assert (abs(yy-(k+1)*.21)<.0003).any();stairs+=1
  tz=t[:,:, [0,2,1]]
  for x in np.linspace(-1.35,1.35,9):
   for y in [.4,.9,1.5,2.1,2.6]:
    zz=ray(tz,float(x),y);assert (abs(zz+8.42)<.001).any();assert not ((zz>-7.9)&(zz<-2.7)).any();openings+=1
  counts[name]={'courtFloorAndClearanceRays':n,'physicalStepHeightRays':stairs,'actualRecessedDoorwayRays':openings}
(D/'actual-generic-route-validation.json').write_text(json.dumps({'scope':'Actual GLB selected scenic local floor, clearance, physical stair and doorway triangles; no source fit or physical certification.','models':counts},indent=2)+'\n');print(counts)
