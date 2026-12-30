import json,numpy as np,sys,pathlib
from PIL import Image,ImageDraw,ImageFont
p=pathlib.Path(sys.argv[1]);d=json.load(open(p/'gpu-validation.json'))['cases'][0];a=Image.open(p/'0-phase-stock.png').convert('RGB');b=Image.open(p/'0-phase-candidate.png').convert('RGB');w,h=a.size
delta=np.max(abs(np.array(a,dtype='i2')-np.array(b,dtype='i2')),2);cw,ch=260,220;best=(-1,0,0)
for y in range(0,h-ch+1,12):
 for x in range(0,w-cw+1,12):
  z=int((delta[y:y+ch,x:x+cw]>=8).sum())
  if z>best[0]:best=(z,x,y)
_,x,y=best;rect=(x,y,x+cw,y+ch)
out=Image.new('RGB',(2*w+54,h+460),(18,27,35));dr=ImageDraw.Draw(out);ft='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=ImageFont.truetype(ft+'.ttf',26);m=ImageFont.truetype(ft+'-Bold.ttf',31)
dr.text((18,8),'NINE DRAGON H22 / ORIGINAL PERIMETER ARC — SOURCE GEOMETRY',font=m,fill='white')
dr.text((18,48),'Exact source authored camera and current stock context · Actual WebGPU native subset · NOT gameplay',font=f,fill='#c0ccda')
for j,im in enumerate((a,b)):
 xx=18+j*(w+18);dr.text((xx,86),['01 EXACT CURRENT STOCK','02 GUARDED SOURCE ARC ARCHITECTURAL RELIEF'][j],font=f,fill='white');out.paste(im,(xx,120));dr.rectangle((xx+x,120+y,xx+x+cw,120+y+ch),outline='#ffd685',width=2)
 dr.text((xx,h+128),'MATCHED RAW PIXEL CROP',font=f,fill='white')
 out.paste(im.crop(rect).resize((cw*2,ch*2),Image.Resampling.NEAREST),(xx,h+165))
# slightly extend canvas to contain enlarged crops + footnote
final=Image.new('RGB',(out.width,h+640),(18,27,35));final.paste(out,(0,0));dr=ImageDraw.Draw(final)
# regenerate enlarged crops clipped by previous canvas
for j,im in enumerate((a,b)):final.paste(im.crop(rect).resize((cw*2,ch*2),Image.Resampling.NEAREST),(18+j*(w+18),h+165))
dr.text((18,h+610),f"{d['candidateVsStockAtLeast8']:,} significant changed pixels · exact target GPU bytes · STRICT HOLD: tiny control/repeat instability",font=f,fill='#e9b77d')
final.save(p/'source-ring-actual-hold.jpg',quality=93)
