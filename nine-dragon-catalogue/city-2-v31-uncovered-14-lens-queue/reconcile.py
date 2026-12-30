"""Rank observable genuinely uncommissioned source owners. No row-only historical joins."""
import json,gzip,collections,sys,pathlib,hashlib,math,csv
W=pathlib.Path(sys.argv[1]); P=pathlib.Path(sys.argv[2]); REG=pathlib.Path(sys.argv[3]); R=pathlib.Path(sys.argv[4])
load=lambda p:json.load(gzip.open(p) if str(p).endswith('.gz') else open(p))
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def emit(n,x): (P/n).write_bytes(gzip.compress(json.dumps(x,separators=(',',':'),sort_keys=True).encode(),compresslevel=7))
rows=load(R/'current-native-ranked-rows.json.gz');rank=load(R/'current-ranked-refs.json.gz');receipt=load(R/'source-receipt.json')
def phy(r):return (r['cell'],tuple(r['center']),tuple(r['half']))
def rowphy(r):return (r['cell'],r['row'],str(r.get('piece')),tuple(r['center']),tuple(r['half']))
def idx(r):
 for k in ('pieceIndex','activePieceIndex','activeSourceIndex','activeIndex','sourcePieceIndex'):
  if k in r:return r[k]
 return None
def quat(q):return q if q is not None else dict(x=0,y=0,z=0,w=1)
by=collections.defaultdict(list); byrow=collections.defaultdict(list)
for i,r in enumerate(rows):
 r['priorCandidates']=[];r['observations']=[];r['key']=[r['cell'],r['row'],str(r.get('piece')),r['pieceIndex'],r['center'],r['half'],r['rot'],r['paint'],r['was']]
 by[phy(r)].append(r);byrow[rowphy(r)].append(r)
assert len({json.dumps(r['key']) for r in rows})==len(rows)
unmatchedRank=[]
for a in rank:
 hits=[]
 for r in byrow[rowphy(a)]:
  if a['group']!=r['group'] or a['paint']!=(r['paint'] or {}).get('as'):continue
  c=next(x for x in r['coverByLens'] if x['lens']==a['lens'])
  if any(a[k]!=c[k] for k in ('nearCell','possibleCards130','possibleCards90','skyline')):continue
  if not a['nearCell'] and not r['far']:continue
  hits.append(r)
 if len(hits)!=1:unmatchedRank.append({'ref':a,'matches':len(hits)});continue
 r=hits[0];assert not any(x['lens']==a['lens'] for x in r['observations'])
 r['observations'].append({k:a[k] for k in ('lens','pixels','wallPixels','nearCell','possibleCards130','possibleCards90','skyline','rankGroup')})
refs=collections.defaultdict(collections.Counter);files={};unjoined=[];strictConf=collections.Counter()
def read(p):
 p=pathlib.Path(p);p=p if p.is_absolute() else W/p
 files[str(p.relative_to(W))]=digest(p);return load(p)
