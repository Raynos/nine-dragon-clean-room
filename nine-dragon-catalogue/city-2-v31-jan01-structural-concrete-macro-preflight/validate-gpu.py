"""H22 strict actual source native single-sample GPU and deterministic fixed-scale resolve.
No raw raster, intermediate, or derived display control missing may promote. H21 hardware-MSAA result stays held."""
import gzip,json,base64,pathlib,sys,numpy as np,hashlib
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation
P=pathlib.Path(__file__).resolve().parent;L=sys.argv[1];D=pathlib.Path(sys.argv[2]);data=json.load(gzip.open(P/(L+'.json.gz')))
receipt=json.load(open(D/'shader-capture-receipt.json' if (D/'shader-capture-receipt.json').exists() else D/'shader-capture-incremental.json'))
tags=['cold-stock','stock-a','stock-b','stock-c','analytic-noop','analytic-a','analytic-b','restored-a','restored-b']
a={t:np.array(Image.open(D/(t+'.png')).convert('RGB')).astype('i2') for t in tags if (D/(t+'.png')).exists()}
assert 'stock-a' in a or 'cold-stock' in a,'missing original source screenshot'
H,W=next(iter(a.values())).shape[:2];scale=receipt['state'].get('fixedScale');assert scale in [1,2];dw,dh=data['viewOffset']['width'],data['viewOffset']['height']
assert [W,H]==[dw*scale,dh*scale] and receipt['state'].get('hardwareMSAA') is False
orig=receipt['state'].get('gpuInitial',{})
complete=receipt['status']=='rendered' and set(a)==set(tags) and all(t in receipt for t in tags)
gpuAll=bool(orig) and receipt['state'].get('backend')=='WebGPU' and receipt['state'].get('pin')==data['nativeInfo']['source'] and receipt['state'].get('retired') and receipt['state'].get('gpuInitial')==receipt['state'].get('cpuInitial') and bool(receipt['state'].get('pipelineSamples')) and all(x==1 for x in receipt['state']['pipelineSamples']) and all(receipt[t].get('actual')==orig and receipt[t].get('retired') for t in a if t in receipt)
resolved={}
for t in a:
 q=receipt.get(t,{}).get('linear',{}).get('resolve',{});f=D/(t+'.resolved.rgb')
 if (not f.exists() and not (D/(t+'.resolved.rgb.gz')).exists()) or not q: continue
 raw=f.read_bytes() if f.exists() else gzip.decompress((D/(t+'.resolved.rgb.gz')).read_bytes());assert len(raw)==dw*dh*3 and hashlib.sha256(raw).hexdigest()==q['rgbSha256'] and q['scale']==scale
 resolved[t]=np.frombuffer(raw,'u1').reshape(dh,dw,3).astype('i2');Image.fromarray(resolved[t].astype('u1')).save(D/(t+'.derived-box-display.png'))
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
rt=np.cross(f,np.asarray(c.get('up',[0.,1,0])));rt/=np.linalg.norm(rt);up=np.cross(rt,f);cs=(world-eye)@np.column_stack((rt,up,f));fullW=data['viewOffset']['virtualWidth']*scale;fullH=data['viewOffset']['virtualHeight']*scale;cropX=data['viewOffset']['x']*scale;cropY=data['viewOffset']['y']*scale;focus=fullH*.5/np.tan(np.radians(c['fov']/2))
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


# Fixed-grid display resolve's conservative support is a union of all actual source sample pixel footprints in each output pixel.
resolvedSupport=support.reshape(dh,scale,dw,scale).any(axis=(1,3))
pairs=[('cold-stock','stock-a'),('stock-a','stock-b'),('stock-a','stock-c'),('stock-a','analytic-noop'),('analytic-a','analytic-b'),('stock-a','restored-a'),('stock-a','restored-b'),('restored-a','restored-b'),('analytic-noop','analytic-a')]
cmp={}
for u,v in pairs:
 if u not in a or v not in a:continue
 d=delta(u,v);lu=receipt.get(u,{}).get('linear',{});lv=receipt.get(v,{}).get('linear',{});ru=lu.get('resolve',{});rv=lv.get('resolve',{})
 row={'nativeRaster':metrics(d),'nativeOffTargetUnion':metrics(d[~support]),'linearReadbackExact':bool(lu.get('sha256') and lu.get('sha256')==lv.get('sha256')),'resolveLinearExact':bool(ru.get('linearSha256') and ru.get('linearSha256')==rv.get('linearSha256')),'resolveRGBExact':bool(ru.get('rgbSha256') and ru.get('rgbSha256')==rv.get('rgbSha256')),'linearA':{k:v for k,v in lu.items() if k!='resolve'},'linearB':{k:v for k,v in lv.items() if k!='resolve'}}
 if u in resolved and v in resolved:
  q=np.max(abs(resolved[u]-resolved[v]),2);row.update(derivedDisplay=metrics(q),derivedDisplayOffTargetUnion=metrics(q[~resolvedSupport]))
 cmp[u+'__'+v]=row
