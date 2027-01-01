"""Three matched views of real existing facade systems. Source geometry only, no gameplay."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,sys,numpy as np
P,W=map(Path,sys.argv[1:3])
fontbase='/usr/share/fonts/truetype/dejavu/DejaVuSans'
big=ImageFont.truetype(fontbase+'-Bold.ttf',37);mid=ImageFont.truetype(fontbase+'.ttf',25);small=ImageFont.truetype(fontbase+'.ttf',19)
groups=[('1889+1892+1895+1910','WHOLE CITY / EXISTING 47–53M RESIDENTIAL SHAFTS'),('477+493+495+490+467+498','WHOLE CITY / EXISTING RADIO HOUSING COURTS'),('3764+3763+3762+3758+3752','GOODNIGHT BRIDGE / EXISTING OCCUPIED TERRACES'),('2068+2061+2062+2066+2067','WHOLE CITY / EXISTING STACKED RESIDENCES')]

for g,title in groups:
 if not (P/f'isolated-{g}-receipt.json').exists():continue
 r=json.load(open(P/f'isolated-{g}-receipt.json'))
 if r['guardChanged']!=0:continue
 stock,trial=[Image.open(W/f'isolated-{g}-{arm}.png').convert('RGB') for arm in ['stock','trial']]
 A,B=np.array(stock),np.array(trial);diff=np.any(np.abs(A.astype('int16')-B.astype('int16'))>=8,2)
 # Detail window selects the highest changed pixel density without modifying native images.
 # Show full source framing next to each exact crop.
 from scipy.ndimage import uniform_filter
 H,W0=diff.shape;sz=180 if r['source']=='inspection/worker-a-2549+2550+2551+2553' else 240
 # Center each selected highest-density crop on the actual changed pixels, not a tied empty border.
 score=uniform_filter(diff.astype(float),size=(sz,sz));y,x=np.unravel_index(np.argmax(score),score.shape)
 a=max(0,y-sz//2);b=min(H,y+sz//2);c=max(0,x-sz//2);e=min(W0,x+sz//2)
 yy,xx=np.where(diff[a:b,c:e])
 if len(xx):x=int(np.median(xx))+c;y=int(np.median(yy))+a
 left=max(0,min(W0-sz,x-sz//2));top=max(0,min(H-sz,y-sz//2));box=(left,top,left+sz,top+sz)
 C=Image.new('RGB',(2400,1230),(17,24,35));D=ImageDraw.Draw(C)
 D.text((32,20),title,font=big,fill=(239,212,155))
 D.text((32,70),'SAME SOURCE EYE AND GEOMETRY / exact native isolated source groups, unrelated city omitted',font=mid,fill=(220,229,235))
 D.text((32,109),'OFFLINE NATIVE CPU RENDER / simplified stock paint + window light proxy / NOT GAMEPLAY',font=small,fill=(205,178,125))
 for j,im in enumerate([stock,trial]):
  xx=24+j*1190
  D.text((xx,149),['01 / NATIVE STOCK','02 / EXACT SOURCE-FIT CANDIDATE'][j],font=mid,fill=(225,232,235))
  a=im.copy();a.thumbnail((1160,730),Image.Resampling.LANCZOS)
  C.paste(a,(xx,184))
  d=ImageDraw.Draw(C);sf=a.width/im.width;sb=(int(xx+box[0]*sf),int(184+box[1]*sf),int(xx+box[2]*sf),int(184+box[3]*sf));d.rectangle(sb,outline=(228,177,79),width=2)
  c=im.crop(box);c.thumbnail((400,400));c=c.resize((290,290),Image.Resampling.LANCZOS);C.paste(c,(xx,930))
  D.text((xx+310,955),'MATCHED DETAIL CROP',font=small,fill=(216,225,229))
  D.text((xx+310,993),f"{r['changedPixels']:,} changed RGB pixels ≥8/255",font=small,fill=(216,225,229))
  D.text((xx+310,1024),f"{r['geometryPixels']:,} physical inward geometry samples",font=small,fill=(216,225,229))
  D.text((xx+310,1055),f"{r['protectedPixelCount']:,} original protected samples exact",font=small,fill=(216,225,229))
 C.save(P/f'03-existing-residual-{g}-matched.jpg',quality=94,optimize=True)
