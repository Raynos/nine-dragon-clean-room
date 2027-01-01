"""Independent actual embedded GLB local geometry, common bearing datum, open civic route and role checks."""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np,math
from PIL import Image
D=Path(__file__).resolve().parent;M=json.load(open(D/'manifest.json'));results=[];H=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=D/'models'/row['file'];b=p.read_bytes();assert H(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
 def access(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];typ={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.frombuffer(raw,typ,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
 for prim in j['meshes'][0]['primitives']:
  a=access(prim['attributes']['POSITION']);ix=access(prim['indices']).reshape(-1,3);q=a[ix].astype(float);tri.extend(q);names.extend([j['materials'][prim['material']]['name']]*len(q))
 for im in j['images']:
  v=j['bufferViews'][im['bufferView']];a=v.get('byteOffset',0);rgb=np.array(Image.open(io.BytesIO(raw[a:a+v['byteLength']])).convert('RGB'));assert rgb.shape==(128,128,3) and np.array_equal(rgb[0],rgb[-1]) and np.array_equal(rgb[:,0],rgb[:,-1])
 return np.array(tri),np.array(names),len(j['images'])
def first(T,N,o,d,maxdist=100):
 o=np.asarray(o,float);d=np.asarray(d,float);d/=np.linalg.norm(d);a=T[:,0];e1=T[:,1]-a;e2=T[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz);s=o-a;u=np.einsum('ij,ij->i',s,h)*iv;q=np.cross(s,e1);v=np.einsum('ij,j->i',q,d)*iv;t=np.einsum('ij,ij->i',e2,q)*iv;ok=nz&(u>-1e-8)&(v>-1e-8)&(u+v<1+1e-8)&(t>1e-6)&(t<maxdist);ix=np.flatnonzero(ok)
 if not len(ix):return None
 i=ix[np.argmin(t[ix])];return {'material':str(N[i]),'distance':float(t[i]),'worldHit':(o+t[i]*d).tolist()}
def surface(T,N,x,y,z,names,tol=.035):
 h=first(T,N,[x,y+.3,z],[0,-1,0],.65);return {'role':'actual deck/wet surface','expectedXYZ':[x,y,z],'actual':h,'pass':bool(h and abs(h['worldHit'][1]-y)<=tol and h['material']in names)}
def clear(T,N,o,d,dist,role='clear local visual route'):
 h=first(T,N,o,d,dist);return {'role':role,'origin':o,'actual':h,'pass':h is None}
def hit(T,N,o,d,dist,names,role):
 h=first(T,N,o,d,dist);return {'role':role,'origin':o,'actual':h,'pass':bool(h and h['material']in names)}
def bearing(T,N,x,z,datum=-.30):
 h=first(T,N,[x,datum-.1,z],[0,1,0],1.1);return {'role':'actual common ground contact','expectedXZ':[x,z],'actual':h,'pass':bool(h and abs(h['worldHit'][1]-datum)<=.01)}
def polar(r,t):return r*math.cos(t),r*math.sin(t)
def stair_checks(T,N,a,b,n,materials):
 a=np.array(a,float);b=np.array(b,float);d=b-a;dy=d[1];d[1]=0;L=np.linalg.norm(d);d/=L;rr=[]
 for i in range(n):
  p=a+d*((i+.48)*L/n);y=a[1]+(i+1)*dy/n;p[1]=y
  rr.append(surface(T,N,p[0],y,p[2],materials));rr.append(clear(T,N,(p+[0,.15,0]).tolist(),[0,1,0],1.65,'actual stair headroom'))
 return rr
def attach(T,N,p,ma,span=.10):
 # Actual interior cross-section ray witness exists in both joined materials. Used for physical static contact evidence.
 hits=[]
 for m in ma:
  sel=N==m;t=T[sel];n=N[sel];h=first(t,n,(np.asarray(p)-[span,0,0]).tolist(),[1,0,0],span*2)
  if not h:h=first(t,n,(np.asarray(p)-[0,span,0]).tolist(),[0,1,0],span*2)
  if not h:h=first(t,n,(np.asarray(p)-[0,0,span]).tolist(),[0,0,1],span*2)
  hits.append(h)
 return {'role':'actual joined architectural contact neighborhood','point':p,'materials':ma,'actual':hits,'pass':all(h is not None for h in hits)}
def closed_components(T,N,mat):
 Q=T[N==mat];n=len(Q);parent=list(range(n));seen={}
 def root(a):
  while parent[a]!=a:
   parent[a]=parent[parent[a]];a=parent[a]
  return a
 for i,tri in enumerate(np.rint(Q*1e6).astype('i8')):
  for v in tri:
   key=tuple(v.tolist());j=seen.get(key)
   if j is None:seen[key]=i
   else:
    a=root(i);b=root(j)
    if a!=b:parent[a]=b
 bins={}
 for i in range(n):bins.setdefault(root(i),[]).append(i)
 return [(Q[ix],Q[ix].min((0,1)),Q[ix].max((0,1)))for ix in bins.values()]
def hit_inside_components(bank,p):
 p=np.asarray(p,float);passed=[]
 for q,lo,hi in bank:
  if np.any(p<=lo+1e-6) or np.any(p>=hi-1e-6):continue
  a=q[:,0];e1=q[:,1]-a;e2=q[:,2]-a;ss=p-a;votes=[]
  for d in [[.998,.063,.028],[-.316,.827,.464],[.172,-.312,.935]]:
   d=np.asarray(d,float);d/=np.linalg.norm(d);h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);nz=np.abs(det)>1e-10;iv=np.divide(1,det,out=np.zeros_like(det),where=nz)
   u=np.einsum('ij,ij->i',ss,h)*iv;v=np.cross(ss,e1);w=v@d*iv;t=np.einsum('ij,ij->i',e2,v)*iv
   values=np.sort(t[nz&(u>=-1e-8)&(w>=-1e-8)&(u+w<=1+1e-8)&(t>1e-6)])
   count=int(len(values)>0)+int(np.count_nonzero(np.diff(values)>1e-6));votes.append(count%2==1)
  if all(votes):passed.append({'bounds':[lo.tolist(),hi.tolist()],'componentTriangles':len(q),'insideAllThreeActualRays':True})
 return passed
results=[]
for k,r in enumerate(M['models']):
 T,N,imgs=parse(r);cnt=Counter(N.tolist());checks=[];ground=[]
 datum=float(T[:,:,1].min())
 raw=(D/'models'/r['file']).read_bytes();n=struct.unpack_from('<I',raw,12)[0];J=json.loads(raw[20:20+n]);em=[x for x in J['materials']if 'emissiveFactor'in x]
 expected=[set(),set(),set(),{'screen_blind_teal','screen_golden_paper','screen_ivory_ribbon','screen_indigo_pigment','screen_red_pigment'},{'lantern_madder_body','lantern_bright_cinnabar'}][k]
 assert {x['name']for x in em}==expected
 for x in em:assert 0<=min(x['emissiveFactor'])<=max(x['emissiveFactor'])<=.50 and x['emissiveTexture']['index']==x['pbrMetallicRoughness']['baseColorTexture']['index']
 if k==0:
  for x in [-16,-10,-4,4,10,16]:
   for z in [-8.5,-3.45,3.45,8.5]:ground.append(bearing(T,N,x,z))
  for y in [1.10,2.10,3.30]:checks.append(clear(T,N,[-16.6,y,0],[1,0,0],33.2,'actual uninterrupted white curtain courtyard main public aisle'))
  for x in [-8.25,0,8.25]:
   for y in [1.10,2.1]:checks.append(clear(T,N,[x,y,-5.3],[0,0,1],11.2,'actual independent drying row cross-passage clear'))
  spans=[(-15.65,-9.1),(-7.4,-.85),(.85,7.4),(9.1,15.65)]
  for side in [-1,1]:
   z=side*3.10
   for i,(a,b) in enumerate(spans):
    for j in range(4):
     cx=a+(j+.5)*(b-a)/4;top=5.64+.06*(j%2);phase=i*.9+j*.7;bot=1.43+.18*((i+j)%3)
     for ii in [6,15]:
      t=.40;xx=cx-.67+(ii+.5)*1.34/22+.043*math.sin(phase+ii*.31+t*5)*t
      zz=z+.06*math.sin(phase+ii*.6+t*4)*t;mY=top+(bot+.20*math.sin(ii*1.17+phase)+.085*math.cos(ii*2.13)-top)*t
      checks.append(hit(T,N,[xx,mY,zz+.12],[0,0,-1],.25,['noodle_ivory','noodle_rich_cream','noodle_warm_cream'],'actual hanging folded creamy strand body'))
     for dx in [-.60,.60]:checks.append(hit(T,N,[cx+dx,6.26,z],[0,-1,0],.85,['trestle_darkwood','quay_rope','food_pale_countertop'],'actual mounting support above suspended dry noodle bundles'))
   for a,b in spans:checks.append(hit(T,N,[(a+b)*.5,6.80,z],[0,-1,0],.80,['market_roof_jade','market_roof_red'],'actual long drying bay overhead shelter'))
  for x in [-10,0,10]:
   checks.append(clear(T,N,[x,1.20,-5.5],[0,0,-1],2.2,'actual large open merchant yard rear room approach'))
  threshold=sum(cnt[z]for z in ['noodle_ivory','noodle_rich_cream','noodle_warm_cream'])>28500
 elif k==1:
  for x in [-17.55,-12,-4,4,12,16]:
   for z in [-6.5,0,5.95]:ground.append(bearing(T,N,x,z))
  for z in [-5.8,-4.6,-3.7]:
   for y in [6.2,7.0]:checks.append(clear(T,N,[-16.0,y,z],[1,0,0],32.0,'actual clear public terrace longitudinal corridor'))
   for x in [-13,-5,0,5,13]:checks.append(surface(T,N,x,5.10,z,['monument_cream_stone']))
  for x in [-8.2,0,8.2]:
   checks.append(clear(T,N,[x,1.45,-5.7],[0,0,1],9.8,'actual ground-level void between occupied underbody wings'))
  for i,x in enumerate([-13.5,-8.1,-2.7,2.7,8.1,13.5]):
   for z in [-.2,2.0,4.35]:
    checks.append(surface(T,N,x,5.96,z,['trestle_wood']))
    for s in [-1,1]:checks.append(surface(T,N,x+s*.98,5.58,z,['wood_pale_worn']))
   for z in [-1.65,2.0,5.60]:checks.append(hit(T,N,[x+.42,9.25,z],[0,-1,0],1.4,['market_roof_red','market_roof_jade','quay_indigo_roof','trestle_darkwood'],'actual long terrace dining canopy'))
  checks+=stair_checks(T,N,[-17.55,.12,6.9],[-17.55,5.10,-6.35],28,['slate_tread','pale_stair_nosing'])
  for x in [-17.70,-16.50,-16.0]:checks.append(surface(T,N,x,5.10,-6.93,['warm_street_stone','monument_cream_stone']))
  for x in [-12.3,-4.1,4.1,12.3]:
   for y in [1.35,3.78]:checks.append(hit(T,N,[x-.44,y,2.92],[0,0,-1],1.0,['market_dark_recess','cliff_window_frame','market_shutter_teal','market_shutter_sienna'],'actual lower recessed occupied window'))
  threshold=cnt['trestle_wood']>=400 and cnt['monument_cream_stone']>180
 elif k==2:
  for x in [-17.5,-11,-5,0,5,11,17.5]:
   for z in [-7.4,.0,7.8]:ground.append(bearing(T,N,x,z))
  for x in np.linspace(-4.0,4.0,17):
   p=float(x)*1.43
   for t in [.40,.70]:
    xx=float(x)+.055*math.sin(t*9+p)*t;yy=6.2+(.38-6.2)*t;zz=.15+(2.85-.15)*t*t+.07*math.sin(t*8+p)
    checks.append(hit(T,N,[xx,yy,zz+.22],[0,0,-1],.62,['river_fall_teal','river_foam_pale'],'actual closed static cascade ribbon surface'))
  for x in [-16,-10,-5,0,5,10,16]:
   for z in [-.8,.75]:checks.append(surface(T,N,x,7.55,z,['river_warm_stone']))
  for z in [-.8,.75]:
   for y in [8.65,9.05]:checks.append(clear(T,N,[-17.2,y,z],[1,0,0],34.4,'actual unblocked long upper riverwalk under industrial overhang'))
  for x in [-12,12]:
   for dx in [-3.1,0,3.1]:checks.append(surface(T,N,x+dx,.35,6.40,['river_warm_stone']))
  for j in range(2):
   y0=.35+j*3.6;y1=y0+3.6;z=3.1 if j==0 else 5.05;xa,xb=(-17.9,-6.1)if j==0 else(-6.1,-17.9)
   checks+=stair_checks(T,N,[xa,y0,z],[xb,y1,z],25,['slate_tread','pale_stair_nosing','river_warm_stone'])
  for z in [3.05,4.0,5.15]:checks.append(surface(T,N,-5.34,3.95,z,['river_warm_stone']))
  for z in [3.4,4.2,5.4]:checks.append(surface(T,N,-18.65,7.55,z,['river_warm_stone']))
  for x in [5.7,11,17]:
   for z in [-4.5,1.10]:checks.append(hit(T,N,[x,12.10,z],[0,-1,0],1.0,['monument_stained_copper','screen_iron_frame'],'actual broad upper industrial overhang'))
  threshold=cnt['river_fall_teal']+cnt['river_foam_pale']>1100 and cnt['river_dark_basalt']+cnt['river_olive_rock']>600
 elif k==3:
  for x in [-21,-20.5,-14.5,0,14.5,20.5,21]:
   for z in [-5.8,0,5.8]:ground.append(bearing(T,N,x,z))
  sw=['screen_blind_teal','screen_golden_paper','screen_ivory_ribbon','screen_indigo_pigment','screen_red_pigment']
  for x in [-12,-8,-4,0,4,8,12]:
   for y in [4.3,6.1,8.2,10.8]:checks.append(hit(T,N,[x,y,3.71],[0,0,-1],1.0,sw,'actual original independent luminous static abstract panel'))
  for x in [-14,-9,-4,0,4,9,14]:
   for z in [.91,1.13,1.32]:checks.append(surface(T,N,x,3.07,z,['dark_steel']))
  for y in [4.10,4.68]:checks.append(clear(T,N,[-14.9,y,1.13],[1,0,0],29.8,'actual clear maintenance catwalk behind giant panel'))
  for z in [-2.5,0,2.5]:
   checks.append(clear(T,N,[-21.3,15.63,z],[1,0,0],42.6,'actual upper bridge deck clear route'))
  checks+=stair_checks(T,N,[-20.5,.12,1.13],[-15.35,3.07,1.13],19,['dark_steel','oxide_red_iron'])
  # Independently actual closed-component positive-volume screen mount and actual support truss.
  bank=closed_components(T,N,'screen_iron_frame')
  for x in [-14.48,-9.65,-4.82,0,4.82,9.65,14.48]:
   for ppp in [[x,7.10,2.61],[x,11.51,2.48],[x,13.81,3.55]]:
    c=hit_inside_components(bank,ppp);checks.append({'role':'actual giant screen backplate/hanger/truss positive-volume support contact','point':ppp,'actualClosedComponents':c,'pass':len(c)>=2})
  threshold=sum(cnt[z]for z in sw)>550 and cnt['screen_iron_frame']>2000
 else:
  for x in [-11.65,-9.3,0,9.3,11.65]:
   for z in [-7.5,0,6.28]:ground.append(bearing(T,N,x,z))
  YY=[.12,4.52,8.92,13.32,17.72,22.12]
  for j in range(5):
   y0,y1=YY[j],YY[j+1];z=3.02 if j%2==0 else 5.42;xa,xb=(-8.3,8.3)if j%2==0 else (8.3,-8.3)
   checks+=stair_checks(T,N,[xa,y0,z],[xb,y1,z],28,['slate_tread','pale_stair_nosing'])
   for zz in [1.70,3.9,5.8]:checks.append(surface(T,N,xb+math.copysign(.62,xb),y1,zz,['monument_cream_stone']))
  for x in [-2.2,0,2.2]:
   checks.append(clear(T,N,[x,10.08,-1.4],[0,0,1],2.85,'actual central open mid-toll shelter route'))
   checks.append(surface(T,N,x,8.92,-.58,['monument_cream_stone']))
   checks.append(surface(T,N,x,22.12,.60,['monument_cream_stone']))
  # Picture-scale red lantern strings and actual supported top/bottom, including exact positive-volume cap/wire.
  banks={ma:closed_components(T,N,ma)for ma in ['lantern_red_cap','lantern_cane_gold','trestle_darkwood']}
  for ss in [-1,1]:
   x=ss*11.65;z=6.28
   for j in range(12):
    y=1.85+j*1.7;rr=.56+(j%4==0)*.20;ry=.72+(j%4==0)*.15
    checks.append(hit(T,N,[x,y,z+1.05],[0,0,-1],1.6,['lantern_madder_body','lantern_bright_cinnabar','lantern_cane_gold'],'actual large raised rope red paper lantern'))
    p=[x,y+.81*ry,z];a=hit_inside_components(banks['lantern_red_cap'],p);b=hit_inside_components(banks['lantern_cane_gold'],p)
    checks.append({'role':'actual red lantern cap/continuous rope positive-volume static contact','point':p,'actualCap':a,'actualWire':b,'pass':bool(a and b)})
   checks.append(hit(T,N,[x,22.91,z],[0,-1,0],.90,['trestle_darkwood','lantern_cane_gold'],'actual top anchor beam and wire support'))
  # Exactly one actual closed full-height vertical column component at each intended generic side.
  col=closed_components(T,N,'monument_blue_stone')
  for side,maxY in [(-1,YY[-2]),(1,YY[-1])]:
   for zz in [2.15,6.08]:
    cx=side*9.3;matches=[(lo,hi,len(q))for q,lo,hi in col if np.max(np.abs(lo-[cx-.24,.36,zz-.24]))<1e-4 and np.max(np.abs(hi-[cx+.24,maxY-.26,zz+.24]))<1e-4]
    # Actual surface first hits at four fixed elevations and a point inside one continuous component.
    layers=[]
    for fracY in [.16,.38,.64,.85]:
     py=.36+(maxY-.26-.36)*fracY;point=[cx,py,zz];inside=hit_inside_components(col,point);layers.append(len(inside)==1)
    checks.append({'role':'actual one continuous nonduplicated closed bearing column','side':side,'z':zz,'expectedTop':maxY-.26,'matchingExactClosedComponents':len(matches),'wholeColumnInteriorSamples':layers,'pass':len(matches)==1 and all(layers)})
  threshold=cnt['lantern_madder_body']+cnt['lantern_bright_cinnabar']>3500 and cnt['monument_cream_stone']>1300
 dad=abs(datum+.30)<1e-6
 rec={'file':r['file'],'exactSHA256':r['sha256'],'groundPassed':sum(x['pass']for x in ground),'groundTotal':len(ground),'rolesPassed':sum(x['pass']for x in checks),'rolesTotal':len(checks),'sourceNeutralLocalCommonDatum':datum,'datumPass':dad,'modelRoleDensityPass':bool(threshold),'ground':ground,'roleChecks':checks}
 rec['pass']=rec['groundPassed']==rec['groundTotal'] and rec['rolesPassed']==rec['rolesTotal']and dad and threshold;results.append(rec)
 print(r['file'],'PASS'if rec['pass']else'HOLD',rec['groundPassed'],rec['groundTotal'],'role',rec['rolesPassed'],rec['rolesTotal'],'datum',datum,'density',threshold,flush=True)
 for i,c in enumerate(checks):
  if not c['pass']:print('HOLD ROLE',k,i,c,flush=True)
out={'scope':'Actual original independent generic local exported GLB geometry, no project source fit/navigation/physics. Exact standard embedded textures, bounded display-only emissions, static clear architectural envelope and actual closed-component positive-volume contacts.','models':results,'pass':all(r['pass']for r in results)}
(D/'art-role-geometry-validation.json').write_text(json.dumps(out,indent=2)+'\n')
assert out['pass']
