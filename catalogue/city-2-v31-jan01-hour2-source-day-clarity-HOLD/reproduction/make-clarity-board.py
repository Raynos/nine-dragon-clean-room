import sys,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
p=Path(sys.argv[1]);dst=Path(sys.argv[2]);j=json.load(open(p/'native-day-guard-validation.json'))
imgs=[Image.open(p/(x+'.png')).convert('RGB') for x in ('stock-a','moderate','strong')];w,h=imgs[0].size
scale=min(1,760/w); cw=round(w*scale);ch=round(h*scale); margin=22; pitch=cw+24
canvas=Image.new('RGB',(margin*2+3*cw+48,ch+155),'#13222b');dr=ImageDraw.Draw(canvas)
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
bold=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
hour=j['hour'].upper()
cam='Golden Carp' if 'carp' in str(j['camera']).lower() else 'Train Bridge' if 'train' in str(j['camera']).lower() else 'Whole City' if 'whole-city' in str(j['camera']).lower() else 'Tea Hill'
dr.text((margin,15),'NINE DRAGON CITY 2  /  SOURCE DAY '+hour+' • FAR CITY RETENTION',font=bold(29),fill='#ecf4f4')
dr.text((margin,53),f'Existing native city • exact authored {cam} camera • same source lighting and original film • no gameplay',font=font(20),fill='#a8bfc6')
for i,(img,label,key) in enumerate(zip(imgs,['01  STOCK SOURCE','02  MODERATE • 24%','03  STRONG • 46%'],['stock','moderate','strong'])):
 x=margin+i*pitch;dr.text((x,87),label,font=bold(20),fill='#f2e3c6');canvas.paste(img.resize((cw,ch),Image.Resampling.LANCZOS),(x,118))
 tag='Original native geometry & source light' if key=='stock' else f'{j["originalDisplayPostprocessPixelDifference"][key]["pixelsRGB8"]:,} actual display pixels changed ≥8'
 dr.text((x,124+ch),tag,font=font(15),fill='#a8bfc6')
canvas.save(dst,quality=96,subsampling=0)
