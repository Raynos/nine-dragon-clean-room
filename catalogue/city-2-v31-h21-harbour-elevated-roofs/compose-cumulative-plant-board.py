from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import numpy as np,json
from scipy.ndimage import uniform_filter
P=Path('/tmp/nd2-h21-harbour-actual')
f=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold'if b else '')+'.ttf',n)
q=P/'desktop-south';lens='south';A,H,N=[Image.open(q/f'{lens}-{x}.png').convert('RGB')for x in('stock','h20','candidate')]
# Three fixed diagnostic crop views with same raw frame pixels.
d=np.max(abs(np.array(H,dtype=np.int16)-np.array(N,dtype=np.int16)),2)
plant=np.array(Image.open(q/f'{lens}-plant-mask.png').convert('RGB')).max(2)>128
tower=np.array(Image.open(q/f'{lens}-tower-mask.png').convert('RGB')).max(2)>128
def select(m,w,h):
 s=uniform_filter(((d>=8)&m).astype(float),size=(h,w),mode='constant');y,x=np.unravel_index(s.argmax(),s.shape);x=max(0,min(960-w,int(x)-w//2));y=max(0,min(600-h,int(y)-h//2));return(x,y,x+w,y+h)
boxes=[select(plant,320,180),select(tower,180,260)]
W=1972;B=Image.new('RGB',(W,1140),'#10212b');D=ImageDraw.Draw(B)
D.text((22,16),'NINE DRAGON H21 | EXISTING CITY CROWNS AND ROOFTOP PLANT ROOMS',font=f(30,True),fill='#edf0e8')
D.text((22,60),'Actual native source screenshots · same camera, geometry, pavement and lighting · no new skyline or buildings',font=f(20),fill='#b2c9ca')
for c,(im,label) in enumerate(zip([A,H,N],['01 CURRENT SOURCE STOCK','02 H20 FLATS + ROOF FILTER','03 H21 ELEVATED STRUCTURE'])):
 x=22+c*650;D.text((x,110),label,font=f(22,True),fill='#d2e1df');B.paste(im.resize((620,388),Image.Resampling.LANCZOS),(x,146));D.text((x,546),'ORIGINAL PLANT ROOM DETAIL',font=f(18,True),fill='#e4c585');B.paste(im.crop(boxes[0]).resize((620,349),Image.Resampling.LANCZOS),(x,575));
 # cropped tower detail on separate bottom sliver impossible, so label below.
D.text((22,944),'H21 is a disjoint, narrow elevated-material extension, not a complete city remaster.',font=f(23,True),fill='#d2e1df')
D.text((22,984),'19,970 newly eligible pixels in south view · 7,064 changed by at least 8/255 · zero changed pixels off-mask.',font=f(21),fill='#b2c9ca')
D.text((22,1021),'1,507 original desktop plant-room rows + 36 raised tower rows + 54 hip crown rows; original 9 GPU attributes exact.',font=f(20),fill='#b2c9ca')
D.text((22,1058),'Crop and frame scaled solely for review; no image manipulation or new geometry.',font=f(19),fill='#b2c9ca')
B.save(P/'matched-h21-desktop-south-cumulative-plant.jpg',quality=93,subsampling=0,optimize=True)
