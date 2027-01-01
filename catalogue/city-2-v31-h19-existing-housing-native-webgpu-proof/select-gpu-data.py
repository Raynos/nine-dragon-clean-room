"""Select exact candidates by observed source FAR coverage on higher-value authored source cameras.
Admit all exact source owners within selected cells; no candidate duplication."""
import sys,gzip,json,pathlib,collections,hashlib
P,M=map(pathlib.Path,sys.argv[1:3]);d=json.load(gzip.open(P/'housing-phase-data.json.gz'));qs=json.load(gzip.open(M/'source-owner-queue.json.gz'))
q={str(r['piece']):r for r in qs};g=collections.defaultdict(list)
for s in d['cells']:g[s['cell']].append(s)
route=('golden/own-window','golden/train-bridge','golden/whole-city','golden/tea-hill')
byLens={c:collections.Counter() for c in g}
for c,ss in g.items():
 for s in ss:
  for o in q[s['piece']]['observations']:
   if o['lens'] in route and not o['nearCell'] and not o['possibleCards130'] and not o['skyline']:byLens[c][o['lens']]+=o['wallPixels']
own=[c for c in g if byLens[c]['golden/own-window']>100]
train=[c for c in g if byLens[c]['golden/train-bridge']>100]
wholebank=[c for c in g if any(str(q[s['piece']]['group'])=='1059' for s in g[c])]
forced=list(dict.fromkeys(own+train+wholebank))
scores={c:sum(byLens[c].values()) for c in g}
choice=forced+sorted((c for c in g if c not in forced),key=lambda c:(-scores[c],c))[:max(0,10-len(forced))];sel=set(choice)
out={**d,'cells':[s for s in d['cells'] if s['cell'] in sel]}
raw=json.dumps(out,separators=(',',':')).encode();(P/'housing-gpu-selected.json.gz').write_bytes(gzip.compress(raw,mtime=0))
(P/'gpu-selection-receipt.json').write_text(json.dumps({'scope':'Current exact candidate source cells chosen to cover own-window and train-bridge lenses (source clear FAR wall coverage >100) and all three source group1059 cells for independently re-aimed Whole City eye inspection; remaining highest route wall pixel cell. Prior H18 observed ranking independently rejoined against H19 source geometry. CPU proof covers all admitted owners.','fullOwnerCount':len(d['cells']),'fullCells':len(g),'selectedOwnerCount':len(out['cells']),'selectedCells':choice,'scores':scores,'byLens':byLens,'selectedDataSHA256':hashlib.sha256(raw).hexdigest()},indent=2)+'\n')
print('all',len(g),len(d['cells']),'gpu selected',len(choice),len(out['cells']),choice)
