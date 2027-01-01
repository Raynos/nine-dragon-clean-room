"""Current source native geometry fixed2 exact-source crop preparation.
No GPU, no source writes, no candidate edits. CPU first-hit masks and original worker actual fixture interiors.
"""
import pathlib,sys,json,gzip,base64,collections,numpy as np,struct,subprocess,hashlib,math
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import binary_dilation,binary_erosion
P,F,W=map(pathlib.Path,sys.argv[1:4]);raster=sys.argv[4]
load=lambda p:json.load(gzip.open(p))
fit=load(F/'placements.json.gz');fits={(x['owner'],x['source']['face']):x for x in fit}
worker={(x['owner'],x['f']['id'].split()[-1]):x for x in load(F/'worker-guards.json.gz')['rows']};faceNames={0:'x+',1:'x-',4:'z+',5:'z-'}
pack=json.load(open(F/'packing-receipt.json'));per={x['piece']:x['perFace']for x in pack['records']}
decode=lambda a,dt:np.frombuffer(base64.b64decode(a),dtype=dt)
def arr(m):return(decode(m['pos'],'<f4').reshape(-1,3),decode(m['nrm'],'i1').reshape(-1,4),decode(m['paint'],'u1').reshape(-1,3),decode(m['idx'],'<u4'))
def srcStock(s):
 x=s['stock'];return(np.array(x['pos'],dtype='<f4').reshape(-1,3),np.array(x['nrm'],dtype='i1').reshape(-1,4),np.array(x['paint'],dtype='u1').reshape(-1,3),np.array(x['idx'],dtype='<u4'))
def project_triangles(tris,c,Wd,Hd,off,scale):
 eye=np.array(c['eye'],float);fw=np.array(c['target'],float)-eye;fw/=np.linalg.norm(fw);rt=np.cross(fw,c.get('up',[0,1,0]));rt/=np.linalg.norm(rt);up=np.cross(rt,fw)
 cs=(tris-eye)@np.column_stack((rt,up,fw));fullW=off['virtualWidth']*scale;fullH=off['virtualHeight']*scale
 focal=fullH*.5/np.tan(np.radians(c['fov']/2));near=c.get('near',.1)
 im=Image.new('1',(Wd,Hd));d=ImageDraw.Draw(im);n=0
 def clip(poly,plane,low=True):
  out=[]
  for a,b in zip(poly,np.roll(poly,-1,axis=0)):
   aa=a[2]>=plane if low else a[2]<=plane;bb=b[2]>=plane if low else b[2]<=plane
   if aa:out.append(a)
   if aa!=bb:out.append(a+(b-a)*(plane-a[2])/(b[2]-a[2]))
  return np.array(out)
 for x in cs:
  if x[:,2].max()<near or x[:,2].min()>2400:continue
  if x[:,2].min()<near:x=clip(x,near)
  if len(x)<3:continue
  if x[:,2].max()>2400:x=clip(x,2400,False)
  if len(x)<3:continue
  p=x[:,:2]/x[:,2,None]*focal;p[:,0]+=fullW/2-off['x']*scale;p[:,1]=fullH/2-off['y']*scale-p[:,1]
  if p[:,0].max()<-2 or p[:,0].min()>Wd+2 or p[:,1].max()<-2 or p[:,1].min()>Hd+2:continue
  d.polygon([tuple(z)for z in np.clip(np.round(p),-1e6,1e6)],fill=1);n+=1
 return binary_dilation(np.array(im,bool),iterations=2),n
