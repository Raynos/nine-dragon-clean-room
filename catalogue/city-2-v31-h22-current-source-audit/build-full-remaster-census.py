#!/usr/bin/env python3
"""Full original housing/view-address backlog; source identity and evidence only, never fabricated installations."""
import pathlib,gzip,json,collections,csv,hashlib,sys,math
r=pathlib.Path(sys.argv[1]);p=r/'publish';reg=r/'register'
def load(f):return json.load(gzip.open(f) if f.suffix=='.gz' else open(f))
homes=load(reg/'housing-blocks.json.gz');stock=load(reg/'register-summary.json');native=load(r/'current-native-ledger.json.gz')
cov=load(p/'candidate-native-coverage.json.gz');receipt=load(r/'area/collected/source-receipt.json')
guard={tuple(x) for x in cov['guardedClosedAddresses']}
exact={tuple(x) for x in cov['exact']};physical={tuple(x) for x in cov['physicalOnly']};held={tuple(x) for x in cov['heldOnly']}
byId=collections.defaultdict(list)
for x in native['rows']:byId[str(x['piece'])].append(x)
rank=load(r/'area/collected/current-ranked-refs.json.gz');byRank=collections.defaultdict(collections.Counter);byLens=collections.defaultdict(collections.Counter)
for x in rank:
 if x['nearCell'] or x['possibleCards130'] or x['skyline']:continue
 id=str(x['piece']);byRank[id]['clearFAR']+=x['pixels'];byRank[id]['wallFAR']+=x['wallPixels'];byLens[id][x['lens']]+=x['wallPixels']
