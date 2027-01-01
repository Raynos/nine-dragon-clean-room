"""Compose camera-matched isolated model photographs from CPU source projection crops. No new geometry or scene content."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,sys
P,W=map(Path,sys.argv[1:3]);im=Image.new('RGB',(2160,1480),(15,22,32));d=ImageDraw.Draw(im)
fn='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';fb='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
title=ImageFont.truetype(fb,40);subtitle=ImageFont.truetype(fn,24);font=ImageFont.truetype(fb,25);small=ImageFont.truetype(fn,19)
d.text((32,22),'FOUR EXISTING HOUSING SHELLS + TRANSFER FOUNDATIONS',font=title,fill=(238,208,146))
d.text((34,78),'Actual native source groups isolated; original archived flight eyes re-aimed for model inspection.',font=subtitle,fill=(221,230,239))
d.text((34,110),'CPU native mesh + source material proxy · Same camera A/B · NOT GAMEPLAY',font=small,fill=(215,180,122))
names=[('2643','SOUTH BANK · 38.2 m housing'),('2674','TALL EAST WARD · 55.6 m housing'),('2692','HIGH WEST WARD · 33.5 m housing'),('2682','NORTH-EAST BANK · 38.2 m housing')]
for i,(g,n) in enumerate(names):
 x=24+(i%2)*1070;y=150+(i//2)*655
 d.rounded_rectangle((x,y,x+1040,y+630),radius=14,fill=(26,36,49),outline=(67,87,104),width=1)
 d.text((x+18,y+14),g+'  /  '+n,font=font,fill=(228,233,238))
 for j,arm in enumerate(('stock','candidate')):
  x0=x+14+j*515;d.text((x0+14,y+56),('STOCK NATIVE','FITTED EXISTING SOURCE')[j],font=small,fill=(231,233,235))
  a=Image.open(W/f'crop-{g}-{arm}.jpg');a.thumbnail((505,485),Image.Resampling.LANCZOS)
  im.paste(a,(x0+(505-a.width)//2,y+87+(485-a.height)//2))
 r=json.load(open(P/f'{g}-receipt.json'))
 d.text((x+18,y+589),f"{r['fullFrameSignificantChangePixels']:,} substantial RGB changes  |  {r['recessGeomPixels']:,} actual relief hits  |  {r['exactGuardScreenPixels']:,} guarded exact",font=small,fill=(195,214,229))
d.text((35,1450),'No new buildings. Original window/balcony identities, roof/top, lower collision and current near-state retained.',font=small,fill=(195,214,229))
im.save(P/'03-four-existing-native-shells.jpg',quality=90,optimize=True)
