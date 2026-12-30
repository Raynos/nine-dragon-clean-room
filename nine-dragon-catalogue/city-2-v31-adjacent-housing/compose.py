"""Label matched stock and relief arms; only photographs actually rendered, no fabricated visual evidence."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import math,sys
work,pub=map(Path,sys.argv[1:3])
fonts=Path('/usr/share/fonts/truetype/dejavu')
def f(sz,b=False): return ImageFont.truetype(str(fonts/('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf')),sz)
specs={'21788':(2639,'CANYON',[3.8,281,132],[-129.007,270.55,-108.778],67,212),'21893':(2649,'TERRACE',[240.4,425.1,-17.7],[-219.624,353.75,-18.853],50,255)}
for piece in specs:
    paths=[work/f'{piece}-{arm}.png' for arm in ['stock','trial']]
    if not all(p.is_file() for p in paths): continue
    imgs=[Image.open(s).convert('RGB') for s in paths]
    w,h=imgs[0].size
    assert imgs[1].size==(w,h)
    pad=26; head=192; footer=98
    x=Image.new('RGB',(2*w+3*pad,h+head+footer),(20,29,34)); d=ImageDraw.Draw(x)
    group,eye,cam,ctr,n,windows=specs[piece]
    fc=(247,242,227); soft=(159,178,182); orange=(230,169,99)
    d.text((pad,17),'NINE DRAGON CITY 2   /   EXISTING HOUSING',font=f(27,True),fill=orange)
    d.text((pad,60),f'{eye}  /  Group {group}   •   Native piece {piece}',font=f(35,True),fill=fc)
    d.text((pad,112),f'Actual source eye: {math.dist(cam,ctr):.0f} m to centre   |   {windows} existing window / balcony views   |   pin f6f01b6',font=f(22),fill=soft)
    d.text((pad,155),'01   /   STOCK SOURCE',font=f(23,True),fill=fc)
    d.text((w+2*pad,155),f'02   /   FITTED RELIEF  •  {n} modules',font=f(23,True),fill=fc)
    x.paste(imgs[0],(pad,head));x.paste(imgs[1],(w+2*pad,head))
    d.text((pad,head+h+16),'OFFLINE MODEL COMPARISON   ·   NOT GAMEPLAY',font=f(24,True),fill=orange)
    d.text((pad,head+h+54),'Matched light and re-aimed crop; native local stock geometry + nominal CPU window proxy. No live shader or terrain.',font=f(20),fill=soft)
    out=pub/f'{piece}-adjacent-housing-comparison.jpg';x.save(out,quality=92,subsampling=0,optimize=True);print(out)
