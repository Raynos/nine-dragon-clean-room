#!/usr/bin/env python3
"""Assemble matched isolated Blender stock/trial frames, not gameplay captures."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
root=Path(__file__).resolve().parent
work=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'work'
out=Path(sys.argv[2]) if len(sys.argv)>2 else root/'01-station-road-north-comparison.jpg'
imgs=[Image.open(work/p).convert('RGB') for p in ('stock.png','trial.png')]
assert imgs[0].size==imgs[1].size
reg='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(sz,b=False):return ImageFont.truetype(bold if b else reg,sz)
canvas=Image.new('RGB',(1786,1616),'#171e23')
d=ImageDraw.Draw(canvas)
d.text((42,23),"STATION ROAD NORTH",font=f(45,True),fill='#e5edf0')
d.text((45,82),"EXISTING GROUP 2634   /   SOURCE-FITTED ARCHITECTURE STUDY",font=f(22),fill='#a7bac5')
for i,(im,label) in enumerate(zip(imgs,('01  STOCK PACKED GEOMETRY','02  FITTED ARCHITECTURE CANDIDATE'))):
 x=42+i*861
 d.text((x,129),label,font=f(25,True),fill='#e4edf2')
 canvas.paste(im.resize((839,1031),Image.Resampling.LANCZOS),(x,172))
 # same middle module crop, for reading at small phone size
 crop=im.crop((185,355,775,593)).resize((839,339),Image.Resampling.LANCZOS)
 canvas.paste(crop,(x,1221))
d.rectangle((42,1203,881,1220),fill='#171e23')
d.rectangle((903,1203,1742,1220),fill='#171e23')
d.text((42,1572),"OFFLINE NATIVE MODEL RENDER, NOT GAMEPLAY. Canyon eye re-aimed crop; matched lighting and model scope; nominal flat window proxies.",font=f(20),fill='#b8c7ca')
canvas.save(out,quality=95,subsampling=0,optimize=True)
print(out,canvas.size)
