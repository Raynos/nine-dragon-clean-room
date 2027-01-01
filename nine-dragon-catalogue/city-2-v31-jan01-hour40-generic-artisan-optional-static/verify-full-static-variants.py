"""Independent actual binary canonical→same opaque static per-material comparison.
No source data, no runtime benchmark or source fit."""
from pathlib import Path
import hashlib,struct,json,numpy as np
D=Path(__file__).parent;G=D.parent/'city-2-v31-jan01-hour40-generic-layered-weathered-districts';sha=lambda b:hashlib.sha256(b).hexdigest()
old=json.load(open(G/'generic-model-manifest.json'));new=json.load(open(D/'generic-static-variant-manifest.json'))
def actual(path,digest):
 raw=path.read_bytes();assert sha(raw)==digest
 magic,v,total=struct.unpack_from('<4sII',raw,0);assert(magic,v,total)==(b'glTF',2,len(raw))
 n,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a
 j=json.loads(raw[20:20+n]);l,t=struct.unpack_from('<II',raw,20+n);assert t==0x004e4942;bin=raw[28+n:28+n+l];assert len(bin)==l
 def v(i):q=j['bufferViews'][i];return bin[q.get('byteOffset',0):q.get('byteOffset',0)+q['byteLength']]
 def a(i):
  q=j['accessors'][i];return np.frombuffer(v(q['bufferView']),dtype={5126:'<f4',5125:'<u4'}[q['componentType']],count=q['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[q['type']],offset=q.get('byteOffset',0)).reshape(q['count'],-1)
 acc={};sequence=[];seqh=hashlib.sha256()
 for nd in j['nodes']:
  mm=np.array(nd.get('matrix',np.eye(4).T.reshape(-1)),dtype='f8').reshape(4,4).T
  for pr in j['meshes'][nd['mesh']]['primitives']:
   at=pr['attributes'];P=a(at['POSITION']).astype('f8');N=a(at['NORMAL']).astype('f8');U=a(at['TEXCOORD_0']).astype('f8');I=a(pr['indices']).reshape(-1,3)
   # Canonical applies its original part pose; static variant already stores
   # the exact transformed normal in float32, don't renormalize a second time.
   if 'matrix' in nd:P=P@mm[:3,:3].T+mm[:3,3];N=N@np.linalg.inv(mm[:3,:3]);N/=np.linalg.norm(N,axis=1)[:,None]
   f=np.concatenate([P,N,U],axis=1).astype('<f4')[I].reshape(-1,8);f[f==0]=0
   acc.setdefault(pr['material'],[]).append(f)
   t=f.reshape(-1,3,8); ids=np.full((len(t),1),pr['material'],dtype='<u4');seqh.update(np.concatenate([ids,t.reshape(len(t),24).view('<u4')],axis=1).astype('<u4').tobytes())
 return j, [v(x['bufferView']) for x in j['images']],{k:np.concatenate(x)for k,x in acc.items()},seqh.hexdigest()
rows=[];guardmanifest=[]
for r in new['sameArtVariants']:
 c=next(a for a in old['models']if a['model']==r['sameCanonicalModel']);assert r['canonicalSHA256']==c['sha256'];J,P,A,SA=actual(G/'models'/c['model'],c['sha256']);K,Q,B,SB=actual(D/'models'/r['sameArtOptionalVariant'],r['variantSHA256'])
 for key in ['materials','textures','samplers']:assert J[key]==K[key]
 assert P==Q and A.keys()==B.keys() and SA==SB;ms=[]
 for k in A:
  assert A[k].shape==B[k].shape and np.array_equal(A[k],B[k]),(r['sameCanonicalModel'],k,np.max(np.abs(A[k]-B[k])))
  ms.append({'materialIndex':k,'actualTriangles':len(A[k])//3,'exactFloat32WorldPositionsNormalsUVAndTriangleOrderSHA256':sha(A[k].tobytes())})
 assert len(K['nodes'])==len(K['meshes'])==r['actualStaticOpaqueMeshGroups']
 rows.append({'canonicalModel':c['model'],'canonicalSHA256':c['sha256'],'sameArtVariant':r['sameArtOptionalVariant'],'variantSHA256':r['variantSHA256'],'originalComponents':r['originalClosedPartCount'],'staticMeshGroups':r['actualStaticOpaqueMeshGroups'],'actualTriangles':sum(x['actualTriangles']for x in ms),'allActualFloat32WorldTriangleAttributesPerMaterialEqual':True,'exactGlobalTriangleMaterialOrderSHA256':SA,'allActualGlobalTriangleMaterialAndAttributesOrderExact':True,'allActualPNGBytesAndMaterialRecordsExact':True,'groups':ms})
 guardmanifest.append({'model':r['sameArtOptionalVariant'],'sha256':r['variantSHA256'],'actualInstanceTriangleCount':r['originalActualTriangles'],'independentGenericLocalClearanceBoxes':c['independentGenericLocalClearanceBoxes']})
 print(c['model'],len(A),sum(len(x)//3 for x in A.values()),'EXACT',flush=True)
(D/'independent-actual-static-variant-equivalence-QA.json').write_text(json.dumps({'scope':'Exact independent raw GLB canonical transformed float32 world triangle attribute (position/normal/UV), per-material triangle order, original material records, samplers, textures and decoded embedded PNG bytes. Canonical component pose authority retained separately. No source data, fit/install or runtime FPS/draw count claim.','sameArtVariants':rows},indent=2)+'\n')
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'Same-art static only, derived unchanged generic route clearance inputs from canonical local authority','models':guardmanifest},indent=2)+'\n')
