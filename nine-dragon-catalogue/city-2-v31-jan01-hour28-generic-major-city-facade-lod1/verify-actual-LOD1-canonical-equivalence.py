"""Verify independently decoded generic same-art LOD1 against actual canonical GLBs."""
from pathlib import Path
import hashlib, json, struct
import numpy as np
D=Path(__file__).resolve().parent; G=D.parent/'generic-architecture'
sha=lambda x:hashlib.sha256(x).hexdigest()
manifest=json.loads((D/'generic-model-manifest.json').read_text()); canon={x['model']:x for x in json.loads((G/'generic-model-manifest.json').read_text())['models']}
def load(path,digest):
 b=path.read_bytes();assert sha(b)==digest; n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]);ln=struct.unpack_from('<I',b,20+n)[0];return j,b[28+n:28+n+ln]
def view(j,b,i):
 q=j['bufferViews'][i];start=q.get('byteOffset',0);return b[start:start+q['byteLength']]
def arr(j,b,i):
 a=j['accessors'][i];n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t={5126:'<f4',5125:'<u4'}[a['componentType']];return np.frombuffer(view(j,b,a['bufferView']),t, count=a['count']*n,offset=a.get('byteOffset',0)).reshape(-1,n)
allow={'zinc-slope-sheet','rust-slope-sheet','celadon-tile','cobalt-tile','ivory-tile','red-relief-tile','cream-arch-voussoir','brick-arch-voussoir'}
rows=[]
for v in manifest['models']:
 c=canon[v['sameCanonicalModel']]; A,a=load(G/'models'/c['model'],c['sha256']); B,b=load(D/'models'/v['model'],v['sha256'])
 for k in ('materials','samplers','textures','scene'):assert A[k]==B[k],k
 assert all(view(A,a,x['bufferView'])==view(B,b,y['bufferView']) for x,y in zip(A['images'],B['images'],strict=True))
 assert [x['nodes'] for x in A['scenes']]==[x['nodes'] for x in B['scenes']]
 assert A['nodes']==B['nodes'];assert c['independentGenericLocalClearanceBoxes']==v['independentGenericLocalClearanceBoxes']; changed=set(); maxbound=0.; untouched=0; changednodes=0; trisA=trisB=0
 for n,m in zip(A['nodes'],B['nodes'],strict=True):
  x=A['meshes'][n['mesh']];y=B['meshes'][m['mesh']];assert x['name']==y['name'];p=x['primitives'][0];q=y['primitives'][0];assert p['material']==q['material'] and p['mode']==q['mode']
  def at(J,K,z):return {k:arr(J,K,i) for k,i in z['attributes'].items()} | {'indices':arr(J,K,z['indices'])}
  U,V=at(A,a,p),at(B,b,q); M=np.array(n['matrix']).reshape(4,4).T; P=U['POSITION']@M[:3,:3].T+M[:3,3];Q=V['POSITION']@M[:3,:3].T+M[:3,3];err=max(np.max(np.abs(P.min(0)-Q.min(0))),np.max(np.abs(P.max(0)-Q.max(0))));maxbound=max(maxbound,err);trisA+=len(U['indices'])//3;trisB+=len(V['indices'])//3
  if any(not np.array_equal(U[k],V[k]) for k in U): changed.add(x['name'].removesuffix('-metre-UV'));changednodes+=1;assert len(V['indices'])<len(U['indices']),x['name']
  else:untouched+=1
 assert changed<=allow,changed;assert trisA==c['actualInstanceTriangleCount'] and trisB==v['actualInstanceTriangleCount']
 rows.append(dict(canonical=c['model'],variant=v['model'],canonicalSHA256=c['sha256'],variantSHA256=v['sha256'],canonicalTriangles=trisA,variantTriangles=trisB,triangleReduction=1-trisB/trisA,unchangedComponentGeometryCount=untouched,simplifiedComponentCount=changednodes,exactMaterialTextureBytes=True,exactAllComponentMatrices=True,changedStyles=sorted(changed),maximumActualWorldComponentBoundsDeltaMetres=maxbound))
 print(c['model'],trisA,trisB,changed,maxbound)
assert all(r['maximumActualWorldComponentBoundsDeltaMetres']<=1e-6 for r in rows), rows
(D/'independent-actual-LOD1-canonical-equivalence-QA.json').write_text(json.dumps({'scope':'Actual source-neutral canonical vs same-art LOD1 independently decoded; all materials, PBR image bytes, component poses, scene membership, all unchanged component arrays exact; only declared arch segment count, corrugation and tile simplifications. Not a runtime performance benchmark or actual source fit.','models':rows,'allPass':True,'totalCanonicalTriangles':sum(r['canonicalTriangles']for r in rows),'totalLODTriangles':sum(r['variantTriangles']for r in rows)},indent=2)+'\n')
