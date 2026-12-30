"""Matched side-by-side comparison. The same mild edge-preserving noise filter on both CPU renders."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
work=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(exist_ok=True)
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
spec={
'wheel':('FORGED WHEEL RIMS / PIER STRUCTURE','31.8 m rotating wheels · segmented web cheeks, stepped hubs and concrete relief'),
'walk':('MAIN WALKWAY / PLATED PIERS','30.5 m deck · existing arm gaps and rails retained, channels and edge bands added'),
'pump':('INDUSTRIAL PUMP ROW','Six source-mounted green motor casings · cooling fins, flanges and brass plate'),
'gantry':('UPPER GANTRY','28.4 m underframe · triangulated underside within native clearance')
}
# Small-radius deterministic bilateral filter; does not swap or create pixels/features.
def clean(im):
 a=np.asarray(im.convert('RGB'),dtype=np.float32)/255
 H,W=a.shape[:2];r=2;p=np.pad(a,((r,r),(r,r),(0,0)),mode='edge')
 acc=np.zeros_like(a);den=np.zeros((H,W,1),dtype=np.float32)
 for dy in range(-r,r+1):
  for dx in range(-r,r+1):
   b=p[r+dy:r+dy+H,r+dx:r+dx+W]
   w=np.exp(-((a-b)**2).sum(axis=2,keepdims=True)/(2*.11**2)-(dx*dx+dy*dy)/(2*1.15**2))
   acc+=w*b;den+=w
 x=.28*a+.72*acc/den
 return Image.fromarray(np.uint8(np.clip(x,0,1)*255+.5))
for i,key in enumerate(spec):
 files=[work/(v+'-'+key+'.png') for v in ('stock','candidate')]
 if not all(f.is_file() for f in files):continue
 title,caption=spec[key]
 dst=Image.new('RGB',(2000,792),(18,24,31));draw=ImageDraw.Draw(dst)
 draw.text((26,18),"FIRST STATION  /  "+title,font=font(34),fill=(237,242,245))
 draw.text((26,66),"Nine Dragon City 2  •  Matched native hall geometry, inspection lighting/material approximation, not gameplay",font=font(22),fill=(175,188,198))
 for j,(v,fp) in enumerate(zip(('ORIGINAL','CANDIDATE'),files)):
  x=16+j*996
  draw.text((x+4,102),v,font=font(24),fill=(223,228,233) if j==0 else (232,193,116))
  a=clean(Image.open(fp));a=a.resize((980,613),Image.Resampling.LANCZOS);dst.paste(a,(x,136))
 draw.text((26,755),caption,font=font(24),fill=(237,242,245))
 dst.save(out/(f'{i+1:02d}-{key}.jpg'),quality=93,subsampling=0)
