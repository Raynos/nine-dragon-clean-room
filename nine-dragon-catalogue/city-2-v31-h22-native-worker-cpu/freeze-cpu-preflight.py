"""Freeze CPU-only queue; source data and all final guard/CPU tests verified before publish."""
import pathlib,json,sys,hashlib,shutil,gzip
P,D=map(pathlib.Path,sys.argv[1:3])
assert not D.exists() or not any(D.iterdir())
read=lambda n:json.load(open(P/n))
h=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
s=read('source-receipt.json');g=read('guard-and-phase-receipt.json');phase=read('vertical-phase-receipt.json')
native=read('native-phase-validation.json');far=read('farview-lifecycle-receipt.json');screens=read('native-screen-guard-receipt.json')['rows'];pre=read('preliminary-native-screen-guard-receipt.json')['rows'];hold=read('runtime-screen-holds-receipt.json');a=read('worker-source-admission-receipt.json');sel=read('gpu-selection-receipt.json');rank=read('current-root-rank-exact-join.json');w=read('whole-preview-data-receipt.json');compiled=read('compiled-source-module-revalidation.json');latest=read('latest-source-parity-receipt.json');assert latest['allSourcePaths']==latest['matches']
assert s['count']==native['accepted']==far['sourcePhysicalOwners']==g['acceptedExactOwners']==77 and len(s['held'])==4
assert g['protectedCurrentClosedAddresses']==g['rawRegisterOwnerAndApertureExact']==2168
assert g['reliefFaces']==234 and g['reliefPockets']==810 and hold['heldPhysicalFaces']==4
assert phase['strictStoreyMismatches']==0 and a['owners']==77 and a['possibleReadyCoverOwners']==24
assert native['allPlainAndOtherCandidateSlotsUntouched'] and far['ordinaryStockAndCandidateBankExactRestore']
assert len(screens)==4 and all(x['protectedChangedFirstHitSamples']==x['offTargetMoveSamples']==0 for x in screens)
assert rank['allCurrentSourcePhysicalAndOrdinalFieldsMatch']
assert hashlib.sha256(gzip.decompress((P/'whole-preview-data.json.gz').read_bytes())).hexdigest()==w['dataSHA256']
assert hashlib.sha256(gzip.decompress((P/'housing-gpu-selected.json.gz').read_bytes())).hexdigest()==sel['selectedDataSHA256']
files=['source-receipt.json','merged-source-receipt.json','runtime-screen-holds-receipt.json','current-housing-source.json.gz','housing-phase-data.json.gz','housing-gpu-selected.json.gz','current-worker-front-receipt.json','current-worker-guards.json.gz','worker-source-admission-receipt.json','worker-source-admission.json.gz','guard-and-phase-receipt.json','direct-guard-rejoin-receipt.json','native-phase-validation.json','farview-lifecycle-receipt.json','current-root-rank-exact-join.json','native-screen-guard-receipt.json','preliminary-native-screen-guard-receipt.json','vertical-phase-receipt.json','packing-receipt.json','whole-preview-data.json.gz','whole-preview-data-receipt.json','compiled-source-module-revalidation.json','private-vite-build-receipt.json','latest-source-parity-receipt.json']
(P/'cpu-readiness-manifest.json').write_text(json.dumps({'sourcePin':s['nativeInfo']['source'],'exactFinalHeldTopologyBeforeCapture':True,'gpuInputSelectedMatchesFinalCPUScreenAndNativeHoldProof':True,'notYetActualGPU':True,'queueOrder':[1,0,2,3],'fileSHA256':{n:h(P/n) for n in files}},indent=2)+'\n')
st=sum(x['stockTriangles'] for x in w['rows']);ct=sum(x['candidateTriangles'] for x in w['rows'])
txt=f"""# H22 actual native housing CPU preflight / separate optional shader queue

Pin `{latest['pinned']}`. Independent H22 runtime candidate derived from the two immutable H21 model banks (worker A+B). No source repository edits, no new asset models, no integration installed, no GPU launched in this preflight. Group0 ground ring is not included.

## Current physical source and aperture admission
- 81 newly fitted H21 physical source owners before H22 native split holds; 77 actual admitted whole native owners. Owners 3434,3426,20657,21913 are held because native source has multiple physical fragments.
- 234 effective physical relief faces / 810 pockets, 92,268 vertices / 30,908 triangles including retained whole-owner stock faces; four runtime-only full-face holds preserve first-hit guards (13 original pockets held). Source model packs remain immutable.
- 2,168 current closed-address protections exactly rejoined with original raw register owner and aperture; 305 exact current front rows / {a['exactNoCoverArchiveClippedMatches']:,} actual clipped bays / {g['actualWorkerHoles']:,} actual holes / {g['actualWorkerFixtures']:,} fixtures / {g['actualWorkerWalk']:,} walk slots. Native current Painted/Fronts.stands+Maker.in verified no cover/open cover scenario and {a['actualPaintedTakeChecksBothScenarios']} actual painter takes checks. All-open covers hold {a['possibleReadyCoverOwners']} owners; {a['openCoverStandingNames']} remain. Those actual covered owners are stock-only in selected shader queue.
- {g['exactActualTriangleGuardChecks']:,} actual triangle guard checks; {phase['strictStoreySamples']:,} strict native vertical phase samples zero mismatch; exact inward depth and parent normals. No kind80 in current candidate bank.
- Root exact current rank geometry+ordinal rejoin verified {rank['currentNativeRankRowsExact']} native rows.

## Native CPU array and lifecycle
- Actual source Cells/Whole/masked candidate bank strict stock+non-target+restore; {native['affectedCells']} candidate cells. Measured total allocation {native['baselineActualBufferBytes']:,} → {native['splitTotalActualBufferBytes']:,} bytes (+{native['splitIncreasePercent']:.3f}%).
- Exactly one actual FarView controller: {far['initialFarCells']} initial cells, {far['initialFillTicks']} ticks; actual original near/dirty/mask restore retained; all-open source cover refill/restore uses real source predicate. No source gameplay wiring changed.

## Exact source-eye screen proof before GPU
34 exact native physical owners across ten candidate cells plus six unchanged source context cells; {st:,}→{ct:,} actual native source triangles.
| lens | selected first-hit | protected samples | off-target samples | protected moved | off-target moved |
|---|---:|---:|---:|---:|---:|
"""
for x in screens:txt+=f"| {x['lens']} {x['camera'].split(' current')[0].split(' verified')[0]} | {x['stockSelectedOwnerPixels']:,} | {x['guardedStockSelectedFaceFirstHitPixels']:,} | {x['offTargetStockFirstHitCount']:,} | {x['protectedChangedFirstHitSamples']} | {x['offTargetMoveSamples']} |\n"
txt+=f"""
Preliminary authored Whole lens caught six moved guarded samples; complete four original face holds applied and reraster passed every selected native CPU lens. Raw binary checksums retained; private disposable raw arrays removed after hashing.

## Actual WebGPU queue — not yet rendered
Priority lens 1 (Goodnight Bridge tight same source eye reaim, 8°) then lens 0 (Whole City fixed source eye reaim, 15.66°); lens 2 (Tea Hill source eye reaim, 8°) and lens 3 (authored Whole City fixed source lens, 46°) only if lane available. Reaims are inspections, not authored aim or gameplay. No full city claim. Selected native source FAR subset; current exact stock context geometry. Vite build independently verifies {compiled['matches']} exact source modules/assets, source native/guard/camera/compiled parity {latest['matches']}/{latest['allSourcePaths']}. Must refresh pin/delta before actual GPU. Use 960×600 matched 4×MSAA, 7 exact original/stock/stock repeat/candidate no-depth/candidate/candidate-repeat/restored controls. Require actual native GPU readback zero expected/off-target disagreements, exact repeat/restored pixels and stock optional parity. Compare conservative owner/depth projected support. Do not present weak or partial lens. Run GPU **only** after parent grants exclusive lane. Use capture-webgpu.mjs with the private Vite build and lens order 1,0; archive CPU manifest, raw image hashes and exact readback.
"""
(P/'README.md').write_text(txt)
D.mkdir(parents=True,exist_ok=True)
for f in P.iterdir():
 if f.is_file() and f.name!='package-sha256.txt':shutil.copy2(f,D/f.name)
(D/'package-sha256.txt').write_text(''.join(f'{h(f)}  ./{f.name}\n' for f in sorted(D.iterdir()) if f.is_file() and f.name!='package-sha256.txt'))
print('H22 frozen CPU preflight',sum(f.stat().st_size for f in D.iterdir()),h(D/'package-sha256.txt'))
