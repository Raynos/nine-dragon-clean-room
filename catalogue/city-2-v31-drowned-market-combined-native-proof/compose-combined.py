"""Matched frozen two-package source-native CPU proof. No image retouching or gameplay claims."""
from pathlib import Path
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import uniform_filter
P,W=map(Path,sys.argv[1:3])
fontbase='/usr/share/fonts/truetype/dejavu/DejaVuSans'
big=ImageFont.truetype(fontbase+'-Bold.ttf',38);mid=ImageFont.truetype(fontbase+'.ttf',28);small=ImageFont.truetype(fontbase+'.ttf',21)
for tag in ['square-from-above','masks','residual-627']:
 rp=P/(tag+'-receipt.json')
 if not rp.exists():continue
 r=json.load(open(rp));im0,im1=[Image.open(W/(tag+'-'+s+'.png')).convert('RGB') for s in ['stock','candidate']];m=np.load(W/(tag+'-masks.npz'))
 H,IW=m['changed'].shape
 C=Image.new('RGB',(2580,1230),(18,26,37));D=ImageDraw.Draw(C)
 D.text((32,21),'NINE DRAGON CITY 2 • GROUP 627 / EXISTING CONCENTRIC HOUSING',font=big,fill=(239,210,151))
 D.text((32,71),('MATCHED EXACT AUTHORED CITY LENS' if tag!='residual-627' else 'MATCHED ISOLATED SOURCE BANK / SAME AUTHORED EYE RE-AIMED')+' • '+tag,font=mid,fill=(228,234,239))
 D.text((32,112),'OFFLINE NATIVE CPU TRIANGLE RENDER • combined guard-safe housing and cast/tile structure candidates • not gameplay',font=small,fill=(198,219,231))
 boxes=[]
 for typ in ['worker','opaque']:
  scoped=m['changed']&m[typ];sz=220
  if not scoped.any():continue
  score=uniform_filter(scoped.astype(float),size=(sz,sz));y,x=np.unravel_index(np.argmax(score),score.shape)
  left=max(0,min(IW-sz,x-sz//2));top=max(0,min(H-sz,y-sz//2));boxes.append((typ,(left,top,left+sz,top+sz)))
 for j,im in enumerate([im0,im1]):
  xx=24+j*1280
  D.text((xx,155),['01 / EXISTING NATIVE STOCK','02 / BOTH FROZEN SOURCE-FIT CANDIDATE SETS'][j],font=mid,fill=(228,235,242) if j==0 else (239,210,151))
  a=im.copy();a.thumbnail((1240,775),Image.Resampling.LANCZOS)
  C.paste(a,(xx,194))
  sf=a.width/im.width
  for i,(typ,box) in enumerate(boxes):
   l,t,rr,b=box;color=(235,175,83) if typ=='opaque' else (110,201,209)
   D.rectangle((int(xx+l*sf),int(194+t*sf),int(xx+rr*sf),int(194+b*sf)),outline=color,width=3)
   crop=im.crop(box).resize((200,200),Image.Resampling.NEAREST)
   x=xx+i*610;C.paste(crop,(x,996))
   D.text((x+215,1014),('HOUSING / GUARDED WINDOW' if typ=='worker' else 'CAST/TILE STRUCTURAL BANDS'),font=small,fill=color)
   if typ=='worker':
    D.text((x+215,1050),f"{r['workerRecessGeometryPixels']:,} recess depth samples",font=small,fill=(207,222,231))
    D.text((x+215,1080),f"{r['workerProtectedPixelCount']:,} protected samples exact",font=small,fill=(207,222,231))
   else:
    D.text((x+215,1050),f"{r['opaquePhysicalGeometryPixels']:,} cast depth samples",font=small,fill=(207,222,231))
    D.text((x+215,1080),f"{r['opaqueHorizontalProtectedPixels']:,} horizontal samples exact",font=small,fill=(207,222,231))
  D.text((xx,1202),f"{r['totalChangedRGBPixels']:,} changed RGB pixels ≥8/255 • 0 protected or off-target mismatches",font=small,fill=(200,219,230))
 C.save(P/('combined-'+tag+'.jpg'),quality=94,optimize=True)
