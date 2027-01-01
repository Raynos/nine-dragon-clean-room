from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys,json
root=Path(sys.argv[1]);out=Path(sys.argv[2]);s=json.loads((root/'summary.json').read_text())
far='far' in sys.argv[3:];prefix='round-far-' if far else 'round-'
before=Image.open(root/(prefix+'stock.png')).convert('RGB');after=Image.open(root/(prefix+'trial.png')).convert('RGB')
W,H=before.size;pad=24;top=104;label=35;bottom=68
canvas=Image.new('RGB',(W*2+pad*3,top+label+H+bottom),(18,28,36));d=ImageDraw.Draw(canvas)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f=lambda n,b=False:ImageFont.truetype(bold if b else font,n)
d.text((pad,14),'NINE DRAGON CITY 2  /  ROUND TOWER – EXISTING FOUNDRY',font=f(32,True),fill=(235,232,222))
d.text((pad,57),'Source 6918843  ·  896 exact stock rows / 888 existing pieces  ·  Authored crown restored in candidate far tier',font=f(19),fill=(166,197,204))
d.text((pad,top),'01  /  STOCK PACKED-FAR GEOMETRY',font=f(22,True),fill=(228,232,230))
d.text((W+pad*2,top),'02  /  ORIGINAL ARCHITECTURE REMASTER CANDIDATE',font=f(21,True),fill=(232,198,128))
canvas.paste(before,(pad,top+label));canvas.paste(after,(W+pad*2,top+label))
d.text((pad,top+label+H+12),'OFFLINE SOURCE-GEOMETRY MODEL INSPECTION • NOT GAMEPLAY',font=f(18,True),fill=(232,198,128))
d.text((pad,top+label+H+38),('Matched Ring Street anchor review lens (~249m to tower) and local source context. Archive proxies unchanged. Not whole-city visibility.' if far else 'Matched market-anchor review lens and local city context. Archive window footprint proxies unchanged. No physics changes or live far transition proven.'),font=f(17),fill=(170,188,194))
canvas.save(out/('02-round-tower-distant.jpg' if far else '01-round-tower-comparison.jpg'),quality=90,optimize=True)
