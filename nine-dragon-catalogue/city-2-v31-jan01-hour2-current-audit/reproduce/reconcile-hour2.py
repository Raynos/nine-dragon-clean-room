#!/usr/bin/env python3
"""Source evidence reconciliation of frozen Jan 01 48 new model package and refreshed remaining target queue."""
import csv,gzip,json,pathlib,collections as C,hashlib,sys
P=pathlib.Path('/tmp/nd2-resume-audit-h2/publish')
A=pathlib.Path('/tmp/nd2-resume-audit/publish')
W=pathlib.Path('/tmp/nd2-resume-audit/current/register')
R=pathlib.Path('/workspace/scratch/9d7164ac4279/nd2-jan01-root')
H=pathlib.Path('/tmp/nd2-housing-rebuild/publish')
B=R/'piers'
T=pathlib.Path('/tmp/nd2-roof-rebuild/publish')
L=lambda p:json.load(gzip.open(p) if str(p).endswith('.gz') else open(p))
def digest(p):return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
def dump(n,x): (P/n).write_text(json.dumps(x,indent=2,sort_keys=True)+'\n')
def comp(n,x): (P/n).write_bytes(gzip.compress(json.dumps(x,separators=(',',':'),sort_keys=True).encode(),mtime=0))
pin='9354cb494088c0af2cf7a01f7832feefa5a6b6a3';art='35d4eea'
rows=L(A/'current-native-ledger.json.gz')['rows']
def key(r):return str(r['piece']),r['cell'],int(r['row'])
lookup=C.defaultdict(list)
for r in rows:
 if r['row']!=None:lookup[key(r)].append(r)
def match(q):
 a=lookup[key(q)];assert len(a)==1,key(q)
 r=a[0]
 assert all(r[k]==q[k] for k in ['center','half','rot','paint','nativeMeshHash','was','near','inside','hull','since','far','phone','staticSkyline']),key(q)
 assert r['far'] and r['phone'] and not any(r[k] for k in ['near','inside','hull','was','staticSkyline']) and r['since']==None
 return r
# exact independent current identity sources
priorstable=set(map(str,L(pathlib.Path('/tmp/nd2-resume-audit/prior/prior-selected-owner-holds.json.gz'))))
priorstable|={str(x['piece']) for x in L(pathlib.Path('/tmp/nd2-resume-audit/recovered-h23/source-owner-queue.json.gz'))}|{'20718'}
housing_src=L(H/'source-owner-queue.json.gz')
housing_map={key(x):match(x) for x in housing_src};assert len(housing_map)==233
hh=L(H/'current-native-fit-independent.json')
geom=set(hh['physicalGeometryByCurrentOwner']); assert len(geom)==163
pl=L(H/'placements.json.gz'); assert len(pl)==932
# derive geometric owners independently from actual explicit pockets; use owner hash source not status
pocket_ids={str(x['source']['piece']) for x in pl if x['pockets']}
assert geom==pocket_ids,(len(pocket_ids),len(geom))
house_ids={x[0] for x in housing_map};assert len(house_ids)==233 and not house_ids&priorstable
whole=L(H/'whole-source-owners.json.gz');assert len(whole)==233 and set(map(lambda r:key(r['source']),whole))==set(housing_map)
assert all(x['desktopPhoneBytesExact'] and x['maxActualCornerEpsilon']==0 for x in whole)
# Material-only/explicit holds from independent receipt only; no geometry classification assigned using material preview.
hold=L(H/'independent-register-owner-holds.json');print('hold keys',list(hold)[:20])
geo=L(H/'geometry-receipt.json');print('geo keys',list(geo)[:20])
owner_status={}
for q in housing_src:
 k=key(q);owner_status[k]='jan01-housing-geometry-candidate' if k[0] in geom else 'jan01-housing-no-geometry-hold'
pierreps=L(B/'source-model-receipt.json')['models'];assert len(pierreps)==12
for q in pierreps:
 k=(q['sourcePiece'],q['sourceCell'],q['sourceRow']); a=lookup[k];assert len(a)==1
 r=a[0];assert r['nativeMeshHash']==q['sourceNativeMeshHash'] and r['center']==q['sourceCenter'] and r['half']==q['sourceHalf'] and r['rot']==q['sourceRotation']
 assert r['paint']['as']==16 and r['group']=='212' and r['far'] and r['phone']
 assert q['sourcePiece'] not in priorstable|house_ids and k not in owner_status and all(not r[t] for t in ['near','inside','hull','was','staticSkyline']) and r['since']==None
 owner_status[k]='jan01-pier-complete-model-candidate'
