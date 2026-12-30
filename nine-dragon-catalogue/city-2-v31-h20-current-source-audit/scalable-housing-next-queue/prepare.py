#!/usr/bin/env python3
"""Whole current housing rollout queue. Native identity, source register and rank are evidence; not models or installations."""
import json,gzip,collections,pathlib,sys,hashlib,math,csv
root=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True)
def load(p):return json.load(gzip.open(p) if p.suffix=='.gz' else open(p))
homes=load(root/'publish/full-original-housing-backlog.json.gz');holds=load(root/'publish/prior-selected-owner-holds.json.gz')
native=load(root/'current-native-ledger.json.gz');refs=load(root/'area/collected/current-ranked-refs.json.gz')
by=collections.defaultdict(list);lenses=collections.defaultdict(collections.Counter);authored=collections.defaultdict(collections.Counter)
for a in native['rows']:by[str(a['piece'])].append(a)
for r in refs:
 if r['wallPixels']<=0 or r['nearCell'] or r['possibleCards130'] or r['skyline']:continue
 lenses[str(r['piece'])][r['lens']]+=r['wallPixels']
 if r['lens'].startswith(('zone/','golden/')):authored[str(r['piece'])][r['lens']]+=r['wallPixels']
# Every raw original view address mapped strictly to at most one original source owner. Preserve unique exact rect identity.
address=collections.defaultdict(list);fronts=collections.defaultdict(set);walk=collections.Counter()
for f in sorted((root/'register').glob('view-addresses-*.json.gz')):
 for c in load(f):
  for q in c['rows']:
   if len(q['o'])!=1:continue
   pid=str(q['o'][0][1]); front=(c['cell'],q['f'][0],q['f'][1]);fronts[pid].add(front)
   for v in q['v']:
    if v[13]:walk[pid]+=1;continue
    address[pid].append([*front,v[0],v[1],v[2],v[3],v[9:13]])
sel=[];why=collections.Counter();group=collections.defaultdict(list)
for h in homes:
 pid=h['sourceId']
 if h['candidateStatus']!='no-current-candidate' or pid in holds:why['prior exact/physical/held evidence']+=1;continue
 rows=[a for a in by[pid] if a['far'] and a['phone'] and not any(a[y] for y in ['near','inside','hull','was','since','staticSkyline'])]
 if len(rows)!=1:why['native whole hold']+=1;continue
 x=rows[0]
 if not 64<=h['paint']<=79 or h['paint']!=(x['paint'] or {}).get('as'):why['nonhousing shader lane']+=1;continue
 if abs((x['rot'] or {}).get('x',0))>1e-4 or abs((x['rot'] or {}).get('z',0))>1e-4:why['nonupright']+=1;continue
 if not address[pid]:why['no exact closed register association']+=1;continue
 if max(abs(t*2-s) for t,s in zip(x['half'],h['rawSourceSize']))>.0002:why['cut/size mismatch']+=1;continue
 keys=[tuple(a[:6]) for a in address[pid]]
 assert len(keys)==len(set(keys))
 item=dict(source=x,sourceLocation=h['sourceLocationCue'],rawCoverCue=h['rawCoverCue'],shapeFamily=h['envelopeQueueFamily'],stockWholeOriginalUprightM2=round(8*x['half'][1]*(x['half'][0]+x['half'][2]),4),rawClosedAssociations=len(keys),rawFronts=len(fronts[pid]),rawWalkHoldCount=walk[pid],closedKeysSHA256=hashlib.sha256(json.dumps(sorted(keys),separators=(',',':')).encode()).hexdigest(),clearFARCurrentRejoinedWallSamples=sum(lenses[pid].values()),authoredClearWallSamples=sum(authored[pid].values()),topAuthoredLenses=authored[pid].most_common(3),topAllLenses=lenses[pid].most_common(3),scope='source first-hit rank observation' if lenses[pid] else 'unobserved source only; fresh reaim required')
 sel.append(item);group[str(x['group'])].append(item)
familyRows=[]
for gid,rows in group.items():
 sizes=len({tuple(a['source']['half'])+(a['source']['paint']['as'],) for a in rows})
 area=sum(a['stockWholeOriginalUprightM2'] for a in rows);ap=sum(a['rawClosedAssociations'] for a in rows);score=sum(a['authoredClearWallSamples'] for a in rows)
 familyRows.append(dict(sourceGroup=gid,owners=len(rows),sourceUprightM2=round(area,2),rawClosedAddresses=ap,authoredClearWallSamples=score,allClearWallSamples=sum(a['clearFARCurrentRejoinedWallSamples'] for a in rows),exactDimensionPhaseSignatures=sizes,knownAuthoredOwnerCount=sum(bool(a['authoredClearWallSamples']) for a in rows),sourceLocationCounts=dict(collections.Counter(a['sourceLocation'] for a in rows)),scope='current source group; unobserved owners require source camera proof'))
familyRows.sort(key=lambda x:(-x['authoredClearWallSamples'],-x['rawClosedAddresses'],-x['sourceUprightM2'],x['sourceGroup']))
surfaceRanks=sorted(familyRows,key=lambda x:(-x['sourceUprightM2'],-x['rawClosedAddresses'],x['sourceGroup']))[:100]
densityRanks=sorted(familyRows,key=lambda x:(-x['rawClosedAddresses'],-x['sourceUprightM2'],x['sourceGroup']))[:100]
summary=dict(sourcePin=load(root/'register/register-summary.json')['sourceCommit'],totalHousing=len(homes),novelEligibleWholeOwners=len(sel),originalClosedAddressAssociations=sum(a['rawClosedAssociations'] for a in sel),sourceWholeUprightM2=round(sum(a['stockWholeOriginalUprightM2'] for a in sel),2),sourceGroups=len(group),currentRejoinedObservedOwners=sum(bool(a['clearFARCurrentRejoinedWallSamples']) for a in sel),currentRejoinedAuthoredObservedOwners=sum(bool(a['authoredClearWallSamples']) for a in sel),exclusions=dict(why),authoredAnchorGroups=familyRows[:100],highestAreaSourceGroups=surfaceRanks,highestClosedAddressDensityGroups=densityRanks,scope='Original existing whole housing only, exact current native geometry and unique known closed source register, no prior selection, no model/installation/visible proof for unobserved owners. Group/dimension signatures are not unique GLB designs. Adopt whole banks in source family order, preserving all original fixtures, near/collision and exact guard apertures. New reaims or live game comparisons mandatory for large previously unobserved groups.')
(out/'eligible-whole-housing-queue.json.gz').write_bytes(gzip.compress(json.dumps(sel,separators=(',',':'),sort_keys=True).encode(),mtime=0))
(out/'rollout-summary.json').write_text(json.dumps(summary,indent=2)+'\n')
with open(out/'highest-area-and-density.csv','w') as f:
 w=csv.writer(f);w.writerow(['rankType','rank','sourceGroup','owners','sourceUprightM2','rawClosedAddresses','authoredClearWallSamples','exactDimensionPhaseSignatures','sourceLocationCounts'])
 for tag,rs in [('authored-screen',familyRows[:100]),('surface-area',surfaceRanks),('raw-closed-density',densityRanks)]:
  for j,v in enumerate(rs,1):w.writerow([tag,j,*[v[k] for k in ['sourceGroup','owners','sourceUprightM2','rawClosedAddresses','authoredClearWallSamples','exactDimensionPhaseSignatures','sourceLocationCounts']]])
print({k:v for k,v in summary.items() if not isinstance(v,(dict,list))});print('top area:',surfaceRanks[:5]);print('top density:',densityRanks[:5])
