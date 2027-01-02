"""Actual exported GLB independent local geometric lane / aperture probes.
Not collision or engineering certification and not fit to source."""
import json,struct,hashlib,numpy as np
from pathlib import Path
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text())
def parse(row):
 raw=(D/'models'/row['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==row['sha256'];s=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+s]);b=raw[28+s:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];st=v.get('byteOffset',0);return np.frombuffer(b[st:st+v['byteLength']],dtype={5123:'<u2',5126:'<f4',5125:'<u4'}[a['componentType']]).reshape(-1,{'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']])
 return np.concatenate([acc(p['attributes']['POSITION'])[acc(p['indices']).reshape(-1,3)] for p in j['meshes'][0]['primitives']]).astype(float)
def ray(q,o,d):
 d=np.asarray(d,float);o=np.asarray(o,float);p=q[:,0,:];e=q[:,1,:]-p;f=q[:,2,:]-p;h=np.cross(d,f);a=np.einsum('ij,ij->i',e,h);mask=abs(a)>1e-11
 u=np.einsum('ij,ij->i',o-p,h)/np.where(mask,a,1)
 s=np.cross(o-p,e);v=s@d/np.where(mask,a,1);t=np.einsum('ij,ij->i',f,s)/np.where(mask,a,1)
 valid=mask&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>1e-5)
 return float(np.min(t[valid])) if valid.any() else 1e9

rows=[]
for mi,row in enumerate(M['models']):
 q=parse(row);r={'model':row['file'],'sha256':row['sha256'],'floorProbes':0,'clearUpperRouteProbes':0,'clearFaceLandingProbe':0,'floorHeightRange':[],'failures':[]};heights=[]
 def f(x,z,lo,hi):
  h=5.85-ray(q,[x,5.85,z],[0,-1,0]);r['floorProbes']+=1;heights.append(h)
  if not lo-1e-4<=h<=hi+1e-4:r['failures'].append(['floor',x,z,h,lo,hi])
 def clear(x,z,y):
  a=ray(q,[x,y+.20,z],[0,1,0]);r['clearUpperRouteProbes']+=1
  if a<1.95:r['failures'].append(['clear',x,z,y,a])
 if mi==0:
  fix=lambda z:2.9*np.sin(z/31.6*np.pi*.92)-.86*np.sin(z/31.6*2*np.pi)
  for z in np.linspace(.05,31.55,95):
   for offset in [-1.35,-.59,0,.59,1.33]:
    x=fix(z)+offset;f(x,z,.06,.19);clear(x,z,.19)
  # Stone curb physically connected below the edge route, not floating or in clear central path.
  for a,b in zip(np.linspace(0,31.6,33)[:-1],np.linspace(0,31.6,33)[1:]):
   z=(a+b)/2;mid=(fix(a)+fix(b))/2
   if z<13.3:f(mid-2.105,z,.26,.26)
  # Joint seams are deliberately open 0.03m between individual coping blocks and expose the original generic solid earth datum.
  for z in np.linspace(0,31.6,33)[1:]:
   if z<13.3:f(fix(z)-2.105,z,.059,.061)
 if mi==1:
  for x in np.linspace(-8.5,8.5,35):
   for z in [-2.8,-1.5,-.6]:f(x,z,4.834,4.9);clear(x,z,4.9)
  for x in [-6.5,-5.9,-5.4]:
   for z in [.64,1.45,2.12]:f(x,z,4.834,4.9);clear(x,z,4.9)
  for i in range(19):
   x=-5.10+(i+.5)*.46;y=4.90-(i+1)*(4.90-.55)/19
   for z in [1.0,1.99]:f(x,z,y-.001,y+.001);clear(x,z,y)
  xb=-5.10+19*.46
  for x in [xb+.48,xb+1.1,xb+1.9]:
   for z in [1.08,1.98]:f(x,z,.484,.55);clear(x,z,.55)
 r['floorHeightRange']=[min(heights),max(heights)];rows.append(r);print(r,flush=True)
out={'scope':'Exact independent generic exported GLB firsthit route/floor and clear overhead probes, not source fit, collision, engineering or installation.','allPass':all(not r['failures']for r in rows),'models':rows}
(D/'actual-local-route-and-opening-clearance-proof.json').write_text(json.dumps(out,indent=2)+chr(10));assert out['allPass']
