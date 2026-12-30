#!/usr/bin/env python3
"""Conservative nonduplication for legacy/partial source ledgers.
Stable existing owner evidence is a HOLD, never exact geometric approval."""
import json,gzip,pathlib,collections,sys,hashlib
r=pathlib.Path(sys.argv[1]);old=r.parent/'nd2-v31-hour10-root/art-prior/nine-dragon-catalogue';out=r/'publish';load=lambda f:json.load(gzip.open(f) if f.suffix=='.gz' else open(f))
byFront=collections.defaultdict(set)
for f in (r/'register').glob('view-addresses-*.json.gz'):
 for c in load(f):
  for row in c['rows']:
   for o in row['o']:byFront[row['f'][0]].add(str(o[1]))
prior=collections.defaultdict(set);inputs={}
dirs=sorted(old.glob('city-2-v31-*'))+sorted(r.parent.glob('nd2-v31-hour10-*/publish'))+sorted(r.parent.glob('nd2-v31-hour11-*/publish'))+sorted(r.parent.glob('nd2-v31-hour12-*/publish'))+sorted(r.parent.glob('nd2-v31-hour13-*/publish'))+sorted(r.parent.glob('nd2-v31-hour14-*/publish'))+sorted(r.parent.glob('nd2-v31-hour15-*/publish'))+sorted(r.parent.glob('nd2-v31-hour16-*/publish'))+sorted(r.parent.glob('nd2-v31-hour17-*/publish'))+sorted(r.parent.glob('nd2-v31-hour18-*/publish'))+sorted(r.parent.glob('nd2-v31-hour19-*/publish'))+sorted(r.parent.glob('nd2-v31-hour20-*/publish'))+sorted(r.parent.glob('nd2-v31-hour21-*/publish'))+sorted(r.parent.glob('nd2-v31-hour22-*/publish'))
for d in dirs:
 if d==out:continue
 fs=sorted(set(d.glob('placements.json*'))|set(d.glob('candidate-placements.json*'))|set(d.glob('held-native-rows.json.gz'))|set(d.glob('held-owners.json.gz'))|set(d.glob('held-whole-source-owners.json.gz'))|set(d.glob('held-whole-owner-residual-rows.json.gz'))|set(d.glob('prior-split-holder-queue.json.gz'))|set(d.glob('preselection-split-holds.json.gz'))|set(d.glob('prior-material-hold.json'))|set(d.glob('prior-shape-hold.json'))|set(d.glob('horizontal-hold-receipt.json')))
 for f in fs:
  a=load(f);inputs[str(f.relative_to(r.parent))]=hashlib.sha256(f.read_bytes()).hexdigest()
  if isinstance(a,dict):a=sum((v for k,v in a.items() if k in ('accepted','fits','placements','targetRows','fit','structural','overlays','held','holds','rows','excluded') and isinstance(v,list)),[])
  if not isinstance(a,list):continue
  for x in a:
   if not isinstance(x,dict):continue
   s=x.get('source',x)
   if not isinstance(s,dict):continue
   pid=s.get('piece')
   if pid is not None:prior[str(pid)].add(f.parent.parent.name if d.parent!=old else d.name);continue
   front=s.get('front')
   if isinstance(front,str) and len(byFront[front])==1:prior[next(iter(byFront[front]))].add(f.parent.parent.name if d.parent!=old else d.name)
# H9 prior exact/legacy material/held matches across actual source samples.
f=old/'city-2-v31-uncovered-14-lens-queue/observed-source-reconciliation.json.gz';inputs[str(f.relative_to(r.parent))]=hashlib.sha256(f.read_bytes()).hexdigest()
for x in load(f):
 if x['piece'] is not None and (x['mappedGeom'] or x['mappedTargetHold'] or x['mappedMaterial']):prior[str(x['piece'])].add('H9 prior rank geometry/material/explicit hold')
# Current main footprint correction makes these archived worker projections stale.
# Explicitly hold physical candidate admission, not a claim of candidate evidence.
f=r.parent/'nd2-v31-hour17-source-delta-preflight/publish/corrected-active-piece-delta.json'
if f.exists():
 inputs[str(f.relative_to(r.parent))]=hashlib.sha256(f.read_bytes()).hexdigest()
 for pid in range(3378,3392):prior[str(pid)].add('H17 exact source Dragon Gate footprint correction; 54 raw worker faces and 555 original addresses physically stale until revalidated')
# New exact Dragon Gate porch children and H17 previously split group2080 source hold.
f=r.parent/'nd2-v31-hour18-root'/'publish'/'dragon-gate-porch-lineage.json'
if f.exists():
 inputs[str(f.relative_to(r.parent))]=hashlib.sha256(f.read_bytes()).hexdigest()
 for a in load(f)['children']:prior[str(a['id'])].add('H18 new Dragon Gate porch-derived native child; old raw worker guard mapping stale')
# Explicit H19 split whole-owner holds; raw fragments are not independently safe.
for pid in ['21490','18817']:
 prior[pid].add('H19 exact opaque source planning split owner; no whole-owner admission')
for pid in ['291','3886','3892','45125','3416','3428','3436','20654']:
 prior[pid].add('H20 exact current source split whole-owner hold; no whole-owner admission')
(out/'prior-selected-owner-holds.json.gz').write_bytes(gzip.compress(json.dumps({k:sorted(v) for k,v in prior.items()},sort_keys=True,separators=(',',':')).encode(),mtime=0))
(out/'prior-selected-owner-holds-receipt.json').write_text(json.dumps({'stableOwnerIdsWithAnyHistoricalSelectedOrHeldEvidence':len(prior),'inputFiles':inputs,'scope':'Conservative stable owner holds (includes exact and legacy placement ledgers, unique prior source front matches, explicit held files and H9 prior geometry/material/hold flags). Does not imply all fragments modeled or current fit approved.'},indent=2)+'\n')
print(len(prior),'conservative stable owner holds',len(inputs),'inputs')
