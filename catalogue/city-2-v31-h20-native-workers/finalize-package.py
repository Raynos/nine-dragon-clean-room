"""Validate actual native GPU capture and freeze source proof package, retaining only accepted comparison boards."""
import pathlib,sys,json,gzip,hashlib,subprocess,shutil
P,D=map(pathlib.Path,sys.argv[1:3]);root=sys.argv[3];latest=sys.argv[4];p=lambda f:P/f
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
p('gpu-validation.json').write_text(json.dumps(v,indent=2)+'\n')
p('gpu-validation.log').write_text(json.dumps(v['cases'],indent=2)+'\n')
out=gzip.compress(raw,mtime=0,compresslevel=9);p('shader-capture-receipt.json.gz').write_bytes(out);assert gzip.decompress(out)==raw
p('capture-receipt-compression.json').write_text(json.dumps({'rawBytes':len(raw),'compressedBytes':len(out),'rawSHA256':hashlib.sha256(raw).hexdigest(),'compressedSHA256':hashlib.sha256(out).hexdigest(),'requestedLenses':r['requestedLenses'],'completedLenses':r['completedLenses'],'actualFrames':len(r['images']),'checkpointRedundantAfterComplete':True},indent=2)+'\n')
p('shader-capture-checkpoint.json').unlink(missing_ok=True);p('shader-capture-receipt.json').unlink()
parity=json.load(open(p('latest-source-parity-receipt.json')));cases=v['cases'];a=cases[0];accepted=[x for x in cases if not x.get('presentationHeld')]
labels={0:'Whole City same-eye reaim towers1891/1893/1896/1899',1:'Whole City authored fixed source',2:'Square from Above authored fixed source',3:'Square from Above same-eye reaim groups476/481'}
with open(p('README.md'),'a') as f:
 f.write(f"\n## Actual native WebGPU verification — {len(accepted)}/{len(cases)} accepted strict visual lenses\n\n")
 f.write(f"{len(r['images'])} actual matched 960×600 frames across {len(cases)} exact current source-eye lenses. Actual current native Whole/Joined/Indexed/BatchedMesh and original cityWalls plus opted-in source phase/relief/depth material, 4× actual MSAA hardware pipeline under software WebGPU, simplified illumination. {a['actualGPUBytesRetired']:,} actual GPU bytes initially uploaded exactly and CPU arrays retired. {a['gpuChangedBytes']:,} expected GPU bytes changed; zero actual byte disagreements and zero writes outside independently expected reserved ranges, exact restored GPU bytes. Frame repeat/stock restore checked per lens. Source renderer contextual FAR subset, NOT gameplay or full city. Existing guard-held physical changes remain bounded.\n\n")
 f.write('| Current source-eye lens | Candidate vs stock ≥8/255 | Depth-only ≥8 | Original vs optional stock max | Repeat/restore |\n|---|---:|---:|---:|---|\n')
 for x in cases:
  k=x['lens'];f.write(f"| {labels[k]} | {x['candidateVsStockAtLeast8']:,} | {x['depthOnlyAtLeast8']:,} | {x['originalVsPhaseStockMaxChannelDelta']} | {'exact' if x['stockAndCandidateRepeatExact'] and x['restoredStockPixelExact'] else 'held'} |\n")
 for x in cases:
  if x.get('presentationHeld'):f.write(f"\nLens {x['lens']} raw diagnostic only: {x['presentationHeld']}")
 f.write('\n\nActual candidate-versus-stock and depth-only spatial containment audited via conservative 2px dilated projected union of actual current original/replacement native physical-owner and measured-depth-tag geometry respectively. Hidden/occluded geometry enlarges support; CPU first-hit current native screen guard proof is separately established across the final four source subset lenses above. Not a complete actual shader first-hit full-game window guarantee. Per-lens outside-owner significant changes: '+str([o[x['lens']]['significantChangedOutsideOwnerScreenUnion'] for x in cases])+'; per-lens outside-depth significant changes: '+str([d[x['lens']]['significantChangedBeyond2PxProjectedTagSupport'] for x in cases])+'.\n\n')
 f.write(f"Latest observed source {latest}: {parity['matches']}/{parity['allSourcePaths']} exact loaded native CPU/FarView/worker/camera/compiled GPU modules/assets Git paths identical to pinned source. Source or lighting/gameplay paths outside the actual subset are not covered. No new model families, no gameplay installation. See gpu-validation.json, depth-screen-mask-receipt.json, owner-screen-mask-receipt.json, shader-capture-receipt.json.gz and accepted labeled source renderer JPGs.\n")
D.mkdir(parents=True,exist_ok=True)
assert not any(D.iterdir()),'Already frozen package exists, do not mutate.'
for x in P.iterdir():
 if x.is_file():shutil.copy2(x,D/x.name)
manifest=''.join(f"{hashlib.sha256(x.read_bytes()).hexdigest()}  ./{x.name}\n" for x in sorted(D.iterdir()) if x.name!='package-sha256.txt')
(D/'package-sha256.txt').write_text(manifest)
print('Accepted lenses',[(x['lens'],x['candidateVsStockAtLeast8'],x.get('imageFile')) for x in accepted], 'held',[(x['lens'],x.get('presentationHeld')) for x in cases if x.get('presentationHeld')], 'final bytes',sum(x.stat().st_size for x in D.iterdir()))
