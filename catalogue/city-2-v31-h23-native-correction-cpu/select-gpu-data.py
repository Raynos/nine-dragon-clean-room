"""Current exact geometry rank selected across new H21 worker banks; no carried old observations."""
import sys,gzip,json,pathlib,collections,hashlib
P,M,R=map(pathlib.Path,sys.argv[1:4]);d=json.load(gzip.open(P/'housing-phase-data.json.gz'));qs=json.load(gzip.open(M/'source-owner-queue.json.gz'));ad=json.load(open(P/'worker-source-admission-receipt.json'))
q={str(r['piece']):r for r in qs};holds={str(x['piece']) for x in ad['coveredOwners']};g=collections.defaultdict(list)
s={str(r['piece']):r for r in d['cells']}
for r in d['cells']:
 if r['piece'] not in holds:g[r['cell']].append(r)
routes=['golden/whole-city','zone/goodnight-bridge','golden/tea-hill','golden/carp-on-cables','golden/square-from-above','golden/own-window']
weights=dict(zip(routes,[3,3,2,1,1,1]))
byLens={c:collections.Counter() for c in g};observations=collections.defaultdict(list); hashes={}
for name in routes:
 f=R/(name.replace('/','-')+'.json');hashes[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
 for rank in json.load(open(f))['ranked']:
  for r in rank['rows']:
   p=str(r['piece'])
   if p not in s:continue
   t=s[p];assert r['center']==t['center'] and r['half']==t['half'] and r['paint']==t['paint']['as']
   if r['nearCell'] or r['possibleCards130'] or r['skyline']:continue
   observations[name].append({'piece':p,'cell':r['cell'],'archivedRankRow':r['row'],'currentNativeNth':t['nth'],'group':q[p]['group'],'wallPixels':r['wallPixels']})
   if p not in holds:byLens[t['cell']][name]+=r['wallPixels']
focus={'1889','1892','1895','1910','3764','3763','3762','3758','3752','2696','2564','3487'}
forced=list(dict.fromkeys(c for c,rs in g.items() if any(str(q[x['piece']]['group']) in focus for x in rs)))
scores={c:sum(weights[n]*byLens[c][n] for n in routes) for c in g}
choice=forced+sorted((c for c in g if c not in forced),key=lambda c:(-scores[c],c))[:max(0,10-len(forced))]
sel=set(choice);out={**d,'cells':[r for r in d['cells'] if r['cell'] in sel and r['piece'] not in holds]};selected={r['piece'] for r in out['cells']}
raw=json.dumps(out,separators=(',',':')).encode();(P/'housing-gpu-selected.json.gz').write_bytes(gzip.compress(raw,mtime=0))
(P/'gpu-selection-receipt.json').write_text(json.dumps({'scope':'Exact current all-lens physical ranks rejoined, focus on Whole-city and Goodnight Bridge/Tea source eyes; native Painted ready-cover owners held stock. No full game.','fullOwnerCount':len(d['cells']),'fullCells':len(set(r['cell'] for r in d['cells'])),'selectedOwnerCount':len(out['cells']),'selectedCells':choice,'scores':scores,'byLens':byLens,'possibleReadyCoverOwnersHeldStock':sorted(holds),'selectedNativeKinds':dict(collections.Counter(str(r['paint']['as']) for r in out['cells'])),'selectedDataSHA256':hashlib.sha256(raw).hexdigest()},indent=2)+'\n')
rows=[]
for name in routes:
 obs=observations[name];p={r['piece'] for r in obs};rows.append({'lens':name,'actualCurrentAdmittedNativeOwners':len(p),'allCurrentAdmittedClearFARWallPixels':sum(r['wallPixels'] for r in obs),'actualCurrentSelectedOwners':len(p&selected),'actualCurrentSelectedClearFARWallPixels':sum(r['wallPixels'] for r in obs if r['piece'] in selected),'currentRows':obs})
(P/'current-rank-source-rejoin-receipt.json').write_text(json.dumps({'currentPin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','currentSourceRankHashes':hashes,'rows':rows},indent=2)+'\n')
print(len(d['cells']),len(out['cells']),choice,[(r['lens'],r['allCurrentAdmittedClearFARWallPixels'],r['actualCurrentSelectedClearFARWallPixels']) for r in rows])
