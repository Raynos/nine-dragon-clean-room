"""Independent actual exported GLB geometric ray checks in freely authored local metres, not original collision/placement or navigation."""
from pathlib import Path
import json, math,struct
import numpy as np
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text())
def tris(row):
 raw=(D/'models'/row['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[n+28:]
 def arr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];start=v.get('byteOffset',0);r=np.frombuffer(b[start:start+v['byteLength']],dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);return r.reshape(a['count'],-1)
 return np.concatenate([arr(p['attributes']['POSITION'])[arr(p['indices']).ravel()].reshape(-1,3,3) for p in j['meshes'][0]['primitives']]).astype(float)
def raymesh(T):
 a=T[:,0];e=T[:,1]-a;f=T[:,2]-a
 def ray(o,d,maxT=500):
  o=np.asarray(o,float);d=np.asarray(d,float);p=np.cross(d,f);det=(e*p).sum(1);mask=abs(det)>1e-9
  q=o-a;i=np.divide(1,det,out=np.zeros_like(det),where=mask);u=(q*p).sum(1)*i;v=(np.cross(q,e)*d).sum(1)*i;t=(f*np.cross(q,e)).sum(1)*i
  h=mask&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7)&(t>1e-6)&(t<maxT)
  return float(t[h].min()) if h.any() else None
 return ray

out=[]
def add(row,groups):
 print(row['file'],[(name,sum(q),len(q)) for name,q in groups],flush=True)
 out.append({'file':row['file'],'groups':{name:{'pass':sum(q),'total':len(q)} for name,q in groups},'pass':all(all(q)for _,q in groups)})
def pt(r,a,y):return [r*math.cos(a),y,r*math.sin(a)]
N=168;end=math.pi*3.50;rise=.185
r=raymesh(tris(M['models'][0]));floor=[];head=[];entry=[]
for i in range(N):
 a=(i+.51)*end/N;y=(i+1)*rise
 for rad in [6.72,7.40,8.15,8.84]:
  q=r(pt(rad,a,y+.36),[0,-1,0],.55);floor.append(q is not None and abs(q-.36)<.018)
  head.append(r(pt(rad,a,y+.034),[0,1,0],2.40) is None)
for A,y in [(-.13,0),(end+.17,N*rise)]:
 for rad in [6.72,7.45,8.23,8.85]:
  q=r(pt(rad,A,y+.48),[0,-1,0],.7);entry.append(q is not None and abs(q-.48)<.022)
add(M['models'][0],[('treadSupport',floor),('treadHeadroom',head),('endLandingSupport',entry)])
r=raymesh(tris(M['models'][1]));deck=[];portal=[];shutter=[];walk=[]
for x in np.linspace(-12,12,26):
 for z in np.linspace(-10.1,10.1,13):
  q=r([float(x),.70,float(z)],[0,-1,0]);deck.append(q is not None and 0.44<q<.72)
for c in [-7.7,0,7.7]:
 for e in [-1,1]:
  for x in [c-1.25,c-.45,c+.45,c+1.25]:
   for y in [1.05,1.85,2.85]:
    q=r([x,y,e*9.0],[0,0,e],4.0);portal.append(q is not None and 2.63<q<3.65)
   # Above threshold is genuine closed mass.
   q=r([x,4.4,e*9],[0,0,e],4);shutter.append(q is not None and 1.75<q<2.55)
for x in [-5.0,-3.0,3.0,5.0,10.1]:
 for z in np.linspace(-10,10,13):
  walk.append(r([x,.25,float(z)],[0,1,0],2.4) is None)
add(M['models'][1],[('deckSupport',deck),('recessedTrackCurtains',portal),('closedLintelMass',shutter),('yardHeadroom',walk)])
r=raymesh(tris(M['models'][2]));floor=[];head=[];fan=[];returns=[];arm=[];armhead=[];inner=[];N=12;arc=math.pi*1.02
for i in range(N):
 a=i*arc/N;b=(i+1)*arc/N
 for t in [.12,.28,.50,.72,.88]:
  a0=a+(b-a)*t
  for rad in ([23.1,24.0] if i not in {3,8} else [26.12,26.54]):
   q=r(pt(rad,a0,.65),[0,-1,0],.80);floor.append(q is not None and abs(q-.65)<.025);head.append(r(pt(rad,a0,.035),[0,1,0],2.4) is None)
 if i in {3,8}:
  ma=(a+b)/2
  for t in [-.105,-.085,.085,.105]:
   for rad in [22.42,23.15,24.15,24.95,25.75,26.55]:
    q=r(pt(rad,ma+t,.65),[0,-1,0],.8);arm.append(q is not None and abs(q-.65)<.025)
    armhead.append(r(pt(rad,ma+t,.035),[0,1,0],2.4) is None)
  for t in [-.052,-.026,0,.026,.052]:
   q=r(pt(26.1,ma+t,.52),[-math.cos(ma+t),0,-math.sin(ma+t)],2.5);inner.append(q is not None and .85<q<1.08)
  for side,sign in [(a,1),(b,-1)]:
   for rad in [25.2,25.8,26.4]:
    q=r(pt(rad,side+sign*.025,.52),[sign*math.sin(side),0,-sign*math.cos(side)],1.8);returns.append(q is not None and .30<q<1.10)
  for t in [-.025,0,.025]:
   q=r(pt(27.5,ma+t,1.55),[-math.cos(ma+t),0,-math.sin(ma+t)],5.5);fan.append(q is not None and 1.6<q<3.1)
add(M['models'][2],[('continuousWalkAndDetourSupport',floor),('clearWalkAndDetourHeadroom',head),('opaqueFanHousing',fan),('detourSideArmSupport',arm),('detourSideArmHeadroom',armhead),('detourInnerGuardRails',inner),('detourOuterReturnGuardRails',returns)])
(D/'actual-local-route-and-opening-clearance-proof.json').write_text(json.dumps({'scope':'Actual exported binary geometric clearance and support probes in independent local metres only; not navigation or source fit.','results':out},indent=2)+'\n')
assert all(q['pass']for q in out)
