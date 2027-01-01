#!/usr/bin/env python3
"""Existing enclosing arc wall, not additional skyline; source and screen sample mapping."""
import gzip,json,collections as C,sys,pathlib,hashlib,math
r=pathlib.Path(sys.argv[1]);p=r/'publish';load=lambda f:json.load(gzip.open(f) if f.suffix=='.gz' else open(f))
rows=load(r/'current-native-ledger.json.gz')['rows'];refs=load(r/'area/collected/current-ranked-refs.json.gz');raw=load(r/'cache/city.gz')['city']['pieces'];native=C.defaultdict(list)
for x in rows:native[str(x['piece'])].append(x)
holds=load(p/'prior-selected-owner-holds.json.gz');register=C.defaultdict(list)
for f in (r/'register').glob('view-addresses-*.json.gz'):
 for cell in load(f):
  for front in cell['rows']:
   if len(front['o'])==1 and str(front['o'][0][0])=='0':
    k=str(front['o'][0][1])
    register[k].append(dict(cell=cell['cell'],front=front['f'],views=front['v']))
by=C.defaultdict(C.Counter)
for x in refs:
 if x['group']=='0' and x['paint']==80 and not(x['nearCell'] or x['possibleCards130'] or x['skyline']) and x['wallPixels']:by[str(x['piece'])][x['lens']]+=x['wallPixels']
accepted=[];held=[]; allraw=[]
for x in raw:
 if str(x['g'])!='0':continue
 k=str(x['id']);n=native[k];rr=register[k];views=sum(len(a['views']) for a in rr);why=[];c=by[k]
 if len(n)!=1:why.append('no unique current whole native row')
 if k in holds:why.append('prior stable selected/held evidence')
 if not rr:why.append('no unambiguous original raw-front register')
 if not c:why.append('no actual historical stock first-hit wall samples in exact-current-source rejoin')
 if len(n)==1:
  z=n[0]
  if not z['far'] or not z['phone'] or any(z[k1] for k1 in ('was','near','inside','hull','since','staticSkyline')) or z['paint']['as']!=80:why.append('not active uncut desktop/phone FAR 80')
  if z['center']!=x['c'] or any(abs(2*a-b)>1e-5 for a,b in zip(z['half'],x['size'])):why.append('source raw versus native whole envelope differs')
  if abs((z['rot'] or {}).get('x',0))>1e-5 or abs((z['rot'] or {}).get('z',0))>1e-5:why.append('not upright')
 a=dict(piece=k,group='0',raw=x,nativeRows=n,sourceFrontCount=len(rr),sourceRegisterViewCount=views,rankedWallSamples=sum(c.values()),lenses=dict(c),holds=why)
 (held if why else accepted).append(a)
 allraw.append(a)
accepted.sort(key=lambda a:-a['rankedWallSamples']);held.sort(key=lambda a:-a['rankedWallSamples'])
lens=C.defaultdict(list)
for a in accepted:
 for l,v in a['lenses'].items():lens[l].append((a,v))
configs=[]
for l,v in sorted(lens.items(),key=lambda t:-sum(b for a,b in t[1])):
 v.sort(key=lambda t:-t[1]);owners=[dict(piece=a['piece'],group=a['group'],cell=a['nativeRows'][0]['cell'],row=a['nativeRows'][0]['row'],sourceHash=a['nativeRows'][0]['nativeMeshHash'],sourceRegisterViewCount=a['sourceRegisterViewCount'],wallPixels=s) for a,s in v]
 configs.append(dict(lens=l,owners=owners,selectedTargetCells=sorted(set(a['cell'] for a in owners)),totalRankedSamples=sum(a['wallPixels'] for a in owners),distinctClosedViewAssociations=sum(a['sourceRegisterViewCount'] for a in owners)))
summary=dict(sourcePin='854c5ef61bb0f3c9c8b8d782481c63d98c72c081',scope='Existing group 0 perimeter curved wall, 127 original raw pieces. Original source masks and whole exact native rows only; observed historical stock rays exact-current rejoin, no new geometry or material installation. Further worker and camera guard validation required before geometry. Shared outer wall seam/top/collision must remain exact.',rawPieces=len(allraw),originalAssociatedViews=sum(a['sourceRegisterViewCount'] for a in allraw),acceptedWholeObserved=len(accepted),heldRaw=len(held),acceptedAssociatedViews=sum(a['sourceRegisterViewCount'] for a in accepted),acceptedRankedWallSamples=sum(a['rankedWallSamples'] for a in accepted),acceptedUprightArea=sum(2*a['raw']['size'][1]*(a['raw']['size'][0]+a['raw']['size'][2]) for a in accepted),primary=configs[:12],holds=C.Counter(k for a in held for k in a['holds']))
(p/'group0-ring-queue.json').write_text(json.dumps(summary,indent=2)+'\n')
(p/'group0-ring-exact-current-owners.json.gz').write_bytes(gzip.compress(json.dumps(dict(accepted=accepted,held=held),separators=(',',':')).encode(),mtime=0))
print({k:v for k,v in summary.items() if k!='primary'});print([(x['lens'],len(x['owners']),x['totalRankedSamples'],x['distinctClosedViewAssociations']) for x in configs[:5]])