# Full canonical register, source owner and raw bounds remain independent evidence.
register={}
for f in sorted(W.glob('view-addresses-*.json.gz')):
 for c in L(f):
  for row in c['rows']:
   owners=row['o'];owner=str(owners[0][1]) if len(owners)==1 else None
   for v in row['v']:
    k=(c['cell'],row['f'][0],v[0],v[1],v[2],row['f'][1]);assert k not in register
    register[k]=(owner,v[3],v[9:13],row['f'][10])
assert len(register)==186708
views=L(A/'current-original-view-address-status.json.gz')
byview={tuple((x[0],x[1],x[3],x[4],x[5],x[2])):x for x in views['rows']}; assert set(byview)==set(register)
guard_before={k for k,x in byview.items() if x[17]};assert len(guard_before)==58699
new_guard={};known=0;unknown=0
for k,v in L(H/'guarded-closed-addresses.json.gz'):
 k=tuple(k); r=register[k];assert k not in guard_before and k not in new_guard and r[1]==v['closedKind'] and max(abs(a-b) for a,b in zip(r[2],v['aperture']))<=.00006
 if r[0] is None:unknown+=1
 else:
  assert r[0]==v['originalOwner'];known+=1
 new_guard[k]=v
assert len(new_guard)==2080 and known==2054 and unknown==26
for k,x in byview.items():x[17]=k in guard_before or k in new_guard
# Cumulative source housing status not candidate count, with original 8,857 IDs preserved.
houses=L(A/'current-housing-backlog.json.gz');valid_houses={x['sourceId'] for x in houses}
assert house_ids<=valid_houses
assert all(x['candidateStatus']=='no-current-candidate' for x in houses if x['sourceId'] in house_ids)
for x in houses:
 pid=x['sourceId']
 if pid in geom:
  x['candidateStatus']='exact-candidate-at-least-one-fragment';x['exactCandidateRows']+=1
 elif pid in house_ids:x['candidateStatus']='held-only'
 x['jan01Status']='geometry-candidate' if pid in geom else 'material-or-stock-hold' if pid in house_ids else None
housecounts=C.Counter(x['candidateStatus'] for x in houses);assert sum(housecounts.values())==8857
comp('current-original-view-address-status.json.gz',views);comp('current-housing-backlog.json.gz',houses)
cards=C.defaultdict(C.Counter)
for k,r in register.items():
 c=cards[r[3]];c['originalAddressKeys']+=1;c['priorPreservationGuardKeys']+=k in guard_before;c['jan01NewPreservationGuardKeys']+=k in new_guard;c['jan01NewGuardUnmatchedOriginalOwner']+=k in new_guard and r[0] is None
with open(P/'source-window-preservation-current.csv','w') as f:
 cols=['sourceCard','originalAddressKeys','priorPreservationGuardKeys','jan01NewPreservationGuardKeys','jan01NewGuardUnmatchedOriginalOwner','totalPreservationGuardKeys','notYetGuardEvidencedKeys']
 w=csv.DictWriter(f,fieldnames=cols);w.writeheader()
 for k,c in sorted(cards.items(),key=lambda t:-t[1]['originalAddressKeys']):
  d={n:c[n] for n in cols if n!='sourceCard'};d['totalPreservationGuardKeys']=d['priorPreservationGuardKeys']+d['jan01NewPreservationGuardKeys'];d['notYetGuardEvidencedKeys']=d['originalAddressKeys']-d['totalPreservationGuardKeys'];w.writerow(dict(sourceCard=k,**d))
