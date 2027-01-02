"""Independently inspect original/candidate binary. Args original.glb candidate.glb target-receipt.json result.json."""
import json,struct,hashlib,sys,collections,io
from pathlib import Path
import numpy as np
from PIL import Image
sha=lambda p:hashlib.sha256(p).hexdigest()
def decode(path):
 b=Path(path).read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON';g=json.loads(b[20:20+n]);raw=b[28+n:];assert struct.unpack_from('<I4s',b,20+n)==(len(raw),b'BIN\0')
 def walk(x):
  if isinstance(x,dict):assert not {'extras','extensions','uri'}&set(x);[walk(v)for v in x.values()]
  elif isinstance(x,list):[walk(v)for v in x]
 walk(g)
 def view(i):
  q=g['bufferViews'][i];o=q.get('byteOffset',0);assert o+q['byteLength']<=len(raw);return raw[o:o+q['byteLength']]
 def acc(i):
  a=g['accessors'][i];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.frombuffer(view(a['bufferView']),dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],count=a['count']*k,offset=a.get('byteOffset',0)).reshape(-1,k)
 out={};group=collections.Counter();allp=[];data=[]
 for m in g['meshes'][0]['primitives']:
  at=m['attributes'];idx=acc(m['indices']).reshape(-1,3);pos=acc(at['POSITION'])[idx];norm=acc(at['NORMAL'])[idx];uv=acc(at['TEXCOORD_0'])[idx];mat=g['materials'][m['material']]['name'];allp.append(pos)
  for p,n,u in zip(pos,norm,uv):
   assert p.shape==n.shape==(3,3) and u.shape==(3,2) and np.isfinite(p).all() and np.isfinite(n).all() and np.isfinite(u).all()
   cross=np.cross(p[1]-p[0],p[2]-p[0]);assert np.linalg.norm(cross)>1e-9 and (n@(cross/np.linalg.norm(cross))>.99998).all()
   key=sha(p.tobytes()+n.tobytes());group[key]+=1;out.setdefault(key,collections.Counter())[(mat,sha(u.tobytes()))]+=1;data.append((key,p,n,u,mat))
 images=[view(k['bufferView'])for k in g['images']]
 for i,x in enumerate(images):
  a=np.array(Image.open(io.BytesIO(x)).convert('RGB'));assert a.shape[2]==3 and np.isfinite(a).all()
  if i%2:assert abs(np.linalg.norm(a.astype(float)/127.5-1,axis=2)-1).max()<.012
 p=np.concatenate(allp).reshape(-1,3);return dict(b=b,g=g,images=images,out=out,geom=group,bounds=[p.min(0).tolist(),p.max(0).tolist()],data=data)
def main():
 old,new,ref,out=sys.argv[1:];r=json.load(open(ref));a=decode(old);b=decode(new)
 assert sha(a['b'])==r['originalSHA256'] and sha(b['b'])==r['candidateSHA256']
 assert a['geom']==b['geom'] and a['bounds']==b['bounds']; targets={k:q for q in r['targets']for k in q['triangleKeys']}
 assert len(targets)==20
 assert len(a['g']['materials'])+10==len(b['g']['materials']) and a['g']['materials']==b['g']['materials'][:len(a['g']['materials'])]
 assert a['images']==b['images'][:len(a['images'])];assert len(b['images'])==len(a['images'])+20;assert len(set(map(sha,b['images'][len(a['images']):])))==20
 for k in a['geom']:
  if k not in targets:assert a['out'][k]==b['out'][k]
  else:
   assert a['geom'][k]==1 and len(a['out'][k])==len(b['out'][k])==1
   ao=list(a['out'][k])[0];bn=list(b['out'][k])[0];q=targets[k]
   assert ao[0]==q['originalMaterial'] and bn[0]==q['material'] and ao[1]!=bn[1]
 for k,p,n,u,m in b['data']:
  if k in targets:
   assert (abs(abs(p[:,2])-5.73)<1e-5).all() and (np.sign(p[:,2])==np.sign(n[:,2])).all() and (abs(n[:,2])>.999).all() and u.min()>=0 and u.max()<=1 and np.linalg.norm(np.cross(u[1]-u[0],u[2]-u[0]))>.90
 roof=[k for k,p,n,u,m in a['data']if p[:,1].min()>3.29]
 assert not set(roof)&set(targets)
 R=dict(scope='Exact decoded generic old/new triangle positions and normal bytes; only 20 outward blind panel triangles material/UV changed. No geometry/source/gameplay claim.',status='PASS',originalSHA256=sha(a['b']),candidateSHA256=sha(b['b']),originalTriangles=sum(a['geom'].values()),candidateTriangles=sum(b['geom'].values()),allOrderedPositionsAndNormalsByteExactPerTriangle=True,unchangedOtherTriangleUVAndMaterialIdentities=sum(a['geom'].values())-len(targets),allOriginalPBRMaterialAndTextureBytesExact=True,unchangedOriginalTextureCount=len(a['images']),newIndependentEmbeddedTextureCount=20,boundsExact=True,localBoundsM=a['bounds'],roofAndUpperTrianglesExact=len(roof),localOriginalAllGuardAndComponentGeometryInheritedExactly=True,roofPlaneFootprintAndOpeningsUnchangedByIdenticalWholeGeometry=True,targetTriangles=20)
 Path(out).write_text(json.dumps(R,indent=2)+'\n');print(json.dumps(R))
if __name__=='__main__':main()
