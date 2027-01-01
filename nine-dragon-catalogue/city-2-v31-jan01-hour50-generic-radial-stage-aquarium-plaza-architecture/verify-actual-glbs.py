"""Verify actual original generic GLB bytes, not generator structures."""
import json,pathlib,struct,hashlib,collections,io
import numpy as np
from PIL import Image
D=pathlib.Path(__file__).resolve().parent;M=json.loads((D/'generic-model-manifest.json').read_text());Q=[];sha=lambda b:hashlib.sha256(b).hexdigest();
for row in M['models']:
 raw=(D/'models'/row['model']).read_bytes();assert sha(raw)==row['sha256'];magic,v,n=struct.unpack_from('<4sII',raw);assert (magic,v,n)==(b'glTF',2,len(raw));jlen,typ=struct.unpack_from('<I4s',raw,12);assert typ==b'JSON';j=json.loads(raw[20:20+jlen]);blen,btyp=struct.unpack_from('<I4s',raw,20+jlen);assert btyp==b'BIN\0';b=raw[28+jlen:28+jlen+blen];assert not j.get('extensionsRequired') and not j.get('extras') and all('uri'not in x for x in j['buffers']);
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dtype={5126:'<f4',5125:'<u4'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];n=a['count'];p=np.frombuffer(b,dtype=dtype,count=n*c,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(n,c);return p
 meshes=[]
 for me in j['meshes']:
  assert len(me['primitives'])==1;pr=me['primitives'][0];p=acc(pr['attributes']['POSITION']).astype('f8');normal=acc(pr['attributes']['NORMAL']);uv=acc(pr['attributes']['TEXCOORD_0']);i=acc(pr['indices']).reshape(-1,3);assert np.isfinite(p).all()and np.isfinite(normal).all()and np.isfinite(uv).all()and len(i)>0 and i.max()<len(p);assert np.max(np.abs(np.linalg.norm(normal,axis=1)-1))<1e-5
  area=np.linalg.norm(np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]),axis=1);assert area.min()>1e-9
  _,ids=np.unique(np.rint(p*1e6).astype('i8'),axis=0,return_inverse=True);t=ids[i];edges=collections.Counter((min(int(a),int(b)),max(int(a),int(b)))for x in t for a,b in [(x[0],x[1]),(x[1],x[2]),(x[2],x[0])]);assert all(q==2 for q in edges.values());oriented=collections.Counter((int(a),int(b))for x in t for a,b in [(x[0],x[1]),(x[1],x[2]),(x[2],x[0])]);assert all(oriented[(b,a)]==n for(a,b),n in oriented.items());vol=np.einsum('ij,ij->',p[i[:,0]],np.cross(p[i[:,1]],p[i[:,2]]))/6;assert vol>0;meshes.append((len(i),p))
 dims=[]
 for mat in j['materials']:
  assert mat['pbrMetallicRoughness']['baseColorTexture']['index']<len(j['textures']) and mat['normalTexture']['index']<len(j['textures']) and mat['pbrMetallicRoughness']['metallicRoughnessTexture']['index']<len(j['textures']);expectedGlass=mat['name']=='aquarium-glazed-clear-independent-pane';assert mat.get('alphaMode','OPAQUE')==('BLEND' if expectedGlass else 'OPAQUE');assert mat['pbrMetallicRoughness']['metallicFactor']==mat['pbrMetallicRoughness']['roughnessFactor']==1.0
  if mat.get('alphaMode')=='BLEND':assert row['model']=='complete-glazed-aquarium-viewing-corridor.glb' and expectedGlass and 0<mat['pbrMetallicRoughness']['baseColorFactor'][3]<1 and mat.get('doubleSided') is False
 for im in j['images']:
  assert im['mimeType']=='image/png'and 'uri'not in im;v=j['bufferViews'][im['bufferView']];off=v.get('byteOffset',0);q=Image.open(io.BytesIO(b[off:off+v['byteLength']]));dims.append(q.size);q.verify()
 assert all(a['material']<len(j['materials'])for me in j['meshes']for a in me['primitives']);assert all(np.isfinite(np.asarray(n['matrix'])).all()and np.linalg.det(np.array(n['matrix']).reshape(4,4).T[:3,:3])>0 for n in j['nodes']);tris=0;pts=[]
 for n in j['nodes']:
  i,p=meshes[n['mesh']];m=np.asarray(n['matrix']).reshape(4,4).T
  basis=m[:3,:3]/np.linalg.norm(m[:3,:3],axis=0);assert np.max(np.abs(basis.T@basis-np.eye(3)))<1e-5,'non-decomposable node shear'
  pts.append(p@m[:3,:3].T+m[:3,3]);tris+=i
 p=np.concatenate(pts);assert tris==row['actualInstanceTriangleCount']and len(j['nodes'])==row['closedComponents'];assert np.max(np.abs(np.array(row['bounds'])-np.stack([p.min(0),p.max(0)])))<5e-7
 Q.append({'model':row['model'],'sha256':row['sha256'],'actualBinaryBytes':len(raw),'actualMeshEntriesPerNodeUV':len(meshes),'actualUniqueSharedGeometryAccessorTuples':len({(x['primitives'][0]['attributes']['POSITION'],x['primitives'][0]['attributes']['NORMAL'],x['primitives'][0]['indices'])for x in j['meshes']}),'actualClosedComponentNodes':len(j['nodes']),'actualInstancedTriangles':tris,'actualAllBinaryMeshesClosedOrientableNondegeneratePositiveVolume':True,'actualMaterials':len(j['materials']),'actualAlphaBlendMaterials':sum(m.get('alphaMode')=='BLEND' for m in j['materials']),'actualEmbeddedPNGTextureCount':len(dims),'actualEachMaterialHasBaseColorNormalMetallicRoughnessMap':True,'actualEmbeddedPNGTextureSizes':dims,'actualAllMatricesFinitePositiveDeterminant':True,'actualNodeMatricesTRSDecomposableNoShear':True,'actualNoExternalURI':True,'actualLocalBoundsMetres':[p.min(0).tolist(),p.max(0).tolist()]});print(row['model'],len(raw),len(j['nodes']),tris,'PASS')
(D/'independent-actual-GLB-QA.json').write_text(json.dumps({'scope':'Actual generic independent binary GLB decode and mesh topology/UV/embedded map/transform checks; no source or game integration claim.','models':Q,'uniqueDesigns':len(Q),'actualTotalTriangles':sum(q['actualInstancedTriangles']for q in Q),'actualTotalClosedComponents':sum(q['actualClosedComponentNodes']for q in Q),'actualTotalGLBBytes':sum(q['actualBinaryBytes']for q in Q)},indent=2)+'\n');print('total',sum(q['actualInstancedTriangles']for q in Q),sum(q['actualBinaryBytes']for q in Q))
