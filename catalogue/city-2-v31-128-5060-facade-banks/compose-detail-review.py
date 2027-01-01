"""Exact matched native source detail crops. No generative or synthetic image editing."""
from pathlib import Path
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
P,W=map(Path,sys.argv[1:3]);fontbase='/usr/share/fonts/truetype/dejavu/DejaVuSans'
big=ImageFont.truetype(fontbase+'-Bold.ttf',32);mid=ImageFont.truetype(fontbase+'.ttf',23);small=ImageFont.truetype(fontbase+'.ttf',18)
for g,title in [('128','128 EXISTING ALTITUDE BACKWALL / WINDOW GUARDS'),('5060','5060 EXISTING STACK / SUPPORT + SPANDREL RELIEF')]:
 r=json.load(open(P/f'detail-{g}-receipt.json'));assert not r['guardChanged'],r
 A,B=[Image.open(W/f'detail-{g}-{arm}.png').convert('RGB') for arm in ('stock','trial')];a,b=np.asarray(A),np.asarray(B);mask=np.any(abs(a.astype(int)-b.astype(int))>=8,2)
 # Crop to most horizontally meaningful existing source, keep full vertical native frame and actual pixels.
 cols=np.flatnonzero(mask.sum(0));cx=int((cols.min()+cols.max())/2) if len(cols) else A.width//2
 width=880;left=max(0,min(A.width-width,cx-width//2));box=(left,0,left+width,A.height)
 canv=Image.new('RGB',(1810,1180),(17,24,35));d=ImageDraw.Draw(canv)
 d.text((26,15),title,font=big,fill=(239,211,158));d.text((26,57),'Same real source eye, narrowed inspection lens; current native groups only. No gameplay.',font=mid,fill=(222,230,232))
 d.text((26,88),'OFFLINE CPU GEOMETRY + PHASE-CORRECT PAINT/EMISSION PROXY',font=small,fill=(205,178,125))
 for i,im in enumerate((A,B)):
  x=20+i*895;d.text((x,122),['01 / ORIGINAL STOCK','02 / GUARDED SOURCE-FIT CANDIDATE'][i],font=mid,fill=(220,229,233));canv.paste(im.crop(box),(x,155));d.rectangle((x,155,x+width,1155),outline=(78,87,99))
 d.text((26,1155),f"{r['changedPixels']:,} changed RGB pixels • {r['geometryPixels']:,} actual depth samples • {r['protectedPixelCount']:,} protected stock pixels exact",font=small,fill=(239,211,158))
 canv.save(P/f'04-native-detail-{g}-matched.jpg',quality=93,optimize=True)