# Macro scopes are associated source addresses, not installation or geometric guard proof.
macroScope=collections.defaultdict(set);macroEvidence=[]
for hour in ('18','19','20','21','22'):
 f=r.parent/f'nd2-v31-hour{hour}-playable-macro'/'publish'/'current-window-scope-addresses.json.gz'
 if not f.exists():continue
 for k,v in load(f):
  # native identity includes front ordinal: both same current register.
  for lens in v.get('lenses',[]):macroScope[tuple(k)].add('H'+hour+':'+lens)
 macroEvidence.append({'path':str(f.relative_to(r.parent)),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
glaze=set()
for hour in ('19','20','21','22'):
 f=r.parent/f'nd2-v31-hour{hour}-window-glazing'/'publish'/'original-address-associations.json.gz'
 if f.exists():glaze.update(tuple(k) for k,v in load(f))
homeBy={str(x[0]):x for x in homes};addrRows=[];byOwner=collections.defaultdict(collections.Counter);byType=collections.Counter();byCard=collections.defaultdict(collections.Counter);seen=set();exactGuardMatches=set();macroMatches=set();glazeMatches=set()
for f in sorted(reg.glob('view-addresses-*.json.gz')):
 for cell in load(f):
  for row in cell['rows']:
   owners=row['o'];owner=str(owners[0][1]) if len(owners)==1 else None;group=str(owners[0][0]) if len(owners)==1 else None
   ownerStatus='exact-original-housing' if owner in homeBy else ('unique-nonhousing-source' if owner is not None else ('ambiguous' if owners else 'unmatched'))
   card=row['f'][10];local=row['f'][11]
   for v in row['v']:
    key=(cell['cell'],row['f'][0],row['f'][1],v[0],v[1],v[2]);assert key not in seen;seen.add(key)
    g=(cell['cell'],row['f'][0],v[0],v[1],v[2],row['f'][1]) in guard
    if g:exactGuardMatches.add(key)
    ms=macroScope.get(key,set()); gs=key in glaze
    if ms:macroMatches.add(key)
    if gs:glazeMatches.add(key)
    c=byCard[card];c['addresses']+=1;c['guarded']+=g;c['macroScope']+=bool(ms);c['glazeScope']+=gs;c[ownerStatus]+=1
    byType[v[3]]+=1
    if owner is not None:
     x=byOwner[owner];x['associatedAddresses']+=1;x['guardedAddresses']+=g;x['macroScopeAddresses']+=bool(ms);x['glazingScopeAddresses']+=gs;x[v[3]]+=1
    # The address key and stock rectangle preserve source identity; private household metadata stays in original register.
    addrRows.append([*key,owner,group,ownerStatus,card,local,v[3],v[13],*v[9:13],g,sorted(ms),gs])
assert len(addrRows)==stock['privateViews']==186708
assert byType==stock['viewKinds']
def bkt(s):
 # Only rough physical-envelope queue labels, not claims of installed model families.
 width=max(s[0],s[2]);depth=min(s[0],s[2]);height=s[1]
 return ('short' if height<9 else 'stack' if height<24 else 'tower' if height<48 else 'tall-tower',
         'narrow' if depth<5 else 'medium' if depth<12 else 'deep',
         'compact' if width<8 else 'broad' if width<24 else 'wide')
housing=[];groups=collections.defaultdict(collections.Counter)
def statuses(pid,rows):
 keys={(pid,x['cell'],x['row']) for x in rows}
 if keys&exact:return 'exact-candidate-fragment'
 if keys&physical:return 'physical-only'
 if keys&held:return 'held-only'
 return 'no-current-candidate'
for raw in homes:
 pid,group,center,size,yaw,paint,location,cover=raw;pid=str(pid);group=str(group);rows=byId.get(pid,[]);st=statuses(pid,rows);family=bkt(size)
 c=byOwner[pid];rankc=byRank[pid];eligible=sum(x['far'] and x['phone'] and not any(x[k] for k in ('near','inside','hull','since','was','staticSkyline')) for x in rows)
 result={'sourceId':pid,'sourceGroup':group,'center':center,'rawSourceSize':size,'yaw':yaw,'paint':paint,'sourceLocationCue':location,'rawCoverCue':cover,'nativeRows':len(rows),'nativeExactWholeCandidateRows':sum((pid,x['cell'],x['row']) in exact for x in rows),'nativeEligibleFarFragmentRows':eligible,'candidateStatus':st,'envelopeQueueFamily':'/'.join(map(str,(*family,paint))),'addressCounts':dict(c),'clearFARHistoricalSamples':rankc.get('clearFAR',0),'clearFARHistoricalWallSamples':rankc.get('wallFAR',0),'highestCameraWallLens':byLens[pid].most_common(1)[0][0] if byLens[pid] else None}
 housing.append(result);g=groups[result['envelopeQueueFamily']];g['housing']+=1;g[st]+=1;g['associatedAddresses']+=c['associatedAddresses'];g['guardedAddresses']+=c['guardedAddresses'];g['macroScopeAddresses']+=c['macroScopeAddresses'];g['glazeScopeAddresses']+=c['glazingScopeAddresses'];g['clearFARWallSamples']+=rankc.get('wallFAR',0)
assert len(housing)==stock['housingBlocks']==8857
housing.sort(key=lambda x:(x['candidateStatus']!='no-current-candidate',-x['clearFARHistoricalWallSamples'],-x['addressCounts'].get('associatedAddresses',0),x['sourceId']))
schema=['cell','faceId','faceOrdinal','bayRow','bayCol','seed','uniqueSourceOwner','sourceGroup','ownerStatus','rootLocationCue','localCardCue','windowOrBalconyKind','walkFlag','apertureX','apertureY','apertureWidth','apertureHeight','exactExistingGuardEvidence','associatedMacroScope','associatedGlazeScope']
emit=lambda n,d:(p/n).write_bytes(gzip.compress(json.dumps(d,separators=(',',':'),sort_keys=True).encode(),compresslevel=8,mtime=0))
emit('full-original-housing-backlog.json.gz',housing);emit('full-original-view-address-status.json.gz',{'schema':schema,'rows':addrRows})
with open(p/'housing-envelope-family-queue.csv','w') as f:
 cols=['housing','exact-candidate-fragment','physical-only','held-only','no-current-candidate','associatedAddresses','guardedAddresses','macroScopeAddresses','glazeScopeAddresses','clearFARWallSamples'];w=csv.writer(f);w.writerow(['roughEnvelopePhaseQueueFamily',*cols]);w.writerows([k,*[c[x] for x in cols]] for k,c in sorted(groups.items(),key=lambda q:(-q[1]['clearFARWallSamples'],-q[1]['no-current-candidate'],q[0])))
with open(p/'window-address-status-by-source-card.csv','w') as f:
 cols=['addresses','guarded','macroScope','glazeScope','exact-original-housing','unique-nonhousing-source','ambiguous','unmatched'];w=csv.writer(f);w.writerow(['sourceCardCue',*cols]);w.writerows([k,*[v[x] for x in cols]] for k,v in sorted(byCard.items(),key=lambda q:-q[1]['addresses']))
summary={'sourcePin':stock['sourceCommit'],'originalHousingRows':len(housing),'originalViewAddressRows':len(addrRows),'windowKinds':dict(byType),'housingCandidateStatus':dict(collections.Counter(h['candidateStatus'] for h in housing)),'viewOwnerStatus':dict(collections.Counter(x[8] for x in addrRows)),'uniqueExistingGeometryGuardAddresses':len(exactGuardMatches),'associatedMacroAddresses':len(macroMatches),'associatedGlazeAddresses':len(glazeMatches),'roughEnvelopePhaseQueueFamilies':len(groups),'macroScopeSources':macroEvidence,'guardScope':'Evidence of protected existing source apertures, not a substituted window model or runtime installation. Macro/glaze associations include CPU-only queued owners and are not visual pixel proofs. Original source address count includes balconies and nonhousing/unmatched views; never silently assign unknown ownership. Stock raw dimensions and rough queue bins do not imply distinct models. No changes to world layout or gameplay.'}
(p/'full-remaster-census-summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
