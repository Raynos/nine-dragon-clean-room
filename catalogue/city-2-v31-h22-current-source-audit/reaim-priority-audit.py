#!/usr/bin/env python3
"""Independent H22 stock-source observations: distinguish authored aim, target-only, optical zoom."""
import json,gzip,pathlib,hashlib,collections as C,sys,math,csv
r=pathlib.Path(sys.argv[1]);p=r/'publish';root=r.parent
def load(f):return json.load(gzip.open(f) if f.suffix=='.gz' else open(f))
rows=load(r/'current-native-ledger.json.gz')['rows'];by=C.defaultdict(list)
for x in rows:by[str(x['piece'])].append(x)
rank={}
for f in (r/'area/all-ranks').glob('*.json'):
 d=load(f);s=d.get('source',{});sid=s.get('id')
 if sid:rank[sid]=s
raw=[]
for k in ('stock-visibility-receipts','alternative/stock-visibility-receipts','swallow-tower-pilot'):
 a=root/'nd2-v31-hour22-housing-preflight'/k
 for f in sorted(a.glob('*.json')):
  d=load(f)
  if 'stockFirstHitByOwner' in d:raw.append(('A',str(f.relative_to(root)),d))
for f in sorted((root/'nd2-v31-hour22-housing-b-preflight/stock-visibility-receipts').rglob('stock-owner-visibility.json')):
 raw.append(('B',str(f.relative_to(root)),load(f)))
op=root/'nd2-v31-hour22-opaque-queue/stock-reaim-evidence.json.gz'
for k,d in sorted(load(op).items()):raw.append(('opaque',str(op.relative_to(root))+'#'+k,d))
views=[];seen=C.defaultdict(set);observed=[]
for family,name,d in raw:
 assert d['source']=='854c5ef61bb0f3c9c8b8d782481c63d98c72c081',(name,d['source'])
 lens=d['authoredSourceEye'];s=rank.get(lens,{});original=s.get('source',{}).get('fov');sourceEye=s.get('eye')
 if original is None:method='unverified-original-fov'
 elif abs(d['fov']-original)>1e-4:method='same-eye zoomed inspection'
 elif d['at']==d.get('sourceOriginalTarget'):method='original authored aim'
 else:method='same-eye target-only reaim'
 if sourceEye is not None:assert max(abs(a-b) for a,b in zip(sourceEye,d['eye']))<0.001,(name,sourceEye,d['eye'])
 visible=d['stockFirstHitByOwner'];low=d.get('stockFirstHitLowerByOwner',{})
 assert sum(visible.values())==d['stockFirstHitWallPixels']
 assert sum(low.values())==d.get('stockFirstHitLowerPixels',0)
 pix=d['framePixels'];assert pix==d['W']*d['H']
 selected=[]
 for owner in sorted(set(visible)|set(low)):
  a=by.get(owner,[]);assert a,(owner,name)
  # Source screen observation by stable piece (one or more native fragments). Not independent whole model admission.
  groups=sorted(set(str(x['group']) for x in a))
  n=visible.get(owner,0)+low.get(owner,0)
  assert owner not in d.get('gatedOwners',[]),(name,owner)
  selected.append(dict(piece=owner,group=groups,nativeRows=len(a),wall=visible.get(owner,0),lower=low.get(owner,0),frameShare=round(n/pix,7)))
  if n:seen[method].add(owner);observed.append(dict(sourceFamily=family,receipt=name,sourceLens=lens,cameraMethod=method,framePixels=pix,observedShare=n/pix,**selected[-1]))
 views.append(dict(sourceFamily=family,receipt=name,sourceLens=lens,cameraMethod=method,eye=d['eye'],target=d['at'],currentFov=d['fov'],originalFov=original,frameSize=[d['W'],d['H']],framePixels=pix,visibleOwners=len(selected),actualFirstHitWall=d['stockFirstHitWallPixels'],actualFirstHitLower=d.get('stockFirstHitLowerPixels',0),selectedOwners=selected))
groups=C.defaultdict(list)
for a in observed:groups[(a['cameraMethod'],tuple(a['group']))].append(a)
ranks=[]
for (method,g),rs in groups.items():
 best=max(rs,key=lambda a:a['observedShare']);u=set(a['piece'] for a in rs)
 # Max per source owner / view share only as separate ranked opportunity, does not add up to city percent.
 ranks.append(dict(cameraMethod=method,sourceGroups=list(g),distinctObservedOriginalOwners=len(u),bestIndividualOriginalOwner=best['piece'],bestIndividualFrameShare=best['observedShare'],bestSourceLens=best['sourceLens'],receipt=best['receipt'],ownerIDs=sorted(u)))
ranks.sort(key=lambda x:(x['cameraMethod'],-x['bestIndividualFrameShare']))
out=dict(sourcePin='854c5ef61bb0f3c9c8b8d782481c63d98c72c081',scope='Fresh current stock native CPU first-hit source subset tests, independent verified existing source eye. Authored original aim, same-eye target-only, and same-eye zoomed inspection kept separate; tight 2–20 degree FOV inspection samples MUST NOT be framed as normal gameplay or city visual share. Source view tests use different resolution and disjoint/overlapping source masks; do not sum screen proportions across views. No interpretation as installation or true gameplay. Some source rank observations have no corresponding fitted new candidate, or may be held. See individual package exact source candidate/guard admission.',lensCount=len(views),methodCounts=dict(C.Counter(x['cameraMethod'] for x in views)),observedOwnersByMethod={k:len(v) for k,v in seen.items()},views=views,ranks=ranks)
(p/'h22-reaim-priority-evidence.json.gz').write_bytes(gzip.compress(json.dumps(out,separators=(',',':')).encode(),mtime=0))
with (p/'h22-reaim-priority.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['method','source groups','distinct source owners observed','best original piece ID','best individual frame share in this mode','original eye','receipt'])
 for a in ranks:w.writerow([a['cameraMethod'],','.join(a['sourceGroups']),a['distinctObservedOriginalOwners'],a['bestIndividualOriginalOwner'],round(a['bestIndividualFrameShare'],6),a['bestSourceLens'],a['receipt']])
print(out['lensCount'],out['methodCounts'],out['observedOwnersByMethod'])
