"""Standalone independent procedural terrain material compiler. Uses the adjacent independent generic architecture generator only; no scene/source inputs."""
from pathlib import Path
from importlib.machinery import SourceFileLoader
from PIL import Image
import io,json,hashlib,numpy as np,sys
HERE=Path(__file__).resolve().parent
GENERATOR=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else HERE.parent/'generic-large-terrain-retaining-assemblies/generate.py'
G=SourceFileLoader('terrain_generic_pbr',str(GENERATOR)).load_module()
def decode(b):return np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(float)/255
def linear(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def encoded(x):return np.where(x<=.0031308,12.92*x,1.055*np.maximum(x,0)**(1/2.4)-.055)
roles=[
('weathered-sandstone','cliff-warm-sandstone'),
('olive-shale','cliff-gray-shale'),
('rough-dressed-stone-facing','weathered-cut-stone'),
('wet-mineral-channel','wet-mineral-stone'),
('compacted-earth-fill','packed-dark-earth'),
('root-bound-moss-soil','moss-covered-earth'),
('aged-cast-retaining-mineral','weathered-dressed-concrete'),
]
result=[]
for name,paint in roles:
 c,r,m=G.PAINT[paint];cat=G.CATEGORIES[paint];src=G.TEXTURE_BANK[cat];base=encoded(linear(decode(src['base']))*np.array(c));normal=decode(src['normal'])*2-1;normal[...,:2]*=.63;normal/=np.linalg.norm(normal,axis=-1,keepdims=True);normal=normal*.5+.5;mr=decode(src['mr']);mr[...,0]=1-(1-mr[...,0])*.25;mr[...,1]*=r;mr[...,2]*=m
 tex={'basecolor-srgb':base,'tangent-normal':normal,'occlusion-roughness-metalness':mr};files={}
 for k,a in tex.items():
  assert a.shape==(256,256,3);b=G.png(a);im=decode(b);stats={}
  for axis in [0,1]:
   internal=float(np.mean(abs(np.diff(im,axis=axis))));boundary=float(np.mean(abs(np.take(im,0,axis=axis)-np.take(im,-1,axis=axis))))
   assert boundary<=internal*2.2+.025
   stats[str(axis)]={'meanNeighborDelta':internal,'periodicBoundaryMeanDelta':boundary}
  if k=='tangent-normal':assert np.max(abs(np.linalg.norm(im*2-1,axis=-1)-1))<.013
  fn=name+'-'+k+'.png';(HERE/fn).write_bytes(b);files[k]={'file':fn,'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'periodicSeamAudit':stats}
 result.append({'material':name,'physicalRepeatM':G.UV_SCALE[cat],'textureSize':[256,256],'channels':{'basecolor':'sRGB color; actual material factor already baked','tangent-normal':'linear tangent-space +Y convention','occlusion-roughness-metalness':'linear R ambient occlusion, G absolute roughness, B absolute metallic'},'textures':files,'normalScale':1,'AOScale':1,'baseColorFactor':[1,1,1,1],'roughnessFactor':1,'metallicFactor':1})
(HERE/'independent-material-manifest.json').write_text(json.dumps({'scope':'Independent tileable generic procedural geology art; no original scene, source texture, dimensions, placement, or ownership. Values are physical repeat size suggestions for freely authored material.','materialVariants':len(result),'textureFiles':len(result)*3,'materials':result},indent=2)+'\n')
print(len(result),'variants',len(result)*3,'maps',sum(f['bytes']for d in result for f in d['textures'].values()),'bytes')
