from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys
d=Path(sys.argv[1]); canvas=Image.new('RGB',(1540,558),'#18242b'); draw=ImageDraw.Draw(canvas)
font=lambda size:ImageFont.truetype('DejaVuSans.ttf',size)
draw.text((14,11),'NINE DRAGON CITY 2  /  CROSSING 211 m  /  EAST HUT 263',font=font(20),fill='#f2e2c5')
for x,name in [(14,'stock'),(776,'trial')]:
 draw.text((x,43),{'stock':'STOCK WALL','trial':'TRIAL SERVICE SHUTTER'}[name],font=font(14),fill='#d9e6e8')
 canvas.paste(Image.open(d/f'{name}-0.png').convert('RGB'),(x,64))
draw.text((14,535),'Matched isolated geometry renders, approximate materials. Not gameplay.',font=font(12),fill='#b9c9cc')
canvas.save(d/'publish'/'comparison.webp',quality=84,method=6)
