from PIL import Image,ImageDraw,ImageFont
import json,pathlib
R=pathlib.Path(__file__).resolve().parents[1]; M=R/'model-renders'; d=json.loads((R/'models/model-validation.json').read_text())
reg='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
for index in range(3):
 rows=d['assets'][index*4:index*4+4]; w,h=912,370; W=w*2+52 if len(rows)>2 else w*len(rows)+26; H=h*((len(rows)+1)//2)+125
 b=Image.new('RGB',(W,H),'#121c23');p=ImageDraw.Draw(b)
 p.text((24,18),f"Nine Dragon City 2   |   source-fitted rooftop architecture   {index+1}/3",font=ImageFont.truetype(bold,30),fill='#f7f5ef')
 p.text((24,59),"Native stock coarse geometry vs candidate GLB • matched Blender model QA, not gameplay • current source original envelopes",font=ImageFont.truetype(reg,18),fill='#bed1d4')
 for i,a in enumerate(rows):
  x=16+(i%2)*(w+12); y=110+(i//2)*h
  p.text((x+6,y-8), f"{a['family'].upper()}   |   row {a['sourceRowIndex']} · {a['stockTriangles']} → {a['candidateTriangles']} tris",font=ImageFont.truetype(bold,19),fill='#f4f2e9')
  for j,k in enumerate(('stock','candidate')):
   f=M/(a['file'].replace('.glb',f'-{k}.png'));b.paste(Image.open(f).convert('RGB'),(x+j*454,y+22))
   p.rectangle((x+j*454+7,y+29,x+j*454+110,y+53),fill='#18252e')
   p.text((x+j*454+12,y+32),k.upper(),font=ImageFont.truetype(bold,15),fill='#e7ddce' if j==0 else '#91c9b5')
 b.save(M/f'roof-models-board-{index+1}.jpg',quality=94,subsampling=0)
