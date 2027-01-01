"""Combine unchanged source previews into one labeled comparison."""
from PIL import Image, ImageDraw, ImageFont
import pathlib,sys,json
p=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]); font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda n,b=False:ImageFont.truetype(bold if b else font,n)
a=Image.open(p/'stock.png').convert('RGB');b=Image.open(p/'trial.png').convert('RGB');assert a.size==b.size==(1200,800)
W=1240;H=1826
im=Image.new('RGB',(W,H),(22,30,35));d=ImageDraw.Draw(im)
d.text((20,13),'DROWNED MARKET / LOWER HOUSING ARC',font=F(29,True),fill=(241,240,228))
d.text((20,49),'Existing group 627 · native source pin 6918843 · fixed inspection camera',font=F(18),fill=(172,190,188))
d.text((20,82),'01 / Existing packed source model + static source-window context',font=F(19,True),fill=(222,226,219));im.paste(a,(20,110))
d.text((20,927),'02 / Same source geometry + five proposed architectural relief systems',font=F(19,True),fill=(235,231,206));im.paste(b,(20,955))
d.text((20,1766),'561 independently fitted modules / 74 existing blocks / 1,948 source openings reviewed.',font=F(18,True),fill=(238,233,220))
d.text((20,1796),'Offline source-model reconstruction, not gameplay. Same camera/light/material approximation.',font=F(16),fill=(176,195,194))
im.save(out,quality=93,optimize=True,subsampling=0)
