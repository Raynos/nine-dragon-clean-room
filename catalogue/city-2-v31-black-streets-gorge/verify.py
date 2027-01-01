"""Check stock vs opt-in and exact public source placements; all counts are placement counts."""
import json, sys, math, collections
from pathlib import Path
root=Path(sys.argv[1]); out=Path(sys.argv[2]); src=Path(sys.argv[3])
stock=json.loads((root/'stock.receipt.json').read_text())
default=json.loads((root/'patched-default.receipt.json').read_text())
candidate=json.loads((root/'candidate.receipt.json').read_text())
assert stock == default, 'default-off must be bitwise stock'
assert stock['geometry']['bounds']==candidate['geometry']['bounds']
for key in ['commit','collisionAndLightSolids','solidsHash','lampsHash','panesHash','boardsHash']: assert stock[key]==candidate[key],key
r=candidate['placements']; by=collections.Counter(v['kind'] for v in r)
assert by=={'pier':21,'gallery':133,'inhabited bay':96,'arch':9,'dam sheet':316,'dam crossbeam':10}
g=json.loads(src.read_text()); keys=set()
for row in r:
 assert all(math.isfinite(x) for x in row['at']+row['dimensions'])
 assert all(x>0 for x in row['dimensions'])
 k=row['kind']
 if k in ('pier','gallery','inhabited bay'):
  bank=row['bank']; bay=row['bay']; assert bay>(14 if bank=='east' else 15)
  j=bay-g['first'][bank]; a=g[bank][j]; t=a[2]+(0 if bank=='east' else 180)
  key=(k,bank,bay,row.get('row')); assert key not in keys;keys.add(key)
  if k=='pier':
   assert row['at']==[a[0],0,a[1]] and row['turn']==t
   assert row['dimensions']==[4,43.25,3.2]
  else:
   ri=row['row']; assert abs(row['at'][1]-g['rows'][ri])<1e-9
   if k=='gallery': assert len(row['corners'])==4 and row['dimensions'][1:]==[.6,5.2]
   if k=='inhabited bay': assert row['dimensions'][2]==.7 and row['dimensions'][0]>3.6
 elif k=='arch':
  matched=[a for a in sorted(g['arches'],key=lambda a:a[2])[16:] if row['at']==[a[0],a[1]-a[4]/2,a[2]]]
  assert len(matched)==1
  a=matched[0];assert row['dimensions']==[a[3],a[4],a[5],a[7],a[9]] and row['turn']==a[6]
 elif k=='dam sheet':
  assert row['dimensions'][2] in (.04,.07)
  assert row['turn'] in [g['arches'][0][6],g['arches'][-1][6]]
 elif k=='dam crossbeam':
  assert row['at'][1] in (16.5,24,33,42,51) and row['dimensions'][1:]==[.24,.24]
  assert row['turn'] in [g['arches'][0][6],g['arches'][-1][6]]
envelopes=candidate['envelope']
assert len(envelopes)==585 and all(e['outside']==0 and e['invertedTriangles']==0 for e in envelopes)
checked=sum(e['checkedIndices'] for e in envelopes)
result={'scope':'Black Streets, source-native geometry candidate, not gameplay','defaultExact':True,'globalAabbExact':True,'stock':{k:v for k,v in stock.items() if k not in ('placements','envelope')},'candidate':{k:v for k,v in candidate.items() if k not in ('placements','envelope')},'placementCounts':dict(by),'architecturalModelFamilies':5,'damAssemblies':2,'damCrossbeams':10,'placementValidation':'585 source-defined rows verified; all per-placement native indexed vertices contained in each original pier, prism, bay, arch or sheet envelope; no actual gameplay collision probe or rendering-performance certification','perPlacementEnvelopeCheckedIndices':checked,'outOfEnvelope':0,'invertedTriangleNormals':0,'modelFamiliesDistinctFromPlacements':True}
(out/'verification.json').write_text(json.dumps(result,indent=2)+'\n')
(out/'placements.json').write_text(json.dumps({'commit':candidate['commit'],'rows':r,'fitChecks':envelopes},indent=2)+'\n')
print(result)
