from PIL import Image,ImageDraw,ImageFont
import sys,json
from pathlib import Path
root=Path(sys.argv[1]);out=Path(sys.argv[2]);s=json.load(open(out/'receipt.json'))
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda n,b=False:ImageFont.truetype(bold if b else font,n)
im=Image.new('RGB',(1500,1130),'#111f29');dr=ImageDraw.Draw(im)
def tx(x,y,msg,n=20,b=False,col='#d7e4ea'):dr.text((x,y),msg,font=F(n,b),fill=col)
tx(30,22,'NINE DRAGON CITY 2 / HOUSING 256491',38,True)
tx(31,76,'Existing 68.3 m block  ·  source-native aperture layout  ·  no new floors or openings',22)
for x,k,label in [(28,'stock','01   STOCK WORKER GEOMETRY'),(762,'trial','02   SIX FITTED RELIEF DESIGNS')]:
 dr.rounded_rectangle((x,123,x+710,1029),radius=15,fill='#23343f')
 tx(x+19,140,label,24,True)
 src=Image.open(root/(k+'.png')).convert('RGB')
 face=src.crop((266,18,642,1080)).resize((298,842),Image.Resampling.LANCZOS)
 im.paste(face,(x+12,181))
 zoom=src.crop((304,338,609,735)).resize((365,475),Image.Resampling.LANCZOS)
 im.paste(zoom,(x+330,216));tx(x+330,181,'SAME IMAGE / DETAIL CROP',17,True)
 if k=='stock':
  tx(x+333,720,'Existing bay apertures',18,True)
  tx(x+333,749,'Native glass + rails',18)
  tx(x+333,788,'4,654 coarse face tris',18)
 else:
  tx(x+333,720,'327 fitted placements',18,True,col='#92e5c9')
  tx(x+333,750,'90 keepouts preserved',18)
  tx(x+333,788,'6,628 coarse face tris',18)
  tx(x+333,824,'Six designs, same wall',18)
 tx(x+333,926,'MARKET VIEW DIRECTION',17,True)
 tx(x+333,952,'Matched source eye / crop',16)
tx(32,1047,'OFFLINE NATIVE-GEOMETRY MODEL RENDER • NOT GAMEPLAY',24,True,col='#e8bd7b')
tx(32,1084,'Same camera, light and stock apertures; material approximation. Actual unstreamed distant shader remains unmodified.',17)
im.save(out/'01-housing-source-native.jpg',quality=94,subsampling=0)
