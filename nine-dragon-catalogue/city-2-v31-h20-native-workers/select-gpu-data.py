"""Select exact current candidate cells by current authoritative source route coverage.
Admit all candidate owners within each selected cell; retain whole cell geometry context."""
import sys,gzip,json,pathlib,collections,hashlib
P,M=map(pathlib.Path,sys.argv[1:3]);d=json.load(gzip.open(P/'housing-phase-data.json.gz'));qs=json.load(gzip.open(M/'source-owner-queue.json.gz'))
q={str(r['piece']):r for r in qs};g=collections.defaultdict(list)
for s in d['cells']:g[s['cell']].append(s)
route=('golden/whole-city','golden/square-from-above','golden/own-window','zone/mask-yard')
byLens={c:collections.Counter() for c in g}
for c,ss in g.items():
 for s in ss:
  for o in q[s['piece']]['observations']:
   if o['lens'] in route and not o['nearCell'] and not o['possibleCards130'] and not o['skyline']:byLens[c][o['lens']]+=o['wallPixels']
focus={'1891','1893','1896','1899','476','481','496','1407','1409','895'}
forced=list(dict.fromkeys(c for c,rs in g.items() if any(str(q[s['piece']]['group']) in focus for s in rs)))
scores={c:2*byLens[c]['golden/whole-city']+2*byLens[c]['golden/square-from-above']+byLens[c]['golden/own-window']+byLens[c]['zone/mask-yard'] for c in g}
choice=forced+sorted((c for c in g if c not in forced),key=lambda c:(-scores[c],c))[:max(0,12-len(forced))];sel=set(choice)
out={**d,'cells':[s for s in d['cells'] if s['cell'] in sel]}
raw=json.dumps(out,separators=(',',':')).encode();(P/'housing-gpu-selected.json.gz').write_bytes(gzip.compress(raw,mtime=0))
(P/'gpu-selection-receipt.json').write_text(json.dumps({'scope':'Current exact candidate cells prioritized by high clear-FAR wall coverage on whole-city and square-from-above source lenses, force actual existing tall tower groups1891/1893/1896/1899 and square original owner groups476/481/496/1407/1409/895; remaining highest route observation cells. H19 archived rank physically rejoined on current H20 source. CPU proof covers all admitted owners.','fullOwnerCount':len(d['cells']),'fullCells':len(g),'selectedOwnerCount':len(out['cells']),'selectedCells':choice,'scores':scores,'byLens':byLens,'selectedDataSHA256':hashlib.sha256(raw).hexdigest()},indent=2)+'\n')
print('all',len(g),len(d['cells']),'gpu selected',len(choice),len(out['cells']),choice)
