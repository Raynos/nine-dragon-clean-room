"""Labeled matched native geometry evidence. No concept images, no live gameplay."""
from PIL import Image,ImageDraw,ImageFont
import pathlib,sys,json,hashlib,numpy as np
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2])
regular='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f=lambda n,b=False: ImageFont.truetype(bold if b else regular,n)
imgs=[]
for mode,kind,title,sub in [('detail','raster','GOLDEN BRIDGES · WALL GROUPS 104 / 124','Clipped nearby native geometry · same inspection lens · source paint approximation'),('wide','raster','GOLDEN BRIDGES · AUTHORED DISTANT LENS','Actual source camera · CPU depth render · cropped native packed city context'),('detail','cycles','GOLDEN BRIDGES · WALL GROUPS 104 / 124','Native geometry model inspection · matched Cycles daylight · cropped local context')]:
 paths=[W/(mode+'-'+s+('-raster' if kind=='raster' else '')+'.png') for s in ['stock','candidate']]
 if not all(x.exists() for x in paths):continue
 I=[Image.open(x).convert('RGB') for x in paths]
 if kind=='cycles':crop=(190,5,965,760)
 elif mode=='detail':crop=(185,0,970,760)
 else:crop=None
 # Full matched wide frames are stacked, detail crop side-by-side. 
 if crop:
  I=[im.crop(crop) for im in I];nw,nh=I[0].size
  c=Image.new('RGB',(nw*2+24,nh+145),(20,30,36));d=ImageDraw.Draw(c)
  d.text((16,12),title,font=f(29,True),fill=(229,237,235));d.text((16,48),sub,font=f(18),fill=(172,193,192))
  for i,im in enumerate(I):
   x=i*(nw+24);d.text((x+12,78),['01 / STOCK SOURCE PAINT','02 / ARCHITECTURE CANDIDATE'][i],font=f(20,True),fill=(211,211,196) if i==0 else (123,219,200));c.paste(im,(x,108))
  d.text((16,nh+114),'Five source-fitted systems · 624 closed addresses preserved · offline, not gameplay',font=f(17),fill=(187,205,202))
 else:
  nw,nh=I[0].size;c=Image.new('RGB',(nw,2*nh+155),(20,30,36));d=ImageDraw.Draw(c)
  d.text((16,11),title,font=f(30,True),fill=(229,237,235));d.text((16,49),sub,font=f(18),fill=(172,193,192))
  for i,im in enumerate(I):
   y=76+i*(nh+35);d.text((16,y),['01 / STOCK SOURCE PAINT','02 / ARCHITECTURE CANDIDATE'][i],font=f(20,True),fill=(211,211,196) if i==0 else (123,219,200));c.paste(im,(0,y+29))
  d.text((16,nh*2+143),'Offline native geometry comparative only',font=f(12),fill=(152,180,179))
 name=f'bridge-{mode}-{kind}-comparison.jpg';c.save(P/name,quality=88,optimize=True)
 imgs.append({'photo':name,'sha256':hashlib.sha256((P/name).read_bytes()).hexdigest(),'mode':mode,'method':kind,'stockAndCandidateImageSha256':[hashlib.sha256(x.read_bytes()).hexdigest() for x in paths],'dimensions':c.size,'scope':'matched native packed geometry/model context with original source paint CPU proxy; not gameplay'})
(P/'render-receipt.json').write_text(json.dumps({'currentPin':'b0ec1b3684f5fe68a23bcb1af2be871777c82794','images':imgs},indent=2)+'\n')
