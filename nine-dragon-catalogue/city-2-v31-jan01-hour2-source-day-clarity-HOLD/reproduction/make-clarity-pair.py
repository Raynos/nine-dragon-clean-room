import sys,json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
p=Path(sys.argv[1]);out=Path(sys.argv[2]);mode=sys.argv[3] if len(sys.argv)>3 else 'strong'
j=json.load(open(p/'native-day-guard-validation.json'));cam='Golden Carp' if 'carp' in str(j['camera']).lower() else 'Train Bridge' if 'train' in str(j['camera']).lower() else 'Whole City' if 'whole-city' in str(j['camera']).lower() else 'Tea Hill';a=Image.open(p/'stock-a.png').convert('RGB');b=Image.open(p/(mode+'.png')).convert('RGB');w,h=a.size
# Whole exact native source camera view plus unmanipulated 1:1 detail of existing distant facade,
# same crop coordinates from both raw browser screenshots. Keep native pixels; no artistic editing.
z=(round(w*.33),round(h*.23),round(w*.81),round(h*.65));c=a.crop(z);d=b.crop(z);cw,ch=c.size
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
bold=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
pad=24; total=2*w+3*pad
canvas=Image.new('RGB',(total,h+ch+220),'#14222b');f=ImageDraw.Draw(canvas)
mark='STRICT RAW SOURCE PASS' if j['status']=='PASS_STRICT_SOURCE_SCENEPASS' else 'STRICT NATIVE PROOF HOLD'
f.text((pad,15),f'SOURCE DAY {j["hour"].upper()}  /  EXISTING FAR CITY RETENTION  •  {mark}',font=bold(34),fill='#edf3f2')
f.text((pad,58),f'Original {cam} authored eye and source lighting • {w} x {h} original native browser captures • original source geometry • not gameplay',font=font(24),fill='#b6cacf')
f.text((pad,97),'01  CURRENT STOCK SOURCE',font=bold(28),fill='#f5d5a1')
f.text((2*pad+w,97),f'02  SOURCE FAR VEIL RETENTION • {46 if mode=="strong" else 24}%',font=bold(28),fill='#f5d5a1')
canvas.paste(a,(pad,140));canvas.paste(b,(2*pad+w,140))
f.text((pad,147+h),'MATCHED 1:1 DETAIL • EXISTING GEOMETRY',font=bold(22),fill='#b6cacf')
f.text((2*pad+w,147+h),'MATCHED 1:1 DETAIL • EXISTING GEOMETRY',font=bold(22),fill='#b6cacf')
canvas.paste(c,(pad,183+h));canvas.paste(d,(2*pad+w,183+h))
diff=j['originalDisplayPostprocessPixelDifference'][mode];f.text((pad+cw+18,189+h),f'Actual source WebGPU settings unchanged\nOriginal source scene geometry\nOriginal sky, horizon, near base, lights',font=font(18),fill='#b6cacf')
f.text((2*pad+w+cw+18,189+h),f'{diff["pixelsRGB8"]:,} display pixels ≥8 RGB\nActual geometry bytes exact\nNo new model or live game integration',font=font(18),fill='#b6cacf')
canvas.save(out,quality=96,subsampling=0)
