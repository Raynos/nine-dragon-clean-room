"""Exact source source-eye and prior-lens provenance; bank crops explicitly re-aimed."""
import pathlib,json,gzip,hashlib,sys,subprocess
P,R,M=map(pathlib.Path,sys.argv[1:4]);a=json.load(open(P/'lenses.json'));d={r['id']:r for r in a};old={}
for f in (R/'publish/lenses').glob('*.json.gz'):
 q=json.load(gzip.open(f))['source'];s=q['source'];s.update(eye=q['eye'],target=q['at'],hero=q['hero']);old[s['id']]=(s,f)
verified=[]
for r in a:
 if r['id'].startswith('inspection/'):
  parent=r['parentLens'];s,f=old[parent];assert r['eye']==s['eye'] and r['hero']==s['hero'];assert r['target']!=s['target'];kind='exact prior source eye + hero, re-aimed target and FOV for isolated source group'
 else:
  s,f=old[r['id']];assert r==s;kind='exact prior current H13 source-eye, target, hero, camera metadata'
 verified.append({'id':r['id'],'originFile':str(f.relative_to(R)),'originSHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'kind':kind})
git=lambda *args:subprocess.check_output(['git','-C',str(M),*args],text=True).strip()
paths=['tools/media/shots/zone.js','tools/media/shots/golden.js','src/actors/camera.ts','src/core/physics.ts','src/core/space.ts','src/core/stream.ts','src/page/cells.ts','src/zone/city/district.ts','src/zone/city/blocks.ts','src/zone/city/skyline.ts']
blob={}
for x in paths:
 oldsha=git('rev-parse','31efbefbd4b70bad48fa5f8c984d63ebd2ba676f:'+x);new=git('rev-parse','HEAD:'+x);blob[x]={'prior':oldsha,'current':new,'same':oldsha==new}
(P/'camera-source-verification.json').write_text(json.dumps({'pin':git('rev-parse','HEAD'),'priorCameraPin':'31efbefbd4b70bad48fa5f8c984d63ebd2ba676f','nativeCameraSourceBlobComparisons':blob,'priorLensRows':len(old),'verifiedLenses':verified,'scope':'Prior source lens receipts are exact input camera identity (or explicitly re-aimed same source eyes). No assertion that current game photographer capture reproduces an archived frame.'},indent=2)+'\n')
