from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import sys
P=Path(sys.argv[1]);O=Path(sys.argv[2]);a=Image.open(P/'stock.png').convert('RGB');b=Image.open(P/'trial.png').convert('RGB')
W,H=1420,1780;bg=Image.new('RGB',(W,H),(19,30,39));dr=ImageDraw.Draw(bg)
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda n,b=False:ImageFont.truetype(B if b else F,n)
dr.text((28,22),'NEW TOWER  /  RESTORING THE OMITTED STRUCTURE',font=font(40,True),fill=(239,245,246))
dr.text((28,82),'Current main 6918843 · actual source geometry · Terrace eye (re-aimed crop)',font=font(25),fill=(165,186,196))
for i,(im,head) in enumerate([(a,'01  STOCK PACKED FAR'),(b,'02  NATIVE FAR CANDIDATE')]):
 x=28+i*695;dr.text((x,137),head,font=font(28,True),fill=(239,245,246))
 # Same fixed crop and scale
 crop=im.crop((250,0,790,1015));crop.thumbnail((665,1105));bg.paste(crop,(x+(665-crop.width)//2,175))
 dr.text((x,1198),'Same crop • upper tier and mid facade',font=font(22),fill=(168,188,198))
 detail=im.crop((385,35,680,330)).resize((425,425),Image.Resampling.LANCZOS)
 bg.paste(detail,(x+115,1230))
# use footer overlay below crops, avoid content overlap
dr.rectangle((0,1667,W,H),fill=(19,30,39));dr.text((28,1685),'818 fitted segments / 223 exact source rows · 5 designs · 640 painted-mask crossings require continuity test',font=font(19),fill=(170,189,200));dr.text((28,1720),'OFFLINE NATIVE-MODEL RENDER — not gameplay. Identical CPU window-mask proxy and lights; no collision or story changes.',font=font(19,True),fill=(242,193,124))
bg.save(O/'01-new-tower-far-restoration.jpg',quality=95,subsampling=0)
