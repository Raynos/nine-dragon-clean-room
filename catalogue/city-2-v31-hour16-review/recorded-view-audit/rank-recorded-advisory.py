#!/usr/bin/env python3
import json,gzip,pathlib,collections,csv,hashlib,sys
r=pathlib.Path(sys.argv[1]);p=r/'publish/recorded-view-audit';a=p;reg=r/'register'
load=lambda f:json.load(gzip.open(f) if f.suffix=='.gz' else open(f))
rows=load(a/'current-native-ranked-rows.json.gz');refs=load(a/'current-ranked-refs.json.gz');receipt=load(a/'source-receipt.json')
old=load(r.parent/'nd2-v31-hour10-root/art-prior/nine-dragon-catalogue/city-2-v31-uncovered-14-lens-queue/observed-source-reconciliation.json.gz')
cov=load(r/'publish/candidate-native-coverage.json.gz');ownerHolds=load(r/'publish/prior-selected-owner-holds.json.gz');prior=collections.defaultdict(list)
for x in old:
 prior[(x['cell'],str(x['piece']),tuple(x['center']),tuple(x['half']),x['nativeMeshHash'])].append(x)
by=collections.defaultdict(list);key=lambda x:(x['cell'],x['row'],str(x['piece']),str(x['group']),tuple(x['center']),tuple(x['half']))
for x in rows:
 by[key(x)].append(x);x['observations']=[]
unjoined=[]
for ref in refs:
 hits=[]
 for x in by[key(ref)]:
  if ref['paint']!=(x['paint'] or {}).get('as'):continue
  g=next((s for s in x['coverByLens'] if s['lens']==ref['lens']),None)
  if not g or any(g[k]!=ref[k] for k in ('nearCell','possibleCards130','possibleCards90','skyline')):continue
  if not ref['nearCell'] and not x['far']:continue
  hits.append(x)
 if len(hits)!=1:
  unjoined.append({'ref':ref,'numMatches':len(hits)})
  for x in hits:x['ambiguous']=True
  continue
 x=hits[0];x['observations'].append({k:ref[k] for k in ('lens','rankGroup','pixels','wallPixels','nearCell','possibleCards130','possibleCards90','skyline')})
views=collections.defaultdict(set)
for f in sorted(reg.glob('view-addresses-*.json.gz')):
 for c in load(f):
  for row in c['rows']:
   for o in row['o']:
    views[str(o[1])]|={(c['cell'],*row['f'][:2],*v[:3]) for v in row['v']}
exact,physical,held=[{tuple(x) for x in cov[n]} for n in ('exact','physicalOnly','heldOnly')]
sums=collections.defaultdict(collections.Counter);lenses=collections.defaultdict(collections.Counter)
for x in rows:
 k=(str(x['piece']),x['cell'],x['row'])
 old=prior[(x['cell'],str(x['piece']),tuple(x['center']),tuple(x['half']),x['nativeMeshHash'])]
 prev=old[0] if len(old)==1 else None
 x['priorCoverage']={'geometry':k in exact or bool(prev and prev['mappedGeom']),'physicalLegacyHold':k in physical,'targetHold':k in held or bool(prev and prev['mappedTargetHold']),'materialOnly':bool(prev and prev['mappedMaterial']),'previousPhysicalRankMatch':len(old)==1,'stableOwnerHold':str(x['piece']) in ownerHolds}
 obs=[a for a in x['observations'] if not a['nearCell'] and not a['possibleCards130'] and not a['skyline']]
 x['clearFAR']=sum(a['pixels'] for a in obs);x['clearFARwall']=sum(a['wallPixels'] for a in obs);x['workerViewsOwnerOnly']=len(views[str(x['piece'])])
 reasons=[]
 if not x['far']:reasons.append('not-desktop-FAR')
 if not x['phone']:reasons.append('not-phone-FAR')
 for k0 in ('inside','hull','near','was','staticSkyline','ambiguous'):
  if x.get(k0):reasons.append(k0)
 if x['since'] is not None:reasons.append('time-dependent')
 if not x['paint']:reasons.append('no-paint')
 if not x['clearFAR']:reasons.append('no-clear-sample')
 x['nativeHoldReasons']=reasons
 paint=(x['paint'] or {}).get('as')
 if reasons:status='native-held'
 elif x['priorCoverage']['geometry']:status='prior-geometry'
 elif x['priorCoverage']['physicalLegacyHold'] or x['priorCoverage']['targetHold'] or x['priorCoverage']['materialOnly'] or x['priorCoverage']['stableOwnerHold']:status='prior-target-held'
 elif paint==25:status='glass-hold'
 elif paint in (18,21) and not x['clearFARwall']:status='top-floor-hold'
 elif x['workerViewsOwnerOnly'] or (isinstance(paint,int) and paint in range(64,81)):status='conditional-worker-guard'
 elif not x['clearFARwall']:status='conditional-horizontal-top'
 elif paint not in (16,18,19,21,38):status='conditional-material-guard'
 else:status='ready-opaque-vertical'
 x['status']=status
 x['firstBuildGuard']='Preserve stock whole-owner desktop/phone FAR/near/roof/collision and current covers. Verify exact full Cells.make local corners, actual worker aperture and nominal-mask union before promoting.'
 x['rankGroup']=next((a['rankGroup'] for a in x['observations']),('group:'+str(x['group'])))
 g=x['rankGroup'];q=sums[g];q['rows']+=1;q['clear']=q['clear']+x['clearFAR'];q['wall']+=x['clearFARwall'];q['rows:'+status]+=1;q['samples:'+status]+=x['clearFAR']
 if status in ('ready-opaque-vertical','conditional-worker-guard','conditional-horizontal-top','conditional-material-guard'):
  for o in obs:lenses[g][o['lens']]+=o['pixels']
