from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import sys,json
P,O=map(Path,sys.argv[1:3]);d=json.load(open(O/'route-render-manifest.json'));l,b,u,t=d['bounds'];V=json.load(open(O/'visibility-receipt.json'))['results'][-1]
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda n,b=False:ImageFont.truetype(B if b else F,n)
if (P/'route-stock.png').exists() and (P/'route-trial.png').exists():
 bg=Image.new('RGB',(1600,1270),(21,30,39));draw=ImageDraw.Draw(bg)
 draw.text((32,22),'STATION ROAD  /  EXISTING HOUSING BLOCK 2670',font=font(37,True),fill=(237,241,242))
 draw.text((32,74),'Current source camera · 52° vertical FOV · Five new broad architectural registers · b0ec1b3',font=font(25),fill=(181,205,213))
 for i,(im,head) in enumerate([(Image.open(P/'route-stock.png'),'01  STOCK NATIVE CELLS'),(Image.open(P/'route-trial.png'),'02  MASKED ARCHITECTURE TRIAL')]):
  x=32+i*790;draw.text((x,124),head,font=font(24,True),fill=(239,245,246));im=im.convert('RGB')
  width=746;h=round(im.height*width/im.width);scale=width/im.width
  bg.paste(im.resize((width,h),Image.Resampling.LANCZOS),(x,164))
  draw.rectangle((x+round(l*scale),164+round(b*scale),x+round(u*scale),164+round(t*scale)),outline=(255,197,99),width=2)
  draw.text((x,651),'Same source pixels, enlarged for inspection',font=font(22),fill=(187,205,211))
  crop=im.crop((l,b,u,t));crop.thumbnail((680,512),Image.Resampling.LANCZOS) if crop.height>512 else None
  crop=im.crop((l,b,u,t)).resize((round((u-l)*480/(t-b)),480),Image.Resampling.LANCZOS)
  bg.paste(crop,(x+(width-crop.width)//2,687))
 draw.text((32,1186),f'{V["candidateVisible"]}/{V["stockHostFirst"]} matched source-shell CPU rays see new geometry; all 5 design families visible.',font=font(22,True),fill=(244,200,126))
 draw.text((32,1220),'Offline native geometry + stock palette/window proxy. Not live game graphics or integration.',font=font(20),fill=(182,207,214))
 bg.save(O/'01-station-road-authored-lens.jpg',quality=94,subsampling=0)
c=Image.new('RGB',(1520,1080),(22,31,40));D=ImageDraw.Draw(c)
D.text((30,22),'STATION ROAD  /  FIVE MACRO FAÇADE REGISTERS',font=font(35,True),fill=(239,245,246));D.text((30,72),'Existing 41.1 m housing block; identical authored eye, re-aimed close inspection',font=font(23),fill=(181,205,213))
for i,(file,head) in enumerate([('22427-stock.png','01  SOURCE NATIVE BOX'),('22427-trial.png','02  BROAD BANDS + RELIEF')]):
 x=30+i*750;im=Image.open(P/file).convert('RGB');im.thumbnail((720,850),Image.Resampling.LANCZOS);D.text((x,114),head,font=font(22,True),fill=(239,245,246));c.paste(im,(x+(720-im.width)//2,154))
D.rectangle((0,1010,1520,1080),fill=(22,31,40));D.text((30,1019),'461.7 m² opaque coverage fitted around existing worker and stock nominal aperture masks.',font=font(22,True),fill=(244,200,126));D.text((30,1050),'Local stock shell context / Cycles palette proxy · Not a game screenshot',font=font(18),fill=(182,207,214))
c.save(O/'02-station-road-architecture-detail.jpg',quality=94,subsampling=0)
