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
 t=load(row);name=row['file']
 if name.startswith('four-'):
  route=entry=shops=0
  for x in np.linspace(-1.6,1.6,14):
   for z in np.linspace(-15.8,15.8,68):
    yy=ray(t,float(x),float(z));z0=abs(z);floor=.83 if z0<4.35 else .14
    if z0>5.3:assert ((abs(yy-.14)<.0003)|(abs(yy-.1)<.0003)).any();assert not ((yy>.23)&(yy<2.45)).any()
    elif z0<4.35:assert (abs(yy-.83)<.0003).any();assert not ((yy>1.0)&(yy<3.25)).any()
    else:assert ((yy>.09)&(yy<.85)).any();assert not ((yy>.90)&(yy<3.0)).any()
    route+=1
  tx=t[:,:, [1,0,2]]
  for side in [-1,1]:
   for z in [-11.3,11.3]:
    z+=(.75 if side>0 else 0)
    for dz in [-.65,-.25,0,.25,.65]:
     for y in [.46,1.33,2.22,2.67]:
      xx=ray(tx,y,z+dz)*side
      assert (abs(xx-6.62)<.002).any(),(side,z,dz,y,xx);assert not ((xx>2.36)&(xx<3.60)).any(),(side,z,dz,y,xx);entry+=1
    for x in np.linspace(3.15,5.48,8):
     yy=ray(t,side*x,z);assert (abs(yy-.22)<.0004).any(),(side,x,z,yy);assert not ((yy>.24)&(yy<2.5)).any(),(side,x,z,yy);shops+=1
  counts[name]={'openCentralStreetAndRaisedPlinthRays':route,'actualShopRecessEntranceRays':entry,'actualFourShopInteriorFloorClearanceRays':shops}
 else:
  levels=[0,7.8,15.1,23.0,30.4,41.4,49.0,56.1,63.9,73.6];deck=aperture=gallery=0;tz=t[:,:, [0,2,1]]
  for x in np.linspace(-5.40,5.40,17):
   for z in np.linspace(-5.8,5.8,15):
    yy=ray(t,float(x),float(z))
    for floor in levels:
     assert (abs(yy-floor)<.0005).any(),(x,z,floor,yy)
    assert not any(((yy>floor+.05)&(yy<floor+2.6)).any()for floor in levels[:-1]),(x,z,yy);deck+=len(levels)
  for i,(y,top) in enumerate(zip(levels,levels[1:])):
   bottom=y+(1.7 if i==0 else 1.12);high=top-.48-(2.0 if i==4 else 1.30)
   for j,x in enumerate([-8.03,-2.68,2.68,8.03]):
    if i==4 and j in [1,2]:
     for xx in [x-.38,x+.38]:
      zz=ray(tz,xx,bottom+2.1);assert not ((zz>7.65)&(zz<8.35)).any(),(xx,zz);gallery+=1
    elif i!=4:
     for dx in [-.40,.42]:
      zz=ray(tz,x+dx,bottom+.54*(high-bottom))
      assert (abs(zz-7.35)<.04).any(),(i,x,dx,zz);assert not ((zz>7.65)&(zz<8.30)).any(),(i,x,dx,zz);aperture+=1
  for x in [-9.4,-8.6,8.6,9.4]:
   for z in [-5.7,-3.4,0,3.4,5.7]:
    yy=ray(t,x,z);assert (abs(yy-35.82)<.001).any(),(x,z,yy);gallery+=1
  counts[name]={'actualNineStoreyFloorClearanceRays':deck,'actualRecessedExteriorServiceApertureRays':aperture,'actualExposedMidFloorGalleryRays':gallery}
(D/'actual-generic-route-validation.json').write_text(json.dumps({'scope':'Actual emitted static scenic GLB sampled local floor, opening, gallery and clearance rays. No source fit, gameplay, engineering or physical-operation certification.','models':counts},indent=2)+'\n');print(counts)