def priority(q):return q['samples:ready-opaque-vertical']+.55*q['samples:conditional-worker-guard']+.1*q['samples:conditional-horizontal-top']+.3*q['samples:conditional-material-guard']
ranking=[]
for g,q in sorted(sums.items(),key=lambda x:(-priority(x[1]),-x[1]['clear'],x[0])):
 if priority(q)>0: ranking.append({'group':g,'rank':len(ranking)+1,'priority':round(priority(q),1),**q,'residualLenses':dict(lenses[g]),'nativeGroupCounts':receipt['groupNativeCounts'].get(g.removeprefix('group:'),{})})
top=[x for x in ranking if x['group'].startswith('group:')][:100]; ng={x['group']:x['rank'] for x in top}; eligible=sorted([x for x in rows if x['rankGroup'] in ng and x['status'] in ('ready-opaque-vertical','conditional-worker-guard','conditional-horizontal-top','conditional-material-guard')],key=lambda x:(ng[x['rankGroup']],-x['clearFAR']))
emit=lambda name,d:(p/name).write_bytes(gzip.compress(json.dumps(d,separators=(',',':'),sort_keys=True).encode(),compresslevel=9,mtime=0))
emit('advisory-recorded-remaining-owners.json.gz',eligible);emit('current-rank-unjoined.json.gz',unjoined)
total=collections.Counter(x['status'] for x in rows)
summary={'currentPin':receipt['nativeInfo']['source'],'rankLenses':len(receipt['lenses']),'rankRefs':len(refs),'rankRefsMatched':sum(len(x['observations']) for x in rows),'rankRefsUnjoinedOrAmbiguous':len(unjoined),'nativeRows':len(rows),'rankedGroups':len(ranking),'statusCounts':dict(total),'top100CurrentResidualExactRows':len(eligible),'top100StatusCounts':dict(collections.Counter(x['status'] for x in eligible)),'sources':[{'id':x['id'],'rankSHA256':x['rankSHA256']} for x in receipt['lenses']],'coveragePriorConservative':'Exact recorded camera eyes+targets from actual upstream captures, CPU stock geometry source refs. Player origin NOT recorded: proxy eye minus 3m for stream/card estimates, so eligibility is advisory; do not count as actual source admission or gameplay. Requires recheck of real source stream state/whole-owner guard before work.'}
(p/'advisory-recorded-rejoin-summary.json').write_text(json.dumps(summary,indent=2)+'\n')
with open(p/'advisory-recorded-top100.csv','w') as f:
 w=csv.writer(f);w.writerow(['rank','group','priority','clearFARSamples','readyOpaque','workerConditional','horizontalConditional','materialConditional','priorGeometry','priorHold','primaryLens'])
 for x in top:w.writerow([x['rank'],x['group'],x['priority'],x['clear'],*[x.get('samples:'+s,0) for s in ('ready-opaque-vertical','conditional-worker-guard','conditional-horizontal-top','conditional-material-guard','prior-geometry','prior-target-held')],max(x['residualLenses'],key=x['residualLenses'].get) if x['residualLenses'] else ''])
print(json.dumps(summary,indent=2));print('ranked top',[(x['group'],x['priority'],x.get('samples:ready-opaque-vertical',0),x.get('samples:conditional-worker-guard',0)) for x in top[:20]])
