import json,gzip,math,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P,R=map(Path,sys.argv[1:3]);fits=json.load(gzip.open(P/'placements.json.gz'));rings=json.load(gzip.open(R/'group0-ring-exact-current-owners.json.gz'));raw={x['piece']:x['raw']for x in rings['accepted']+rings['held']};by={(x['owner'],x['side']):x for x in fits};
def f(n,b=False):return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold'if b else '')+'.ttf',n)
def ang(x,z):return math.degrees(math.atan2(x,-z))
# Native ring arc is only a sector; draw actual source world y vs source angle, not flattened layout proposed for gameplay.
width,height=1900,1180;img=Image.new('RGB',(width,height),'#12202a');d=ImageDraw.Draw(img)
d.text((28,16),'NINE DRAGON H22 | EXISTING 186 m STACKED PERIMETER ARC',font=f(31,True),fill='#edf1ec')
d.text((28,61),'CPU source-fit topology planning · unwrapped angle × actual source height · not an in-game screenshot',font=f(20),fill='#aec3c6')
col0,col1=130,1820;Y0=122;panelH=405
coords0=[ang(x['c'][0],x['c'][2])for x in raw.values()];amin,amax=min(coords0)-1.6,max(coords0)+1.6
pal=['#435460','#4f5e67','#465a64','#506a6d','#4b636b','#5e6c68']
def xy(theta,y,side):
 ybase=Y0+(0 if side=='outer' else 475)
 return col0+(theta-amin)/(amax-amin)*(col1-col0), ybase+(250-y)/186*panelH
for side in ('outer','inner'):
 ybase=Y0+(0 if side=='outer'else 475);d.text((28,ybase-34),side.upper(),font=f(19,True),fill='#c2d5d4')
 for i in range(7):
  y=64+31*i;xx,yy=xy(amin,y,side);d.line((xx,yy,col1,yy),fill='#687c83',width=1);d.text((33,yy-10),f'{y}m',font=f(17),fill='#aabdc2')
 for k,x in raw.items():
  a=ang(x['c'][0],x['c'][2]);r=math.hypot(x['c'][0],x['c'][2]);half=math.degrees(math.atan2(x['size'][0]/2,r));top=x['c'][1]+15.5;bot=x['c'][1]-15.5;rect=(*xy(a-half,top,side),*xy(a+half,bot,side));fit=by.get((k,side))
  tier=round((x['c'][1]-79.5)/31);d.rectangle(rect,fill=pal[tier]if fit else '#403e48',outline='#8d9ca0'if fit else '#a76b6b',width=1)
  if not fit or fit.get('screenGeometryHeld')or not fit['pockets']:
   d.line((rect[0],rect[1],rect[2],rect[3]),fill='#b87978',width=2);continue
  C=np.array(fit['corners'])
  for u,v,s,t in fit['pockets']:
   A=C[0]+(C[1]-C[0])*u+(C[3]-C[0])*v;B=C[0]+(C[1]-C[0])*s+(C[3]-C[0])*t
   pa=xy(ang(A[0],A[2]),A[1],side);pb=xy(ang(B[0],B[2]),B[1],side)
   d.rectangle((min(pa[0],pb[0]),pa[1],max(pa[0],pb[0]),pb[1]),fill='#d0a459',outline='#e9cc8a')
d.text((28,1090),'Gold: guarded inward structural candidate pockets · gray: exact source radial walls · red diagonal: original held source owner/face',font=f(19),fill='#e6d9bc')
d.text((28,1126),'All 127 source segments shown; original raw/excluded and strict-screen held faces red. Four outer face edges, tangents, roofs and collision retained.',font=f(18),fill='#aec4c8')
img.save(P/'arc-geometry-plan-diagnostic.jpg',quality=92,subsampling=0,optimize=True)
