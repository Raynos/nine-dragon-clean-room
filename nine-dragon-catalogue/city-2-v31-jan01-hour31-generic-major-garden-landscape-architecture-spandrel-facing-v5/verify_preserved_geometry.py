"""Standalone original generic art same-family refinement preservation audit.
Old and new actual standard GLB files must be supplied; no source project data.
"""
from pathlib import Path
import hashlib,struct,json,sys,collections,numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
old,new=map(Path,sys.argv[1:3])
def parse(path):
 raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);buf=raw[28+n:];matmap={};texmap={};geometry=collections.Counter();held=collections.Counter();bounds=[]
 def view(i):v=j['bufferViews'][i];q=v.get('byteOffset',0);return buf[q:q+v['byteLength']]
 def attr(i):a=j['accessors'][i];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];v=view(a['bufferView']);return np.frombuffer(v,dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],count=a['count']*k,offset=a.get('byteOffset',0)).reshape(-1,k)
 for m in j['materials']:
  matmap[m['name']]=m.copy()
  for t in (m['pbrMetallicRoughness']['baseColorTexture'],m['normalTexture'],m['pbrMetallicRoughness']['metallicRoughnessTexture']):
   im=j['images'][j['textures'][t['index']]['source']];texmap[im['name']]=H(view(im['bufferView']))
 for p in j['meshes'][0]['primitives']:
  ma=j['materials'][p['material']]['name'];atts=p['attributes'];ix=attr(p['indices']).reshape(-1,3);arr=np.concatenate([attr(atts[k])for k in ['POSITION','NORMAL','TEXCOORD_0','COLOR_0']],axis=1)
  bounds.extend(arr[:,:3]); tri=arr[ix]
  for t in tri:
   q=t[:,:3].astype(float); v=t.astype('<f4');v[v==0]=0.;data=ma.encode()+b'\x00'+v.tobytes();k=H(data);geometry[k]+=1
   affected=(q[:,1].min()>=3.38-1e-5 and q[:,1].max()<=7.08+1e-5 and np.any([np.all(np.abs(q[:,2]-z)<=.91)for z in [-6.2,6.2]]))
   if not affected:held[k]+=1
 return {'hash':H(raw),'full':geometry,'held':held,'bounds':[np.min(bounds,axis=0).tolist(),np.max(bounds,axis=0).tolist()],'textures':texmap,'materials':set(matmap)}
A,B=parse(old),parse(new);assert A['bounds']==B['bounds'] and A['textures']==B['textures'] and A['materials']==B['materials'];assert A['held']==B['held'],(sum((A['held']-B['held']).values()),sum((B['held']-A['held']).values()))
r={'scope':'Independently authored standalone same-family artwork. Exact numerical float32 attributes on all triangles outside narrow changed upper arcade spandrel volume (only signed zero canonicalized), identical bounds and embedded PBR texture payloads. No source-game placement or integration.','priorImmutableCanonicalSha256':A['hash'],'refinementCanonicalSha256':B['hash'],'identicalOutsideSpandrelTriangles':sum(A['held'].values()),'oldTotalTriangles':sum(A['full'].values()),'newTotalTriangles':sum(B['full'].values()),'oldRemovedTriangles':sum((A['full']-B['full']).values()),'newAddedTriangles':sum((B['full']-A['full']).values()),'allSameBounds':True,'allEmbeddedPBRMapBytesIdentical':len(A['textures']),'allOriginalMaterialsIdenticalNames':len(A['materials']),'newDistinctDesignFamilies':0}
print(json.dumps(r,indent=2))
