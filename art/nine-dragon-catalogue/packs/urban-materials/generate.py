"""Original repeatable Nine Dragon material maps. Python 3, numpy, Pillow.
Usage: python generate.py --size 1024 --out maps
All map sets are seamless by periodic sampling; linear roughness/metal/normal, sRGB base color.
"""
import argparse,json, math
from pathlib import Path
import numpy as np
from PIL import Image
parser=argparse.ArgumentParser();parser.add_argument('--size',type=int,default=1024);parser.add_argument('--out',default='maps');args=parser.parse_args()
n=args.size
if n not in (256,512,1024,2048):raise ValueError('size must be power of 2, 256–2048')
out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
Y,X=np.mgrid[:n,:n]/n
def fbm(seed,scales=(4,8,16,32,64,128),weights=None):
 rng=np.random.default_rng(seed);result=np.zeros((n,n),np.float32);weights=weights or [1/(2**(.62*i)) for i in range(len(scales))]
 for s,w in zip(scales,weights):
  v=rng.uniform(-1,1,(s,s)); xx=X*s;yy=Y*s;ix=xx.astype(int);iy=yy.astype(int);dx=xx-ix;dy=yy-iy
  dx=dx*dx*(3-2*dx);dy=dy*dy*(3-2*dy)
  result+=w*((v[iy%s,ix%s]*(1-dx)+v[iy%s,(ix+1)%s]*dx)*(1-dy)+(v[(iy+1)%s,ix%s]*(1-dx)+v[(iy+1)%s,(ix+1)%s]*dx)*dy)
 return result/sum(weights)
def smooth(a,b,x):q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)
def mix(a,b,t):
 a=np.array(a,dtype=np.float32);b=np.array(b,dtype=np.float32)
 return a*(1-t[...,None])+b*t[...,None]
def color(c,tint):return np.clip(np.array(c)[None,None,:]+tint[:,:,None],0,1)
def periodic_line(p,r):return np.minimum(p%1,1-p%1)<r
def write(name,base,rough,metal,height,repeat_m,description):
 p=out/name;p.mkdir(exist_ok=True)
 base=np.broadcast_to(base,(n,n,3));rough=np.broadcast_to(rough,(n,n));metal=np.broadcast_to(metal,(n,n));height=np.broadcast_to(height,(n,n))
 # height defined in physical metres relative to tiling width; finite periodic derivatives
 dx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*n/(repeat_m*2)
 dy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*n/(repeat_m*2)
 normal=np.stack((-dx,dy,np.ones_like(dx)),axis=-1)
 normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
 maps={'basecolor':base,'roughness':rough,'metallic':metal,'normal':normal*.5+.5,'orm':np.stack([np.ones_like(rough),rough,metal],axis=-1)}
 for f,v in maps.items():Image.fromarray(np.uint8(np.clip(v,0,1)*255+.5)).save(p/(f+'.png'),optimize=True)
 Image.fromarray(np.uint16(np.clip((height-height.min())/(np.ptp(height)+1e-9),0,1)*65535)).save(p/'height16.png')
 # Real generated maps on an analytic light field. Not a game or 3D render.
 l=np.array([-.45,.65,.62]);l/=np.linalg.norm(l);nd=np.maximum(0,normal@l)
 lit=np.clip((base**2.2)*(0.40+0.76*nd[:,:,None]),0,1)**(1/2.2)
 Image.fromarray(np.uint8(lit*255)).resize((480,480),Image.Resampling.LANCZOS).save(p/'swatch.jpg',quality=92)
 return {'id':name,'repeatWidthMetres':repeat_m,'dimensions':[n,n],'maps':['basecolor.png','roughness.png','metallic.png','normal.png','height16.png','orm.png'],'baseColorSpace':'sRGB','otherMapsColorSpace':'linear','ormChannels':'R=1 (unoccluded), G=roughness, B=metallic','normalConvention':'+Y tangent-space (OpenGL/glTF)','heightRangeMetres':[float(height.min()),float(height.max())],'description':description}
