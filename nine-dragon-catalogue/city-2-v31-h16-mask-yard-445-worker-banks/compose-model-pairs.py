"""Board real source owner matched isolated CPU stock/candidate GLB pairs."""
from pathlib import Path
import json,sys
from PIL import Image,ImageDraw,ImageFont
P,W=map(Path,sys.argv[1:3]);rows=json.load(open(P/'representatives.json'))
font='/usr/share/fonts/truetype/dejavu/DejaVuSans';title=ImageFont.truetype(font+'-Bold.ttf',37);h=ImageFont.truetype(font+'-Bold.ttf',26);regular=ImageFont.truetype(font+'.ttf',22);small=ImageFont.truetype(font+'.ttf',18)
names={
 '01-mask-yard-arc-foundation-plinth':'Lowest outer arc — double-section foundation course',
 '02-mask-yard-arc-lower-rainscreen':'Tall lower arc — split vertical fluted rainscreen',
 '03-mask-yard-arc-gallery-fascia':'Middle gallery — recessed fascia and bearing belt',
 '04-mask-yard-arc-upper-crown':'Upper arc — weather cap and vertical rain-screen',
 '05-mask-yard-radial-gallery-pier':'Narrow gallery radial wall — paired service rebates',
 '06-mask-yard-radial-crown-pier':'Narrow crown radial wall — stepped concrete flutes',
 '07-mask-yard-bridge-house-spandrel':'Short phase68 dwelling — guarded balcony spandrel',
 '08-mask-yard-bridge-house-jambs':'Tall phase68 dwelling — wide jamb reveal',
 '09-mask-yard-upper-court-house-bays':'Upper phase68 court dwelling — casement recess',
 '10-mask-yard-upper-crown-house':'Highest phase68 dwelling — triple-section cassette'
}
for j in range((len(rows)+2)//3):
 # Order conceptual model systems rather than generated first-hit ordering.
 subset=sorted(enumerate(rows),key=lambda r:r[1]['design'])[j*3:(j+1)*3]
 height=145+len(subset)*438+66;C=Image.new('RGB',(1540,height),(17,24,33));d=ImageDraw.Draw(C)
 d.text((28,20),f'MASK YARD VISTA / EXISTING COMPLETE MODEL FAMILIES 0{j+1}',font=title,fill=(241,214,155))
 d.text((28,67),'Same source owner dimensions, exact stock top/bottom. Window identities guarded. ',font=regular,fill=(221,231,236))
 d.text((28,103),'CURRENT STOCK MODEL',font=h,fill=(193,216,230));d.text((778,103),'PROPOSED SOURCE-FITTED MODEL',font=h,fill=(241,214,155))
 for k,(i,r) in enumerate(subset):
  y=145+k*438;name=names[r['design']];d.text((28,y),name,font=h,fill=(229,236,239))
  s=r['source'];dims=' × '.join(f'{2*x:.2f}' for x in s['half'])
  d.text((28,y+33),f"Source piece {s['piece']} • {dims} m • 12 → {r['triangles']} triangles",font=small,fill=(187,209,223))
  for x,stage in ((28,'stock'),(778,'candidate')):
   im=Image.open(W/f'model-{i}-{stage}.png').convert('RGB');im.thumbnail((720,369),Image.Resampling.LANCZOS);C.paste(im,(x+(720-im.width)//2,y+63))
 d.text((28,height-54),'Actual complete source-fitted GLBs, same isolated CPU model camera/lighting; not gameplay.',font=small,fill=(224,186,119))
 C.save(P/f'04-mask-yard-model-families-0{j+1}.jpg',quality=91,optimize=True)
