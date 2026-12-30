"""Independent readback/PNG receipts for real current native WebGPU source subset only."""
import json,sys,pathlib,hashlib
import numpy as np
from PIL import Image
P=pathlib.Path(sys.argv[1]);C=json.load(open(P/'compiled-source-module-revalidation.json'));R=json.load(open(P/'shader-capture-receipt.json'))
assert R['status']=='rendered' and not R['events'],R.get('events')
assert len(R['images'])==10
for i in R['images']:assert hashlib.sha256((P/i['name']).read_bytes()).hexdigest()==i['sha256']
for key in ['state','candidateState','restoredState','inspectionStockState','inspectionCandidateState','inspectionRestoredState']:
 s=R[key];assert s['pin']==C['currentSourcePin'] and s['accepted']==C['previewOwners'] and s['backend']=='WebGPU' and s['wholeClass']=='Whole' and s['batchClass']=='Joined' and s['batchIsBatchedMesh'] and not s['errors'] and s['wholeTickReturned']
 assert s['cameras']['source']==C['camera'] and s['cameras']['inspection']==C['inspection']
 assert all(x['disagree']==0 for x in s['gpuInitialCPUComparison'])
 assert all(x['byteLength']==0 for x in s['cpuAfterRetire'])
 if key!='state':assert s['lastFrame']['retired'] and all(i['byteLength']==0 for i in s['lastFrame']['cpu'])
S=R['inspectionRestoredState'];hist=S['gpuHistory'];states={}
assert len(hist)>=11 # one initial previewFrame + ten capture/lens frames
for h in hist:
 mode=h['mode'];q=h['buffers'];assert mode in ('stock','candidate') and len(q)>=4
 assert all(b['bytesDisagreeWithExpected']==b['changedOutsideTargetRanges']==0 for b in q)
 hs={b['name']:b['sha256'] for b in q}
 if mode in states:assert hs==states[mode],mode
 else:states[mode]=hs
 if mode=='stock':assert all(b['changedVsInitialGPU']==0 for b in q)
 else:assert sum(b['changedVsInitialGPU'] for b in q)>0
assert len(states)==2 and states['stock']!=states['candidate']
rows=[]
for prefix,kind in [('', 'source'),('inspection-', 'inspection')]:
 A={m:np.asarray(Image.open(P/(prefix+m+'-native-shader.png')).convert('RGB')) for m in ['stock','stock-repeat','candidate','candidate-repeat','stock-restored']}
 assert all(x.shape==(600,960,3) for x in A.values())
 assert np.array_equal(A['stock'],A['stock-repeat']) and np.array_equal(A['candidate'],A['candidate-repeat']) and np.array_equal(A['stock'],A['stock-restored'])
 diff=np.abs(A['stock'].astype(int)-A['candidate'].astype(int)).max(2)
 rows.append({'camera':kind,'anyRGBChangedPixels':int(np.count_nonzero(diff)),'strongRGB8ChangedPixels':int((diff>=8).sum()),'stockAndRestoredRGBExact':True,'candidateRepeatRGBExact':True,'stockRepeatRGBExact':True})
Q={'currentSourcePin':C['currentSourcePin'],'actualSoftwareWebGPU':True,'sourceOwners':C['previewOwners'],'trueNativeSourceCells':C['previewCells'],'changedNativeSourceCells':C['previewTargetCells'],'compiledTrackedModules':C['compiledTrackedModules'],'actualGPUReadbackFrames':len(hist),'actualGPUAllModeRepeatHashesExact':True,'actualGPUAllModesExpectedMismatchBytes':0,'actualGPUAllModesOutsideSlotBytes':0,'initialNativeCPUToGPUUploadExact':True,'stockRestoreGPUBytesExact':True,'actualFrames':rows,'scope':'Independent raw captured PNG pixel equality and actual GPU backend readback SHA comparison across repeated candidate and stock/restore frames; not an image-space independent owner mask, full gameplay, or hardware performance proof.'}
(P/'independent-gpu-readback-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print(json.dumps(Q,indent=2))
