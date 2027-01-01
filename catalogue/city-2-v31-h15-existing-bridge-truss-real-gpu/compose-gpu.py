"""Compare native source subset runtime PNG frames only after verified GPU capture."""
import json,pathlib,sys,hashlib,numpy as np
from PIL import Image,ImageDraw,ImageFont
p=pathlib.Path(sys.argv[1]);rec=json.load(open(p/'shader-capture-receipt.json'));assert rec['status']=='rendered'
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';results=[]
for prefix,lens,label in [('', 'source','EXACT AUTHORED LOW BRIDGE SOURCE EYE'),('inspection-','inspection','LOW BRIDGE SOURCE EYE HELD — RAIL X-CHEVRON INSPECTION'),('kingpost-','kingpost','TEA HILL SOURCE EYE HELD — KINGPOST LATTICE INSPECTION')]:
 names={k:prefix+k+'-native-shader.png' for k in ['stock','stock-repeat','candidate','candidate-repeat','stock-restored']}
 im={k:np.asarray(Image.open(p/v).convert('RGB')) for k,v in names.items()}
 assert np.array_equal(im['stock'],im['stock-repeat']) and np.array_equal(im['candidate'],im['candidate-repeat']) and np.array_equal(im['stock'],im['stock-restored'])
 change=np.abs(im['stock'].astype(np.int16)-im['candidate'].astype(np.int16)).max(2);m=change>=8;ys,xs=np.where(m)
 H,W=change.shape
 canvas=Image.new('RGB',(2*W+72,H+200),'#141d23');d=ImageDraw.Draw(canvas);d.text((25,18),'NINE DRAGON — ACTUAL NATIVE GPU SOURCE SUBSET',font=ImageFont.truetype(B,32),fill='#f0f5f5');d.text((25,63),label,font=ImageFont.truetype(F,20),fill='#9cb7c4')
 for i,k in enumerate(['stock','candidate']):
  x=24+i*(W+24);d.text((x,108),'01  STOCK CITYWALLS' if i==0 else '02  H14 SOURCE-FITTED NATIVE GEOMETRY',font=ImageFont.truetype(B,19),fill='#e4eaf0')
  canvas.paste(Image.fromarray(im[k]),(x,143))
 box=(int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())) if len(xs) else None
 changed=int(np.count_nonzero(change));strong=int(m.sum())
 d.text((25,H+151),f'{changed:,} RGB-changed pixels · {strong:,} with ≥8/255 difference · repeats & restored stock pixel-exact',font=ImageFont.truetype(B,18),fill='#e4d1a4')
 d.text((25,H+175),'Actual software-WebGPU cityWalls + native Whole subset; simplified lights, not full-game gameplay, dressing or hardware FPS.',font=ImageFont.truetype(F,17),fill='#9cb7c4')
 fn=p/('matched-'+lens+'-native-gpu.jpg');canvas.save(fn,quality=92,subsampling=0,optimize=True)
 if lens=='source':state=rec['candidateState'];rest=rec['restoredState']
 else:state=rec[lens+'CandidateState'];rest=rec[lens+'RestoredState']
 good=state['gpuHistory'][-1];restored=rest['gpuHistory'][-1]
 assert good['mode']=='candidate' and restored['mode']=='stock'
 assert all(x['bytesDisagreeWithExpected']==x['changedOutsideTargetRanges']==0 for x in good['buffers'])
 assert all(x['changedVsInitialGPU']==x['bytesDisagreeWithExpected']==0 for x in restored['buffers'])
 results.append({'lens':lens,'changedRGBPixels':changed,'changedAtLeast8':strong,'changedRGBBBox':box,'stockRepeatExact':True,'candidateRepeatExact':True,'restoredStockExact':True,'actualCandidateGPUChangedBytes':sum(x['changedVsInitialGPU'] for x in good['buffers']),'offTargetGPUBytes':0,'actualGPUExpectedMismatchBytes':0,'restoredGPUBytesDiffer':0,'output':fn.name,'sha256':hashlib.sha256(fn.read_bytes()).hexdigest()})
(p/'pixel-and-gpu-validation.json').write_text(json.dumps({'scope':'Actual renderer PNG pixel equality, GPU buffer readback/slot range proof. Pixels are image comparisons, not independent GPU target mask or full gameplay.','results':results},indent=2)+'\n');print(json.dumps(results,indent=2))
