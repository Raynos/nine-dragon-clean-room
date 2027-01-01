"""Reconcile actual pinned broad first-hit samples and earlier exact native candidates.
No geometry, render change, or game integration. All missing identity and ambiguous joins remain explicit.
"""
import json,gzip,collections,math,pathlib,sys,hashlib
P=pathlib.Path(sys.argv[1]);ROOT=pathlib.Path(sys.argv[2]);REGISTER=pathlib.Path(sys.argv[3])
load=lambda p:json.load(gzip.open(p) if str(p).endswith('.gz') else open(p))
def emit(p,x):p.write_bytes(gzip.compress(json.dumps(x,separators=(',',':'),sort_keys=True).encode(),compresslevel=9))
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
nativeRows=load(P/'current-native-raw.json.gz');rank=load(P/'current-ranked-refs.json.gz')
def rowkey(r):return (r['cell'],r['row'],str(r.get('piece')),tuple(r['center']),tuple(r['half']))
def loose(r):return (r['cell'],r['row'],tuple(r['center']),tuple(r['half']))
def fullkey(r):return json.dumps([r['cell'],r['row'],str(r.get('piece')),r['pieceIndex'],r['center'],r['half'],r['rot'],r['paint'],r['was']],sort_keys=True,separators=(',',':'))
by=collections.defaultdict(list);byloose=collections.defaultdict(list);byowner=collections.defaultdict(list);byphysical=collections.defaultdict(list)
def physical(r):return (r['cell'],tuple(r['center']),tuple(r['half']))
def quat(q):return q if q is not None else dict(x=0,y=0,z=0,w=1)
for r in nativeRows:
 r['key']=fullkey(r);r['pastCandidates']=[];r['actualSourceSamples']=[]
 by[rowkey(r)].append(r);byloose[loose(r)].append(r);byowner[str(r['piece'])].append(r);byphysical[physical(r)].append(r)
assert len(set(r['key'] for r in nativeRows))==len(nativeRows)
rankunjoined=[];rankmatched=0;rankkeys=set();clear=collections.Counter();allgroup=collections.Counter();samplekeys=set()
for s in rank:
 cand=by[rowkey(s)];m=[]
 for r in cand:
  if s['paint']!=(r['paint'] or {}).get('as') or (not s['nearCell'] and not r['far']):continue
  c=next(x for x in r['coverByLens'] if x['lens']==s['lens'])
  if any(c[k]!=s[k] for k in ('nearCell','possibleCards130','possibleCards90','skyline')):continue
  m.append(r)
 allgroup[str(s['group'])]+=s['pixels'];isclear=not s['nearCell'] and not s['possibleCards130'] and not s['skyline']
 if isclear:clear[str(s['group'])]+=s['pixels']
 if len(m)!=1:
  rankunjoined.append(dict(rank=s,matchedNativeCandidates=len(m),ambiguousNativeCandidates=[x['key'] for x in m]));continue
 r=m[0];rk=(r['key'],s['lens'])
 assert rk not in samplekeys;samplekeys.add(rk)
 r['actualSourceSamples'].append({k:s[k] for k in ('lens','pixels','wallPixels','nearCell','possibleCards130','possibleCards90','skyline')});rankmatched+=1;rankkeys.add(r['key'])
# Prior source-fit mapping exact normalized keys. Preserve context-only rows as context, never model counts.
prior=collections.defaultdict(lambda:collections.Counter());priorfiles={};historyunjoined=[];legacyconfidence={}
def access(path):
 p=ROOT/path;priorfiles[path]=digest(p);return load(p)
