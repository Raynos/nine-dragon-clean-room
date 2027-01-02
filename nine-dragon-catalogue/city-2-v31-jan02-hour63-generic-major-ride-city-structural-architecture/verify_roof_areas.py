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
# Independent actual upward triangles by material and exact local plane; projected footprint area is not estimated from rendered pixels.
def plane(T,N,mat,y,expected,void=None):
 cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);sel=(N==mat)&(cross[:,1]>1e-8)&(np.max(np.abs(T[:,:,1]-y),axis=1)<2e-5);q=T[sel];area=float(cross[sel,1].sum()/2);dev=float(np.max(np.abs(q[:,:,1]-y))) if len(q) else None;intrude=0
 if void:
  a,b,c,d=void;lo=q.min(1);hi=q.max(1);intrude=int(np.sum((hi[:,0]>a+1e-4)&(lo[:,0]<b-1e-4)&(hi[:,2]>c+1e-4)&(lo[:,2]<d-1e-4)))
 return {'material':mat,'planeY':y,'actualUpwardTriangles':len(q),'actualProjectedArea':area,'expectedIndependentLocalFootprintArea':float(expected),'maxActualPlaneYDeviation':dev,'plannedVoidIntrusionTriangleCount':intrude,'pass':bool(len(q)>0 and abs(area-expected)<max(.0004,expected*2e-6) and intrude==0)}
records=[]
for i,row in enumerate(M['models']):
 T,N,_=parse(row);Q=[]
 if i==0:Q.append(plane(T,N,'pier_roof_slate',17.41,34.3*15.9))
 if i==1:
  C=np.array([[-19,-3.5],[-6,-3.5],[6,1.3],[19,1.3]],float);N2=[]
  for k in range(len(C)):
   d=C[min(k+1,len(C)-1)]-C[max(k-1,0)];d=d/np.linalg.norm(d);N2.append([-d[1],d[0]])
  N2=np.array(N2);L=C+N2*3.25/2;R=C-N2*3.25/2;area=0.
  for k in range(len(C)-1):
   p=np.array([L[k],L[k+1],R[k+1],R[k]]);area+=abs(float(np.sum(p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1))*.5))
  Q.append(plane(T,N,'walk_deck_slate',8.7,area))
 if i==2:
  for w,d,H in [(8.7,8.5,29.5),(9.0,7.1,37.2)]:Q.append(plane(T,N,'shaft_roof',H+.25,(w+.2)*(d+.2)));Q.append(plane(T,N,'shaft_bronze',H+1.82,2.56*2.54))
 if i==3:
  for H in [24.2,28.2]:Q.append(plane(T,N,'edge_roof',H+.25,34.2*8.0))
  Q.append(plane(T,N,'edge_roof',20.42,34.28*8.96))
 if i==4:
  Q.append(plane(T,N,'market_ring_stone',10.45,2*34*8.5+2*8.5*15,(-8.5,8.5,-7.5,7.5)));Q.append(plane(T,N,'market_ring_stone',.53,18*16.2));
  cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);sel=np.isin(N,['market_ring_red','market_ring_gold','market_ring_teal'])&(cross[:,1]>1e-8);q=T[sel];area=float(cross[sel,1].sum()/2);expected=6*8.7*3.3+4*3.3*6.14;Q.append({'material':'three actual curved opaque canvas roof materials','actualUpwardTriangles':len(q),'actualProjectedArea':area,'expectedIndependentLocalFootprintArea':expected,'pass':bool(len(q)>0 and abs(area-expected)<expected*2e-6)})
 records.append({'file':row['file'],'sha256':row['sha256'],'actualIndependentPlaneOrRoofFootprintTests':Q});print(row['file'],[(q['actualProjectedArea'],q['expectedIndependentLocalFootprintArea'],q['pass'])for q in Q],flush=True)
X={'scope':'Independent actual exported upward roof/deck triangle projected area and coplanar height checks, plus central opening exclusion. All local static visual geometry, no source/collision certification.','tests':sum(len(q['actualIndependentPlaneOrRoofFootprintTests'])for q in records),'failureCount':sum(not t['pass']for q in records for t in q['actualIndependentPlaneOrRoofFootprintTests']),'models':records};(D/'roof-plane-and-footprint-validation.json').write_text(json.dumps(X,indent=2)+'\n');print('PASS'if X['failureCount']==0 else 'HOLD',X['failureCount']);assert X['failureCount']==0
