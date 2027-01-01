"""Raw actual source Day capture proof, independent of screenshot tone/FXAA; never promotes when controls drift."""
from pathlib import Path
import numpy as np,hashlib,json,sys
from PIL import Image
p=Path(sys.argv[1]);j=json.load(open(p/'shader-capture-receipt.json'))
assert j['status']=='rendered' and not j['events'] and not j['state']['errors'], 'actual native capture failed, HOLD'
tags=['stock-a','stock-b','noop','moderate','strong','strong-repeat','restored','audit','restored-after-audit']
w,h=j['state']['nativeRenderWidth'],j['state']['nativeRenderHeight'];sha=lambda x:hashlib.sha256(x).hexdigest()
init=j['state']['gpuInitial'];assert init==j['state']['cpuInitial'];assert j['state']['retired']
linear={}
for tag in tags:
 r=j[tag];assert r['actual']==init and r['retired']
 assert r['nearSourceMaterialUntouched']==(tag!='audit') and r['waterSourceMaterialUntouched']==(tag!='audit')
 k=r['linear'];raw=(p/k['rawFile']).read_bytes();assert sha(raw)==k['sha256'] and len(raw)==k['bytes']==w*h*8 and k['format']=='native-source-Day-scene-pass-rgba16float-le' and k['samples']==4
 a=np.frombuffer(raw,'<f2').reshape(h,w,4);assert np.all(np.isfinite(a))
 linear[tag]=a
for im in j['images']:
 b=(p/im['name']).read_bytes();assert sha(b)==im['sha256'] and len(b)==im['bytes'] and Image.open(p/im['name']).size==(w,h)
st=linear['stock-a'];audit=linear['audit'].astype(np.float32)
# Candidate far pixel eligibility marker magenta (red channel 1024/sample; no protected
# marker emits red, near base marker cyan). At MSAA4 every eligible sample contributes >=256.
# Actual scene outputs around an edge can add positive red; threshold 128 conservative.
# A true non-city HDR object >=128 in the stock is an ambiguity, never called exact selector.
ambiguousHdr=(st[:,:,0]>=128)&(st[:,:,2]>=128)
elig=(audit[:,:,0]>=128)&(audit[:,:,2]>=128)
outside=~elig
allGuard=outside&~ambiguousHdr
# pure IDs are robust; at mixed MSAA boundaries codes are deliberately not classified separately.
def exactID(c):return np.all(audit[:,:,:3]==np.asarray(c,np.float32),axis=2)
waterCoverage=(audit[:,:,3]<1)&(audit[:,:,2]>=128);assert np.all(st[:,:,3]==1),'source stock alpha must be opaque for water ID'
staticOutside=allGuard&~waterCoverage
categories={'actualNativeWaterMsaaCoverage':waterCoverage,'staticOffMaskExcludingNativeWater':staticOutside,'eligibleAnySample':elig,'eligiblePure':exactID([1024,0,1024]),'guardAtOrBelow130mPure':exactID([0,1024,0]),'guardEmissivePure':exactID([0,0,1024]),'guardOtherFarPure':exactID([0,1024,1024]),'guardNearBaseCodePure':exactID([0,512,1024]),'guardNonFarUnmarkedLowHDR':(np.max(audit[:,:,:3],axis=2)<128)&~elig,'allConservativeOffMask':allGuard,'ambiguousHDR':ambiguousHdr}
# Exact bits including alpha and sign: per-pixel half-float difference, by category.
def dx(x,y):
 d=np.abs(x.astype(np.float32)-y.astype(np.float32))
 raw=x.view('<u2')!=y.view('<u2')
 return np.any(raw,axis=2),d.max(axis=2),int(raw.sum())
def report(x,y):
 m,d,c=dx(x,y)
 return {'pixelsBitChanged':int(m.sum()),'halfWordsChanged':c,'pixelsAbsGT.01':int((d>.01).sum()),'peakAbs':float(d.max()),'byCategory':{k:{'total':int(g.sum()),'pixelsBitChanged':int((m&g).sum()),'pixelsAbsGT.01':int(((d>.01)&g).sum()),'peakAbs':float(d[g].max(initial=0))} for k,g in categories.items()}}