def apply(path,r0,tag,tier,details,legacy=False):
 r=dict(r0)
 if 'pieceIndex' not in r:
  for k in ('activePieceIndex','activeSourceIndex','sourceIndex'):
   if k in r:r['pieceIndex']=r[k];break
 haspiece=r.get('piece') is not None
 cand=by[rowkey(r)] if haspiece else byphysical[physical(r)] if tag=='initial-white-casing' else byloose[loose(r)]
 m=[]
 for x in cand:
  if str(x['group'])!=str(r.get('group',r.get('owner','4931'))):continue
  if 'pieceIndex' in r and r['pieceIndex']!=x['pieceIndex']:continue
  if 'rot' in r and quat(r['rot'])!=quat(x['rot']):continue
  if 'nativeHash' in r and r['nativeHash']!=x['nativeMeshHash']:continue
  if 'meshHash' in r and r['meshHash']!=x['nativeMeshHash']:continue
  if 'paint' in r and r['paint']!=x['paint']:continue
  if 'was' in r and r['was']!=x['was']:continue
  if 'yaw' in r:
   a=2*math.atan2(x['rot']['y'],x['rot']['w']);d=(a-r['yaw']+math.pi)%(2*math.pi)-math.pi
   if abs(d)>1e-7:continue
  m.append(x)
 prior[tag]['priorRefs']+=1
 if len(m)!=1:
  prior[tag]['unjoinedRefs']+=1;historyunjoined.append(dict(file=path,tag=tag,tier=tier,legacy=legacy,source=r,candidateCount=len(m)));return
 x=m[0]
 # Legacy source records may omit stable ID, full quaternion or orig-cut metadata. Do not count a strict identity match.
 confidence=('legacy-physical-shifted-row-hold' if r['row']!=x['row'] else 'legacy-physical-unique-hold') if legacy else 'exact-current-key-with-normalized-identity-quaternion' if r.get('rot')!=x['rot'] and 'rot' in r else 'exact-current-key'
 if 'nativeHash' in r:prior[tag]['exactMeshHashMatches']+=1
 if 'meshHash' in r:prior[tag]['exactMeshHashMatches']+=1
 if r['row']!=x['row']:prior[tag]['legacyRowDrift']+=1
 entry=dict(tag=tag,tier=tier,confidence=confidence,details={**details,'priorSourceRow':r['row'],'priorSourceCell':r['cell'],'priorSourcePiece':r.get('piece'),'meshHashMatched':('nativeHash' in r or 'meshHash' in r)})
 x['pastCandidates'].append(entry);prior[tag]['joinedRefs']+=1
# H6 crossing full vs lean is one model family, not two candidates. Validate placed rows against old full source list.
path='nd2-v31-hour6-crossing/publish/source-native-group283.json.gz';old=access(path);oldby={rowkey(r):r for r in old['rows']}
p='nd2-v31-hour6-crossing/publish/placements.json.gz'
for r in access(p):
 q=oldby[rowkey(r)]
 assert all(q[k]==r[k] for k in ['pieceIndex','rot','paint','nativeHash'])
 apply(p,{**r,'was':q['was']},'h6-crossing','geometry-replacement',dict(design=r['design']))
p='nd2-v31-hour6-crossing/publish/lean/placements.json.gz';lean=access(p);assert {rowkey(r) for r in lean}=={rowkey(r) for r in access('nd2-v31-hour6-crossing/publish/placements.json.gz')}
# H6/H7 white: each targeted face mapped whether geometry retained or material-only if held.
for h in ('nd2-v31-hour6-white-bank','nd2-v31-hour7-white'):
 path=h+'/publish/placements.json.gz'
 for f in access(path):
  apply(path,{**f['source'],'was':None},h.split('nd2-v31-')[1], 'geometry-face' if f['pockets'] else 'face-target-stock-geometry-or-material',dict(face=f['source']['face'],design=f['design'],pockets=len(f['pockets']),screenHeld=bool(f.get('geometryHeld') or f.get('screenGeometryHeld'))))
# Opt-in White Wards material alias; whole group geometry unchanged. Never conflate material mapped with model.
p='nd2-v31-hour6-renderer/publish/source-carriers.json.gz'
for r in access(p)['rows']:
 if str(r['group'])=='4931':apply(p,r,'h6-white-carriers','renderer-material-only',dict(code=r['code']))
# Older occupied exact physical source worker front fits: avoid redoing a candidate merely because it predates hour6.
p='nd2-v31-hour3-white-wards/publish/placements.json.gz';x=access(p)
for f in x['faceOut']:
 if not f['fits']:continue
 for fr in f['fragments']:
  apply(p,{**fr,'piece':f['piece'],'pieceIndex':f['activeSourceIndex'],'group':'4931'},'h3-white-worker','worker-overlay',dict(front=f['front']['id'],fits=f['fits']),legacy=True)