def apply(src,ref,tag,tier,design=None,face=None):
 r=dict(ref)
 for old,new in [('sourceCenter','center'),('sourceHalf','half'),('sourceRot','rot'),('sourcePaint','paint'),('sourceMeshSHA256','meshHash')]:
  if old in r:r.setdefault(new,r[old])
 refs[tag]['sourceRefs']+=1
 if not all(k in r for k in ('cell','center','half')):refs[tag]['noPhysicalIdentity']+=1;return
 candidates=by[phy(r)]
 if not candidates:refs[tag]['notObservedPhysical']+=1;return
 matches=[]
 g=r.get('group',r.get('owner'))
 for x in candidates:
  if g is not None and str(g)!=str(x['sourceOwnerGroup']):continue
  if r.get('piece') is not None and str(r['piece'])!=str(x['piece']):continue
  if idx(r) is not None and idx(r)!=x['pieceIndex']:continue
  if 'rot' in r and quat(r['rot'])!=quat(x['rot']):continue
  if 'paint' in r and r['paint']!=x['paint']:continue
  if 'was' in r and r['was']!=x['was']:continue
  mesh=r.get('nativeHash',r.get('meshHash',r.get('stockGeometryHash',r.get('nativeMeshHash'))))
  if mesh is not None and mesh!=x['nativeMeshHash']:continue
  if 'yaw' in r and x['rot']:
   a=2*math.atan2(x['rot']['y'],x['rot']['w'])
   if abs((a-r['yaw']+math.pi)%(2*math.pi)-math.pi)>1e-7:continue
  matches.append(x)
 if len(matches)!=1:
  refs[tag]['physicalMismatchOrAmbiguity']+=1
  unjoined.append({'file':src,'tag':tag,'tier':tier,'identity':{k:r.get(k) for k in ('row','cell','piece','center','half','rot','paint','was')},'matching':len(matches)})
  # Keep matching physically identical potentially already targeted rows conservatively out of the build queue, but never claim geometry.
  for x in candidates:
   x['priorCandidates'].append({'tag':tag,'tier':'uncertain-legacy-hold','confidence':'physical-same-but-native-fields-conflict','design':design,'face':face,'priorRow':r.get('row')})
  return
 x=matches[0]
 strict=all([r.get('piece') is not None,idx(r) is not None,'paint' in r,'rot' in r,'was' in r or mesh is not None,r.get('row')==x['row']])
 conf='exact-native-signature' if strict else 'unique-physical-legacy-hold'
 if r.get('row')!=x['row']:refs[tag]['legacyRowDrift']+=1
 if mesh:refs[tag]['meshHashMatch']+=1
 refs[tag]['joinedRefs']+=1;strictConf[conf]+=1
 e={'tag':tag,'tier':tier,'confidence':conf,'design':design,'face':face,'priorRow':r.get('row')}
 if e not in x['priorCandidates']:x['priorCandidates'].append(e)
def oldlookup(directory,field='rows',file='source-native.json.gz'):
 p=directory+'/publish/'+file
 if not (W/p).exists():return {}
 d=read(p); rs=d[field] if isinstance(d,dict) else d
 return {(x.get('cell'),x.get('row'),str(x.get('piece'))):x for x in rs}
def enrich(r,lookup):
 s=lookup.get((r.get('cell'),r.get('row'),str(r.get('piece'))),{})
 return {**s,**r}
# Whole current H8 reconciliation used for two historically very repeated groups. Re-verify all actual native values; do not reuse its stale rank samples.
p='nd2-v31-hour8-remainder-audit/publish/all-native-owner-reconciliation.json.gz'
for old in read(p):
 for e in old['pastCandidates']:
  t=e['tier'];tier=('geometry' if t in ('geometry-replacement','geometry-face','worker-overlay','legacy-geometry') else 'material' if t in ('material-only','renderer-material-only') else 'target-held')
  apply(p,old,'h8-reconciled/'+e['tag'],tier,e['details'].get('design'),e['details'].get('face'))
# Published prior fit ledgers. Ignore stock/context rows, only selected geometry or explicit held/material rows.
handled={'nd2-v31-hour6-crossing','nd2-v31-hour6-white-bank','nd2-v31-hour7-white','nd2-v31-hour3-white-wards','nd2-v31-facades'}
for f in sorted(W.glob('nd2-v31-*/publish/placements.json*')):
 h=f.parent.parent.name
 if h in handled:continue
 p=str(f.relative_to(W));d=read(p);tag=h.removeprefix('nd2-v31-')
 if isinstance(d,list):
  for a in d:
   s=a.get('source',a)
   if 'pockets' in a:t='geometry' if a['pockets'] and not a.get('geometryHeld') and not a.get('screenGeometryHeld') else 'target-held'
   else:t='geometry' # lists contain validated replacements/mounted GLBs
   apply(p,s,tag,t,a.get('design'),s.get('face'))
 elif 'accepted' in d:
  lookup=oldlookup(h)
  for a in d['accepted']:apply(p,enrich(a,lookup),tag,'geometry',a.get('id'))
 elif 'fits' in d:
  lookup=oldlookup(h)
  for a in d['fits']:apply(p,enrich(a,lookup),tag,'geometry',a.get('design'))
 elif 'targetRows' in d and isinstance(d['targetRows'],list) and d['targetRows'] and isinstance(d['targetRows'][0],dict):
  for a in d['targetRows']:apply(p,a,tag,'geometry',a.get('design'))
 elif 'placements' in d:
  for a in d['placements']:apply(p,a,tag,'geometry',a.get('design'))
 else:refs[tag]['manualNonComparableLedger']+=1
