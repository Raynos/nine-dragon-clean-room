"""Independent actual exported GLB geometric ray checks in freely authored local metres, not original collision/placement or navigation."""
from pathlib import Path
import json, math,struct
import numpy as np
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text())
def tris(row):
 raw=(D/'models'/row['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[n+28:]
 def arr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];start=v.get('byteOffset',0);r=np.frombuffer(b[start:start+v['byteLength']],dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);return r.reshape(a['count'],-1)
 return np.concatenate([arr(p['attributes']['POSITION'])[arr(p['indices']).ravel()].reshape(-1,3,3) for p in j['meshes'][0]['primitives']]).astype(float)
def raymesh(T):
 a=T[:,0];e=T[:,1]-a;f=T[:,2]-a
 def ray(o,d,maxT=500):
  o=np.asarray(o,float);d=np.asarray(d,float);p=np.cross(d,f);det=(e*p).sum(1);mask=abs(det)>1e-9
  q=o-a;i=np.divide(1,det,out=np.zeros_like(det),where=mask);u=(q*p).sum(1)*i;v=(np.cross(q,e)*d).sum(1)*i;t=(f*np.cross(q,e)).sum(1)*i
  h=mask&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7)&(t>1e-6)&(t<maxT)
  return float(t[h].min()) if h.any() else None
 return ray

out=[]
def add(row,groups):
 print(row['file'],[(name,sum(q),len(q)) for name,q in groups],flush=True)
 out.append({'file':row['file'],'groups':{name:{'pass':sum(q),'total':len(q)} for name,q in groups},'pass':all(all(q)for _,q in groups)})

r=raymesh(tris(M['models'][0]));front=[];sides=[];roof=[];floor=[];head=[];mouth=[];back=[];returns=[]
for y in np.linspace(3.25,17.25,27):
 for z in np.linspace(-5.15,5.15,15):
  for e in [-1,1]:
   q=r([e*3.75,float(y),float(z)],[-e,0,0],.65);front.append(q is not None and .08<q<.43)
 for x in np.linspace(-3.15,3.15,11):
  for e in [-1,1]:
   q=r([float(x),float(y),e*5.75],[0,0,-e],.65);sides.append(q is not None and .08<q<.42)
for x in np.linspace(-3.22,3.22,11):
 for z in np.linspace(-5.22,5.22,15):
  q=r([float(x),17.85,float(z)],[0,-1,0],.55);roof.append(q is not None and .12<q<.25)
for a,b in [(-4.34,.30),(.68,5.32)]:
 for z in np.linspace(a+.24,b-.24,17):
  for y in [.20,.85,1.55,2.25]:
   mouth.append(r([3.72,y,float(z)],[-1,0,0],1.15) is None)
   q=r([2.98,y,float(z)],[-1,0,0],4.5);back.append(q is not None and 3.95<q<4.10)
  for x in np.linspace(-.58,3.05,8):
   q=r([float(x),.26,float(z)],[0,-1,0],.40);floor.append(q is not None and .16<q<.27)
   head.append(r([float(x),.12,float(z)],[0,1,0],2.4) is None)
for z in [-5.05,-4.65,.49]:
 for y in [.35,1.25,2.1]:
  q=r([3.65,y,z],[-1,0,0],.6);returns.append(q is not None and .27<q<.33)
add(M['models'][0],[('fullOpaqueUpperLongFaces',front),('fullOpaqueShortReturns',sides),('closedRoofCap',roof),('twoLowerBayFloorSupport',floor),('twoLowerBaysClearHeadroom',head),('twoLocalBayClearMouths',mouth),('actualBackBearingAtDepth',back),('actualSolidLowerReturns',returns)])
(D/'actual-local-route-and-opening-clearance-proof.json').write_text(json.dumps({'scope':'Actual generic exported GLB local geometry support, apertures and clearances; no source placement/collisions/gameplay.','results':out},indent=2)+'\n');assert all(q['pass']for q in out)
