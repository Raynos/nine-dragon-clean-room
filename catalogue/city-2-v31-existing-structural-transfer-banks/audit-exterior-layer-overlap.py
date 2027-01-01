"""Source-envelope exterior coplanar overlap diagnostic across unlike material primitives.
This checks outer x/z planes only, not internal coplanarity, GPU depth precision or all view-angle issues."""
from pathlib import Path
import sys,json,struct,numpy as np,collections
P,W=map(Path,sys.argv[1:3]);rep=json.load(open(P/'representatives.json'))
def triangles(file):
 raw=file.read_bytes();jl=struct.unpack('<I',raw[12:16])[0];g=json.loads(raw[20:20+jl]);B=raw[28+jl:]
 def get(k):
  a=g['accessors'][k];v=g['bufferViews'][a['bufferView']];n={'VEC3':3,'SCALAR':1}[a['type']]
  return np.frombuffer(B,{5125:'<u4',5126:'<f4'}[a['componentType']],a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
 return [(i,get(p['attributes']['POSITION'])[get(p['indices']).reshape(-1,3)].astype(float)) for i,p in enumerate(g['meshes'][0]['primitives'])]
def shoelace(P):
 if len(P)<3:return 0.
 return .5*np.sum(P[:,0]*np.roll(P[:,1],-1)-P[:,1]*np.roll(P[:,0],-1))
def intersection_area(A,B):
 out=A.copy()
 if shoelace(B)<0:B=B[::-1]
 for a,b in zip(B,np.roll(B,-1,axis=0)):
  if not len(out):return 0.
  v=b-a;next=[];dist=lambda p:v[0]*(p[1]-a[1])-v[1]*(p[0]-a[0])
  for p,q in zip(out,np.roll(out,-1,axis=0)):
   d=dist(p);e=dist(q)
   if d>=-1e-10:next.append(p)
   if (d>1e-10 and e<-1e-10) or (d<-1e-10 and e>1e-10):next.append(p+(q-p)*d/(d-e))
  out=np.array(next)
 return abs(shoelace(out))
def audit(file,h):
 groups=triangles(file);result={'pairs':0,'pairOverlapAreaM2':0.,'planes':{}}
 for ax in (0,2):
  uv=[i for i in (0,1,2) if i!=ax]
  for sign in(-1,1):
   Q=[]
   for mat,ts in groups:
    mask=np.all(abs(ts[:,:,ax]-sign*h[ax])<2e-6,axis=1)
    for tri in ts[mask]:
     x=tri[:,uv];Q.append((mat,x,x.min(0),x.max(0)))
   count=0;area=0.
   for i,(m,A,lo,hi) in enumerate(Q):
    for n,B,l,u in Q[i+1:]:
     if m==n or np.any(np.minimum(hi,u)-np.maximum(lo,l)<=1e-7):continue
     w=intersection_area(A,B)
     if w>1e-7:count+=1;area+=w
   result['pairs']+=count;result['pairOverlapAreaM2']+=area;result['planes'][f'{ax}:{sign}']={'differentMaterialOverlapPairs':count,'pairOverlapAreaM2':area}
 return result
rows=[]
for r in rep:
 name=r['file'];a=audit(W/name,r['half']);b=audit(P/name,r['half']);assert b['pairs']==0,(name,b)
 rows.append({'file':name,'before':a,'after':b})
out={'scope':'Independent exact source-envelope outer x/z plane triangle intersection areas between different material primitives. Pair overlap sums are not unique physical area. Revised geometry applies 6–18mm secondary-component depth priority; stock top or base never moved. Internal member overlaps, actual GPU depth and complete visual z-fighting behavior are not certified.','beforePairs':sum(r['before']['pairs'] for r in rows),'afterPairs':sum(r['after']['pairs'] for r in rows),'beforePairOverlapAreaM2':sum(r['before']['pairOverlapAreaM2'] for r in rows),'afterPairOverlapAreaM2':sum(r['after']['pairOverlapAreaM2'] for r in rows),'models':rows}
P.joinpath('exterior-layer-overlap-receipt.json').write_text(json.dumps(out,indent=2)+'\n')
print({k:v for k,v in out.items() if k!='models'})
