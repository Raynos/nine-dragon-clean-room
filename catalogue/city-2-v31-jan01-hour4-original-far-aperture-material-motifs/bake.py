"""Original reusable aperture artwork from first principles; no external imagery or game source inputs.
Five neutral material motifs, geometry remains source-authored. Arrays top-left image origin."""
from pathlib import Path
import numpy as np
from PIL import Image
import json
P=Path(__file__).parent
S=256; G=8; TILE=S+2*G
Y,X=np.mgrid[0:S,0:S].astype(np.float32)/S
def sm(lo,hi,v):
 t=np.clip((v-lo)/(hi-lo),0,1);return t*t*(3-2*t)
def rect(x0,y0,x1,y1,edge=.005):
 return sm(x0-edge,x0+edge,X)*(1-sm(x1-edge,x1+edge,X))*sm(y0-edge,y0+edge,Y)*(1-sm(y1-edge,y1+edge,Y))
def noise(seed,n):
 rng=np.random.default_rng(seed);a=(rng.random((n,n))*255).astype('uint8')
 return np.asarray(Image.fromarray(a).resize((S,S),Image.Resampling.BICUBIC)).astype(float)/255
names=['wide-mullioned-glazing','barred-service-window','timber-louvered-shutters','concrete-parapet-balcony','steel-rail-balcony']
tiles=[]
for i,name in enumerate(names):
 q=noise(1871+i,9); grime=noise(544+i,24); grain=noise(4479+i,104); drips=noise(202+i,31)*noise(587+i,7); weather=.78+.24*q+.12*grime+.035*grain
 # base masonry band, material-neutral art rather than fake house color
 color=np.broadcast_to(np.array([.42,.39,.34]),(S,S,3)).copy()*weather[...,None]
 rough=np.full((S,S),.83); metal=np.zeros((S,S)); height=np.zeros((S,S)); cls=np.zeros((S,S,4))
 cls[...,0]=1 # substrate
 def paint(mask,rgb,r,h,met=0,semantic=0,texture=1):
  global color,rough,metal,height,cls
  m=np.clip(mask,0,1); a=m[...,None]
  rgb=np.broadcast_to(rgb,(S,S,3))*((1-texture)+texture*weather[...,None])
  color=color*(1-a)+rgb*a;rough=rough*(1-m)+r*m;metal=metal*(1-m)+met*m
  height=height*(1-m)+h*m
  t=np.zeros_like(cls);t[...,semantic]=1;cls=cls*(1-a)+t*a
 # deep recess and interior glass, explicit non-emitting neutral cavity color
 opening=rect(.105,.075,.895,.885)
 paint(opening,[.075,.086,.088],.81,-.10,semantic=3)
 glass=rect(.137,.102,.863,.83)
 # directional cool upper sky reflection, subdued warm lower room reflection, not baked emission
 rgba=np.zeros((S,S,3))
 sky=sm(.5,.03,Y); lower=sm(.43,.88,Y)
 reflected=.10+.06*sky+.03*noise(223+i,8)-.025*drips
 rgba[...,0]=reflected*(.78+.62*lower);rgba[...,1]=reflected*(1.05+.08*lower);rgba[...,2]=reflected*(1.25-.21*lower)
 paint(glass,rgba,.24,-.065,semantic=2,texture=.16)
 # recessed lining around daylight opening, subtle inner concrete shadow
 outer=rect(.04,.025,.96,.94); inner=rect(.10,.07,.90,.875)
 lining=np.clip(outer-inner,0,1)
 paint(lining,[.31,.29,.25],.78,.025,semantic=1)
 # bevel edges shaded by physical relative height; top/side light reflected, sill projects
 paint(rect(.045,.024,.955,.042),[.53,.49,.40],.73,.038,semantic=1)
 paint(rect(.048,.043,.066,.86),[.39,.36,.30],.79,.020,semantic=1)
 paint(rect(.935,.043,.955,.86),[.26,.24,.21],.84,.017,semantic=1)
 paint(rect(.035,.855,.965,.91),[.49,.45,.36],.80,.065,semantic=1)
 paint(rect(.03,.905,.97,.93),[.24,.23,.19],.86,.045,semantic=1)
 # real trim geometry represented as bounded relief/shader motif
 frame=np.clip(rect(.10,.07,.90,.855)-rect(.14,.11,.86,.815),0,1)
 paint(frame,[.20,.23,.22],.56,.005,.45,semantic=1)
 if i==0:
  paint(rect(.481,.11,.519,.815),[.23,.27,.25],.51,.012,.54,semantic=1)
  paint(rect(.14,.476,.86,.510),[.19,.23,.22],.55,.01,.48,semantic=1)
  # asymmetrical interior shade softly modulates reflectance, not assigned source household content
  curtain=rect(.14,.11,.29,.815)
  paint(curtain,[.13,.15,.15],.67,-.063,semantic=2,texture=.20)
 elif i==1:
  bars=np.zeros_like(X)
  for x in np.linspace(.19,.81,7):bars=np.maximum(bars,rect(x-.012,.10,x+.012,.83))
  bars=np.maximum(bars,rect(.13,.32,.87,.348))
  bars=np.maximum(bars,rect(.13,.596,.87,.626))
  paint(bars,[.27,.24,.20],.72,.046,.65,semantic=1)
  for x in np.linspace(.19,.81,7):paint(rect(x-.012,.12,x-.004,.8),[.34,.31,.25],.68,.048,.61,semantic=1)
 elif i==2:
  shutters=rect(.13,.11,.49,.817)
  paint(shutters,[.22,.27,.22],.77,.025,.04,semantic=1)
  for y in np.linspace(.15,.77,12):
   paint(rect(.147,y,.475,y+.028),[.25,.30,.24],.76,.042,.02,semantic=1)
   paint(rect(.147,y+.028,.475,y+.042),[.105,.13,.105],.84,.025,.03,semantic=1)
  paint(rect(.475,.11,.491,.82),[.18,.22,.17],.72,.048,.08,semantic=1)
 elif i==3:
  parapet=rect(.12,.57,.88,.865)
  paint(parapet,[.39,.36,.30],.86,.073,semantic=1)
  paint(rect(.11,.555,.89,.59),[.54,.50,.41],.74,.088,semantic=1)
  for x in [.36,.64]:paint(rect(x-.005,.59,x+.005,.86),[.23,.22,.18],.91,.057,semantic=1)
  paint(rect(.12,.82,.88,.87),[.29,.27,.23],.89,.069,semantic=1)
 elif i==4:
  rail=np.maximum(rect(.12,.56,.88,.595),rect(.12,.80,.88,.827))
  for x in np.linspace(.17,.83,7):rail=np.maximum(rail,rect(x-.012,.57,x+.012,.82))
  paint(rail,[.24,.24,.21],.68,.080,.67,semantic=1)
  paint(rect(.12,.55,.88,.568),[.39,.38,.32],.61,.086,.55,semantic=1)
 # restrained grime on exterior metal/masonry only; not source emission, no fake fixture
 protected_glass=cls[...,2]; drainage=sm(.54,.94,Y)*(.04+.08*grime)+.07*sm(.48,.82,drips)
 color*= (1-drainage*(1-protected_glass))[...,None]
 height+=.0016*(grain-.5)*(1-cls[...,2])
 # normalized local physical relief texture (unit aperture 2m wide by 2m high)
 hx=(np.roll(height,-1,1)-np.roll(height,1,1))/(4/S); hy=(np.roll(height,-1,0)-np.roll(height,1,0))/(4/S)
 nrm=np.stack([-hx,hy,np.ones_like(hx)],axis=2);nrm/=np.linalg.norm(nrm,axis=2,keepdims=True)
 srgb=lambda a:np.where(a<.0031308,12.92*a,1.055*np.power(a,1/2.4)-.055)
 base=np.round(np.clip(srgb(np.clip(color,0,1)),0,1)*255).astype('uint8')
 packed=np.concatenate([np.round((nrm*.5+.5)*255).astype('uint8'),np.round(rough[...,None]*255).astype('uint8')],axis=2)
 sem=(np.round(np.clip(cls,0,1)*255)).astype('uint8')
 met=np.round(np.clip(metal,0,1)*255).astype('uint8')
 tiles.append((base,packed,sem,met))