# Older casing color profile: exact stable + row + physical match, yaw rather than full quaternion.
p='nd2-v31-hour3-white-wards/publish/casing-material-addresses.json.gz'
for f in access(p)['targets']:apply(p,{**f,'group':'4931'},'h3-white-casing','material-only',dict(firstHit=bool(f.get('firstHit'))),legacy=True)
# Initial casing geometric modules: physical source only, lacks stable/active ID. Match full old row + cell+OBB/paint/quat and hold from duplicate commission.
p='nd2-v31-facades/publish/placements.json';old=access(p)
fit=access('nd2-v31-facades/publish/fit.json');blocked=collections.Counter(x['row'] for x in fit['blockedDetails'] if not x['passes'])
for f in old['placements']:
 n=5-blocked[f['row']]
 apply(p,f,'initial-white-casing','legacy-geometry' if n>0 else 'legacy-fit-held',dict(passedModelPairs=n),legacy=True)
# Current owner-level worker register: one address can have multiple original owners. Keep group-dedup and per-owner scope distinct.
groupviews=collections.defaultdict(set);groupfaces=collections.defaultdict(set);ownerinfo=collections.defaultdict(lambda:{'views':set(),'faces':set(),'ambiguousViews':set()});registerFiles={};missingOwners=set()
for p in sorted(REGISTER.glob('view-addresses-*.json.gz')):
 registerFiles[p.name]=digest(p)
 for c in load(p):
  for f in c['rows']:
   owners=[(str(o[0]),str(o[1])) for o in f['o'] if str(o[0]) in ['283','4931']]
   if not owners:continue
   fk=tuple(f['f'][:2]);keys={(*fk,*v[:3]) for v in f['v']}
   for g,o in owners:
    groupviews[g]|=keys;groupfaces[g].add(fk)
    if o not in byowner:missingOwners.add((g,o))
    ownerinfo[o]['views']|=keys;ownerinfo[o]['faces'].add(fk)
    if len(f['o'])!=1:ownerinfo[o]['ambiguousViews']|=keys
assert len(registerFiles)==22
summary=collections.defaultdict(lambda:collections.Counter());classes=collections.defaultdict(lambda:collections.defaultdict(collections.Counter));priorowner=collections.defaultdict(set)
for r in nativeRows:
 g=r['group'];samples=r['actualSourceSamples'];cs=[a for a in samples if not a['nearCell'] and not a['possibleCards130'] and not a['skyline']]
 r['clearFarSamples']=sum(a['pixels'] for a in cs);r['clearFarWallSamples']=sum(a['wallPixels'] for a in cs);r['clearFarHorizontalSamples']=r['clearFarSamples']-r['clearFarWallSamples']
 r['nearSamples']=sum(a['pixels'] for a in samples if a['nearCell']);r['coverSamples']=sum(a['pixels'] for a in samples if a['possibleCards130'] or a['skyline'])
 ow=ownerinfo[str(r['piece'])];r['workerOwnerScope']={k:len(v) for k,v in ow.items()}
 r['priorGeometry']=any(x['tier'] in ('geometry-replacement','geometry-face','worker-overlay','legacy-geometry') for x in r['pastCandidates'])
 r['priorGeomTarget']=any(x['tier'] in ('geometry-replacement','geometry-face','face-target-stock-geometry-or-material','worker-overlay','legacy-geometry','legacy-fit-held') for x in r['pastCandidates'])
 r['priorMaterial']=any(x['tier'] in ('renderer-material-only','material-only','face-target-stock-geometry-or-material') for x in r['pastCandidates'])
 for a in r['pastCandidates']:priorowner[a['tag']].add(r['key'])
 reasons=[]
 for k,condition in [('desktop-far-false',not r['far']),('phone-far-false',not r['phone']),('inside',r['inside']),('hull',r['hull']),('cut-sibling',bool(r['was'])),('near-only',r['near']),('time-dependent',r['since'] is not None),('static-skyline',r['staticSkyline'])]:
  if condition:reasons.append(k)
 if not r['paint']:reasons.append('no-source-paint')
 x=r['rot'] or dict(x=0,z=0)
 r['upright']=abs(x['x'])+abs(x['z'])<1e-7
 base=not reasons
 # Keep earlier target rows entirely out of a new mesh batch even if another face on the same source may be unprocessed.
 if r['priorGeomTarget']:reasons.append('prior-geometry-target-or-worker-hold')
 r['remainingEligibilityReasons']=reasons
 r['safeUnconditionalStructural']=base and not r['priorGeomTarget'] and not r['workerOwnerScope']['views'] and (r['paint'] or {}).get('as') not in range(64,81)
 # Housing apertures require explicit preserved source worker/nominal guards, not unguarded modeling.
 if not base:cl='native-held'
 elif r['priorGeomTarget']:cl='prior-geometry-or-target'
 elif r['clearFarSamples']>0:cl='uncovered-visible-geometry'
 else:cl='uncovered-unobserved-geometry'
 r['class']=cl;r['newAllMethod']=not r['pastCandidates']
 s=summary[g];s.update(rawRows=1,farRows=int(r['far']),phoneRows=int(r['phone']),baseEligible=int(base),priorGeometryRows=int(r['priorGeometry']),priorGeomTargetRows=int(r['priorGeomTarget']),priorMaterialRows=int(r['priorMaterial']),clearFarSamples=r['clearFarSamples'],clearFarWallSamples=r['clearFarWallSamples'],nearSamples=r['nearSamples'],coverSamples=r['coverSamples'])
 c=classes[g][cl];c.update(rows=1,priorMaterialRows=int(r['priorMaterial']),priorAnyRows=int(bool(r['pastCandidates'])),fullyNewRows=int(r['newAllMethod']),clearFarSamples=r['clearFarSamples'],clearFarWallSamples=r['clearFarWallSamples'],clearFarHorizontalSamples=r['clearFarHorizontalSamples'],workerOwnerRows=int(bool(r['workerOwnerScope']['views'])))
