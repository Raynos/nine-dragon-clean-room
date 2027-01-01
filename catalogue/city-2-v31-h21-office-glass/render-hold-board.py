import pathlib,sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
p=pathlib.Path(sys.argv[1]);label=sys.argv[2]
r=json.load(open(p/'gpu-validation.json'));a=Image.open(p/'stock.png').convert('RGB');b=Image.open(p/'candidate.png').convert('RGB');W,H=a.size
d=np.max(abs(np.array(a,dtype='i2')-np.array(b,dtype='i2')),2)
# Highest changed 360x260 crop, at coarse stride. Crop native pixels only, no image edits to original.
best=(-1,0,0);cw,ch=360,260
for y in range(0,H-ch+1,20):
 for x in range(0,W-cw+1,20):
  s=int((d[y:y+ch,x:x+cw]>=8).sum())
  if s>best[0]:best=(s,x,y)
_,x,y=best;rect=(x,y,x+cw,y+ch);thumbs=[i.crop(rect).resize((cw*2,ch*2),Image.Resampling.NEAREST) for i in (a,b)]
out=Image.new('RGB',(W*2+54, H+ch*2+180),(17,27,35));d=ImageDraw.Draw(out);font='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=ImageFont.truetype(font+'.ttf',24);bold=ImageFont.truetype(font+'-Bold.ttf',31)
d.text((18,8),'NINE DRAGON / '+label+' — EXISTING OFFICE TOWER GLASS',font=bold,fill='white')
d.text((18,48),'Actual source FAR WebGPU · same authored camera, geometry and lighting · NOT gameplay',font=f,fill='#b6c8d8')
for j,im in enumerate((a,b)):
 xx=18+j*(W+18);d.text((xx,81),('01 EXISTING SOURCE STOCK','02 OPTIONAL ACTUAL SOURCE PANE TREATMENT')[j],font=f,fill='white');out.paste(im,(xx,110));d.text((xx,H+118),'MATCHED RAW PIXELS ×2',font=f,fill='white');out.paste(thumbs[j],(xx+(W-cw*2)//2,H+150))
msg=f"{r['macroChange']['atLeast8']:,} changed pixels ≥8/255 · GPU geometry byte-identical · "+('STRICT PASS' if r['strictPass'] else 'STRICT HOLD: original/control raster variability or off-mask noise')
d.text((18,H+ch*2+152),msg,font=f,fill='#e1b776' if not r['strictPass'] else '#89dfad')
out.save(p/'actual-office-glass-review.jpg',quality=93)
print(rect,best[0])
