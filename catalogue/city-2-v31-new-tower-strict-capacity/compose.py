from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import sys
P=Path(sys.argv[1]);O=Path(sys.argv[2]);a=Image.open(P/'stock.png').convert('RGB');b=Image.open(P/'trial.png').convert('RGB')
W,H=1420,1700;bg=Image.new('RGB',(W,H),(19,30,39));dr=ImageDraw.Draw(bg)
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda n,b=False:ImageFont.truetype(B if b else F,n)
dr.text((28,20),'NEW TOWER  /  STRICT FAR CAPACITY PILOT',font=font(43,True),fill=(239,245,246))
dr.text((28,82),'Main f6f01b6 · Existing tower geometry · Matched Terrace eye, re-aimed at tower',font=font(26),fill=(165,186,196))
for i,(im,head) in enumerate([(a,'01  STOCK PACKED FAR'),(b,'02  STRICT FAR CANDIDATE')]):
 x=28+i*695;dr.text((x,137),head,font=font(28,True),fill=(239,245,246))
 crop=im.crop((315,0,735,1015));crop.thumbnail((665,995));bg.paste(crop,(x+(665-crop.width)//2,175))
 dr.text((x,1200),'Matched lower tier crop',font=font(23,True),fill=(168,188,198))
 detail=im.crop((325,750,740,970)).resize((640,340),Image.Resampling.LANCZOS)
 bg.paste(detail,(x+12,1240))
dr.text((28,1600),'178 strict source-mounted segments · 17 cells · 2,970 desktop / 1,780 phone triangles · 640 conditional held',font=font(22),fill=(170,189,200))
dr.text((28,1640),'OFFLINE GEOMETRY QA, NOT GAMEPLAY. Same camera, stock window-mask proxy and lights; no collision changes.',font=font(21,True),fill=(242,193,124))
bg.save(O/'01-new-tower-strict-capacity.jpg',quality=95,subsampling=0)
