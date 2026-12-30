"""Label unchanged matched CPU-rendered images. No retouching of scene content."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
work,out=map(Path,sys.argv[1:3]);out.mkdir(exist_ok=True)
normal='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda n,b=False:ImageFont.truetype(bold if b else normal,n)
mode=sys.argv[3] if len(sys.argv)>3 else 'pair'
a=Image.open(work/'stock.png').convert('RGB');b=Image.open(work/'trial.png').convert('RGB');assert a.size==b.size==(1100,1420)
if mode=='planes':
 c=Image.open(work/'planes.png').convert('RGB');assert c.size==a.size
 images=[a,b,c];titles=['01 / Existing native packed far','02 / Full fitted model candidate','03 / Alternate planar far tier'];w,h=860,1110;images=[x.resize((w,h),Image.Resampling.LANCZOS) for x in images]
else:
 images=[a,b];titles=['01 / Existing native packed far','02 / Same tower + fitted architecture'];w,h=a.size
W=len(images)*w+(len(images)+1)*20;H=h+190
im=Image.new('RGB',(W,H),(21,28,33));dr=ImageDraw.Draw(im)
dr.text((20,14),'WEST MARKET / EXISTING 54.9 m HOUSING TOWER',font=F(32,True),fill=(240,239,225))
dr.text((20,58),'Current main f6f01b6 · original stable piece 21879 · actual Market eye, re-aimed 18.5° crop',font=F(19),fill=(185,197,190))
for i,(x,title) in enumerate(zip(images,titles)):
 xx=20+i*(w+20);dr.text((xx,94),title,font=F(24,True),fill=(229,231,210));im.paste(x,(xx,130))
dr.text((20,h+140),'5 distinct model families · 268 strict CPU-masked fittings · 282 actual closed views retained'+(' · alternate tier 1,588 triangles versus 7,940' if mode=='planes' else ''),font=F(20,True),fill=(237,232,218))
dr.text((20,h+170),'OFFLINE NATIVE GEOMETRY MODEL RENDER — NOT GAMEPLAY. Identical fixed camera, local stock context and nominal window/material proxy.',font=F(18),fill=(175,193,188))
im.save(out/('02-west-market-planar-tier.jpg' if mode=='planes' else '01-west-market-tower.jpg'),quality=94,optimize=True,subsampling=0)
