import pathlib,sys,json,hashlib,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,uniform_filter
p=pathlib.Path(sys.argv[1]);init=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else None;cfg=json.load(open(p/'source-selection-receipt.json'));sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(s,b=False):return ImageFont.truetype(B if b else F,s)
results={};boards=[];details={}
for tier,count,select in [('desktop',7104,320),('phone',3934,207)]:
 q=p/tier;r=json.load(open(q/'shader-capture-receipt.json'));s=r['state'];assert r['status']=='rendered' and len(r['images'])==20 and not r['events'] and not s['errors'];assert s['tier']==tier and s['backend']=='WebGPU';assert s['geometry']['stockInstances']==s['geometry']['candidateInstances']==count and s['geometry']['triangles']==count*8
 assert len(s['geometry']['selectorIndices'])==select and s['geometry']['selectorIndices']==cfg[tier]['selectedIndices'] and len(s['gpuGeometry'])==8
 assert all(a['exactStockCandidate'] and a['exactSourceRegister'] for a in s['geometry']['attributes']) and all(a['available'] and a['exact'] for a in s['gpuGeometry'])
 for imr in r['images']:assert sha(q/imr['name'])==imr['sha256']
 def im(id,k):return np.asarray(Image.open(q/(id+'-'+k+'.png')).convert('RGB')).astype(np.int16)
 def mask(id,k):
  a=im(id,k);assert set(np.unique(a).tolist())=={0,255};return a.max(2)>128
 stats=[]
 for lens in ('above','south'):
  A=im(lens,'stock');Macro=im(lens,'macro-only');Roof=im(lens,'roof-only');Both=im(lens,'candidate');M=mask(lens,'mask');RM=mask(lens,'roof-mask');assert not (RM&~M).any()
  assert np.array_equal(A,im(lens,'stock-repeat')) and np.array_equal(A,im(lens,'noop')) and np.array_equal(A,im(lens,'restored')) and np.array_equal(Both,im(lens,'candidate-repeat'))
  priorDiagnosticParity={}
  if tier=='desktop':
   for name,v in [('stock',A),('candidate',Both),('macro-only',Macro),('roof-only',Roof)]:
    if init is not None and (init/(lens+'-'+name+'.png')).exists():
     old=np.asarray(Image.open(init/(lens+'-'+name+'.png')).convert('RGB')).astype(np.int16)
     assert np.array_equal(old,v),('desktop final diagnostic shader changed normal output',lens,name)
    else:
     previous=json.load(open(p/'diagnostic-branch-initial-receipt.json'));digest=next(a['sha256'] for a in previous['images'] if a['name']==lens+'-'+name+'.png')
     assert digest==sha(q/(lens+'-'+name+'.png')),('desktop diagnostic normal output raw PNG SHA changed',lens,name)
    priorDiagnosticParity[name]=True
  def compare(a,b,mask):
   D=np.abs(a-b).max(2);off=(D>0)&~mask;out1=off&~binary_dilation(mask,structure=np.ones((3,3),bool));result={'targetMaskPixels':int(mask.sum()),'changedRGBPixels':int((D>0).sum()),'changedAtLeast8':int((D>=8).sum()),'offMaskAnyRGB':int(off.sum()),'offMaskMaxRGB':int(D[off].max()) if off.any() else 0,'outsideOnePixelAdjacencyAnyRGB':int(out1.sum()),'offMaskAtLeast8':int(((D>=8)&~mask).sum())}
   assert not out1.any() and (not off.any() or D[off].max()<=1),result
   return result
  a=compare(A,Macro,M);b=compare(A,Roof,RM);c=compare(A,Both,M);d=compare(Macro,Both,RM);e=compare(Roof,Both,M)
  row={'lens':lens,'macroVsStock':a,'roofVsStock':b,'combinedVsStock':c,'combinedVsMacroOnly':d,'combinedVsRoofOnly':e,'stockNoopRepeatRestoreExact':True,'diagnosticBranchNormalOutputParity':priorDiagnosticParity}
  stats.append(row)
  # native contextual matched board: original full source camera and raw
  # source city strip. All stock/candidate pixels unaltered; no invented sky.
  D=np.abs(A-Both).max(2);Y=np.where(M)[0];Y0=max(0,min(int(np.quantile(Y,.08))-8,350));Y1=600;H=766+Y1-Y0+74
  board=Image.new('RGB',(1984,H),'#141d23');draw=ImageDraw.Draw(board);draw.text((24,16),f'NINE DRAGON — EXISTING OPPOSITE BANK | {tier.upper()} TIER',font=f(35,True),fill='#e8f0f1')
  draw.text((24,58),f'{lens.upper()} · EXACT RECORDED SOURCE EYE · COMBINED MACRO FAÇADE + ROOF FOOTPRINT FILTER',font=f(21),fill='#acc4cd')
  for i,img in enumerate([A,Both]):
   x=24+984*i;draw.text((x,96),'01 ORIGINAL STOCK SOURCE' if i==0 else '02 COMBINED SOURCE MATERIAL CANDIDATE',font=f(24,True),fill='#edf2ed')
   I=Image.fromarray(img.astype(np.uint8));board.paste(I,(x,128));draw.rectangle((x,Y0+128,x+959,727),outline='#d9bf82',width=2)
   draw.text((x,738),'MATCHED EXACT SOURCE CITY STRIP',font=f(20,True),fill='#dbc992');board.paste(I.crop((0,Y0,960,Y1)),(x,766))
  draw.text((24,H-63),f"{select} exact source lot IDs · {c['changedRGBPixels']:,} changed RGB pixels ({c['changedAtLeast8']:,} ≥8) · {count:,} original parts, no new buildings",font=f(23,True),fill='#e4ca94')
  draw.text((24,H-32),'Actual native WebGPU bank, original mountain/harbour/dome and fixed stock grade; no clouds, playable foreground, full game or hardware performance claim.',font=f(18),fill='#aac3ca')
  dest=p/f'matched-{tier}-{lens}.jpg';board.save(dest,quality=93,subsampling=0,optimize=True);boards.append({'file':dest.name,'sha256':sha(dest),'actualSourceCrop':[0,Y0,960,600]})
  if tier=='desktop':details[lens]=(A,Macro,Roof,Both,M,RM,row)
 results[tier]={'sourceInstances':count,'stockTriangles':count*8,'selectedExactGroundLotCount':select,'nativeGeometryBytesMatchedActualGPU':sum(a['bytes'] for a in s['gpuGeometry']),'nativeCPUStockAndCandidateSourceAttributes':s['geometry']['attributes'],'actualGPUAttributeParity':s['gpuGeometry'],'maskAdditionalBytes':s['geometry']['selectorBytes'],'nativeContext':s['context'],'results':stats,'actualFrames':len(r['images'])}
