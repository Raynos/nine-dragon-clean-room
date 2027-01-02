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
 if name.startswith('suspended-'):
  board=gallery=overhead=0
  for i in range(8):
   x=-6.6+(i+.5)*1.65
   for j in range(8):
    z=-6.75+(j+.5)*1.5
    for dx,dz in [(0,0),(.17,.18),(-.16,-.17),(.29,-.13)]:
     if abs(z+dz)<.47:continue
     check(t,x+dx,z+dz,.07,.12,3.1);board+=1
  for z in [-8.5,8.5]:
   for x in np.linspace(-9.5,9.5,36):
    for dz in [-.22,0,.22]:check(t,float(x),z+dz,.38,.43,3.1);gallery+=1
  for z in [-5.8,-2.85,2.85,5.8]:
   for x in [-6.6,-3.3,0,3.3,6.6]:
    yy=ray(t,x,z);assert min(y for y in yy if y>1)>3.1;assert (yy>5).any();overhead+=1
  counts[name]={'actualBoardClearHeadroomRays':board,'actualSpectatorGalleryFloorAndHeadroomRays':gallery,'actualSuspendedSculptureClearanceAndOverheadSupportRays':overhead}
 else:
  promenade=between=gallery=pedestal=returnRoute=0
  for x in np.linspace(-10,10,48):
   for z in [-5.8,-5.4,-4.95,-4.5]:check(t,float(x),z,.025,.075,2.2);promenade+=1
  for x in [-4.8,0,4.8]:
   for z in [-3.15,-2.6,-2.05,-1.5,-.95]:
    for dx in [-.17,0,.17]:check(t,x+dx,z,.025,.075,2.2);between+=1
  for x in np.linspace(-9.8,9.8,36):
   for z in [4.12,4.42,4.72,4.98]:check(t,float(x),z,.39,.44,3.1);gallery+=1
  for x in [-7.2,-2.4,2.4,7.2]:
   y=ray(t,x,-2.05);assert (y>.7).any() and (y>1).any();pedestal+=1
  for z in np.linspace(-3.27,2.04,25):
   for x in [9.93,10.18,10.42]:check(t,x,float(z),.32,.37,3.1);returnRoute+=1
  counts[name]={'actualReturnCarverShedClearPassageRays':returnRoute,'actualFrontPromenadeFloorAndHeadroomRays':promenade,'actualBetweenPedestalClearanceRays':between,'actualRoofGalleryClearPassageRays':gallery,'actualRaisedSculpturePresenceRays':pedestal}
(D/'actual-generic-route-validation.json').write_text(json.dumps({'scope':'Actual emitted generic model triangle-ray selected clearance, decorative support and floor. No source fit, physics certification, gameplay or actual installation.','models':counts},indent=2)+'\n');print(counts)
