import json,sys,pathlib,hashlib,collections
from PIL import Image,ImageDraw,ImageFont
import numpy as np
p=pathlib.Path(sys.argv[1]);r=json.load(open(p/'shader-capture-receipt.json'));d=json.load(open(pathlib.Path(__file__).resolve().parent/'data/gpu-input-receipt.json'));name=r['state']['name'];scope=next(x for x in d['receipt'] if x['lens']==name)
names=['stock-a','stock-b','noop','candidate-a','candidate-b','restored','audit-a','audit-b']
assert all(n in r for n in names) and r['status']=='rendered'
ims={n:np.asarray(Image.open(p/(n+'.png')).convert('RGB')) for n in names};assert all(a.shape==(800,1280,3) for a in ims.values())
hashes={n:hashlib.sha256(a.tobytes()).hexdigest() for n,a in ims.items()}
def diff(a,b):return np.max(np.abs(ims[a].astype('int16')-ims[b].astype('int16')),axis=-1)
checks={}
for a,b in [('stock-a','stock-b'),('stock-a','noop'),('candidate-a','candidate-b'),('stock-a','restored'),('audit-a','audit-b')]:
 x=diff(a,b);checks[a+'= '+b]={'changed':int((x>0).sum()),'max':int(x.max()),'preToneHashExact':r[a]['linear']['sha256']==r[b]['linear']['sha256']}
g=ims['audit-a'];green=(g[...,1]>200)&(g[...,0]<30)&(g[...,2]<30);magenta=(g[...,0]>200)&(g[...,2]>200)&(g[...,1]<30)
actual=diff('stock-a','candidate-a');protected=~green
gpu=r['stock-a']['gpu'];bufExact=all(r[n]['gpu']==gpu for n in names)
linearExact=all(x['preToneHashExact'] for x in checks.values());pixelExact=all(x['changed']==0 for x in checks.values());off=int(np.sum((actual>0)&protected));sig=int((actual>=8).sum());sigOff=int(np.sum((actual>=8)&protected));greenCount=int(np.sum(green));passAll=linearExact and pixelExact and bufExact and off==0 and greenCount>0 and sig>=100
summary={'sourcePin':d['sourcePin'],'lens':name,'scope':'Actual current source native cityWalls and Whole/Joined subset, simplified lighting and no dynamic district dressing; independent exact source semantic audit from same actual renderer; not gameplay, not installed.','status':'STRICT PASS' if passAll else 'HOLD','nativeFrames':len(names),'sourceOwners':scope['admittedOwnerCount'],'sourceTriangles':scope['stockTriangles'],'nearContextCells':scope['nearUnchangedSourceCells'],'targetMaskNativePixels':greenCount,'protectedMagentaPixels':int(magenta.sum()),'significantNativeRGB':sig,'anyRGBChanged':int((actual>0).sum()),'offTargetChanged':off,'offTargetSignificant':sigOff,'allOriginalBufferExact':bufExact,'actualGPUBufferBytes':sum(x['bytes'] for x in gpu.values()),'actualGPUBufferHashes':gpu,'stockPreTone':r['stock-a']['linear'],'candidatePreTone':r['candidate-a']['linear'],'rawControls':checks,'imageRGBHashes':hashes,'sourceInputSHA256':scope['dataSHA256'],'singleSample':all(x==1 for n in names for x in r[n]['pipelineSamples']),'guardMaskSha256':hashlib.sha256(green.tobytes()).hexdigest()}
json.dump(summary,open(p/'native-validation.json','w'),indent=2)
print(json.dumps(summary,indent=2))
# Actual matched native photos, no display resampling except detail crop; HOLD clearly marked if any proof fails.
st=ims['stock-a'];ca=ims['candidate-a'];F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def ft(n,b=False):return ImageFont.truetype(B if b else F,n)
board=Image.new('RGB',(2608,943),'#111c25');dr=ImageDraw.Draw(board);dr.text((18,9),'NINE DRAGON CITY 2  |  ACTUAL NATIVE WEBGPU ROOF & TERRACE MATERIAL',font=ft(34,1),fill='#e4ebef');dr.text((18,52),f'{name.replace("-"," ").upper()}  •  original authored FOV  •  {summary["status"]}  •  NOT gameplay',font=ft(23),fill='#afc3c9');dr.text((18,86),'01 / ORIGINAL NATIVE SOURCE',font=ft(23,1),fill='#e4ebef');dr.text((1310,86),'02 / EXISTING ROOF BANKS — OPT-IN NATIVE MATERIAL',font=ft(23,1),fill='#e4ebef');board.paste(Image.fromarray(st),(18,118));board.paste(Image.fromarray(ca),(1310,118));dr.text((18,919),f'{summary["sourceOwners"]} source owners • {summary["significantNativeRGB"]:,} native significantly changed pixels • off exact source mask {off} • GPU source geometry readback {"exact" if bufExact else "HOLD"}',font=ft(22),fill='#bbd3c6');board.save(p/'actual-native-matched.jpg',quality=92)
if sig>0:
 from scipy.ndimage import uniform_filter
 dens=uniform_filter((actual>=8).astype(float),size=(130,210));iy,ix=np.unravel_index(np.argmax(dens),dens.shape);x=max(0,min(1280-524,ix-262));y=max(0,min(800-340,iy-170));crop=(x,y,x+524,y+340)
 board=Image.new('RGB',(2130,790),'#111c25');dr=ImageDraw.Draw(board);dr.text((16,12),'ACTUAL SOURCE ROOF DETAIL — MATCHED 2× CROP',font=ft(28,1),fill='#e4ebef');dr.text((16,50),f'{name.replace("-"," ")} • {summary["status"]} • identical camera/light; exact source geometry, NOT gameplay',font=ft(20),fill='#aac1c9');board.paste(Image.fromarray(st).crop(crop).resize((1048,680),Image.Resampling.NEAREST),(16,83));board.paste(Image.fromarray(ca).crop(crop).resize((1048,680),Image.Resampling.NEAREST),(1066,83));board.save(p/'actual-native-detail.jpg',quality=92)
sys.exit(0 if passAll else 2)
