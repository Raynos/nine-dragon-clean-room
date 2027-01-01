"""Combine actual source-group-only native CPU captures at the same scale per stock/trial pair."""
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
import json,sys
P,W=map(Path,sys.argv[1:3])
C=Image.new('RGB',(2100,1230),(17,24,36));D=ImageDraw.Draw(C)
big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',39)
mid=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',26)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
D.text((32,24),'EXISTING ARCADE + CROWN  /  259 FIT SOURCE FRAGMENTS',font=big,fill=(238,210,154))
D.text((32,80),'Actual native group-only geometry • source positions and original archive camera eye preserved • not gameplay',font=mid,fill=(218,227,235))
D.text((32,121),'Compare original stock versus fitted relief/material. Held owners retained; surrounding city omitted for model inspection.',font=small,fill=(201,176,125))
for i,g in enumerate(['2287','2554']):
 r=json.load(open(P/f'isolated-{g}-receipt.json'))
 x=28+i*1040
 D.text((x,172),('ARCADE' if i==0 else 'CROWN')+f' BANK / GROUP {g}',font=mid,fill=(234,219,179))
 for j,arm in enumerate(['stock','trial']):
  xx=x+j*510; im=Image.open(W/f'isolated-{g}-{arm}.png'); im=im.resize((500,625),Image.Resampling.LANCZOS)
  D.text((xx,222),'01 STOCK' if j==0 else '02 FIT CANDIDATE',font=small,fill=(210,225,232));C.paste(im,(xx,255))
  # Equal scale region: use centre of native geometry (crop middle 55% height)
  raw=Image.open(W/f'isolated-{g}-{arm}.png')
  crop=raw.crop((100,280,700,700));crop=crop.resize((500,350),Image.Resampling.LANCZOS)
  D.text((xx,897),'SAME SOURCE CAMERA DETAIL CROP',font=small,fill=(210,225,232))
  # Detail panel fits remaining canvas 500x250, downscale then paste
  crop.thumbnail((500,220),Image.Resampling.LANCZOS)
  C.paste(crop,(xx+(500-crop.width)//2,932))
 D.text((x,1170),f"{r['changedPixels']:,} full-bank pixels changed | "+(f"{r['protectedPixelCount']:,} protected samples exact" if r['protectedPixelCount'] else "opaque targets; no pane guards"),font=small,fill=(202,224,226))
C.save(P/'03-existing-arcade-crown-isolated.jpg',quality=93,optimize=True)
