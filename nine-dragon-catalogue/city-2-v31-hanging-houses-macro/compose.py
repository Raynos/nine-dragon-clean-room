"""Matched native source model evidence, exactly the same crops/lenses within each comparison."""
import sys,json,pathlib
from PIL import Image,ImageDraw,ImageFont
P=pathlib.Path(sys.argv[1]);O=pathlib.Path(sys.argv[2]);mode=sys.argv[3]
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda n,b=False:ImageFont.truetype(B if b else F,n)
bg=(18,29,35);ink=(240,244,243);soft=(164,185,189);accent=(247,194,116)
if mode in ['carp','hanging','material']:
 arr=['route-stock.png','route-trial.png']
 heads=['01   STOCK','02   FITTED GEOMETRY']
 title='HANGING HOUSES  /  EXISTING TOWER 2648'
 subtitle='Carp-on-cables · actual authored source lens, fixed FOV 50°' if mode!='hanging' else 'Hanging Houses · actual authored source lens, fixed FOV 54°'
 if mode=='material':arr+=['route-material.png'];heads+=['03   GEOMETRY + WALL TONING']
 images=[Image.open(P/v).convert('RGB') for v in arr]
 route='carp' if mode!='hanging' else 'hanging';receipt=json.load(open(O/(route+'-visibility.json')))
 b=receipt['results'][0]['frameBounds'];scale=images[0].width/1440
 crop=(max(0,int(b[0]*scale)-15),max(0,int(b[1]*scale)-14),min(images[0].width,int(b[2]*scale)+15),min(images[0].height,int(b[3]*scale)+14))
 cols=len(images);pw=680 if cols==2 else 560;pad=25;H=1050;W=pad+(pw+pad)*cols
 im=Image.new('RGB',(W,H),bg);draw=ImageDraw.Draw(im)
 draw.text((pad,17),title,font=font(35,True),fill=ink);draw.text((pad,67),subtitle+' · current main b0ec1b3',font=font(21),fill=soft)
 for i,(a,head) in enumerate(zip(images,heads)):
  x=pad+i*(pw+pad);draw.text((x,113),head,font=font(24,True),fill=ink)
  h0=round(pw*a.height/a.width);im.paste(a.resize((pw,h0),Image.Resampling.LANCZOS),(x,150))
  f=pw/a.width;draw.rectangle(tuple(int(v*f+(x if j%2==0 else 150)) for j,v in enumerate(crop)),outline=accent,width=2)
  y0=150+h0+17;draw.text((x,y0),'Same exact source-pixel crop / enlarged',font=font(17),fill=soft)
  c=a.crop(crop);ch=H-y0-86;cw=round(ch*c.width/c.height);im.paste(c.resize((cw,ch),Image.Resampling.LANCZOS),(x+(pw-cw)//2,y0+27))
 n=receipt['results'][0]['totalVisible'];thumb=receipt['results'][1]['totalVisible']
 if mode=='material':
  mr=json.load(open(O/'carp-material-visibility.json'))['results'];msg=f'{n:,} geometry first-hit rays + {mr[0]["totalVisibleNonzeroAlphaSamples"]:,} nonzero-alpha wall rays  |  5 designs / 69 fields'
 else:msg=f'{n:,} source-lens first-hit candidate rays, {thumb} at 160px  |  5 designs / 69 fields'
 draw.text((pad,H-55),msg,font=font(18,True),fill=accent)
 draw.text((pad,H-32),'OFFLINE source-native coarse geometry + CPU aperture mask proxy. NOT GAMEPLAY.',font=font(17,True),fill=accent)
 im.save(O/({'carp':'01-carp-source-lens.jpg','hanging':'02-hanging-source-lens.jpg','material':'04-carp-optional-wall-treatment.jpg'}[mode]),quality=92,subsampling=0)
else:
 a=Image.open(P/'21891-stock.png').convert('RGB');b=Image.open(P/'21891-trial.png').convert('RGB')
 W,H=1500,1100;im=Image.new('RGB',(W,H),bg);draw=ImageDraw.Draw(im)
 draw.text((25,16),'TOWER 2648  /  5 MACRO ARCHITECTURAL FIELDS',font=font(38,True),fill=ink)
 draw.text((25,68),'Original source shell · Carp-on-cables eye re-aimed to inspect geometry (NOT stock FOV)',font=font(22),fill=soft)
 for i,(p,label) in enumerate([(a,'01   NATIVE SOURCE STOCK'),(b,'02   FORMED MASS / BLANK WALL AREAS')]):
  x=25+i*735;draw.text((x,112),label,font=font(25,True),fill=ink);crop=p.copy();crop.thumbnail((710,885),Image.Resampling.LANCZOS);im.paste(crop,(x+(710-crop.width)//2,151))
 draw.text((25,H-44),'385.53 m² fitted opaque-wall footprint / all source openings held  |  OFFLINE MODEL QA, NOT PLAYABLE GAME CAPTURE',font=font(20,True),fill=accent)
 im.save(O/'03-tower2648-detail.jpg',quality=93,subsampling=0)
