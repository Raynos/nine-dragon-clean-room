"""Matched whole actual existing group2663 geometry from a re-aimed recorded eye; not gameplay."""
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
import json,sys
P,W=map(Path,sys.argv[1:3])
r=json.load(open(P/'isolated-2663-receipt.json'))
c=Image.new('RGB',(1660,1050),(18,25,37));d=ImageDraw.Draw(c)
font=lambda sz,b=False:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',sz)
d.text((30,21),'EXISTING STEPPED TERRACES / SOURCE GROUP 2663',font=font(35,True),fill=(239,213,159))
d.text((30,65),'44 native city pieces • five fitted architectural models • original source position retained',font=font(24),fill=(222,231,237))
d.text((30,102),'OFFLINE SOURCE-MESH CPU INSPECTION · other city geometry omitted · material/light proxy · NOT GAMEPLAY',font=font(18),fill=(220,187,132))
for j,arm in enumerate(('stock','trial')):
    x=20+j*820;im=Image.open(W/f'isolated-2663-{arm}.png')
    crop=im.crop((155,72,575,845));crop=crop.resize((420,773),Image.Resampling.LANCZOS)
    d.text((x+8,150),('01  STOCK EXISTING TERRACE BANK' if j==0 else '02  SOURCE-FIT RELIEF CANDIDATE'),font=font(24,True),fill=(218,228,235))
    c.paste(crop,(x+10,190))
    detail=im.crop((188,180,455,500)).resize((360,432),Image.Resampling.LANCZOS)
    d.text((x+445,195),'SAME-CAMERA DETAIL',font=font(19),fill=(219,227,232));c.paste(detail,(x+445,225))
    d.text((x+445,680),'Preserve all worker apertures' if j else 'Exact source facade geometry',font=font(18),fill=(219,227,232))
    d.text((x+445,709),'Core + slab edge depth' if j else 'Original coarse perimeter',font=font(18),fill=(219,227,232))
d.text((30,1004),f"{r['changedPixels']:,} changed pixels in isolated bank | {r['geometryPixels']:,} inward-recess pixels | {r['protectedPixelCount']:,} protected samples bit exact",font=font(21),fill=(218,230,235))
c.save(P/'03-whole-existing-terrace-bank-2663.jpg',quality=92,optimize=True)