# H9 group2571 explicitly preserved whole source roof lid, glass and actual worker shell owners.
p='nd2-v31-hour9-2571/publish/all-owner-queue.json.gz'
for a in read(p):
 if a['family'] is None:apply(p,a,'hour9-2571-explicit-stock-hold','target-held','glass or worker shell or original lid preserved')
# older station structural modules and associated overlays, both geometry, explicitly selected.
p='nd2-v31-hour4-station-north/publish/candidate-placements.json.gz'
d=read(p)
for k in ('structural','overlays'):
 for a in d[k]:apply(p,a['source'],'h4-station-north','geometry',a.get('design'))
# old lower/middle New Tower worker placements and restored native detail segments.
h='nd2-v31-hour3-new-tower';look=oldlookup(h,file='extraction.json.gz')
p=h+'/publish/mounts.json.gz'
for x in read(p)['placements']:apply(p,enrich(x,look),'h3-newtower-worker','geometry',x.get('id'))
p=h+'/publish/restoration-mounts.json.gz'
for x in read(p)['selected']:apply(p,x,'h3-newtower-restore','geometry',x.get('id'))
# Earlier split housing shell and bridge exact physical source context, not a stale row-only join.
p='nd2-v31-hour2-housing/publish/source-address.json'
for a in read(p)['nightMarketReference']:
 apply(p,dict(cell=a['cell'],row=a['row'],piece=a['piece'],group=a['group'],center=a['worldCenter'],half=[v/2 for v in a['size']]),'h2-housing-worker','geometry','worker-front overlays')
p='nd2-v31-hour2-crossing/publish/context.json.gz'
for a in read(p)['context']:
 if a['owner']=='310' and a['row']==237776:apply(p,{**a,'piece':'2887'},'h2-crossing-bridge','geometry','existing backed-core bridge relief')
# Previously commissioned material-only carrier studies (do not call geometric coverage).
for f in sorted(W.glob('nd2-v31-hour*/publish/source-carriers.json.gz')):
 p=str(f.relative_to(W));d=read(p)
 for a in d['rows']:apply(p,a,f.parent.parent.name,'material',str(a.get('code')))
p='nd2-v31-hour4-blindbacks/publish/casing-material-addresses.json.gz'
for a in read(p)['targets']:apply(p,{**a,'group':'1443'},'h4-blindbacks-material','material',face=a.get('face'))
# Active exact worker register owner-address count - not face clipping count.
observedOwners={str(r['piece']) for r in rows if r['piece'] is not None}
views=collections.defaultdict(set);regfiles={}
for f in sorted(REG.glob('view-addresses-*.json.gz')):
 regfiles[f.name]=digest(f)
 for c in load(f):
  for a in c['rows']:
   k=tuple(a['f'][:2])
   ids=[str(o[1]) for o in a['o'] if str(o[1]) in observedOwners]
   if not ids:continue
   v={(*k,*x[:3]) for x in a['v']}
   for id in ids:views[id]|=v
