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
 if name.startswith('soot-'):
  route=niches=roof=0
  for x in np.linspace(-3.6,3.6,19):
   for z in np.linspace(-14.2,14.2,38):
    yy=ray(t,float(x),float(z));assert ((abs(yy-.14)<3e-4)|(abs(yy-.17)<3e-4)).any();assert not np.any((yy>.22)&(yy<3.2));route+=1
  # Verify actual physical inward recess, not only a dark texture. Horizontal casts hit back and no near cover at y2.3.
  tx=t[:,:, [1,0,2]]
  for x in [-5.10,5.10]:
   e=-1 if x>0 else 1
   for z in [-11.6,-3.85,3.85,11.6]:
    for dz in [-.40,0,.40]:
     for y in [2.21,2.47,2.72]:
      xx=ray(tx,y,z+dz);u=(xx-x)*e;assert (abs(u-.585)<.003).any(),(x,z,y,u);assert not ((u>.62)&(u<1.06)).any(),(x,z,y,u);niches+=1
  for z in [-13.8,-10.7,-6.3,-2.1,2.1,6.3,10.7,13.8]:
   for x in [-3.6,-1.25,1.25,3.6]:
    yy=ray(t,x,z);assert (yy>16.5).any();assert not ((yy>.22)&(yy<12.5)).any();roof+=1
  counts[name]={'actualGrandOpenHallFloorAndHeadroomRays':route,'actualPhysicalInwardRecessRays':niches,'actualTallCofferRoofPresenceClearVolumeRays':roof}
 else:
  decks=shaft=lantern=0
  for a,b,y in [(-11.7,-2.7,.14),(2.7,11.9,43.0)]:
   for x in np.linspace(a,b,31):
    for z in np.linspace(-2.39,2.39,14)[1:-1]:
     yy=ray(t,float(x),float(z));assert ((abs(yy-y)<3e-4)|(abs(yy-(y-.14))<3e-4)).any(),(x,z,y,yy);assert not ((yy>y+.16)&(yy<y+2.1)).any(),(x,z,y,yy);decks+=1
  for x in np.linspace(-1.42,1.42,13):
   for z in np.linspace(-1.20,1.20,13):
    yy=ray(t,float(x),float(z));assert not ((yy>.25)&(yy<44.7)).any(),(x,z,yy);shaft+=1
  for x in [-1.6,0,1.6]:
   yy=ray(t,x,2.42)
   for y in [4.8,10.8,16.8,22.8,28.8,34.8,40.8]:
    assert ((yy>y-.1)&(yy<y+.9)).any(),(x,y,yy);lantern+=1
  counts[name]={'actualOpposedApproachDeckFloorAndClearanceRays':decks,'actualOpenVerticalShaftRays':shaft,'actualDecorativeLanternTierPresenceRays':lantern}
(D/'actual-generic-route-validation.json').write_text(json.dumps({'scope':'Actual GLB triangle ray local selected floor, physical recess, roof and open-shaft geometry; static visual model only, no source fit, collision, engineering or working machinery certification.','models':counts},indent=2)+'\n');print(counts)