# row of five padded tiles; edge extension for each tile prevents fine-level neighbor bleed
for name,k in [('aperture-basecolor-srgb.png',0),('aperture-normal-roughness-linear.png',1),('aperture-semantic-weights.png',2),('aperture-metalness-linear.png',3)]:
 arrays=[np.pad(a[k],((G,G),(G,G))+(((0,0),) if a[k].ndim==3 else ()),mode='edge') for a in tiles]
 Image.fromarray(np.concatenate(arrays,axis=1)).save(P/name,optimize=True)
# Exact tile bounds for generic shared motifs; material-local not a source scene register.
meta={'kind':'original generic material motifs, no geometry or source placements, no game integration',
      'atlasSize':[TILE*5,TILE],'tileInnerPixels':S,'edgePaddingPixels':G,
      'tiles':[{'name':n,'innerRectPx':[j*TILE+G,G,S,S]} for j,n in enumerate(names)],
      'channels':{'basecolor':'sRGB','normalRoughness':'linear RGB unit tangent normal; A roughness','semanticWeights':'linear R opaque surround/G trim/B glass/Cavity A','metalness':'linear grayscale'},
      'recommendation':'Per source actual aperture use inner rect normalized local UV. Semantic source masks and source light identity override this generic motif. Strict use only in admitted far visual region. Use explicit gradients, clamp to padded tile, or use array layers for deep mip levels; no false windows or new fixtures. Not a renderer proof.'}
(P/'atlas-layout.json').write_text(json.dumps(meta,indent=2)+'\n')
print('Generated',TILE*5,TILE,'five distinct reusable motifs; 0 models')
