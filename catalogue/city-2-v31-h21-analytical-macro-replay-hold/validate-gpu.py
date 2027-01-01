"""H21 strict actual source viewport crop source-contained replay and native linear framebuffer proof.
Partial checkpoint is recorded if stop/deadline; no missing control can promote."""
import gzip,json,base64,pathlib,sys,numpy as np,hashlib
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,uniform_filter
P=pathlib.Path(__file__).resolve().parent;L=sys.argv[1];D=pathlib.Path(sys.argv[2]);data=json.load(gzip.open(P/(L+'.json.gz')))
receipt=json.load(open(D/'shader-capture-receipt.json' if (D/'shader-capture-receipt.json').exists() else D/'shader-capture-incremental.json'))
tags=['cold-stock','stock-a','stock-b','stock-c','noop','candidate-a','candidate-b','analytic-noop','analytic-a','analytic-b','restored-a','restored-b','h20-restored-a','h20-restored-b']
a={t:np.array(Image.open(D/(t+'.png')).convert('RGB')).astype('i2') for t in tags if (D/(t+'.png')).exists()}
assert 'stock-a' in a or 'cold-stock' in a,'missing original source screenshot'
H,W=next(iter(a.values())).shape[:2]
assert [W,H]==[data['viewOffset']['width'],data['viewOffset']['height']]
orig=receipt['state'].get('gpuInitial',{})
complete=receipt['status']=='rendered' and set(a)==set(tags) and all(t in receipt for t in tags)
gpuAll=bool(orig) and receipt['state'].get('backend')=='WebGPU' and receipt['state'].get('pin')==data['nativeInfo']['source'] and receipt['state'].get('retired') and receipt['state'].get('gpuInitial')==receipt['state'].get('cpuInitial') and 4 in receipt['state'].get('pipelineSamples',[]) and all(receipt[t].get('actual')==orig and receipt[t].get('retired') for t in a if t in receipt)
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
rt=np.cross(f,np.asarray(c.get('up',[0.,1,0])));rt/=np.linalg.norm(rt);up=np.cross(rt,f);cs=(world-eye)@np.column_stack((rt,up,f));fullW=data['viewOffset']['virtualWidth'];fullH=data['viewOffset']['virtualHeight'];cropX=data['viewOffset']['x'];cropY=data['viewOffset']['y'];focus=fullH*.5/np.tan(np.radians(c['fov']/2))
img=Image.new('1',(W,H));draw=ImageDraw.Draw(img);count=0
for v in cs:
 if v[:,2].max()<c.get('near',.1) or v[:,2].min()>2400:continue
 if v[:,2].min()<c.get('near',.1):v=clip(v,c.get('near',.1))
 if len(v)<3:continue
 if v[:,2].max()>2400:v=clip(v,2400,False)
 if len(v)<3:continue
 xy=v[:,:2]/v[:,2,None]*focus;xy[:,0]+=fullW/2-cropX;xy[:,1]=fullH/2-cropY-xy[:,1]
 if xy[:,0].max()<-2 or xy[:,0].min()>W+2 or xy[:,1].max()<-2 or xy[:,1].min()>H+2:continue
 count+=1;draw.polygon([tuple(p) for p in np.clip(np.round(xy),-1e6,1e6)],fill=1)
support=binary_dilation(np.array(img,dtype=bool),iterations=2)
delta=lambda u,v:np.max(abs(a[u]-a[v]),2)
metrics=lambda d: {'pixels':int((d>0).sum()),'atLeast8':int((d>=8).sum()),'max':int(d.max(initial=0))}

pairs=[('cold-stock','stock-a'),('stock-a','stock-b'),('stock-a','stock-c'),('stock-a','noop'),('stock-a','analytic-noop'),('candidate-a','candidate-b'),('analytic-a','analytic-b'),('stock-a','restored-a'),('stock-a','restored-b'),('restored-a','restored-b'),('stock-a','h20-restored-a'),('stock-a','h20-restored-b'),('h20-restored-a','h20-restored-b'),('noop','candidate-a'),('analytic-noop','analytic-a'),('candidate-a','analytic-a'),('noop','analytic-noop')]
cmp={}
for u,v in pairs:
 if u not in a or v not in a:continue
 d=delta(u,v)
 linU=receipt.get(u,{}).get('linear');linV=receipt.get(v,{}).get('linear')
 cmp[u+'__'+v]={'raster':metrics(d),'offTargetUnion':metrics(d[~support]),'linearReadbackExact':bool(linU and linV and linU.get('sha256') and linV.get('sha256') and linU.get('sha256')==linV.get('sha256')),'linearA':linU,'linearB':linV}
