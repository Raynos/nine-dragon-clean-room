"""Make labeled review images from matched native-model rendering pairs."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
src=Path(sys.argv[1]);dst=Path(sys.argv[2])
font=lambda x:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',x)
for i,(name,title,desc) in enumerate([
 ('roof-overview','NEW TOWER / ROOF STRIP','Nine existing placements switched from coarse boxes to five candidate model families.'),
 ('roof-crossview','NEW TOWER / OPPOSITE APPROACH','Same native roof slab and row transforms; rounded tanks, seam-panel huts and hipped pavilion geometry.'),
 ('roof-far','NEW TOWER / DISTANCE INSPECTION','Fixed lens and light. Art-only model test; close art and city collision remain unchanged.'),
]):
 a=src/(name+'-stock.png');b=src/(name+'-candidate.png')
 if not(a.exists() and b.exists()):continue
 im=Image.new('RGB',(1820,770),(24,30,35));d=ImageDraw.Draw(im)
 d.text((30,15),title,font=font(33),fill=(240,244,245))
 d.text((30,60),'Offline native geometry render · matched inspection cameras · not live gameplay',font=font(22),fill=(172,194,211))
 for j,(p,label) in enumerate([(a,'ORIGINAL FAR-ELIGIBLE ROOF BOXES'),(b,'PROPOSED MID-DISTANCE ROOF MODELS')]):
  pic=Image.open(p).convert('RGB');pic=pic.resize((882,565),Image.Resampling.LANCZOS)
  x=18+j*902;d.text((x+3,100),label,font=font(22),fill=(225,232,237));im.paste(pic,(x,136))
 d.text((30,715),desc,font=font(22),fill=(220,227,232))
 im.save(dst/f'{i+1:02d}-{name}.jpg',quality=91)
