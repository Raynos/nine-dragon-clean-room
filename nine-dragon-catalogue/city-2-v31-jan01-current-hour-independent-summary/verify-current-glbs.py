import json,struct,pathlib,zipfile,io,hashlib,sys
import numpy as np
from collections import defaultdict
root=pathlib.Path('.')
paths={'housing':pathlib.Path('/tmp/nd2-housing-rebuild/publish'),'roof':pathlib.Path('/tmp/nd2-roof-rebuild/publish/models'),'piers':pathlib.Path('nd2-jan01-root/piers/models')}
result={}
for name,p in paths.items():
 glbs=[]
 for f in sorted(p.rglob('*.glb')): glbs.append((str(f.relative_to(p)),f.read_bytes()))
 for f in sorted(p.glob('*.zip')):
  with zipfile.ZipFile(f) as z:
   for n in sorted(z.namelist()):
    if n.endswith('.glb'): glbs.append((f.name+'!'+n,z.read(n)))
 rows=[]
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
    xyz=np.concatenate(geom_parts).reshape(-1,3)
  xyz=(xyz-xyz.min(axis=0))/np.maximum(xyz.max(axis=0)-xyz.min(axis=0),1e-12)
  facets=xyz.reshape(-1,3,3)
  faces=sorted(tuple(sorted(tuple(row) for row in np.round(face,5))) for face in facets)
  geo=hashlib.sha256(repr(faces).encode()).hexdigest()
  rows.append(dict(normalized_geometry_sha256=geo,file=n,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),triangles=tri,zero_area_triangles=zero,repeated_index_triangles=repeated,min_double_area=minarea))
 result[name]={'files':rows,'glb_count':len(rows),'triangles_sum_across_exports':sum(x['triangles'] for x in rows),'zero_area_triangles':sum(x['zero_area_triangles'] for x in rows),'unique_binary_hashes':len(set(x['sha256'] for x in rows))}
all_files=[(name,f) for name,p in result.items() for f in p['files']]
sha_groups=defaultdict(list); mesh_groups=defaultdict(list)
for name,f in all_files:
 sha_groups[f['sha256']].append(name+'/'+f['file'])
 mesh_groups[f['normalized_geometry_sha256']].append(name+'/'+f['file'])
result['_audit']={'glb_count':len(all_files),'distinct_binary_sha256':len(sha_groups),'repeated_binary':{k:v for k,v in sha_groups.items() if len(v)>1},'repeated_normalized_geometry':{k:v for k,v in mesh_groups.items() if len(v)>1},'triangles_across_exports':sum(f['triangles'] for _,f in all_files),'zero_area_triangles':sum(f['zero_area_triangles'] for _,f in all_files),'repeated_index_triangles':sum(f['repeated_index_triangles'] for _,f in all_files)}
assert result['_audit']['zero_area_triangles']==0 and result['_audit']['repeated_index_triangles']==0
assert len(all_files)==len(sha_groups)==len(mesh_groups), result['_audit']
prior=[]
for q in pathlib.Path('/tmp/nd2-housing-rebuild/prior/normalized').glob('*.json'):
 d=json.load(q.open())
 for family,a in d.items():
  if isinstance(a,dict) and 'files' in a:prior.extend(a['files'])
pg={x['normalized_geometry_sha256'] for x in prior}; pb={x['sha256'] for x in prior}; assert len(pg)==651 and len(pb)==651
assert not pg & set(mesh_groups) and not pb & set(sha_groups)
result['_audit'].update({'priorDistinctNormalized':len(pg),'priorDistinctBinary':len(pb),'priorNormalizedOverlap':0,'priorBinaryOverlap':0,'combinedUniqueRepresentativeModels':len(pg)+len(all_files),'scope':'Only H10–22 plus recovered H23 B and current January 1 batch. No repeated placement, LOD or recolor inflation; not all art branch inventory.'})
print(json.dumps(result,indent=2))
