"""H23 correction must use same exact H22 stock pixel-centre and interior masks.
Recompute H23 CPU guard mask from exact rerastered native source and compare immutable H22 PNG mask bytes.
"""
import pathlib,sys,json,gzip,hashlib,numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion
P,M,W,C,G=map(pathlib.Path,sys.argv[1:6]);load=lambda p:json.load(gzip.open(p));j=lambda p:json.load(open(p));H=600;Wd=960
selected=load(P/'housing-gpu-selected.json.gz')['cells'];fit=load(M/'placements.json.gz');fits={(x['source']['piece'],x['source']['face']):x for x in fit}
guardMap={}
for s in selected:
 for i in (0,1,4,5):
  f=fits.get((s['piece'],i))
  if f:guardMap[int(s['piece'])*6+i]=((np.array(f['verticesLocal'][:4],dtype='<f4')+np.array(s['at'],dtype='<f4')).astype(float),f['guardRects'])
prior=j(C/'native-screen-guard-raw-hashes.json');maskprior=j(G/'actual-source-guard-mask-rederive-receipt.json')['rows'];screens=j(P/'native-screen-guard-receipt.json')['rows'];assert all(r['protectedChangedFirstHitSamples']==r['offTargetMoveSamples']==0 for r in screens)
rows=[];rawhash={}
for f in W.iterdir():
 if f.is_file():rawhash[f.name]={'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
for k,m in enumerate(maskprior):
 assert m['lens']==k;assert rawhash[f'{k}-stock.raw']==prior[f'{k}-stock.raw']
 old=np.fromfile(W/f'{k}-stock.raw',dtype='<f4').reshape(-1,12);owner=old[:,11].astype(int);valid=old[:,6]>=0;guard=np.zeros(len(old),bool)
 for face,(corners,rects) in guardMap.items():
  if not rects:continue
  ids=np.flatnonzero((owner==face)&valid);p=old[ids,:3].astype(float)
  if not len(ids):continue
  u=corners[1]-corners[0];v=corners[3]-corners[0];uv=np.column_stack(((p-corners[0])@u/(u@u),(p-corners[0])@v/(v@v)))
  mark=np.zeros(len(ids),bool)
  for _,x0,y0,x1,y1 in rects:mark|=(uv[:,0]>=x0-1e-7)&(uv[:,0]<=x1+1e-7)&(uv[:,1]>=y0-1e-7)&(uv[:,1]<=y1+1e-7)
  guard[ids[mark]]=True
 gm=guard.reshape(H,Wd);interior=binary_erosion(gm,iterations=2);assert gm.sum()==screens[k]['guardedStockSelectedFaceFirstHitPixels']==m['exactPriorGuardCount'] and interior.sum()==m['interiorGuardCount']
 for arr,name,key in [(gm,m['rawMaskFile'],'rawMaskHash'),(interior,m['interiorMaskFile'],'interiorMaskHash')]:
  f=P/name;Image.fromarray(arr.astype('u1')*255).save(f);a=hashlib.sha256(f.read_bytes()).hexdigest();assert a==m[key]==hashlib.sha256((G/name).read_bytes()).hexdigest()
 rows.append({**m,'H22H23SameStockRawByteHash':rawhash[f'{k}-stock.raw']['sha256'],'H23CandidateRawHash':rawhash[f'{k}-candidate.raw']['sha256'],'H22H23CPUGuardAndInteriorMaskPNGByteExact':True})
(P/'native-screen-guard-raw-hashes.json').write_text(json.dumps(rawhash,indent=2)+'\n')
(P/'actual-source-guard-mask-rederive-receipt.json').write_text(json.dumps({'allPriorNativeStockRawRastersByteExact':True,'erosionPixels':2,'sameH22H23StockRawAndMaskBytesExact':True,'scope':'All four exact original native stock raw rasters and protected pixel-center/2px eroded masks match H22 immutable bytes. Candidate raw changes expected, independently rechecked actual first-hit geometry. Guard color test unchanged for H23.','rows':rows},indent=2)+'\n')
# Trace exact known four pixels still within identical source protected interior.
failures=j(G/'actual-gpu-goodnight-guard-failure-trace.json')['cases'];stock=np.fromfile(W/'1-stock.raw',dtype='<f4').reshape(H,Wd,12);cand=np.fromfile(W/'1-candidate.raw',dtype='<f4').reshape(H,Wd,12);im=np.asarray(Image.open(P/'1-source-guard-interior-2px.png'))>0
fx=[]
for x in failures:
 y,col=x['row'],x['column'];s=stock[y,col];c=cand[y,col];oid=int(s[11]);assert im[y,col] and oid==int(c[11])==int(x['exactCurrentFirstHitOwner'])*6+x['exactCurrentFirstHitFace']
 # Exact stock full face means no raw paint interpolation mismatch at protected sampled centre.
 assert np.array_equal(s,c),(x,s,c)
 fx.append({'row':y,'column':col,'piece':str(oid//6),'face':oid%6,'H22ActualCandidatePeakChannelDelta':x['candidatePeakDelta'],'H23CPUFirstHitRawAll12ChannelsBitExact':True})
(P/'h23-four-protected-pixel-cpu-stock-restore-receipt.json').write_text(json.dumps({'rows':fx,'scope':'Known four prior actual significant protected RGB pixels now exact stock and candidate CPU first-hit raw channels; actual GPU RGB rerun required.'},indent=2)+'\n')
print('all H22 H23 stock raws and masks exact',[(r['lens'],r['exactPriorGuardCount'],r['interiorGuardCount']) for r in rows],'four known pixel raw exact',fx)
for f in W.iterdir():
 if f.is_file():f.unlink()
W.rmdir()
