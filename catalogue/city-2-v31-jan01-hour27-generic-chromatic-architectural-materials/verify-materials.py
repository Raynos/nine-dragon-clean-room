from pathlib import Path
import hashlib,json,numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parent
M=json.loads((ROOT/'manifest.json').read_text())
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def stats(a):
 a=np.asarray(a,dtype=np.float64)/255.
 if a.ndim==2:a=a[:,:,None]
 dx=np.abs(a[:,1:]-a[:,:-1]);dy=np.abs(a[1:]-a[:-1])
 sx=np.abs(a[:,0]-a[:,-1]);sy=np.abs(a[0]-a[-1])
 return {'xEdgeMean':float(sx.mean()),'yEdgeMean':float(sy.mean()),'xInteriorMean':float(dx.mean()),'yInteriorMean':float(dy.mean()),'p99AxisWrapDifference':float(max(np.quantile(sx,.99),np.quantile(sy,.99)))}
out=[]
for m in M['materials']:
 arrays={}
 for f in m['mapFiles']:
  p=ROOT/f['path']; assert hashfile(p)==f['sha256'] and p.stat().st_size==f['bytes']
  a=np.array(Image.open(p));assert a.shape[:2]==(m['height'],m['width'])
  assert a.dtype==np.uint8
  arrays[p.name]=a
  assert p.name=='height-relative-linear.png' or a.shape[2]==3
 norms=arrays['normal-linear.png'].astype(float)/255*2-1;length=np.linalg.norm(norms,axis=-1)
 base=arrays['albedo-srgb.png'].astype(float)/255
 sat=(base.max(-1)-base.min(-1))/np.maximum(base.max(-1),1e-8)
 orm=arrays['orm-linear.png'].astype(float)/255
 sm={k:stats(a)for k,a in arrays.items()}
 # The toroidal sampled edge is one texel away, exactly like any interior pixel, not duplicate endpoints.
 # No unplanned hard color seam: base edges never exceed 3x the avg interior change or 2% pixel range.
 gate=sm['albedo-srgb.png'];assert gate['xEdgeMean']<=max(.02,3*gate['xInteriorMean']) and gate['yEdgeMean']<=max(.02,3*gate['yInteriorMean']),m['material']
 assert np.max(np.abs(length-1))<.012 and norms[:,:,2].min()>0
 assert orm[:,:,1].min()>=.20 and orm[:,:,1].max()<=.99
 assert base.min()>=0 and base.max()<=1 and np.quantile(sat,.5)>.15
 out.append({'material':m['material'],'mapSeams':sm,'normalLengthMaximumError':float(np.max(np.abs(length-1))),'normalZMin':float(norms[:,:,2].min()),'roughnessMinMax':[float(orm[:,:,1].min()),float(orm[:,:,1].max())],'metallicMinMax':[float(orm[:,:,2].min()),float(orm[:,:,2].max())],'medianBaseSaturation':float(np.median(sat)),'meanBaseSRGB8':np.round(base.mean((0,1))*255,2).tolist()})
assert len(out)==8 and len({f['sha256']for m in M['materials'] for f in m['mapFiles']})==32
(ROOT/'independent-map-QA.json').write_text(json.dumps({'scope':'Independent decode and byte-hash verification of actual original opaque texture files; continuous toroidal sampling with one-texel wrap. Not a source fit or native engine test.','materials':out,'actualFiles':32,'distinctFiles':32,'allGateChecksPassed':True},indent=2)+'\n')
for o in out:print(o['material'],o['meanBaseSRGB8'],round(o['medianBaseSaturation'],2),[round(o['mapSeams']['albedo-srgb.png'][x],4) for x in ('xEdgeMean','yEdgeMean')])
