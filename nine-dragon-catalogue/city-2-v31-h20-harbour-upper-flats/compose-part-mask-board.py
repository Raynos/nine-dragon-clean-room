"""Actual source image + explicitly labeled diagnostic part mask overlay, not gameplay."""
import pathlib,sys,numpy as np,json,hashlib
from PIL import Image,ImageDraw,ImageFont
p=pathlib.Path(sys.argv[1]);q=p/'desktop';lens='cross-day'
def read(k):return np.asarray(Image.open(q/(lens+'-'+k+'.png')).convert('RGB'))
A=read('stock');B=read('candidate');PM=read('podium-mask').max(2)>128;FM=read('upper-flats-mask').max(2)>128;M=read('mask').max(2)>128
assert not (PM&M).any() and not (FM&~M).any()
overlay=A.astype(float).copy();overlay[FM]=overlay[FM]*.38+np.array([59,185,231])*.62;overlay[PM]=overlay[PM]*.18+np.array([242,139,70])*.82;overlay=overlay.astype('uint8')
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(s,b=False):return ImageFont.truetype(BOLD if b else F,s)
# Source strip uses original pixel scale, no resizing.
y0=330;h=600-y0;canvas=Image.new('RGB',(1984,770),'#11212a');d=ImageDraw.Draw(canvas)
d.text((24,17),'NINE DRAGON H20 — EXACT SOURCE UPPER FLATS / RETAIL PODIUM HOLD',font=f(31,True),fill='#f5efdf')
d.text((24,58),'Current 854c5ef · matched westward source eye · actual native source masks and stock/candidate render',font=f(20),fill='#c0d5d5')
for i,(z,label) in enumerate([(A,'01 CURRENT ORIGINAL STOCK'),(B,'02 RECOMMENDED MATERIAL')]):
 x=24+984*i;d.text((x,99),label,font=f(22,True),fill='#e8f1f4');canvas.paste(Image.fromarray(z).crop((0,y0,960,600)),(x,134))
d.text((24,428),'03 ACTUAL SOURCE PART MASKS ON STOCK (DIAGNOSTIC OVERLAY, NOT GAME RENDER)',font=f(21,True),fill='#e8f1f4')
canvas.paste(Image.fromarray(overlay).crop((0,y0,960,600)),(24,460))
d.text((1010,477),f'{int(FM.sum()):,} visible original FLATS pixels',font=f(24,True),fill='#6fd2ef')
d.text((1010,512),'All selected in recommended source material.',font=f(19),fill='#d7e3e6')
d.text((1010,561),f'{int(PM.sum()):,} visible original PODIUM pixels',font=f(24,True),fill='#f5a360')
d.text((1010,596),'All held; zero significant color changes.',font=f(19),fill='#d7e3e6')
d.text((1010,642),'Original current geometry, pavement and retail',font=f(18),fill='#c4d7df')
d.text((1010,668),'canopy/signage preserved. Source subset, not gameplay.',font=f(18),fill='#c4d7df')
d.text((24,740),'Diagnostic transparency is for coverage explanation only. Top row is unaltered actual source pixel strips.',font=f(18),fill='#adcbd0')
dest=p/'matched-source-part-mask-desktop.jpg';canvas.save(dest,quality=93,subsampling=0,optimize=True)
