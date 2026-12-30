from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
p=Path(sys.argv[1]);dst=Path(sys.argv[2])
W,H=1800,670;im=Image.new('RGB',(W,H),(14,22,28));d=ImageDraw.Draw(im)
f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';b='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda size,heavy=False:ImageFont.truetype(b if heavy else f,size)
d.text((36,18),'STATION ROAD TO NEW TOWER',font=font(33,True),fill=(239,245,246))
d.text((36,58),'Existing 28.225 m straight bridge — native packed geometry review · NOT GAMEPLAY',font=font(20),fill=(158,183,195))
for i,(name,label,sub) in enumerate([('01-bridge-stock.png','01  ORIGINAL FAR BOX','Opaque 5 m-deep source body · main row 237776'),('01-bridge-backed.png','02  SOLID-BACKED RELIEF','Source truss rhythm + visible soffit bands · no new opening')]):
 a=Image.open(p/name).convert('RGB');a.thumbnail((866,506),Image.Resampling.LANCZOS);x=35+i*883;y=95
 im.paste(a,(x,y));d.text((x,y+508),label,font=font(22,True),fill=(239,245,246))
 d.text((x,y+535),sub,font=font(16),fill=(160,183,195))
im.save(dst,quality=94,subsampling=0)
