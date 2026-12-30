"""Build one truthful matched native scene proof sheet, retaining uncropped 1100x662 source frames."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
p=Path(sys.argv[1]);out=Path(sys.argv[2]);a=Image.open(p/'quay-stock.png').convert('RGB');b=Image.open(p/'quay-trial.png').convert('RGB');assert a.size==b.size==(1100,662)
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f=lambda n:ImageFont.truetype(F,n);fb=lambda n:ImageFont.truetype(FB,n)
W=1172;H=1600;im=Image.new('RGB',(W,H),(20,29,32));d=ImageDraw.Draw(im);col=(218,232,225);secondary=(161,180,178);accent=(138,205,169)
d.text((36,25),'RIVERSIDE / QUAY REMASTER',font=fb(31),fill=col);d.text((36,65),'Current source 1ff66fe  •  54 m of existing arcade, seen across the river',font=f(18),fill=secondary)
d.text((36,104),'01  /  Stock packed geometry',font=fb(20),fill=col);im.paste(a,(36,134));d.text((36,813),'02  /  Trial · same geometry, camera and lighting',font=fb(20),fill=accent);im.paste(b,(36,843));d.text((36,1521),'5 design families  •  50 source fragments  •  30 substitutions + 20 window-safe trims',font=f(17),fill=col)
d.text((36,1551),'Matched native scene reconstruction, NOT gameplay. Original source terrain, proxy scan materials',font=f(15),fill=secondary);d.text((36,1572),'and original deterministic opening references; no live shader, lighting, actor or LOD integration.',font=f(15),fill=secondary)
im.save(out,quality=94,subsampling=0,optimize=True)
