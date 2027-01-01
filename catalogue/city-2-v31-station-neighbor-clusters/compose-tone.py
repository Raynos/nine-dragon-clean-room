import json,sys,pathlib,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
P,O=map(pathlib.Path,sys.argv[1:3]);F='/usr/share/fonts/truetype/dejavu/DejaVuSans';font=lambda n,b=False:ImageFont.truetype(F+('-Bold' if b else '')+'.ttf',n)
r=json.load(open(O/'opaque-tone-receipt.json')); report={}
for view in ('wide','inspection'):
 a=np.array(Image.open(P/f'{view}-raster-stock.ppm').convert('RGB'));b=np.array(Image.open(P/f'{view}-raster-trial.ppm').convert('RGB'));c=np.array(Image.open(P/f'{view}-raster-combined.ppm').convert('RGB'))
 m=np.fromfile(P/f'{view}-raster-combined-owners.bin',np.uint8).reshape(1600,2560);tone=(m==6);geom=(m>0)&(m<6);all_=tone|geom;diff=np.max(np.abs(c.astype(np.int16)-a.astype(np.int16)),axis=2)
 ys,xs=np.where(all_);bb=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)] if len(xs) else [0,0,2560,1600]
 report[view]={'frameResolution':[1280,800],'supersampledToneNearestDepthSamples':int(tone.sum()),'geometryNearestDepthSamples':int(geom.sum()),'toneEquivalentPixels':float(tone.sum()/4),'allEquivalentPixels':float(all_.sum()/4),'changedEquivalentPixelsDelta12':float((diff>12).sum()/4),'changedFullFrameFractionDelta12':float((diff>12).mean()),'maxDelta':int(diff.max()),'boundsSupersampled':bb,'scope':'Source-stock depth raster, not live. Palette-plane proxy and geometric relief are separate. Geometry/texture mask identity still needs current runtime validation.'}
 if view=='wide':
  # Exact original source lens three arms; matching crop of visible target bounds
  # enlarged to readable size, full-frame miniatures alongside. Not re-aimed.
  X=max(0,bb[0]-75);Y=max(0,bb[1]-60);U=min(2560,bb[2]+75);T=min(1600,bb[3]+60)
  if T-Y<900:T=min(1600,Y+900)
  if U-X<300:X=max(0,X-(300-(U-X))//2);U=min(2560,X+300)
 else:
  X=max(0,bb[0]-125);Y=max(0,bb[1]-70);U=min(2560,bb[2]+125);T=min(1600,bb[3]+100)
  if U-X<520:X=max(0,X-(520-(U-X))//2);U=min(2560,X+520)
  if T-Y<900:T=min(1600,Y+900)
 pad=20;W=400;cw=400;cropH=840;top=140;fh=250
 o=Image.new('RGB',(3*(W+pad)+pad,top+fh+cropH+140),(22,31,35));dr=ImageDraw.Draw(o)
 dr.text((pad,23),'STATION ROAD | EXISTING SOURCE CLUSTERS 2668 + 2669',font=font(27,True),fill=(225,184,124))
 dr.text((pad,63),('Authored 52° source frame • matched crop of actual far wall cluster' if view=='wide' else 'Same source eye, re-aimed 26° inspection • matched crop'),font=font(23,True),fill=(238,237,228))
 dr.text((pad,99),'Native cell depth raster • no camera/stock change between arms • optional opaque pigment field, not live shader',font=font(17),fill=(174,190,188))
 for i,(arr,name) in enumerate(zip([a,b,c],['01 / STOCK NATIVE','02 / FITTED GEOMETRY','03 / GEOMETRY + TONE'])):
  x=pad+i*(W+pad);im=Image.fromarray(arr);thumb=im.resize((W,250),Image.Resampling.LANCZOS)
  dr.text((x,top-24),name,font=font(17,True),fill=(225,187,125))
  o.paste(thumb,(x,top)); dr.rectangle((x+X*W/2560,top+Y*fh/1600,x+U*W/2560,top+T*fh/1600),outline=(255,191,83),width=2)
  crop=im.crop((X,Y,U,T));crop.thumbnail((cw,cropH),Image.Resampling.LANCZOS);# enlarge same crop, keep actual ratio
  sc=min(cw/(U-X),cropH/(T-Y));crop=im.crop((X,Y,U,T)).resize((int((U-X)*sc),int((T-Y)*sc)),Image.Resampling.LANCZOS)
  o.paste(crop,(x+(cw-crop.width)//2,top+fh+25))
 y=top+fh+cropH+50
 dr.text((pad,y),f"Nearest depth: {tone.sum()/4:,.0f} additional tone-equivalent pixels + {geom.sum()/4:,.0f} geometry-equivalent pixels in this offline frame.",font=font(19),fill=(225,184,124))
 dr.text((pad,y+30),'OFFLINE NATIVE GEOMETRY / CPU MASK DIAGNOSTIC — NOT GAMEPLAY. Source windows/fixture masks unchanged.',font=font(18),fill=(174,190,188))
 file=O/f'0{3 if view=="wide" else 4}-station-{view}-geometry-plus-tone.jpg';o.save(file,quality=92,subsampling=0,optimize=True);report[view]['photoSha256']=hashlib.sha256(file.read_bytes()).hexdigest();report[view]['matchedCropSupersampled']=[X,Y,U,T]
(O/'opaque-tone-visible-receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