r={'scope':'Actual current native original source Whole City authored eye viewport crop in same camera/frustum; exact conservative stock intersecting source context, not whole city/gameplay. Same actual rendered ACES intermediate pre-tone native texture readback, not separate rerender; projected source tagged union conservative (includes occluded source triangles).','lens':L,'viewportCrop':data['viewOffset'],'completeControls':complete,'gpuBuffersIdenticalAllAvailableModes':gpuAll,'gpuBytes':sum(v['bytes'] for v in orig.values()),'oldGate':None,'analyticGate':None,'owners':len(data['admitted']),'targetCells':sum(x['target'] for x in data['rows']),'contextCells':sum(not x['target'] for x in data['rows']),'triangles':sum(x['triangles'] for x in data['rows']),'taggedTriangles':len(world),'projectedTriangles':count,'supportPixels':int(support.sum()),'comparisons':cmp,'availableFrames':list(a),'missingFrames':[t for t in tags if t not in a]}
def exact(pair):
 v=cmp.get(pair);return bool(v and v['raster']['pixels']==0 and v['linearReadbackExact'])
def impact(pair):
 v=cmp.get(pair);return bool(v and v['raster']['atLeast8']>=15 and v['offTargetUnion']['pixels']==0)
baseline=['cold-stock','stock-a','stock-b','stock-c']
base=bool(gpuAll and all(t in a and t in receipt for t in baseline) and all(exact(x) for x in ['cold-stock__stock-a','stock-a__stock-b','stock-a__stock-c']))
analyticTags=['analytic-noop','analytic-a','analytic-b','restored-a','restored-b']
oldTags=['noop','candidate-a','candidate-b','h20-restored-a','h20-restored-b']
def arm_complete(tags):
 return all(t in a and t in receipt and receipt[t].get('actual')==orig and receipt[t].get('retired') for t in tags)
analyticCommon=base and arm_complete(analyticTags) and all(exact(x) for x in ['stock-a__restored-a','stock-a__restored-b','restored-a__restored-b'])
oldCommon=base and arm_complete(oldTags) and all(exact(x) for x in ['stock-a__h20-restored-a','stock-a__h20-restored-b','h20-restored-a__h20-restored-b'])
r['analyticArmComplete']=arm_complete(baseline+analyticTags);r['oldArmComplete']=arm_complete(baseline+oldTags)
r['oldGate']=bool(oldCommon and exact('stock-a__noop') and exact('candidate-a__candidate-b') and impact('noop__candidate-a'))
r['analyticGate']=bool(analyticCommon and exact('stock-a__analytic-noop') and exact('analytic-a__analytic-b') and impact('analytic-noop__analytic-a'))
# Report exact no-op and repeat independent of shared control failure; all thresholds fixed.
r['strictCommonBaselineControls']=bool(base);r['strictAnalyticRestorationControls']=bool(analyticCommon);r['strictH20RestorationControls']=bool(oldCommon)
prior=P/'first-attempt-unbounded-raf-hold/gpu-validation.json'
r['priorIndependentSourceStockControlFailure']=False
if prior.exists():
 prev=json.loads(prior.read_text());obs=prev.get('comparisons',{}).get('cold-stock__stock-a')
 r['priorIndependentSourceStockControlFailure']=bool(obs and (obs['raster']['pixels']>0 or not obs['linearReadbackExact']))
r['visualPromotionEligible']=bool((r['analyticGate'] or r['oldGate']) and not r['priorIndependentSourceStockControlFailure'])
if 'stock-a' in a and ('analytic-a' in a or 'candidate-a' in a):
 names=['stock-a']+[t for t in ['candidate-a','analytic-a'] if t in a]
 out=Image.new('RGB',(len(names)*(W+14)+14,H+146),(19,28,35));dr=ImageDraw.Draw(out);font='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=ImageFont.truetype(font+'.ttf',20);bold=ImageFont.truetype(font+'-Bold.ttf',24)
 dr.text((14,8),'NINE DRAGON / WHOLE CITY — CURRENT NATIVE SOURCE VIEWPORT CROP',font=bold,fill='white')
 dr.text((14,38),f'{r["owners"]} exact existing source owners | {r["targetCells"]}+{r["contextCells"]} source FAR cells | {r["triangles"]:,} original triangles | NOT gameplay',font=f,fill='#a9bfd1')
 labels={'stock-a':'ORIGINAL SOURCE','candidate-a':'H20 DERIVATIVE GRADE '+('PASS' if r['oldGate'] else 'HOLD'),'analytic-a':'H21 ANALYTICAL GRADE '+('PASS' if r['analyticGate'] else 'HOLD')}
 for i,t in enumerate(names):
  x=14+i*(W+14);dr.text((x,76),labels[t],font=f,fill='white');out.paste(Image.open(D/(t+'.png')).convert('RGB'),(x,105))
 metricsText='Strict controls '+('PASS' if r['visualPromotionEligible'] else 'HOLD')+' | '
 for u,v,lab in [('noop','candidate-a','H20'),('analytic-noop','analytic-a','H21')]:
  q=cmp.get(u+'__'+v)
  if q:metricsText+=f'{lab}: {q["raster"]["atLeast8"]:,} significant pixels, {q["offTargetUnion"]["pixels"]:,} off source | '
 dr.text((14,H+112),metricsText,font=f,fill='#b4c8d9' if r['visualPromotionEligible'] else '#e5ae84')
 fpath=D/('source-macro-h21-actual.jpg' if r['visualPromotionEligible'] else 'source-macro-h21-hold.jpg');out.save(fpath,quality=93);r['boardSHA256']=hashlib.sha256(fpath.read_bytes()).hexdigest()
(D/'gpu-validation.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
