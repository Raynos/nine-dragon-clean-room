"""Source-independent macro architectural material swatches. Reproducible periodic maps.
Four physical scales: 8m module, 2m bay, 0.125m seams, 0.015m grain.
No source assets, source IDs, or runtime integration.
"""
import numpy as np
from PIL import Image
from pathlib import Path
import json, hashlib
N=512; U,V=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N); out=Path(__file__).parent

def noise(seed, freq, octaves=3):
 r=np.random.default_rng(seed); a=np.zeros((N,N),np.float64)
 for o in range(octaves):
  f=freq*2**o
  for i in range(10):
   kx=int(r.integers(1,f+1));ky=int(r.integers(-f,f+1));p=r.uniform(0,2*np.pi);a+=np.cos(2*np.pi*(kx*U+ky*V)+p)/(3.2*2**o)
 return np.tanh(a)
def streak_noise(seed):
 r=np.random.default_rng(seed);a=np.zeros((N,N))
 for j in range(28):
  kx=int(r.integers(4,75));ky=int(r.integers(-3,4));a+=np.sin(2*np.pi*(kx*U+ky*V)+r.uniform(0,2*np.pi))/6
 return np.tanh(a)

def seam(x,c,w):
 t=np.abs((x*c+.5)%1-.5)
 return np.clip(1-t/w,0,1)**2

def tile(x,y,cx,cy,w=.025, stagger=0):
 iy=np.floor(y*cy); xx=x+stagger*(iy%2)/cx
 return np.maximum(seam(xx,cx,w),seam(y,cy,w))

def to_png(a,path):
 ar=np.uint8(np.clip(a,0,1)*255+.5); Image.fromarray(ar).save(path,optimize=True)
 return {'path':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size}

