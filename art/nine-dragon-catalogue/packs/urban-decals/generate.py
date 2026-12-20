"""Nine Dragon City original procedural decal atlas, RGBA + metadata.
No external images. Python/numpy/Pillow. Drawn material overlays, not baked scene renders.
Usage python generate.py --out ./out --cell 256.
"""
import argparse, json, math, hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
p=argparse.ArgumentParser();p.add_argument('--out',default='out');p.add_argument('--cell',type=int,default=256);a=p.parse_args()
N=a.cell
if N not in (128,256,512):raise ValueError('cell 128,256,512')
O=Path(a.out);O.mkdir(exist_ok=True)
Y,X=np.mgrid[:N,:N]/(N-1)
margin=0.04
def sm(a,b,x):
 q=np.clip((x-a)/(b-a),0,1); return q*q*(3-2*q)
edge=sm(0,margin,np.minimum.reduce([X,1-X,Y,1-Y]))
def fbm(seed,scales=(4,8,16,32,64,128)):
 rng=np.random.default_rng(seed);out=np.zeros((N,N));w=0
 for i,s in enumerate(scales):
  v=rng.uniform(-1,1,(s+1,s+1));xx=X*(s-1);yy=Y*(s-1);ix=xx.astype(int);iy=yy.astype(int);dx=xx-ix;dy=yy-iy
  dx=dx*dx*(3-2*dx);dy=dy*dy*(3-2*dy);k=.64**i
  out+=k*((v[iy,ix]*(1-dx)+v[iy,ix+1]*dx)*(1-dy)+(v[iy+1,ix]*(1-dx)+v[iy+1,ix+1]*dx)*dy);w+=k
 return out/w
atlas=Image.new('RGBA',(N*4,N*4),(0,0,0,0))
meta=[]
def rgba(c,alpha,noise=None):
 c=np.asarray(c,dtype=float)
 if c.ndim==1:c=np.broadcast_to(c,(N,N,3)).copy()
 if noise is not None:c=c+noise[:,:,None]*.1
 aa=np.clip(alpha*edge,0,1)
 return Image.fromarray(np.uint8(np.dstack((np.clip(c,0,1),aa))*255+.5),'RGBA')
def blob(cx,cy,sx,sy): return np.exp(-((X-cx)/sx)**2-((Y-cy)/sy)**2)
def mix(c0,c1,t):return np.array(c0)*(1-t[...,None])+np.array(c1)*t[...,None]
def add(name,image,size,usage):
 i=len(meta);x=i%4;y=i//4;atlas.paste(image,(x*N,y*N))
 meta.append({'id':name,'atlasPixelRect':[x*N,y*N,N,N],'uvRectTopLeft':[x/4,y/4,.25,.25],'suggestedSizeMetres':size,'usage':usage,'alpha':'straight, blend; no full opaque background'})
f=fbm(4);fine=fbm(5,(32,64,128));g=fbm(6)
# Water streaks: irregular source near wall seam, narrow varying trickles with feathered alpha.
streak=np.zeros_like(X);rng=np.random.default_rng(21)
for i in range(17):
 cx=rng.uniform(.17,.83);width=rng.uniform(.008,.04);length=rng.uniform(.24,.86)
 nx=cx+.026*np.sin(Y*12+i)+.018*f
 streak+=np.exp(-((X-nx)/width)**2)*sm(.07,.13,Y)*(1-sm(length-.14,length,Y))*rng.uniform(.15,.7)
