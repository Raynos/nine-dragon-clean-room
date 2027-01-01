"""Compare two actual current native existing city banks isolated at original source positions."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,sys,numpy as np
P,W=map(Path,sys.argv[1:3])
C=Image.new('RGB',(2200,1480),(17,24,35));D=ImageDraw.Draw(C)
big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',40)
mid=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',28)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',21)
D.text((32,20),'EXISTING BACKWALL + TERRACE BANKS  /  GROUPS 5050 + 2641',font=big,fill=(238,210,154))
D.text((32,82),'194 exact mapped existing parts • 541 other source rows held • 5 distinct fitted geometry families',font=mid,fill=(218,227,235))
D.text((32,124),'ISOLATED SOURCE CPU GEOMETRY • same recorded camera eye, re-aimed • surrounding city omitted • NOT GAMEPLAY',font=small,fill=(201,176,125))
for i,g in enumerate(['5050','2641']):
 x=30+i*1100; r=json.load(open(P/f'isolated-{g}-receipt.json'))
 D.text((x,176),('TALL EXISTING OPEN-FRAME BANK 5050' if i==0 else 'EXISTING TERRACE STACK 2641'),font=mid,fill=(231,219,176))
 for j,arm in enumerate(['stock','trial']):
  xx=x+j*535; im=Image.open(W/f'isolated-{g}-{arm}.png')
  D.text((xx,222),'01 STOCK NATIVE' if j==0 else '02 FIT CANDIDATE',font=small,fill=(210,225,232))
  # Both arms share identical crop; actual isolated geometry remains at source scale.
  if i==0:box=(215,50,505,855)
  else:box=(65,80,655,820)
  main=im.crop(box);main.thumbnail((520,780),Image.Resampling.LANCZOS)
  C.paste(main,(xx+(520-main.width)//2,255+(780-main.height)//2))
  D.text((xx,1055),'EXACT NATIVE DETAIL CROP',font=small,fill=(201,218,229))
  crop=im.crop((263,100,421,350) if i==0 else (195,190,515,530))
  crop=crop.resize((int(crop.width*1.55),int(crop.height*1.55)),Image.Resampling.LANCZOS)
  crop.thumbnail((510,280),Image.Resampling.LANCZOS)
  C.paste(crop,(xx+(520-crop.width)//2,1090))
 D.text((x,1385),f"{r['changedPixels']:,} RGB pixels changed ≥8/255 | {r['protectedPixelCount']:,} protected exact",font=small,fill=(202,224,226))
 D.text((x,1420),f"{r['geometryPixels']:,} actual inward-geometry samples",font=small,fill=(202,224,226))
C.save(P/'03-existing-5050-2641-banks-isolated.jpg',quality=93,optimize=True)
