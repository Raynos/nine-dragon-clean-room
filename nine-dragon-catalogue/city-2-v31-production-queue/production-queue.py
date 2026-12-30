#!/usr/bin/env python3
"""Whole current source register -> commissioning ledger, not installed counts."""
import pathlib,gzip,json,csv,collections,sys
reg,route,prior,out=map(pathlib.Path,sys.argv[1:5])
groups=json.load(gzip.open(reg/'groups.json.gz','rt'))
summary=json.load(open(reg/'register-summary.json'))
current=json.load(open(route))
previous=json.load(open(prior))
assert current['pin']==summary['sourceCommit'] and current['releaseSHA256']==previous['releaseSHA256']==summary['releaseSHA256']
a={r['group']:r for r in current['rankedGroups']};b={r['group']:r for r in previous['rankedGroups']}
# Known candidate work envelopes, verified earlier packages. Never extrapolate coverage from owner groups.
staged={
 '2700':'New Tower strict/conditional restoration & roof candidates',
 '4931':'White Wards housing study and structural casing trial',
 '1963':'Night Market one owner relief and shader identity study',
 '627':'Drowned Market outer arc study',
 '445':'Well / Tower Lift facade study',
 '2634':'Station Road North exterior',
 '1966':'Kitchen Line exterior',
 '2642':'West Market tower',
 '1443':'West Cliff Arcade blind-backs',
 '2649':'Adjacent Terrace tower',
 '2639':'Adjacent Canyon tower',
}
inflight={'2648':'Hanging houses macro exterior','2670':'Station Road upper shell',
          '104':'Bridge structural shell','124':'Bridge structural shell',
          '2664':'Train-bridge housing exterior','5053':'Train-bridge blind-back/housing cohort'}
totals=collections.defaultdict(collections.Counter)
with gzip.open(reg/'face-register.csv.gz','rt') as f:
 for row in csv.DictReader(f):
  group=row['source_group'] or 'UNRESOLVED'
  c=totals[group];c[row['source_match']]+=1;c['views']+=int(row['private_views']);c['faces']+=1
  if row['source_match']=='unique': c['resolvedViews']+=int(row['private_views'])
assert sum(c['views'] for c in totals.values())==summary['privateViews']
assert sum(c['faces'] for c in totals.values())==summary['faces']
assert sum(g['housingBlocks'] for g in groups)==summary['housingBlocks']
assert sum(g['windowViews'] for g in groups)+totals['UNRESOLVED']['views']==summary['privateViews']
def rank(g):
 key=g['id']; c=a.get(key,{}); p=b.get(key,{})
 # Separate current route hit count and earlier authored fixed weighted score, incomparable units.
 # Rank by tier, then first current count, then historical priority; area only breaks ties.
 tier=0 if c and key!='0' else 1 if p and key!='0' else 2 if g['facadeFaces'] and key!='0' else 3
 return tier,-c.get('score',0),-p.get('score',0),-g['facadeAreaM2'],-g['housingBlocks'],key
rows=[]
for n,g in enumerate(sorted(groups,key=rank),1):
 k=g['id'];cur=a.get(k,{});old=b.get(k,{})
 status='prior limited candidate' if k in staged else 'hour 5 source-bound candidate (not installed)' if k in inflight else 'owner split required' if k=='0' else 'uncommissioned owner'
 rows.append(dict(priority=n,group=k,priorityTier=rank(g)[0],stockHousingBlocks=g['housingBlocks'],stockClosedWindowViews=g['windowViews'],stockMatchedFaces=g['facadeFaces'],faceAreaM2=round(g['facadeAreaM2'],2),stockCoveredOrGoneCandidateBlocks=g['coveredHousing'],currentRouteRawQualifyingHits=cur.get('score',0),earlierFixedCameraWeightedScore=old.get('score',0),currentRouteFamilies=json.dumps(cur.get('familyScores',{})),currentCameras=json.dumps(cur.get('cameraHits',{})),locationCues=json.dumps(g['locations']),candidateContext=status,knownPackage=staged.get(k,inflight.get(k,'')),installedVerifiedCount=0,liveTestedVerifiedCount=0))
# Unmatched rows are explicitly unresolved, never allocated to guessed groups.
rows.append(dict(priority=len(rows)+1,group='UNRESOLVED',priorityTier=4,stockHousingBlocks=0,stockClosedWindowViews=totals['UNRESOLVED']['views'],stockMatchedFaces=0,faceAreaM2='',stockCoveredOrGoneCandidateBlocks=0,currentRouteRawQualifyingHits=0,earlierFixedCameraWeightedScore=0,currentRouteFamilies='{}',currentCameras='{}',locationCues='{}',candidateContext='source back-reference unresolved; no automatic fit',knownPackage='',installedVerifiedCount=0,liveTestedVerifiedCount=0))
with open(out/'all-housing-facade-production-queue.csv','w') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
assert sum(r['stockHousingBlocks'] for r in rows)==8857
assert sum(r['stockClosedWindowViews'] for r in rows)==186708
counts=dict(sourceCommit=summary['sourceCommit'],totalOwnerGroups=len(groups),sourceHousingGroups=summary['housingGroups'],structuralFaceOnlyGroups=summary['groupsWithFacesButNoHousing'],housingGroupsWithoutMatchedFace=summary['housingGroupsWithoutMatchedFace'],housingBlocks=summary['housingBlocks'],windowViews=summary['privateViews'],unresolvedFaceAddresses=totals['UNRESOLVED']['faces'],unresolvedWindowViews=totals['UNRESOLVED']['views'],catchAllGroup0WindowViews=totals['0']['views'],currentRoutePositiveOwnerGroups=len(a),earlierFixedPositiveOwnerGroups=len(b),knownCandidateGroups=len(staged),newCandidateCommissions=len(inflight),scope='Commissioning envelopes only. Zero verified installed/live in these packages is evidence status, not a claim that the upstream game has no assets. No group stock count is a remaster completion count. Current raw route hits and older weighted fixed-camera score kept separate.')
(out/'production-queue-summary.json').write_text(json.dumps(counts,indent=2)+'\n')
print(json.dumps(counts,indent=2))
