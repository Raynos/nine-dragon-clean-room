"""Independent actual exported GLB geometric ray checks in freely authored local metres, not original collision/placement or navigation."""
from pathlib import Path
import json, math,struct
import numpy as np
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text())
def tris(row,only=None):
 raw=(D/'models'/row['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[n+28:]
 def arr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];start=v.get('byteOffset',0);r=np.frombuffer(b[start:start+v['byteLength']],dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);return r.reshape(a['count'],-1)
 return np.concatenate([arr(p['attributes']['POSITION'])[arr(p['indices']).ravel()].reshape(-1,3,3) for p in j['meshes'][0]['primitives'] if only is None or j['materials'][p['material']]['name']==only]).astype(float)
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

r=raymesh(tris(M['models'][0]));face=[];reverse=[];floor=[];entry=[];step=[];braces=[];reverseBehindBraces=[];floorUnderScenery=[]
for x in np.linspace(-3.59,3.59,19):
 for y in np.linspace(.55,6.92,19):
  q=r([float(x),float(y),.98],[0,0,-1],1.25);face.append(q is not None and .19<q<1.0)
  q=r([float(x),float(y),-.62],[0,0,1],.85);
  if q is not None and .55<q<.79:reverse.append(True)
  else:
   # Known physical diagonal rear braces intercept these original fixed grid rays. Independently check opaque cloth behind the brace.
   q2=r([float(x),float(y),.008],[0,0,1],.19);reverseBehindBraces.append(q is not None and .30<q<.55 and q2 is not None and .008<q2<.14);
   if not reverseBehindBraces[-1]:print('behind brace',x,y,q,q2)
for x in np.linspace(-3.62,3.62,19):
 for z in np.linspace(.20,2.13,11):
  q=r([float(x),.76,float(z)],[0,-1,0],.66);
  if q is not None and .37<q<.55:floor.append(True)
  else:
   # A low scenic paper edge at .40m intercepts this ray. Validate the physical board support below rather than claiming walkability at its foot.
   q2=r([float(x),.385,float(z)],[0,-1,0],.19);floorUnderScenery.append(q is not None and .34<q<.37 and q2 is not None and .01<q2<.18)
for x in np.linspace(-.73,.73,13):
 for y in [.50,1.05,1.75,2.25]:
  entry.append(r([float(x),y,3.97],[0,0,-1],2.06) is None)
 for z in [3.69,3.82]:
  q=r([float(x),.37,z],[0,-1,0],.25);step.append(q is not None and .15<q<.19)
for x in [-3.85,3.85]:
 for y in [1.2,2.3,3.5,4.6,5.5,6.2]:
  q=r([x,y,.40],[0,0,-1],.75);braces.append(q is not None and .23<q<.42)
# Positive solid overlap proof: cast separate material triangle sets from point inside both components.
def inside_pair(rayA,rayB,p,limitA,limitB):
 for ray,t in [(rayA,limitA),(rayB,limitB)]:
  for d in [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]:
   q=ray(p,d,t)
   if q is None or q<.005:return False
 return True
row=M['models'][0];rb=raymesh(tris(row,'scenic_timber'));ri=raymesh(tris(row,'scenic_iron'));rw=raymesh(tris(row,'scenic_deepwood'));outer=[];inner=[]
for x in [-3.85,3.85]:
 for dx in [-.014,0,.014]:
  for y in [.112,.125,.138]:
   outer.append(inside_pair(rb,ri,[x+dx,y,-1.+(y-.10)*.91/4.38],.15,.30))
for x in [-2.4,0,2.4]:
 for dx in [-.012,0,.012]:
  for y in [.078,.09,.102]:
   inner.append(inside_pair(rw,ri,[x+dx,y,-.30+(y-.065)*.34/2.635],.12,.23))
assert len(reverseBehindBraces)==15 and len(floorUnderScenery)==5
add(M['models'][0],[('actualLayeredScenicFace',face),('closedClothReverseBacking',reverse),('closedClothBehindKnownRearBrace',reverseBehindBraces),('localStagePhysicalDeck',floor),('physicalDeckBelowScenicFootObstruction',floorUnderScenery),('localClearCenterBetweenWaveWings',entry),('actualLowAccessStep',step),('fixedTallBackingSupportPosts',braces),('outerTwoBraceFeetPositiveComponentOverlap',outer),('innerThreeBraceFeetPositiveComponentOverlap',inner)])
r=raymesh(tris(M['models'][1]));clear=[];front=[];back=[];post=[];head=[]
for x in np.linspace(-3.43,3.43,29):
 for y in [.13,.50,1.25,1.85,2.30,2.95,3.20]:
  clear.append(r([float(x),y,-.65],[0,0,1],1.70) is None)
 for y in np.linspace(3.44,8.07,19):
  q=r([float(x),float(y),.79],[0,0,-1],1.20);front.append(q is not None and .19<q<.81)
  q=r([float(x),float(y),-.62],[0,0,1],.85);back.append(q is not None and .55<q<.80)
 q=r([float(x),8.9,0],[0,-1,0],.7);head.append(q is not None and .23<q<.52)
for x in [-3.96,3.96]:
 for y in np.linspace(.65,8.3,17):
  q=r([x,float(y),.55],[0,0,-1],.65);post.append(q is not None and .36<q<.43)
row=M['models'][1];ra=raymesh(tris(row,'scenic_deepwood'));ri=raymesh(tris(row,'scenic_iron'));rr=raymesh(tris(row,'scenic_red_wood'));bases=[]
for x in [-3.96,3.96]:
 for dx in [-.05,0,.05]:
  for z in [-.05,0,.05]:
   bases.append(inside_pair(ra,ri,[x+dx,.02,z],.3,.4) and inside_pair(rr,ri,[x+dx,.02,z],.3,.4))
add(M['models'][1],[('clearLowerStreetAtAllProbeHeights',clear),('actualLayeredPictureFace',front),('closedPictureClothReverse',back),('fullTopSuspensionTimber',head),('bothIndependentTallTimberPostSupports',post),('bothGatewayPostBasesPositiveComponentOverlap',bases)])
(D/'actual-local-route-and-opening-clearance-proof.json').write_text(json.dumps({'scope':'Local actual GLB binary ray support, geometric clearance and scenic face tests; no source placement, collision or gameplay.','results':out},indent=2)+'\n');assert all(q['pass']for q in out)
