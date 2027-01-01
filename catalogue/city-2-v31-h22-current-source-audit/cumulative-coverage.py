#!/usr/bin/env python3
"""Rejoin prior selected model ledgers to current native source and private address identities.
Counts candidate evidence only; never equate guarded apertures with remastered panes."""
import gzip,json,pathlib,sys,collections,csv,hashlib,math
r=pathlib.Path(sys.argv[1]); old=r.parent/'nd2-v31-hour10-root/art-prior/nine-dragon-catalogue'; reg=r/'register'; out=r/'publish'; load=lambda f:json.load(gzip.open(f) if f.suffix=='.gz' else open(f))
native=load(r/'current-native-ledger.json.gz' if (r/'current-native-ledger.json.gz').exists() else out/'current-native-ledger.json.gz')
housing=load(reg/'housing-blocks.json.gz'); homes={str(x[0]):x for x in housing}
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'))
def physical(a):
 return (str(a.get('cell')),str(a.get('piece')),tuple(a.get('center') or []),tuple(a.get('half') or []))
by=collections.defaultdict(list)
for x in native['rows']:by[physical(x)].append(x)
def quat(q):return q if q is not None else dict(x=0,y=0,z=0,w=1)
def match(a,active_only=False):
 s=dict(a)
 for k,v in [('sourceCenter','center'),('sourceHalf','half'),('sourceRot','rot'),('sourcePaint','paint')]:
  if k in s:s.setdefault(v,s[k])
 hits=by[physical(s)]
 mesh=s.get('nativeHash',s.get('meshHash',s.get('stockGeometryHash',s.get('nativeMeshHash'))))
 hits=[x for x in hits if (s.get('group') is None or str(s['group'])==str(x['group'])) and ('rot' not in s or quat(s['rot'])==quat(x['rot'])) and ('paint' not in s or s['paint']==x['paint']) and ('was' not in s or s['was']==x['was']) and (mesh is None or mesh==x['nativeMeshHash'])]
 if active_only and len(hits)>1:
  active=[x for x in hits if x['far'] and x['phone'] and not x['inside'] and not x['hull'] and not x['near'] and not x.get('since') and not x.get('was')]
  if len(active)==1:hits=active
 if len(hits)!=1:return None,None
 return hits[0],('mesh-exact' if mesh else 'physical-only')
prior=load(old/'city-2-v31-uncovered-14-lens-queue/observed-source-reconciliation.json.gz')
rankMatched=[]; notmatched=[]
for a in prior:
 x,conf=match(a)
 if not x:
  notmatched.append({'piece':a['piece'],'row':a['row'],'cell':a['cell'],'status':a['status'],'samples':a['clearFARwall']});continue
 sameflags=all(x.get(k)==a.get(k) for k in ['far','phone','near','hull','inside','since','staticSkyline'])
 rankMatched.append({'piece':x['piece'],'cell':x['cell'],'oldRow':a['row'],'currentRow':x['row'],'oldIndex':a['pieceIndex'],'currentIndex':x['pieceIndex'],'mesh':x['nativeMeshHash'],'sameFlags':sameflags,'oldStatus':a['status'],'sourceGroup':x['group'],'priorWallSamples':a['clearFARwall']})
stats=collections.defaultdict(collections.Counter)
exact=collections.defaultdict(set); phys=collections.defaultdict(set); held=collections.defaultdict(set)
# Hash set of prior source ledgers read (and new ones at this run if provided).
inputs={}
def datafiles(d):
 return sorted(set(d.glob('placements.json*'))|set(d.glob('candidate-placements.json*')))
