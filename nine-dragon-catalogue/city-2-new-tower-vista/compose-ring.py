"""Side-by-side offline material study, with untouched archival reference separately labeled."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
r=Path(sys.argv[1]);ref=Path(sys.argv[2]);dest=Path(sys.argv[3])
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
im=Image.new('RGB',(1800,790),(20,27,33));d=ImageDraw.Draw(im)
d.text((24,12),'NEW TOWER  |  EXISTING BACKDROP  /  V3.1',font=font(36),fill=(245,242,236))
d.text((24,60),'Historical actual gameplay reference + new matched CPU material study on native packed ring (not gameplay)',font=font(22),fill=(174,187,199))
for i,(p,label) in enumerate([(ref,'ARCHIVED V3.1 GAME VIEW'),(r/'beyond4-stock.png','NATIVE RING / STOCK APPROX.'),(r/'beyond4-both.png','NATIVE RING / GROUPED COURSES')]):
 x=16+i*594;d.text((x,101),label,font=font(21),fill=(240,238,230))
 a=Image.open(p).convert('RGB')
 if i==0:a=a.resize((580,363),Image.Resampling.LANCZOS);im.paste(a,(x,186))
 else:
  # Same crop and scale for isolated 3D model arms, not a gameplay image manipulation.
  a=a.crop((215,0,685,470)).resize((580,580),Image.Resampling.LANCZOS);im.paste(a,(x,136))
d.text((24,738),'Existing 522 outer face rows · native geometry unaltered · three opt-in shader arms · live GPU validation still required',font=font(25),fill=(235,240,242))
im.save(dest,quality=92)
