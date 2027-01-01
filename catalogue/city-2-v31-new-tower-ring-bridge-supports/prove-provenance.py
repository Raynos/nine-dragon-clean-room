import pathlib,sys,json,gzip,hashlib,subprocess,collections
P,GAME,BASE,REG,PRIOR=map(pathlib.Path,sys.argv[1:]);fit=json.load(gzip.open(P/'placements.json.gz'));d=json.load(gzip.open(P/'source-native.json.gz')); ids={str(r['piece']) for r in fit}
pin=subprocess.check_output(['git','-C',str(GAME),'rev-parse','HEAD'],encoding='utf8').strip()
assert pin==d['receipt']['source']
A={(r['piece'],r['cell'],r['row'],r['nativeHash']):r for r in d['rows']};assert len(A)==len(d['rows'])
for r in fit:
 q=A[(r['piece'],r['cell'],r['row'],r['nativeHash'])]
 assert q['center']==r['center'] and q['half']==r['half'] and q['rot']==r['rot'] and q['paint']==r['paint']
p=json.load(gzip.open(PRIOR));q=[r for r in p if str(r['piece']) in ids];assert len(q)==len(fit);assert all(r['status']=='ready-opaque-vertical' and r['workerViewsOwnerOnly']==0 and not any(r['priorCoverage'].values()) for r in q)
for r in fit:assert any(z['piece']==r['piece'] and z['cell']==r['cell'] and z['nativeMeshHash']==r['nativeHash'] and z['center']==r['center'] and z['half']==r['half'] for z in q)
# Every explicitly traced historical owner across known public/local previous passes.
files=list((BASE/'nd2-v31-hour10-root/art-prior/nine-dragon-catalogue').glob('city-2-v31*/placements.json'))+list((BASE/'nd2-v31-hour10-root/art-prior/nine-dragon-catalogue').glob('city-2-v31*/placements.json.gz'))+list(BASE.glob('nd2-v31-hour10-*/publish/placements.json.gz'))+list(BASE.glob('nd2-v31-hour11-*/publish/placements.json.gz'))
hits=[];hashes={}
def walk(x,f):
 if isinstance(x,list):
  for y in x:walk(y,f)
 elif isinstance(x,dict):
  for k in ['piece','pieceId','pieceID','stablePiece','sourcePiece','stableId','piece_id']:
   if str(x.get(k,'')) in ids:hits.append((str(f),k,x[k]))
  for z in x.values():
   if isinstance(z,(list,dict)):walk(z,f)
for f in files:
 hashes[str(f.relative_to(BASE))]=hashlib.sha256(f.read_bytes()).hexdigest()
 walk(json.load(gzip.open(f) if f.suffix=='.gz' else open(f)),f)
assert not hits,hits
# The conservative previous hold ledger records non-complete earlier owners,
# including material-only and physical rank joins. Reject any unguarded overlap.
hold=BASE/'nd2-v31-hour11-root/publish/prior-selected-owner-holds.json.gz'
holds=json.load(gzip.open(hold));assert isinstance(holds,dict);assert not ids.intersection(holds),ids.intersection(holds)
# Confirm with actual current worker register, and verify file source pin.
summary=json.load(open(REG/'register-summary.json'));assert summary.get('sourceCommit',summary.get('pin',summary.get('source')))==pin,summary.keys()
workers=collections.Counter();regHashes={}
for f in sorted(REG.glob('view-addresses-*.json.gz')):
 regHashes[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
 for cell in json.load(gzip.open(f)):
  for r in cell['rows']:
   for o in r['o']:
    if str(o[1]) in ids:workers[str(o[1])]+=1
assert len(regHashes)==22 and not workers
# Exact current source camera trace; re-aims explicitly record unchanged eye.
path='tools/media/shots/golden.js';raw=subprocess.check_output(['git','-C',str(GAME),'show','HEAD:'+path]);assert b"[520, 330, 560], [0, 235, 0], { fov: 46" in raw and b"from([-26, 282, 60], [6, 250, 112], { fov: 54" in raw
routes=json.load(open(P/'current-source-routes.json'));route={}
for r in routes:
 if r['id']=='golden/whole-city':assert r['eye']==[520,330,560] and r['target']==[0,235,0] and r['fov']==46
 elif r['id']=='golden/square-from-above':assert r['eye']==[-26,282,60] and r['target']==[6,250,112] and r['fov']==54
 elif r['id']=='inspection/square-new-tower-ring':assert r['eye']==[-26,282,60]
 elif r['id']=='inspection/whole-city-bridge-piers':assert r['eye']==[520,330,560]
 else:raise ValueError(r['id'])
 route[r['id']]={'eye':r['eye'],'target':r['target'],'fov':r['fov'],'exactAuthoredPose':r['id'].startswith('golden/'),'derivedInspection':r['id'].startswith('inspection/')}
result={'sourceCommit':pin,'sourceStableOwners':len(ids),'currentExactNativeFitRows':len(fit),'priorQueueExactRows':len(q),'priorQueueSHA256':hashlib.sha256(PRIOR.read_bytes()).hexdigest(),'earlierExplicitPlacementLedgersChecked':len(files),'priorLedgerSHA256':hashes,'directPriorStableOwnerOverlap':hits,'conservativePriorHoldLedgerSHA256':hashlib.sha256(hold.read_bytes()).hexdigest(),'conservativePriorHeldOwnerOverlap':sorted(ids.intersection(holds)),'currentWorkerRegisterSHA256':regHashes,'currentWorkerRegisterOwnerMatches':dict(workers),'nativeWorkerRegisterPin':pin,'sourceCameraAuthoredFile':path,'sourceCameraBlobSHA1':subprocess.check_output(['git','-C',str(GAME),'rev-parse','HEAD:'+path],encoding='utf8').strip(),'sourceCameraRoutes':route,'scope':'Confirmed exact current native rows and old exact residual queue; no historical explicit matching owner in available placement-ledger files, zero current closed worker addresses. Authored source eyes/target/FOV proven against current tracked source. Not gameplay.'}
(P/'provenance-validation.json').write_text(json.dumps(result,indent=2)+'\n');print('source proofs',len(fit),'prior placement ledgers',len(files),'workers',len(workers))
