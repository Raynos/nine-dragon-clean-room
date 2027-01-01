#!/usr/bin/env python3
"""Current main source camera/owner audit. Separate fresh raw-source first hits, historical exact source observations, candidate coverage and guard evidence. No inference of installed assets or live gameplay."""
import csv,collections as C,gzip,hashlib,json,math,pathlib,sys
from collections import defaultdict,Counter
R=pathlib.Path(sys.argv[1]);P=R/'publish';P.mkdir(exist_ok=True)
load=lambda p:json.load(gzip.open(p) if str(p).endswith('.gz') else open(p))
dump=lambda name,x:(P/name).write_text(json.dumps(x,indent=2,sort_keys=True)+'\n')
compact=lambda name,x:(P/name).write_bytes(gzip.compress(json.dumps(x,separators=(',',':'),sort_keys=True).encode(),mtime=0,compresslevel=8))
pin='9354cb494088c0af2cf7a01f7832feefa5a6b6a3'; oldpin='854c5ef61bb0f3c9c8b8d782481c63d98c72c081'
prior=R/'prior';cur=R/'current';h23=R/'recovered-h23'
reg=load(cur/'register/register-summary.json');oldreg=load(prior/'stock-register-summary.json')
assert all(v==oldreg[k] for k,v in reg.items() if k!='sourceCommit')
native=load(cur/'expanded-ledger/current-native-ledger.json.gz');rows=native['rows']+load(cur/'ledger/ranked-unowned-current.json.gz')
physical=lambda x:(str(x['piece']),x['cell'],x['row'],tuple(x['center']),tuple(x['half']))
key=lambda x:(str(x['piece']),x['cell'],x['row'])
by=defaultdict(list);bykey=defaultdict(list)
for x in rows:by[physical(x)].append(x);bykey[key(x)].append(x)
checkfields=('rot','paint','was','near','inside','hull','since','far','phone','staticSkyline','nativeMeshHash')
def exact_prior(x):
 q=[r for r in by[physical(x)] if all(r[k]==x[k] for k in checkfields)]
 return q[0] if len(q)==1 else None
hist=load(prior/'68-lens-current-rejoin/current-native-ranked-rows.json.gz')
histBy=defaultdict(list)
for x in hist:
 r=exact_prior(x)
 assert r is not None,(x['piece'],x['row'],x['cell'])
 histBy[physical(x)].append(x)
refs=load(prior/'68-lens-current-rejoin/current-ranked-refs.json.gz')
assert len(hist)==7221 and len(refs)==15412
h22cov=load(prior/'candidate-native-coverage.json.gz');ex,ph,held=[set(tuple(x) for x in h22cov[n]) for n in ('exact','physicalOnly','heldOnly')]
h22stable=load(prior/'prior-selected-owner-holds.json.gz')
h23row=load(h23/'source-owner-queue.json.gz')
h23coverage=load(h23/'coverage-receipt.json')
h23keys=set();h23geom=set();h23stock=set()
for x in h23row:
 q=exact_prior(x);assert q is not None
 k=key(q);h23keys.add(k)
 if h23coverage['owners'][str(q['piece'])]['geometry']>0:h23geom.add(k)
 else:h23stock.add(k)
assert len(h23geom)==204 and len(h23stock)==47 and len(h23keys)==251
assert not (h23keys&(ex|ph|held))
# Recovered code27 only source proof unless complete model output is verified by parent; hold source owner if geometry status not independently recovered.
code27=[r for r in rows if str(r['piece'])=='20718']; assert len(code27)==1
prior_owner=set(map(str,h22stable))|{k[0] for k in h23keys}|{'20718'}
# address and stock-guard joins on current native register; no duplicate or fabricated window count.
register={}
addresses=defaultdict(Counter);cards=defaultdict(Counter)
for f in sorted((cur/'register').glob('view-addresses-*.json.gz')):
 for c in load(f):
  for row in c['rows']:
   owners=row['o'];owner=str(owners[0][1]) if len(owners)==1 else None
   for v in row['v']:
    k=(c['cell'],row['f'][0],v[0],v[1],v[2],row['f'][1]);assert k not in register
    register[k]=(owner,v[3],v[9:13],row['f'][10])
    addresses[owner][v[3]]+=1;cards[row['f'][10]]['sourceAddresses']+=1
