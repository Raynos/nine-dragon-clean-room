import pathlib,json,hashlib,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,label,find_objects,uniform_filter
d=pathlib.Path(sys.argv[1]);sh=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(n,b=False):return ImageFont.truetype(B if b else F,n)
def read(p,lens,name):return np.asarray(Image.open(p/(lens+'-'+name+'.png')).convert('RGB')).astype(np.int16)
results={};changed={}
for kind,p in [('isolated',d),('context',d/'context')]:
 receipt=json.load(open(p/'shader-capture-receipt.json'));state=receipt['state']
 assert receipt['status']=='rendered' and len(receipt['images'])==18 and not receipt['events'] and not state['errors']
 assert state['backend']=='WebGPU' and state['geometry']['stockInstances']==state['geometry']['candidateInstances']==7104
 assert state['geometry']['triangles']==56832 and state['geometry']['selectorBytes']==28416
 assert len(state['geometry']['selectorIndices'])==20
 assert all(x['exactStockCandidate'] and x['exactSourceRegister'] for x in state['geometry']['attributes'])
 assert len(state['gpuGeometry'])==8 and all(x['available'] and x['exact'] for x in state['gpuGeometry'])
 for im in receipt['images']:assert sh(p/im['name'])==im['sha256']
 stats=[]
 for lens in ['above','south','above-yaw']:
  a,b,m=[read(p,lens,x) for x in ('stock','candidate','mask')]
  diff=np.abs(a-b).max(2);masks=m.max(2)>128
  assert set(np.unique(m).tolist()) in ({0,226},{0,255})
  off=(diff>0)&~masks;off1=off&~binary_dilation(masks,structure=np.ones((3,3),bool))
  if kind=='isolated':assert not off.any()
  else:assert not off1.any() and (diff[off].max()<=1 if off.any() else True)
  checks={}
  for stage in (['stock-repeat','noop','restored','candidate-repeat'] if lens!='above-yaw' else ['restored']):
   v=read(p,lens,stage);wanted=b if stage=='candidate-repeat' else a
   assert np.array_equal(v,wanted),(kind,lens,stage);checks[stage]=True
  v={'lens':lens,'targetMaskPixels':int(masks.sum()),'totalRGBChangedPixels':int((diff>0).sum()),'changedAtLeast8':int((diff>=8).sum()),'outsideTargetMaskAnyRGB':int(off.sum()),'outsideOnePixelDilationAnyRGB':int(off1.sum()),'maxOffMaskRGBDiff':int(diff[~masks].max()),'changedAtLeast8OffMask':int(((diff>=8)&~masks).sum()),'maskDiagnosticActualGPU':True,'stockAndCandidateChecks':checks}
  stats.append(v)
  if kind=='context' and lens!='above-yaw':changed[lens]=(a,b,diff,masks,v)
 results[kind]={'frames':len(receipt['images']),'actualSourceNativeAttributes':state['geometry']['attributes'],'actualGPUAttributeParity':state['gpuGeometry'],'verifiedNativeGPUBytes':sum(x['bytes'] for x in state['gpuGeometry']),'stockPartCount':7104,'stockTriangles':56832,'candidatePartCount':7104,'candidateTriangles':56832,'newMaterialSelectorBytes':28416,'stockDrawContract':state['geometry']['nativeDrawContract'],'selectedSourceLots':20,'actualRendererContext':state.get('context'), 'cameraResults':stats}
