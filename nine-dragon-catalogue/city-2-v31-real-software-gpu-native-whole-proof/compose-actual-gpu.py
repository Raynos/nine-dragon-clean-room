"""Label matched actual native GPU renders and audit reversible pixel + GPU byte state."""
from pathlib import Path
import sys,json,hashlib,collections
from PIL import Image,ImageDraw,ImageFont
import numpy as np
P=Path(sys.argv[1]);scope=sys.argv[2] if len(sys.argv)>2 else 'subset'
files=['stock-native-shader.png','stock-repeat-native-shader.png','candidate-native-shader.png','candidate-repeat-native-shader.png','stock-restored-native-shader.png']
imgs=[Image.open(P/f).convert('RGB') for f in files];A,R,B,C,Z=[np.asarray(x).astype(np.int16) for x in imgs]
def changed(a,b):return int(np.any(a!=b,axis=2).sum())
d=np.abs(A-B).max(axis=2);assert changed(A,R)==changed(B,C)==changed(A,Z)==0
assert d.max()>=8 and int((d>=8).sum())>0
r=json.load(open(P/'shader-capture-receipt.json'));assert r['status']=='rendered';s=r['restoredState']
assert s['backend']=='WebGPU' and s['wholeTickReturned'] and s['batchIsBatchedMesh']
gpu=s.get('gpuHistory',[]);assert gpu
first=s['gpuInitialCPUComparison'];assert all(v['disagree']==0 for v in first)
assert all(all(x['bytesDisagreeWithExpected']==0 and x['changedOutsideTargetRanges']==0 for x in f['buffers']) for f in gpu)
base={x['name']:x['sha256'] for x in first};final={x['name']:x['sha256'] for x in gpu[-1]['buffers']};assert base==final
cgpu=next(f for f in gpu if f['mode']=='candidate');assert sum(x['changedVsInitialGPU'] for x in cgpu['buffers'])>0
receipt={'scope':scope,'width':A.shape[1],'height':A.shape[0],'pixels':int(d.size),'stockRepeatChanged':changed(A,R),'candidateRepeatChanged':changed(B,C),'restoredStockChanged':changed(A,Z),'candidateChanged':int((d>0).sum()),'candidateRGBAtLeast8':int((d>=8).sum()),'nativeWholeGPUBufferBytes':sum(x['bytes'] for x in first),'actualCPUBytesRetired':sum(x['byteLength'] for x in s['cpuBeforeRetire']),'gpuInitialBytesDisagreeWithCPU':sum(x['disagree'] for x in first),'candidateGPUChangedBytes':sum(x['changedVsInitialGPU'] for x in cgpu['buffers']),'candidateGPUBytesOutsideTargetSlots':sum(x['changedOutsideTargetRanges'] for x in cgpu['buffers']),'candidateGPUBytesDisagreeWithIndependentExpected':sum(x['bytesDisagreeWithExpected'] for x in cgpu['buffers']),'restoredActualGPUHashesIdenticalToInitial':base==final,'actualNativeGPUFrames':len(gpu),'sourceCells':len(s['cells']),'actualChangedSourceSlots':list(next(f for f in s['returns'] if f['mode']=='candidate')['rewrites']),'nativeSource':'Actual current Three WebGPU Whole/Joined BatchedMesh + cityWalls core shader, actual stock/opt-in source meshes, software GPU. Full-frustum source-only snapshot or four-cell native subset; no gameplay or live district dressing.'}
(P/'pixel-and-gpu-validation.json').write_text(json.dumps(receipt,indent=2)+'\n')
# Keep actual pixels. Zoom all visible changed bounds with margins; original comparisons are resized to board presentation only.
yy,xx=np.where(d>=8);H,W=d.shape
x0=max(0,int(xx.min())-10);x1=min(W,int(xx.max())+11);y0=max(0,int(yy.min())-12);y1=min(H,int(yy.max())+13)
# For a thin bridge more than half frame wide: crop height never less than ~65px for visible bearings.
if y1-y0<70:
 c=(y0+y1)//2;y0=max(0,c-35);y1=min(H,y0+70)
box=(x0,y0,x1,y1);rscale=min(2.6,920/(x1-x0),260/(y1-y0));cw=1940;pad=24;ww=930;hh=round(ww*H/W)
canvas=Image.new('RGB',(cw,106+hh+42+260+92),(18,25,32));draw=ImageDraw.Draw(canvas)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda sz,b=False:ImageFont.truetype(bold if b else font,sz)
title='NINE DRAGON — EXISTING HARBOUR WEST SPAN' if scope=='full-frustum' else 'NINE DRAGON — EXISTING BRIDGE / NATIVE GPU SUBSET'
draw.text((pad,17),title,font=F(34,True),fill='#e7f1ef');draw.text((pad,60),'ACTUAL THREE WEBGPU / NATIVE WHOLE BATCHED MESH · 31efbef · same source eye / simplified matched lighting',font=F(19),fill='#a7c8d2')
for i,(img,label) in enumerate([(imgs[0],'01 STOCK SOURCE'),(imgs[2],'02 OPT-IN SOURCE-FIT CANDIDATE')]):
 x=pad+i*(ww+32);y=106;draw.text((x,y-4),label,font=F(23,True),fill='#edf1ee')
 y+=28;canvas.paste(img.resize((ww,hh),Image.Resampling.LANCZOS),(x,y))
 draw.rectangle((x+x0*ww/W,y+y0*hh/H,x+x1*ww/W,y+y1*hh/H),outline='#f2c06b',width=3)
 crop=img.crop(box);crop=crop.resize((round(crop.width*rscale),round(crop.height*rscale)),Image.Resampling.LANCZOS)
 rowy=y+hh+24;draw.text((x,rowy-22),'MATCHED SOURCE DETAIL',font=F(16,True),fill='#c2dadd');cx=x+(ww-crop.width)//2;cy=rowy+(250-crop.height)//2
 canvas.paste(crop,(cx,cy));draw.rectangle((cx,cy,cx+crop.width-1,cy+crop.height-1),outline='#5b7888',width=2)
foot=canvas.height-64;draw.text((pad,foot),f"{receipt['candidateChanged']:,} actual changed pixels · 0 restored-stock pixel differences · 0 GPU bytes changed outside target slot ranges",font=F(23,True),fill='#e5f2e9')
draw.text((pad,foot+34),'Actual source geometry and shader core; no dynamic district dressing, actors, weather, full game or hardware performance claim.',font=F(18),fill='#e8be80')
canvas.save(P/'matched-native-whole-gpu.jpg',quality=95,optimize=True,subsampling=0)
print(json.dumps(receipt,indent=2))
