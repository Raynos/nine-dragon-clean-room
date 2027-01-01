"""Distinguish rejected exact whole owner rows and admitted rows with no actual candidate fit."""
import json,gzip,collections,numpy as np,sys
from pathlib import Path
P,W=map(Path,sys.argv[1:3]);queue=json.load(gzip.open(P/'source-owner-queue.json.gz'));whole=json.load(gzip.open(P/'held-whole-source-owners.json.gz'));f=json.load(gzip.open(P/'placements.json.gz'))
rows=collections.defaultdict(list)
for a in f:rows[(a['source']['piece'],a['source']['cell'],a['source']['row'])].append(a)
held=[]
def moved(a):
 x=np.load(W/f"face-{a['id']:03}.npz");return bool(a['pockets'] or np.any(x['stock']!=x['trial']))
for q in queue:
 candidates=rows[(q['piece'],q['cell'],q['row'])];assert len(candidates)==4
 if not any(moved(a) for a in candidates):held.append({**q,'reason':'All current source faces geometry/material held exact stock; absent/unsuitable worker or fully protected aperture field. No candidate mapping claimed.'})
for a in whole:
 for q in a['rankedRows']:held.append({**q,'reason':a['reason'],'nativeFragmentCount':len(a['actualFragments']),'rankedFragmentCount':len(a['rankedRows'])})
(P/'held-owners.json.gz').write_bytes(gzip.compress(json.dumps(held,separators=(',',':')).encode(),compresslevel=9))
d=json.load(open(P/'source-receipt.json'));d.update(wholeSourceHeldOwnerCount=len(whole),additionalFullyStockRows=len(held)-len(whole),explicitHeldLedgerRows=len(held));(P/'source-receipt.json').write_text(json.dumps(d,indent=2)+'\n')
print('held',len(held))
