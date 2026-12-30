"""Matched group-only source lenses. Main panels are a clearly labeled identical source crop, full frames kept as insets."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,sys,numpy as np
P,W=map(Path,sys.argv[1:3]);g='482+473';r=json.load(open(P/f'isolated-{g}-receipt.json'));assert r['guardChanged']==0
fontbase='/usr/share/fonts/truetype/dejavu/DejaVuSans'
big=ImageFont.truetype(fontbase+'-Bold.ttf',41);mid=ImageFont.truetype(fontbase+'.ttf',26);small=ImageFont.truetype(fontbase+'.ttf',20)
stock,trial=[Image.open(W/f'isolated-{g}-{arm}.png').convert('RGB') for arm in ['stock','trial']]
A,B=np.array(stock),np.array(trial);diff=np.any(np.abs(A.astype('int16')-B.astype('int16'))>=8,2)
mask=diff # identical crop from bounding box of all >=8/255 changed pixels; preserve full-frame inset
H,W0=mask.shape;Y,X=np.where(mask);assert len(Y)
# Exact native frame crop. Crop rectangle is identical for stock and candidate; no retouch or synthetic content.
margin=24;box=(max(0,int(X.min())-margin),max(0,int(Y.min())-margin),min(W0,int(X.max())+margin+1),min(H,int(Y.max())+margin+1))
C=Image.new('RGB',(2400,1370),(17,24,35));D=ImageDraw.Draw(C)
D.text((32,22),'EXISTING HOUSING BANKS 482 + 473 / SAME SQUARE EYE',font=big,fill=(239,212,155))
D.text((32,77),'IDENTICAL DETAIL CROP / existing source bank, same-eye narrower diagnostic lens; unrelated city omitted',font=mid,fill=(220,229,235))
D.text((32,118),'OFFLINE NATIVE CPU RENDER / simplified material + lamp proxy / NOT GAMEPLAY',font=small,fill=(205,178,125))
for j,im in enumerate([stock,trial]):
 x=24+j*1190
 D.text((x,157),['01 / NATIVE STOCK','02 / EXACT SOURCE-FIT CANDIDATE'][j],font=mid,fill=(225,232,235))
 c=im.crop(box);scale=min(1120/c.width,825/c.height);c=c.resize((int(c.width*scale),int(c.height*scale)),Image.Resampling.LANCZOS)
 C.paste(c,(x+(1160-c.width)//2,195));D.text((x+16,1020),'FULL IDENTICAL CAMERA FRAME',font=small,fill=(216,225,229))
 im0=im.copy();im0.thumbnail((455,280),Image.Resampling.LANCZOS);C.paste(im0,(x+16,1060))
 sf=im0.width/im.width;sb=(int(x+16+box[0]*sf),int(1060+box[1]*sf),int(x+16+box[2]*sf),int(1060+box[3]*sf));D.rectangle(sb,outline=(228,177,79),width=2)
 D.text((x+495,1070),f"{r['changedPixels']:,} changed RGB pixels ≥8/255",font=small,fill=(216,225,229))
 D.text((x+495,1111),f"{r['geometryPixels']:,} physical inward samples",font=small,fill=(216,225,229))
 D.text((x+495,1152),f"{r['protectedPixelCount']:,} original protected samples exact",font=small,fill=(216,225,229))
 D.text((x+495,1193),f"Crop source px {box[2]-box[0]} × {box[3]-box[1]}",font=small,fill=(184,202,218))
C.save(P/f'03-existing-residual-{g}-matched.jpg',quality=94,optimize=True)
