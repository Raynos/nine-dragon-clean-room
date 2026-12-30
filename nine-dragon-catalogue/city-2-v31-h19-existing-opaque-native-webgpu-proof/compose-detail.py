"""Matched actual GPU pixel crop; no synthesis or independent target-mask claim."""
from PIL import Image,ImageDraw,ImageFont
import numpy as np,pathlib,sys,json,hashlib
p=pathlib.Path(sys.argv[1]);A=Image.open(p/'inspection-stock-native-shader.png').convert('RGB');B=Image.open(p/'inspection-candidate-native-shader.png').convert('RGB')
arr=np.abs(np.asarray(A).astype(np.int16)-np.asarray(B).astype(np.int16)).max(2)
# Actual source lens held re-aim image; crop a contiguous presented window
# around all actual strong changed pixels and surrounding context.
ys,xs=np.where(arr>=8)
assert len(xs)>0
x0=max(0,int(xs.min())-32);x1=min(arr.shape[1],int(xs.max())+33)
if x1-x0<330:
 cx=(x0+x1)//2;x0=max(0,min(arr.shape[1]-330,cx-165));x1=min(arr.shape[1],x0+330)
box=(x0,max(0,int(ys.min())-32),x1,min(arr.shape[0],int(ys.max())+33));w,h=(box[2]-box[0])*2,(box[3]-box[1])*2
crop=[A.crop(box),B.crop(box)]
canvas=Image.new('RGB',(2*w+72,h+176),'#141d23');d=ImageDraw.Draw(canvas)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def F(n,b=False):return ImageFont.truetype(bold if b else font,n)
d.text((24,17),'EXISTING CITY — NATIVE GPU STRUCTURAL DETAIL',font=F(30,True),fill='#f3f1eb')
d.text((24,59),'Same source eye re-aimed toward existing structure · matched actual image crop ×2',font=F(18),fill='#a7c1c9')
for i,im in enumerate(crop):
 x=24+i*(w+24);d.text((x,90),'01 STOCK NATIVE SHADER' if i==0 else '02 H19 SOURCE-FITTED GEOMETRY',font=F(19,True),fill='#f1efea')
 canvas.paste(im.resize((w,h),Image.Resampling.LANCZOS),(x,125))
 d.rectangle((x,125,x+w-1,125+h-1),outline='#7b969f',width=2)
m=arr[box[1]:box[3],box[0]:box[2]]
d.text((24,h+133),f'{int(np.count_nonzero(m)):,} changed RGB pixels in unscaled crop · {int((m>=8).sum()):,} ≥8/255',font=F(18,True),fill='#e6cca0')
d.text((24,h+157),'Actual software-WebGPU cityWalls + native Whole source subset; not complete game/dressing.',font=F(15),fill='#a7c1c9')
fn=p/'matched-inspection-detail-native-gpu.jpg';canvas.save(fn,quality=92,subsampling=0,optimize=True)
(p/'detail-crop-receipt.json').write_text(json.dumps({'scope':'Same exact source-eye inspection raw GPU pixels, identical source crop ×2 Lanczos for legibility. No synthetic render or independent GPU first-hit attribution.','sourceFiles':['inspection-stock-native-shader.png','inspection-candidate-native-shader.png'],'actualCropBoxPixels':box,'upscale':2,'changedRGBPixelsUnscaled':int(np.count_nonzero(m)),'changedAtLeast8Unscaled':int((m>=8).sum()),'output':fn.name,'sha256':hashlib.sha256(fn.read_bytes()).hexdigest()},indent=2)+'\n')