total={'scope':'Original full opposite-bank native mesh draw (not playable city), stock vs opt-in macro material only. CPU geometry verified against H16 exact source register and actual immutable backend GPU bytes verified identically. Both exact archived source cameras dry daylight; tiny same-eye yaw diagnostic separately labeled. Context pass adds native original mountain geometry, harbour-water and static sky dome, fixed exact source grade (no dynamic eye/glow/film grain/clouds or full game).','results':results}
(d/'matched-validation.json').write_text(json.dumps(total,indent=2)+'\n')
boardReceipts=[]
for lens,(a,b,diff,mask,v) in changed.items():
 # Main matched image, no altered pixels. Rectangular magnification is from
 # exact source frame and repeated after/candidate pixels. Use full city crop
 # at the same location, preserving actual terrain context.
 Y=np.where(mask)[0];Y0=max(0,min(int(np.quantile(Y,.08))-10,340));Y1=600
 boardH=766+(600-Y0)+64
 c=Image.new('RGB',(1984,boardH),(17,25,31));draw=ImageDraw.Draw(c);draw.text((24,14),'NINE DRAGON — EXISTING OPPOSITE-BANK ARCHITECTURE',font=font(34,True),fill='#edf3f6')
 lab='ABOVE RIDGE · 14:00 · EXACT RECORDED SOURCE EYE' if lens=='above' else 'SOUTH · 12:00 · EXACT RECORDED SOURCE EYE'
 draw.text((24,57),lab,font=font(24),fill='#a1b9c7')
 # A 960x260 window at city below the terrain; choose y via mask, not taste.
 Y=np.where(mask)[0];Y0=max(0,min(int(np.quantile(Y,.08))-10,340));Y1=600
 # full width section; show full 960px exact before + after
 for i,img in enumerate([a,b]):
  x=24+i*984
  draw.text((x,94),'01  CURRENT STOCK SOURCE' if i==0 else '02  MATERIAL-ONLY MACRO ART CANDIDATE',font=font(22,True),fill='#eff2ee')
  I=Image.fromarray(img.astype(np.uint8));c.paste(I,(x,126))
  draw.rectangle((x,126+Y0,x+959,725),outline='#d5bc73',width=2)
  draw.text((x,738),'MATCHED CITY STRIP — CURRENT SOURCE FRAME',font=font(18,True),fill='#c7b984')
  strip=I.crop((0,Y0,960,600))
  c.paste(strip,(x,766))
  # strip heights variable; crop board bottom footer reserved, fit if necessary
 draw.rectangle((0,boardH-64,c.width,c.height),fill=(17,25,31))
 draw.text((24,boardH-58),f"{v['totalRGBChangedPixels']:,} changed RGB pixels · {v['changedAtLeast8']:,} ≥8/255 · 7,104 original instanced parts, zero new buildings",font=font(22,True),fill='#e4c991')
 draw.text((24,boardH-29),'Actual WebGPU bank + original mountain/harbour/dome source, fixed native grade; no clouds, playable foreground or gameplay claim.',font=font(18),fill='#a4bdca')
 fn=d/('matched-context-'+lens+'.jpg');c.save(fn,quality=94,subsampling=0,optimize=True)
 boardReceipts.append({'file':fn.name,'sha256':sh(fn),'source':lens,'crop':[0,Y0,960,600],'sourceStockAndCandidateExactUnscaled':True})
# Detail of each source lens: choose high-change compact 190x200 window
# from actual target mask, same pixels and same x2 visual context.
c=Image.new('RGB',(1616,1080),(17,25,31));q=ImageDraw.Draw(c);q.text((24,18),'EXISTING HARBOUR LOTS — MACRO MATERIAL STUDY',font=font(34,True),fill='#edf3f6')
q.text((24,60),'Actual native source frames · matching source crop ×2 · no geometry or new lots',font=font(21),fill='#9bb8c8')
for j,(lens,(a,b,diff,mask,v)) in enumerate(changed.items()):
 # Optimize strong-change content over fixed crop; no data-dependent grading.
 score=uniform_filter((diff>=8).astype(float),size=(190,260),mode='constant');cy,cx=np.unravel_index(score.argmax(),score.shape)
 x0=max(0,min(960-260,int(cx)-130));y0=max(0,min(600-190,int(cy)-95));box=(x0,y0,x0+260,y0+190)
 y=107+j*455
 q.text((24,y),f'{lens.upper()} — native selected-lot view',font=font(25,True),fill='#f3ede1')
 for i,img in enumerate([a,b]):
  x=24+i*796
  q.text((x,y+32),'01 STOCK' if i==0 else '02 STRUCTURAL RHYTHM & EXISTING ROOF FINISH',font=font(20,True),fill='#d8dfdf')
  preview=Image.fromarray(img.astype(np.uint8)).crop(box).resize((520,380),Image.Resampling.LANCZOS)
  c.paste(preview,(x+120,y+57))
  q.rectangle((x+120,y+57,x+639,y+437),outline='#859da7',width=2)
 boardReceipts.append({'file':'matched-context-details.jpg','lens':lens,'exactSourceCrop':list(box),'upscaled':True})
q.text((24,1032),'Native WebGPU, exact existing source geometry. No new building, only selected-lot façade and roof material rhythm.',font=font(20),fill='#e4c991')
fn=d/'matched-context-details.jpg';c.save(fn,quality=93,subsampling=0,optimize=True)
for row in boardReceipts:
 if not row.get('sha256'):row['sha256']=sh(d/row['file'])
(d/'board-receipt.json').write_text(json.dumps({'boards':boardReceipts},indent=2)+'\n')
print(json.dumps({k:{'frames':v['frames'],'results':v['cameraResults']} for k,v in results.items()},indent=2))
