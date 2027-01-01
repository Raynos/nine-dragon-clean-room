"""Matched exact GLB detail render board; no fabricated material or geometry."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,sys
P,W=map(Path,sys.argv[1:3]);rows=json.load(open(P/'representatives.json'));font='/usr/share/fonts/truetype/dejavu/DejaVuSans'
big=ImageFont.truetype(font+'-Bold.ttf',36);mid=ImageFont.truetype(font+'-Bold.ttf',24);small=ImageFont.truetype(font+'.ttf',20)
for j in range((len(rows)+2)//3):
 subset=sorted(enumerate(rows),key=lambda r:r[1]['design'])[j*3:(j+1)*3]
 C=Image.new('RGB',(1540,1525),(17,24,33));d=ImageDraw.Draw(C)
 d.text((28,20),f'ACTUAL FITTED FACADE RELIEF / MODEL DETAIL 0{j+1}',font=big,fill=(241,214,155))
 d.text((28,67),'Matching orthographic source pocket center, stock geometry and candidate display; no image synthesis.',font=small,fill=(221,231,236))
 d.text((28,103),'CURRENT NATIVE PLANE',font=mid,fill=(193,216,230));d.text((778,103),'FITTED GEOMETRIC RELIEF',font=mid,fill=(241,214,155))
 for k,(i,r) in enumerate(subset):
  y=145+k*438;s=r['source'];d.text((28,y),r['design'][3:].replace('-',' ').title(),font=mid,fill=(229,236,239))
  d.text((28,y+33),f"Source piece {s['piece']} • 12 → {r['triangles']} complete-owner triangles • guarded existing window identity",font=small,fill=(187,209,223))
  for x,stage in ((28,'stock'),(778,'candidate')):
   im=Image.open(W/f'model-detail-{i}-{stage}.png').convert('RGB');im.thumbnail((720,369),Image.Resampling.LANCZOS);C.paste(im,(x+(720-im.width)//2,y+63))
 d.text((28,1470),'Same real GLB data + CPU orthographic material proxy; close inspection, not gameplay.',font=small,fill=(224,186,119))
 C.save(P/f'05-existing-pocket-details-0{j+1}.jpg',quality=93,optimize=True)
