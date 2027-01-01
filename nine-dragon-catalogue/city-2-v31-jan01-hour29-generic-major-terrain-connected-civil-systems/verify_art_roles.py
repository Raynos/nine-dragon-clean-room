"""Independent actual exported binary source-neutral geometry ray and tile-edge art QA.
Checks designed visual openings and channel tops only; no source placement, pathfinding or engineering claims.
"""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np
from PIL import Image
D=Path(__file__).resolve().parent;M=json.load(open(D/'manifest.json'));results=[];H=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=D/'models'/row['file'];b=p.read_bytes();assert H(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
 def access(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];typ={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.frombuffer(raw,typ,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
 for prim in j['meshes'][0]['primitives']:
  a=access(prim['attributes']['POSITION']);ix=access(prim['indices']).reshape(-1,3);q=a[ix].astype(float);tri.extend(q);names.extend([j['materials'][prim['material']]['name']]*len(q))
 for im in j['images']:
  v=j['bufferViews'][im['bufferView']];a=v.get('byteOffset',0);rgb=np.array(Image.open(io.BytesIO(raw[a:a+v['byteLength']])).convert('RGB'));assert rgb.shape==(128,128,3) and np.array_equal(rgb[0],rgb[-1]) and np.array_equal(rgb[:,0],rgb[:,-1]),'actual embedded texture edge byte mismatch'
 return np.array(tri),np.array(names),len(j['images'])
def first(T,N,o,d,maxdist=100):
 o=np.asarray(o,float);d=np.asarray(d,float);d/=np.linalg.norm(d);a=T[:,0];e1=T[:,1]-a;e2=T[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz);s=o-a;u=np.einsum('ij,ij->i',s,h)*iv;q=np.cross(s,e1);v=np.einsum('ij,j->i',q,d)*iv;t=np.einsum('ij,ij->i',e2,q)*iv;ok=nz&(u>-1e-8)&(v>-1e-8)&(u+v<1+1e-8)&(t>1e-6)&(t<maxdist);ix=np.flatnonzero(ok)
 if not len(ix):return None
 i=ix[np.argmin(t[ix])];return {'material':str(N[i]),'distance':float(t[i]),'worldHit':(o+t[i]*d).tolist()}
def grid_open(T,N,x0,x1,y0,y1,samples=(19,13)):
 z=[first(T,N,[x,y,-10],[0,0,1],20) is None for x in np.linspace(x0,x1,samples[0])for y in np.linspace(y0,y1,samples[1])];return sum(z)/len(z)
for k,row in enumerate(M['models']):
 T,N,imgs=parse(row);tests={};good=True
 if k==0:
  xs=[-9.6,0,9.6];openarches=[first(T,N,[x,6.4,-9],[0,0,1],18)is None for x in xs];hits=[first(T,N,[x,18.,0],[0,-1,0],10)for x in [-13.,0.,12.9]];tests={'threeTrueOpenArchCenterRays':openarches,'openTopWaterFirstHits':hits};good=all(openarches) and all(x and x['material']=='channel_water'for x in hits)
 elif k==1:
  openfrac=grid_open(T,N,-12.6,12.6,1.8,11.3);hits=[first(T,N,[x,17.,0],[0,-1,0],10)for x in [-11.,0.,11.]];tests={'frontOpenTrestleRayFraction':openfrac,'openTopWaterFirstHits':hits};good=openfrac>.44 and all(x and x['material']=='channel_water'for x in hits)
 elif k==2:
  openfrac=grid_open(T,N,-11.5,11.5,6.5,9.2);hits=[first(T,N,[x,16.,z],[0,-1,0],10)for x,z in [(-9.,-.96),(0,.75),(9.,-.96)]];tests={'frontOpenTrussRayFraction':openfrac,'upperPipeFirstHits':hits};good=openfrac>.25 and all(x and x['material']in ('painted_iron_teal','painted_iron_blue','blackened_iron','rusted_iron','warm_bolts')for x in hits)
 elif k==3:
  hits=[first(T,N,[x,10.,z],[0,-1,0],10)for x,z in [(-3.,-3.),(3.,-3.),(-3.,3.),(3.,3.)]];notwater=~np.isin(N,['basin_water','sediment_water']);weir=[first(T[notwater],N[notwater],[x,4.99,-.90],[0,0,1],1.65) for x in [-8.1,0.,8.1]];tests={'twoOpenWaterBasinFirstHits':hits,'threeOpenWeirCenterRaysAtWaterline':[x is None for x in weir],'weirObstructions':weir};good=all(x and x['material']in ('basin_water','sediment_water')for x in hits) and all(x is None for x in weir)
 elif k==4:
  hits=[first(T,N,[x,14.,0],[0,-1,0],10)for x in [-12.,.10,12.]];openfrac=grid_open(T,N,-12.8,12.8,1.8,7.4);tests={'emptyRefractoryTopBedFirstHits':hits,'openSupportingSpanRayFraction':openfrac};good=openfrac>.55 and all(x and x['material']in ('refractory_ochre','refractory_dark','charred_brick')for x in hits)
 r={'file':row['file'],'actualSHA256':row['sha256'],'actualEmbeddedImageEdgesByteExact':imgs,'roleTests':tests,'status':'PASS'if good else 'HOLD'};results.append(r);print(row['file'],r['status'],tests,flush=True)
assert len(results)==5;(D/'art-role-geometry-validation.json').write_text(json.dumps({'scope':'Independent standard generic art actual binary ray intersection visual-role checks (not engineering/route/source fit); actual decoded embedded material tile-edge byte parity.','models':results,'allArtRoleChecksPassed':all(x['status']=='PASS'for x in results)},indent=2)+'\n')
if not all(x['status']=='PASS'for x in results):raise SystemExit(3)