oldguard={tuple(x) for x in h22cov['guardedClosedAddresses']}
assert oldguard<=set(register)
newguard=set()
for k,v in load(h23/'guarded-closed-addresses.json.gz'):
 k=tuple(k);r=register[k]
 assert r[0]==v['originalOwner'] and r[1]==v['closedKind'] and max(abs(a-b) for a,b in zip(r[2],v['aperture']))<=.00006
 newguard.add(k)
assert len(newguard)==1350 and not oldguard&newguard; allguard=oldguard|newguard
for k in allguard:cards[register[k][3]]['exactPreservationGuardEvidence']+=1
assert len(register)==186708
groupsMeta={str(x['id']):x for x in load(cur/'register/groups.json.gz')}
homes={str(x[0]):x for x in load(cur/'register/housing-blocks.json.gz')}
homeby=defaultdict(list)
for x in rows:
 if str(x['piece']) in homes:homeby[str(x['piece'])].append(x)
status_houses=Counter()
housing_out=[]
for pid,x in homes.items():
 ks={key(r) for r in homeby[pid]};status='exact-candidate-at-least-one-fragment' if ks&(ex|h23geom) else 'physical-only' if ks&ph else 'held-only' if ks&(held|h23stock) or pid=='20718' else 'no-current-candidate'
 status_houses[status]+=1
 housing_out.append(dict(sourceId=pid,sourceGroup=x[1],center=x[2],rawSourceSize=x[3],yaw=x[4],paint=x[5],sourceLocationCue=x[6],rawCoverCue=x[7],candidateStatus=status,exactCandidateRows=sum(k in ex|h23geom for k in ks),nativeRows=len(ks),sourceAddressTypes=dict(addresses[pid])))
assert sum(status_houses.values())==8857
# Scope distinction: broad material repair is not the same as a novel mesh. Protect existing candidates and explicit holds.
def family(p):
 return 64 if isinstance(p,int) and 64<=p<80 else p
approaches={4:'Existing steep native retaining LAND material only. Strong readable 9.3m tier/13.5m lot or structural buttress rhythm on opaque rock; retain original holes, fixtures, lamps, ledge and top; FAR only and derivative-filtered.',64:'Whole existing apartment masonry/plaster, 3m source storeys, broad stair/riser shadow and 4–7-floor breaks; preserve each original worker opening, lamp/cut/view and source phase; avoid all unguarded recesses.',80:'Original back-wall architectural hierarchy (3.2m storeys, lot/service cores, bearing joints and tier scale). Keep actual apertures, lamps, nominal façade phase, existing shape and near replacement; no new cylinder.',16:'Large visible existing concrete support. Broad cast-pour panel rhythm, beam bearing/underside shadow and material separation; stock top, collision, edges and source owners exact.',19:'Original corrugated/tin roofs, broad weather strips, real seam filtering, stair/roof bank silhouette. Preserve existing floor/top, narrow ridges in shader only unless independent existing geometry fit.',18:'Original street/roof slabs. Treat roofs or fascia with distinct broad paving/bearing patterns; no changes to walkable plane, collision or source silhouette.',25:'Existing office tower glass with deep original storey/structural mullion rhythm, sun/reflection hierarchy; protect original lamp state, opaque mask, source geometry and actual aperture phase.',38:'Existing structural steel/truss skin. Beam flange/segment rhythm and underside shading; preserve spans, connection silhouettes and thin rail filtering.',27:'Existing timber/panel wall. Large beam-and-panel bay rhythm, wet/dry accents and selective guarded relief; preserve original source corners, openings and stock cap.'}
def status(r):
 k=key(r);pid=k[0];p=(r['paint'] or {}).get('as')
 if r['piece'] is None:return 'no-stable-source-owner-hold'
 if not (r['far'] and r['phone']) or any(r.get(k) for k in ('near','inside','hull','was','staticSkyline')) or r.get('since')!=None or p==None:return 'native-guard-hold'
 if k in h23geom:return 'recovered-h23-geometry-candidate'
 if k in h23stock:return 'recovered-h23-material-or-stock-hold'
 if k in ex:return 'prior-h22-geometry-candidate'
 if k in ph or k in held or pid in prior_owner:return 'prior-target-or-physical-hold'
 return 'not-previously-selected'