# All48 actual complete model file identities independently hashed against frozen canonical root receipt, not same filename count.
root_verify=L(R/'summary/current-glb-independent.json')
models=[]
housingreps={x['file']:x for x in L(H/'representatives.json')};roofreps={x['file']:x for x in L(T/'models/model-validation.json')['assets']}
piersreps={pathlib.Path(x['model']).name:x for x in pierreps}
roofrows=L(P/'roof-source-row-replay.json')['exactSourceRows']
assert {x['file'] for x in roofrows}==set(roofreps)
for family,paths,rep in [('housing',H,housingreps),('roof',T/'models',roofreps),('piers',B/'models',piersreps)]:
 for x in root_verify[family]['files']:
  name=pathlib.Path(x['file']).name; a=rep[name]
  f=paths/name
  assert f.is_file(),str(f)
  assert digest(f)==x['sha256']
  if family=='housing':
   src=a['source'];k=key(src);assert housing_map[k]['nativeMeshHash']==src['meshHash'] and k[0] in geom
   ref=dict(piece=k[0],cell=k[1],row=k[2],nativeMeshHash=src['meshHash'])
  elif family=='piers':
   k=(a['sourcePiece'],a['sourceCell'],a['sourceRow']);assert owner_status[k]=='jan01-pier-complete-model-candidate'
   ref=dict(piece=k[0],cell=k[1],row=k[2],nativeMeshHash=a['sourceNativeMeshHash'])
  else:
   assert a['exactSourceEnvelopePass']
   ref=dict(standingRoofRawTuple=a['sourceRow'],standingRoofRowIndex=a['sourceRowIndex'],sourceKind=a['kind'])
  models.append(dict(family=family,file=name,sha256=x['sha256'],normalizedGeometrySHA256=x['normalized_geometry_sha256'],triangles=x['triangles'],source=ref,installed=False))
assert len(models)==48 and len(set(x['sha256'] for x in models))==48 and len(set(x['normalizedGeometrySHA256'] for x in models))==48
assert not root_verify['_audit']['priorNormalizedOverlap'] and not root_verify['_audit']['priorBinaryOverlap']
assert sum(x['triangles'] for x in models)==24116
dump('canonical-new-48-model-source-receipt.json',{'sourcePin':pin,'artShortPin':art,'models':models,'independentlyMatchedModelFiles':48,'scope':'Complete source-fitted models, exact local binaries rehashed against root independent normalized parser; no runtime installation.'})
# Material-scope receipts: identify overlap with physical geometry without counting material masks as placements.
roofscope=L(T/'results/roof-material-proof.json')['selectedOwners']; roofs={str(x['owner']) for x in roofscope};assert len(roofs)==1057
con1=L(R/'concrete/masks-source-mask-receipt.json')[0]['owners'];cone={str(x['piece']) for x in con1};assert len(cone)==204
con4=L(R/'concrete/current-source-mask-receipt.json');con4ids={str(x['piece']) for y in con4 for x in y['owners']}
comp_scope=L(pathlib.Path('/tmp/nd2-housing-composite/publish/composite-summary.json'))
compids=set(comp_scope['safeOriginalOwnerIDs']);assert len(compids)==3848
all_scope=roofs|cone|con4ids|compids
# derive updated source candidate statuses and remaining high-screen composite exposures from actual archived/current owner observation ids.
old=L(A/'fresh-and-historical-current-source-owners.json.gz')
for x in old:
 k=(x['sourcePiece'],x['cell'],x['row']);pid=x['sourcePiece']
 if k in owner_status:
  assert x['status']=='not-previously-selected'
  x['status']=owner_status[k]
 x['jan01MaterialScope']=[n for n,s in [('roof-deck-cpu-pass',roofs),('concrete-native-fixed-light-pass',cone),('concrete-four-lens-cpu-proxy',con4ids),('housing-composition-exploration-held',compids)] if pid in s]
comp('current-source-camera-residual-owners.json.gz',old)
families=lambda p:64 if 64<=p<80 else p
g=C.defaultdict(list)
for x in old:
 if x['status']=='not-previously-selected':g[x['sourceGroup'],families(x['material'])].append(x)
