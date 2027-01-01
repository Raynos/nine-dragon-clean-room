import pathlib,json,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import uniform_filter
D=pathlib.Path(sys.argv[1]);R=json.load(open(D/'gpu-validation.json'));a=Image.open(D/'stock-a.png').convert('RGB');b=Image.open(D/'analytic-a.png').convert('RGB');W,H=a.size
font='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=ImageFont.truetype(font+'.ttf',25);bold=ImageFont.truetype(font+'-Bold.ttf',31)
# Real native raw screenshots, same resolution, same source view, side by side. No derived box resolve here.
out=Image.new('RGB',(2*(W+18)+18,H+145),(19,28,35));dr=ImageDraw.Draw(out);dr.text((18,10),'NINE DRAGON / ACTUAL NATIVE GPU — FIXED SINGLE-SAMPLE '+('PASS' if R['strictThisStrategyPass'] else 'HOLD'),font=bold,fill='white')
dr.text((18,48),f'{R["owners"]} existing source owners | {R["triangles"]:,} original triangles | native {W}×{H} | NOT gameplay',font=f,fill='#b4c8d9')
for i,(im,lab) in enumerate([(a,'01 ORIGINAL NATIVE SOURCE'),(b,'02 ANALYTICAL MATERIAL CANDIDATE')]):
 x=18+i*(W+18);dr.text((x,83),lab,font=f,fill='white');out.paste(im,(x,115))
m=R['comparisons']['analytic-noop__analytic-a'];dr.text((18,H+119),f'{m["nativeRaster"]["atLeast8"]:,} significant native pixels | {m["nativeOffTargetUnion"]["pixels"]} off-target | H21 hardware MSAA still HOLD',font=f,fill='#b4c8d9')
out.save(D/'h22-actual-native-raw-comparison.jpg',quality=92)
# Same actual native pixels concentrated detail for reading source tiers (no recolor/sharpen).
d=np.max(np.abs(np.asarray(a,dtype=np.int16)-np.asarray(b,dtype=np.int16)),2);side=min(360,W,H);density=uniform_filter((d>=8).astype(float),size=(side,side));y,x=np.unravel_index(np.argmax(density),density.shape);left=max(0,min(W-side,int(x-side//2)));top=max(0,min(H-side,int(y-side//2)));crop=(left,top,left+side,top+side)
detail=Image.new('RGB',(2*(side*2+18)+18,side*2+145),(19,28,35));dr=ImageDraw.Draw(detail);dr.text((18,10),'MATCHED ACTUAL SOURCE DETAIL — '+('FIXED SAMPLE PASS' if R['strictThisStrategyPass'] else 'HOLD'),font=bold,fill='white');dr.text((18,48),f'Exact native crop ({left},{top}) {side}×{side}, display enlarged 2× only | no gameplay',font=f,fill='#b4c8d9')
for i,(im,lab) in enumerate([(a,'ORIGINAL SOURCE'),(b,'ANALYTICAL MATERIAL')]):
 x0=18+i*(side*2+18);dr.text((x0,83),lab,font=f,fill='white');detail.paste(im.crop(crop).resize((side*2,side*2),Image.Resampling.NEAREST),(x0,115))
dr.text((18,side*2+119),'Identical camera, sample grid and original geometry; only optional current-source material changed.',font=f,fill='#b4c8d9')
detail.save(D/'h22-native-matched-detail.jpg',quality=92)
