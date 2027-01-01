"""Independent direct check: every source worker physical aperture, fixture, occupied bay
and every nominal source opening maps to zero original atlas opacity. No geometry mutated."""
from pathlib import Path
import gzip,json,hashlib,sys,math
import numpy as np
P=Path(sys.argv[1]); O=P/'owner-register.json.gz'
d=json.load(gzip.open(O));layout=json.load(open(P/'ward-mask-layout.json')); raw=gzip.open(P/'ward-opacity-mask.r8.gz').read()
assert hashlib.sha256(raw).hexdigest()==layout['textureSHA256']
A=np.frombuffer(raw,dtype=np.uint8).reshape(layout['height'],layout['width']);T=layout['tileSize'];N=layout['columns'];assert not A[:T,:T].any()
checked_worker=checked_nominal=checked_fixture=checked_hold=texels=0;distinct=set();nomids=set();seen=set()
for r,receipt in zip(d['candidates'],layout['faces']):
 assert r['tag']==receipt['tag'] and r['piece']==receipt['piece'] and r['piece'] not in seen;seen.add(r['piece'])
 f=r['front'];w,h=f['wide'],f['high'];ix=r['tag']+1;tx=ix%N*T;ty=ix//N*T
 B=A[ty:ty+T,tx:tx+T]
 # Check exact overlap of full texel rectangle instead of center & expanded guard algorithm.
 x0=np.arange(T)*w/T;x1=x0+w/T;y0=np.arange(T)*h/T;y1=y0+h/T
 def check(a,b,c,e):
  global texels
  k=((x1>a)&(x0<c))[None,:]&((y1>b)&(y0<e))[:,None]
  assert np.all(B[k]==0),(r['piece'],a,b,c,e,'guard overlap')
  texels+=int(k.sum())
 for b in f['worker']:
  key=(r['piece'],r['sourceNth'],r['cell'],f['id'],b['col'],b['row'],b['seed']);assert key not in distinct;distinct.add(key)
  if b['walk'] or b['fill'] not in ('wall','window'):
   check(b['x'],b['y'],b['x']+b['wide'],b['y']+b['high']);checked_hold+=1
  if b['hole']:
   q=b['hole'];extent=min(q['wide']*.5,max(0,(b['wide']-q['wide'])/2)) if b['kind']=='shutters' else 0
   check(b['x']+q['x']-extent,b['y']+q['y'],b['x']+q['x']+q['wide']+extent,b['y']+q['y']+q['high']);checked_worker+=1
  for it in b['hung']:
   cx=b['x']+b['wide']/2+it['x'];cy=b['y']+it['y']
   check(cx-it['wide']/2,cy,cx+it['wide']/2,cy+it['high']);checked_fixture+=1
 lo,hi=r['coordSpan'];pitch=w/(hi-lo)
 for b in r['nom']:
  key=(r['piece'],r['face'],b['i'],b['j'],r['own']);assert key not in nomids;nomids.add(key)
  if b['kind']=='none':continue
  x=(b['i']-lo)*pitch;y=b['j']*3.2-f['at'][1]
  check(x+b['x0']*pitch,y+b['y0'],x+b['x1']*pitch,y+b['y1']);checked_nominal+=1
 assert not B[:2,:].any() and not B[-2:,:].any() and not B[:,:2].any() and not B[:,-2:].any()
 assert sum((B==0).ravel())==receipt['guardTexels'] and sum((B>0).ravel())==receipt['safeTexels']
proof={'source':d['nativeInfo']['source'],'atlasSHA256':layout['textureSHA256'],'exactUniqueSourceOutwardFaces':len(seen),'allDistinctWorkerAddresses':len(distinct),'workerPhysicalHoleChecks':checked_worker,'workerHungFixtureRectangleChecks':checked_fixture,'workerWholeWalkOrFillBayHolds':checked_hold,'nominalSourceHoleChecks':checked_nominal,'actualGuardOverlapTexelTests':texels,'zeroOriginalGuardTexelViolations':True,'allTileEdgesAndReservedZeroTileHeld':True,'scope':'Independent geometric texel-overlap checks from original public exact source front and original nominal coordinates; repeated overlap checks not unique address count.'}
(P/'independent-guard-validation.json').write_text(json.dumps(proof,indent=2));print(proof)
