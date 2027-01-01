"""Select exact current native candidates for useful recorded-dive and authored-Square source-eye reaims.
Potentially cover-gated actual Painted owners explicitly retained stock for GPU proof, never forced active."""
import sys,gzip,json,pathlib,collections,hashlib
P,M=map(pathlib.Path,sys.argv[1:3]);d=json.load(gzip.open(P/'housing-phase-data.json.gz'));qs=json.load(gzip.open(M/'source-owner-queue.json.gz'));ad=json.load(open(P/'worker-source-admission-receipt.json'))
q={str(r['piece']):r for r in qs};holds={str(x['piece']) for x in ad['coveredOwners']};g=collections.defaultdict(list)
for s in d['cells']:
 if str(s['piece']) not in holds:g[s['cell']].append(s)
route=('archive/dive-9000ms','golden/square-from-above','zone/mask-yard','golden/whole-city')
byLens={c:collections.Counter() for c in g}
for c,ss in g.items():
 for s in ss:
  for o in q[s['piece']]['observations']:
   if o['lens'] in route and not o['nearCell'] and not o['possibleCards130'] and not o['skyline']:byLens[c][o['lens']]+=o['wallPixels']
focus={'3138','3139','3142','3143','3145','3146','3147','3148','486','258','1119','1162'}
forced=list(dict.fromkeys(c for c,rs in g.items() if any(str(q[s['piece']]['group']) in focus for s in rs)))
scores={c:3*byLens[c]['archive/dive-9000ms']+3*byLens[c]['golden/square-from-above']+byLens[c]['zone/mask-yard']+byLens[c]['golden/whole-city'] for c in g}
choice=forced+sorted((c for c in g if c not in forced),key=lambda c:(-scores[c],c))[:max(0,10-len(forced))];sel=set(choice)
out={**d,'cells':[s for s in d['cells'] if s['cell'] in sel and str(s['piece']) not in holds]}
raw=json.dumps(out,separators=(',',':')).encode();(P/'housing-gpu-selected.json.gz').write_bytes(gzip.compress(raw,mtime=0))
(P/'gpu-selection-receipt.json').write_text(json.dumps({'scope':'Actual current selected source cells prioritized by prior recorded-dive and authored-Square rank coverage, include actual phase80 bank; seven possible-ready-cover owners from actual current Painted scenario held stock in GPU subset. Other exact current unreplaced source geometry remains stock context; no live dynamic card admission claimed.','fullOwnerCount':len(d['cells']),'fullCells':len(set(s['cell'] for s in d['cells'])),'selectedOwnerCount':len(out['cells']),'selectedCells':choice,'scores':scores,'byLens':byLens,'possibleReadyCoverOwnersHeldStock':sorted(holds),'selectedNativeKinds':dict(collections.Counter(str(r['paint']['as']) for r in out['cells'])),'selectedDataSHA256':hashlib.sha256(raw).hexdigest()},indent=2)+'\n')
print('all',len(d['cells']),'gpu selected',len(choice),len(out['cells']),choice)
