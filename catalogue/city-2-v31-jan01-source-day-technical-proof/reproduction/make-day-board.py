#!/usr/bin/env python3
"""Compose only actual native CDP screenshot pixels, no synthetic backdrop."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,sys
p=Path(sys.argv[1]);out=Path(sys.argv[2]);baseline=sys.argv[3];candidate=sys.argv[4];title=sys.argv[5];scope=sys.argv[6]
receipt=json.load(open(p/'shader-capture-receipt.json'))
a=Image.open(p/(baseline+'.png')).convert('RGB');b=Image.open(p/(candidate+'.png')).convert('RGB')
assert a.size==b.size
for stem in (baseline,candidate):
 f=p/(stem+'.png'); rec=next(x for x in receipt['images'] if x['name']==f.name);assert hashlib.sha256(f.read_bytes()).hexdigest()==rec['sha256']
aa=np.asarray(a,dtype=np.int16);bb=np.asarray(b,dtype=np.int16);d=np.max(np.abs(aa-bb),axis=2)
stats={'actualRawPixelDimensions':list(a.size),'baseline':baseline,'candidate':candidate,'anyPixels':int(np.count_nonzero(d)),'significantRGB8':int(np.count_nonzero(d>=8)),'peakRGB':int(d.max()),'scope':scope,'postprocess':'source Day actual light; stock exposure held and grain phase fixed (when matched); native source temporal/FXAA remains. Image difference not independent geometry-mask proof.'}
# One board preserves actual native image resolution, labels above/below. No artificial upscaling.
w,h=a.size;gap=20;header=150;footer=105;bg=(18,24,31);board=Image.new('RGB',(w*2+gap*3,h+header+footer),bg)
d0=ImageDraw.Draw(board)
font_path='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda n:ImageFont.truetype(font_path,n);B=lambda n:ImageFont.truetype(bold,n)
d0.text((gap,18),title,font=B(30),fill=(237,238,231));d0.text((gap,63),'CURRENT AUTHORED CAMERA · ACTUAL NATIVE WEBGPU · SOURCE DAY LIGHTING',font=B(16),fill=(135,185,210))
d0.text((gap,90),scope,font=F(15),fill=(205,214,218))
d0.text((gap,120),'01 | ORIGINAL STOCK SOURCE',font=B(17),fill=(229,234,228))
d0.text((w+gap*2,120),'02 | SOURCE MATERIAL CANDIDATE',font=B(17),fill=(229,234,228))
board.paste(a,(gap,header));board.paste(b,(w+gap*2,header))
d0.text((gap,header+h+13),'Same original source geometry / camera / material phase · actual source Day and packed city lighting',font=F(17),fill=(221,227,232))
d0.text((gap,header+h+41),f'{w}×{h} actual native captures. No live district dressing, full gameplay or integration claim.',font=F(15),fill=(159,179,197))
d0.text((gap,header+h+67),'Source-Day image comparisons are separate from strict material guard evidence.',font=F(15),fill=(159,179,197))
board.save(out,quality=94,subsampling=0)
json.dump(stats,open(out.with_suffix('.json'),'w'),indent=2)
# Record actual control image stats and exact geometry bytes. No threshold waiver.
control={}
for tag in ['initial-ready','stock-b','noop','retaining-noop','restored','candidate-b']:
 f=p/(tag+'.png')
 if not f.exists():continue
 ref=b if tag=='candidate-b' else a
 delta=np.max(np.abs(np.asarray(Image.open(f).convert('RGB'),np.int16)-np.asarray(ref,dtype=np.int16)),axis=2)
 control[tag]={'changed':int(np.count_nonzero(delta)),'significant8':int(np.count_nonzero(delta>=8)),'peak':int(delta.max())}
stats['actualImageControls']=control
json.dump(stats,open(out.with_suffix('.json'),'w'),indent=2)