def write_bin(D,data,selected):
 cells=collections.defaultdict(list)
 for s in selected:cells[s['cell']].append(s)
 matches=[]
 for mode in ('stock','candidate'):
  with open(D/(mode+'.bin'),'wb')as out:
   for row in sorted(data['rows'],key=lambda r:bool(r['phaseBank'])):
    m=row[mode];p,n,c,i=arr(m);owner=np.full(len(p),-1,dtype='<f4')
    if row['phaseBank']:
     for s in cells[row['id']]:
      if mode=='stock':a=srcStock(s);ns=[4]*6
      else:a=arr(s['replacement']);ns=[x['vertices']for x in per[s['piece']]]
      v=len(a[0]);poss=np.flatnonzero(np.all(p==a[0][0],axis=1));good=[int(k)for k in poss if k+v<=len(p)and np.array_equal(p[k:k+v],a[0])and np.array_equal(n[k:k+v],a[1])and np.array_equal(c[k:k+v],a[2])];assert len(good)==1,(mode,s['piece'],good)
      k=good[0];ix=np.flatnonzero(i==k+a[3][0]);hit=[int(j)for j in ix if j+len(a[3])<=len(i)and np.array_equal(i[j:j+len(a[3])]-k,a[3])];assert len(hit)==1
      assert owner[k:k+v].max(initial=-1)==-1
      off=k
      for f,num in enumerate(ns):owner[off:off+num]=int(s['piece'])*6+f;off+=num
      assert off==k+v
      matches.append({'mode':mode,'piece':s['piece'],'cell':s['cell'],'positionOffset':k,'indexOffset':hit[0],'vertices':v})
    world=p+np.array(m['at'],dtype='<f4')
    out.write(struct.pack('<III',len(p),len(i),0));out.write(world.tobytes());out.write(n.tobytes());out.write(c.tobytes());out.write(owner.tobytes());out.write(i.tobytes())
 assert len(matches)==2*len(selected);return matches

def raster_pair(D,cam,off,scale,tag):
 Wd,Hd=off['width']*scale,off['height']*scale
 r=[]
 for mode in ('stock','candidate'):
  dst=D/(tag+'-'+mode+'.raw');a=[raster,str(D/(mode+'.bin')),str(dst),str(Wd),str(Hd),*map(str,cam['eye']),*map(str,cam['target']),str(cam['fov']),*map(str,cam.get('up',[0,1,0])),str(off['virtualWidth']*scale),str(off['virtualHeight']*scale),str(off['x']*scale),str(off['y']*scale)]
  subprocess.run(a,check=True)
  r.append(np.fromfile(dst,dtype='<f4').reshape(Hd,Wd,12));dst.unlink()
 return r

def actual_worker_rects(w,r):
 C=np.array(r['verticesLocal'][:4],dtype='<f4')+np.array(r['cellOrigin'],dtype='<f4');C=C.astype(float);L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);N=np.array(r['normal']);axis=(C[1]-C[0])/L
 f=w['f'];a=math.radians(f['turn']);fn=np.array([math.sin(a),0,math.cos(a)]);along=np.array([math.cos(a),0,-math.sin(a)]);o=np.array(f['at'],float)+fn*f['before'];assert fn@N>.995 and abs((o-C[0])@N)<.18
 def project(x0,x1,y0,y1):
  a=(o+along*x0-C[0])@axis/L;b=(o+along*x1-C[0])@axis/L
  return[min(a,b),(C[0,1]-(o[1]+y1))/H,max(a,b),(C[0,1]-(o[1]+y0))/H]
 rect={}
 for stage in ('raw','clipped'):
  for b in w[stage]:
   key=(b['row'],b['col'],b['seed']);h=b['hole']
   if h:
    x=b['x']+h['x'];y=b['y']+h['y'];rect[('actual-hole',*key)]=project(x,x+h['wide'],y,y+h['high'])
   for typ,x,y,wide,high,out,seed in b['hung']:
    mx=b['x']+b['wide']/2+x;my=b['y']+y;rect[('actual-fixture',*key,typ,seed)]=project(mx-wide/2,mx+wide/2,my,my+high)
 return rect
