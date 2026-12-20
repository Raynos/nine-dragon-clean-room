"""Adapt CC0 ambientCG maps for Nine Dragon. See manifest.json for provenance.
Reads official 1K-JPG archives; extracts only bitmap PBR maps, never .blend or binaries.
Optional downloads: --download (license: https://docs.ambientcg.com/license/).
"""
from pathlib import Path
from zipfile import ZipFile
import argparse, json, hashlib, urllib.request, io
from PIL import Image, ImageDraw, ImageFont
import numpy as np
p=argparse.ArgumentParser();p.add_argument('--download',action='store_true');p.add_argument('--root',default='.');a=p.parse_args();root=Path(a.root)
materials=[('PaintedPlaster012','aged off-white plaster',None),('PaintedPlaster003','scratched green plaster',None),('Tiles004','jade wall tiles',None),('Wood092','photogrammetric warm wood',.8)]
records=[]
out=root/'maps';out.mkdir(exist_ok=True)
for key,name,realWidth in materials:
 zpath=root/(key+'_1K-JPG.zip');url='https://ambientcg.com/get?file='+zpath.name
 if not zpath.is_file() and a.download:
  req=urllib.request.Request(url,headers={'User-Agent':'Wildshard Nine Dragon asset authoring'})
  with urllib.request.urlopen(req,timeout=45) as res:zpath.write_bytes(res.read(40_000_000))
 with ZipFile(zpath) as z:
  assert z.testzip() is None;paths=z.namelist();dest=out/key;dest.mkdir(exist_ok=True)
  def get(s,optional=False):
   candidate=next((n for n in paths if n.endswith('_'+s+'.jpg')),None)
   if optional and not candidate:return None
   assert candidate,(key,s)
   raw=z.read(candidate);im=Image.open(io.BytesIO(raw)); assert im.size==(1024,1024)
   return raw,im
  b,base=get('Color');(dest/'basecolor.jpg').write_bytes(b)
  b,norm=get('NormalGL');(dest/'normal.jpg').write_bytes(b)
  b,rough=get('Roughness');(dest/'roughness.jpg').write_bytes(b)
  ao=get('AmbientOcclusion',True)
  ar=ao[1].convert('L') if ao else Image.new('L',(1024,1024),255)
  Image.merge('RGB',(ar,rough.convert('L'),Image.new('L',(1024,1024),0))).save(dest/'orm.png')
  disp=get('Displacement',True)
  if disp:(dest/'displacement.jpg').write_bytes(disp[0])
  records.append({'id':key,'name':name,'assetUrl':'https://ambientcg.com/view?id='+key,'downloadUrl':url,'archiveSha256':hashlib.sha256(zpath.read_bytes()).hexdigest(),'license':'CC0 1.0','licenseUrl':'https://docs.ambientcg.com/license/','physicalSourceWidthMetres':realWidth,'mapping':'Use per-asset authored metric UV repeat; only Wood092 declares 0.8m scanned width, others choose an appropriate mapped size.','files':{x.name:hashlib.sha256(x.read_bytes()).hexdigest() for x in dest.iterdir()},'normal':'OpenGL tangent +Y','orm':'R=ambient occlusion, G=roughness, B=0 (nonmetal)'})
# RGB raw material map swatches labelled, not an actual game capture
w=Image.new('RGB',(1440,762),'#131b1d');draw=ImageDraw.Draw(w);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',21)
for j,m in enumerate(records):
 raw=Image.open(out/m['id']/'basecolor.jpg').resize((360,360),Image.Resampling.LANCZOS)
 w.paste(raw,(j*360,0));draw.text((j*360+8,370),m['id'],fill='white',font=font)
 n=Image.open(out/m['id']/'normal.jpg').resize((360,360),Image.Resampling.LANCZOS)
 w.paste(n,(j*360,402))
w.save(root/'cc0-material-swatches.jpg',quality=93)
(root/'manifest.json').write_text(json.dumps({'attribution':'Created using the listed materials from ambientCG.com, licensed CC0 1.0 Universal. The Wood092 original is surface photogrammetry. Other selected materials are procedural by ambientCG, not our original maps. Adaptation extracts direct PBR textures and packs ORM. No live API usage or bundled .blend files.', 'materials':records},indent=2))
print(f'Extracted {len(records)} PBR material sets, all source hash recorded')
