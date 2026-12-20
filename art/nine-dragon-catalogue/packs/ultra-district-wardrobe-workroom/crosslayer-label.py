from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
R=Path(__file__).resolve().parent/'proof';p=R/'06-stacked-pair.raw.jpg';im=Image.open(p).convert('RGB');w,h=im.size;o=Image.new('RGB',(w,h+101),(27,43,43));o.paste(im);d=ImageDraw.Draw(o)
def f(n,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold'if b else '')+'.ttf',n)
d.rectangle((0,h,w,h+3),fill=(182,146,86));d.text((20,h+10),'One apron, two complete combinations',font=f(24,1),fill='#F2EBD6');d.text((20,h+49),'Stone Steps cotton + West Market apron (idle)   /   Pear Garden wrap + West Market apron (walk)',font=f(16),fill='#DEDFCF');d.text((20,h+77),'Actual wearable GLBs rebound to one matching 53-joint skeleton per outfit. Selected poses, not blanket fit clearance.',font=f(14),fill='#AEC9BB');d.text((w-20,h+23),'WARDROBE WORKROOM  /  NATIVE 3D',font=f(12,1),anchor='ra',fill='#CDAF7F');o.save(R/'06-stacked-pair.jpg',quality=93,subsampling=0)
