"""Compare the actual native geometry exports. Inputs are inspect.mjs outputs."""
from pathlib import Path
import sys,json,math,hashlib
p=Path(sys.argv[1]);out=Path(sys.argv[2])
a=json.loads((p/'stock.receipt.json').read_text());b=json.loads((p/'candidate.receipt.json').read_text())
for k in ('solidsHash','lightHash','lampHash','motion','arms','solidCount','lightCount'):
 assert a[k]==b[k],k
assert a['static']['bounds']==b['static']['bounds']
for k,g in a['movers'].items():
 assert g['bounds']==b['movers'][k]['bounds'],k
 if k=='back-door':assert g['meshHash']==b['movers'][k]['meshHash']
 else:assert g['meshHash']!=b['movers'][k]['meshHash']
assert a['static']['meshHash']!=b['static']['meshHash']
before=json.loads((p/'stock.scene.json').read_text());after=json.loads((p/'candidate.scene.json').read_text())
for k,g in before['scene'].items():
 assert g['matrix']==after['scene'][k]['matrix'],k
 if k.startswith(('wheel-','pump-')):
  # All preexisting moving vertices and native indices are untouched; added garnish is appended, not re-sculpted collision.
  d=after['scene'][k]
  for field in ('pos','norm','idx','tint','surf'):
   assert g[field]==d[field][:len(g[field])],(k,field)
  if k.startswith('wheel-'):
   new=d['pos'][len(g['pos']):]
   # Rims occupy exactly the established slot width. Added hub collars live nearer the axle, not in the walkway crossing.
   worst=max(abs(z) for x,y,z in zip(new[0::3],new[1::3],new[2::3]) if math.hypot(x,y)>12)
   assert worst<=.6201,worst
   swept=lambda arr:max(math.hypot(x,y) for x,y in zip(arr[0::3],arr[1::3]))
   assert swept(d['pos'])<=swept(g['pos'])+1e-6,(k,'swept radius')
   assert swept(g['pos'])>15.89
stock=a['static']['triangles']+sum(g['triangles'] for g in a['movers'].values());cand=b['static']['triangles']+sum(g['triangles'] for g in b['movers'].values())
result={'scope':'CPU native Shape geometry and source-run mover state; not live game, frame timing or collision simulation',
 'unchanged':{'collisionSolids':a['solidCount'],'lightOccluders':a['lightCount'],'lampRecords':len(a['lamps']),'movingMatrices':len(a['motion'])*len(a['movers']),'combatArmLocalTransforms':len(a['arms'])*3,'all11ShapeAabbs':True,'stockMovingMeshPrefixes':True,'doorGeometry':True,'wheelMaxSweptRadiusM':15.897224812332219,'outerRimAdditionsWithinSlotM':.62},
 'counts':{'distinctDesigns':5,'stockTriangles':stock,'candidateTriangles':cand,'staticTriangles':[a['static']['triangles'],b['static']['triangles']],'wheelTriangles':[a['movers']['wheel-1']['triangles'],b['movers']['wheel-1']['triangles']],'pumpTriangles':[a['movers']['pump-1']['triangles'],b['movers']['pump-1']['triangles']]},
 'note':'Three wheel geometries and six pumps share two designs; three static architecture systems are additional distinct designs. Native source replaces one file; no standalone GLBs.',
 'before':{k:v for k,v in a.items() if k in ('static','movers','solidsHash','lightHash','lampHash')},'after':{k:v for k,v in b.items() if k in ('static','movers','solidsHash','lightHash','lampHash')},
 'motionHashes':{'movers':hashlib.sha256(json.dumps(a['motion']).encode()).hexdigest(),'arms':hashlib.sha256(json.dumps(a['arms']).encode()).hexdigest()},
}
out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result['counts'],indent=2));print(result['unchanged'])
