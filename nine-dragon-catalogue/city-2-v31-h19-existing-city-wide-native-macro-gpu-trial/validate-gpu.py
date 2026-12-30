import gzip,json,base64,pathlib,sys,numpy as np,hashlib
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,uniform_filter
P=pathlib.Path(__file__).resolve().parent;L=sys.argv[1];D=pathlib.Path(sys.argv[2]);data=json.load(gzip.open(P/(L+'.json.gz')))
receipt=json.load(open(D/'shader-capture-receipt.json'));assert receipt['status']=='rendered',receipt.get('error')
assert receipt['state']['backend']=='WebGPU' and receipt['state']['pin']==data['nativeInfo']['source'] and receipt['state']['retired']
tags=['stock','stock-repeat','noop','h18','candidate','candidate-repeat','restored']
a={t:np.array(Image.open(D/(t+'.png')).convert('RGB')).astype('i2') for t in tags}
H,W=a['stock'].shape[:2]
orig=receipt['state']['gpuInitial'];assert all(receipt[t]['actual']==orig for t in tags)
def decode(s,dt):return np.frombuffer(base64.b64decode(s),dtype=dt)
world=[]
for r in data['rows']:
 if not r['target']:continue
 q=r['stock'];pos=(decode(q['pos'],'<f4').reshape(-1,3)+np.array(q['at'],dtype='f4')).astype(float)
 idx=decode(q['idx'],'<u4').reshape(-1,3);mark=decode(r['mask'],'<f4')[idx]>0
 assert np.all(mark==mark[:,:1]);world.extend(pos[idx[mark[:,0]]])
world=np.array(world)
def clip(poly,plane,minSide=True):
 out=[]
 for now,nxt in zip(poly,np.roll(poly,-1,axis=0)):
  valid=now[2]>=plane if minSide else now[2]<=plane;validN=nxt[2]>=plane if minSide else nxt[2]<=plane
  if valid:out.append(now)
  if valid!=validN:out.append(now+(nxt-now)*(plane-now[2])/(nxt[2]-now[2]))
 return np.array(out)
c=data['camera'];eye=np.array(c['eye']);f=np.array(c['target'])-eye;f/=np.linalg.norm(f)
rt=np.cross(f,np.asarray(c.get('up',[0.,1,0])));rt/=np.linalg.norm(rt);up=np.cross(rt,f);cs=(world-eye)@np.column_stack((rt,up,f));focus=H*.5/np.tan(np.radians(c['fov']/2))
img=Image.new('1',(W,H));draw=ImageDraw.Draw(img);count=0
for v in cs:
 if v[:,2].max()<c.get('near',.1) or v[:,2].min()>2400:continue
 if v[:,2].min()<c.get('near',.1):v=clip(v,c.get('near',.1))
 if len(v)<3:continue
 if v[:,2].max()>2400:v=clip(v,2400,False)
 if len(v)<3:continue
 xy=v[:,:2]/v[:,2,None]*focus;xy[:,0]+=W/2;xy[:,1]=H/2-xy[:,1]
 if xy[:,0].max()<-2 or xy[:,0].min()>W+2 or xy[:,1].max()<-2 or xy[:,1].min()>H+2:continue
 count+=1;draw.polygon([tuple(p) for p in np.clip(np.round(xy),-1e6,1e6)],fill=1)
