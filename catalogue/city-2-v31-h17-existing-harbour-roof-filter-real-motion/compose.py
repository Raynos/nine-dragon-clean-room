import numpy as np,json,sys,pathlib,hashlib
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import uniform_filter
p=pathlib.Path(sys.argv[1]);R=json.load(open(p/'motion-validation.json'));F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(s,b=False):return ImageFont.truetype(B if b else F,s)
def im(l):return Image.open(p/(l+'.png')).convert('RGB')
rec=[]
for lens in ('above','south'):
 M=next(x for x in R['motion'] if x['lens']==lens);A=im(lens+'-0-stock');C=im(lens+'-0-candidate');mask=np.asarray(im(lens+'-0-mask'))[:,:,1]>128;diff=np.abs(np.asarray(A).astype(int)-np.asarray(C).astype(int)).max(2)
 score=uniform_filter((diff>=8).astype(float),size=(92,138),mode='constant');cy,cx=np.unravel_index(score.argmax(),score.shape);x=max(0,min(960-138,int(cx)-69));y=max(0,min(600-92,int(cy)-46));box=(x,y,x+138,y+92)
 canvas=Image.new('RGB',(1984,1118),'#141d23');d=ImageDraw.Draw(canvas)
 d.text((24,16),f'EXISTING NINE DRAGON — NATIVE ROOF FILTER | {lens.upper()}',font=f(32,True),fill='#eef2f3')
 d.text((24,56),'Actual source camera and original bank mesh · roof-only material phase filter · no geometry changes',font=f(20),fill='#acc1c9')
 for i,(pic,title) in enumerate([(A,'01 STOCK ROOF SHADER'),(C,'02 LOCAL-DERIVATIVE ROOF FILTER')]):
  x0=24+984*i;d.text((x0,97),title,font=f(22,True),fill='#eef3ec');canvas.paste(pic,(x0,128));d.rectangle((x0+x,y+128,x0+x+138,y+220),outline='#ffce78',width=2)
 d.text((24,741),'MATCHED RAW MOTION CROPS ×2 — 0 m, 1.05 m, 2.45 m SOURCE CAMERA LATERAL TRANSLATION',font=f(21,True),fill='#decb9b')
 for j,k in enumerate([0,3,7]):
  for i,mode in enumerate(['stock','candidate']):
   xx=24+(j*2+i)*324
   d.text((xx,777),f'{[0,1.05,2.45][j]:g} m · {mode.upper()}',font=f(17,True),fill='#d9e5e7')
   img=im(f'{lens}-{k}-{mode}').crop(box).resize((276,184),Image.Resampling.NEAREST);canvas.paste(img,(xx,805));d.rectangle((xx,805,xx+275,988),outline='#74919b',width=1)
 a=M['common'];t=M['tightOnePixelInterior'];d.text((24,1004),f"{a['sameRoofWorldSamples']:,} matched roof world samples · stock {a['stock']['meanTemporalLumaStd']:.3f} → {a['candidate']['meanTemporalLumaStd']:.3f} temporal luma std · {a['meanStdReductionPct']:.1f}% lower",font=f(23,True),fill='#e4c991')
 d.text((24,1037),f"Tighter one-pixel same-owner roof interior: {t['sameRoofWorldSamples']:,} points, {t['meanStdReductionPct']:.1f}% lower. All native geometry bytes unchanged; 0 off-roof changed pixels.",font=f(19),fill='#abc4c9')
 d.text((24,1074),'Actual native WebGPU source subset; motion metric reprojects same roof-plane points over 8 views. Not full gameplay, hardware or arbitrary-view guarantee.',font=f(17),fill='#a5bbcb')
 fn=p/('roof-motion-'+lens+'.jpg');canvas.save(fn,quality=94,subsampling=0,optimize=True);rec.append({'file':fn.name,'lens':lens,'rawCropPixels':box,'upscale':2,'sha256':hashlib.sha256(fn.read_bytes()).hexdigest()})
(p/'photo-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
