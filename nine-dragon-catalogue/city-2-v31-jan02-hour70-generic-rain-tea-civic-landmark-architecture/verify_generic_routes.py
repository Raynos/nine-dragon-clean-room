"""Actual generic GLB triangle vertical ray clearance and contact checks; no game source placement."""
from pathlib import Path
import json,struct,hashlib,numpy as np
D=Path(__file__).parent;M=json.load(open(D/'manifest.json'))
def read(row):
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
 t=read(row);name=row['file'];n=0
 if name.startswith('public-copper'):
  for x in np.linspace(-2.8,2.8,13):
   for z in np.linspace(-2.8,2.8,13):check(t,x,z,.16,.17,4.3);n+=1
  # Receiving basin actual base contact on supported continuous apron.
  for x in np.linspace(-1.,1.,11):
   for z in np.linspace(5.5,6.9,9):check(t,x,z,.23,.24,.65);assert np.any(abs(ray(t,x,z)-.16)<3e-4);n+=1
  counts[name]={'walkthroughAndBasinRayChecks':n,'protectedClearBodyHeightM':4.13,'fixedBasinDirectSupportedByApron':True}
 elif name.startswith('four-grade'):
  for i in range(4):
   z=4.4*i-6.6;top=7-i*1.65
   for e in [-1,1]:
    for x in np.linspace(e*3.26-.70,e*3.26+.70,9):
     for dz in [-1.52,-1.13,-.5,.5,1.1,1.52]:check(t,x,z+dz,top,top+.02,top+1.75);n+=1
  for i in [0,2]:
   z=4.4*i-6.6;top=7-i*1.65
   for x in np.linspace(-.90,.90,9):
    for dz in [-.64,-.41,-.18,.05,.28,.51,.64]:check(t,x,z+dz,top+.36,top+.38,top+1.8);n+=1
  counts[name]={'pedestrianDeckAndDryCrossingRays':n,'fourSeparateDeckHeightsM':[7,5.35,3.7,2.05],'commonFoundationDatumM':-.15}
 else:
  for x in np.linspace(-5.5,5.5,23):
   for z in np.linspace(-1.3,1.3,11):check(t,x,z,.12,.14,5.50);n+=1
  counts[name]={'centralOpenCirculationRays':n,'clearBodyHeightM':5.36}
(D/'actual-generic-clearance-validation.json').write_text(json.dumps({'scope':'Actual generic decoded static GLB triangle vertical ray coverage and highest clear body space in selected conventional local regions. No engineering certification, source fit, source activation, native or game claim.','models':counts},indent=2)+'\n');print(counts)
