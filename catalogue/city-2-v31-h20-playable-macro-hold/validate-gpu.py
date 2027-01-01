"""Actual native source GPU controls; no arbitrary threshold relaxation. Cold source diagnostic is retained separately."""
import gzip,json,base64,pathlib,sys,numpy as np,hashlib
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,uniform_filter
P=pathlib.Path(__file__).resolve().parent;L=sys.argv[1];D=pathlib.Path(sys.argv[2]);data=json.load(gzip.open(P/(L+'.json.gz')))
receipt=json.load(open(D/'shader-capture-receipt.json'));assert receipt['status']=='rendered',receipt.get('error')
assert receipt['state']['backend']=='WebGPU' and receipt['state']['pin']==data['nativeInfo']['source'] and receipt['state']['retired']
tags=['cold-stock','stock-a','stock-b','stock-c','noop','h19','candidate','candidate-repeat','restored-a','restored-b']
a={t:np.array(Image.open(D/(t+'.png')).convert('RGB')).astype('i2') for t in tags}
H,W=a['stock-a'].shape[:2]
orig=receipt['state']['gpuInitial'];assert all(receipt[t]['actual']==orig for t in tags)
assert receipt['state']['gpuInitial']==receipt['state']['cpuInitial'];assert 4 in receipt['state']['pipelineSamples']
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
c=data['camera'];eye=np.array(c['eye'],dtype=float);f=np.array(c['target'],dtype=float)-eye;f/=np.linalg.norm(f)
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
cold=delta('cold-stock','stock-a');b=delta('stock-a','stock-b');cc=delta('stock-a','stock-c');no=delta('stock-a','noop');rep=delta('candidate','candidate-repeat');ra=delta('stock-a','restored-a');rb=delta('stock-a','restored-b')
d=delta('candidate','noop');old=delta('h19','stock-a');increment=delta('candidate','h19')
offChecks=[d,old,increment];originalNoise=(cold>0)|(b>0)|(cc>0);sourceCoords=np.argwhere(originalNoise)
r={'scope':'Actual current native cityWalls with optional material-only source face attribute; current full conservative visible supported native FAR context with simplified private lighting, not full gameplay. Containment union includes occluded triangles; not per-window rendered pixel proof. Cold-stock first observed after pipeline prewarm retained separately, three original steady-stock baseline controls and two independent source restore frames.','lens':L,'ownerOccurrences':len(data['admitted']),'coldVsSteadyStock':metrics(cold),'steadyStockA_vs_B':metrics(b),'steadyStockA_vs_C':metrics(cc),'stableOriginalVsNoop':metrics(no),'candidateRepeat':metrics(rep),'stableOriginalVsRestoreA':metrics(ra),'stableOriginalVsRestoreB':metrics(rb),'restoreA_vs_B':metrics(delta('restored-a','restored-b')),'macroChange':metrics(d),'h19EquivalentVsStock':metrics(old),'h20VsH19':metrics(increment),'offTargetUnion':metrics(d[~support]),'h19OffTargetUnion':metrics(old[~support]),'h20VsH19OffTargetUnion':metrics(increment[~support]),'targetCells':receipt['state']['targetCells'],'stockFarContextCells':receipt['state']['contextCells'],'gpuBuffersIdenticalAllModes':True,'gpuBytes':sum(v['bytes'] for v in orig.values()),'actualTargetGPUBytes':sum(v['bytes'] for k,v in orig.items() if k.startswith('target/')),'actualUnchangedContextGPUBytes':sum(v['bytes'] for k,v in orig.items() if k.startswith('context/')),'taggedTriangles':len(world),'projectedTriangles':count,'supportPixels':int(support.sum())}
r['strictSteadyStatePass']=not b.any() and not cc.any() and not no.any() and not rep.any() and not ra.any() and not rb.any() and all(not q[~support].any() for q in offChecks) and r['macroChange']['atLeast8']>=15 and r['h20VsH19']['atLeast8']>=15
r['strictAllFramePass']=r['strictSteadyStatePass'] and not cold.any()
r['originalControlNoiseCoordinates']=[{'x':int(x),'y':int(y),'rgbByFrame':{t:a[t][y,x].tolist() for t in tags}} for y,x in sourceCoords[:64]]
maxOriginalNoise=max(int(cold.max(initial=0)),int(b.max(initial=0)),int(cc.max(initial=0)))
noiseOnly=all(not (q[~support&~originalNoise]>0).any() and int(q[~support].max(initial=0))<=maxOriginalNoise for q in offChecks)
restoreNoiseOnly=all(not (q[~originalNoise]>0).any() and int(q.max(initial=0))<=maxOriginalNoise for q in [ra,rb])
r['noiseBoundedDiagnosticEligible']=len(sourceCoords)<=1 and maxOriginalNoise<8 and not b.any() and not cc.any() and not no.any() and not rep.any() and noiseOnly and restoreNoiseOnly and r['macroChange']['atLeast8']>=15 and r['h20VsH19']['atLeast8']>=15
# No strict visual promotion for ANY steady-state no-op/repeat/restore/off-mask failure.
r['visualPromotionEligible']=r['strictSteadyStatePass'] and (not cold.any() or (len(sourceCoords)<=1 and maxOriginalNoise<8))
if r['visualPromotionEligible'] or r['noiseBoundedDiagnosticEligible']:
 board=Image.new('RGB',(2*(W+18)+18,H+140),(19,28,35));bld=ImageDraw.Draw(board);font='/usr/share/fonts/truetype/dejavu/DejaVuSans';ft=ImageFont.truetype(font+'.ttf',24);bold=ImageFont.truetype(font+'-Bold.ttf',29)
 bld.text((18,8),'NINE DRAGON / '+L.upper().replace('GOLDEN-','').replace('ZONE-','')+' — CURRENT NATIVE FAR MACRO',font=bold,fill='white')
 bld.text((18,43),'Authored source eye; full conservative supported native FAR context | NOT gameplay',font=ft,fill='#b4c8d9')
 for j,(t,label) in enumerate([('stock-a','01 STEADY ORIGINAL STOCK'),('candidate','02 H20 NATIVE STOREY-ALIGNED MACRO')]):
  x=18+j*(W+18);bld.text((x,74),label,font=ft,fill='white');board.paste(Image.open(D/(t+'.png')).convert('RGB'),(x,105))
 label='All controls pixel-exact' if r['strictAllFramePass'] else 'Strict steady-state controls exact; cold diagnostic separately reported' if r['strictSteadyStatePass'] else 'Noise-bounded source diagnostic; NOT strict replay or promoted renderer'
 bld.text((18,H+111),f'{label} | H20 {r["macroChange"]["atLeast8"]:,} significant pixels.',font=ft,fill='#b4c8d9')
 out=D/'source-macro-actual-webgpu.jpg';board.save(out,quality=93);r['boardSHA256']=hashlib.sha256(out.read_bytes()).hexdigest()
 size=300;density=uniform_filter((increment>=5).astype(float),size=(size,size));yy,xx=np.unravel_index(np.argmax(density),density.shape);left=max(0,min(W-size,xx-size//2));top=max(0,min(H-size,yy-size//2));crop=tuple(map(int,(left,top,left+size,top+size)))
 b2=Image.new('RGB',(3*480+72,590),(19,28,35));dr=ImageDraw.Draw(b2);dr.text((18,8),'MATCHED SOURCE PIXEL CROP — STOCK / H19 / H20',font=bold,fill='white')
 dr.text((18,44),f'H20 vs stock: {r["macroChange"]["atLeast8"]:,} significant pixels | H19 vs H20: {r["h20VsH19"]["atLeast8"]:,} | native source diagnostic',font=ft,fill='#b4c8d9')
 for j,(t,label2) in enumerate([('stock-a','STEADY STOCK'),('h19','H19 GRADE'),('candidate','H20 GRADE')]):
  x=18+j*498;dr.text((x,82),label2,font=ft,fill='white');b2.paste(Image.open(D/(t+'.png')).convert('RGB').crop(crop).resize((480,480),Image.Resampling.NEAREST),(x,110))
 out2=D/'source-macro-matched-crop.jpg';b2.save(out2,quality=94);r['crop']=list(crop);r['cropSHA256']=hashlib.sha256(out2.read_bytes()).hexdigest()
(D/'gpu-validation.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
