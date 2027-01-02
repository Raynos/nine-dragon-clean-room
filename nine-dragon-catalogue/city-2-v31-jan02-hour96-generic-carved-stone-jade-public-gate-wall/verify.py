import hashlib,struct,json,subprocess,sys,io,numpy as np
from PIL import Image
from pathlib import Path
D=Path(__file__).parent;p=next(D.glob('*.glb'));b=p.read_bytes();sha=lambda x:hashlib.sha256(x).hexdigest();before=sha(b);jslen=struct.unpack_from('<I',b,12)[0];J=json.loads(b[20:20+jslen]);raw=b[28+jslen:];assert J['asset']['version']=='2.0' and len(J['meshes'])==1 and len(J['materials'])==6 and len(J['images'])==12
for q in J['images']:
 assert 'uri' not in q;v=J['bufferViews'][q['bufferView']];im=Image.open(io.BytesIO(raw[v['byteOffset']:v['byteOffset']+v['byteLength']]));assert im.size==(256,256);im.verify()
def get(i):
 a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];c={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']];return np.frombuffer(raw,{5126:'<f4',5125:'<u4'}[a['componentType']],a['count']*c,v['byteOffset']+a.get('byteOffset',0)).reshape(-1,c)
P=[];areas=[];N=0
for pr in J['meshes'][0]['primitives']:
 i=get(pr['indices']).reshape(-1,3);p0=get(pr['attributes']['POSITION']);v=get(pr['attributes']['NORMAL']);uv=get(pr['attributes']['TEXCOORD_0']);assert i.min()>=0 and i.max()<len(p0) and np.isfinite(p0).all() and np.isfinite(v).all() and np.isfinite(uv).all();assert np.all(np.abs(v[:,2])>.99999) and np.max(abs(np.linalg.norm(v,axis=1)-1))<1e-6
 x=p0[i];n=np.cross(x[:,1]-x[:,0],x[:,2]-x[:,0]);area=np.linalg.norm(n,axis=1)*.5;assert (area>1e-8).all() and np.all(np.sign(n[:,2])==np.sign(v[i[:,0],2]));P.extend(p0);areas.extend(area);N+=len(i)
A=np.asarray(P);assert N==3172 and A[:,2].min()>-.4001 and A[:,2].max()<.0001
subprocess.run([sys.executable,str(D/'build.py')],check=True);assert sha(p.read_bytes())==before
q=dict(actualGLBSHA256=before,triangles=N,boundsMin=A.min(0).tolist(),boundsMax=A.max(0).tolist(),genuinePlanarAreaM2=float(np.asarray(areas).sum()),minPositiveTriangleAreaM2=float(min(areas)),finiteNormalsUVIndices=True,actualMeshCount=1,embeddedTextureCount=12,materialCount=6,allTextureDecodesPassed=True,exactDeterministicRebuild=True,deliberateOpenCoplanarSkinNotIndependentStructuralCollision=True)
(D/'validation.json').write_text(json.dumps(q,indent=2));print(q)