materials=[
 ('warm-mineral-panel', (0.59,.48,.35), (.29,.22,.14), 4,4, .027,0,.81,.016, 21),
 ('ivory-aggregate-concrete', (.67,.64,.55),(.42,.40,.34), 4,2,.020,0,.87,.010, 42),
 ('deep-jade-glazed-ceramic', (.27,.48,.43),(.15,.28,.25), 16,8,.034,.5,.37,.012, 63),
 ('rust-terracotta-masonry', (.58,.31,.22),(.31,.19,.15),16,24,.055,.5,.76,.014, 84),
 ('graphite-ribbed-metal', (.32,.38,.42),(.19,.24,.27),16,2,.032,0,.42,.028, 105),
 ('aged-blue-green-panel', (.37,.49,.53),(.24,.32,.36),4,8,.025,0,.67,.019, 126),
]
meta=[]; qa=[]
for name,base,joint,cx,cy,w,stagger,rough,depth,seed in materials:
 low=noise(seed,3); mid=noise(seed+1,13); grain=noise(seed+2,95); veins=noise(seed+3,32)
 grout=tile(U,V,cx,cy,w,stagger)
 # Periodic drainage shadow and material-scale variation, with broad chips not white noise.
 line=seam(V,cy,.09); runoff=streak_noise(seed+4); edge=np.minimum.reduce([U,1-U,V,1-V]); edge_fade=np.clip(edge/.018,0,1)**2; drip=np.maximum(0,runoff*.75+low*.33-.25)*(0.28+0.72*np.clip(1-(V*cy)%1,0,1)**2)*edge_fade
 iy=np.floor(V*cy).astype(int)%cy;ix=np.floor((U+stagger*(iy%2)/cx)*cx).astype(int)%cx
 tile_value=np.random.default_rng(seed+8).uniform(-1,1,(cy,cx))[iy,ix] * (1-grout)**2 * edge_fade
 pat=np.clip(.98+.075*low+.025*mid+.010*grain+.07*tile_value-.16*drip-.035*line,.70,1.16)
 color=np.array(base)[None,None,:]*pat[:,:,None]; warm=np.array([.035,.015,-.006]);color+=low[:,:,None]*warm
 # Glazed metal/ceramic chipped finish, no stochastic per-pixel discontinuities.
 chip=np.clip((veins+mid*.28-.49)*.55,0,.18)*np.clip(grout*1.4+line*.6+.17,0,1) if 'glazed' in name or 'metal' in name or 'panel' in name else np.clip((veins-.63)*.2,0,.055)
 color=color*(1-chip[:,:,None])+(np.array(joint)[None,None,:]*1.18)*chip[:,:,None]
 color=color*(1-grout[:,:,None]*.90)+np.array(joint)[None,None,:]*grout[:,:,None]*.90
 # Physical relief in metres over explicit 8m repeat; normal maps derive from periodic centered differences.
 height=depth*((1-grout)*.72+.11*mid+.07*veins+.025*grain-.11*drip)
 if 'ribbed' in name: height+=.009*np.sin(2*np.pi*16*U)
 dx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*N/16;dy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*N/16
 norm=np.stack([-dx,-dy,np.ones_like(dx)],axis=2);norm/=np.linalg.norm(norm,axis=2,keepdims=True)
 roughmap=np.clip(rough+.13*grout+.10*chip+.035*mid,.25,.99); ao=np.clip(.99-.31*grout-.045*drip,.55,1)
 # glTF texture packing: occlusion R, roughness G, metallic B.
 mr=np.stack([ao,roughmap,np.full_like(ao,.78 if 'metal' in name else 0.0)],axis=2)
 dirs=out/name;dirs.mkdir(exist_ok=True)
 maps=[to_png(color,dirs/'basecolor.png'),to_png(norm*.5+.5,dirs/'normal.png'),to_png(mr,dirs/'orm.png')]
 # periodic seam/normal derivative validation: check wrap differences are not outliers compared to in-tile differences.
 seam_delta=max(float(np.mean(np.abs(color[:,0]-color[:,-1]))),float(np.mean(np.abs(color[0]-color[-1])))); mean_delta=float((np.mean(np.abs(np.diff(color,axis=0)))+np.mean(np.abs(np.diff(color,axis=1))))/2)
 print(name,"wrap vs mean",seam_delta,mean_delta,flush=True)
 assert np.isfinite(norm).all() and np.max(np.abs(np.linalg.norm(norm,axis=2)-1))<1e-12 and seam_delta<=3.5*mean_delta
 meta.append({'id':name,'repeatMetres':8,'maps':maps,'roughnessMean':float(roughmap.mean()),'metallic':.78 if 'metal' in name else 0,'seamMeanRGBDifference':seam_delta,'adjacentMeanRGBDifference':mean_delta,'normalMaxError':float(np.max(np.abs(np.linalg.norm(norm,axis=2)-1))),'basecolorMean':color.mean(axis=(0,1)).tolist()})
 # Offline single-source swatch shading with normal response; no game/asset fit claim.
 light=np.maximum(0,np.sum(norm*np.array([-.35,-.45,.822]),axis=2)); rgb=color*(.42+.58*light[:,:,None])*ao[:,:,None]
 qa.append((name,Image.fromarray(np.uint8(np.clip(rgb,0,1)*255+.5))))
(out/'manifest.json').write_text(json.dumps({'scope':'Six independent generic city architecture PBR material swatches; not models or source-linked assets. BaseColor sRGB, normal and ORM linear. Periodic analytic 8m repeat; validation offline. No runtime install.','resolution':N,'materials':meta},indent=2)+'\n')
from PIL import ImageDraw,ImageFont
board=Image.new('RGB',(1500,1050),(25,30,36));d=ImageDraw.Draw(board);font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';d.text((24,22),'MACRO ARCHITECTURE / SIX MATERIAL DIRECTIONS',font=ImageFont.truetype(bold,29),fill=(235,230,217));d.text((24,62),'Actual generated periodic PBR texture swatches · 8 m scale · offline material QA, not gameplay',font=ImageFont.truetype(font,19),fill=(170,186,194))
for i,(name,img) in enumerate(qa):
 x=24+(i%3)*490;y=110+(i//3)*465;board.paste(img.resize((462,410),Image.Resampling.LANCZOS),(x,y));d.text((x,y+416),name.replace('-',' ').title(),font=ImageFont.truetype(bold,20),fill=(220,224,219))
private=out.parent/'private';private.mkdir(exist_ok=True);board.save(private/'macro-architecture-materials-actual-qa.jpg',quality=94)
print('validated',len(meta),'materials',sum(m['bytes'] for t in meta for m in t['maps']))
