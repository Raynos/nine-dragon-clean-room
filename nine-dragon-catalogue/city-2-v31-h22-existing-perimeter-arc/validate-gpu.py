import sys,json,numpy as np,hashlib,re,gzip
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import uniform_filter
from pathlib import Path
p=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent;r=json.load(open(p/'shader-capture-receipt.json')) if (p/'shader-capture-receipt.json').exists() else json.load(gzip.open(p/'shader-capture-receipt.json.gz'));assert r['status']=='rendered';assert not r.get('events') and not r['state'].get('errors');assert all(hashlib.sha256((p/x['name']).read_bytes()).hexdigest()==x['sha256'] for x in r['images'])
data=json.load(open(p/'whole-preview-data-receipt.json'));data.setdefault('cameras',[data.get('camera')]);assert r['state']['backend']=='WebGPU'
assert r['state']['rendererSamples']==4
assert any(x.get('count')==4 for x in r['state']['actualRenderPipelines'])
tags=['original-shader','phase-stock','phase-stock-repeat','phase-candidate-no-depth','phase-candidate','phase-candidate-repeat','phase-stock-restored']; cases=[]
for k,cam in enumerate(data['cameras']):
 if not (p/f'{k}-phase-stock-restored.png').exists():continue
 a={t:np.array(Image.open(p/f'{k}-{t}.png').convert('RGB')).astype(np.int16) for t in tags}
 delta=lambda u,v:np.max(np.abs(a[u]-a[v]),2)
 original=delta('original-shader','phase-stock')
 stockRepeat=delta('phase-stock','phase-stock-repeat');candidateRepeat=delta('phase-candidate','phase-candidate-repeat');stockRestore=delta('phase-stock','phase-stock-restored')
 repeatExact=not stockRepeat.any() and not candidateRepeat.any();restoredExact=not stockRestore.any()
 diff=delta('phase-stock','phase-candidate');depthDelta=delta('phase-candidate-no-depth','phase-candidate')
 init=r['state']['gpuInitialCPUComparison'];assert all(x['disagree']==0 for x in init)
 hist=[r[t+'-'+str(k)]['gpuHistory'][-1] for t in tags]
 assert all(not x['changedOutsideTargetRanges'] and not x['bytesDisagreeWithExpected'] for e in hist for x in e['buffers'])
 hashes=lambda e:{x['name']:x['sha256'] for x in e['buffers']}
 assert hashes(hist[0])==hashes(hist[1])==hashes(hist[2])==hashes(hist[-1]);assert hashes(hist[3])==hashes(hist[4])==hashes(hist[5]);assert hashes(hist[3])!=hashes(hist[0])
 v=dict(lens=k,scope=cam['scope'],pixels=int(diff.size),originalVsPhaseStockChangedPixels=int((original>0).sum()),originalVsPhaseStockAtLeast8=int((original>=8).sum()),originalVsPhaseStockMaxChannelDelta=int(original.max()),stockAndCandidateRepeatExact=repeatExact,restoredStockPixelExact=restoredExact,stockRepeatChangedPixels=int((stockRepeat>0).sum()),candidateRepeatChangedPixels=int((candidateRepeat>0).sum()),candidateRepeatAtLeast8=int((candidateRepeat>=8).sum()),candidateRepeatMaxChannelDelta=int(candidateRepeat.max()),stockRestoreChangedPixels=int((stockRestore>0).sum()),candidateVsStockChangedPixels=int((diff>0).sum()),candidateVsStockAtLeast8=int((diff>=8).sum()),candidateVsStockMaxChannelDelta=int(diff.max()),actualGPUBytesRetired=sum(x['bytes'] for x in init),gpuChangedBytes=sum(x['changedVsInitialGPU'] for x in hist[3]['buffers']),offTargetGPUBytes=0,actualGPUBytesDisagreeWithExpected=0,restoredGPUExact=True,actualMSAA=4,depthOnlyChangedPixels=int((depthDelta>0).sum()),depthOnlyAtLeast8=int((depthDelta>=8).sum()))
 cases.append(v)
 if not repeatExact or not restoredExact:
  v['presentationHeld']='Strict pixel repeat or restoration failed although exact GPU native-array proof passed; no result photo presented.'
  continue
 # Stock baseline must be demonstrably equivalent, or this camera is held instead of presented as enhancement.
 if original.max()>1:
  v['presentationHeld']='Optional stock normal/phase material baseline deviates from original shader; no image presented.'
  continue
 if (diff>=8).sum()<100:
  v['presentationHeld']='Actual change below H22 meaningful view threshold (100 significant pixels); no photo presented.'
  continue
 h,w=diff.shape;sz=200; density=uniform_filter((diff>=8).astype(float),size=(sz,sz))
 y,x=np.unravel_index(np.argmax(density),density.shape);left=max(0,min(w-sz,x-sz//2));top=max(0,min(h-sz,y-sz//2));box=(left,top,left+sz,top+sz)
 board=Image.new('RGB',(2*(w+18)+18,1100),(19,28,35));d=ImageDraw.Draw(board);fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans'
 f=ImageFont.truetype(fontpath+'.ttf',23);b=ImageFont.truetype(fontpath+'-Bold.ttf',31)
 title=cam['scope'].split(' ')[0].replace('zone/','').replace('-',' ').upper()
 d.text((20,13),'NINE DRAGON H22 / '+title+' — ACTUAL NATIVE WEBGPU SOURCE WALLS',font=b,fill='white')
 d.text((20,55),('Original source eye, re-aimed inspection' if 're-aimed' in cam['scope'] else 'Current verified authored source eye and aim')+' | current ring source FAR + original near context | simplified lights | NOT gameplay',font=f,fill='#b4c8d9')
 for j,(t,label) in enumerate([('phase-stock','01  EXISTING STOCK GEOMETRY'),('phase-candidate','02  EXISTING WALLS / GUARDED ARCHITECTURAL DEPTH')]):
  x=18+j*(w+18);yy=116;d.text((x,yy-30),label,font=f,fill='white')
  src=Image.open(p/f'{k}-{t}.png').convert('RGB');board.paste(src,(x,yy));d.rectangle((x+box[0],yy+box[1],x+box[2],yy+box[3]),outline='#ffdc7a',width=3)
  crop=src.crop(box).resize((335,335),Image.Resampling.NEAREST);board.paste(crop,(x,746));d.text((x+355,766),'MATCHED PIXEL CROP',font=f,fill='#ffdc7a')
  d.text((x+355,807),f"{v['candidateVsStockAtLeast8']:,} pixels changed ≥8/255",font=f,fill='white')
  d.text((x+355,847),'4× MSAA; source phase + physical-depth AO',font=f,fill='white')
  d.text((x+355,887),'Repeated frames; stock restored exactly',font=f,fill='white')
  d.text((x+355,927),'Zero off-target GPU bytes',font=f,fill='white')
 board.save(p/f'{k}-source-wall-actual-webgpu.jpg',quality=93)
 v['imageFile']=f'{k}-source-wall-actual-webgpu.jpg';v['imageSHA256']=hashlib.sha256((p/v['imageFile']).read_bytes()).hexdigest()
(p/'gpu-validation.json').write_text(json.dumps({'scope':'Actual verified current source modules, native Whole/Joined stock/candidate, GPU buffer checks, 4× hardware pipeline MSAA under software WebGPU. Current exact source eyes, current native FAR cell subset (not full game); closed-address guard CPU proof separate from pixel output.','cases':cases},indent=2)+'\n')
print(json.dumps(cases,indent=2))
