import json,gzip,sys,hashlib,collections
import numpy as np
from pathlib import Path
from PIL import Image
P=Path(sys.argv[1]); d=json.load(gzip.open(P/'publish/owner-register.json.gz')); rows=d['candidates']
T=80; N=32; H=((len(rows)+N-1)//N)*T; W=N*T
# reserved first tile index 0 always zero, so untagged faces use UV 0.5 texel at origin.
H=((len(rows)+1+N-1)//N)*T
A=np.zeros((H,W),np.uint8); totalArea=safeArea=0.; addresses=[]; receipts=[]; nom=collections.Counter(); nomSafe=0
for r in rows:
 f=r['front'];w,h=f['wide'],f['high'];sx,sy=w/T,h/T
 x=(np.arange(T)+.5)*sx;y=(np.arange(T)+.5)*sy;X,Y=np.meshgrid(x,y)
 # conservative mask: each texel's full extent plus one physical texel plus at least 0.24m.
 guard=np.zeros((T,T),bool)
 def rect(x0,y0,x1,y1,margin=.2):
  global guard
  mx=max(margin,1.5*sx);my=max(margin,1.5*sy)
  mask=(X>=x0-mx)&(X<=x1+mx)&(Y>=y0-my)&(Y<=y1+my)
  guard|=mask
  return mask
 count=0; fixture=0
 for b in f['worker']:
  h0=b['hole']; full=bool(b['walk'] or b['fill'] not in ('wall','window'))
  mask=np.zeros((T,T),bool)
  if full:
   mask|=rect(b['x'],b['y'],b['x']+b['wide'],b['y']+b['high'],.22);fixture+=1
  elif h0:
   w0=h0['wide']; wing=min(w0*.5,max(0,(b['wide']-w0)/2)) if b['kind']=='shutters' else 0
   mask|=rect(b['x']+h0['x']-wing,b['y']+h0['y'],b['x']+h0['x']+w0+wing,b['y']+h0['y']+h0['high'],.30)
  for it in b['hung']:
   # form.Hung x is relative to the bay lower middle, y is from its bottom, middle.ts hangs() exact placement.
   cx=b['x']+b['wide']/2+it['x'];cy=b['y']+it['y'];margin=.38+.12*min(it['out'],2.)
   mask|=rect(cx-it['wide']/2,cy,cx+it['wide']/2,cy+it['high'],margin)
  if not mask.any():continue
  count+=1
  a={k:b[k] for k in ('col','row','seed','fill','kind','hole','hung','walk','dice','behind')}
  a.update(piece=r['piece'],sourceNth=r['sourceNth'],cell=r['cell'],face=4,front=f['id'],reserve='whole bay' if full else 'physical aperture/shutter/fixture rectangles plus margin',guardTexels=int(mask.sum()))
  addresses.append(a)
 # Explicitly protect source nominal whole cells that contain material fixtures, and aperture area even when packed worker front differs.
 lo,hi=r['coordSpan']; pitch=w/(hi-lo); sy0=f['at'][1]
 for b in r['nom']:
  x0=(b['i']-lo)*pitch;y0=b['j']*3.2-sy0
  k=b['kind'];nom[k]+=1
  if k=='none':
   if b['pipe']:rect(x0,y0,x0+.25,y0+3.2,.16)
   continue
  shutter=.17 if k=='shutters' else 0
  rect(x0+(b['x0']-shutter)*pitch,y0+b['y0'],x0+(b['x1']+shutter)*pitch,y0+b['y1'],.28)
  if k=='balcony':rect(x0+.06*pitch,y0-.02,x0+.94*pitch,y0+1.12,.22)
  if b['cooler']:rect(x0+.52*pitch,y0+.0,x0+.8*pitch,y0+.76,.20)
  if b['hood']:rect(x0+(b['x0']-.06)*pitch,y0+b['y1']+.06,x0+(b['x1']+.06)*pitch,y0+b['y1']+.24,.20)
  if b['washing']:rect(x0+.06*pitch,y0+.35,x0+.94*pitch,y0+1.12,.20)
  if b['pipe']:rect(x0,y0,x0+.13,y0+3.2,.18)
  # Remaining screen-dependent nominal masks (bar, overhang, pipe2, antialias) are exact runtime guards in facade.ts.
 # atlas filter boundaries: two texels safe guard all around original face edge.
 guard[:2,:]=guard[-2:,:]=guard[:,:2]=guard[:,-2:]=True
 safe=~guard; val=safe.astype(np.uint8)*255
 # two steps of feather only inside safe region, without changing any guard texel.
 for k,alpha in [(1,128),(2,216)]:
  near=guard.copy()
  for _ in range(k):
   near=near|np.roll(near,1,0)|np.roll(near,-1,0)|np.roll(near,1,1)|np.roll(near,-1,1)
  val[near&safe]=np.minimum(val[near&safe],alpha)
 assert np.all(val[guard]==0)
 idx=r['tag']+1;tx=(idx%N)*T;ty=idx//N*T
 A[ty:ty+T,tx:tx+T]=val
 area=w*h; totalArea+=area;safeArea+=area*safe.mean()
 receipts.append({'tag':r['tag'],'piece':r['piece'],'cell':r['cell'],'face':4,'atlasTile':idx,'texelRect':[tx,ty,T,T],'guardTexels':int(guard.sum()),'safeTexels':int(safe.sum()),'workerAddressCount':count,'workerEntireBayHolds':fixture,'sourceFaceArea':area,'opaqueSafeArea':area*safe.mean()})
# CPU asset raw atlas nearest sampling; PNG preview is not the transport.
raw=A.tobytes();(P/'publish/ward-opacity-mask.r8.gz').write_bytes(gzip.compress(raw,mtime=0))
Image.fromarray(A,'L').save(P/'work/ward-opacity-preview.png')
(P/'publish/ward-mask-layout.json').write_text(json.dumps({'width':W,'height':H,'tileSize':T,'columns':N,'format':'R8 linear nearest clamp (no mipmaps); row-major bottom-origin atlas; index zero reserved transparent','textureSHA256':hashlib.sha256(raw).hexdigest(),'faces':receipts},indent=2))
(P/'publish/packed-worker-guard-addresses.json.gz').write_bytes(gzip.compress(json.dumps(addresses,separators=(',',':')).encode(),mtime=0))
receipt={'sourcePin':d['nativeInfo']['source'],'originalPackedFrontSHA256':d['sourceFrontSHA256'],'faceCount':len(rows),'uniquePieces':len({r['piece'] for r in rows}),'sourceUprightArea':totalArea,'conservativeOpaqueSafeArea':safeArea,'atlasTexels':len(raw),'workerGuardAddresses':len(addresses),'closedWorkerHoleAddresses':sum(a['hole'] is not None and not a['walk'] for a in addresses),'nominalCells':dict(nom),'guardTexels':sum(x['guardTexels'] for x in receipts),'safeTexels':sum(x['safeTexels'] for x in receipts),'scope':'Actual packed worker hole/fixture and nominal source facades union. Every original source guard texel exact zero; source geometry untouched. Derived texture opacity is not new addresses or game installation.'}
(P/'publish/guard-receipt.json').write_text(json.dumps(receipt,indent=2));print(receipt)
