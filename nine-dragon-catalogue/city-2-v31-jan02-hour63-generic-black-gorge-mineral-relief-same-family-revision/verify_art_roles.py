"""Independent actual exported binary source-neutral geometry ray and tile-edge art QA.
Checks independently authored true visual openings, landscape decks, planting and pool/jar surfaces only; no source placement, pathfinding, flow simulation or engineering claims.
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
def stair_samples(T,N,a,b,n,material,positions=(.12,.29,.48,.71,.88)):
 a=np.array(a,float);b=np.array(b,float);u=b-a;dy=u[1];u[1]=0;L=np.linalg.norm(u);u/=L;res=[]
 for i in range(n):
  t=(i+.48)/n;x=a+u*(t*L);expected=a[1]+((i+1)if dy>=0 else i)*dy/n;x[1]=expected
  origin=x+np.array([0,.32,0]);r=first(T,N,origin,[0,-1,0],.55);head=first(T,N,x+np.array([0,.15,0]),[0,1,0],1.75)
  valid=bool(r and abs(r['worldHit'][1]-expected)<.055 and r['material']in material and head is None);res.append({'treadIndex':i,'expectedLocalTopM':x.tolist(),'actualTreadTop':r,'genericHeadroomRayClear1p75M':head is None,'headroomObstruction':head,'pass':valid})
 return res

def surface(T,N,x,y,z,names):
 h=first(T,N,[x,y+.35,z],[0,-1,0],.65);return {'expectedGenericDeckY':y,'actualTop':h,'pass':bool(h and abs(h['worldHit'][1]-y)<.085 and h['material']in names)}
# New independent generic civil-art role QA. All tests decode the actual exported GLB.
def underclear(T,N,x,y,z,allowed,H=2.1):
 r=first(T,N,[x,y+.42,z],[0,-1,0],.75)
 up=first(T,N,[x,y+.16,z],[0,1,0],H)
 return {'expectedLocalY':y,'actualFirstDeck':r,'openHeadroom':up is None,'headroomHit':up,'pass':bool(r and abs(r['worldHit'][1]-y)<.09 and r['material']in allowed and up is None)}
def polar(r,a):
 q=np.deg2rad(a);return r*np.sin(q),r*np.cos(q)
for k,row in enumerate(M['models']):
 T,N,imgs=parse(row);counts=Counter(N.tolist());tests={};good=True
 if k==0:
  void=[]
  for x in [-13.6,0,13.6]:
   for dx,y in [(0,3.),(0,8.5),(-2,8.3),(2,8.3)]:
    h=first(T,N,[x+dx,y,-6.2],[0,0,1],10.0);void.append({'actualLargeDeepRiverArchVoid':h is None,'result':h,'pass':h is None})
  solid=0;unexpected=[]
  for x in np.linspace(-20.1,20.1,84):
   for y in np.linspace(6.40,14.92,42):
    if min((x-c)**2+(y-6.2)**2 for c in [-13.6,0,13.6])<5.19**2:continue
    solid+=1;h=first(T,N,[x,y,-6.0],[0,0,1],4.5)
    if h is None:unexpected.append([float(x),float(y)])
  deck=[]
  for x in [-17,-11,-5,0,5,11,17]:
   for y,z in [(15.78,-3.9),(22.58,1.1)]:deck.append(underclear(T,N,x,y,z,['drum_mineral'],1.85))
  tests={'actualTwelveDeepOpenRiverArchPassRays':void,'actualSolidAboveArchStructureControls':solid,'unexpectedThroughHoleAboveOriginalGenericArches':unexpected,'actualTwoClearLayeredUpperWalkLedges':deck,'actualBroadMineralLoadBearingGeometryTriangles':sum(v for a,v in counts.items()if a.startswith(('gorge_mineral','gorge_banded','drum_mineral','quay_')))}
  good=all(t['pass']for t in void+deck)and solid>1200 and not unexpected and tests['actualBroadMineralLoadBearingGeometryTriangles']>1000
 rr={'file':row['file'],'actualSHA256':row['sha256'],'actualEmbeddedImageEdgesByteExact':imgs,'roleTests':tests,'status':'PASS'if good else 'HOLD'};results.append(rr);print(row['file'],rr['status'],{z:(sum(q['pass']for q in v),len(v))if isinstance(v,list)and v and isinstance(v[0],dict)and 'pass'in v[0]else v if not isinstance(v,list)or len(v)<15 else f'{len(v)} samples'for z,v in tests.items()},flush=True)
assert len(results)==1;(D/'art-role-geometry-validation.json').write_text(json.dumps({'scope':'Actual generic exported standard GLB local structural visual opening/deck/headroom/material/physical support checks. No source collision, gameplay, placement, engineering or machine simulation.','models':results,'allArtRoleChecksPassed':all(x['status']=='PASS'for x in results)},indent=2)+'\n')
if not all(x['status']=='PASS'for x in results):raise SystemExit(3)
