from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,sys
p=Path(sys.argv[1]); dest=Path(sys.argv[2]);variant=sys.argv[3];subtitle=sys.argv[4]; crop=tuple(map(int,sys.argv[5].split(','))) if len(sys.argv)>5 else None
def ff(n,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',n)
data=json.loads((p/'actual-land-validation.json').read_text());v=data['variants'][variant];
a=Image.open(p/'stock-a.png').convert('RGB');b=Image.open(p/(variant+'.png')).convert('RGB')
if crop:a=a.crop(crop);b=b.crop(crop)
w,h=a.size;scale=max(1,round(1000/w,2)) if crop else .82
if crop and scale>1.4:scale=1.4
w,h=round(w*scale),round(h*scale);a=a.resize((w,h),Image.Resampling.LANCZOS);b=b.resize((w,h),Image.Resampling.LANCZOS)
pad=24;gap=18;can=Image.new('RGB',(w*2+pad*2+gap,h+155),(18,25,33));d=ImageDraw.Draw(can)
title='NINE DRAGON CITY 2  /  '+data['lens'].replace('golden-','').replace('-',' ').upper()+('' if v['strictPass'] else '  ·  DIAGNOSTIC HOLD')
d.text((pad,14),title,font=ff(30,True),fill=(234,241,245));d.text((pad,52),subtitle+'  |  Exact authored camera'+(' · matched detail crop' if crop else ''),font=ff(19),fill=(164,180,190))
d.text((pad,82),'01   EXISTING STOCK',font=ff(21,True),fill=(237,239,239));d.text((pad+w+gap,82),'02   ORIGINAL TERRAIN • NEW MATERIAL',font=ff(21,True),fill=(250,222,159))
can.paste(a,(pad,110));can.paste(b,(pad+w+gap,110))
line=f'{v["raw"]["significant8"]:,} changed ≥8/255 native pixels  ·  {v["rawOutsideEligibleChanged"]} off-guard  ·  original geometry GPU bytes exact  ·  actual source subset, not gameplay' if v['strictPass'] else f'{v["raw"]["significant8"]:,} significant native pixels  ·  {v["rawOutsideEligibleChanged"]} off-guard  ·  NOT PROMOTED  ·  actual source subset, not gameplay'
d.text((pad,h+118),line,font=ff(18),fill=(202,216,225))
dest.parent.mkdir(parents=True,exist_ok=True);can.save(dest,quality=95,subsampling=0)