def exact(name):
 v=cmp.get(name,{});return bool(v.get('nativeRaster',{}).get('pixels')==0 and v.get('linearReadbackExact') and v.get('resolveLinearExact') and v.get('resolveRGBExact') and v.get('derivedDisplay',{}).get('pixels')==0)
def impact(name):
 v=cmp.get(name,{});return bool(v.get('nativeRaster',{}).get('atLeast8',0)>=15 and v.get('nativeOffTargetUnion',{}).get('pixels')==0 and v.get('derivedDisplay',{}).get('atLeast8',0)>=15 and v.get('derivedDisplayOffTargetUnion',{}).get('pixels')==0)
controls=['cold-stock__stock-a','stock-a__stock-b','stock-a__stock-c','stock-a__analytic-noop','analytic-a__analytic-b','stock-a__restored-a','stock-a__restored-b','restored-a__restored-b']
gate=bool(complete and gpuAll and len(resolved)==len(tags) and all(exact(x) for x in controls) and impact('analytic-noop__analytic-a'))
r={'scope':'Actual current native single-sample source authored viewport at fixed scale; raw CDP native GPU screenshot and same-render RGBA16F original data. Derived deterministic linear box RGB display is separate, not raw screenshot. Exact same-strategy comparisons only, H21 hardware-MSAA hold not cleared by this experiment; not gameplay.','lens':L,'samplePolicy':'native single sample; fixed 2x2 grid if scale2, no hardware MSAA','scale':scale,'nativeSize':[W,H],'derivedDisplaySize':[dw,dh],'viewportCrop':data['viewOffset'],'completeControls':complete,'gpuBuffersIdenticalAllAvailableModes':gpuAll,'gpuBytes':sum(x['bytes'] for x in orig.values()),'owners':len(data['admitted']),'targetCells':sum(x['target'] for x in data['rows']),'contextCells':sum(not x['target'] for x in data['rows']),'triangles':sum(x['triangles'] for x in data['rows']),'taggedTriangles':len(world),'projectedTriangles':count,'nativeSupportPixels':int(support.sum()),'derivedDisplaySupportPixels':int(resolvedSupport.sum()),'comparisons':cmp,'availableFrames':list(a),'missingFrames':[t for t in tags if t not in a],'strictThisStrategyPass':gate,'hardwareMSAAProductionHoldUnchanged':True}
if 'stock-a' in a and 'analytic-a' in a:
 # Display-only matched resolve; separately preserve full raw native PNGs.
 names=['stock-a','analytic-a'];both=all(t in resolved for t in names);width,height=(dw,dh) if both else (W,H)
 out=Image.new('RGB',(2*(width+14)+14,height+145),(19,28,35));dr=ImageDraw.Draw(out);font='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=ImageFont.truetype(font+'.ttf',19);bold=ImageFont.truetype(font+'-Bold.ttf',23)
 dr.text((14,8),'NINE DRAGON / CURRENT SOURCE — FIXED SINGLE-SAMPLE '+('PASS' if gate else 'HOLD'),font=bold,fill='white')
 dr.text((14,38),f'{r["owners"]} exact source owners | {r["triangles"]:,} original triangles | '+('derived linear box display (raw separate)' if both else 'actual native GPU raw'),font=f,fill='#a9bfd1')
 for j,t in enumerate(names):
  x=14+j*(width+14);dr.text((x,76),'ORIGINAL SOURCE' if j==0 else 'ANALYTICAL MACRO '+('PASS ON THIS STRATEGY' if gate else 'HOLD'),font=f,fill='white');out.paste(Image.fromarray(resolved[t].astype('u1')) if both else Image.open(D/(t+'.png')).convert('RGB'),(x,105))
 dr.text((14,height+113),'Strict same-strategy controls only | hardware MSAA production still HOLD | NOT gameplay',font=f,fill='#e5ae84')
 path=D/('h22-fixed-sample-comparison-pass.jpg' if gate else 'h22-fixed-sample-comparison-hold.jpg');out.save(path,quality=93);r['boardSHA256']=hashlib.sha256(path.read_bytes()).hexdigest()
(D/'gpu-validation.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
