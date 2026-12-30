"""Label the identical-camera source-native CPU render pair; leave original render pixels available in work."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import subprocess,sys
work=Path(sys.argv[1]); out=Path(sys.argv[2])
font_dir=Path('/usr/share/fonts/truetype/dejavu')
font=lambda size:ImageFont.truetype(str(font_dir/'DejaVuSans.ttf'),size)
bold=lambda size:ImageFont.truetype(str(font_dir/'DejaVuSans-Bold.ttf'),size)
images=[]
for name in ('stock','candidate-fixed' if (work/'candidate-fixed.receipt.json').exists() else 'candidate'):
    src=work/f'{name}-gorge.png'; denoise=work/f'{name}-gorge-denoise.png'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-threads','2','-i',str(src),'-vf','nlmeans=s=3:p=5:r=9','-frames:v','1',str(denoise)],check=True)
    images.append(Image.open(denoise).convert('RGB'))
w,h=images[0].size
assert all(i.size==(w,h) for i in images)
margin=28;gap=18
sheet=Image.new('RGB',(2*w+2*margin+gap,h+160),(16,24,27));d=ImageDraw.Draw(sheet)
d.text((margin,16),'BLACK STREETS / EXISTING GORGE',fill=(232,236,226),font=bold(31))
d.text((margin,57),'Far-bank architectural replacement  •  fixed camera, lighting and 24-sample native geometry renders',fill=(175,189,185),font=font(19))
for ix,(name,pic) in enumerate(zip(('01  STOCK GAME GEOMETRY','02  OFF-BY-DEFAULT ART CANDIDATE'),images)):
    x=margin+ix*(w+gap);sheet.paste(pic,(x,91));d.text((x,91+h+8),name,fill=(225,232,229),font=bold(21))
d.text((margin,91+h+38),'Actual Three.js source meshes; approximate scan-mean shading / matched noise reduction. NOT a gameplay capture.',fill=(175,189,185),font=font(16))
sheet.save(out,quality=95,subsampling=0,optimize=True)
