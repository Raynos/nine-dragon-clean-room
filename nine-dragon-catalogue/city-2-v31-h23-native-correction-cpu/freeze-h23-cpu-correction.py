"""Freeze independent H23 corrected runtime-only native CPU proof, no GPU yet."""
import pathlib,json,sys,hashlib,shutil,gzip
P,D=map(pathlib.Path,sys.argv[1:3]);assert not D.exists() or not any(D.iterdir())
read=lambda n:json.load(open(P/n));h=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
s=read('source-receipt.json');g=read('guard-and-phase-receipt.json');phase=read('vertical-phase-receipt.json');native=read('native-phase-validation.json');far=read('farview-lifecycle-receipt.json');screens=read('native-screen-guard-receipt.json')['rows'];hold=read('runtime-screen-holds-receipt.json');a=read('worker-source-admission-receipt.json');sel=read('gpu-selection-receipt.json');rank=read('current-root-rank-exact-join.json');w=read('whole-preview-data-receipt.json');compiled=read('compiled-source-module-revalidation.json');latest=read('latest-source-parity-receipt.json');same=read('four-held-face-exact-stock-byte-receipt.json');mask=read('actual-source-guard-mask-rederive-receipt.json');oldPixels=read('h23-four-protected-pixel-cpu-stock-restore-receipt.json');control=read('h22-h23-exact-selected-control-receipt.json')
assert latest['allSourcePaths']==latest['matches']
assert s['count']==native['accepted']==far['sourcePhysicalOwners']==g['acceptedExactOwners']==77 and len(s['held'])==4
assert g['protectedCurrentClosedAddresses']==g['rawRegisterOwnerAndApertureExact']==2168
assert g['reliefFaces']==230 and g['reliefPockets']==802 and hold['H23AdditionalPhysicalPocketsHeld']==8
assert phase['strictStoreyMismatches']==0 and a['owners']==77 and a['possibleReadyCoverOwners']==24
assert native['allPlainAndOtherCandidateSlotsUntouched'] and far['ordinaryStockAndCandidateBankExactRestore']
assert len(screens)==4 and all(x['protectedChangedFirstHitSamples']==x['offTargetMoveSamples']==0 for x in screens)
assert rank['allCurrentSourcePhysicalAndOrdinalFieldsMatch'] and same['sameH22H23OtherFacePayloadsByteExact']==458
assert mask['sameH22H23StockRawAndMaskBytesExact'] and all(x['H23CPUFirstHitRawAll12ChannelsBitExact'] for x in oldPixels['rows'])
assert control['H22H23SelectedOwnersCellsOrderExact']==34 and control['H22H23SourceCamerasAndContextSelectionBytesExact']
assert hashlib.sha256(gzip.decompress((P/'whole-preview-data.json.gz').read_bytes())).hexdigest()==w['dataSHA256']
assert hashlib.sha256(gzip.decompress((P/'housing-gpu-selected.json.gz').read_bytes())).hexdigest()==sel['selectedDataSHA256']
files=['source-receipt.json','merged-source-receipt.json','runtime-screen-holds-receipt.json','current-housing-source.json.gz','housing-phase-data.json.gz','housing-gpu-selected.json.gz','current-worker-front-receipt.json','current-worker-guards.json.gz','worker-source-admission-receipt.json','worker-source-admission.json.gz','guard-and-phase-receipt.json','direct-guard-rejoin-receipt.json','native-phase-validation.json','farview-lifecycle-receipt.json','current-root-rank-exact-join.json','native-screen-guard-receipt.json','vertical-phase-receipt.json','packing-receipt.json','whole-preview-data.json.gz','whole-preview-data-receipt.json','compiled-source-module-revalidation.json','private-vite-build-receipt.json','latest-source-parity-receipt.json','four-held-face-exact-stock-byte-receipt.json','actual-source-guard-mask-rederive-receipt.json','h23-four-protected-pixel-cpu-stock-restore-receipt.json','h22-h23-exact-selected-control-receipt.json','native-screen-guard-raw-hashes.json']+[n for k in range(4) for n in [f'{k}-source-guard-pixel-centres.png',f'{k}-source-guard-interior-2px.png']]
(P/'cpu-readiness-manifest.json').write_text(json.dumps({'sourcePin':s['nativeInfo']['source'],'exactFinalHeldTopologyBeforeCapture':True,'gpuInputSelectedMatchesFinalCPUScreenAndNativeHoldProof':True,'sameH22H23StockMasksExact':True,'allFourH22FailurePixelsCPUStockRestoredBitExact':True,'notYetActualGPU':True,'queueOrder':[1,0,2,3],'fileSHA256':{n:h(P/n) for n in files}},indent=2)+'\n')
st=sum(x['stockTriangles'] for x in w['rows']);ct=sum(x['candidateTriangles'] for x in w['rows'])
txt=f"""# H23 native correction — exact four protected source face fallbacks (CPU preflight)
Source pin `{latest['pinned']}`; H22 independent CPU manifest `{hold['H22FrozenCPUManifestSHA256']}` and actual GPU supplement `{hold['H22FrozenGPUManifestSHA256']}` remain immutable. H23 uses the same H21 physical source-fitted owner banks after additional exact runtime-only corrections. **Zero new models or GLBs, no gameplay integration.**

## Minimal actual H22 failure remediation
Four actual significant H22 protected RGB interior coordinates traced to exact original native source selected owner face5. H23 runtime-only exact stock-complete face fallback, including original topology and original source attributes, float phase stock exact, relief/parent/depth zero. H22 prior four screen holds retained. New four faces / 8 pockets held. All 458 other native face payloads are independently H22→H23 byte-identical; metadata and source positions unchanged. Four source held faces exact original stock packed bytes across all attributes.

| piece | cell | face | H22 fitted vertices | H23 stock vertices | pockets held |
|---|---|---:|---:|---:|---:|
"""
for x in same['heldFaces']:txt+=f"| {x['piece']} | {x['cell']} | {x['face']} | {x['H22FaceVertices']} | {x['H23FaceVertices']} | {x['H22PocketsHeld']} |\n"
txt+=f"""
## Exact current CPU source and lifecycle
- 77 exact whole source native owners; 4 original split-owner holds unchanged; 230 effective physical relief faces / 802 pockets. 2,168 closed addresses exact raw register owner/aperture; 305 exact current front rows; {a['exactNoCoverArchiveClippedMatches']:,} actual clipped bays, {g['actualWorkerHoles']:,} holes, {g['actualWorkerFixtures']:,} fixtures, {g['actualWorkerWalk']:,} walk slots. All-open actual ready-card cover gate holds 24 exact owners; 53 remain.
- {g['exactActualTriangleGuardChecks']:,} actual triangle guard checks; {phase['strictStoreySamples']:,} strict source vertical phase samples zero mismatch.
- Same exact 77 current root physical/source nth and piece indices; one real CPU FarView controller {far['initialFarCells']} source cells/ {far['initialFillTicks']} ticks; {native['affectedCells']} candidate cells and exact stock/non-target/lifecycle restore. Measured allocation {native['baselineActualBufferBytes']:,}→{native['splitTotalActualBufferBytes']:,} (+{native['splitIncreasePercent']:.3f}%).

## Same exact H22 source eyes / controls / masks, no lowered threshold
34 exact source candidates, ten candidate + six unchanged context cells, same current selected keys and source ranks. {st:,}→{ct:,} actual current native triangles.
| lens | protected native CPU first-hit | off-target | moved protected/off-target | protected 2px-eroded RGB mask |
|---|---:|---:|---:|---:|
"""
for i,x in enumerate(screens):txt+=f"| {i} | {x['guardedStockSelectedFaceFirstHitPixels']:,} | {x['offTargetStockFirstHitCount']:,} | {x['protectedChangedFirstHitSamples']}/{x['offTargetMoveSamples']} | {mask['rows'][i]['interiorGuardCount']:,} |\n"
txt+="""
All four stock raw rasters and all original H22 CPU-derived protected masks/interior PNGs independently matched previous immutable H22 bytes; no changes to mask or threshold. All four actual failed Goodnight pixel coordinates now stock-vs-candidate exact native CPU 12-channel first-hit raw values (not merely positional tolerance). This does **not** prove actual GPU RGB until actual unchanged controls rerun.

## Next actual WebGPU exclusive lane
Priority same exact lens1 Goodnight Bridge source-eye reaim, complete original/optional stock, stock repeat, candidate-no-depth, candidate, candidate repeat, stock restored; 960×600 actual MSAA4 and exact native GPU bytes. If pass, optionally prior same Whole reaim lens0. Strict stock parity, exact repeats/restoration, no off-target GPU writes or conservative projected masks, no actual significant (≥8) 2px-eroded protected color pixels and ≥100 meaningful overall change. Explicit compare prior four pixel coordinates and H22 actual stock/candidate, same source eye/aim and same guard masks. Hold if remaining mismatches. Full-game renderer not exercised. No fixed-grid material strategy or shader modification in this minimal correction; only if fallback fails should a separate independent material experiment be opened. 
"""
(P/'README.md').write_text(txt+f"\nCompiled Vite exact source assets/modules {compiled['matches']}; all {latest['matches']}/{latest['allSourcePaths']} exact source paths revalidated.\n")
D.mkdir(parents=True,exist_ok=True)
for f in P.iterdir():
 if f.is_file() and f.name!='package-sha256.txt':shutil.copy2(f,D/f.name)
(D/'package-sha256.txt').write_text(''.join(f'{h(f)}  ./{f.name}\n' for f in sorted(D.iterdir()) if f.is_file() and f.name!='package-sha256.txt'))
print('H23 frozen CPU correction',sum(f.stat().st_size for f in D.iterdir()),h(D/'package-sha256.txt'))