def check_masks(stock,candidate,selected,scale):
 H,Wd=stock.shape[:2];old=stock.reshape(-1,12);new=candidate.reshape(-1,12);own=old[:,11].astype(int);nOwn=new[:,11].astype(int);valid=old[:,6]>=0
 pd=np.linalg.norm((old[:,:3]-new[:,:3]).astype(float),axis=1);nd=np.linalg.norm((old[:,3:6]-new[:,3:6]).astype(float),axis=1)
 guard=np.zeros(len(old),bool);actualHole=np.zeros((H,Wd),bool);actualFixture=np.zeros((H,Wd),bool);nominal=np.zeros((H,Wd),bool);faceMeta={};stats=collections.Counter();visRects=collections.Counter()
 for s in selected:
  for f in (4,5):
   id=int(s['piece'])*6+f;r=fits.get((s['piece'],f))
   if r is None:continue
   ids=np.flatnonzero((own==id)&valid)
   if not len(ids):continue
   C=(np.array(r['verticesLocal'][:4],dtype='<f4')+np.array(s['at'],dtype='<f4')).astype(float)
   p=old[ids,:3].astype(float);A=C[1]-C[0];B=C[3]-C[0];uv=np.column_stack(((p-C[0])@A/(A@A),(p-C[0])@B/(B@B)))
   faceMeta[id]={'owner':s['piece'],'face':f,'cell':s['cell']}
   mark=np.zeros(len(ids),bool)
   def hits(rect):
    x,y,z,w=rect;return(uv[:,0]>=x-1e-7)&(uv[:,0]<=z+1e-7)&(uv[:,1]>=y-1e-7)&(uv[:,1]<=w+1e-7)
   def interior(rect,target,kind):
    a=ids[hits(rect)]
    if not len(a):return
    y,x=np.unravel_index(a,(H,Wd));l,r0=x.min(),x.max()+1;t,b=y.min(),y.max()+1
    if r0-l<5 or b-t<5:return
    sub=np.zeros((b-t,r0-l),bool);sub[y-t,x-l]=True
    er=binary_erosion(sub,structure=np.ones((3,3),bool),iterations=2,border_value=0)
    if er.any():
     target[t:b,l:r0]|=er;visRects[kind]+=1
   for typ,x,y,z,w in r['guardRects']:
    mark|=hits((x,y,z,w))
    if typ.startswith('nominal-'):interior((x,y,z,w),nominal,'nominal')
   guard[ids[mark]]=True
   w=worker[(s['piece'],faceNames[f])]
   for k,q in actual_worker_rects(w,r).items():
    interior(q,actualHole if k[0]=='actual-hole'else actualFixture,k[0])
 fail=guard&((own!=nOwn)|(new[:,6]<0)|(pd>1e-4)|(nd>1e-3));outside=(own<0)&valid;badOutside=outside&((nOwn>=0)|(new[:,6]<0)|(pd>1e-4)|(nd>1e-3))
 errors=[{**faceMeta[int(f)],'samples':int((fail&(own==f)).sum())}for f in np.unique(own[fail])]
 mask=actualHole|actualFixture|nominal
 # All actual/nominal original interior source pixels must lie inside the independently reconstructed exact guard union.
 assert not (mask.reshape(-1)&~guard).any()
 result={'protectedSourceFirstHitSamples':int(guard.sum()),'protectedChangedFirstHitSamples':int(fail.sum()),'offTargetStockFirstHitSamples':int(outside.sum()),'offTargetMoveSamples':int(badOutside.sum()),'selectedSameOwnerDepthMovePixels':int(((own>=0)&(own==nOwn)&(pd>.004)).sum()),'selectedOwnerFirstHitPixels':int((own>=0).sum()),'maxGuardedWorldPositionDeltaM':float(pd[guard].max(initial=0)),'failedFaces':errors,'actualOriginalHoleInteriorPixels':int(actualHole.sum()),'actualOriginalFixtureInteriorPixels':int(actualFixture.sum()),'sourceNominalGuardInteriorPixels':int(nominal.sum()),'unionOriginalGuardInteriorPixels':int(mask.sum()),'visibleInteriorRectangles':dict(visRects),'interiorDefinition':'Actual source worker clipped/raw hole & hung fixture physical rect, independent source nominal guard rect; stock CPU first-hit exact source face; per-rect fixed 2 raw pixel erosion determined before actual GPU. No posthoc pixel exclusions. Original physical worker addresses represent source reserved FAR surface, not actual foreground fixture geometry.'}
 return result,{'protected':guard.reshape(H,Wd),'actualHoleInterior':actualHole,'actualFixtureInterior':actualFixture,'nominalInterior':nominal,'fixtureInteriorUnion':mask}
