"""Matched modelling view pair. Both assets use the same measured cliff and same inspection camera & light."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
src,dst=map(Path,sys.argv[1:])
font=lambda size: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size)
pairs=[
 ('overview','HANGING VILLAGE / EXISTING CLIFF HOUSING','PACKED GEOMETRY (WINDOW SHADER OMITTED)','CANDIDATE FAR SURFACE MODELS',
 '27 verified house addresses / 205 packed rows. Five parametric surface families, not new buildings.'),
 ('undercliff','HANGING VILLAGE / UNDER-TERRACE INSPECTION','PACKED GEOMETRY (WINDOW SHADER OMITTED)','CANDIDATE MIDDLE SURFACE MODELS',
 'Lower support pairs and the exact roof / wall / gallery envelope. No physical or traversal changes.')
]
for k,(name,title,left,right,caption) in enumerate(pairs,1):
 a,b=src/(name+'-stock.png'),src/(name+('-far.png' if k==1 else '-mid.png'))
 if not a.exists() or not b.exists():continue
 im=Image.new('RGB',(2120,860),(21,28,32));d=ImageDraw.Draw(im)
 d.text((30,14),title,font=font(34),fill=(239,243,244))
 d.text((30,60),'OFFLINE NATIVE GEOMETRY MODEL INSPECTION · MATCHED CAMERA & LIGHT · NOT GAMEPLAY',font=font(21),fill=(181,196,204))
 for i,(p,label) in enumerate([(a,left),(b,right)]):
  image=Image.open(p).convert('RGB'); x=20+i*1058
  image=image.resize((1028,685),Image.Resampling.LANCZOS);d.text((x,106),label,font=font(22),fill=(232,235,238))
  im.paste(image,(x,140))
 d.text((20,830),caption,font=font(20),fill=(218,225,231))
 im.save(dst/('%02d-'%k+name+'.jpg'),quality=92)
