"""Validate actual GPU source capture, freeze only new evidence and link frozen independent CPU package."""
import pathlib,sys,json,gzip,hashlib,subprocess,shutil
P,D,C=map(pathlib.Path,sys.argv[1:4]);root=sys.argv[4];latest=sys.argv[5]
p=lambda f:P/f
cpuManifest=C/'package-sha256.txt';cpuSHA=hashlib.sha256(cpuManifest.read_bytes()).hexdigest()
assert cpuSHA=='019ffab1b267d0fc2ba1d1c82c43245ba114a3f924029bb423fd919a7c2601c9'
subprocess.run(['sha256sum','-c','package-sha256.txt'],cwd=C,check=True,stdout=subprocess.DEVNULL)
cpu=json.load(open(C/'cpu-readiness-manifest.json'));assert hashlib.sha256(p('whole-preview-data.json.gz').read_bytes()).hexdigest()==cpu['fileSHA256']['whole-preview-data.json.gz']
subprocess.run(['python',str(p('verify-newer-source-parity.py')),str(P),root,latest],check=True)
for name,log in [('validate-gpu.py','gpu-validation.log'),('check-depth-screen-mask.py','depth-screen-mask.log'),('check-owner-screen-mask.py','owner-screen-mask.log')]:
 with open(p(log),'w') as f:subprocess.run(['python',str(p(name))]+([str(P)] if name!='validate-gpu.py' else []),stdout=f,check=True)
raw=p('shader-capture-receipt.json').read_bytes();r=json.loads(raw);assert r['status']=='rendered' and r['completedLenses'] and len(r['images'])==7*len(r['completedLenses']) and not r['events'] and not r['state']['errors']
for rec in r['images']:assert hashlib.sha256(p(rec['name']).read_bytes()).hexdigest()==rec['sha256']
v=json.load(open(p('gpu-validation.json')));d={x['lens']:x for x in json.load(open(p('depth-screen-mask-receipt.json')))['rows']};o={x['lens']:x for x in json.load(open(p('owner-screen-mask-receipt.json')))['rows']}
for x in v['cases']:
 k=x['lens']
 if d[k]['significantChangedBeyond2PxProjectedTagSupport'] or o[k]['significantChangedOutsideOwnerScreenUnion']:
  x['presentationHeld']='Significant actual GPU changed pixels outside independently projected conservative selected-owner or depth-tag area; raw diagnostic only.'
  if x.get('imageFile'):p(x['imageFile']).unlink();x.pop('imageFile');x.pop('imageSHA256',None)
