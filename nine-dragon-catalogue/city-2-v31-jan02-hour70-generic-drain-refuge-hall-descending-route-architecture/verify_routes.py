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
rows=[];rng=np.random.default_rng(700)
for mi,row in enumerate(M['models']):
 q=parse(row);r={'model':row['file'],'sha256':row['sha256'],'floorProbes':0,'floorMaxDeviation':0.0,'headroomProbes':0,'minimumActualHeadroom':1e9,'apertureRayCount':0,'minimumClearApertureRay':1e9,'failures':[]}
 def floor(x,z,y,tol=.09):
  hit=y+1.5-ray(q,[x,y+1.5,z],[0,-1,0]);r['floorProbes']+=1
  r['floorMaxDeviation']=max(r['floorMaxDeviation'],abs(hit-y))
  if abs(hit-y)>tol:r['failures'].append(['floor',x,z,y,hit])
 def head(x,z,y,margin):
  a=ray(q,[x,y+.3,z],[0,1,0])+.3;r['headroomProbes']+=1;r['minimumActualHeadroom']=min(a,r['minimumActualHeadroom'])
  if a<margin:r['failures'].append(['headroom',x,z,y,a])
 def aperture(o,d,length,tag):
  a=ray(q,o,d);r['apertureRayCount']+=1;r['minimumClearApertureRay']=min(a,r['minimumClearApertureRay'])
  if a<length:r['failures'].append([tag,o,d,length,a])
 if mi==0:
  for z in np.linspace(.36,22.4,29):
   for x in [-.81,0,.81]:floor(x,z,.10);head(x,z,.10,3.3)
  for side,ns in [(-1,[7.05,18.75]),(1,[12.75])]:
   for zc in ns:
    for z in [zc-.6,zc,zc+.6]:
     floor(side*3.05,z,.72);head(side*3.05,z,.72,2.3);aperture([0,1.75,z],[side,0,0],3.65,'true_niche')
 if mi==1:
  for z in np.linspace(2.8,16.4,25):
   for x in [-.65,0,.65]:floor(x,z,.04);head(x,z,.04,5.4)
  for x in [-4.35,4.35]:
   for z in [6.2,12.5]:
    for dx in [-.8,0,.8]:floor(x+dx,z,.65);head(x+dx,z,.65,4.8)
  for zz in [2.6,3.3,4.0]:aperture([0,2.,zz],[-1,0,0],9.62,'open_side_portal')
  for xx in [-.55,0,.55]:aperture([xx,1.8,15.7],[0,0,1],3.9,'open_rear_portal')
 if mi==2:
  for i in range(27):
   z=(i+.5)*.31;y=27*.255-i*.255
   for x in [-.45,.38]:floor(x,z,y,tol=.002);head(x,z,y,2.75)
  for zz,y in [(-.67,27*.255),(8.95,0)]:
   floor(.33,zz,y,tol=.08);head(.33,zz,y,2.7)
 for k in ['minimumClearApertureRay','minimumActualHeadroom']:
  if r[k]>=1e9:r[k]=None
 rows.append(r);print(row['file'],r,flush=True)
out={'scope':'Exact exported GLB directional local firsthit rays: floor, overhead clearances, and true niche/doorway openings. Tests independent generic local geometry; not source fit, collision, playability, engineering or installed candidate.','allPass':all(not r['failures'] for r in rows),'models':rows}
(D/'actual-local-route-and-opening-clearance-proof.json').write_text(json.dumps(out,indent=2)+chr(10));assert out['allPass']