allm=[]
f=fbm(19);g=fbm(20,(64,128,256),(1,.65,.4));pat=fbm(21,(4,8,16,32),(1,.5,.2,.1))
# Hand glazed 150x150 mm ceramic tiles, tile thickness implied by recessed grey mortar.
xx=(X*8)%1;yy=(Y*8)%1;edge=np.minimum.reduce([xx,1-xx,yy,1-yy]);mortar=1-smooth(.016,.041,edge)
rng=np.random.default_rng(21);tiles=rng.uniform(-.07,.06,(8,8))[(Y*8).astype(int),(X*8).astype(int)]
glaze=color([.45,.64,.59],f*.10+g*.045+tiles);lime=smooth(.20,.50,pat)*.43
glaze=mix(glaze,[.68,.71,.62],lime);base=mix(glaze,[.24,.28,.25],mortar);height=.004*(1-mortar)+.0003*g
allm.append(write('jade-ceramic-150mm',base,.34+.14*f+.51*mortar,0,height,1.2,'Eight by eight worn hand-glazed jade tiles, recessed dark mortar and per-tile color variation.'))
# old off-white wall with patches, drip staining and rough peeled edges
macro=fbm(32);mid=fbm(33,(16,32,64,128),(1,.7,.5,.3));vein=fbm(34,(4,8,16),(1,.7,.4))
drip=smooth(.14,.44,fbm(35,(4,8,16),(1,.6,.3))+.2*np.sin(2*np.pi*(X*13+f*.15)))
expose=smooth(.32,.41,macro+mid*.34);base=mix(color([.72,.70,.60],mid*.10),color([.40,.38,.31],g*.16),expose);base=mix(base,[.42,.44,.33],drip*.35)
allm.append(write('old-warm-plaster',base,.75+.14*expose+.08*g,0,.0018*mid-.002*expose,1.5,'Painted lime plaster with weathered patches, mineral drip streaks and fine plaster pores.'))
# concrete grey green, pockmarks and efflorescence
pock=smooth(.28,.5,fbm(45,(64,128,256),(1,.7,.4)));stain=smooth(.12,.42,fbm(46))
base=mix(color([.46,.48,.44],f*.13+g*.09),[.30,.35,.30],stain*.45);base=mix(base,[.20,.22,.19],pock*.35)
allm.append(write('damp-concrete',base,.78+.17*pock-.18*stain,0,.0015*g-.003*pock,1.8,'Weathered damp concrete; aggregate pits, mineral patches and muted algae staining.'))
# Corrugated galvanized metal: continuous rounded ridges, oxidation and discoloration.
ridge=.5+.5*np.cos(X*2*np.pi*12); rust=smooth(.26,.49,fbm(52)+.32*g);base=mix(color([.47,.51,.49],f*.12+g*.15),[.42,.23,.12],rust*.88)
height=.009*ridge+.00042*g
allm.append(write('galvanized-corrugated',base,.36+.20*f+.50*rust,.82-.76*rust,height,1.2,'Twelve folded sheet-metal ribs, mottled dull zinc and localized iron oxide.'))
# varnished timber: broad periodic grain warped, fine fibres, rubbed lacquer.
warp=fbm(60,(4,8,16),(1,.6,.25))
grain=.5+.5*np.sin(2*np.pi*(X*37.0+warp*.8+.32*np.sin(2*np.pi*Y)))
fine=.5+.5*np.sin(2*np.pi*(X*151+warp*1.8))
worn=smooth(.17,.39,fbm(63)+.1*g)
base=mix(color([.43,.27,.15],.09*warp+.07*grain),[.63,.48,.34],worn*.55)
base*=.90+.10*fine[...,None]
allm.append(write('worn-varnished-timber',base,.34+.50*worn+.09*g,0,.0007*grain+.0002*fine,.8,'Aged varnished wood with continuous fine grain and uneven matte worn patches.'))
# dark wet walkway, varied gravel, aggregate and small runnels, not flat paint
gravel=fbm(74,(64,128,256),(1,.75,.45));wet=smooth(.04,.38,fbm(75,(4,8,16),(1,.6,.35)))
stones=smooth(.10,.43,gravel);base=mix(color([.25,.26,.25],g*.12+.07*stones),[.14,.17,.16],wet*.50)
allm.append(write('rain-dark-asphalt',base,.81-.61*wet+.08*stones,0,.0020*gravel*(1-wet*.7),2.0,'Worn rain-dark road aggregate with smooth wet runnels and dry raised grains.'))
(out/'manifest.json').write_text(json.dumps({'version':1,'generator':'generate.py','source':'Original procedural source; no external textures.','materials':allm},indent=2))
# Labelled real map preview contact sheet (not in-engine).
from PIL import ImageDraw,ImageFont
canvas=Image.new('RGB',(1440,1040),'#182123');draw=ImageDraw.Draw(canvas)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
for i,m in enumerate(allm):
 x=(i%3)*480;y=(i//3)*520
 canvas.paste(Image.open(out/m['id']/'swatch.jpg'),(x,y));draw.text((x+12,y+487),m['id'],font=font,fill='#f2ead8')
canvas.save(out/'material-swatches.jpg',quality=94)
print(json.dumps(allm,indent=1))
