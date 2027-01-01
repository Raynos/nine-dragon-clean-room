"""Create three matched figure pairs; source is actual exported native model geometry."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import sys
src=Path(sys.argv[1]); dst=Path(sys.argv[2])
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
for i,(state,title,caption,cam) in enumerate([
 ('opening','EMPTY CUPS','Lacquer edge and blue porcelain cup profiles.','Authored desktop lens'),
 ('pouring','TEA POUR IN MOTION','Unchanged stream and fill rules; red line now placed on the inner cup contour.','Authored desktop lens'),
 ('final','ALL THREE CUPS FILLED','Elevated inspection of the tray, lid, cobalt bands and three filled cups.','Separate inspection lens'),
]):
 im=Image.new('RGB',(1600,738),(24,30,37)); d=ImageDraw.Draw(im)
 d.text((24,15),f"BIRD MARKET  |  TEA SERVICE  /  {title}",font=font(33),fill=(240,244,246))
 d.text((24,60),f"Isolated native model renders · {cam} · matched lighting, not gameplay",font=font(21),fill=(174,190,200))
 for j,(variant,label) in enumerate([('stock','STOCK'),('porcelain','PORCELAIN / LACQUER')]):
  a=Image.open(src/f'{variant}-{state}.png').convert('RGB');assert a.size==(1100,688)
  x=16+j*792; d.text((x+4,96),label,font=font(22),fill=(240,244,246))
  im.paste(a.resize((776,485),Image.Resampling.LANCZOS),(x,131))
 d.text((24,640),caption,font=font(23),fill=(235,240,242))
 d.text((24,686),'Six existing room placements · only two named mesh parts change · no room or gameplay edits',font=font(19),fill=(174,190,200))
 name=f'{i+1:02d}-{state if state!="final" else "completed"}.jpg';im.save(dst/name,quality=92)