def record_dir(d):
 tag=d.name if d.parent==old else d.parent.name
 for f in datafiles(d):
  inputs[str(f.relative_to(r.parent))]=hashlib.sha256(f.read_bytes()).hexdigest(); data=load(f)
  if isinstance(data,dict):
   data=sum((v for k,v in data.items() if k in ('accepted','fits','placements','targetRows','fit','structural','overlays') and isinstance(v,list)),[])
  if not isinstance(data,list):continue
  for a in data:
   if not isinstance(a,dict):continue
   s=a.get('source',a)
   if not isinstance(s,dict):continue
   x,conf=match(s,True)
   stats[tag]['refs']+=1
   if not x:stats[tag]['notUniquePhysical']+=1;continue
   stats[tag][conf]+=1
   key=(str(x['piece']),x['cell'],x['row'])
   if a.get('geometryHeld') or a.get('screenGeometryHeld') or ('pockets' in a and not a['pockets']):
    held[tag].add(key);continue
   (exact if conf=='mesh-exact' else phys)[tag].add(key)
dirs=sorted(old.glob('city-2-v31-*'))+sorted(r.parent.glob('nd2-v31-hour10-*/publish'))+sorted(r.parent.glob('nd2-v31-hour11-*/publish'))+sorted(r.parent.glob('nd2-v31-hour12-*/publish'))+sorted(r.parent.glob('nd2-v31-hour13-*/publish'))+sorted(r.parent.glob('nd2-v31-hour14-*/publish'))+sorted(r.parent.glob('nd2-v31-hour15-*/publish'))+sorted(r.parent.glob('nd2-v31-hour16-*/publish'))+sorted(r.parent.glob('nd2-v31-hour17-*/publish'))+sorted(r.parent.glob('nd2-v31-hour18-*/publish'))+sorted(r.parent.glob('nd2-v31-hour19-*/publish'))+sorted(r.parent.glob('nd2-v31-hour20-*/publish'))+sorted(r.parent.glob('nd2-v31-hour21-*/publish'))+sorted(r.parent.glob('nd2-v31-hour22-*/publish'))
for d in dirs:
 if d==out:continue
 record_dir(d)
# Source register view key is cell + native front ID + bay row/col/seed + rounded exact opening rectangle.
# Preserve multiple same-front ordinals with unique rect; ambiguities never count.
views=collections.defaultdict(list)
for f in sorted(reg.glob('view-addresses-*.json.gz')):
 for c in load(f):
  for row in c['rows']:
   for v in row['v']:
    key=(c['cell'],row['f'][0],v[0],v[1],v[2])
    views[key].append((tuple(v[9:13]),row['f'][1],v[3],tuple(str(o[1]) for o in row['o'])))
guarded=collections.defaultdict(set); gstats=collections.defaultdict(collections.Counter)
for d in dirs:
 if d==out:continue
 tag=d.name if d.parent==old else d.parent.name
 for f in d.glob('worker-guards.json.gz'):
  inputs[str(f.relative_to(r.parent))]=hashlib.sha256(f.read_bytes()).hexdigest(); a=load(f)
  if not isinstance(a,dict) or not isinstance(a.get('rows'),list):continue
  for row in a['rows']:
   if not isinstance(row,dict) or not isinstance(row.get('f'),dict):continue
   for b in row.get('clipped',[]):
    h=b.get('hole')
    if not h or not isinstance(h,dict):continue
    key=(row['cell'],row['f']['id'],b['row'],b['col'],b['seed'])
    rect=tuple(h[k] for k in ['x','y','wide','high'])
    hits=[x for x in views[key] if max(abs(v-w) for v,w in zip(rect,x[0]))<=0.000055]
    gstats[tag]['holes']+=1
    if len(hits)!=1:gstats[tag]['noExactClosedMatch']+=1;continue
    guarded[tag].add((*key,hits[0][1]))
