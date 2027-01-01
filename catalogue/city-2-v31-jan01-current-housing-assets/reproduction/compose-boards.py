import json,numpy as np
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
from scipy.ndimage import uniform_filter
P=Path('/tmp/nd2-housing-rebuild');R=P/'publish';reps=json.load(open(R/'representatives.json'));W=P/'tex';F=P/'proof/final-captures'
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
main=ImageFont.truetype(bold,35);sub=ImageFont.truetype(font,21);label=ImageFont.truetype(bold,23);small=ImageFont.truetype(font,18)
bg=(16,23,34);gold=(240,209,149);ink=(230,237,241);muted=(172,191,204)
def title(d,t,s):d.text((30,16),t,font=main,fill=gold);d.text((30,65),s,font=sub,fill=muted)
def bounds(im):
 a=np.asarray(im);bg=a[0,0];y,x=np.where(np.max(abs(a.astype(int)-bg.astype(int)),axis=2)>18)
 return (max(0,int(x.min())-12),max(0,int(y.min())-12),min(im.width,int(x.max())+13),min(im.height,int(y.max())+13))
score=[]
for i,r in enumerate(reps):
 a=np.asarray(Image.open(W/f'model-{i}-stock.png')).astype(int);b=np.asarray(Image.open(W/f'model-{i}-candidate.png')).astype(int);diff=np.max(abs(a-b),axis=2)
 score.append((int((diff>=8).sum()),i))
# Architecture board prioritizes a large tower, broad terrace, paired structural panels and one high-change slender service housing.
choices=[0,6,16,17,2,12,10,22]
for page,inds in enumerate((choices[:4],choices[4:])):
 canvas=Image.new('RGB',(1920,1120),bg);D=ImageDraw.Draw(canvas);title(D,'EXISTING CITY / COMPLETE HOUSING SHELLS','Actual closed GLBs · original stock left / fitted candidate right · fixed source OBB camera · NOT gameplay')
 for row,i in enumerate(inds):
  r=reps[i];name=r['design'][3:].replace('-',' ').title();x0=30+(row%2)*945;y0=120+(row//2)*485
  a=Image.open(W/f'model-{i}-stock.png');b=Image.open(W/f'model-{i}-candidate.png');box=bounds(a);aa=a.crop(box);bb=b.crop(box)
  scale=min(420/aa.width,380/aa.height);sz=(round(aa.width*scale),round(aa.height*scale))
  D.text((x0,y0),f'{name} · owner {r["source"]["piece"]}',font=label,fill=ink)
  for j,m in enumerate((aa,bb)):
   ox=x0+j*455;D.text((ox,y0+34),['STOCK','FITTED'][j],font=small,fill=muted);canvas.paste(m.resize(sz,Image.Resampling.LANCZOS),(ox+(420-sz[0])//2,y0+63+(380-sz[1])//2))
  D.text((x0,y0+449),f'{r["triangles"]:,} triangles · exact top/bottom + original aperture guards',font=small,fill=muted)
 canvas.save(R/f'models-source-remaster-{page+1:02}.jpg',quality=93,optimize=True)
for lens in ['reaim-1427-golden-bridges','reaim-4972-golden-bridges','reaim-806-golden-masks']:
 a=Image.open(F/f'{lens}-stock.png');b=Image.open(F/f'{lens}-candidate.png');r=json.load(open(F/f'{lens}-receipt.json'));aa=np.asarray(a).astype(int);bb=np.asarray(b).astype(int);d=np.max(abs(aa-bb),axis=2)>=8
 # Same source pixel crop; use densest actual difference bounds, not an invented camera.
 density=uniform_filter(d.astype('f'),size=(200,280));yy,xx=np.unravel_index(density.argmax(),density.shape);cw,ch=450,340;x=max(0,min(a.width-cw,int(xx)-cw//2));y=max(0,min(a.height-ch,int(yy)-ch//2));box=(x,y,x+cw,y+ch)
 canvas=Image.new('RGB',(1840,850),bg);D=ImageDraw.Draw(canvas);title(D,'EXISTING SOURCE / MATCHED ARCHITECTURE DETAIL',f'{lens} · matched pixel crop ×2 of actual original-FOV source camera · CPU geometry/material proxy, NOT gameplay')
 D.text((22,114),'01 ORIGINAL SOURCE',font=label,fill=ink);D.text((930,114),'02 FITTED EXISTING HOUSING BANKS',font=label,fill=ink)
 for i,m in enumerate((a,b)):canvas.paste(m.crop(box).resize((896,676),Image.Resampling.LANCZOS),(20+i*910,151))
 D.text((25,827),f'{int(d[y:y+ch,x:x+cw].sum()):,} significant pixels in this exact crop; {r["exactGuardScreenPixels"]:,} protected source samples held in complete view',font=small,fill=muted)
 canvas.save(R/(lens+'-matched-detail.jpg'),quality=95,optimize=True)
