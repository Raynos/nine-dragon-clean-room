import json,hashlib,struct,numpy as np,io,subprocess,sys
from PIL import Image
from pathlib import Path
C=Path(__file__).resolve().parent;p=next((C/'models').glob('*.glb'));b=p.read_bytes();s=hashlib.sha256(b).hexdigest();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[n+28:];valid=[];allP=[];N=0
assert j['asset']['version']=='2.0' and len(j['meshes'])==1 and len(j['materials'])==3 and len(j['images'])==6
assert not any('uri'in a for a in j['images']) and 'uri'not in j['buffers'][0]
for im in j['images']:
 v=j['bufferViews'][im['bufferView']];i=Image.open(io.BytesIO(raw[v['byteOffset']:v['byteOffset']+v['byteLength']]));i.verify();assert i.size==(192,192)
def ac(n):
 a=j['accessors'][n];v=j['bufferViews'][a['bufferView']];typ={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']];return np.frombuffer(raw,{5126:'<f4',5125:'<u4'}[a['componentType']],a['count']*typ,v['byteOffset']+a.get('byteOffset',0)).reshape(-1,typ)
for pr in j['meshes'][0]['primitives']:
 i=ac(pr['indices']).reshape(-1,3);p0=ac(pr['attributes']['POSITION']);nr=ac(pr['attributes']['NORMAL']);uv=ac(pr['attributes']['TEXCOORD_0']);assert (i>=0).all()and i.max()<len(p0);assert np.isfinite(p0).all()and np.isfinite(nr).all()and np.isfinite(uv).all();assert np.max(abs(np.linalg.norm(nr,axis=1)-1))<1e-6;P=p0[i];nn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);area=np.linalg.norm(nn,axis=1)*.5;assert (area>1e-8).all();assert np.all((nn/np.linalg.norm(nn,axis=1)[:,None]*nr[i[:,0]]).sum(1)>.99999);assert np.max(nr[:,1])<-.99999;allP.extend(p0.tolist());N+=len(i);valid.append({'material':j['materials'][pr['material']]['name'],'triangles':len(i),'minimumTriangleAreaM2':float(area.min()),'surfaceAreaM2':float(area.sum())})
A=np.array(allP);report={'actualGLBSHA256':s,'triangles':N,'bounds':{'min':A.min(0).tolist(),'max':A.max(0).tolist()},'actualMeshCount':1,'embeddedTextureCount':6,'materialCount':3,'positiveAreaNormalsFinite':True,'surfaceDeliberatelyOpenSkin':True,'physicalShape':valid,'notStandaloneStructuralCollision':True}
assert N==6480
subprocess.run([sys.executable,str(C/'build.py')],check=True,stdout=subprocess.DEVNULL);assert hashlib.sha256(next((C/'models').glob('*.glb')).read_bytes()).hexdigest()==s;report['exactDeterministicBuildRepeat']=True;(C/'validation.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
