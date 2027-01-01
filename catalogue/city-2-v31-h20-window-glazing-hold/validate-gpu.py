import gzip,json,base64,pathlib,sys,numpy as np,hashlib
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,uniform_filter
P=pathlib.Path(__file__).resolve().parent;L=sys.argv[1];D=pathlib.Path(sys.argv[2]);data=json.load(gzip.open(P/(L+'.json.gz')))
receipt=json.load(open(D/'shader-capture-receipt.json'));assert receipt['status']=='rendered',receipt.get('error')
assert receipt['state']['backend']=='WebGPU' and receipt['state']['pin']==data['nativeInfo']['source'] and receipt['state']['retired']
tags=['stock','stock-repeat','noop','cool','candidate','candidate-repeat','restored']
a={t:np.array(Image.open(D/(t+'.png')).convert('RGB')).astype('i2') for t in tags}
H,W=a['stock'].shape[:2]
orig=receipt['state']['gpuInitial'];assert all(receipt[t]['actual']==orig for t in tags)
def decode(s,dt):return np.frombuffer(base64.b64decode(s),dtype=dt)
world=[]
for r in data['rows']:
 if not r['target']:continue
 q=r['stock'];pos=(decode(q['pos'],'<f4').reshape(-1,3)+np.array(q['at'],dtype='f4')).astype(float)
 idx=decode(q['idx'],'<u4').reshape(-1,3);mark=decode(r['mask'],'<f4')[idx]>0
 tones=decode(q['nrm'],'u1').reshape(-1,4)[:,3]&127
 homes=(tones[idx]>=64)&(tones[idx]<=80)
 assert np.all(mark==mark[:,:1]);assert np.all(homes==homes[:,:1])
 world.extend(pos[idx[mark[:,0]&homes[:,0]]])
world=np.array(world)
def clip(poly,plane,minSide=True):
 out=[]
 for now,nxt in zip(poly,np.roll(poly,-1,axis=0)):
  valid=now[2]>=plane if minSide else now[2]<=plane;validN=nxt[2]>=plane if minSide else nxt[2]<=plane
  if valid:out.append(now)
  if valid!=validN:out.append(now+(nxt-now)*(plane-now[2])/(nxt[2]-now[2]))
 return np.array(out)
c=data['camera'];eye=np.array(c['eye']);f=np.array(c['target'])-eye;f/=np.linalg.norm(f)
rt=np.cross(f,[0.,1,0]);rt/=np.linalg.norm(rt);up=np.cross(rt,f);cs=(world-eye)@np.column_stack((rt,up,f));focus=H*.5/np.tan(np.radians(c['fov']/2))
img=Image.new('1',(W,H));draw=ImageDraw.Draw(img);count=0
for v in cs:
 if v[:,2].max()<.1 or v[:,2].min()>2400:continue
 if v[:,2].min()<.1:v=clip(v,.1)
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
r={'scope':'Actual current native cityWalls with optional material-only source face attribute; current source FAR-cell subset with simplified private lighting, not full gameplay. Containment union includes occluded triangles; not per-window rendered pixel proof.','lens':L,'ownerOccurrences':len(data['admitted']),'stockRepeat':metrics(delta('stock','stock-repeat')),'candidateRepeat':metrics(delta('candidate','candidate-repeat')),'restoredStock':metrics(delta('stock','restored')),'originalVsNoop':metrics(stockNoop),'macroChange':metrics(d),'offTargetUnion':metrics(d[~support]),'gpuBuffersIdenticalAllModes':True,'gpuBytes':sum(v['bytes'] for v in orig.values()),'taggedTriangles':len(world),'projectedTriangles':count,'supportPixels':int(support.sum())}
r['coolChange']=metrics(delta('cool','noop'));r['coolOffTargetUnion']=metrics(delta('cool','noop')[~support]);r['strictPass']=not r['coolOffTargetUnion']['pixels'] and not r['stockRepeat']['pixels'] and not r['candidateRepeat']['pixels'] and not r['restoredStock']['pixels'] and not r['originalVsNoop']['pixels'] and not r['offTargetUnion']['pixels'] and r['macroChange']['atLeast8']>=15
if r['strictPass']:
 board=Image.new('RGB',(2*(W+18)+18,H+110),(19,28,35));b=ImageDraw.Draw(board);font='/usr/share/fonts/truetype/dejavu/DejaVuSans';ft=ImageFont.truetype(font+'.ttf',24);bold=ImageFont.truetype(font+'-Bold.ttf',29)
 b.text((18,8),'NINE DRAGON / '+L.upper().replace('ZONE-','')+' — NATIVE FAR GLAZING PILOT',font=bold,fill='white')
 b.text((18,43),'Exact authored source eye; existing source geometry subset, simplified lighting | NOT gameplay',font=ft,fill='#b4c8d9')
 for j,(t,label) in enumerate([('stock','01 EXISTING STOCK'),('candidate','02 OPTIONAL EXISTING-PANE GLAZING')]):
  x=18+j*(W+18);b.text((x,74),label,font=ft,fill='white');board.paste(Image.open(D/(t+'.png')).convert('RGB'),(x,105))
 out=D/'existing-pane-actual-webgpu.jpg';board.save(out,quality=93);r['boardSHA256']=hashlib.sha256(out.read_bytes()).hexdigest()
(D/'gpu-validation.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
