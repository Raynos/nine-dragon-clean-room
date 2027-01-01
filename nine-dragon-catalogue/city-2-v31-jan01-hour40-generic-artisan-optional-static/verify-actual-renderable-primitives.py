"""Actual raw GLB mesh/primitive occurrence count before culling (one opaque pass).
No GPU draw count, runtime grouping, renderer sorting, FPS or source integration claim."""
from pathlib import Path
import json, struct, hashlib
D=Path(__file__).resolve().parent
G=D.parent/'city-2-v31-jan01-hour40-generic-layered-weathered-districts'
V=json.loads((D/'generic-static-variant-manifest.json').read_text())
M=json.loads((G/'generic-model-manifest.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
def count(path,digest):
 b=path.read_bytes();assert sha(b)==digest
 magic,ver,total,jn,jt=struct.unpack_from('<4sIIII',b)
 assert (magic,ver,total,jt)==(b'glTF',2,len(b),0x4e4f534a)
 j=json.loads(b[20:20+jn]); assert len(j['scenes'])==1
 rows=[]
 def visit(i):
  n=j['nodes'][i]
  for x in n.get('children',[]):visit(x)
  if 'mesh' not in n:return
  assert not n.get('extensions',{}).get('EXT_mesh_gpu_instancing')
  assert 'skin' not in n and not n.get('weights')
  prim=j['meshes'][n['mesh']]['primitives'];assert len(prim)==1
  for p in prim:
   assert p.get('mode',4)==4 and 'indices' in p
   assert 'targets' not in p
   mat=j['materials'][p['material']];assert mat.get('alphaMode','OPAQUE')=='OPAQUE'
   ix=j['accessors'][p['indices']];assert ix['count']%3==0
   rows.append((n['mesh'],p['material'],ix['count']//3,j['accessors'][p['attributes']['POSITION']]['count']))
 for index in j['scenes'][j.get('scene',0)]['nodes']:visit(index)
 return dict(actualRenderableMeshOccurrences=len(rows),actualSingleIndexedOpaquePrimitiveOccurrences=len(rows),actualTriangleOccurrences=sum(x[2] for x in rows),actualVertexOccurrences=sum(x[3]for x in rows),distinctMaterialCount=len({x[1]for x in rows}),sameArtGLBBytes=len(b),sameArtSHA256=digest)
rows=[]
for x in V['sameArtVariants']:
 m=next(y for y in M['models']if y['model']==x['sameCanonicalModel'])
 a=count(G/'models'/x['sameCanonicalModel'],m['sha256'])
 c=count(D/'models'/x['sameArtOptionalVariant'],x['variantSHA256'])
 assert a['actualTriangleOccurrences']==c['actualTriangleOccurrences']==x['originalActualTriangles']
 assert a['distinctMaterialCount']==c['distinctMaterialCount']
 q=a['actualSingleIndexedOpaquePrimitiveOccurrences'];v=c['actualSingleIndexedOpaquePrimitiveOccurrences'];assert q==x['originalClosedPartCount'] and v==x['actualStaticOpaqueMeshGroups'] and v<q
 rows.append(dict(canonicalModel=x['sameCanonicalModel'],sameArtStaticVariant=x['sameArtOptionalVariant'],canonical=a,variant=c,unbatchedSinglePassPotentialDrawReduction=q-v,unbatchedSinglePassPotentialDrawReductionPercent=(q-v)/q*100))
q=sum(x['canonical']['actualSingleIndexedOpaquePrimitiveOccurrences']for x in rows);v=sum(x['variant']['actualSingleIndexedOpaquePrimitiveOccurrences']for x in rows)
out=dict(scope='Actual independent decoded standard indexed opaque GLB renderable mesh/primitive counts across current canonical and same-art ordered static variants. Without geometry instancing/culling or batching and assuming 1 indexed draw per opaque primitive in a single pass, these are potential draw submissions. Actual renderer draw calls, multipass/shadows, occlusion, shader sorting and FPS remain untested. No source or gameplay claim.',actualTriangleOccurrences=sum(x['canonical']['actualTriangleOccurrences']for x in rows),originalPrimitiveOccurrences=q,staticPrimitiveOccurrences=v,potentialReduction=q-v,potentialReductionPercent=(q-v)/q*100,models=rows)
(D/'independent-actual-renderable-primitives-QA.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v for k,v in out.items()if k!='models'},indent=2))
