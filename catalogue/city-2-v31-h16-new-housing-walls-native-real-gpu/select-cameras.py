"""Choose exact source eyes and a same-eye inspection from the H15 archived 68-lens rank,
joined to H16 admitted current source rows (geometry proven in latest pack)."""
import gzip,json,sys,pathlib,collections
P,M,raw=map(pathlib.Path,sys.argv[1:4])
load=lambda f:json.load(gzip.open(f))
owners={str(s['piece']) for s in load(P/'housing-gpu-selected.json.gz')['cells']}
qs=[r for r in load(M/'source-owner-queue.json.gz') if str(r['piece']) in owners]
assert len(qs)==len(owners)
by=collections.defaultdict(list)
for r in qs:
 for o in r['observations']:
  if not o['nearCell'] and not o['possibleCards130'] and not o['skyline'] and o['lens'] in ('zone/mask-yard','zone/coffin-row','zone/still-pool'):
   by[o['lens']].append((o['wallPixels'],r))
rows=[];scores=collections.Counter();individual=[];targetCells={r['cell'] for r in qs}
for name,items in sorted(by.items(), key=lambda v:-sum(i[0] for i in v[1])):
 if not items:continue
 top=max(items,key=lambda x:x[0]);n=sum(t[0] for t in items)
 if n<250:continue
 rows.append({'lens':name,'observationPixels':n,'admittedSourceRows':len(items),'reaim':{k:top[1][k] for k in ('piece','center','half','cell','group')}})
 data=json.load(open(raw/(name.replace('/','-')+'.json'))); local=collections.Counter()
 for g in data['ranked']:
  for row in g['rows']:
   if row['cell'] not in targetCells and not row['nearCell'] and not row['skyline']:
    scores[row['cell']]+=row['wallPixels']; local[row['cell']]+=row['wallPixels']
 individual.append(local)
assert rows
# First exact lens + inspection; other exact route lenses only (lower extra browser time)
for r in rows[1:]:r.pop('reaim')
context=list(dict.fromkeys(c for local in individual for c,_ in local.most_common(2)));context=(context+[c for c,_ in scores.most_common() if c not in context])[:6]
selection={'lenses':rows,'contextCells':context,'admittedOwners':len(owners),'scope':'Exact archived authored route eye from H15, H16 actual current resource join; context chosen by prior authoritative stock clear FAR raster cell coverage (not full city).'}
(P/'camera-selection.json').write_text(json.dumps(selection,indent=2)+'\n')
print(selection)
