"""Independent readback/PNG receipts for real current native WebGPU source subset only."""
import json,sys,pathlib,hashlib
import numpy as np
from PIL import Image
P=pathlib.Path(sys.argv[1]);C=json.load(open(P/'compiled-source-module-revalidation.json'));R=json.load(open(P/'shader-capture-receipt.json'))
assert R['status']=='rendered' and not R['events'],R.get('events')
assert len(R['images'])==15 and len(R['maskStates'])==4
for i in R['images']:assert hashlib.sha256((P/i['name']).read_bytes()).hexdigest()==i['sha256']
for key in ['state','candidateState','restoredState','inspectionStockState','inspectionCandidateState','inspectionRestoredState','finalSourceRestoredAfterMasks']:
 s=R[key];assert s['pin']==C['currentSourcePin'] and s['accepted']==C['previewOwners'] and s['backend']=='WebGPU' and s['wholeClass']=='Whole' and s['batchClass']=='Joined' and s['batchIsBatchedMesh'] and not s['errors'] and s['wholeTickReturned']
 assert s['cameras']['source']==C['camera'] and s['cameras']['inspection']==C['inspection']
 assert all(x['disagree']==0 for x in s['gpuInitialCPUComparison'])
 assert all(x['byteLength']==0 for x in s['cpuAfterRetire'])
 if key!='state':assert s['lastFrame']['retired'] and all(i['byteLength']==0 for i in s['lastFrame']['cpu'])
S=R['finalSourceRestoredAfterMasks'];hist=S['gpuHistory'];states={}
assert len(hist)>=12 # one initial previewFrame + ten capture/lens frames
for h in hist:
 mode=h['mode'];q=h['buffers'];assert mode in ('stock','candidate') and len(q)>=4
 assert all(b['bytesDisagreeWithExpected']==b['changedOutsideTargetRanges']==0 for b in q)
 hs={b['name']:b['sha256'] for b in q}
 if mode in states:assert hs==states[mode],mode
 else:states[mode]=hs
 if mode=='stock':assert all(b['changedVsInitialGPU']==0 for b in q)
 else:assert sum(b['changedVsInitialGPU'] for b in q)>0
assert len(states)==2 and states['stock']!=states['candidate']
rows=[];maskRows=[];strict=True
assert np.array_equal(np.asarray(Image.open(P/'stock-native-shader.png').convert('RGB')),np.asarray(Image.open(P/'mask-post-control-stock-native-shader.png').convert('RGB'))),'mask pass must not alter the original stock render'
for maskState in R['maskStates']:
 assert maskState['camera']==(C['camera']if maskState['lens']=='source'else C['inspection'])
 assert sum(x['upperExcludedTriangles'] for x in maskState['rows'])==2*C['previewOwners']
 assert sum(x['sideTriangles']+x['lowerTriangles']for x in maskState['rows'])>0
for prefix,kind in [('', 'source'),('inspection-', 'inspection')]:
 A={m:np.asarray(Image.open(P/(prefix+m+'-native-shader.png')).convert('RGB')) for m in ['stock','stock-repeat','candidate','candidate-repeat','stock-restored']}
 assert all(x.shape==(600,960,3) for x in A.values())
 assert np.array_equal(A['stock'],A['stock-repeat']) and np.array_equal(A['candidate'],A['candidate-repeat']) and np.array_equal(A['stock'],A['stock-restored'])
 diff=np.abs(A['stock'].astype(int)-A['candidate'].astype(int)).max(2)
 # Actual independent GPU projection, source side/lower tags on the exact
 # native geometry in stock and candidate. The source upper cap (blue)
 # is excluded from allowed pixel union; no mask dilation/tolerance.
 rgb=[np.asarray(Image.open(P/('mask-'+kind+'-'+mode+'.png')).convert('RGB')) for mode in ('stock','candidate')]
 assert all(x.shape==(600,960,3) for x in rgb)
 # Render colors are pure primary classes or black; completely reject
 # ambiguous/nonprimary mask pixels instead of broadening permissions.
 hues=[];invalid=0
 for z in rgb:
  maximum=z.max(2);nonblack=maximum>0;dominant=(z.argmax(2)+1);dominant[~nonblack]=0
  invalid+=int(((nonblack)&((maximum<200)|((z>0).sum(2)!=1))).sum())
  hues.append(dominant)
 sourceAllowed=((hues[0]==1)|(hues[0]==2));candidateAllowed=((hues[1]==1)|(hues[1]==2));union=sourceAllowed|candidateAllowed
 upper=(hues[0]==3)|(hues[1]==3);changed=diff>0;strong=diff>=8
 outside=int((changed&~union).sum());outsideStrong=int((strong&~union).sum());outsideFull=int((changed&~(union|upper)).sum())
 strict &= (outside==0 and invalid==0)
 maskRows.append({'camera':kind,'stockCombinedSideLowerPixels':int((hues[0]==1).sum()),'stockLowerPixels':int((hues[0]==2).sum()),'candidateCombinedSideLowerPixels':int((hues[1]==1).sum()),'candidateLowerPixels':int((hues[1]==2).sum()),'stockUpperExcludedPixels':int((hues[0]==3).sum()),'candidateUpperExcludedPixels':int((hues[1]==3).sum()),'sideLowerProjectedUnionPixels':int(union.sum()),'changedOutsideExactSideLowerMask':outside,'changedOutsideExactSideLowerMaskRGB8':outsideStrong,'changedOutsideFullOwnerProjectionIncludingUpperDiagnosticOnly':outsideFull,'changedOnExcludedUpperOnly':int((changed&upper&~union).sum()),'ambiguousMaskPixels':invalid,'maskDilatedPixels':0,'strictPass':outside==0 and invalid==0})
 rows.append({'camera':kind,'anyRGBChangedPixels':int(np.count_nonzero(diff)),'strongRGB8ChangedPixels':int((diff>=8).sum()),'stockAndRestoredRGBExact':True,'candidateRepeatRGBExact':True,'stockRepeatRGBExact':True})
Q={'currentSourcePin':C['currentSourcePin'],'actualSoftwareWebGPU':True,'sourceOwners':C['previewOwners'],'trueNativeSourceCells':C['previewCells'],'changedNativeSourceCells':C['previewTargetCells'],'compiledTrackedModules':C['compiledTrackedModules'],'actualGPUReadbackFrames':len(hist),'actualGPUAllModeRepeatHashesExact':True,'actualGPUAllModesExpectedMismatchBytes':0,'actualGPUAllModesOutsideSlotBytes':0,'initialNativeCPUToGPUUploadExact':True,'stockRestoreGPUBytesExact':True,'actualFrames':rows,'actualIndependentGPUProjectionMask':maskRows,'strictSideLowerMaskPassed':bool(strict),'actualSourceStockRestoredAfterMasksExact':True,'scope':'Independent raw captured PNG pixel equality and actual GPU backend readback SHA comparison across repeated candidate and stock/restore frames; actual independent GPU source non-top side/lower projected mask with no dilation, no full gameplay or hardware performance proof.'}
(P/'independent-gpu-readback-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print(json.dumps(Q,indent=2));assert strict,('strict exact source side/lower GPU mask failed',maskRows)