streak=np.clip(streak*(.7+fine*.6),0,.8)
add('water-leak-streaks',rgba([.25,.19,.15],streak*.7,fine),[.64,1.2],'Under pipe couplings, old window sill or leaking ceiling; align Y down.')
# Green moss patch with patch clusters and speckle.
m=sm(-.1,.3,.7*blob(.47,.52,.32,.24)+f*.55-.34)*sm(-.25,.33,g+fine*.4)
add('damp-moss-cluster',rgba(mix([.13,.19,.08],[.31,.36,.13],sm(-.2,.4,fine)),m*.85),[.72,.48],'Damp sheltered lower walls, not every wall.')
# rust orange/brown local seam and narrow drip
rust=sm(.05,.36,blob(.49,.3,.36,.08)+f*.43-.1)
drip=np.exp(-((X-.47-.035*f)/(.03+.035*Y))**2)*sm(.27,.34,Y)*(1-sm(.68,.92,Y))*.65
add('rust-seam-spread',rgba(mix([.26,.11,.05],[.63,.28,.09],sm(-.3,.35,g)),np.maximum(rust,drip)*.85,fine),[.70,.55],'Fit under metal seams, clamps, sill edges.')
# bolt bleeding circular
R=np.sqrt((X-.5)**2+(Y-.35)**2)
ring=np.exp(-((R-.14)/.064)**2)*sm(-.4,.32,f)
bleed=blob(.51,.58,.055,.26)*sm(.37,.4,Y)
add('rust-fastener-halo',rgba(mix([.35,.15,.055],[.64,.31,.12],sm(-.3,.35,g)),np.maximum(ring,bleed)*.9,fine),[.25,.32],'Around actual anchor bolts; center on hardware.')
# paint chip edge with rough mineral interior
chip=sm(.02,.13,blob(.35,.46,.34,.18)+.98*f-.22)
border=np.clip(sm(.02,.08,chip)-sm(.40,.75,chip),0,1)
add('peeling-paint-chip',rgba(mix([.40,.37,.30],[.74,.70,.62],border),chip*.86,fine),[.55,.32],'Patch on painted wall, not an opaque full material.')
# irregular black-oil patch, wet grime not pure black.
oil=sm(.08,.37,blob(.52,.54,.34,.23)+.65*f-.32)*(.65+.3*sm(-.2,.4,g))
add('oily-floor-smear',rgba(mix([.105,.12,.112],[.28,.24,.15],sm(-.25,.32,f)),oil*.7,fine),[.9,.64],'Floor beside workshop repair area; use subtle roughness variant.')
# rub zone under handrail.
smear=blob(.52,.46,.41,.12)*sm(-.25,.35,g+fine*.45)
add('handrail-polish-scuff',rgba([.25,.23,.19],smear*.65,fine),[.95,.22],'Horizontal hand-height grime/rub marks.')
# lower-wall edge splashes and droplets.
splashes=np.zeros_like(X);rng=np.random.default_rng(9)
for i in range(42):
 qx=rng.uniform(.08,.92);qy=rng.uniform(.3,.87);rr=rng.uniform(.006,.03)
 splashes+=blob(qx,qy,rr,rr*rng.uniform(.65,1.5))*rng.uniform(.2,.6)
base=blob(.5,.73,.43,.10)*(1+f*.6)
add('street-splash-spatter',rgba([.23,.21,.17],np.clip((base+splashes)*.68,0,.75),fine),[1.2,.52],'Bottom edge of plaster behind pedestrian dirt and rain splash.')
# branching cracks with variable stroke, real alpha with slight highlight
im=Image.new('RGBA',(N,N));draw=ImageDraw.Draw(im);rng=np.random.default_rng(87)
def crack(points,width=1):
 draw.line([(int(x*N),int(y*N)) for x,y in points],fill=(62,54,47,180),width=max(1,int(width*N/256)))
 pts=[(x+.004,y+.003) for x,y in points];draw.line([(int(x*N),int(y*N)) for x,y in pts],fill=(187,173,151,95),width=1)
points=[(.15,.12)]
for i in range(9):
 px,py=points[-1];points.append((min(.9,max(.1,px+rng.uniform(-.085,.14))),min(.93,py+rng.uniform(.058,.095))))
crack(points,2)
for k in (2,4,6):
 px,py=points[k];branch=[(px,py)]
 for j in range(3):
  px,py=branch[-1];branch.append((min(.93,max(.07,px+rng.uniform(.04,.09))),min(.93,max(.07,py+rng.uniform(-.05,.05)))))
 crack(branch)
add('hairline-plaster-crack',im,[.65,.85],'Shallow visual crack overlay only; no structural interpretation.')
# dragged crate gouge streaks shaped across scuffed floor
gouge=np.zeros_like(X)
for y in [.37,.43,.5,.54,.66]:
 y0=y+.02*np.sin(X*6+y*10)+.014*f
 gouge+=np.exp(-((Y-y0)/.011)**2)*sm(.08,.20,X)*(1-sm(.74,.92,X))*.70