p('gpu-validation.json').write_text(json.dumps(v,indent=2)+'\n');p('gpu-validation.log').write_text(json.dumps(v['cases'],indent=2)+'\n')
packed=gzip.compress(raw,mtime=0,compresslevel=9);p('shader-capture-receipt.json.gz').write_bytes(packed);assert gzip.decompress(packed)==raw
p('capture-receipt-compression.json').write_text(json.dumps({'rawBytes':len(raw),'compressedBytes':len(packed),'rawSHA256':hashlib.sha256(raw).hexdigest(),'compressedSHA256':hashlib.sha256(packed).hexdigest(),'requestedLenses':r['requestedLenses'],'completedLenses':r['completedLenses'],'actualFrames':len(r['images'])},indent=2)+'\n')
parity=json.load(open(p('latest-source-parity-receipt.json')));cases=v['cases'];a=cases[0];accepted=[x for x in cases if not x.get('presentationHeld')]
labels={0:'Prior recorded dive source eye reaim groups3138–3148',1:'Square From Above current authored source eye reaim group486',2:'Square From Above current authored fixed source eye'}
D.mkdir(parents=True,exist_ok=True);assert not any(D.iterdir())
keep=['capture-webgpu.mjs','validate-gpu.py','check-depth-screen-mask.py','check-owner-screen-mask.py','verify-newer-source-parity.py','finalize-gpu-supplement.py','gpu-capture.log','gpu-validation.json','gpu-validation.log','depth-screen-mask-receipt.json','depth-screen-mask.log','owner-screen-mask-receipt.json','owner-screen-mask.log','shader-capture-receipt.json.gz','capture-receipt-compression.json','latest-source-parity-receipt.json']
keep+= [x['name'] for x in r['images']]+[x['imageFile'] for x in accepted if x.get('imageFile')]
for n in keep:shutil.copy2(p(n),D/n)
(D/'cpu-source-link.json').write_text(json.dumps({'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','exactFrozenIndependentCPUPackage':'nd2-v31-hour21-native-workers-cpu/publish','cpuPackageManifestSHA256':cpuSHA,'exactFinalGPUInputSHA256':cpu['fileSHA256']['whole-preview-data.json.gz'],'candidateDataSHA256':cpu['fileSHA256']['housing-gpu-selected.json.gz'],'globalRuntimeHoldReceiptSHA256':cpu['fileSHA256']['runtime-screen-holds-receipt.json'],'actualCpuProofInputManifest':cpu['fileSHA256'],'scope':'GPU supplement only. No new models, no duplicate source geometry; exact CPU package immutable.'},indent=2)+'\n')
with open(D/'README.md','w') as f:
 f.write('# H21 actual current native WebGPU evidence supplement\n\n')
 f.write('Exact independent frozen source/Painted/FarView/CPU first-hit guard hold package: nd2-v31-hour21-native-workers-cpu/publish (repo-root path). CPU package manifest SHA256 '+cpuSHA+'. Exact GPU source geometry input SHA256 '+cpu['fileSHA256']['whole-preview-data.json.gz']+'. **Zero new model families or GLBs.** Geometry is prior H20 source-fitted worker A/B after current whole-owner and runtime-only face hold checks. Current source 854c5ef; prepared exact actual source subset, 43 selected prior physical owners/10 source candidate cells plus five unchanged context, seven current possible-ready cover owners remain stock. Current source native actual Painted/Fronts/Maker admission and native CPU FarView/Whole lifecycle plus exact original aperture guard and first-hit screen holds are independently in frozen CPU package.\n\n')
 f.write(f'{len(r["images"])} actual matched 960×600 frames across {len(cases)} exact same source-eye lenses. Actual native Whole/Joined/Indexed/BatchedMesh + original cityWalls and opted-in source phase/parent/physical inward depth proxy, 4× actual MSAA under software WebGPU. Simplified light, selected source FAR geometry, NOT gameplay or whole city. {a["actualGPUBytesRetired"]:,} initial actual native GPU bytes byte-exact, CPU arrays retired. {a["gpuChangedBytes"]:,} expected bytes changed, zero actual disagreement and zero writes outside reserved exact native target ranges; GPU restore exact. {len(accepted)}/{len(cases)} accepted strict visual review lenses.\n\n')
 f.write('| Current source eye / aim | Candidate vs stock ≥8/255 | Depth-only ≥8 | Original vs optional stock max | Repeat/restore |\n|---|---:|---:|---:|---|\n')
 for x in cases:
  k=x['lens'];f.write(f"| {labels[k]} | {x['candidateVsStockAtLeast8']:,} | {x['depthOnlyAtLeast8']:,} | {x['originalVsPhaseStockMaxChannelDelta']} | {'exact' if x['stockAndCandidateRepeatExact'] and x['restoredStockPixelExact'] else 'held'} |\n")
 for x in cases:
  if x.get('presentationHeld'):f.write(f"\nLens {x['lens']} raw diagnostic only: {x['presentationHeld']}")
 f.write('\n\nIndependent actual source projection conservative 2px-dilated original+replacement owner-mask and measured-depth-tag mask; hidden triangles enlarge possible support, not actual shader first-hit full game guarantee. Significant outside-owner changes per lens '+str([o[x['lens']]['significantChangedOutsideOwnerScreenUnion'] for x in cases])+', significant outside-depth changes '+str([d[x['lens']]['significantChangedBeyond2PxProjectedTagSupport'] for x in cases])+'. The separate actual current CPU source first-hit guard proof is in frozen CPU package.\n\n')
 f.write(f'Latest observed source {latest}: {parity["matches"]}/{parity["allSourcePaths"]} actual loaded native/worker/Painted/FarView/camera/compiled GPU paths identical to pinned source. Source paths not loaded in subset are not covered. Raw images and full lossless actual GPU receipt retained, with accepted labeled images only.\n')
manifest=''.join(f"{hashlib.sha256(x.read_bytes()).hexdigest()}  ./{x.name}\n" for x in sorted(D.iterdir()) if x.name!='package-sha256.txt');(D/'package-sha256.txt').write_text(manifest)
print('accepted',[(x['lens'],x['candidateVsStockAtLeast8'],x.get('imageFile')) for x in accepted],'held',[(x['lens'],x.get('presentationHeld')) for x in cases if x.get('presentationHeld')],'bytes',sum(x.stat().st_size for x in D.iterdir()))
