import pathlib,json,sys,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.spatial.transform import Rotation
from scipy.ndimage import binary_erosion,uniform_filter
p=pathlib.Path(sys.argv[1]);sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
r=json.load(open(p/'shader-capture-receipt.json'));cfg=json.load(open(p/'source-selection-receipt.json'));s=r['state'];assert r['status']=='rendered' and not r['events'] and not s['errors']
assert s['backend']=='WebGPU' and s['geometry']['stockInstances']==s['geometry']['candidateInstances']==7104 and s['geometry']['triangles']==56832
assert len(s['geometry']['selectorIndices'])==20 and s['geometry']['selectorIndices']==cfg['selectedIndices']
assert all(a['exactStockCandidate'] and a['exactSourceRegister'] for a in s['geometry']['attributes'])
assert len(s['gpuGeometry'])==8 and all(a['available'] and a['exact'] for a in s['gpuGeometry'])
for f in r['images']:assert sha(p/f['name'])==f['sha256']
stages={x['label']:x for x in r['stages']}
owners={o['ordinal']:o for o in cfg['roofOrdinalOwners']}
w,h=960,600
def im(label):return np.asarray(Image.open(p/(label+'.png')).convert('RGB'))
def mask(label):
 a=im(label);R,G,B=np.moveaxis(a,2,0);assert np.all((G==0)|(G==255)) and np.all(B==0) and np.all(R[G==0]==0) and all(int(q) in owners for q in np.unique(R[G==255]))
 return R
frames=[];checks={}
for lens in ['above','south']:
 for j in range(8):
  pre=f'{lens}-{j}';A=im(pre+'-stock');B=im(pre+'-candidate');M=mask(pre+'-mask');D=np.abs(A.astype(np.int16)-B.astype(np.int16)).max(2)
  assert np.max(D[M==0])==0,(pre,int(D[M==0].max()))
  frames.append({'lens':lens,'lateralOffsetM':stages[pre+'-stock']['offset'],'targetRoofPixels':int((M>0).sum()),'selectedRoofOwnerCount':int(len(np.unique(M))-1),'changedRGBPixels':int((D>0).sum()),'changedAtLeast8':int((D>=8).sum()),'changesOffRoofMask':int(((D>0)&(M==0)).sum())})
 for j,labels in [(0,('stock-repeat','noop','restored','candidate-repeat')),(7,('restored',))]:
  pre=f'{lens}-{j}'
  for st in labels:
   a=im(pre+('-candidate' if st=='candidate-repeat' else '-stock'));b=im(pre+'-'+st)
   k=np.array_equal(a,b);assert k,(pre,st,'baseline pixel mismatch');checks[pre+'-'+st]=True
 A=im('night-south-stock');B=im('night-south-candidate');M=mask('night-south-mask');D=np.abs(A.astype(np.int16)-B.astype(np.int16)).max(2)
 assert np.max(D[M==0])==0 and np.array_equal(A,im('night-south-noop')) and np.array_equal(A,im('night-south-restored'))
night={'selectedRoofPixels':int((M>0).sum()),'changed':int((D>0).sum()),'changedAtLeast8':int((D>=8).sum()),'offRoofChanges':0,'noopRestoredExact':True}
motion=[]
def transform(label):
 c=stages[label]['frame']['camera'];Q=Rotation.from_quat(c['quat']);eye=np.array(c['actualPosition'],float);t=np.tan(np.radians(c['fov'])/2);return Q,eye,t
