"""Actual local independent triangle aperture recess checks, no source/route installation."""
from pathlib import Path
import json,struct,hashlib,numpy as np,math
D=Path(__file__).parent;M=json.load(open(D/'manifest.json'));row=M['models'][0]
raw=(D/'models'/row['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==row['sha256'];n=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+n]);b=raw[n+28:]
def acc(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k=v.get('byteOffset',0);return np.frombuffer(b[k:k+v['byteLength']],dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]).reshape(a['count'],-1)
T=np.concatenate([acc(p['attributes']['POSITION'])[acc(p['indices']).reshape(-1,3)]for p in d['meshes'][0]['primitives']]).astype(float)
def intersect(A,u,y):
 q=A[:,:,:2];v=q[:,1]-q[:,0];w=q[:,2]-q[:,0];x=np.array([u,y])-q[:,0];den=v[:,0]*w[:,1]-v[:,1]*w[:,0];g=abs(den)>1e-10;v=v[g];w=w[g];x=x[g];den=den[g];a=(x[:,0]*w[:,1]-x[:,1]*w[:,0])/den;bb=(v[:,0]*x[:,1]-v[:,1]*x[:,0])/den;ok=(a>=-1e-8)&(bb>=-1e-8)&(a+bb<=1+1e-8);z=A[g][ok,:,2];return z[:,0]*(1-a[ok]-bb[ok])+z[:,1]*a[ok]+z[:,2]*bb[ok]

aisles=[-5.4,-1.8,1.8,5.4];aisle=cross=entry=bed=back=roof=wash=0
# actual model interior clear routes and source-neutral dimensions
for c in aisles:
 for x in np.linspace(c-.68,c+.68,7):
  for y in np.linspace(.22,3.42,13):
   rr=intersect(T,float(x),float(y));assert not np.any((rr>-5.22)&(rr<5.22)),(x,y,rr);aisle+=1
Q=T[:,:,[2,1,0]]
for z in [-6.55,-6.05,6.05,6.55]:
 for y in np.linspace(.26,3.55,13):
  rr=intersect(Q,z,float(y));assert not np.any((rr>-7.4)&(rr<7.4)),(z,y,rr);cross+=1
for x in np.linspace(1.8-.62,1.8+.62,7):
 for y in np.linspace(.25,2.18,11):
  rr=intersect(T,float(x),float(y)); assert not np.any((rr>-11.25)&(rr<-5.4)),(x,y,rr);entry+=1
for i,c in enumerate(aisles):
 for side in [-1,1]:
  edge=c+side*.98;rear=edge+side*.77
  for k in range(5):
   a=-5.25+k*2.1
   for tier,y in enumerate([.24,1.24,2.24]):
    # actual horizontal hit at bed mattress top and bed-cover interval, not arbitrary shell
    xx=edge+side*.36
    for zz in [a+.31,a+1.15]:
     rr=intersect(T[:,:,[0,2,1]],xx,zz);assert np.any(abs(rr-(y+.12))<.0004),(c,k,tier,xx,zz,rr);bed+=1
    rr=intersect(Q,a+.78,y+.47);near=(rr-rear)*side;assert np.any((near>=-.076)&(near<=.005)),(c,k,tier,rr);back+=1
# actual main roof covers all and washroom roof separate.
for x in np.linspace(-7.4,7.4,11):
 for z in np.linspace(-6.9,6.9,11):
  rr=intersect(T[:,:,[0,2,1]],float(x),float(z));assert np.any(abs(rr-5.60)<.0003) and np.any(abs(rr-5.84)<.0003);roof+=1
for x in np.linspace(1.8-2.78,1.8+2.78,9):
 for z in np.linspace(7.4,11.28,7):
  rr=intersect(T[:,:,[0,2,1]],float(x),float(z));assert np.any(abs(rr-.075)<.0003) and np.any(abs(rr-3.8)<.0003),(x,z,rr);wash+=1
out={'scope':'Actual binary fixed interior static scenic hall. Actual four clear aisles, rear and front cross routes, open entry, 120 individual bed recesses/physical support, complete main and wash suite roofs. No source fit or gameplay.','file':row['file'],'sha256':row['sha256'],'openAisleRays':aisle,'clearCrossHallRays':cross,'openEntryRays':entry,'actualBunkBedSurfaceRays':bed,'closedIndividualBunkBackRays':back,'actualRoofRays':roof,'washSuiteFloorRoofRays':wash,'totalActualRayCount':aisle+cross+entry+bed+back+roof+wash};(D/'actual-generic-route-validation.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
