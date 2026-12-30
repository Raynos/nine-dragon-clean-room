"""Generate five CONDITIONAL White Wards commissioning cohorts, not model placements."""
import json,gzip,sys,collections,pathlib
p=pathlib.Path(sys.argv[1]);rows=json.load(gzip.open(p/'remaining-uncovered-eligible.json.gz'))
ww=[x for x in rows if x['group']=='4931']
area=lambda x:4*max(x['half'][0]*x['half'][1],x['half'][0]*x['half'][2],x['half'][1]*x['half'][2])
systems=[
 ('01-native-blindback-register-recess',lambda x:x['paint']['as']==80,'Wide vertical blindback inset seam/rib system, using actual window/rail/worker guards and already-mapped material carrier as baseline. Do not repeat material-only trial; keep stock source threshold and phase.'),
 ('02-floor-slab-soffit-shadow-course',lambda x:x['paint']['as']==18,'Deep-appearing but bounded rim/underside relief for actual floor slabs, stock upper walk surface byte exact; no added platform or collision. Validate visible underside and slab-edge owner normals.'),
 ('03-phased-dwelling-spandrel-reframe',lambda x:64<=x['paint']['as']<=79,'Guarded broad recessed housing spandrels and shade-bearing reveals, original 3m phase, window, worker cut/fixture, household emission IDs. This is not another generic body or synthetic façade.'),
 ('04-cast-core-joint-transfer-panel',lambda x:x['paint']['as']==16 and x['shape']=='box','Stamp only full-height broad cast core panels / horizontal transfer joints, with original OBB retained and real aperture/roof exclusion. Skip small connector trim.'),
 ('05-arched-shoulder-and-keystone-return',lambda x:x['paint']['as']==16 and x['shape']=='arch','For actual arch shoulders, prove stock native section and aperture first; retain inner cut, top/walk surface and box perimeter. No opaque closing of arch openings or connector duplicates.')
]
out=[]
for name,fn,brief in systems:
 items=[r for r in ww if fn(r)];broad=[r for r in items if area(r)>=30 and max(r['half'])>=1.5]
 seen=[r for r in broad if r['clearFarSamples']>0]
 # Only the actual clear first-hit measured source evidence is a plausible current screen priority.
 def order(r):return (-r['clearFarSamples'],-area(r),r['row'],r['key'])
 out.append(dict(id=name,brief=brief,allEligibleRows=len(items),broadEnvelopeRows=len(broad),sumLargestBroadFaceAreaM2=round(sum(area(r) for r in broad),3),priorMaterialCount=sum(r['priorMaterial'] for r in items),actualClearFarSamples=sum(r['clearFarSamples'] for r in seen),actualRankedRows=len(seen),actualRankedKeys=[r['key'] for r in sorted(seen,key=order)],unobservedBroadRows=len(broad)-len(seen),allBroadKeys=[r['key'] for r in sorted(broad,key=order)],scope='Conditional exact existing source cohort, no produced or accepted geometry. Largest-face area is sum of owner envelope maxima, not visible area, opaque area, unique architecture or installed models. Require new actual route/archive source lens with first-hit true exposure before commissioning unobserved rows.'))
(p/'conditional-system-cohorts.json.gz').write_bytes(gzip.compress(json.dumps(out,separators=(',',':')).encode(),compresslevel=9))
# Per-lens coverage distribution, preserve separate view-sample sums rather than pretending unique city-pixel estimates.
all=json.load(gzip.open(p/'all-native-owner-reconciliation.json.gz'));lens=collections.defaultdict(collections.Counter)
for r in all:
 for a in r['actualSourceSamples']:
  if a['nearCell'] or a['possibleCards130'] or a['skyline']:continue
  c=lens[(r['group'],a['lens'])]
  c.update(allClearFarSamples=a['pixels'])
  if r['class'].startswith('uncovered'):c.update(remainingClearFarSamples=a['pixels'],remainingClearFarWallSamples=a['wallPixels'])
  else:c.update(priorOrHeldClearFarSamples=a['pixels'])
(p/'per-lens-coverage.json').write_text(json.dumps([dict(group=g,lens=l,**c) for (g,l),c in sorted(lens.items())],indent=2)+'\n')