# join 12 new source rank snapshots by exact physical -> one current native row. Other 56 source views remain historical.
fresh={d['lens']:d for d in (load(f) for f in sorted((cur/'fresh-12').glob('*-rank.json')))}
freshEyes={lid:d['sourceCamera']['eye'] for lid,d in fresh.items()}
receipt=load(prior/'68-lens-current-rejoin/source-receipt.json')
eyes={x['id']:x['source']['eye'] for x in receipt['lenses']}|freshEyes
ob=defaultdict(list);fresh_unjoined=[];old_unjoined=[];fresh_near_or_cover=0
# attach per original exact native row; separate source only identity from pixel observations.
def merge(r,lens,x,kind):
 fam=family((r['paint'] or {}).get('as'))
 if r['piece'] is None:return
 if x.get('nearCell') or x.get('staticSkyline',x.get('skyline')) or x.get('possibleCover',bool(x.get('possibleCards130'))):return
 # roof slab top matters just as visible walls; other families use upright and underside only when fresh.
 wall=x['wallPixels']; top=x.get('topPixels',0);low=x.get('lowerPixels',0)
 total=x['pixels'];score=(wall+top+low if fam in (18,19) else wall+low)
 if score<=0:return
 d=math.dist(eyes[lens],r['center'])
 ob[(physical(r),r['nativeMeshHash'])].append((lens,score,wall,top,low,total,kind,d,r))
for lid,d in fresh.items():
 for x in d['rows']:
  if x['nearCell'] or x['staticSkyline'] or x['possibleCover']:fresh_near_or_cover+=1;continue
  if x['piece']==None:continue
  q=[r for r in by[physical(x)] if (r['paint'] or {}).get('as')==x['paint']]
  if len(q)!=1:fresh_unjoined.append(dict(lens=lid,piece=x['piece'],cell=x['cell'],row=x['row'],matches=len(q)));continue
  merge(q[0],lid,x,'fresh-current-cpu-stock')
for x in refs:
 lid=x['lens']
 if lid in fresh:continue
 if x['nearCell'] or x['possibleCards130'] or x['skyline']:continue
 if x['piece']==None:continue
 old=[r for r in histBy[physical(x)] if (r['paint'] or {}).get('as')==x['paint']]
 if len(old)!=1:old_unjoined.append(dict(lens=lid,piece=x['piece'],row=x['row'],matches=len(old)));continue
 r=exact_prior(old[0]);assert r
 # no detailed top/lower distinction in historic refs; use first-hit wall samples and historical nonwall for roof families only.
 if family(x['paint']) in (18,19):x={**x,'topPixels':max(0,x['pixels']-x['wallPixels'])}
 merge(r,lid,x,'historical-exact-source-rejoin')
# per scope group where each strongest camera score is an actual ray/coverage count; no sums disguised as unique pixels.
g=defaultdict(lambda:dict(lenses=Counter(),wall=Counter(),fresh=Counter(),historical=Counter(),rows={},weights=[],statuses=Counter(),novelLenses=Counter(),novelRows={},novelFresh=Counter(),novelWeights=[]))
ownerDetailed=[]
for ident,items in ob.items():
 r=items[0][-1];p=(r['paint'] or {}).get('as');fam=family(p);s=status(r);gg=(str(r['group']),fam);d=g[gg];d['statuses'][s]+=1;d['rows'][ident]=r
 nov=s=='not-previously-selected'
 if nov:d['novelRows'][ident]=r
 for lens,score,wall,top,low,total,kind,dist,_ in items:
  d['lenses'][lens]+=score;d['wall'][lens]+=wall;d['weights'].append((dist,score))
  q='fresh' if kind.startswith('fresh') else 'historical';d[q][lens]+=score
  if nov:
   d['novelLenses'][lens]+=score;d['novelWeights'].append((dist,score))
   if q=='fresh':d['novelFresh'][lens]+=score
 ownerDetailed.append(dict(sourcePiece=str(r['piece']),sourceGroup=str(r['group']),material=p,cell=r['cell'],row=r['row'],nativeMeshHash=r['nativeMeshHash'],center=r['center'],half=r['half'],status=s,observations=[{'lens':l,'score':score,'wallPixels':w,'topPixels':t,'lowerPixels':lo,'evidence':k,'distanceM':round(dist,1)} for l,score,w,t,lo,_,k,dist,_ in items]))
