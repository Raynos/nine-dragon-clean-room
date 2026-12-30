from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,sys
P,O=map(Path,sys.argv[1:3]);d=json.load(open(O/'route-render-manifest.json'));l,b,u,t=d['bounds'];V=json.load(open(O/'visibility-receipt.json'))['results'][-1];Q=json.load(open(O/'planar-visibility-receipt.json'))['results'][-1]
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda n,b=False:ImageFont.truetype(B if b else F,n)
bg=Image.new('RGB',(1720,1175),(19,27,35));draw=ImageDraw.Draw(bg)
draw.text((32,18),'STATION ROAD  /  DISTANT EXISTING TOWER BLOCK',font=font(39,True),fill=(237,245,246))
draw.text((32,72),'Source b0ec1b3 · Authored camera untouched · FOV 52° · 2670 / piece 22427',font=font(26),fill=(183,204,211))
for j,(f,head,sub) in enumerate([('stock','01  STOCK','Real cell mesh + aperture proxy'),('relief','02  RELIEF','5 designs / 6,624 tri'),('planar','03  FLAT PROXY','Same 5 designs / 544 tri')]):
 im=Image.open(P/f'native-{f}.ppm').convert('RGB');x=32+j*558;draw.text((x,126),head,font=font(27,True),fill=(239,245,246));draw.text((x,163),sub,font=font(20),fill=(174,199,205))
 width=540;h=338;bg.paste(im.resize((width,h),Image.Resampling.LANCZOS),(x,198));s=width/1280
 draw.rectangle((x+round(l*s),198+round(b*s),x+round(u*s),198+round(t*s)),outline=(255,193,91),width=2)
 draw.text((x,552),'Exact viewport crop',font=font(22),fill=(181,205,211));crop=im.crop((2*l,2*b,2*u,2*t));h2=490;crop=crop.resize((round(crop.width*h2/crop.height),h2),Image.Resampling.LANCZOS);bg.paste(crop,(x+(width-crop.width)//2,590))
 # Thumbnail (actual 160 pixels across) demonstrates scale, no magnification.
 thumb=im.resize((160,100),Image.Resampling.LANCZOS);bg.paste(thumb,(x+width-163,970));draw.text((x+width-165,948),'160 px view',font=font(16),fill=(181,205,211))
draw.text((32,1096),f'Native shell first-hit samples: relief {V["candidateVisible"]}/{V["stockHostFirst"]}; flat {Q["candidateVisible"]}/{Q["stockHostFirst"]} with all 5 bands still visible.',font=font(21,True),fill=(244,200,126))
draw.text((32,1130),'CPU depth-buffer geometry QA, matched palette/window proxy. Not live engine lighting or gameplay.',font=font(20),fill=(185,207,214))
bg.save(O/'01-station-road-native-lens.jpg',quality=94,subsampling=0)
