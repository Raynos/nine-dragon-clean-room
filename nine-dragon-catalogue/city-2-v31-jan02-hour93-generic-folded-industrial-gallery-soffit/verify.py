"""Independent GLB reader for source-neutral standalone structural modules."""
import hashlib,io,json,struct
from pathlib import Path
import numpy as np
from PIL import Image
D=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
report=[]
for f in sorted((D/'models').glob('*.glb')):
 b=f.read_bytes();assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b)
 n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];assert len(raw)==j['buffers'][0]['byteLength'];assert len(j['buffers'])==1 and not any('uri'in q for q in j['buffers']+j['images'])
 assert all(k not in json.dumps(j).lower()for k in ['wind-shed','nine-dragon','sourcepin','last-stair','raynos','sha256','src/'])
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];return np.frombuffer(raw,t,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
 P=[];under=0;cl=0
 for p in j['meshes'][0]['primitives']:
  a=p['attributes'];v=acc(a['POSITION']);n=acc(a['NORMAL']);u=acc(a['TEXCOORD_0']);c=acc(a['COLOR_0']);i=acc(p['indices']).reshape(-1,3);assert np.all(np.isfinite(v)) and np.all(np.isfinite(n)) and np.all(np.isfinite(u)) and np.all((c>=0)&(c<=1));assert i.max()<len(v) and np.max(abs(np.linalg.norm(n,axis=1)-1))<.00001
  q=v[i];P.extend(q);role=p['extras']['partRole'];geon=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);assert np.all(np.linalg.norm(geon,axis=1)>1e-9)
  if role=='underside':
   under+=len(q);assert np.all(geon[:,1]<0) and q[:,:,1].min()>=-1e-7 and q[:,:,1].max()<=.030003
  else:assert role=='closure';cl+=len(q);assert np.all(geon[:,1]>=-1e-8)
 P=np.asarray(P);V=np.round(P.reshape(-1,3),6);_,ix=np.unique(V,axis=0,return_inverse=True);tr=ix.reshape(-1,3);edges={}
 for t in tr:
  for a,b0 in [(t[0],t[1]),(t[1],t[2]),(t[2],t[0])]:
   k=(min(a,b0),max(a,b0));edges.setdefault(k,[0,0]);edges[k][0]+=1;edges[k][1]+=1 if a<b0 else -1
 assert all(n==2 and d==0 for n,d in edges.values());vol=float(np.einsum('ij,ij->i',P[:,0],np.cross(P[:,1],P[:,2])).sum()/6);assert vol>0
 tex=[]
 for a in j['images']:
  v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0);q=raw[o:o+v['byteLength']];im=Image.open(io.BytesIO(q));im.load();assert im.size==(256,256);tex.append({'size':im.size,'mime':a['mimeType'],'sha256':sha(q)})
 report.append({'model':f.name,'sha256':sha(b),'completeTriangles':len(P),'explicitUndersideTriangles':under,'explicitClosureTriangles':cl,'weldedBoundaryEdges':0,'weldedNonmanifoldEdges':0,'positiveClosedVolumeM3':vol,'embeddedTextureMaps':tex,'sourceNeutralMetadata':True})
(D/'independent-model-qa.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