allprior=L(A/'top100-existing-city-impact.json')['targets']+L(A/'top100-never-selected-targets.json')['targets']
metas={(x['sourceGroup'],x['materialFamily']):x for x in allprior}
queue=[]
for (gid,code),xs in g.items():
 scores=C.Counter();fresh=C.Counter();hist=C.Counter();notscoped=C.Counter();dist=[]
 for x in xs:
  for o in x['observations']:
   l=o['lens'];q=o['score'];scores[l]+=q
   (fresh if o['evidence'].startswith('fresh') else hist)[l]+=q
   if not x['jan01MaterialScope']:notscoped[l]+=q
   dist.append((o['distanceM'],q))
 if not scores:continue
 l,score=scores.most_common(1)[0]
 base=metas.get((gid,code),{})
 queue.append(dict(sourceGroup=gid,materialFamily=code,sourceCardLocationCue=base.get('sourceCardLocationCue',{}),remainingExactOwnerRows=len(xs),remainingStableOwnerIDs=sorted({x['sourcePiece'] for x in xs}),remainingSourceCells=sorted({x['cell'] for x in xs}),strongestCamera=l,strongestScreenSamples=score,strongestEvidence='fresh-current-cpu-stock' if l in fresh else 'historical-exact-source-rejoin',strongestFreshCamera=fresh.most_common(1)[0] if fresh else None,strongestHistoricalCamera=hist.most_common(1)[0] if hist else None,otherCameraSamples=dict(scores.most_common(5)),priorMaterialScopeRows=sum(bool(x['jan01MaterialScope']) for x in xs),notYetMaterialScopeRows=sum(not bool(x['jan01MaterialScope']) for x in xs),strongestOutsideJan01MaterialScope=notscoped.most_common(1)[0] if notscoped else None,sourceDistanceWeightedM=round(sum(d*w for d,w in dist)/sum(w for _,w in dist),1),approach=base.get('approach','Exact stock owner geometry; inspect actual source shape, source near/collision and aperture/cut requirements before any candidate.')))
queue.sort(key=lambda x:(-x['strongestScreenSamples'],x['sourceGroup'],x['materialFamily']))
for i,x in enumerate(queue,1):x['rank']=i
for name,arr in [('top100-residual-source-impact',queue[:100]),('top100-residual-outside-material-scope',sorted((x for x in queue if x['notYetMaterialScopeRows']),key=lambda x:-x['strongestOutsideJan01MaterialScope'][1])[:100])]:
 dump(name+'.json',{'scope':'Remaining exact original clear FAR source rows never selected for earlier geometry or current Jan01 geometry/explicit hold, independent known material scope flag. CPU first-hit camera rank, not installed or screenshot improvement. Same current source pin.', 'sourcePin':pin,'targets':arr})
 with open(P/(name+'.csv'),'w') as f:
  cols=list(arr[0]);w=csv.DictWriter(f,fieldnames=cols);w.writeheader()
  for x in arr:w.writerow({k:json.dumps(v,separators=(',',':')) if isinstance(v,(list,dict,tuple)) else v for k,v in x.items()})
summary=dict(sourcePin=pin,artShortPin=art,sourceOriginalHousing=8857,userHousingTarget=8800,housingCountDelta=57,sourceOriginalWindowBalcony=186708,userEarlierWindowTarget=187096,windowCountDelta=-388,priorGuardAddressKeys=len(guard_before),freshExactCanonicalGuardKeys=len(new_guard),freshGuardUniqueSourceOwnerMatchedKeys=known,freshGuardRegisterOwnerUnmatchedKeys=unknown,cumulativeCanonicalKeysPreserved=len(guard_before|set(new_guard)),notYetGuardEvidencedKeys=len(register)-len(guard_before|set(new_guard)),freshGeometryHousingOwners=len(geom),freshHousingSelectedOwners=len(house_ids),freshHousingNonGeometryHeldOwners=len(house_ids-geom),freshPierRepresentativeOriginalOwners=len(pierreps),freshRoofRepresentativeStandingRows=len(roofrows),newCompleteGLBs=len(models),newModelTriangles=sum(x['triangles'] for x in models),priorVerifiedRepresentativeGLBCount=651,currentVerifiedRepresentativeGLBCount=699,currentHousingStatusCounts=housecounts,roofDeckMaterialScopeExactOwners=len(roofs),concreteFixedLightNativeMaterialScopeExactOwners=len(cone),concreteFourLensCPUMaterialScopeExactOwners=len(con4ids),unionConcreteMaterialScopeExactOwners=len(cone|con4ids),overlapConcreteMaterialScope=len(cone&con4ids),housingMaterialExploratoryHoldScopeExactOwners=len(compids),freshSelectedPhysicalOwnerOverlapWithMaterialScope=len((house_ids|{q['sourcePiece'] for q in pierreps})&all_scope),notSelectedResidualScopeRows=sum(len(x) for x in g.values()),newGeometryAuditCount=0)
dump('audit-hour2-summary.json',summary);dump('current-model-owner-status.json',[{'piece':k[0],'cell':k[1],'row':k[2],'status':s} for k,s in sorted(owner_status.items())]);print(json.dumps(summary,indent=2));print('Top residual',[(x['sourceGroup'],x['materialFamily'],x['remainingExactOwnerRows'],x['strongestScreenSamples'],x['strongestCamera']) for x in queue[:15]])