def luminance(a):return a@np.array([.2126,.7152,.0722])
for lens in ['above','south']:
 src=f'{lens}-0';M0=mask(src+'-mask');yy,xx=np.where(M0>0);own=M0[yy,xx]
 Q,e,f=transform(src+'-stock')
 dirCam=np.column_stack([((xx+.5)/w*2-1)*f*w/h,(1-(yy+.5)/h*2)*f,-np.ones(len(xx))]);rd=Q.apply(dirCam)
 roofY=np.array([owners[q]['center'][1]+owners[q]['size'][1]/2 for q in own]);t=(roofY-e[1])/rd[:,1]
 world=e[None,:]+t[:,None]*rd
 # Verify actual decoded mask owner: source roof-plane intersection lies
 # within exact source footprint, within generous <1 pixel world tolerance.
 rows=cfg['selectedRows'];identity={q['index']:q for q in rows}
 maxOver=0;valid=np.isfinite(t)&(t>0)
 for ordinal,o in owners.items():
  m=own==ordinal;rec=identity[o['index']];a,b=rec['turn'];dx=world[m,0]-o['center'][0];dz=world[m,2]-o['center'][2]
  localx=dx*a+dz*b;localz=-dx*b+dz*a
  over=np.maximum(abs(localx)-o['size'][0]/2,abs(localz)-o['size'][2]/2)
  if len(over):maxOver=max(maxOver,float(over.max()))
  valid[m]&=over<.15
 # Same geometric owner for all four bilinear samples over all shifted
 # source frames; 1 pixel of extra owner's roof interior around point where
 # possible. This removes all occlusion/silhouette/roof boundary changes.
 samples={'stock':[],'candidate':[]};validTight=valid.copy();pxmoves=[]
 for j in range(8):
  pre=f'{lens}-{j}';Qj,ej,fj=transform(pre+'-stock');cam=Qj.inv().apply(world-ej)
  depth=-cam[:,2];X=(cam[:,0]/depth/(fj*w/h)+1)*w/2-.5;Y=(1-cam[:,1]/depth/fj)*h/2-.5
  pxmoves.append(X-xx)
  u=np.floor(X+1e-7).astype(int);v=np.floor(Y+1e-7).astype(int)
  u=np.clip(u,0,w-2);v=np.clip(v,0,h-2)
  fracx=np.clip(X-u,0,1);fracy=np.clip(Y-v,0,1);M=mask(pre+'-mask')
  corners=np.column_stack([M[v,u],M[v,u+1],M[v+1,u],M[v+1,u+1]])
  good=(depth>0)&(X>=0)&(Y>=0)&(X<w-1)&(Y<h-1)&np.all(corners==own[:,None],axis=1)
  valid&=good
  # Eroded same-owner mask, stricter subset separately retained.
  eroded=np.zeros_like(M)
  for k in np.unique(own):
   k=int(k)
   if k:eroded[binary_erosion(M==k,structure=np.ones((3,3),bool))]=k
  tight=np.column_stack([eroded[v,u],eroded[v,u+1],eroded[v+1,u],eroded[v+1,u+1]])
  validTight&=good&np.all(tight==own[:,None],axis=1)
  weights=np.column_stack([(1-fracx)*(1-fracy),fracx*(1-fracy),(1-fracx)*fracy,fracx*fracy])
  for mode in samples:
   a=im(pre+'-'+mode).astype(float);pix=np.stack([a[v,u],a[v,u+1],a[v+1,u],a[v+1,u+1]],axis=1)
   samples[mode].append((pix*weights[:,:,None]).sum(1))
 A=np.stack(samples['stock'],axis=0);B=np.stack(samples['candidate'],axis=0)
 # initial projection roundtrip validates math; our first render sample
 # may differ by floating <1e-12 from exact pixel center.
 assert np.max(abs(pxmoves[0]))<1e-8
 def metric(selection):
  result={'sameRoofWorldSamples':int(selection.sum()),'sameOwnerCount':int(len(np.unique(own[selection]))),'commonReprojectedFrameSamples':int(selection.sum()*8),'lateralScreenShiftPixelsEndMedian':float(np.median(abs(pxmoves[-1][selection]))) if selection.any() else None}
  if not selection.any():return result
  L=[]
  for mode,allframes in [('stock',A[:,selection]),('candidate',B[:,selection])]:
   lum=luminance(allframes);mean=np.mean(lum,axis=0);temporal=np.std(lum,axis=0);delta=abs(np.diff(lum,axis=0));rgbdelta=np.max(abs(np.diff(allframes,axis=0)),axis=2)
   # This is deterministic screen-space reprojected luminance. It measures
   # temporal residuals only for the same source planar roof correspondence;
   # not a universal anti-aliasing or geometry/engine certification.
   result[mode]={'meanTemporalLumaStd':float(temporal.mean()),'medianTemporalLumaStd':float(np.median(temporal)),'p90TemporalLumaStd':float(np.quantile(temporal,.9)),'meanAdjacentAbsLuma':float(delta.mean()),'meanAdjacentAbsMaxRGB':float(rgbdelta.mean()),'meanLuma':float(mean.mean()),'fractionSamplesStdOver1':float(np.mean(temporal>1))}
   L.append(temporal)
  result['meanStdReductionPct']=float(100*(L[0].mean()-L[1].mean())/max(L[0].mean(),1e-9))
  result['fractionWorldSamplesLowerTemporalStd']=float(np.mean(L[1]<L[0]));result['fractionWorldSamplesHigherTemporalStd']=float(np.mean(L[1]>L[0]))
  result['meanAdjacentLumaReductionPct']=float(100*(result['stock']['meanAdjacentAbsLuma']-result['candidate']['meanAdjacentAbsLuma'])/max(result['stock']['meanAdjacentAbsLuma'],1e-9))
  return result
 by=[]
 for ordinal in np.unique(own[valid]):
  by.append({'ordinal':int(ordinal),'sourceIndex':owners[ordinal]['index'],**metric(valid&(own==ordinal))})
 broad=metric(valid);tight=metric(validTight)
 motion.append({'lens':lens,'fullSourceRoofMaskPixels':int(len(own)),'validRoofPlaneFootprints':int(np.sum(np.isfinite(t)&(t>0))),'maxFootprintOverrunMRaw':maxOver,'common':broad,'tightOnePixelInterior':tight,'perOwner':by})
out={'scope':'Actual software-WebGPU original oppositeBank material vs separate roof-only derivative arm. Exact stock/candidate source instance/geometry bytes, stock/noop/repeats/restorations; same recorded source eyes and actual 0–2.45m lateral camera sweep. Roof owner ID diagnostic rendered in real native source draw order. World roof-plane intersection reprojected with actual camera quaternion/FOV/translation; bilinear only when all four taps same owner for every frame; tighter one-pixel interior separately. Measured residual screen luminance variation, not full game/hardware proof. No texture or model counts.','actualFrames':len(r['images']),'nativeGeometryBytesExactGPU':sum(a['bytes'] for a in s['gpuGeometry']),'frameRoofGuards':frames,'exactPixelChecks':checks,'nightControl':night,'motion':motion}
(p/'motion-validation.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({'frames':len(r['images']),'guard':frames,'night':night,'motion':[{k:v for k,v in q.items() if k!='perOwner'} for q in motion]},indent=2))
