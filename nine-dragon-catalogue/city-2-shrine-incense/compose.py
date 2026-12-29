"""Matched crop of the two exported model-only renders, no generated pixels."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys
src=Path(sys.argv[1]); dst=Path(sys.argv[2])
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
im=Image.new('RGB',(1440,720),(22,28,35)); d=ImageDraw.Draw(im)
d.text((24,17),'DYERS’ HALL  |  THE FIRST RED',font=font(30),fill=(240,244,246))
d.text((24,58),'Native interaction geometry · final frame · isolated studio comparison, not gameplay',font=font(20),fill=(174,190,200))
for i, (name,title) in enumerate([('stock','STOCK  /  1,008 triangles'),('bronze','BRONZE  /  3,596 triangles')]):
    x=16+i*712; old=Image.open(src/(name+'.png')).convert('RGB'); assert old.size==(1200,750)
    crop=old.crop((176,175,1016,681)).resize((696,419),Image.Resampling.LANCZOS)
    im.paste(crop,(x,122));d.text((x+4,92),title,font=font(20),fill=(240,244,246))
d.text((24,567),'Raised petal decoration  ·  turned foot and rim  ·  ash fragments  ·  shaped candle cup',font=font(22),fill=(235,240,242))
d.text((24,610),'Nine existing shrine interactions use the same set. Flame, tips, motion and mounts unchanged.',font=font(19),fill=(174,190,200))
d.text((24,651),'Model colors and normals approximated for review; both renders use identical camera / lights.',font=font(18),fill=(174,190,200))
im.save(dst,quality=90)
