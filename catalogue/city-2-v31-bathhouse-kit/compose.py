"""Matched comparison at the actual room coordinates; source-native geometry, CPU review."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
src=Path(sys.argv[1]);dst=Path(sys.argv[2]);font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
for ix,(district,caption,bench,sub) in enumerate([
 ('the-well','THE WELL / SECOND BUCKET','STONE WAITING BENCH','Cedar bath, copper-banded hot-water vat, glazed trough, bench and cotton rail'),
 ('foundry','FOUNDRY / SOOT OFF','TIMBER WAITING BENCH','Same five local placements, mirrored plan and slatted waiting bench'),
]):
 files=[src/f'{variant}-{district}.png' for variant in ['stock','cedar']]
 if not all(f.exists() for f in files): continue
 im=Image.new('RGB',(1880,886),(23,31,40));d=ImageDraw.Draw(im)
 d.text((24,15),f'NINE DRAGON CITY 2   /   {caption}',font=font(34),fill=(244,244,239))
 d.text((26,65),'Existing 4.4 × 3.3 m bathhouse • exact room/card geometry and game scans • cutaway model render, not gameplay',font=font(22),fill=(183,199,209))
 for i,(variant,f) in enumerate(zip(['STOCK ROOM','CEDAR / COPPER REWORK'],files)):
  xx=18+i*940
  d.text((xx+8,109),variant,font=font(24),fill=(240,240,240))
  a=Image.open(f).convert('RGB');assert a.size==(960,704)
  im.paste(a.resize((924,676),Image.Resampling.LANCZOS),(xx,145))
 d.text((28,836),sub,font=font(24),fill=(232,235,238))
 im.save(dst/f'{ix+1:02d}-{district}-bathhouse.jpg',quality=94,subsampling=0)
# Second room can be reviewed as one new room render when CPU time does not
# permit a second full comparison. It is not presented as A/B in that case.
f=src/'cedar-foundry.png'
if f.exists() and not (src/'stock-foundry.png').exists():
 a=Image.open(f).convert('RGB');assert a.size==(960,704)
 im=Image.new('RGB',(1000,844),(23,31,40));d=ImageDraw.Draw(im)
 d.text((25,16),'FOUNDRY  /  SOOT OFF',font=font(36),fill=(244,244,239))
 d.text((25,62),'Existing mirrored bathhouse • candidate native model render, not gameplay',font=font(21),fill=(180,199,209))
 im.paste(a,(20,100))
 d.text((20,813),'Slatted bench • copper vat • glazed trough • cedar bath • towel rail',font=font(20),fill=(232,235,238))
 im.save(dst/'02-foundry-bathhouse.jpg',quality=94,subsampling=0)
