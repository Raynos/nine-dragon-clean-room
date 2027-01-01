#!/usr/bin/env python3
import collections,gzip,json,pathlib,sys,subprocess
import numpy as np
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
def d(team):return root/f'nd2-v31-hour4-{team}'/'publish'
def get(team,file):return json.load(gzip.open(d(team)/file,'rt')) if file.endswith('.gz') else json.load(open(d(team)/file))
out={}
def fronts(s):return {(str(t['piece']),f['id']):f for t in s['targets']+s.get('foundations',[]) for f in t['fronts']}
for name in ['kitchen-line','west-market']:
 s=get(name,'source-native.json.gz');p=get(name,'placements.json.gz');r=get(name,'fit-receipt.json');fr=fronts(s)
 cnt=collections.Counter();parts=0
 for f in p['fits']:
  n=fr[(str(f['piece']),f['front'])]
  assert f['at']==n['at'] and abs(f['turn']-n['turn'])<1e-7 and f['sourceSeed']==n['seed'],(name,f['front'])
  for part in f['parts']:
   a,b=np.array(part['lo']),np.array(part['hi'])
   assert np.all(b>a) and np.all(a>=-1e-5) and np.all(b<=[n['wide']+1e-5,n['high']+1e-5,r['envelopeMaxDepthM']+1e-5]),(name,f['front'],part)
   parts+=1
  cnt[f['design']]+=1
 assert dict(cnt)==r['fitCounts'] and parts==r['partCount'] and parts*10==r['farTriangles']
 out[name]={'designs':len(cnt),'mounts':len(p['fits']),'exactFrontSeedMatches':len(p['fits']),'partsInsideSourceFrontBounds':parts,'farTriangles':parts*10}
name='adjacent-housing';s=get(name,'source-native.json.gz');p=get(name,'placements.json.gz');r=get(name,'fit-receipt.json');fr=fronts(s)
for f in p['accepted']:
 n=fr[(str(f['piece']),f['front'])]
 assert f['faceAt']==n['at'] and abs(f['turn']-n['turn'])<1e-7 and f['sourceSeed']==n['seed']
 a,b=f['rect'][:2],f['rect'][2:]
 assert 0<=a[0]<b[0]<=n['wide']+1e-5 and 0<=a[1]<b[1]<=n['high']+1e-5
assert len(p['accepted'])==r['accepted'] and sum(x['triangles'] for x in p['accepted'])==r['triangles']
out[name]={'designs':len({x['id'] for x in p['accepted']}),'exactFrontSeedMatches':len(p['accepted']),'rectanglesInsideSourceFrontBounds':len(p['accepted']),'farTriangles':r['triangles']}
name='station-north';s=get(name,'source-native.json.gz');p=get(name,'candidate-placements.json.gz');r=get(name,'fit-receipt.json');fr=fronts(s)
for f in p['structural']:
 v=np.array(f['vertices']);h=np.array(f['source']['half'])
 assert np.max(np.abs(v)-h)<1e-5
 for i in f['indices']: assert min(i)>=0 and max(i)<len(v)
for f in p['overlays']:
 n=fr[(str(f['source']['piece']),f['front'])]
 assert f['faceAt']==n['at'] and abs(f['turn']-n['turn'])<1e-7 and f['frontSeed']==n['seed']
 a,b=f['rect'][:2],f['rect'][2:]
 assert 0<=a[0]<b[0]<=n['wide']+1e-5 and 0<=a[1]<b[1]<=n['high']+1e-5
assert len(p['structural'])==r['structuralSourceRows'] and len(p['overlays'])==r['acceptedHousingOverlays']
assert sum(x['triangles'] for x in p['structural']+p['overlays'])==r['candidateTriangles']
out[name]={'structuralMeshesInsideOriginalEnvelope':len(p['structural']),'overlayRectsInsideStockFront':len(p['overlays']),'farTriangles':r['candidateTriangles']}
name='blindbacks';p=get(name,'placements.json.gz');r=get(name,'fit-receipt.json');window=get(name,'window-context.json.gz')
print('window-type',type(window).__name__,file=sys.stderr)
if isinstance(window,list):
 owners={str(id) for v in window for id in v['pieceIds']}
else:
 print(window.keys(),file=sys.stderr)
 owners={str(x) for x in window['owners']}
assert not ({str(x['piece']) for x in p}&owners)
assert len(p)==r['targetRows'] and sum(x['farTriangles'] for x in p)==r['farTriangles'] and sum(x['nearTriangles'] for x in p)==r['nearTriangles']
out[name]={'designs':len({x['design'] for x in p}),'sourceRows':len(p),'windowOwnersExcluded':len(owners),'farTriangles':r['farTriangles'],'nearTriangles':r['nearTriangles']}
name='new-tower-capacity';cap=get(name,'capacity-receipt.json');sr=get(name,'strict-receipt.json')
assert cap['physicalBefore']==cap['physicalAfter'] and cap['strictSegments']==178 and cap['conditionalHeld']==640
tiers=[]
for t in cap['tiers']:
 v=sum(x['addedVertices'] for x in t['perCell']);i=sum(x['addedIndices'] for x in t['perCell']);a=sum(x['addedBytes'] for x in t['perCell'])
 assert len(t['perCell'])==17 and sum(x['segments'] for x in t['perCell'])==178
 assert v==t['strictReserve']['vertices']-t['stockReserve']['vertices'] and i==t['strictReserve']['indices']-t['stockReserve']['indices']
 for c in t['perCell']:
  assert c['optReserve']['vertices']-c['stockReserve']['vertices']==c['addedVertices']
  assert c['optReserve']['indices']-c['stockReserve']['indices']==c['addedIndices']
  assert c['addedVertices']*20+c['addedIndices']*4==c['addedBytes']
  assert c['indexSpan']['count']==c['optReserve']['indices']
 assert a==v*20+i*4==t['addedBytes']==t['strictBytes']-t['stockBytes'] and t['offIdenticalCells']==330
 assert sr[t['tier']+'Vertices']==v and sr[t['tier']+'Indices']==i
 assert t['strictReservedIndexSpan']-t['stockReservedIndexSpan']==i
 assert t['stockTerraceSubmission']['draws']==t['strictTerraceSubmission']['draws']==31
 assert t['strictTerraceSubmission']['submittedReservedIndices']-t['stockTerraceSubmission']['submittedReservedIndices']==i
 assert all(x for x in t['lifecycle'].values() if isinstance(x,bool))
 for sub in ('stockTerraceSubmission','strictTerraceSubmission'):
  assert sum(x[1] for x in t[sub]['drawSpans'])==t[sub]['submittedReservedIndices']
 tiers.append({'tier':t['tier'],'segments':178,'held':640,'affectedCells':17,'addedVertices':v,'addedIndices':i,'addedTriangles':i//3,'addedBytes':a,'offByteIdenticalCells':330,'cpuDrawSpans':31,'mockQueueOnly':True})
assert subprocess.run(['git','-C',str(root/'nd2-v31-hour4-root/main-pinned'),'apply','--check',str(d(name).resolve()/'stream.patch')]).returncode==0
out[name]={'newDesigns':0,'integrationProofs':1,'physicalStockListsIdentity':True,'patchAppliesToPinnedMain':True,'tiers':tiers,'actualGpuProof':False}
print(json.dumps(out,indent=2))
