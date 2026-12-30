from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import sys,json
P=Path(sys.argv[1]);O=Path(sys.argv[2]);a=Image.open(P/'route-stock.png').convert('RGB');b=Image.open(P/'route-trial.png').convert('RGB')
data=json.load(open(O/'route-visibility.json'));r=next(x for x in data['results'] if x['id']=='zone/hanging-village'); 
W,H=1520,1210;bg=Image.new('RGB',(W,H),(19,30,39));dr=ImageDraw.Draw(bg)
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda n,b=False:ImageFont.truetype(B if b else F,n)
dr.text((30,20),'HANGING VILLAGE  /  NEW TOWER ACROSS THE CITY',font=font(39,True),fill=(239,245,246))
dr.text((30,76),'Main f6f01b6 · Current authored route camera, no re-aim · Matched stock palette proxy',font=font(25),fill=(165,186,196))
for i,(im,head) in enumerate([(a,'01  STOCK NATIVE COARSE CELLS'),(b,'02  STRICT FAR CANDIDATE')]):
 x=30+i*745;dr.text((x,130),head,font=font(25,True),fill=(239,245,246))
 full=im.resize((715,447),Image.Resampling.LANCZOS);bg.paste(full,(x,170))
 # Exact source coordinate crop, same image and pixel bounds both arms.
 scale=715/1280;box=(230,0,485,372)
 dr.rectangle(tuple(int(v*scale + (x if j%2==0 else 170)) for j,v in enumerate(box)),outline=(255,198,111),width=2)
 dr.text((x,636),'Same tower crop · source geometry evidence',font=font(24),fill=(168,188,198))
 detail=im.crop(box).resize((330,481),Image.Resampling.LANCZOS);bg.paste(detail,(x+192,675))
dr.rectangle((0,1163,W,1210),fill=(19,30,39));dr.text((30,1173),f'{r["visibleSegments"]} strict segments with positive coarse first-hit ray(s) · OFFLINE GEOMETRY QA only, not live dressed gameplay.',font=font(20,True),fill=(242,193,124))
bg.save(O/'02-new-tower-hanging-route.jpg',quality=95,subsampling=0)
