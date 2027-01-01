"""Board real source owner matched isolated CPU stock/candidate GLB pairs."""
from pathlib import Path
import json,sys
from PIL import Image,ImageDraw,ImageFont
P,W=map(Path,sys.argv[1:3]);rows=json.load(open(P/'representatives.json'))
font='/usr/share/fonts/truetype/dejavu/DejaVuSans';title=ImageFont.truetype(font+'-Bold.ttf',37);h=ImageFont.truetype(font+'-Bold.ttf',26);regular=ImageFont.truetype(font+'.ttf',22);small=ImageFont.truetype(font+'.ttf',18)
names={
 '01-tall-backwall-gallery-spines':'Tall existing backwall — fluted service spine',
 '02-bridge-backwall-fascia':'Thin bridge flank — paired fascia belt',
 '03-upper-compact-six-metre-housing':'Compact phase71 dwelling — inset bay jambs',
 '04-upper-wide-housing-rainscreen':'Broad phase71 dwelling — service rainscreen',
 '05-upper-short-floor-spandrel':'Short phase71 dwelling — stepped spandrel',
 '06-upper-wide-short-housing-fascia':'Wide short phase71 dwelling — bearing fascia',
 '07-court-high-housing-pilasters':'Tall phase68 court housing — weather cap and pilasters',
 '08-court-low-housing-galleries':'Lower phase68 dwelling — stepped pier cassette',
 '09-crown-compact-and-low-housing':'Upper phase68 dwelling — crown lip cassette',
 '10-tall-occupied-service-spines':'Tall phase68 occupied tower — service spines',
 '11-high-phase72-terrace-panels':'High phase72 terrace — cast plinth panels',
 '12-phase64-tall-gallery-shell':'Tall phase64 dwelling — gallery jamb reveal',
 '13-phase64-compact-house':'Compact phase64 dwelling — protected casement reveal',
}
for j in range((len(rows)+2)//3):
 # Order conceptual model systems rather than generated first-hit ordering.
 subset=sorted(enumerate(rows),key=lambda r:r[1]['design'])[j*3:(j+1)*3]
 height=145+len(subset)*438+66;C=Image.new('RGB',(1540,height),(17,24,33));d=ImageDraw.Draw(C)
 d.text((28,20),f'CROSS-DISTRICT HOUSING / EXISTING COMPLETE MODEL FAMILIES 0{j+1}',font=title,fill=(241,214,155))
 d.text((28,67),'Same source owner dimensions, exact stock top/bottom. Window identities guarded. ',font=regular,fill=(221,231,236))
 d.text((28,103),'CURRENT STOCK MODEL',font=h,fill=(193,216,230));d.text((778,103),'PROPOSED SOURCE-FITTED MODEL',font=h,fill=(241,214,155))
 for k,(i,r) in enumerate(subset):
  y=145+k*438;name=r['design'][3:].replace('-',' ').title();d.text((28,y),name,font=h,fill=(229,236,239))
  s=r['source'];dims=' × '.join(f'{2*x:.2f}' for x in s['half'])
  d.text((28,y+33),f"Source piece {s['piece']} • {dims} m • 12 → {r['triangles']} triangles",font=small,fill=(187,209,223))
  for x,stage in ((28,'stock'),(778,'candidate')):
   im=Image.open(W/f'model-{i}-{stage}.png').convert('RGB');im.thumbnail((720,369),Image.Resampling.LANCZOS);C.paste(im,(x+(720-im.width)//2,y+63))
 d.text((28,height-54),'Actual complete source-fitted GLBs, same isolated CPU model camera/lighting; not gameplay.',font=small,fill=(224,186,119))
 C.save(P/f'04-worker-a-model-families-0{j+1}.jpg',quality=91,optimize=True)
