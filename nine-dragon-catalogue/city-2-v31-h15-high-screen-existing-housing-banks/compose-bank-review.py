"""Five matched views of real existing facade systems. Source geometry only, no gameplay."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,sys,numpy as np
P,W=map(Path,sys.argv[1:3])
fontbase='/usr/share/fonts/truetype/dejavu/DejaVuSans'
big=ImageFont.truetype(fontbase+'-Bold.ttf',37);mid=ImageFont.truetype(fontbase+'.ttf',25);small=ImageFont.truetype(fontbase+'.ttf',19)
groups=[('136','EXISTING 136 PARTY WALL / LOW BRIDGE SOURCE EYE'),('2593','EXISTING 2593 HOUSING / GOODNIGHT BRIDGE SOURCE EYE'),('1874','EXISTING 1874 HOUSING / LOW BRIDGE SOURCE EYE'),('2681','EXISTING 2681 HOUSING / HANGING VILLAGE SOURCE EYE'),('2617','EXISTING 2617 TERRACE / WHOLE CITY SOURCE EYE')]
for g,title in groups:
 r=json.load(open(P/f'isolated-{g}-receipt.json'))
 if r['guardChanged']!=0:continue
 stock,trial=[Image.open(W/f'isolated-{g}-{arm}.png').convert('RGB') for arm in ['stock','trial']]
 A,B=np.array(stock),np.array(trial);diff=np.any(np.abs(A.astype('int16')-B.astype('int16'))>=8,2)
 # Detail window selects the highest changed pixel density without modifying native images.
 # Show full source framing next to each exact crop.
 from scipy.ndimage import uniform_filter
 H,W0=diff.shape;sz=160 if g=='5043' else 210;score=uniform_filter(diff.astype(float),size=(sz,sz));y,x=np.unravel_index(np.argmax(score),score.shape);left=max(0,min(W0-sz,x-sz//2));top=max(0,min(H-sz,y-sz//2));box=(left,top,left+sz,top+sz)
 occupied=np.any(A!=A[:,0:1],axis=2) | np.any(B!=B[:,0:1],axis=2)
 yy,xxs=np.where(occupied); margin=18
 subject=(max(0,int(xxs.min())-margin),max(0,int(yy.min())-margin),min(W0,int(xxs.max())+margin+1),min(H,int(yy.max())+margin+1))
 if subject[2]-subject[0]<sz:
  box=(subject[0],box[1],subject[2],box[3])
 C=Image.new('RGB',(2400,1230),(17,24,35));D=ImageDraw.Draw(C)
 D.text((32,20),title,font=big,fill=(239,212,155))
 D.text((32,70),'SAME SOURCE EYE, RE-AIMED / exact native isolated source group, unrelated city omitted',font=mid,fill=(220,229,235))
 D.text((32,109),'OFFLINE NATIVE CPU RENDER / simplified stock paint + window light proxy / NOT GAMEPLAY',font=small,fill=(205,178,125))
 for j,im in enumerate([stock,trial]):
  xx=24+j*1190
  D.text((xx,149),['01 / NATIVE STOCK','02 / EXACT SOURCE-FIT CANDIDATE'][j],font=mid,fill=(225,232,235))
  sw,sh=subject[2]-subject[0],subject[3]-subject[1]
  portrait=sw/sh<1.1
  if portrait:
   a=im.crop(subject);sf=min(450/a.width,970/a.height);a=a.resize((round(a.width*sf),round(a.height*sf)),Image.Resampling.LANCZOS);C.paste(a,(xx,189))
   dx=xx+470;dy=190
   D.text((dx,dy),'MATCHED DETAIL CROP · SAME NATIVE PIXELS',font=small,fill=(220,229,235))
   detail=im.crop(box);ds=min(670/detail.width,670/detail.height);detail=detail.resize((round(detail.width*ds),round(detail.height*ds)),Image.Resampling.LANCZOS);C.paste(detail,(dx+(670-detail.width)//2,dy+34+(670-detail.height)//2))
   a0=im.copy();a0.thumbnail((280,180),Image.Resampling.LANCZOS); C.paste(a0,(dx,934));D.text((dx,909),'UNCROPPED SOURCE LENS',font=small,fill=(216,225,229))
   D.text((dx+305,940),f"{r['changedPixels']:,} RGB change ≥8/255",font=small,fill=(216,225,229))
   D.text((dx+305,972),f"{r['geometryPixels']:,} physical samples",font=small,fill=(216,225,229))
   D.text((dx+305,1004),f"{r['protectedPixelCount']:,} protected exact",font=small,fill=(216,225,229))
   oy=189
  else:
   a=im.crop(subject);sf=min(850/a.width,720/a.height);a=a.resize((round(a.width*sf),round(a.height*sf)),Image.Resampling.LANCZOS);C.paste(a,(xx,184));oy=184
   a0=im.copy();a0.thumbnail((275,180),Image.Resampling.LANCZOS); C.paste(a0,(xx+865,248)); D.text((xx+865,216),'UNCROPPED LENS',font=small,fill=(216,225,229));D.text((xx,897),'SAME PIXEL CROP, ENLARGED FOR REVIEW',font=small,fill=(220,229,235))
   c=im.crop(box);ds=min(290/c.width,290/c.height);c=c.resize((round(c.width*ds),round(c.height*ds)),Image.Resampling.LANCZOS);C.paste(c,(xx+(290-c.width)//2,930+(290-c.height)//2))
   D.text((xx+310,955),'MATCHED DETAIL CROP',font=small,fill=(216,225,229))
   D.text((xx+310,993),f"{r['changedPixels']:,} changed RGB pixels ≥8/255",font=small,fill=(216,225,229))
   D.text((xx+310,1024),f"{r['geometryPixels']:,} physical inward geometry samples",font=small,fill=(216,225,229))
   D.text((xx+310,1055),f"{r['protectedPixelCount']:,} original protected samples exact",font=small,fill=(216,225,229))
  sb=(int(xx+max(0,box[0]-subject[0])*sf),int(oy+max(0,box[1]-subject[1])*sf),int(xx+min(sw,box[2]-subject[0])*sf),int(oy+min(sh,box[3]-subject[1])*sf));D.rectangle(sb,outline=(228,177,79),width=3)

 C.save(P/f'03-existing-residual-{g}-matched.jpg',quality=94,optimize=True)
