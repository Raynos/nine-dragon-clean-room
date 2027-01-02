"""Independent actual embedded GLB local geometry, common bearing datum, open civic route and role checks."""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np,math
from PIL import Image
D=Path(__file__).resolve().parent;M=json.load(open(D/'manifest.json'));results=[];HASH=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=D/'models'/row['file'];b=p.read_bytes();assert HASH(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
 def access(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];typ={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.frombuffer(raw,typ,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
 for prim in j['meshes'][0]['primitives']:
  a=access(prim['attributes']['POSITION']);ix=access(prim['indices']).reshape(-1,3);q=a[ix].astype(float);tri.extend(q);names.extend([j['materials'][prim['material']]['name']]*len(q))
 for im in j['images']:
  v=j['bufferViews'][im['bufferView']];a=v.get('byteOffset',0);rgb=np.array(Image.open(io.BytesIO(raw[a:a+v['byteLength']])).convert('RGB'));assert rgb.shape==(128,128,3) and np.array_equal(rgb[0],rgb[-1]) and np.array_equal(rgb[:,0],rgb[:,-1])
 return np.array(tri),np.array(names),len(j['images'])

def signed(p):
 p=np.asarray(p);q=np.roll(p,-1,axis=0);return .5*float(np.sum(p[:,0]*q[:,1]-p[:,1]*q[:,0]))
def cross(a,b):return float(a[0]*b[1]-a[1]*b[0])
def clip(poly,tri):
 p=np.asarray(poly,float);tri=np.asarray(tri,float)
 if signed(tri)<0:tri=tri[::-1]
 for a,b in zip(tri,np.roll(tri,-1,axis=0)):
  if len(p)==0:return p
  out=[]
  for x,y in zip(p,np.roll(p,-1,axis=0)):
   u=cross(b-a,x-a);v=cross(b-a,y-a);ix=u>=-1e-11;iy=v>=-1e-11
   if ix:out.append(x)
   if ix!=iy:out.append(x+(y-x)*(u/(u-v)))
  p=np.asarray(out,float)
 return p
summary=[]
for row in M['models']:
 T,N,_=parse(row);mats=[['helix_floor'],['practice_floor','practice_cream','practice_marker'],['court_base','court_sill'],['cut_floor','cut_bronze']][M['models'].index(row)];cross3=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);sel=(cross3[:,1]>1e-8)&np.isin(N,mats)&(np.ptp(T[:,:,1],axis=1)<2e-6)
 
 if row==M['models'][1]:sel &= (np.abs(T[:,0,1])<2e-5)|(np.abs(T[:,0,1]-.006)<2e-5)
 q=T[sel];n=N[sel];xy=q[:,:,[0,2]];m=q[:,0,1];pairs=0;over=[]
 for i in range(len(q)):
  for j in np.flatnonzero((np.arange(len(q))>i)&(np.abs(m-m[i])<2e-5)):
   a=xy[i];b=xy[j]
   if np.any(np.minimum(a.max(0),b.max(0))-np.maximum(a.min(0),b.min(0))<=1e-8):continue
   pairs+=1;c=clip(a,b);ar=abs(signed(c)) if len(c)>=3 else 0
   if ar>2e-6:over.append({'triangles':[int(i),int(j)],'materials':[str(n[i]),str(n[j])],'y':float(m[i]),'positiveIntersectionArea':ar})
 summary.append({'file':row['file'],'actualHorizontalSurfaceTriangles':len(q),'actualCandidatePairIntersections':pairs,'positiveAreaCoplanarOverlapCount':len(over),'failures':over})
R={'scope':'Actual local top walk/landing surface horizontal triangle pair clipping. Distinct from approximate projected bounding boxes, rejects any positive coplanar overlap >2mm2.','models':summary,'failureCount':sum(r['positiveAreaCoplanarOverlapCount']for r in summary)}
(D/'actual-route-plane-overlap-validation.json').write_text(json.dumps(R,indent=2)+'\n');print(R,flush=True);assert R['failureCount']==0
