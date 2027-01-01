from pathlib import Path
from PIL import Image
import numpy as np, json,struct,hashlib,io,collections
B=Path(__file__).resolve().parent.parent;D=B/'models';manifest=json.load(open(D/'generic-model-manifest.json'))
result=[]
for rec in manifest['models']:
 p=D/rec['file'];raw=p.read_bytes();magic,ver,size=struct.unpack_from('<III',raw);assert magic==0x46546c67 and ver==2 and size==len(raw)
 n,typ=struct.unpack_from('<II',raw,12);assert typ==0x4e4f534a;doc=json.loads(raw[20:20+n]);m,t=struct.unpack_from('<II',raw,20+n);assert t==0x004e4942 and m==len(raw)-(28+n)
 bb=raw[28+n:];assert rec['sha256']==hashlib.sha256(raw).hexdigest();assert not doc.get('extensionsRequired') and all('uri' not in x for x in doc['buffers']+doc['images']) and not any('extras'in x for x in doc.get('nodes',[]))
 def ac(i):
  a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];dt={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);assert o+a['count']*k*np.dtype(dt).itemsize<=len(bb)
  return np.frombuffer(bb,dt,a['count']*k,o).reshape(-1,k)
 tri=[];allp=[];normalerr=0;edge=collections.Counter()
 for q in doc['meshes'][0]['primitives']:
  x=ac(q['attributes']['POSITION']);norm=ac(q['attributes']['NORMAL']);uv=ac(q['attributes']['TEXCOORD_0']);ix=ac(q['indices']).reshape(-1,3)
  assert np.isfinite(x).all() and np.isfinite(norm).all() and np.isfinite(uv).all() and ix.max()<len(x)
  normalerr=max(normalerr,float(np.abs(np.linalg.norm(norm,axis=1)-1).max()))
  assert normalerr<=1e-4
  v=x[ix];area=np.linalg.norm(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]),axis=1);assert np.all(area>1e-10)
  tri.append(v);allp.append(x)
 ptri=np.concatenate(tri);allp=np.concatenate(allp)
 def pt(v):return tuple(np.round(v.astype(float)*1e6).astype('int64'))
 tris=[tuple(sorted(pt(a) for a in tt))for tt in ptri]
 dups=len(tris)-len(set(tris))
 for tri in tris:
  for i in range(3):edge[tuple(sorted([tri[i],tri[(i+1)%3]]))]+=1
 # Components can intersect at intentional furniture assemblage fasteners and cladding. Exact open welded edge counts reported, not silently claimed manifold.
 boundary=sum(v==1 for v in edge.values());nonmanifold=sum(v>2 for v in edge.values())
 assert len(ptri)==rec['triangles'] and np.allclose(allp.min(0),rec['localBounds'][0],rtol=0,atol=1e-8) and np.allclose(allp.max(0),rec['localBounds'][1],rtol=0,atol=1e-8)
 for im in doc['images']:
  view=doc['bufferViews'][im['bufferView']];o=view.get('byteOffset',0);b=bb[o:o+view['byteLength']];assert im['mimeType']=='image/png';img=Image.open(io.BytesIO(b));img.verify()
 assert dups==0,(p.name,dups)
 result.append({'file':p.name,'designFamily':rec['designFamily'],'sha256':rec['sha256'],'triangles':len(ptri),'actualLocalBounds':[allp.min(0).tolist(),allp.max(0).tolist()],'maxUnitNormalError':normalerr,'exactDuplicateSpatialTriangles':dups,'weldedBoundaryEdges':boundary,'weldedNonmanifoldEdges':nonmanifold,'embeddedPngImages':len(doc['images']),'materialCount':len(doc['materials']),'externalResourceUri':False})
 print(p.name, len(ptri),'duplicate',dups,'boundary',boundary,'multi',nonmanifold)
assert len({r['sha256'] for r in result})==5
(B/'proof').mkdir(exist_ok=True)
(B/'proof/generic-independent-model-qa.json').write_text(json.dumps({'scope':'Independent standard GLB binary validation: measured original model bounds, finite indexed triangles/normals, embedded PNG images, no external resources. Welded edge statistics separately reported; overlapping independent furniture components not asserted as a single manifold. No renderer/gameplay claim.','models':result},indent=2))