assert len(regfiles)==22
# Classify per-owner without claiming all source faces are improved.
group=collections.defaultdict(collections.Counter);groupPaint=collections.defaultdict(collections.Counter);groupLenses=collections.defaultdict(collections.Counter)
for r in rows:
 samples=[a for a in r['observations'] if not a['nearCell'] and not a['possibleCards130'] and not a['skyline']]
 r['clearFAR']=sum(a['pixels'] for a in samples);r['clearFARwall']=sum(a['wallPixels'] for a in samples)
 r['workerViewsOwnerOnly']=len(views[str(r['piece'])]); prior=r['priorCandidates'];r['mappedGeom']=any(x['tier']=='geometry' for x in prior)
 r['mappedTargetHold']=any(x['tier'] in ('target-held','uncertain-legacy-hold') for x in prior)
 r['mappedMaterial']=any(x['tier']=='material' for x in prior)
 reasons=[]
 if not r['far']:reasons.append('not-desktop-FAR')
 if not r['phone']:reasons.append('not-phone-FAR')
 for k in ('inside','hull','near','was','staticSkyline'):
  if r[k]:reasons.append(k)
 if r['since'] is not None:reasons.append('time-dependent')
 if not r['paint']:reasons.append('no-paint')
 if not r['clearFAR']:reasons.append('no-clear-sample')
 r['nativeHoldReasons']=reasons
 paint=(r['paint'] or {}).get('as')
 if reasons:status='native-held'
 elif r['mappedGeom']:status='prior-geometry'
 elif r['mappedTargetHold']:status='prior-target-held'
 elif paint==25:status='glass-hold'
 elif paint in (18,21) and r['clearFARwall']==0:status='top-floor-hold'
 elif r['workerViewsOwnerOnly'] or paint in range(64,81):status='conditional-worker-guard'
 elif r['clearFARwall']==0:status='conditional-horizontal-top'
 elif paint not in (16,18,19,21,38):status='conditional-material-guard'
 else:status='ready-opaque-vertical'
 r['status']=status
 r['newGeometryRequiresReview']=status.startswith('conditional')
 r['firstBuildGuard']='Preserve original whole-piece FAR/phone admission, collision/nav, stock near, upper face, room/painter/cut and skyline covers; no increase outside native OBB; rejoin exact key+mesh SHA at integration.'
 g=next((a['rankGroup'] for a in r['observations']),'group:'+str(r['group']))
 r['rankGroup']=g
 q=group[g];q['rawSampledRows']+=1;q['clearFAR']+=r['clearFAR'];q['clearFARwall']+=r['clearFARwall'];q['rows:'+status]+=1;q['samples:'+status]+=r['clearFAR'];q['wall:'+status]+=r['clearFARwall'];q['mappedMaterialSamples']+=r['clearFAR']*r['mappedMaterial']
 if status in ('ready-opaque-vertical','conditional-worker-guard','conditional-horizontal-top','conditional-material-guard'):
  groupPaint[g][str(paint)]+=r['clearFAR']
  for a in samples:groupLenses[g][a['lens']]+=a['pixels']
def priority(q):return q['samples:ready-opaque-vertical']+0.55*q['samples:conditional-worker-guard']+0.1*q['samples:conditional-horizontal-top']+0.3*q['samples:conditional-material-guard']
ranked=[]
for g,q in sorted(group.items(),key=lambda s:(-priority(s[1]),-s[1]['clearFAR'],s[0])):
 if priority(q)<=0:continue
 ranked.append(dict(group=g,rank=len(ranked)+1,priorityScore=round(priority(q),1),**dict(q),remainingPaintSamples=dict(groupPaint[g]),remainingLenses=dict(groupLenses[g]),nativeGroupCounts=receipt['groupNativeCounts'].get(g.removeprefix('group:'),{})))
top=[q for q in ranked if q['group'].startswith('group:')][:30]; top+= [q for q in ranked if not q['group'].startswith('group:')][:12]; topgroups={g['group'] for g in top}
eligible=[r for r in rows if r['rankGroup'] in topgroups and r['status'] in ('ready-opaque-vertical','conditional-worker-guard','conditional-horizontal-top','conditional-material-guard')]
eligible.sort(key=lambda r:(next(q['rank'] for q in top if q['group']==r['rankGroup']),-r['clearFAR'],r['row']))
emit('ranked-remaining-source-owners.json.gz',eligible)
emit('observed-source-reconciliation.json.gz',rows)
emit('unjoined-history-and-rank.json.gz',{'rank':unmatchedRank,'history':unjoined})
(P/'ranked-groups.json').write_text(json.dumps(ranked,indent=2)+'\n')
(P/'reconciliation-receipt.json').write_text(json.dumps(dict(pin=receipt['nativeInfo'],lensCount=len(receipt['lenses']),rankReferences=len(rank),matchedRankReferences=sum(len(r['observations']) for r in rows),rankUnjoined=len(unmatchedRank),nativeRows=len(rows),rankedGroups=len(ranked),top30GroupsAnd12UngroupedPiecesRows=len(eligible),priorMappings={k:dict(v) for k,v in refs.items()},priorFileSHA256=files,registerSHA256=regfiles,confidence=dict(strictConf),allGroupCoverage={k:dict(v) for k,v in group.items()}),indent=2)+'\n')
print('lens',len(receipt['lenses']),'rank misses',len(unmatchedRank),'sampled',len(rows),'top sources',len(eligible))
for q in top:print(q['rank'],q['group'],q['priorityScore'],q['clearFAR'],q.get('samples:ready-opaque-vertical',0),q.get('samples:conditional-worker-guard',0),q.get('samples:prior-geometry',0),q.get('samples:prior-target-held',0),q['remainingPaintSamples'])