def union(m):return set().union(*m.values()) if m else set()
# Distinguish new exact treatment from historical evidence; why repeated owner IDs appear is explicit.
oldE=union({k:v for k,v in exact.items() if not k.startswith('nd2-v31-hour22-')})
newE=union({k:v for k,v in exact.items() if k.startswith('nd2-v31-hour22-')})
oldG=union({k:v for k,v in guarded.items() if not k.startswith('nd2-v31-hour22-')})
newG=union({k:v for k,v in guarded.items() if k.startswith('nd2-v31-hour22-')})
allE=union(exact);allP=union(phys)-allE;allH=union(held)-allE-allP; allG=union(guarded)
homeE={x[0] for x in allE}&homes.keys();homeP=({x[0] for x in allP}&homes.keys())-homeE;homeH=({x[0] for x in allH}&homes.keys())-homeE-homeP
summary={'currentPin':json.load(open(reg/'register-summary.json'))['sourceCommit'],'releaseSHA256':json.load(open(reg/'register-summary.json'))['releaseSHA256'],'stock':{k:json.load(open(reg/'register-summary.json'))[k] for k in ['housingBlocks','privateViews','faces','cuts','cards']},'prior14LensRows':len(prior),'prior14LensExactMeshRejoins':len(rankMatched),'rankRowNumberDrift':sum(x['oldRow']!=x['currentRow'] for x in rankMatched),'rankActiveIndexDrift':sum(x['oldIndex']!=x['currentIndex'] for x in rankMatched),'rankFlagsChanged':sum(not x['sameFlags'] for x in rankMatched),'rankUnjoined':len(notmatched),'hour22ExactCandidateRows':len(newE),'hour22ExactCandidateRowsNovelVsParsableEarlier':len(newE-oldE),'hour22ExactCandidateRowsAlreadyReferenced':len(newE&oldE),'hour22ClosedGuardMatches':len(newG),'hour22ClosedGuardMatchesNovelVsParsableEarlier':len(newG-oldG),'candidateNativeRowsMeshExact':len(allE),'candidateNativeRowsPhysicalOnly':len(allP),'heldOnlyNativeRows':len(allH),'housingIDsExactCandidateAtLeastOneFragment':len(homeE),'housingIDsPhysicalOnlyEvidence':len(homeP),'housingIDsHeldOnly':len(homeH),'distinctClosedAddressGuardMatches':len(allG),'installedByThisAudit':0,'liveTestedByThisAudit':0,'placementLedgerInputs':len(inputs),'caveat':'Historical selected geometry candidates, not installed; exact mesh match is source validation not a live visual result. Physical-only hits need renewed mesh check. Housing ID counts any fitted fragment, not all sides or all addresses. Guard matches are stock aperture identities protected, not individual model remasters. Scope limited to parsable public ledgers, excludes material-only/legacy unable to prove native identity, and no claim of total coverage beyond this evidence.'}
(out/'cumulative-summary.json').write_text(json.dumps(summary,indent=2)+'\n')
def writegz(name,x): (out/name).write_bytes(gzip.compress(canon(x).encode(),compresslevel=9,mtime=0))
writegz('prior-rank-rejoin.json.gz',{'matches':rankMatched,'unjoined':notmatched})
writegz('candidate-native-coverage.json.gz',{'exact':sorted(allE),'physicalOnly':sorted(allP),'heldOnly':sorted(allH),'housingExact':sorted(homeE),'housingPhysicalOnly':sorted(homeP),'housingHeldOnly':sorted(homeH),'guardedClosedAddresses':sorted(allG)})
district=collections.defaultdict(collections.Counter)
for key,row in homes.items():
 d=district[row[6]];d['stock']+=1;d['meshExactCandidate']+=key in homeE;d['physicalOnlyCandidate']+=key in homeP;d['heldOnly']+=key in homeH
with open(out/'housing-coverage-by-location.csv','w') as f:
 w=csv.writer(f);w.writerow(['location','stock','meshExactCandidate','physicalOnlyCandidate','heldOnly','remainingNoMatchedCandidate']);w.writerows([loc,*[c[k] for k in ['stock','meshExactCandidate','physicalOnlyCandidate','heldOnly']],c['stock']-c['meshExactCandidate']-c['physicalOnlyCandidate']-c['heldOnly']] for loc,c in sorted(district.items(),key=lambda x:-x[1]['stock']))
(out/'cumulative-input-receipt.json').write_text(json.dumps({'inputs':inputs,'placementStats':stats,'guardStats':gstats},indent=2)+'\n')
print(json.dumps(summary,indent=2))