for g in summary:
 summary[g]['uniqueStablePieces']=len({r['piece'] for r in nativeRows if r['group']==g});summary[g]['registeredClosedViews']=len(groupviews[g]);summary[g]['registeredFaces']=len(groupfaces[g]);summary[g]['joinedRankSamples']=summary[g]['clearFarSamples']
for t,s in prior.items():s['uniqueJoinedRows']=len(priorowner[t])
assert all(r['clearFarSamples']>=0 for r in nativeRows)
remaining=[r for r in nativeRows if r['class'].startswith('uncovered')]
remaining.sort(key=lambda r:(-r['clearFarSamples'],-r['clearFarWallSamples'],r['group'],str(r['piece']),r['row']))
nativeRows.sort(key=lambda r:(r['group'],-r['clearFarSamples'],str(r['piece']),r['row']))
# Exact row/cover evidence in output. The compact working queue prioritizes clear sampled rows; unobserved follow only after true new lens proof.
emit(P/'remaining-uncovered-eligible.json.gz',remaining)
emit(P/'all-native-owner-reconciliation.json.gz',nativeRows)
emit(P/'unjoined-and-held-history.json.gz',{'rankUnjoined':rankunjoined,'priorUnjoined':historyunjoined,'missingWorkerStableIds':sorted(missingOwners)})
def bygroup_rows(rs):return {g:len([r for r in rs if r['group']==g]) for g in ('283','4931')}
out=dict(groupTotals={g:dict(v) for g,v in summary.items()},classTotals={g:{n:dict(c) for n,c in v.items()} for g,v in classes.items()},rawRankClearSamples=dict(clear),rawRankAllSamples=dict(allgroup),rankReferences=len(rank),matchedRankReferences=rankmatched,distinctMatchedNativeRows=len(rankkeys),unjoinedRankRows=len(rankunjoined),unjoinedRankClearFarSamples=sum(x['rank']['pixels'] for x in rankunjoined if not x['rank']['nearCell'] and not x['rank']['possibleCards130'] and not x['rank']['skyline']),priorPackages={k:dict(v) for k,v in prior.items()},priorFilesSHA256=priorfiles,registerFilesSHA256=registerFiles,queueCounts=bygroup_rows(remaining),scope='Exact current FAR/phone native admission, conservative per-lens potential covers. Previous modeled target rows excluded wholesale to avoid overlap. Prior opt-in/no-geometry material carriers identified separately. Historical physical-only match held from duplicate work, not strict stable+active identity. No geometry, model, live or integration result.')
(P/'reconciliation-receipt.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))
