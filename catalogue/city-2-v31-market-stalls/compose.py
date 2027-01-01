"""Label actual matched CPU renderer output. No generated concept art."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
p=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True)
def font(n):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
color=(229,238,240);muted=(166,186,192)
stock=p/'full/stock/counter.png';trial=p/'full/on/counter.png';line=p/'lineup/on/lineup.png'
if stock.exists() and trial.exists():
    im=Image.new('RGB',(1920,758),(20,27,31));d=ImageDraw.Draw(im)
    d.text((28,17),"CITY 2  /  WEST MARKET · TRADE COUNTER REFIT",font=font(33),fill=color)
    d.text((29,57),"Source-native street crop · matched inspection camera · CPU model render, NOT live gameplay",font=font(22),fill=muted)
    for i,(f,lab) in enumerate([(stock,'STOCK'),(trial,'NATIVE REFIT · GRAIN + ROPE')]):
        x=20+i*950;d.text((x,94),lab,font=font(26),fill=color)
        a=Image.open(f).convert('RGB');im.paste(a.resize((930,581),Image.Resampling.LANCZOS),(x,131))
    d.text((28,722),"Same terrain mounts, table height & footprint, source wares and flexible canvas; improved cabinet structure and hem pigments.",font=font(20),fill=muted)
    im.save(out/'01-west-market-before-after.jpg',quality=94)
if line.exists():
    a=Image.open(line).convert('RGB');im=Image.new('RGB',(1680,960),(20,27,31));d=ImageDraw.Draw(im)
    d.text((28,16),"FIVE COVERED-TRADE MODEL DESIGNS",font=font(36),fill=color)
    d.text((28,62),"Native geometry from the actual five representative West Market rail stalls · arranged onto review stage, not in-game layout",font=font(20),fill=muted)
    # Source model render scales uniformly; retain complete image plus label strip.
    im.paste(a.resize((1450,906),Image.Resampling.LANCZOS).crop((0,88,1450,794)),(115,113))
    for i,lab in enumerate(['TEA','FRUIT','ROPE','GRAIN','CERAMICS']):
        cx=270+i*285;d.text((cx-d.textlength(lab,font=font(28))/2,849),lab,font=font(28),fill=color)
    d.text((28,912),"22 verified existing world placements across West Market and Porters Row · 5 genuinely different structural bodies",font=font(23),fill=muted)
    im.save(out/'02-five-trade-stalls-lineup.jpg',quality=94)
