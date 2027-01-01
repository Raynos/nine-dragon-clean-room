"""Check actual current source authoritative rank source rows and physical geometry, not old ordinal."""
import pathlib,json,gzip,collections,hashlib,sys
P,M,R=map(pathlib.Path,sys.argv[1:4]);load=lambda p:json.load(gzip.open(p));allOwners=load(P/'housing-phase-data.json.gz')['cells'];d=load(P/'housing-gpu-selected.json.gz')['cells']; q={str(r['piece']):r for r in load(M/'source-owner-queue.json.gz')}
by={(r['piece'],r['cell']):r for r in allOwners};sele={r['piece'] for r in d};out=[];lensHashes={}
for name in ['archive/dive-9000ms','golden/square-from-above','zone/mask-yard','golden/whole-city']:
 path=R/(name.replace('/','-')+'.json');x=json.load(open(path));lensHashes[path.name]=hashlib.sha256(path.read_bytes()).hexdigest()
 current=[]
 for g in x['ranked']:
  for r in g['rows']:
   key=(str(r['piece']),r['cell'])
   if key not in by:continue
   s=by[key]
   assert r['center']==s['center'] and r['half']==s['half'] and r['paint']==s['paint']['as'],(name,key,r,s['nth'])
   if r['nearCell'] or r['possibleCards130'] or r['skyline']:continue
   current.append(dict(piece=s['piece'],cell=s['cell'],archivedRankRow=r['row'],currentNativeNth=s['nth'],group=q[s['piece']]['group'],wallPixels=r['wallPixels'],selected=s['piece'] in sele))
 prior={p['piece']:sum(o['wallPixels'] for o in q[p['piece']]['observations'] if o['lens']==name and not o['nearCell'] and not o['possibleCards130'] and not o['skyline']) for p in allOwners}
 currentCount=collections.Counter()
 for r in current:currentCount[r['piece']]+=r['wallPixels']
 delta=[{'piece':p,'previousWallPixels':n,'currentWallPixels':currentCount[p]} for p,n in prior.items() if n!=currentCount[p]]
 out.append({'lens':name,'actualCurrentAdmittedNativeOwners':len(currentCount),'allCurrentAdmittedClearFARWallPixels':sum(currentCount.values()),'actualCurrentSelectedOwners':sum(p in sele for p in currentCount),'actualCurrentSelectedClearFARWallPixels':sum(n for p,n in currentCount.items() if p in sele),'previousVsCurrentScoreChanges':delta,'currentRows':current})
(P/'current-rank-source-rejoin-receipt.json').write_text(json.dumps({'currentPin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','currentSourceRankHashes':lensHashes,'rows':out,'scope':'Actual current geometry-proven source rank crosswalk; exact physical identity/center/half/paint rejoined, archived rank ordinal explicitly separate from current native nth, no claim of full renderer visibility in selected subset.'},indent=2)+'\n')
for r in out:print(r['lens'],r['allCurrentAdmittedClearFARWallPixels'],r['actualCurrentSelectedClearFARWallPixels'],len(r['previousVsCurrentScoreChanges']))
