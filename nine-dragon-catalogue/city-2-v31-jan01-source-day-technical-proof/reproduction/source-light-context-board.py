#!/usr/bin/env python3
from PIL import Image,ImageDraw,ImageFont
import hashlib,json
from pathlib import Path
import sys
peer=Path(sys.argv[1]);day=Path(sys.argv[2]);out=Path(sys.argv[3])
rgba=peer/'stock-a.resolved.rgb';raw=rgba.read_bytes()
receipt=json.loads((peer/'shader-capture-receipt.json').read_text());r=receipt['stock-a']['linear']['resolve'];assert hashlib.sha256(raw).hexdigest()==r['rgbSha256'];dims=(r['displayWidth'],r['displayHeight']);assert len(raw)==dims[0]*dims[1]*3
a=Image.frombytes('RGB',dims,raw)
drec=json.loads((day/'shader-capture-receipt.json').read_text());f=day/'stock-a.png';assert hashlib.sha256(f.read_bytes()).hexdigest()==next(x['sha256'] for x in drec['images'] if x['name']==f.name)
b=Image.open(f).convert('RGB');assert b.size==a.size
w,h=a.size;g=20;top=140;bottom=93;im=Image.new('RGB',(w*2+g*3,h+top+bottom),(18,24,31));d=ImageDraw.Draw(im);F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n);B=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
d.text((g,18),'NINE DRAGON | WHY DIAGNOSTIC GRAY IS NOT GAME LIGHT',font=B(27),fill=(240,242,235))
d.text((g,56),'Same actual authored Tea Hill camera / original source geometry. Two different visual pipelines.',font=F(17),fill=(171,196,210))
d.text((g,85),'LIGHTING CONTEXT ONLY — NO MODEL OR MATERIAL CHANGE',font=B(18),fill=(230,186,114))
d.text((g,112),'01 | FIXED SIMPLE LIGHTING, BOX RESOLVED',font=B(16),fill=(225,231,233));d.text((w+g*2,112),'02 | ACTUAL PACKED SOURCE DAY, EVENING',font=B(16),fill=(225,231,233))
im.paste(a,(g,top));im.paste(b,(w+g*2,top))
d.text((g,top+h+12),'Left: actual native source shader and simplified light, derived 640×400 from exact 1280×800 source samples.',font=F(15),fill=(212,224,234));d.text((g,top+h+36),'Right: actual native source Day 640×400: source sky, fog, sun, baked lamps, water and film.',font=F(15),fill=(212,224,234));d.text((g,top+h+60),'Both source renderer subsets; no live district dressing, full-game screenshot or installed change.',font=F(14),fill=(157,177,196));im.save(out,quality=94,subsampling=0)
json.dump({'scope':'same source geometry and authored camera, different renderer illumination/film and different sample policies; not a material or geometry comparison','leftExactDerivedSHA256':r['rgbSha256'],'rightRawSHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'nativeLeft':[1280,800],'nativeRight':list(b.size),'displayEach':list(a.size)},open(out.with_suffix('.json'),'w'),indent=2)
