"""Create three matched figure pairs; source is actual exported native model geometry."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys
src=Path(sys.argv[1]); dst=Path(sys.argv[2])
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
for i,(state,title,caption,cam) in enumerate([
 ('opening','FIVE CAGES','Turned bamboo feet, carved lids and slender binding bands.','Authored desktop lens'),
 ('pouring','SELECTED CAGE DETAIL','Added lid engraving and tiered turned bamboo profiles; insect unchanged.','Close inspection lens'),
 ('final','COMPLETED ROUND','Raised selected cage shown from a three-quarter inspection angle.','Separate inspection lens'),
]):
 im=Image.new('RGB',(1600,738),(24,30,37)); d=ImageDraw.Draw(im)
 d.text((24,15),f"WEST MARKET  |  CRICKET CAGES  /  {title}",font=font(33),fill=(240,244,246))
 d.text((24,60),f"Isolated native model renders · {cam} · matched framing/light, not gameplay",font=font(21),fill=(174,190,200))
 for j,(variant,label) in enumerate([('stock','STOCK'),('bamboo','CARVED BAMBOO')]):
  a=Image.open(src/f'{variant}-{state}.png').convert('RGB');assert a.size==(1100,688)
  if state=='opening': a=a.crop((125,100,975,632))
  if state=='final': a=a.crop((250,165,930,590))
  x=16+j*792; d.text((x+4,96),label,font=font(22),fill=(240,244,246))
  im.paste(a.resize((776,485),Image.Resampling.LANCZOS),(x,131))
 d.text((24,640),caption,font=font(23),fill=(235,240,242))
 d.text((24,686),'Five existing room placements · five cage variants · no room or gameplay edits',font=font(19),fill=(174,190,200))
 name=f'{i+1:02d}-'+{'opening':'opening','pouring':'detail','final':'completed'}[state]+'.jpg';im.save(dst/name,quality=92)
