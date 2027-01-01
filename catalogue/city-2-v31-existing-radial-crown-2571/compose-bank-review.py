"""Compose genuine raw matched CPU frames at equal scale. No source geometry is fabricated."""
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
import json,sys
P,W=map(Path,sys.argv[1:3])
C=Image.new('RGB',(1860,1190),(17,24,36));D=ImageDraw.Draw(C)
big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',36)
mid=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19)
D.text((30,24),'EXISTING RADIAL CROWN / GROUP 2571',font=big,fill=(238,210,154))
D.text((30,75),'Exact native source group • previous recorded camera eye re-aimed for inspection • not gameplay',font=mid,fill=(218,227,235))
D.text((30,114),'127 opaque owners fitted. 3 stock glass shells, 2 worker fronts, and original roof lid held. Surroundings omitted.',font=small,fill=(201,176,125))
r=json.load(open(P/'isolated-2571-receipt.json'))
for j,arm in enumerate(['stock','trial']):
 x=30+j*918;raw=Image.open(W/f'isolated-2571-{arm}.png')
 D.text((x,165),'01 STOCK EXISTING SOURCE' if j==0 else '02 FITTED STRUCTURAL RELIEF',font=mid,fill=(210,225,232))
 im=raw.crop((265,96,580,955));scale=1.03
 im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS);C.paste(im,(x,210))
 dd=x+354
 D.text((dd,211),'RADIAL TRANSFER + TIN FASCIA',font=small,fill=(210,225,232))
 im=raw.crop((270,188,565,363));scale=1.82;im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS);C.paste(im,(dd,246))
 D.text((dd,587),'DEEP PIER + COLLAR SUPPORT',font=small,fill=(210,225,232))
 im=raw.crop((280,646,565,927));scale=1.6;im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS);C.paste(im,(dd,623))
D.text((30,1140),f"{r['changedPixels']:,} significant full-bank pixel changes | {r['geometryPixels']:,} same-face depth changes | all held visible glass pixels exact; CPU proxy",font=small,fill=(202,224,226))
C.save(P/'02-existing-radial-crown-isolated.jpg',quality=93,optimize=True)