def makeentry(gg,d,novel=False):
 group,fam=gg;scope=d['novelLenses'] if novel else d['lenses'];l,best=scope.most_common(1)[0];rs=d['novelRows'] if novel else d['rows'];owners=sorted({str(r['piece']) for r in rs.values()});gm=groupsMeta.get(group,{})
 weights=d['novelWeights'] if novel else d['weights'];weight=sum(w for _,w in weights)
 freshBest=(d['novelFresh'] if novel else d['fresh']).most_common(1)
 histBest=[] if novel else d['historical'].most_common(1)
 return dict(sourceGroup=group,materialFamily=fam,sourceOwnerIDs=owners,sourceNativeCells=sorted({r['cell'] for r in rs.values()}),exactNativeRows=len(rs),priorGeometryOrHoldRows=sum(v for k,v in d['statuses'].items() if k!='not-previously-selected'),neverSelectedEligibleRows=len(d['novelRows']),sourceStatusClasses=dict(d['statuses']),originalGroupHousingBlocks=gm.get('housingBlocks',0),originalGroupWindowViews=gm.get('windowViews',0),sourceCardLocationCue=gm.get('locations',{}),strongestCamera=l,strongestViewScreenSamples=best,strongestEvidence='fresh-current-cpu-stock' if l in fresh else 'historical-exact-source-rejoin',strongestFrameShare=round(best/(576000),6),bestFreshCamera=freshBest[0][0] if freshBest else None,bestFreshScreenSamples=freshBest[0][1] if freshBest else 0,bestHistoricalCamera=histBest[0][0] if histBest else None,bestHistoricalSamples=histBest[0][1] if histBest else 0,topLenses=dict(scope.most_common(5)),weightedEyeOwnerCenterM=round(sum(x*w for x,w in weights)/max(weight,1),1),distanceRangeM=[round(min(x for x,w in weights),1),round(max(x for x,w in weights),1)],approach=approaches.get(fam,'Hold until exact source material/fixtures and near requirements independently verified.'),workLane=('novel-source-geometry-or-material-candidate; requires independent whole source fit and guard QA' if novel else 'existing broad visual treatment; prior geometry/stock holds are not novel and must not be overridden'))
# Land counts included as exact source material family, no invalid unique owner tally.
land={lid:d['farSteepLandHits'] for lid,d in fresh.items()};landBest=max(land,key=land.get)
landEntry=dict(sourceGroup='LAND',materialFamily=4,sourceOwnerIDs=[],sourceNativeCells=[],exactNativeRows=0,priorGeometryOrHoldRows=0,neverSelectedEligibleRows=0,sourceStatusClasses={},originalGroupHousingBlocks=0,originalGroupWindowViews=0,sourceCardLocationCue={},strongestCamera=landBest,strongestViewScreenSamples=land[landBest],strongestEvidence='fresh-current-cpu-stock',strongestFrameShare=round(land[landBest]/576000,6),bestFreshCamera=landBest,bestFreshScreenSamples=land[landBest],bestHistoricalCamera=None,bestHistoricalSamples=0,topLenses=dict(sorted(land.items(),key=lambda p:-p[1])[:5]),weightedEyeOwnerCenterM=None,distanceRangeM=None,approach=approaches[4],workLane='existing original terrain only; separate physical triangle/cell guard proof required, no housing model/owner count')
top=sorted([makeentry(gg,d) for gg,d in g.items()]+[landEntry],key=lambda e:(-e['strongestViewScreenSamples'],str(e['sourceGroup']),str(e['materialFamily'])))[:100]
novel=sorted([makeentry(gg,d,True) for gg,d in g.items() if d['novelLenses']],key=lambda e:(-e['strongestViewScreenSamples'],str(e['sourceGroup']),str(e['materialFamily'])))[:100]
for v in (top,novel):
 for i,x in enumerate(v,1):x['rank']=i
cols=['rank','sourceGroup','materialFamily','exactNativeRows','priorGeometryOrHoldRows','neverSelectedEligibleRows','sourceOwnerIDs','sourceNativeCells','sourceCardLocationCue','strongestCamera','strongestEvidence','strongestViewScreenSamples','strongestFrameShare','bestFreshCamera','bestFreshScreenSamples','weightedEyeOwnerCenterM','distanceRangeM','approach','workLane']
for name,v in [('top100-existing-city-impact',top),('top100-never-selected-targets',novel)]:
 dump(name+'.json',{'sourcePin':pin,'scope':'Current native identity joined to 12 fresh CPU source geometry first-hit cams and 56 exact historical source geometry cams. Clear FAR stock subset, not game or visual art. Strongest single-camera counts not pooled. Source covers/near/skyline held. Earlier candidate geometry/hold is not a new model. LAND separate original material and no owner count.','targets':v})
 with open(P/(name+'.csv'),'w') as f:
  w=csv.DictWriter(f,fieldnames=cols,extrasaction='ignore');w.writeheader();w.writerows({k:json.dumps(row[k],separators=(',',':')) if isinstance(row.get(k),(list,dict)) else row.get(k) for k in cols} for row in v)
