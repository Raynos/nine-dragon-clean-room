"""Bound the actual native GPU pilot to the highest clear-FAR source cells.
Every admitted row in a chosen cell is used; omitted source cells still have full CPU proof."""
import sys,gzip,json,pathlib,collections,hashlib
P,M=map(pathlib.Path,sys.argv[1:3]);d=json.load(gzip.open(P/'housing-phase-data.json.gz'));qs=json.load(gzip.open(M/'source-owner-queue.json.gz'))
q={str(r['piece']):r for r in qs};g=collections.defaultdict(list)
for s in d['cells']:g[s['cell']].append(s)
scores={c:sum(q[s['piece']]['clearFARwall'] for s in a) for c,a in g.items()}
forced=list(dict.fromkeys(s['cell'] for s in d['cells'] if str(q[s['piece']]['group']) in ('2595','1060'))); choice=forced+sorted((c for c in g if c not in forced),key=lambda c:(-scores[c],c))[:max(0,10-len(forced))];sel=set(choice)
out={**d,'cells':[s for s in d['cells'] if s['cell'] in sel]}
raw=json.dumps(out,separators=(',',':')).encode();(P/'housing-gpu-selected.json.gz').write_bytes(gzip.compress(raw,mtime=0))
(P/'gpu-selection-receipt.json').write_text(json.dumps({'scope':'Forced existing source group 2595 and 1060 cells plus highest remaining source cells by archived exact clear FAR wall pixel score; all admitted candidate owners within each selected cell included. CPU proof covers all admitted owners.','fullOwnerCount':len(d['cells']),'fullCells':len(g),'selectedOwnerCount':len(out['cells']),'selectedCells':choice,'scores':scores,'selectedDataSHA256':hashlib.sha256(raw).hexdigest()},indent=2)+'\n')
print('all',len(g),len(d['cells']),'gpu selected',len(choice),len(out['cells']),choice)
