import json,numpy as np,hashlib
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
p=Path(__file__).parent
r=json.load(open(p/'shader-capture-receipt.json'));assert r['status']=='rendered'
tags=['original-shader','phase-stock','phase-stock-repeat','phase-candidate','phase-candidate-repeat','phase-stock-restored']; cases=[]
for k in range(2):
 a={t:np.array(Image.open(p/f'{k}-{t}.png').convert('RGB')).astype(np.int16) for t in tags}
 delta=lambda u,v:np.max(np.abs(a[u]-a[v]),2)
 original=delta('original-shader','phase-stock')
 assert not delta('phase-stock','phase-stock-repeat').any() and not delta('phase-stock','phase-stock-restored').any()
 repeat=delta('phase-candidate','phase-candidate-repeat')
 diff=delta('phase-stock','phase-candidate');diff2=delta('phase-stock','phase-candidate-repeat');assert diff.any()
 from scipy.ndimage import binary_dilation
 offUnion=int((repeat[~((diff>0)|(diff2>0))]>0).sum());offDilated=int((repeat[~binary_dilation(diff>0)]>0).sum());assert offUnion==0 and offDilated==0
 init=r['state']['gpuInitialCPUComparison'];assert all(x['disagree']==0 for x in init)
 hist=[r[t+'-'+str(k)]['gpuHistory'][-1] for t in tags]
 assert all(not x['changedOutsideTargetRanges'] and not x['bytesDisagreeWithExpected'] for e in hist for x in e['buffers'])
 hashes=lambda e:{x['name']:x['sha256'] for x in e['buffers']}
 assert hashes(hist[0])==hashes(hist[1])==hashes(hist[2])==hashes(hist[-1]);assert hashes(hist[3])==hashes(hist[4]);assert hashes(hist[3])!=hashes(hist[0])
 v=dict(lens=k,pixels=int(diff.size),originalVsPhaseStockChangedPixels=int((original>0).sum()),originalVsPhaseStockAtLeast8=int((original>=8).sum()),originalVsPhaseStockMaxChannelDelta=int(original.max()),stockRepeatExact=True,candidateRepeatExact=bool(not repeat.any()),candidateRepeatChangedPixels=int((repeat>0).sum()),candidateRepeatAtLeast8=int((repeat>=8).sum()),candidateRepeatMaxChannelDelta=int(repeat.max()),candidateRepeatOutsideCandidateDeltaUnionPixels=offUnion,candidateRepeatOutsideOnePixelDilationOfFirstDeltaPixels=offDilated,restoredStockPixelExact=True,candidateVsStockChangedPixels=int((diff>0).sum()),candidateVsStockAtLeast8=int((diff>=8).sum()),candidateVsStockMaxChannelDelta=int(diff.max()),actualGPUBytesRetired=sum(x['bytes'] for x in init),gpuChangedBytes=sum(x['changedVsInitialGPU'] for x in hist[3]['buffers']),offTargetGPUBytes=0,actualGPUBytesDisagreeWithExpected=0,restoredGPUExact=True)
 cases.append(v)
 # Highest changed-density square, same source pixels in both; crop is not another lens.
 from scipy.ndimage import uniform_filter
 h,w=diff.shape;sz=200; density=uniform_filter((diff>=8).astype(float),size=(sz,sz))
 y,x=np.unravel_index(np.argmax(density),density.shape);left=max(0,min(w-sz,x-sz//2));top=max(0,min(h-sz,y-sz//2));box=(left,top,left+sz,top+sz)
 board=Image.new('RGB',(2*(w+18)+18,1110),(20,29,37));d=ImageDraw.Draw(board);fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans'
 f=ImageFont.truetype(fontpath+'.ttf',23);b=ImageFont.truetype(fontpath+'-Bold.ttf',31)
 d.text((20,15),'NINE DRAGON / TEA HILL — PHASE80 NATIVE WEBGPU BACKWALLS',font=b,fill='white')
 d.text((20,55),('Exact Tea Hill source view' if k==0 else 'Exact Tea Hill source eye re-aimed at group 1443')+' | selected native FAR cells, simplified lighting | NOT gameplay',font=f,fill='#b4c8d9')
 for j,(t,title) in enumerate([('phase-stock','01  ORIGINAL STOCK / OPT-IN 3.2m BACKWALL'),('phase-candidate','02  EXACT BACKWALL / RECTILINEAR FIT')]):
  x=18+j*(w+18);yy=124;d.text((x,yy-33),title,font=f,fill='white');src=Image.open(p/f'{k}-{t}.png').convert('RGB');board.paste(src,(x,yy));d.rectangle((x+box[0],yy+box[1],x+box[2],yy+box[3]),outline='#ffdc7a',width=3)
  crop=src.crop(box).resize((335,335),Image.Resampling.NEAREST);board.paste(crop,(x,755));d.text((x+355,775),'EXACT SAME PIXEL CROP',font=f,fill='#ffdc7a')
  d.text((x+355,816),f"{v['candidateVsStockAtLeast8']:,} changed ≥8/255",font=f,fill='white');d.text((x+355,856),f"Candidate repeat: {v['candidateRepeatChangedPixels']}px differ",font=f,fill='white');d.text((x+355,896),'Stock pixel-exact restored',font=f,fill='white');d.text((x+355,936),'GPU exact; visual stability HOLD',font=f,fill='white')
 board.save(p/f'{k}-tea-backwall80-actual-webgpu.jpg',quality=94);v['imageFile']=f'{k}-tea-backwall80-actual-webgpu.jpg';v['imageSHA256']=hashlib.sha256((p/v['imageFile']).read_bytes()).hexdigest()
(p/'gpu-validation.json').write_text(json.dumps({'scope':'Actual verified current source modules, native Whole/Joined stock/candidate, GPU buffer checks; exact source lens and source-eye reaimed, native FAR cell subset (not live game). Candidate repeat pixel instability localized to altered geometry; hold promotion until diagnosed. Stock and restored pixel exact, GPU all expected byte exact. Closed address guard proof separate CPU proof; not claim pixel-bit exact all windows in actual output.','cases':cases},indent=2)+'\n')
print(json.dumps(cases,indent=2))
