from pathlib import Path
import json,io,hashlib,struct,numpy as np,sys
from PIL import Image
D=Path(__file__).resolve().parent
P=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else D.parent/'city-2-v31-jan01-hour27-generic-chromatic-architectural-materials'
M=json.load(open(D/'manifest.json'));old=json.load(open(P/'manifest.json'))
source={r['material']:{Path(f['path']).name:f['sha256']for f in r['mapFiles']}for r in old['materials']}
def sha(a):return hashlib.sha256(a).hexdigest()
def lin(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def srgb(x):return np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,0)**(1/2.4)-.055)
def avg(x):return (x[::2,::2]+x[1::2,::2]+x[::2,1::2]+x[1::2,1::2])*.25
rows=[];allpass=True
for item in M['models']:
 b=(D/item['path']).read_bytes();assert sha(b)==item['sha256'];n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);bb=b[28+n:];maps=[];components=[]
 for im in g['images']:
  f=im['name']; suffix=next(x for x in ('albedo-srgb.png','normal-linear.png','orm-linear.png')if f.endswith(x));mat=f[:-(len(suffix)+1)]
  src=(P/'materials'/mat/suffix).read_bytes();assert sha(src)==source[mat][suffix]
  a=np.array(Image.open(io.BytesIO(src)),dtype=float)/255
  if suffix.startswith('albedo'):e=srgb(avg(lin(a)))
  elif suffix.startswith('normal'):
   n=a*2-1;n/=np.linalg.norm(n,axis=-1,keepdims=True);n=avg(n);e=(n/np.linalg.norm(n,axis=-1,keepdims=True)+1)*.5
  else:a[:,:,1]**=2;e=avg(a);e[:,:,1]=np.sqrt(e[:,:,1])
  v=g['bufferViews'][im['bufferView']];raw=bb[v['byteOffset']:v['byteOffset']+v['byteLength']]
  actual=np.array(Image.open(io.BytesIO(raw)));assert actual.shape==(384,384,3)
  error=int(np.max(abs(actual.astype(int)-np.round(np.clip(e,0,1)*255).astype(int))));assert error<=1
  maps.append({'material':mat,'map':suffix,'sourceSHA256':source[mat][suffix],'actualEmbeddedSHA256':sha(raw),'maxIndependentFilteringChannelError':error})
 for mesh in g['meshes']:
  for q in mesh['primitives']:
   a=g['accessors'][q['attributes']['POSITION']];v=g['bufferViews'][a['bufferView']];p=np.frombuffer(bb,dtype='<f4',count=a['count']*3,offset=v['byteOffset']).reshape(-1,3);assert len(p)%24==0
   for k in range(0,len(p),24):
    c=p[k:k+24];components.append([c.min(0),c.max(0)])
 C=np.array(components);lo=C[:,0];hi=C[:,1];n=len(C);adj=[[]for _ in range(n)]
 for i in range(n):
  for k in range(i+1,n):
   gap=np.maximum(np.maximum(lo[i]-hi[k],lo[k]-hi[i]),0);d=np.linalg.norm(gap)
   if d<=.012:adj[i].append(k);adj[k].append(i)
 seen=set();stack=[0]
 while stack:
  i=stack.pop()
  if i in seen:continue
  seen.add(i);stack.extend(adj[i])
 ok=len(seen)==n;allpass&=ok
 rows.append({'model':item['name'],'actualMaps':maps,'componentCount':n,'coarseAABBContactGraphConnected':ok,'componentCountConnected':len(seen),'note':'Coarse AABB contact is a gross-detach check, not structural engineering or proof every actual face is welded. No source placement.'})
 print(item['name'],'maps',len(maps),'gross-contact',len(seen),n)
(D/'independent-actual-material-contact-QA.json').write_text(json.dumps({'scope':'Independent original source-neutral 768→384 map filtering, embedded texture bytes, coarse generic original component adjacency. No game source geometry, no source fit.','allPassed':allpass,'models':rows},indent=2)+'\n')
if not allpass:raise SystemExit(2)