def scoreCrop(stock,candidate,w=560,h=350):
 old=stock.reshape(-1,12);new=candidate.reshape(-1,12);o=old[:,11].astype(int);n=new[:,11].astype(int);pd=np.linalg.norm(old[:,:3]-new[:,:3],axis=1)
 a=((o>=0).astype(float)+12*((o>=0)&(o==n)&(pd>.004))).reshape(600,960)
 # Exact authored viewport subcrop chosen by pre-GPU source first-hit geometry/candidate footprint, no reaim/geometry deletion.
 S=np.pad(a,((1,0),(1,0))).cumsum(0).cumsum(1);score=S[h:,w:]-S[:-h,w:]-S[h:,:-w]+S[:-h,:-w]
 m=score.max();ys,xs=np.where(score==m);i=np.argmin((xs-(960-w)/2)**2+(ys-(600-h)/2)**2);x=int(xs[i]);y=int(ys[i])
 return {'virtualWidth':960,'virtualHeight':600,'x':x,'y':y,'width':w,'height':h,'selectionScore':float(m)}

results=[]
for name in sys.argv[5:] or ['desktop-river','desktop-riverside','phone-river','desktop-bridges']:
 D=W/name;D.mkdir(exist_ok=True,parents=True);R=F/'replay-inputs'/name
 data=load(R/'whole-preview-data.json.gz');s0=load(R/'housing-gpu-selected.json.gz');selected=s0['cells'];cam=data['camera'];assert data['nativeInfo']['source']=='854c5ef61bb0f3c9c8b8d782481c63d98c72c081'
 receipt=json.load(open(R/'whole-preview-data-receipt.json'));assert hashlib.sha256(gzip.decompress((R/'whole-preview-data.json.gz').read_bytes())).hexdigest()==receipt['dataSHA256']
 matches=write_bin(D,data,selected)
 ownerTris=[];depthTris=[]
 for s in selected:
  for mode in ('stock','candidate'):
   v=srcStock(s)if mode=='stock'else arr(s['replacement']);xyz=(v[0]+np.array(s['at'],dtype='<f4')).astype(float);ix=v[3].reshape(-1,3);ownerTris.extend(xyz[ix])
   if mode=='candidate':
    dep=decode(s['replacement']['reliefDepth'],'<f4')[ix];kind=(v[1][:,3].astype('u1')%128)[ix];tag=np.all(kind==16,axis=1)&(dep.max(1)>.015);depthTris.extend(xyz[ix[tag]])
 ownerTris=np.array(ownerTris);depthTris=np.array(depthTris)
 full={'virtualWidth':960,'virtualHeight':600,'x':0,'y':0,'width':960,'height':600}
 stock,cand=raster_pair(D,cam,full,1,'full-base');off=scoreCrop(stock,cand)
 fullProof,_=check_masks(stock,cand,selected,1)
 # Independent CPU full-view proof must match frozen previous H22 base display source proof.
 frozen=json.load(open(R/'native-screen-guard-receipt.json'))['rows'][0]
 for a,b in [('protectedSourceFirstHitSamples','guardedStockSelectedFaceFirstHitPixels'),('protectedChangedFirstHitSamples','protectedChangedFirstHitSamples'),('offTargetStockFirstHitSamples','offTargetStockFirstHitCount'),('offTargetMoveSamples','offTargetMoveSamples'),('selectedSameOwnerDepthMovePixels','selectedSameOwnerGeometryMovePixels')]:assert fullProof[a]==frozen[b],(name,a,fullProof[a],frozen[b])
 del stock,cand
 rec={'lens':name,'sourcePin':data['nativeInfo']['source'],'inputGzipSHA256':hashlib.sha256((R/'whole-preview-data.json.gz').read_bytes()).hexdigest(),'inputRawSourceSHA256':receipt['dataSHA256'],'selectedOwnerInputSHA256':hashlib.sha256((R/'housing-gpu-selected.json.gz').read_bytes()).hexdigest(),'viewOffset':off,'camera':cam,'sourceOwnerCount':len(selected),'targetContextSourceCells':len(data['rows']),'fullBaseCPUExactFrozenH22Metrics':True,'actualSourceOwnerSliceMatches':matches,'scales':{}}
 for scale in (1,2):
  stock,cand=raster_pair(D,cam,off,scale,'crop-scale'+str(scale));a,mask=check_masks(stock,cand,selected,scale);H,Wd=stock.shape[:2]
  support,no=project_triangles(ownerTris,cam,Wd,H,off,scale);depthSupport,nd=project_triangles(depthTris,cam,Wd,H,off,scale)
  sd,dd=off['height'],off['width'];dmask={k:v.reshape(sd,scale,dd,scale).all(axis=(1,3))for k,v in mask.items()if k!='protected'}
  ds=support.reshape(sd,scale,dd,scale).any(axis=(1,3));dds=depthSupport.reshape(sd,scale,dd,scale).any(axis=(1,3))
  masks={**mask,'ownerSupport':support,'depthSupport':depthSupport,'derivedOwnerSupport':ds,'derivedDepthSupport':dds,**{'derived'+k[0].upper()+k[1:]:v for k,v in dmask.items()}}
  path=P/f'{name}-fixed{scale}-masks.npz';np.savez_compressed(path,**masks)
  # Actual GPU pre-tone readback guard interior mask, raw exact bytes fixed before GPU.
  raw=mask['fixtureInteriorUnion'].astype('u1').tobytes();derived=dmask['fixtureInteriorUnion'].astype('u1').tobytes()
  fm=P/f'{name}-fixed{scale}-fixture-mask.raw.gz';fm.write_bytes(gzip.compress(raw,mtime=0));dm=P/f'{name}-fixed{scale}-derived-fixture-mask.raw.gz';dm.write_bytes(gzip.compress(derived,mtime=0))
  a.update({'scale':scale,'rawSize':[Wd,H],'derivedSize':[dd,sd],'strictCPUProtectedAndOffTargetZero':a['protectedChangedFirstHitSamples']==0 and a['offTargetMoveSamples']==0,'projectedOwnerTriangleCount':no,'projectedDepthTagTriangleCount':nd,'projectedOwnerRawSupportPixels':int(support.sum()),'projectedDepthRawSupportPixels':int(depthSupport.sum()),'derivedOwnerSupportPixels':int(ds.sum()),'derivedDepthSupportPixels':int(dds.sum()),'derivedFixtureInteriorPixels':int(dmask['fixtureInteriorUnion'].sum()),'rawFixtureMaskFile':fm.name,'rawFixtureMaskSHA256':hashlib.sha256(raw).hexdigest(),'derivedFixtureMaskFile':dm.name,'derivedFixtureMaskSHA256':hashlib.sha256(derived).hexdigest(),'allMasksFile':path.name,'allMasksSHA256':hashlib.sha256(path.read_bytes()).hexdigest()})
  rec['scales'][str(scale)]=a
  # CPU diagnostic owner/guard masks, not actual screenshot; used only for future GPU support provenance.
  if scale==2:
   rgb=np.zeros((H,Wd,3),dtype='u1');rgb[:]=[16,28,38];rgb[support]=[57,75,91];rgb[mask['protected']]=[87,111,130];rgb[mask['fixtureInteriorUnion']]=[206,164,77];rgb[depthSupport&~mask['protected']]=[79,160,150]
   img=Image.fromarray(rgb);img.thumbnail((1120,700),Image.Resampling.NEAREST);board=Image.new('RGB',(img.width,img.height+88),'#10202a');d=ImageDraw.Draw(board);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19);d.text((14,12),name+' · CPU source guard map, not GPU/gameplay',font=f,fill='#f0f0e8');d.text((14,45),'Gold original fixture/aperture interior · blue guard · teal bounded depth support',font=f,fill='#b7c9cc');board.paste(img,(0,78));board.save(P/f'{name}-fixed2-cpu-mask-diagnostic.jpg',quality=91)
  print(name,scale,{k:v for k,v in a.items()if k in ('protectedSourceFirstHitSamples','protectedChangedFirstHitSamples','offTargetMoveSamples','selectedSameOwnerDepthMovePixels','actualOriginalHoleInteriorPixels','actualOriginalFixtureInteriorPixels','sourceNominalGuardInteriorPixels','unionOriginalGuardInteriorPixels','derivedFixtureInteriorPixels')},flush=True)
  del stock,cand
 (P/f'{name}-fixed-source-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
 results.append(rec)
 for f in ('stock.bin','candidate.bin'):(D/f).unlink()
(P/'fixed-source-contexts.json').write_text(json.dumps({'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','scope':'Original H22 immutable ring source geometry, exact authored viewport crop, fixed CPU mask proof. No actual GPU launch. Source stock and candidate arrays unchanged.','contexts':results},indent=2)+'\n')