compact('fresh-and-historical-current-source-owners.json.gz',ownerDetailed)
compact('current-housing-backlog.json.gz',housing_out)
with open(P/'source-window-guard-status-by-card.csv','w') as f:
 w=csv.writer(f);w.writerow(['rootSourceCard','originalViewAddresses','exactPreservationGuardEvidence'])
 w.writerows([k,v['sourceAddresses'],v['exactPreservationGuardEvidence']] for k,v in sorted(cards.items(),key=lambda t:-t[1]['sourceAddresses']))
# Full compact original view keys from prior published content preserved by exact current address proving. Guard flags update; macro/glaze association labels remain historical, never counted as new work.
viewprior=load(prior/'full-original-view-address-status.json.gz');vr=[]
for x in viewprior['rows']:
 k=(x[0],x[1],x[3],x[4],x[5],x[2]);assert k in register
 y=list(x);y[17]=k in allguard;vr.append(y)
assert len(vr)==len(register)
compact('current-original-view-address-status.json.gz',{'schema':viewprior['schema'],'rows':vr,'sourcePin':pin,'macroAndGlazeScope':'H22 historical published associations retained unchanged; not runtime or newly tested. H23 geometry guard evidence joined separately.'})
freshSummary=[{k:v for k,v in d.items() if k!='rows'} for d in fresh.values()]
dump('fresh-twelve-camera-summary.json',{'sourcePin':pin,'scope':'Actual fresh CPU raw source stock first hits, no gameplay; per-camera counts independent.', 'lenses':freshSummary})
dump('audit-summary.json',{'sourcePin':pin,'priorArt':'db2e3e5e0e4ae3f110cf191c37b67f2146d75729','originalSourceReleaseSha256':reg['releaseSHA256'],'sourceCounts':{k:reg[k] for k in ['pieces','sourceGroups','housingBlocks','cuts','cards','workerCells','faces','rawBays','clippedBays','privateViews','viewKinds','behind','duplicateFaceKeys','duplicateViewKeys','housingGroupsWithoutMatchedFace']},'historicalNativeRankExactJoins':len(hist),'historicalSourceObservations':len(refs),'freshCameraCount':len(fresh),'historicalCameraCountRetained':len(receipt['lenses'])-len(fresh),'freshSelectedClearOwnerObservationJoins':sum(sum(z[6]=='fresh-current-cpu-stock' for z in it) for it in ob.values()),'historicalClearOwnerObservationJoins':sum(sum(z[6]=='historical-exact-source-rejoin' for z in it) for it in ob.values()),'freshAmbiguousOrMissingNativeRowsHeld':len(fresh_unjoined),'historicalAmbiguousRowsHeld':len(old_unjoined),'freshPossibleCoverOrSkylineRowsHeld':fresh_near_or_cover,'sourceOwnerGeometryCandidateCounts':{'priorH22ExactCandidateNativeRows':len(ex),'priorH22PhysicalOnlyNativeRows':len(ph),'priorH22HeldOnlyNativeRows':len(held),'recoveredH23BExactSourceOwners':len(h23keys),'recoveredH23BGeometryCandidateRows':len(h23geom),'recoveredH23BStockMaterialOnlyRows':len(h23stock),'recoveredH23BExactModelCountPriorHourNotNew':35,'recoveredH23Code27SourceOnlyExplicitHold':code27[0]},'cumulativeHousingStatusExistingCandidateEvidence':dict(status_houses),'wholeSourceWindowGuardPreservationEvidence':{'oldH22':len(oldguard),'newH23Recovered':len(newguard),'totalDistinctOriginalAddresses':len(allguard),'novelRemasteredWindowOrInstalledAssetCount':0},'top100ExistingBroadTargets':len(top),'top100NeverSelectedTargets':len(novel),'newNativeModelCountThisAudit':0})
dump('rank-held-joined.json',{'fresh':fresh_unjoined,'historical':old_unjoined})
print('current top8 broad',[(e['sourceGroup'],e['materialFamily'],e['strongestViewScreenSamples'],e['strongestCamera'],e['neverSelectedEligibleRows']) for e in top[:8]])
print('current top8 never selected',[(e['sourceGroup'],e['materialFamily'],e['strongestViewScreenSamples'],e['strongestCamera'],e['neverSelectedEligibleRows']) for e in novel[:8]])
print('housing states',status_houses,'guard',len(allguard),'fresh native rows missing/ambiguous',len(fresh_unjoined),'historical ambiguous',len(old_unjoined))