# Ablation board at same source crop: original stock, macro-only, roof-only,
# and combined. Visual attribution legitimate no model fabrication.
canvas=Image.new('RGB',(2184,1004),'#141d23');draw=ImageDraw.Draw(canvas);draw.text((24,17),'EXISTING OPPOSITE BANK — MATERIAL ABLATION, DESKTOP SOURCE',font=f(34,True),fill='#eef4f4')
draw.text((24,60),'Matched actual native source crops ×2: no new geometry, no scale change to original buildings.',font=f(21),fill='#abc4cf')
for j,(lens,(A,Macro,Roof,Both,M,RM,row)) in enumerate(details.items()):
 diff=np.abs(A-Both).max(2);score=uniform_filter(((diff>=8)|((RM)&(np.abs(Macro-Both).max(2)>=4))).astype(float),size=(190,260),mode='constant');cy,cx=np.unravel_index(score.argmax(),score.shape)
 x=max(0,min(960-260,int(cx)-130));y=max(0,min(600-190,int(cy)-95));box=(x,y,x+260,y+190);yy=98+j*443
 draw.text((24,yy),lens.upper()+' · SAME EXACT CAMERA',font=f(27,True),fill='#f4eddf')
 for i,(img,name) in enumerate(zip([A,Macro,Roof,Both],['STOCK','MACRO FACADE','ROOF FOOTPRINT','COMBINED'])):
  xx=24+540*i;draw.text((xx,yy+36),name,font=f(19,True),fill='#e3ecef')
  Pic=Image.fromarray(img.astype(np.uint8)).crop(box).resize((520,380),Image.Resampling.LANCZOS);canvas.paste(Pic,(xx,yy+61));draw.rectangle((xx,yy+61,xx+519,yy+440),outline='#809ba2',width=2)
 boards.append({'file':'matched-desktop-ablation.jpg','lens':lens,'rawSourceCrop':list(box),'upscale':2})
dest=p/'matched-desktop-ablation.jpg';canvas.save(dest,quality=93,subsampling=0,optimize=True)
for row in boards:
 if 'sha256' not in row:row['sha256']=sha(p/row['file'])
(p/'combined-validation.json').write_text(json.dumps({'scope':'Original actual desktop and phone native source opposite-bank draw plus original stock contextual terrain/harbour/dome and fixed source grade; independent tier exact lot union. Four render modes stock, macro-only, roof-only, combined, exact no-op, repeat/restored and actual GPU whole lot and roof-only source masks. All native geometry attrs exact, no new model count, not gameplay/hardware performance. Off-mask only immediate 1-LSB contextual grade neighbor permitted, any larger or farther rejects.','results':results,'boards':boards},indent=2)+'\n')
print(json.dumps({k:v['results'] for k,v in results.items()},indent=2))