gouge=np.clip(gouge,0,.7)*(fine*.3+.8)
add('crate-drag-gouges',rgba([.70,.64,.50],gouge,fine),[.8,.38],'Beneath known crate/cart traffic, not random wallpaper.')
# torn paper flyer ghost with ragged perimeter
rect=sm(.12,.14,X)*sm(.12,.14,Y)*(1-sm(.86,.90,X))*(1-sm(.84,.89,Y))
irreg=rect*sm(-.18,.09,.3*f+.35*g+.25)
ghost=mix([.61,.55,.39],[.83,.77,.61],sm(-.3,.35,f))
add('torn-poster-remnant',rgba(ghost,irreg*.8,fine),[.28,.40],'Old paper remnant underneath active shop notices.')
# residue stripe with transparent edges
tape=sm(.16,.20,X)*(1-sm(.81,.85,X))*sm(.40,.41,Y)*(1-sm(.57,.59,Y))
tape*=sm(-.45,.20,.6*f+.2*fine+.21)
add('adhesive-tape-residue',rgba([.64,.51,.28],tape*.64,fine),[.25,.08],'Tape residue on window, drawer, or note board.')
# damp mineral ring.
r=np.sqrt(((X-.50)*.98)**2+((Y-.50)*1.15)**2);mineral=np.exp(-((r-.27-.026*f)/.035)**2)*sm(-.25,.35,g+.12)
add('mineral-water-ring',rgba([.76,.75,.66],mineral*.65,fine),[.38,.30],'Under wetted pot, pipe/cup perimeter.')
# chalk marks scratched note, no text dependency.
im=Image.new('RGBA',(N,N));dr=ImageDraw.Draw(im)
for sx,sy in [(.27,.32),(.51,.51),(.68,.37)]:
 pts=[(sx,sy),(sx+.03,sy+.07),(sx+.065,sy-.025)]
 dr.line([(int(x*N),int(y*N)) for x,y in pts], fill=(227,215,181,127),width=max(1,N//128))
add('chalk-inspection-ticks',im,[.32,.20],'Decoration for repair/utility masonry, no gameplay marker.')
# dusty chipped concrete splatter.
chunks=sm(.20,.49,fbm(16,(8,16,32,64))+blob(.5,.58,.37,.22)*.45)
add('concrete-aggregate-chips',rgba(mix([.43,.43,.40],[.67,.65,.59],sm(-.2,.4,g)),chunks*.83,fine),[.48,.35],'Localized abrasion at corners/door frames.')
# long accumulated wheel track darker.
ribbon=np.exp(-((X-.5-.028*np.sin(Y*8))/.12)**2)*sm(.05,.18,Y)*(1-sm(.82,.96,Y))
tread=.5+.5*np.sin(Y*2*np.pi*18+X*4.5)
add('worn-wheel-track',rgba([.19,.18,.15],ribbon*(.32+.15*tread)*(.7+.3*sm(-.3,.3,f)),fine),[.22,1.4],'Wet street pavement or loading bay, segmented visually.')
assert len(meta)==16
atlas.save(O/'decal-atlas.png',optimize=True)
# actual asset atlas composited over neutral sample for review, no mockup claim
canvas=Image.new('RGB',(1024,1120),'#242c2c');font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);d=ImageDraw.Draw(canvas)
for i,item in enumerate(meta):
 x=(i%4)*256;y=(i//4)*280
 sub=atlas.crop(tuple([item['atlasPixelRect'][0],item['atlasPixelRect'][1],item['atlasPixelRect'][0]+N,item['atlasPixelRect'][1]+N])).resize((256,256),Image.Resampling.LANCZOS)
 base=Image.new('RGBA',(256,256),(170,161,141,255));base.alpha_composite(sub)
 canvas.paste(base.convert('RGB'),(x,y));d.text((x+5,y+258),item['id'],font=font,fill='#f3e6cb')
canvas.save(O/'decal-swatches.jpg',quality=94)
(O/'manifest.json').write_text(json.dumps({'version':1,'original':True,'source':'generate.py','colorSpace':'sRGB RGBA straight alpha','atlasDimensions':[N*4,N*4],'maps':['decal-atlas.png'],'alphaUsage':'Use transparent alpha blend & depthWrite=false or physically offset quads; atlas UV row is top-left image convention; for glTF/Three use correct texture flip. Use roughness variant if desired; no fake normal map. Avoid blanket repetition.','sha256':hashlib.sha256((O/'decal-atlas.png').read_bytes()).hexdigest(),'decals':meta},indent=2))
print('16 original RGBA decal cells, exact alpha and metric use hints.')