support=binary_dilation(np.array(img,dtype=bool),iterations=2)
delta=lambda u,v:np.max(abs(a[u]-a[v]),2)
metrics=lambda d: {'pixels':int((d>0).sum()),'atLeast8':int((d>=8).sum()),'max':int(d.max(initial=0))}
d=delta('candidate','noop');stockNoop=delta('stock','noop')
assert receipt['state']['gpuInitial']==receipt['state']['cpuInitial'];assert 4 in receipt['state']['pipelineSamples']
r={'scope':'Actual current native cityWalls with optional material-only source face attribute; current full conservative visible supported native FAR context with simplified private lighting, not full gameplay. Containment union includes occluded triangles; not per-window rendered pixel proof.','lens':L,'ownerOccurrences':len(data['admitted']),'stockRepeat':metrics(delta('stock','stock-repeat')),'candidateRepeat':metrics(delta('candidate','candidate-repeat')),'restoredStock':metrics(delta('stock','restored')),'originalVsNoop':metrics(stockNoop),'stableOriginalVsNoop':metrics(delta('stock-repeat','noop')),'stableOriginalVsRestore':metrics(delta('stock-repeat','restored')),'macroChange':metrics(d),'h18EquivalentVsStock':metrics(delta('h18','stock-repeat')),'h19VsH18':metrics(delta('candidate','h18')),'offTargetUnion':metrics(d[~support]),'h18OffTargetUnion':metrics(delta('h18','stock-repeat')[~support]),'h19VsH18OffTargetUnion':metrics(delta('candidate','h18')[~support]),'targetCells':receipt['state']['targetCells'],'stockFarContextCells':receipt['state']['contextCells'],'gpuBuffersIdenticalAllModes':True,'gpuBytes':sum(v['bytes'] for v in orig.values()),'actualTargetGPUBytes':sum(v['bytes'] for k,v in orig.items() if k.startswith('target/')),'actualUnchangedContextGPUBytes':sum(v['bytes'] for k,v in orig.items() if k.startswith('context/')),'taggedTriangles':len(world),'projectedTriangles':count,'supportPixels':int(support.sum())}
r['strictPass']=not r['stockRepeat']['pixels'] and not r['candidateRepeat']['pixels'] and not r['restoredStock']['pixels'] and not r['originalVsNoop']['pixels'] and not r['offTargetUnion']['pixels'] and not r['h18OffTargetUnion']['pixels'] and not r['h19VsH18OffTargetUnion']['pixels'] and r['macroChange']['atLeast8']>=15 and r['h19VsH18']['atLeast8']>=15
# Do not confuse a tiny original source raster repeat discrepancy with shader drift.
# Promotion of a non-bit-exact initial frame is separately labeled, only where a
# stable original repeat matches no-op AND a post-candidate original restore exactly.
r['stableControlPass']=not r['stableOriginalVsNoop']['pixels'] and not r['stableOriginalVsRestore']['pixels'] and not r['candidateRepeat']['pixels']
r['visualPromotionEligible']=r['stableControlPass'] and r['stockRepeat']['pixels']<=1 and r['stockRepeat']['max']<8 and not r['originalVsNoop']['atLeast8'] and not r['offTargetUnion']['pixels'] and not r['h18OffTargetUnion']['pixels'] and not r['h19VsH18OffTargetUnion']['pixels'] and r['macroChange']['atLeast8']>=15 and r['h19VsH18']['atLeast8']>=15
# Additional honest noise-bounded diagnostic criterion. The independent original
# stock controls define the tiny observed raster instability support before any
# macro off-mask differences are considered. Never claim strict parity on this.
originalNoise=(delta('stock','stock-repeat')>0)|(delta('stock-repeat','restored')>0)
noiseCoords=np.argwhere(originalNoise)
r['originalControlNoiseCoordinates']=[{'x':int(x),'y':int(y),'rgbByFrame':{t:a[t][y,x].tolist() for t in tags}} for y,x in noiseCoords[:64]]
r['knownNoiseOffMask']=int((originalNoise&~support).sum())
offChecks=[delta('candidate','noop'),delta('h18','stock-repeat'),delta('candidate','h18')]
offNoiseOnly=all(not (q[~support&~originalNoise]>0).any() and int(q[~support].max(initial=0))<=r['stockRepeat']['max'] for q in offChecks)
r['noiseBoundedDiagnosticEligible']=len(noiseCoords)<=1 and r['stockRepeat']['max']<8 and r['stableOriginalVsRestore']['max']<=r['stockRepeat']['max'] and not r['stableOriginalVsNoop']['pixels'] and not r['candidateRepeat']['pixels'] and offNoiseOnly and r['macroChange']['atLeast8']>=15 and r['h19VsH18']['atLeast8']>=15
r['diagnosticNote']='Repeated original/no-op exact; first stock and restored stock differ only at the same independently unstable sub-significant raster coordinate; off-mask differences bounded to that same coordinate. Strict all-frame bit-exact is false.' if r['noiseBoundedDiagnosticEligible'] and not r['strictPass'] else None
if r['visualPromotionEligible'] or r['noiseBoundedDiagnosticEligible']:
 board=Image.new('RGB',(2*(W+18)+18,H+140),(19,28,35));b=ImageDraw.Draw(board);font='/usr/share/fonts/truetype/dejavu/DejaVuSans';ft=ImageFont.truetype(font+'.ttf',24);bold=ImageFont.truetype(font+'-Bold.ttf',29)
 b.text((18,8),'NINE DRAGON / '+L.upper().replace('ZONE-','')+' — NATIVE FAR MACRO DIAGNOSTIC',font=bold,fill='white')
 b.text((18,43),'Recorded/authored source camera; full conservative supported native FAR context | NOT gameplay',font=ft,fill='#b4c8d9')
 for j,(t,label) in enumerate([('stock-repeat','01 REPEATED ORIGINAL STOCK'),('candidate','02 H19 OPTIONAL SOURCE MACRO')]):
  x=18+j*(W+18);b.text((x,74),label,font=ft,fill='white');board.paste(Image.open(D/(t+'.png')).convert('RGB'),(x,105))
 b.text((18,H+111),f"Stable stock/no-op exact; original restore/off-mask noise: {r['stableOriginalVsRestore']['pixels']} px max {r['stableOriginalVsRestore']['max']}/255. NOT strict all-frame replay.",font=ft,fill='#b4c8d9');out=D/'source-macro-actual-webgpu.jpg';board.save(out,quality=93);r['boardSHA256']=hashlib.sha256(out.read_bytes()).hexdigest()
 # Matched pixel crop chosen by H19-vs-H18 treatment density, not a different camera.
 dist=delta('candidate','h18');size=300;density=uniform_filter((dist>=5).astype(float),size=(size,size))
 yy,xx=np.unravel_index(np.argmax(density),density.shape);left=max(0,min(W-size,xx-size//2));top=max(0,min(H-size,yy-size//2));crop=(left,top,left+size,top+size)
 b2=Image.new('RGB',(3*480+72,590),(19,28,35));dr=ImageDraw.Draw(b2)
 dr.text((18,8),'MATCHED SOURCE PIXEL CROP — STOCK / H18 / H19',font=bold,fill='white')
 dr.text((18,44),f"H19 vs stock: {r['macroChange']['atLeast8']:,} significant pixels | H18 vs H19: {r['h19VsH18']['atLeast8']:,} | noise-bounded diagnostic",font=ft,fill='#b4c8d9')
 for j,(t,label) in enumerate([('stock-repeat','REPEATED STOCK'),('h18','H18 GRADE'),('candidate','H19 GRADE')]):
  x=18+j*498;dr.text((x,82),label,font=ft,fill='white');b2.paste(Image.open(D/(t+'.png')).convert('RGB').crop(crop).resize((480,480),Image.Resampling.NEAREST),(x,110))
 o2=D/'source-macro-matched-crop.jpg';b2.save(o2,quality=94);r['crop']=list(map(int,crop));r['cropSHA256']=hashlib.sha256(o2.read_bytes()).hexdigest()
(D/'gpu-validation.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
