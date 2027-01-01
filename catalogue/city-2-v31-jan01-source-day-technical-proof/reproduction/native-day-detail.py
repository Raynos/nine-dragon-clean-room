#!/usr/bin/env python3
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,sys
from pathlib import Path
p=Path(sys.argv[1]);out=Path(sys.argv[2]);base=sys.argv[3];cand=sys.argv[4]
a=Image.open(p/(base+'.png')).convert('RGB');b=Image.open(p/(cand+'.png')).convert('RGB')
ar=np.asarray(a,np.int16);br=np.asarray(b,np.int16);delta=np.max(np.abs(ar-br),axis=2)
# No pixel synthesis: select same 240×160 native crop by residual above source postprocess control.
r=np.zeros_like(delta);k=p/'stock-b.png'
if k.exists():r=np.max(np.abs(ar-np.asarray(Image.open(k).convert('RGB'),np.int16)),axis=2)
signal=(delta>=np.maximum(12,r+8)).astype(np.int64)
h,w=delta.shape;cw=min(w,320);ch=min(h,220);summed=np.pad(signal,((1,0),(1,0))).cumsum(0).cumsum(1);scores=summed[ch:,cw:]-summed[:-ch,cw:]-summed[ch:,:-cw]+summed[:-ch,:-cw];y,x=np.unravel_index(scores.argmax(),scores.shape);box=tuple(map(int,(x,y,x+cw,y+ch)))
aa=a.crop(box);bb=b.crop(box);gap=20;scale=2
m=Image.new('RGB',(cw*scale*2+3*gap,ch*scale+130),(18,24,31));d=ImageDraw.Draw(m);font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';f=lambda n:ImageFont.truetype(font,n);B=lambda n:ImageFont.truetype(bold,n)
d.text((gap,15),'ACTUAL SAME-PIXEL CROP | SOURCE DAY NATIVE RENDERER',font=B(22),fill=(240,242,231));d.text((gap,47),f'Identical {cw}×{ch} original source pixel crop, 2× nearest display only — no synthesized detail',font=f(16),fill=(167,193,208))
m.paste(aa.resize((cw*scale,ch*scale),Image.Resampling.NEAREST),(gap,78));m.paste(bb.resize((cw*scale,ch*scale),Image.Resampling.NEAREST),(2*gap+cw*scale,78));d.text((gap,87+ch*scale),'ORIGINAL STOCK',font=B(18),fill=(230,233,230));d.text((2*gap+cw*scale,87+ch*scale),'SOURCE MATERIAL STUDY',font=B(18),fill=(230,233,230));m.save(out,quality=94,subsampling=0)
json.dump({'nativeSize':[w,h],'crop':box,'displayScale':2,'sourceDeltaSelection':int(scores[y,x]),'scope':'Same actual native CDP pixels. Original source Day postprocess live; crop selected visually by residual above stock repeat. Not a strict guard proof or full gameplay.'},open(out.with_suffix('.json'),'w'),indent=2)
