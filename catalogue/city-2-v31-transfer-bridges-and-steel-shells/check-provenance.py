import pathlib,sys,json,gzip,hashlib,csv,io,subprocess,collections,numpy as np
P=pathlib.Path(sys.argv[1]); GAME=pathlib.Path(sys.argv[2]);ART=pathlib.Path(sys.argv[3]);REG=pathlib.Path(sys.argv[4]); PRIOR=pathlib.Path(sys.argv[5]); H10ROOT=pathlib.Path(sys.argv[6]); BASE=pathlib.Path(sys.argv[7])
def git(*a):return subprocess.check_output(['git','-C',str(GAME),*a])
D=json.load(gzip.open(P/'source-native.json.gz'));fit=json.load(gzip.open(P/'placements.json.gz'));ids={str(r['piece']) for r in fit}
actualKeys={(r['cell'],r['row'],r['piece'],r['nativeHash']) for r in D['rows']}
assert all((r['cell'],r['row'],r['piece'],r['nativeHash']) in actualKeys for r in fit)
src=git('rev-parse','HEAD').decode().strip()
assert src==D['receipt']['source']
# Historical source camera receipt: every exact recorded row still in current
# git-tracked controls.csv. Check quaternion rotation of forward and up, not
# merely matching a camera name.
paths=['docs/night/galleries/controls.csv','docs/night/harbour/controls.csv']
tracefiles={};traces={}
for path in paths:
    raw=git('show',f'HEAD:{path}');sha=hashlib.sha256(raw).hexdigest();blob=git('rev-parse',f'HEAD:{path}').decode().strip()
    tracefiles[path]={'gitBlobSHA1':blob,'sha256':sha}
    traces[path]=list(csv.DictReader(io.StringIO(raw.decode())))
cams=[]
def rotation(q):
    x,y,z,w=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
for s in json.load(open(P/'current-source-routes.json')):
    if s['id']=='golden/bridges':
        path='tools/media/shots/golden.js';raw=git('show',f'HEAD:{path}')
        # Literal source-authored pose verified. No invented look-at.
        assert b"G('bridges', 'Bridges in the gorge', from([-55, 150, 60], [-40, 140, -120], { fov: 54" in raw
        assert s['eye']==[-55,150,60] and s['target']==[-40,140,-120] and s['fov']==54
        cams.append({'id':s['id'],'authoredFile':path,'gitBlobSHA1':git('rev-parse',f'HEAD:{path}').decode().strip(),'exactAuthoredPoseMatch':True,'eye':s['eye'],'target':s['target'],'fov':s['fov']});continue
    path=paths[0] if s['id'].startswith('archive/') else paths[1]
    r=next(x for x in traces[path] if x['view']==s['trace']['view'] and x['elapsed_ms']==s['trace']['elapsed_ms'])
    assert r==s['trace']
    q0=np.array([float(r[n]) for n in ['qx','qy','qz','qw']]);q0/=np.linalg.norm(q0);q=np.array(s['quat']);q/=np.linalg.norm(q)
    assert abs(np.dot(q,q0))>1-1e-7
    m=rotation(q);d=np.array(s['target'])-np.array(s['eye']);d/=np.linalg.norm(d)
    assert np.linalg.norm(d-m@np.array([0,0,-1]))<1e-6
    assert np.linalg.norm(np.array(s['up'])-m@np.array([0,1,0]))<1e-6
    assert np.max(abs(np.array(s['eye'])-np.array([float(r[n]) for n in ['eye_x','eye_y','eye_z']])))<1e-8
    assert abs(s['fov']-float(r['fov']))<1e-8
    cams.append({'id':s['id'],'tracePath':path,'elapsedMs':float(r['elapsed_ms']),'exactTraceMatch':True,'quatDot':float(abs(np.dot(q,q0))),'eye':s['eye'],'fov':s['fov']})
# All source exact prior rank observations on selected owners must be unmapped;
# whole-owner expansion also excluded if any earlier explicit target/hold.
prior= json.load(gzip.open(PRIOR))
Q=[r for r in prior if str(r.get('piece')) in ids]
assert len(Q)==len(fit) and all(r['status']=='ready-opaque-vertical' and not any(r.get('priorCoverage',{}).get(k) for k in ['geometry','physicalLegacyHold','targetHold','materialOnly']) and r['workerViewsOwnerOnly']==0 for r in Q),[(r.get('piece'),r.get('priorCoverage')) for r in Q]
assert all(any(q['piece']==r['piece'] and q['cell']==r['cell'] and q['nativeMeshHash']==r['nativeHash'] and q['center']==r['center'] and q['half']==r['half'] for q in Q) for r in fit)
files=list(ART.glob('city-2-v31*/placements.json'))+list(ART.glob('city-2-v31*/placements.json.gz'))+list(BASE.glob('nd2-v31-hour10-*/publish/placements.json.gz'))
direct=[];scanned={}
def walk(x,p):
    if isinstance(x,list):
        for y in x:walk(y,p)
    elif isinstance(x,dict):
        for k in ('piece','pieceId','pieceID','stablePiece','sourcePiece','stableId','piece_id'):
            if str(x.get(k,'')) in ids:
                direct.append([str(p),k,x[k],str(x)[:300]]);break
        for k,v in x.items():
            if isinstance(v,(list,dict)):walk(v,p)
for f in files:
    scanned[str(f)]=hashlib.sha256(f.read_bytes()).hexdigest()
    walk(json.load(gzip.open(f) if f.suffix=='.gz' else open(f)),f)
assert not direct,direct
registerHashes={};workerCounts=collections.Counter()
for f in REG.glob('view-addresses-*.json.gz'):
    registerHashes[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
    for c in json.load(gzip.open(f)):
        for r in c['rows']:
            for o in r['o']:
                if str(o[1]) in ids:workerCounts[str(o[1])]+=1
assert len(registerHashes)==22 and not workerCounts
summary=json.load(open(REG/'register-summary.json')); assert summary.get('sourceCommit',summary.get('pin',summary.get('source')))==src
out={'sourceCommit':src,'sourceCameraTrace':{'files':tracefiles,'poses':cams},'candidateNativeExactKeys':len(fit),'candidateStableOwners':len(ids),'priorQueueSHA256':hashlib.sha256(PRIOR.read_bytes()).hexdigest(),'selectedPriorObservedRows':len(Q),'priorSelectedOrHeldOverlap':0,'priorPlacementLedgersScanned':len(files),'priorPlacementLedgerHashes':scanned,'directStableOwnerOverlap':direct,'currentWorkerRegisterSHA256':registerHashes,'currentWorkerFrontIntersections':dict(workerCounts),'currentPackedRegisterSource':summary.get('sourceCommit',summary.get('pin',summary.get('source'))),'guardScope':'Worker register exact current 22 decoded shards; prior geometry/target-hold exclusion audited by earlier exact queue plus direct stable IDs across every available V3.1 placement ledger; source camera poses independently verified against current git blob. No claim of installed gameplay.'}
(P/'provenance-validation.json').write_text(json.dumps(out,indent=2)+'\n');print('source cameras',len(cams),'prior ledgers',len(files),'selected rows',len(fit),'workers',len(workerCounts))