controls={tag:report(st,linear[tag]) for tag in ['stock-b','noop','restored','restored-after-audit']}
controls['strong-repeat']=report(linear['strong'],linear['strong-repeat'])
candidates={tag:report(st,linear[tag]) for tag in ['moderate','strong']}
# Off-mask must be bit exact when controls exact. Do not relax to epsilon to promote.
# If original native Day source pass has dynamic data, hold strict proof and report source controls.
ctrl_exact=all(x['pixelsBitChanged']==0 for x in controls.values())
static_ctrl_exact=all(x['pixelsBitChanged']==x['byCategory']['actualNativeWaterMsaaCoverage']['pixelsBitChanged'] for x in controls.values())
guards_exact=all(x['byCategory']['allConservativeOffMask']['pixelsBitChanged']==0 for x in candidates.values())
static_guard_exact=all(x['byCategory']['staticOffMaskExcludingNativeWater']['pixelsBitChanged']==0 for x in candidates.values())
visual_delta={}
stockpng=np.asarray(Image.open(p/'stock-a.png').convert('RGB')).astype(np.int16)
for tag in ['stock-b','noop','moderate','strong','strong-repeat','restored','restored-after-audit']:
 y=np.asarray(Image.open(p/(tag+'.png')).convert('RGB')).astype(np.int16);a=np.max(np.abs(y-stockpng),axis=2)
 visual_delta[tag]={'pixelsAny':int((a>0).sum()),'pixelsRGB8':int((a>=8).sum()),'peakRGB':int(a.max())}
out={'status':'PASS_STRICT_SOURCE_SCENEPASS' if ctrl_exact and guards_exact and not ambiguousHdr.any() and elig.any() and candidates['strong']['pixelsBitChanged']>0 else ('PASS_STATIC_SOURCE_CITY_ONLY_FULL_NATIVE_HOLD' if static_ctrl_exact and static_guard_exact and waterCoverage.any() and not ambiguousHdr.any() and elig.any() and candidates['strong']['pixelsBitChanged']>0 else 'HOLD_STRICT_NATIVE_GUARD'),'sourceMain':j['state']['pin'],'hour':j['state']['sourceHour'],'camera':j['state']['camera'],'scope':j['state']['scope'],'geometryCpuGpuByteEquality':True,'geometryBytesPerFrame':sum(x['bytes'] for x in init.values()),'matchedOriginalFrames':len(tags)-1,'actualSourceRawPassNativeResolution':[w,h],'sourceSceneSamples':4,'nativeScope':'Source Day pre-film resolved scenePass; same exact actual native geometry buffers and stock/candidate scene geometry. Postprocess RGB may change beyond material mask via FXAA/glow, separate not strict. Marker audit is never visual screenshot or game. Pure near-code can include mixed protected edge, no eligible red marker. Water alpha0 audit marker identifies actual visible water sample coverage. Full native strict status remains separate; static source city-only result uses exact equality outside actual source water, no epsilon. Unknown HDR and controls cause hold rather than visual promotion.','categoryPixels':{k:int(g.sum()) for k,g in categories.items()},'rawScenePassControls':controls,'rawScenePassCandidates':candidates,'strictRawControlEquality':ctrl_exact,'strictRawOffMaskEquality':guards_exact,'strictStaticControlEqualityOutsideActualNativeWater':static_ctrl_exact,'strictStaticOffMaskEqualityOutsideActualNativeWater':static_guard_exact,'originalDisplayPostprocessPixelDifference':visual_delta,'productionIntegrated':False,'newModels':0}
(p/'native-day-guard-validation.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:out[k] for k in ['status','actualSourceRawPassNativeResolution','geometryBytesPerFrame','categoryPixels','strictRawControlEquality','strictRawOffMaskEquality','strictStaticControlEqualityOutsideActualNativeWater','strictStaticOffMaskEqualityOutsideActualNativeWater','originalDisplayPostprocessPixelDifference']},indent=2))
