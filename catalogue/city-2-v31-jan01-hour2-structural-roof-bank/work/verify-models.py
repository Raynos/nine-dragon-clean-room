import json,struct,pathlib,zipfile,io,hashlib,sys
import numpy as np
from collections import defaultdict
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
prefix=''
result={}
for name in ['models']:
 p=root/name; glbs=[]
 for f in sorted(p.rglob('*.glb')): glbs.append((str(f.relative_to(p)),f.read_bytes()))
 for f in sorted(p.glob('*.zip')):
  with zipfile.ZipFile(f) as z:
   for n in sorted(z.namelist()):
    if n.endswith('.glb'): glbs.append((f.name+'!'+n,z.read(n)))
 rows=[]
 source=json.load(open(root/'models/model-validation.json')); expected={x['file']:x for x in source['assets']}
 for n,b in glbs:
  magic,ver,length=struct.unpack_from('<4sII',b)
  assert magic==b'glTF' and ver==2 and length==len(b),(name,n,'header')
  jlen,jtype=struct.unpack_from('<I4s',b,12); assert jtype==b'JSON'
  d=json.loads(b[20:20+jlen]); blen,btype=struct.unpack_from('<I4s',b,20+jlen); assert btype==b'BIN\x00' and 28+jlen+blen==len(b)
  raw=b[28+jlen:]; tri=0; zero=0; repeated=0; minarea=float('inf'); geom_parts=[]
  def acc(i):
   a=d['accessors'][i]; v=d['bufferViews'][a['bufferView']]
   dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]); c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
   off=v.get('byteOffset',0)+a.get('byteOffset',0); stride=v.get('byteStride',dt.itemsize*c)
   assert off+max(0,a['count']-1)*stride+c*dt.itemsize<=v.get('byteOffset',0)+v['byteLength']<=len(raw)
   return np.ndarray((a['count'],c),dtype=dt,buffer=raw,offset=off,strides=(stride,dt.itemsize))
  for m in d['meshes']:
   for v in m['primitives']:
    assert v.get('mode',4)==4
    pos=acc(v['attributes']['POSITION']); ix=acc(v['indices']).astype(np.int64).reshape(-1,3)
    assert np.isfinite(pos).all() and ix.min()>=0 and ix.max()<len(pos)
    if "NORMAL" in v["attributes"]:
     nrm=acc(v["attributes"]["NORMAL"]).astype(float); nn=np.linalg.norm(nrm,axis=1); assert np.isfinite(nrm).all() and np.allclose(nn,1,atol=1e-4),(name,n,"normal length")
     cross=np.cross(pos[ix[:,1]].astype(float)-pos[ix[:,0]],pos[ix[:,2]].astype(float)-pos[ix[:,0]]); assert (np.sum(cross[:,None,:]*nrm[ix],axis=2)>=-1e-7).all(),(name,n,"normal winding")
    geom_parts.append(pos[ix].astype(float))
    tri+=len(ix); repeated+=int(((ix[:,0]==ix[:,1])|(ix[:,1]==ix[:,2])|(ix[:,2]==ix[:,0])).sum())
    a=np.linalg.norm(np.cross(pos[ix[:,1]].astype(float)-pos[ix[:,0]],pos[ix[:,2]].astype(float)-pos[ix[:,0]]),axis=1)
    zero+=int((a<=1e-12).sum()); minarea=min(minarea,float(a.min()))
    rawfacets=np.concatenate(geom_parts); xyz=rawfacets.reshape(-1,3)
  expect=expected[n]; lo=np.array(expect['localBounds']['min']);hi=np.array(expect['localBounds']['max'])
  assert np.allclose(lo,xyz.min(axis=0),atol=1e-5) and np.allclose(hi,xyz.max(axis=0),atol=1e-5)
  # Weld actual exported triangle soup vertices for geometric manifold proof. No zero-area or duplicated oriented edge.
  welded,weldmap=np.unique(np.round(xyz,6),axis=0,return_inverse=True);f=weldmap.reshape(-1,3)
  e=defaultdict(int);de=defaultdict(int)
  for a,b0,c in f:
   for x,y in [(a,b0),(b0,c),(c,a)]:e[tuple(sorted((x,y)))]+=1;de[(x,y)]+=1
  assert all(n==2 for n in e.values()) and all(n==1 and de[(b0,a)]==1 for (a,b0),n in de.items())
  top=np.all(np.abs(rawfacets[:,:,1]-hi[1])<1e-5,axis=1);area=np.cross(rawfacets[:,1]-rawfacets[:,0],rawfacets[:,2]-rawfacets[:,0])[:,1]/2;assert (area[top]>0).all()
  expected_area=(hi[0]-lo[0])*(hi[2]-lo[2]);top_area=area[top].sum();assert abs(top_area-expected_area)<max(2e-5,expected_area*1e-6),(name,n,top_area,expected_area)
  xyz=(xyz-xyz.min(axis=0))/np.maximum(xyz.max(axis=0)-xyz.min(axis=0),1e-12)
  facets=xyz.reshape(-1,3,3)
  faces=sorted(tuple(sorted(tuple(row) for row in np.round(face,5))) for face in facets)
  geo=hashlib.sha256(repr(faces).encode()).hexdigest()
  rows.append(dict(normalized_geometry_sha256=geo,file=n,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),triangles=tri,zero_area_triangles=zero,repeated_index_triangles=repeated,min_double_area=minarea,exportedWeldedManifold=True,weldedVertices=len(welded),sourceTopAreaM2=expected_area,exportedTopPlaneAreaM2=float(top_area),sourceBoundsMaxErrorM=float(max(np.abs(lo-rawfacets.reshape(-1,3).min(axis=0)).max(),np.abs(hi-rawfacets.reshape(-1,3).max(axis=0)).max()))))
 result[name]={'files':rows,'glb_count':len(rows),'triangles_sum_across_exports':sum(x['triangles'] for x in rows),'zero_area_triangles':sum(x['zero_area_triangles'] for x in rows),'unique_binary_hashes':len(set(x['sha256'] for x in rows))}


files=result['models']['files']
priorpaths=[root/'prior/h22.json',root/'prior/h24-roof.json',root/'prior/h24-housing.json']
prior=[json.load(open(p))for p in priorpaths]
allprior=[]
for x in prior:
 for k,v in x.items():
  if k!='_audit' and isinstance(v,dict) and isinstance(v.get('files'),list):allprior+=v['files']
old={v['normalized_geometry_sha256']for v in allprior if 'normalized_geometry_sha256'in v};oldBin={v['sha256']for v in allprior if 'sha256'in v}
overlap=[f['file']for f in files if f['normalized_geometry_sha256']in old or f['sha256']in oldBin]
assert len(files)==10==len({f['sha256']for f in files})==len({f['normalized_geometry_sha256']for f in files}) and not overlap and all(f['zero_area_triangles']==0 and f['repeated_index_triangles']==0 for f in files)
result['_audit']={'count':10,'priorComparedUniqueGeometry':len(old),'priorComparedBinary':len(oldBin),'normalizedOrBinaryOverlap':overlap,'zeroArea':sum(x['zero_area_triangles']for x in files),'repeatedIndices':sum(x['repeated_index_triangles']for x in files),'triangles':sum(x['triangles']for x in files),'scope':'All exact source local bounds/top areas and welded manifold verified from independent exported binary; prior H22 plus first H24 roof and housing receipts compared; integrator may compare all art batches.'}
print(json.dumps(result,indent=2))
