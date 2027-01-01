"""Matched isolated native 150-box source group, original geometry layout."""
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
import json,sys
P,W=map(Path,sys.argv[1:3])
C=Image.new('RGB',(2100,1350),(17,24,36));D=ImageDraw.Draw(C)
big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',40)
mid=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',28)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
D.text((32,22),'GROUP 2634  /  EXISTING HOUSING BANK',font=big,fill=(238,210,154))
D.text((32,78),'81 fitted source parts · 69 original held parts · 150 exact native boxes · 5 actual relief profiles',font=mid,fill=(218,227,235))
D.text((32,117),'ISOLATED CPU SOURCE MODEL REVIEW · re-aimed recorded camera eye · surrounding city omitted · NOT GAMEPLAY',font=small,fill=(201,176,125))
r=json.load(open(P/'isolated-2634-receipt.json'))
for i,arm in enumerate(['stock','trial']):
 x=32+i*1025
 D.text((x,167),('01  STOCK NATIVE SOURCE' if i==0 else '02  FITTED SOURCE CANDIDATE'),font=mid,fill=(234,219,179))
 im=Image.open(W/f'isolated-2634-{arm}.png');main=im.crop((100,0,620,900)).resize((520,900),Image.Resampling.LANCZOS)
 C.paste(main,(x,210))
 # Zoom only the native upper floors; exact same crop on both arms.
 crop=im.crop((155,36,567,320));crop=crop.resize((450,310),Image.Resampling.LANCZOS)
 D.text((x+535,224),'UPPER HOUSING RELIEF',font=small,fill=(210,225,232));C.paste(crop,(x+535,267))
 crop2=im.crop((152,650,570,842)).resize((450,207),Image.Resampling.LANCZOS)
 D.text((x+535,628),'LOWER CAST + SLAB EDGE',font=small,fill=(210,225,232));C.paste(crop2,(x+535,675))
 D.text((x+535,950),'Stock windows, floor heights',font=small,fill=(202,224,226))
 D.text((x+535,985),'and roof corners preserved',font=small,fill=(202,224,226))
D.text((32,1140),f"{r['changedPixels']:,} RGB pixels changed ≥8/255  |  {r['geometryPixels']:,} actual inward geometry samples  |  {r['protectedPixelCount']:,} protected source samples exact",font=mid,fill=(202,224,226))
D.text((32,1200),'Source-material/window proxy only; no district dressing or engine render. Original stock volume, protected fixtures, household IDs and collision untouched.',font=small,fill=(225,181,125))
D.text((32,1245),'Pinned current game source 1b237f6  •  Group 2634 city bank, not a new building.',font=small,fill=(225,181,125))
C.save(P/'03-whole-existing-bank-2634-isolated.jpg',quality=93,optimize=True)
