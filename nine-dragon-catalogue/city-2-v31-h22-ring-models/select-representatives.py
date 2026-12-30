"""One complete original owner per genuinely different paired radial tier cross-section.
Do not count all fitted instances or separate radial faces as models.
"""
import pathlib,json,gzip,collections,numpy as np,sys,hashlib
P,F,R=map(pathlib.Path,sys.argv[1:4]);fits=json.load(gzip.open(F/'placements.json.gz'));rank0=json.load(gzip.open(R/'group0-ring-exact-current-owners.json.gz'))['accepted'];rank={x['piece']:x for x in rank0}
by=collections.defaultdict(list)
for a in fits:by[a['owner']].append(a)
# Deliberately select 1 source owner from each of six real original height strata.
# Mostly strongest source rank among broad effective geometry, not dimension/color variants.
choices=['17','34','55','65','87','121']
names=['01-foundation-pilaster-double-shell','02-lower-retaining-web-rebate','03-deep-bearing-spandrel-cassettes','04-mid-arc-multilevel-coffer','05-upper-setback-web-recess','06-crown-spandrel-multi-step']
description=['Foundation: paired three-step axial pilaster negative panels; broad structural sidewalls retained.',
'Lower retaining web: stepped axial web with contrasting inner cheek cross-section; actual source apertures remain flat.',
'Deep bearing spandrel: broad horizontal lip and stepped spandrel section; actual source window pitch unchanged.',
'Middle arc coffer: paired four-stage depressed coffers, deeper corner/web transition; original continuous envelope.',
'Upper setback web: three-stage setback rib-web inset; exact original taper roof retained.',
'Crown spandrel: outer four-stage rain-cap inset with inner three-stage weather lip; paired broad structural pockets.']
rows=[]
for tier,k in enumerate(choices):
 a=sorted(by[k],key=lambda x:x['side']);assert len(a)==2 and all(x['tier']==tier and x['pockets'] and not x.get('screenGeometryHeld') for x in a)
 r=rank[k];assert not r['holds'];wide=sum(x['pocketM2']for x in a);n=sum(len(x['pockets'])for x in a);chief=max(a,key=lambda x:x['pocketM2'])
 # Profiles are geometrically distinct in the frozen source-fit topology script, paired in full owners.
 row={'design':names[tier],'file':names[tier]+'.glb','source':chief['source'],'tier':tier,'sourceOwner':k,'description':description[tier],'historicalRankedWallSamples':r['rankedWallSamples'],'sourceOriginalClosedAddressAssociations':r['sourceRegisterViewCount'],'sourceRaw':r['raw'],'selectedRadialFaceIds':[x['id']for x in a],'pairedProfiles':[x['design']for x in a],'pockets':n,'pocketM2':wide,'maxDepth':max(x['depth']for x in a),'largestPocketM2':max((c-x)*(d-y)*z['surfaceArea']for z in a for x,y,c,d in z['pockets']),'faceId':chief['id']}
 rows.append(row)
assert len(rows)==6 and len(set(x['sourceOwner']for x in rows))==6
(P/'selected-representatives.json').write_text(json.dumps({'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','scope':'One complete actual current source owner per six existing arc tier paired radial architectural cross-section. 100 fitted physical owners and 199 fitted faces are separate placements; no additional count for stock counterparts, profile labels, dimensions or variants.','frozenInputPlacementSHA256':hashlib.sha256((F/'placements.json.gz').read_bytes()).hexdigest(),'rows':rows},indent=2)+'\n')
print([(x['sourceOwner'],x['design'],x['pockets'],round(x['pocketM2'],2),x['historicalRankedWallSamples'])for x in rows])
