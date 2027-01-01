#!/usr/bin/env python3
"""Rank current coarse source wall rays separately from register area; never infer visible homes from blind-back rows."""
import json,gzip,csv,collections,pathlib,sys
reg,probe,output=map(pathlib.Path,sys.argv[1:4])
data=json.load(gzip.open(probe,'rt'));groups={str(g['id']):g for g in json.load(gzip.open(reg/'groups.json.gz','rt'))}
agg=collections.defaultdict(lambda:dict(score=0,rows=[],pieces=set(),familyScores=collections.Counter(),cameraHits=collections.Counter(),familyPieces=collections.defaultdict(set),maxScreenHits=0))
for r in data['rows']:
 if r['viewScore']<=0 or r.get('group') is None:continue
 g=str(r['group']);q=agg[g];q['score']+=r['viewScore'];q['rows'].append(r['row']);q['pieces'].add(str(r['piece']));q['familyScores'][r['family']]+=r['viewScore'];q['familyPieces'][r['family']].add(str(r['piece']))
 for s,a in r['samples'].items():
  q['cameraHits'][s]+=a['n']-a['visibleCoverRisk']
ranked=[]
for i,(g,q) in enumerate(sorted(agg.items(),key=lambda x:(-x[1]['score'],-(groups.get(x[0],{}).get('facadeAreaM2',0)),x[0])),1):
 z=groups.get(g,{})
 r=dict(rank=i,group=g,score=q['score'],positiveRows=len(q['rows']),uniquePieces=len(q['pieces']),familyScores=dict(q['familyScores']),familyPieces={k:len(v) for k,v in q['familyPieces'].items()},cameraHits=dict(q['cameraHits']),registerHousingBlocks=z.get('housingBlocks',0),registerClosedViews=z.get('windowViews',0),registerFaceAreaM2=round(z.get('facadeAreaM2',0),2),registerCardCues=z.get('locations',{}),exactRows=q['rows'],exactPieces=sorted(q['pieces']),scope='stock native coarse base rays; not screen visibility or live admission')
 ranked.append(r)
res={'pin':data['pin'],'releaseSHA256':data['releaseSHA256'],'scope':'Stock source-native broad-wall coarse first-hit only, 36x22 across six zone holds, one golden hold, and five golden fixed source lenses, transparent/shader/story masks not rendered, unweighted routine camera hits, drop potential district-cover samples and always-on Skyline covers, no retrace of covered samples. Direct stable source piece/group mapping from current native Cells, not assumed row index offset.','eligibleRows':len(data['rows']),'eligibleFragments':data['fragments'],'rays':sum(i['rays'] for i in data['report']),'rawFirstHitRows':sum(bool(r['samples']) for r in data['rows']),'rankedRows':sum(r['viewScore']>0 for r in data['rows']),'positiveOwnerGroups':len(ranked),'unmappedPositiveRows':sum(r['viewScore']>0 and r.get('group') is None for r in data['rows']),'alwaysCoveredRows':[r['row'] for r in data['rows'] if r['alwaysCovered']],'alwaysCoveredHitRows':[r['row'] for r in data['rows'] if r['alwaysCovered'] and r['samples']],'rankedGroups':ranked,'cameraReport':data['report']}
(output/'route-vista-groups.json').write_text(json.dumps(res,indent=2)+'\n')
with (output/'route-vista-ranked-groups.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['rank','source group','weighted native sample score','positive rows','unique source pieces','family scores','camera hits','housing blocks','closed private views','area m2 (not visible)','cue'])
 for r in ranked[:100]:w.writerow([r['rank'],r['group'],r['score'],r['positiveRows'],r['uniquePieces'],json.dumps(r['familyScores']),json.dumps(r['cameraHits']),r['registerHousingBlocks'],r['registerClosedViews'],r['registerFaceAreaM2'],json.dumps(r['registerCardCues'])])
print(json.dumps({k:v for k,v in res.items() if k not in ['rankedGroups','cameraReport']},indent=2))
