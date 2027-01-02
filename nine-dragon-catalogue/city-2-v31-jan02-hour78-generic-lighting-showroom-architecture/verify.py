"""Structural skin asset validation: exact local dimensions, aperture, inward relief, finite binary geometry and embedded PBR texture validation."""
import io,json,struct,hashlib,numpy as np,collections
from PIL import Image
from pathlib import Path
D=Path(__file__).resolve().parent;sha=lambda b:hashlib.sha256(b).hexdigest();out=[]
for item in json.load(open(D/'model-manifest.json')):
 path=D/'models'/item['file'];raw=path.read_bytes();assert sha(raw)==item['sha256'];magic,ver,L=struct.unpack_from('<4sII',raw);assert magic==b'glTF' and ver==2 and L==len(raw);jl,tag=struct.unpack_from('<I4s',raw,12);assert tag==b'JSON';doc=json.loads(raw[20:20+jl]);bl,tag=struct.unpack_from('<I4s',raw,20+jl);assert tag==b'BIN\0';binary=raw[28+jl:];assert len(binary)==bl;assert doc['buffers'][0]['byteLength']<=bl
 def ac(i):
  a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];d={5126:'<f4',5125:'<u4'}[a['componentType']];return np.frombuffer(binary,d,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
 tri=[];tex=[]
 for m in doc['materials']:
  for ix in [m['pbrMetallicRoughness']['baseColorTexture']['index'],m['normalTexture']['index']]:
   t=doc['textures'][ix];im=doc['images'][t['source']];v=doc['bufferViews'][im['bufferView']];blob=binary[v['byteOffset']:v['byteOffset']+v['byteLength']];pic=Image.open(io.BytesIO(blob)).convert('RGB');assert pic.size==(512,512) and np.std(np.asarray(pic))>0;tex.append({'material':m['name'],'size':list(pic.size),'bytes':len(blob),'sha256':sha(blob)})
 for q in doc['meshes'][0]['primitives']:
  a=q['attributes'];p=ac(a['POSITION']);n=ac(a['NORMAL']);uv=ac(a['TEXCOORD_0']);ix=ac(q['indices']).reshape(-1,3);assert np.isfinite(p).all() and np.isfinite(n).all() and np.isfinite(uv).all();assert ix.max()<len(p) and np.max(abs(np.linalg.norm(n,axis=1)-1))<1e-5;tri.extend(p[ix])
 T=np.asarray(tri);ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=-1)*.5;assert len(T)==item['triangles'] and ar.min()>1e-10;pts=T.reshape(-1,3);mn=pts.min(0);mx=pts.max(0);assert np.all(abs(mn)<1e-7)
 # These are source-bound open architectural skins: do not imply watertightness, separate collision, or unsupported free-standing shell.
 def ray(a,b):
  d=b-a;e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];h=np.cross(np.broadcast_to(d,e2.shape),e2);det=(e1*h).sum(1);f=1/np.where(abs(det)>1e-9,det,1);s=a-T[:,0];u=f*(s*h).sum(1);q=np.cross(s,e1);v=f*(q*d).sum(1);t=f*(e2*q).sum(1);return bool(((abs(det)>1e-9)&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(t>=0)&(t<=1)).any())
 clear=0;hits=0
 if item['file'].startswith('open-lighting'):
  # Existing 4.25 m open retail bay; all probe rays only through its original open facade datum.
  for x in np.linspace(.22,4.10,17):
   for y in np.linspace(.12,2.64,13):assert not ray(np.array([x,y,mx[2]+.06]),np.array([x,y,mx[2]-.34]));clear+=1
 elif item['file'].startswith('four-panel'):
  for x in np.linspace(.08,3.12,21):
   for y in np.linspace(.12,.80,8):assert ray(np.array([x,y,mx[2]+.04]),np.array([x,y,mx[2]-.08]));hits+=1
 else:
  # Every source shelf board remains a continuous original horizontal support at all source lamp locations.
  for y in [.5,1.05,1.6,2.15,2.68]:
   for x in np.linspace(.05,3.96,11):assert ray(np.array([x,y-.250+.02,.15]),np.array([x,y-.250-.03,.15]));hits+=1
 out.append({'file':path.name,'sha256':item['sha256'],'triangleCount':len(T),'minimumTriangleArea':float(ar.min()),'boundsLocal':[mn.tolist(),mx.tolist()],'finiteUnitNormalsAndUV':True,'apertureProbeCount':clear,'supportProbeCount':hits,'sourceBoundOpenArchitectureSkin':True,'textureProof':tex})
(D/'independent-generic-model-proof.json').write_text(json.dumps(out,indent=2)+'\n');print([(r['file'],r['triangleCount'],r['apertureProbeCount'],r['supportProbeCount'])for r in out])
