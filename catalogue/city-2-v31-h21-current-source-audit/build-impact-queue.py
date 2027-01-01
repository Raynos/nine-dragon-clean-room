#!/usr/bin/env python3
"""Human-readable source-grounded residual priority; no new buildings or installation claims."""
import collections,csv,gzip,json,math,pathlib,sys
r=pathlib.Path(sys.argv[1]);p=r/'publish'
rows=json.load(gzip.open(p/'ranked-remaining-68-lens-owners.json.gz'))
receipt=json.load(open(r/'area/collected/source-receipt.json'))
eyes={x['id']:x['source']['eye'] for x in receipt['lenses']}
groupMeta={str(x['id']):x for x in json.load(gzip.open(r/'register/groups.json.gz'))}
sourceRanks=list(csv.DictReader(open(p/'top100-uncovered-current.csv')))
groupRows=collections.defaultdict(list)
for x in rows: groupRows[x['rankGroup']].append(x)
methods={
 'ready-opaque-vertical':'Existing opaque façade or underside replacement; preserve exact whole owner, collision and top plane.',
 'conditional-worker-guard':'Existing windowed housing façade treatment; preserve worker apertures, fixture identity, openings and cover behavior.',
 'conditional-horizontal-top':'Roof/top material-filter candidate; hold walkable and collision geometry.',
 'conditional-material-guard':'Existing material shader candidate; validate original emissive/opacity and exact stock/no-op parity.'}
result=[]
for k,rank in enumerate(sourceRanks,1):
 g=rank['group']; rs=groupRows[g]; assert rs
 samples=collections.Counter(); methodsUsed=collections.Counter(); dists=[]; lenses=collections.Counter()
 for x in rs:
  methodsUsed[x['status']]+=1
  for ob in x['observations']:
   if ob['nearCell'] or ob['possibleCards130'] or ob['skyline']:continue
   if not ob['pixels']:continue
   eye=eyes[ob['lens']]; dist=math.dist(eye,x['center']); dists.append((dist,ob['pixels']))
   lenses[ob['lens']]+=ob['pixels']; samples[x['status']]+=ob['pixels']
 gm=groupMeta.get(g.removeprefix('group:'),{})
 weights=sum(w for _,w in dists)
 assert weights>0
 avg=sum(d*w for d,w in dists)/weights
 lo=min(d for d,w in dists);hi=max(d for d,w in dists)
 result.append({'impactRank':k,'rawRank':int(rank['rank']),'sourceGroup':g,'priorityScore':float(rank['priority']),'currentSourceOwnerIDs':sorted({str(x['piece']) for x in rs}),'currentSourceCells':sorted({x['cell'] for x in rs}),'exactNativeRows':len(rs),'originalGroupHousingBlocks':gm.get('housingBlocks',0),'originalGroupWindowAddresses':gm.get('windowViews',0),'sourceCardLocations':gm.get('locations',{}),'primaryCameraLens':lenses.most_common(1)[0][0],'topCameraLenses':dict(lenses.most_common(3)),'clearResidualSamples':weights,'meanEyeToOwnerCenterM':round(avg,1),'rangeEyeToOwnerCenterM':[round(lo,1),round(hi,1)],'candidateClasses':dict(methodsUsed),'approaches':[methods[s] for s in methodsUsed],'rationale':'High projected stock first-hit area across current-pinned FAR views; original city owner rather than additional skyline mass. Priority weights readiness and guard risk; pixels are summed across cameras and are not unique pixels or installed coverage.'})
assert len(result)==100
(p/'top100-impact-detail.json').write_text(json.dumps({'sourcePin':receipt['nativeInfo']['source'],'scope':'Existing city native stock first-hit geometry diagnostics; owner and source cell exact. Source-card metadata is group-level, camera location identified independently. No gameplay installation or visual guarantee. Lower-bound conservative clear FAR samples (no possible cover).','groups':result},indent=2)+'\n')
with open(p/'top100-impact-detail.csv','w') as f:
 cols=['impactRank','rawRank','sourceGroup','priorityScore','exactNativeRows','currentSourceOwnerIDs','currentSourceCells','sourceCardLocations','primaryCameraLens','clearResidualSamples','meanEyeToOwnerCenterM','rangeEyeToOwnerCenterM','candidateClasses','approaches']
 w=csv.DictWriter(f,cols,extrasaction='ignore');w.writeheader()
 for row in result:
  w.writerow({k:(json.dumps(v,separators=(',',':')) if isinstance(v,(list,dict)) else v) for k,v in row.items()})
print('Detailed ranked groups',len(result),'exact eligible native rows',len(rows),'source pin',receipt['nativeInfo']['source'])
