from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
p,out=Path(sys.argv[1]),Path(sys.argv[2])
im=Image.new('RGB',(1080,2226),(16,22,30));d=ImageDraw.Draw(im)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda n,b=False:ImageFont.truetype(bold if b else font,n)
def t(y,s,n=24,b=False,col=(199,210,222)):
 d.text((22,y),s,font=F(n,b),fill=col)
t(16,'KITCHEN LINE · EXISTING BRIDGE HOUSING',32,True,(244,245,245))
t(57,'MATCHED OFFLINE SOURCE-GEOMETRY PROXY · NOT GAMEPLAY',23,True,(255,189,105))
t(90,'Night Market eye · re-aimed crop · same camera and lighting',22)
for i,n in enumerate(['stock','trial']):
 y=150+i*1034
 t(y-30,['01 / STOCK — nominal stock paint masks reconstructed','02 / TRIAL — optional fitted architectural relief'][i],22,True)
 im.paste(Image.open(p/(n+'.png')).convert('RGB'),(20,y))
t(2191,'Source f6f01b6 · isolated housing and adjacent context · no live LOD claim',20)
im.save(out,quality=94,optimize=True,subsampling=0)
