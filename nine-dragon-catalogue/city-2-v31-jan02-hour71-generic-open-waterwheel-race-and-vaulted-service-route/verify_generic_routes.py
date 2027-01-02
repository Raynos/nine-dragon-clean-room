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
 if name.startswith('paired-open'):
  for x in np.linspace(4.70,5.45,9):
   for z in np.linspace(-8.15,8.15,31):
    y=ray(t,x,z);assert np.any(abs(y-1.52)<3e-4);assert not np.any((y>1.57)&(y<3.50)),(x,z,y);n+=1
  counts[name]={'actualServicedSideWalkFloorAndClearanceRays':n,'nominalLocalWalkHeadroomM':1.93}
 elif name.startswith('closed-layered'):
  for s in [-1,1]:
   for x in s*np.linspace(2.9,3.85,9):
    for z in np.linspace(-6.6,6.6,21):
     y=ray(t,x,z);assert np.any(abs(y-.55)<3e-4);assert not np.any((y>.57)&(y<2.65)),(x,z,y);n+=1
  counts[name]={'actualDualSideWalkFloorClearanceRays':n,'nominalLocalWalkHeadroomM':2.08}
(D/'actual-generic-route-validation.json').write_text(json.dumps({'scope':'Actual emitted generic model triangle-ray local floor and clearance; no source fit, physical engineering/collision or installation.','models':counts},indent=2)+'\n');print(counts)
