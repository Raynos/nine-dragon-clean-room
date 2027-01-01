"""Create one labeled before/after board from the matched offline screenshots."""
import sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
src=Path(sys.argv[1]);dst=Path(sys.argv[2])
ims=[Image.open(src/(stage+'-final.png')).convert('RGB') for stage in ('stock','candidate')]
assert ims[0].size==ims[1].size
w,h=ims[0].size
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
big=ImageFont.truetype(bold,36);title=ImageFont.truetype(bold,25);small=ImageFont.truetype(font,19)
# Stack, because the five source silhouettes must remain large enough to inspect on a phone.
pad=24;header=90;cap=44;between=16;foot=70
out=Image.new('RGB',(w+pad*2,header+(h+cap)*2+between+foot),(18,26,32));d=ImageDraw.Draw(out)
d.text((pad,19),'ENGINE ROW  /  EXISTING WIND ENGINES',font=big,fill=(241,232,217))
d.text((pad,62),'Current main 1ff66fe  •  5 exact source anchors  •  25 module placements',font=small,fill=(173,194,201))
labels=[('01  /  Stock far geometry','No rotor silhouettes in the 45 packed engine rows'),('02  /  Native far-tier model candidate','Five original windwheels recovered; unchanged foreground & cliff geometry')]
for i,(im,(label,note)) in enumerate(zip(ims,labels)):
 y=header+i*(h+cap+between)
 d.rectangle((pad,y,pad+w,y+cap),fill=(31,47,54))
 d.text((pad+13,y+9),label,font=title,fill=(238,228,212))
 b=d.textbbox((0,0),note,font=small);d.text((pad+w-(b[2]-b[0])-14,y+13),note,font=small,fill=(195,211,211))
 out.paste(im,(pad,y+cap))
y=header+(h+cap)*2+between+18
d.text((pad,y),'Matched offline CPU source-model inspection, not gameplay or the game renderer.',font=small,fill=(231,197,149))
d.text((pad,y+26),'Same camera / light / local packed context; art candidates not integrated. No gameplay or collision changes.',font=small,fill=(172,189,191))
out.save(dst,quality=94,subsampling=0,optimize=True)
