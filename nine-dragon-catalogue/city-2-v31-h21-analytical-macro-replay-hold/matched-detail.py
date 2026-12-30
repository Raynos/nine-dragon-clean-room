"""Matched actual source crop detail and replay location magnifier; no altered scene content or promotion."""
import pathlib,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import uniform_filter
P=pathlib.Path(__file__).resolve().parent;D=P/'replay-first-174k-tri-capture';R=json.load(open(D/'gpu-validation.json'))
names=['stock-a','candidate-a','analytic-a']; a={n:np.array(Image.open(D/(n+'.png')).convert('RGB'),dtype=np.int16) for n in names};delta=np.max(abs(a['analytic-a']-a['stock-a']),2);H,W=delta.shape;cw,ch=164,180
density=uniform_filter((delta>=8).astype(float),size=(ch,cw));yy,xx=np.unravel_index(np.argmax(density),density.shape);left=max(0,min(W-cw,int(xx-cw//2)));top=max(0,min(H-ch,int(yy-ch//2)));crop=(left,top,left+cw,top+ch)
size=(cw*2,ch*2);out=Image.new('RGB',(3*(size[0]+14)+14,size[1]+128),(19,28,35));dr=ImageDraw.Draw(out);font='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=ImageFont.truetype(font+'.ttf',19);bold=ImageFont.truetype(font+'-Bold.ttf',23)
dr.text((14,8),'MATCHED ACTUAL SOURCE DETAIL — H21 HOLD',font=bold,fill='white')
dr.text((14,37),f'Same exact source frame pixels, crop x{left} y{top} | display enlarged 2× only | NOT gameplay',font=f,fill='#b4c8d9')
labels=['ORIGINAL SOURCE','H20 DERIVATIVE GRADE','H21 ANALYTICAL GRADE']
for i,n in enumerate(names):
 x=14+i*(size[0]+14);dr.text((x,70),labels[i],font=f,fill='white');out.paste(Image.open(D/(n+'.png')).convert('RGB').crop(crop).resize(size,Image.Resampling.NEAREST),(x,99))
dr.text((14,size[1]+105),'H20 repeat: 33 significant pixels | H21 repeat: 0 | independent source stock controls HOLD',font=f,fill='#e5ae84')
out.save(D/'source-macro-h21-matched-detail-hold.jpg',quality=94)
