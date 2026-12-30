"""Label the native model library view; explicitly not a game location."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
src,dst=map(Path,sys.argv[1:3]);pic=Image.open(src).convert('RGB')
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
im=Image.new('RGB',(1480,812),(22,28,33));d=ImageDraw.Draw(im)
d.text((26,16),'NEW TOWER / FIVE ROOFTOP MODEL DESIGNS',font=font(31),fill=(240,244,246))
d.text((26,58),'Offline imported GLB model library · actual geometry · not gameplay',font=font(20),fill=(185,198,210))
im.paste(pic,(0,96))
for x,title in [(223,'Elevated tank'),(411,'Twin station'),(655,'Tin-roof hut'),(951,'Stacked home'),(1275,'Hipped pavilion')]:
 d.text((x,781),title,anchor='mm',font=font(19),fill=(236,241,244))
im.save(dst,quality=92)
