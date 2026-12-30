"""Label genuine native geometry renders; compute candidate fragment ownership
from our offline depth-buffer, not from the game renderer.
"""
import json,gzip,sys,pathlib,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P,O=map(pathlib.Path,sys.argv[1:3]);F='/usr/share/fonts/truetype/dejavu/DejaVuSans';font=lambda n,b=False:ImageFont.truetype(F+('-Bold' if b else '')+'.ttf',n)
r=json.load(open(P/'wide-source-geometry.json'));fit=json.load(gzip.open(O/'placements.json.gz')); names=sorted(fit['receipt']['fitFamilies']); S=[2560,1600]
report={}
for view in ('wide','inspection'):
 files=[P/f'{view}-raster-{arm}.ppm' for arm in ('stock','trial')]
 ims=[Image.open(p).convert('RGB') for p in files];mask=np.fromfile(P/f'{view}-raster-trial-owners.bin',np.uint8).reshape(S[1],S[0])
 a=np.array(ims[0]);b=np.array(ims[1]);hit=(mask>0);counts={names[i-1]:int((mask==i).sum()) for i in range(1,6)}
 # The candidate ownership is final nearest raster depth, not a screen-space
 # projection of its fit box, and not an in-game shader or alpha test.
 hitN=int(hit.sum());ys,xs=np.where(hit);bounds=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)] if hitN else None
 diff=np.max(np.abs(a.astype(np.int16)-b.astype(np.int16)),axis=2)
 report[view]={'pixelSamples':S[0]*S[1],'candidateSamples':hitN,'sourceRasterFraction':hitN/(S[0]*S[1]),'candidateSampleEquivalent1280x800':hitN/4,'nearestCandidateSamplesPerFamily':counts,'boundsSupersampled':bounds,'meanColorDifferenceAtCandidateSamples':float(diff[hit].mean()) if hitN else None,'changedSamplesGt12':int((diff>12).sum()),'scope':'Opaque offline source geometry as rasterized, no live game shaders or dressed layers. Supersampled 2x source frame, exact stock+candidate depth/geometry, source camera.'}
 W,H=1280,800;pad=22;top=126;footer=86
 out=Image.new('RGB',(W+pad*2,top+2*(H+pad)+footer),(23,32,37));dr=ImageDraw.Draw(out)
 title='STATION ROAD  /  TWO EXISTING HOUSING CLUSTERS 2668 + 2669'
 dr.text((pad,20),title,font=font(26,True),fill=(225,173,109))
 subtitle='Native fixed source camera  •  unmodified 52° lens' if view=='wide' else 'Same fixed source eye  •  re-aimed 26° inspection crop'
 dr.text((pad,59),subtitle,font=font(30,True),fill=(239,240,228))
 dr.text((pad,99),'Source native geometry + matching target paint proxies · 2× raster sampled',font=font(20),fill=(170,186,188))
 for i,img in enumerate(ims):
  y=top+i*(H+pad);img=img.resize((W,H),Image.Resampling.LANCZOS);out.paste(img,(pad,y))
  dr.rectangle((pad+14,y+14,pad+255,y+60),fill=(22,29,32));dr.text((pad+25,y+22),('STOCK' if i==0 else f"{len(fit['accepted'])} FITTED TRIALS"),font=font(25,True),fill=(244,237,219))
 y=top+2*(H+pad)+4
 dr.text((pad,y),f'{hitN/4:,.0f} candidate-equivalent pixels in this 1280×800 offline frame • {hitN/(S[0]*S[1]):.2%} sample coverage',font=font(22),fill=(229,185,121))
 dr.text((pad,y+34),'OFFLINE NATIVE GEOMETRY • NOT GAMEPLAY • No game shader, dynamic near dressing, or production integration.',font=font(18),fill=(172,189,188))
 path=O/f'0{1 if view=="wide" else 2}-groups2668-2669-{view}-comparison.jpg';out.save(path,quality=91,subsampling=0,optimize=True)
 report[view]['photoSha256']=hashlib.sha256(path.read_bytes()).hexdigest()
r.update({'renderMode':'software perspective raster, 2x supersample and tone-aware source palette, identical fixed lights; approximate atmospheric tint; no live engine','renderResolution':S,'candidateTriangles':len(fit['accepted']) and fit['receipt']['triangles'],'evidence':report})
(O/'raster-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
print(json.dumps(report,indent=2))
