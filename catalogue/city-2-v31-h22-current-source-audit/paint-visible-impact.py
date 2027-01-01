#!/usr/bin/env python3
"""Prioritize original visible material bottlenecks, never new skyline or an installation claim."""
import csv,collections as C,gzip,hashlib,json,pathlib,sys
r=pathlib.Path(sys.argv[1]);p=r/'publish';load=lambda f:json.load(gzip.open(f) if f.suffix=='.gz' else open(f))
refs=load(r/'area/collected/current-ranked-refs.json.gz')
native=load(r/'current-native-ledger.json.gz')['rows']
cov=load(p/'candidate-native-coverage.json.gz')
exact,phys,held=[set(map(tuple,cov[k])) for k in ('exact','physicalOnly','heldOnly')]
by={(str(x['piece']),x['cell'],x['row']):x for x in native}
categories={
 16:('structural concrete','cityWalls concrete and exact owner height','retain top/collision; coarse grouped formwork/underside contrast, protected silhouettes'),
 18:('paving and stone slabs','cityWalls streetSlabs only top','preserve walkable plane and pavement; underside-only architectural treatment'),
 19:('tin / metal and roof','cityWalls tinRoof, metal wear','roof-specific antialias filtering, large seam rhythm and actual plant/edge relief'),
 24:('shop fronts','cityWalls shopFront','hold near/letter/lamp identities; only exact safe scale-controlled outer band'),
 25:('office glazing','cityWalls officePane and original 3.8m/1.6m grid','original owner phase, lamp/desk/officeRoom identity; bounded FAR reflection'),
 27:('timber / panel','cityWalls is(11), original 1.5m line','large panel junction/shadow rhythm without near or original hardware changes'),
 38:('metal / structural skin','cityWalls is(22), original half-meter lines / rust','hold thin truss, test real material-preserving long-span relief or filtered seams'),
 80:('barred-window back wall','src/page/pieces.ts backOf and cityWalls facade, 3.2m storeys','largest cross-district original rank; assess gentle broad vertical sections, slab relief and back-wall aperture identity separately')
}
def cat(k):
 if 64<=k<80:return ('housing facade','cityWalls facade: original 3m storey and native phase','one whole source owner at a time; use exact fronts/bays, original closed windows and worker aperture margins; geometry + broad material')
 return categories.get(k,('other source tone','cityWalls original paint branch','hold until source paint/material/near semantics verified'))
def family(k):return 64 if 64<=k<80 else k
groups=C.defaultdict(lambda: {'wall':0,'all':0,'rows':{},'lenses':C.Counter(),'lensesRaw':C.Counter(),'unresolved':C.Counter(),'tones':C.Counter(),'state':C.Counter()})
lens=C.defaultdict(C.Counter)
skipped=C.Counter()
for x in refs:
 if x['nearCell'] or x['possibleCards130'] or x['skyline']:
  skipped['near/cover/skyline']+=1;continue
 k=(str(x['piece']),x['cell'],x['row']);row=by.get(k)
 if not row:skipped['unjoined']+=1;continue
 a=x['paint'];g=groups[family(a)];s=x['wallPixels']
 if not s:continue
 state='exact-candidate-row' if k in exact else 'legacy-physical-only' if k in phys else 'held-only' if k in held else 'no-exact-geometry-candidate'
 g['wall']+=s;g['all']+=x['pixels'];g['lenses'][x['lens']]+=s;g['lensesRaw'][x['lens']]+=x['pixels'];g['tones'][a]+=s;g['state'][state]+=s
 if state=='no-exact-geometry-candidate':g['unresolved'][x['lens']]+=s
 lens[x['lens']][family(a)]+=s
 a0=g['rows'].setdefault(k,{'sourceId':k[0],'cell':k[1],'row':k[2],'group':row['group'],'nativeHash':row['nativeMeshHash'],'paint':a,'center':row['center'],'half':row['half'],'status':state,'wallSamples':0,'lenses':C.Counter()})
 a0['wallSamples']+=s;a0['lenses'][x['lens']]+=s
out=[];rows=[]
for k,g in sorted(groups.items(),key=lambda x:-x[1]['wall']):
 name,shader,approach=cat(k); ordered=sorted(g['rows'].values(),key=lambda x:-x['wallSamples']);state=C.Counter(x['status'] for x in ordered)
 out.append(dict(toneFamily=k,category=name,sourceWallSamples=g['wall'],selectedStockSamples=g['all'],exactOriginalRows=len(ordered),stableOwners=len(set(x['sourceId'] for x in ordered)),priorCandidateStatusByRow=dict(state),wallSamplesByCandidateStatus=dict(g['state']),topFullLens=g['lenses'].most_common(8),topUnresolvedLens=g['unresolved'].most_common(8),toneSamples=dict(g['tones']),topSourceRows=ordered[:12],shaderContract=shader,proposedTest=approach))
 for x in ordered:rows.append(dict(family=k,**x))
# Every lens's actual observed material priority, not a share of an entire image or city.
lenses=[]
for k,c in sorted(lens.items()):
 total=sum(c.values());lenses.append(dict(lens=k,eligibleWallSamples=total,priority=[dict(toneFamily=t,wallSamples=n,shareOfEligibleObservedWallSamples=round(n/total,6)) for t,n in c.most_common()]))
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
receipt=dict(sourcePin='854c5ef61bb0f3c9c8b8d782481c63d98c72c081',scope='68 historical native source camera rankings exact-current-stock rejoin; wall samples pooled across different camera rays, NOT unique screen pixels or city %; original far not possibly covered by district cards; source candidate status only reflects exact geometry ledgers, not shader/admission/installation. No new models. Next candidate selection by shader family and current source camera coverage.',references=len(refs),skipped=dict(skipped),rows=len(rows),families=out,lenses=lenses,inputs={str(f.relative_to(r)):sha(f) for f in (r/'area/collected/current-ranked-refs.json.gz',r/'current-native-ledger.json.gz',p/'candidate-native-coverage.json.gz')})
(p/'paint-visible-impact-summary.json').write_text(json.dumps(receipt,indent=2)+'\n')
(p/'paint-visible-impact-exact-owners.json.gz').write_bytes(gzip.compress(json.dumps(rows,separators=(',',':')).encode(),mtime=0))
with (p/'paint-visible-impact.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['material','paint family','stock observed wall samples','source owners','native rows','no exact candidate rows','strongest stock view','strongest no exact candidate view','next test'])
 for a in out:w.writerow([a['category'],a['toneFamily'],a['sourceWallSamples'],a['stableOwners'],a['exactOriginalRows'],a['priorCandidateStatusByRow'].get('no-exact-geometry-candidate',0),a['topFullLens'][0][0],a['topUnresolvedLens'][0][0] if a['topUnresolvedLens'] else '',a['proposedTest']])
print([(a['category'],a['sourceWallSamples'],a['stableOwners'],a['topUnresolvedLens'][:1]) for a in out])
