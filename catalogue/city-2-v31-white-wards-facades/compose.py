"""Label actual native model preview pairs; no concept art or live game screenshot claim."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
src,dst=map(Path,sys.argv[1:3])
F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
for name,header,sub,cam,crop in [
 ('01-ring','White Wards / Full-height ring casing','299 source wall rows checked · 295 fitted (at least one module) · 33 module fits held','Inspection eye ≈120 m from tower · far tier', (300,0,805,688)),
 ('02-skin','White Wards / Closer oblique casing','Reinforced cast jambs, jade beam courses, closed porcelain fields, fluted infill and rain chase','Inspection eye; detailed tier shown', None),
 ('03-canyon','White Wards / Distant geometry check','Actual authored Canyon camera; 1440×900 image region cropped and enlarged','Source lens, not live shaders or game capture', None),
]:
 a=src/(name+'-stock.png');b=src/(name+'-trial.png')
 if not a.exists() or not b.exists():continue
 A,B=Image.open(a).convert('RGB'),Image.open(b).convert('RGB');assert A.size==B.size
 if crop:A=A.crop(crop);B=B.crop(crop);panel=(580,792)
 else:
  ratio=A.width/A.height;panel=(770,round(770/ratio))
 w,h=panel;W=2*w+48;H=h+184
 im=Image.new('RGB',(W,H),'#141c24');d=ImageDraw.Draw(im)
 d.text((18,14),header,font=F(32),fill='#f4f8fa')
 d.text((18,58),sub,font=F(18),fill='#c3d4dc')
 d.text((18,83),'Existing native packed geometry / simplified palette and studio lighting / NOT gameplay',font=F(17),fill='#c3d4dc')
 for x,label,p in [(16,'UNMODIFIED SOURCE GEOMETRY',A),(w+32,'CANDIDATE FITTED ARCHITECTURAL KIT',B)]:
  d.text((x+2,118),label,font=F(18),fill='#93cfc9')
  im.paste(p.resize(panel,Image.Resampling.LANCZOS),(x,145))
 d.text((18,h+151),cam,font=F(17),fill='#c3d4dc')
 im.save(dst/(name+'-comparison.jpg'),quality=93,optimize=True)
