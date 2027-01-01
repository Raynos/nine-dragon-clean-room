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
def independent_axis_box_components(T,N,mat):
 # Actual index stream, not builder metadata. Recover every exactly closed orthogonal 12-triangle box
 # using actual complete face incidence and eight-corner geometry. Shared neighboring corners can merge
 # disjoint/overlapping boxes in vertex-connectivity grouping, making a parity union unsuitable.
 Q=T[N==mat];out=[];seen=set()
 for i in range(len(Q)-11):
  q=Q[i:i+12];lo=q.min((0,1));hi=q.max((0,1))
  if np.any(hi-lo<1e-6):continue
  pts=np.rint(q*1e6).astype('i8');unique=np.unique(pts.reshape(-1,3),axis=0);L=np.rint(lo*1e6).astype('i8');H=np.rint(hi*1e6).astype('i8')
  if len(unique)!=8 or not np.all((unique==L)|(unique==H)):continue
  faces=Counter();edges=Counter();good=True
  for tri in pts:
   in_plane=[(k,sgn)for k in range(3)for sgn,plane in enumerate([L[k],H[k]])if np.all(tri[:,k]==plane)]
   if len(in_plane)!=1:good=False;break
   faces[in_plane[0]]+=1
   for j in range(3):edges[tuple(sorted((tuple(tri[j]),tuple(tri[(j+1)%3]))))]+=1
  if not good or len(faces)!=6 or set(faces.values())!={2} or set(edges.values())!={2}:continue
  key=tuple(L.tolist()+H.tolist());
  if key in seen:continue
  seen.add(key);out.append((q,lo,hi))
 return out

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



def closed_chunks(T,N,mat,size=16):
 Q=T[N==mat];bank=[]
 for i in range(0,len(Q)-size+1,size):
  q=Q[i:i+size];pts=np.rint(q*1e6).astype('i8');edges=Counter()
  for tri in pts:
   for j in range(3):edges[tuple(sorted((tuple(tri[j]),tuple(tri[(j+1)%3]))))]+=1
  if edges and set(edges.values())=={2}:bank.append((q,q.min((0,1)),q.max((0,1))))
 return bank
_cache={}
def inside_join(T,N,point,materials):
 out=[]
 for mat in materials:
  key=(id(T),mat)
  if key not in _cache:_cache[key]=closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)
  out.append(hit_inside_components(_cache[key],point))
 return {'role':'actual same-point two distinct solid material volumes','point':point,'materials':materials,'actual':out,'pass':all(out)}
def norm(v):v=np.asarray(v,float);return v/np.linalg.norm(v)
for k,row in enumerate(M['models']):
 T,N,images=parse(row);B=[];R=[]
 if k==0:
  C=np.array([[-27,-2],[-12,-2],[6,1.7],[25,6.7]],float);W=7.40;ns=[]
  for i,p in enumerate(C):
   v=norm(C[min(i+1,len(C)-1)]-C[max(i-1,0)]);ns.append(np.array([-v[1],v[0]]))
  for i,(a,b) in enumerate(zip(C[:-1],C[1:])):
   n0,n1=ns[i],ns[i+1];E=a+W/2*n0;F=b+W/2*n1;H=a-W/2*n0;G=b-W/2*n1
   for f in [.10,.32,.55,.80]:
    p=E+(F-E)*f;v=norm(n0*(1-f)+n1*f);q=p+.03*v
    B.append(bearing(T,N,float(q[0]),float(q[1])))
    R.append(hit(T,N,[float(q[0]+v[0]*.7),3.6,float(q[1]+v[1]*.7)],[-float(v[0]),0,-float(v[1])],1.25,['harbour_quay_ochre'],'actual stone relief piers'))
   for f in np.linspace(.12,.88,7):
    p=a+(b-a)*f;v=norm(n0*(1-f)+n1*f)
    for q in [-2.1,-.4,1.75]:
     P=p+q*v;R.append(surface(T,N,float(P[0]),5.15,float(P[1]),['harbour_quay_slate']));R.append(clear(T,N,[float(P[0]),5.35,float(P[1])],[0,1,0],2.0,'clear wide coastal promenade'))
    q=E+(F-E)*f-.18*v;R.append(surface(T,N,float(q[0]),5.35,float(q[1]),['harbour_quay_coping']))
   for f in [.24,.73]:
    p=H+(G-H)*f;v=norm(n0*(1-f)+n1*f);q=p+.52*v;B.append(bearing(T,N,float(q[0]),float(q[1])))
    R.append(hit(T,N,[float(q[0]+.76*v[0]),9.07,float(q[1]+.76*v[1])],[0,1,0],.6,['harbour_quay_amber'],'actual fixed amber luminaire housing'))
 elif k==1:
  # Sample true first-hit opaque recessed glazing on each elevation, all large occupied tiers and structural crown.
  for x in [-19,-8,0,8,19]:
   for z in [-15,0,15]:B.append(bearing(T,N,x,z))
  tiers=[(.97,99.0,43.2,37.8,11,18),(98.88,134.8,32.1,29.8,8,7),(134.65,151.2,22.4,20.3,6,4)]
  for i,(lo,hi,w,d,n,levels) in enumerate(tiers):
   dh=(hi-lo)/levels
   for j in [0,n//2,n-1]:
    xx=-w/2+(j+.5)*w/n-.23
    for lev in sorted({0,levels//2,levels-1}):
     y=lo+(lev+.46)*dh
     for z,e in [(d*.5+.42,-1),(-d*.5-.42,1)]:R.append(hit(T,N,[xx,y,z],[0,0,e],1.1,['beacon_dark_glaze','beacon_warm_glaze'],'actual tier deep occupied aperture'))
   for x,e in [(w/2+.42,-1),(-w/2-.42,1)]:
    n2=max(6,n-2);z=-d/2+(1.5)*d/n2-.25
    for y in [lo+dh*.42,lo+dh*(levels-1+.44)]:
     R.append(hit(T,N,[x,y,z],[e,0,0],1.2,['beacon_dark_glaze','beacon_warm_glaze'],'actual side tier recessed aperture'))
   for e in [-1,1]:
    for j in range(3,n,3):
     local=-w/2+w*j/n;xx=local*e
     R.append(hit(T,N,[xx,lo+dh*1.55,e*(d*.5+1.0)],[0,0,-e],1.0,['beacon_bronze'],'actual projecting continuous facade support rhythm'))
   for e in [-1,1]:
    q=[e*(w*.5-.24),hi+.68,0]
    R.append(surface(T,N,q[0],q[1],q[2],['beacon_bronze'],.08))
   # Real upper tier contacts older mass rather than hanging in open air.
   if i>0:R.append(hit(T,N,[0,lo-1.0,0],[0,1,0],2.2,['beacon_pale_cast','beacon_green_cast','beacon_rust_cast','beacon_roof_copper','beacon_bronze'],'actual stepped tower structural core joint'))
  R.append(surface(T,N,0,179.35,0,['beacon_roof_light']))
  for x in [-3.9,3.9]:
   for z in [-3.9,3.9]:
    R.append(hit(T,N,[x+.5,159.62,z],[-1,0,0],1.2,['beacon_bronze','beacon_pale_tile','beacon_aged_iron'],'actual fixed summit supports'))
 elif k==2:
  for k0,(x,w,d,H) in enumerate([(-29.3,25.7,14.0,25.45),(0,27.8,15.7,32.8),(30.6,25.0,13.45,22.4)]):
   for xx in np.linspace(x-w*.42,x+w*.42,4):
    for z in [-d*.35,0,d*.35]:B.append(bearing(T,N,float(xx),float(z)))
   L=[6,8,5][k0];dh=(H-3.57)/L
   for j in [0,2,4,6,8]:
    xx=x-w/2+(j+.5)*w/9-.24
    for lev in range(L):
     y=3.57+(lev+.46)*dh
     for z,e in [(d*.5+.42,-1),(-d*.5-.42,1)]:R.append(hit(T,N,[xx,y,z],[0,0,e],1.15,['urban_recess_glaze','beacon_warm_glaze'],'actual full low block occupied facade recess'))
   # Additional actual articulated facade balconies: verify projecting slab/guard, and physical bracket presence on known independent bays.
   for lev in range(L):
    if lev%3==0:continue
    for j in range(1,9,2):
     if (j+lev+2+k0)%3!=0:continue
     local=-w/2+(j+.5)*w/9;wide=w/9*.76;h=3.57+(lev+.26)*dh-.09
     for e in [-1,1]:
      xx=x+e*local;z=e*(d*.5+.44)
      R.append(surface(T,N,xx,h+.02,z,['urban_plaster_pale']))
      R.append(hit(T,N,[xx,h+.865,e*(d*.5+1.08)],[0,0,-e],.69,['urban_old_bronze'],'actual protective projecting balcony rail'))
      bx=xx+e*wide*.34;R.append(hit(T,N,[bx+.14,h-.238,e*(d*.5+.40)],[-1,0,0],.30,['urban_old_bronze'],'actual load-bearing balcony bracket'))
   for j in [0,2,4,6]:
    a=x-w/2+j*w/8;b=a+w/8;c=(a+b)/2;R.append(hit(T,N,[c-.63,1.6,d*.5+.75],[0,0,-1],1.1,['urban_recess_glaze','urban_red_shutter','urban_teal_shutter'],'actual recessed lower trade frontage'))
   for xx in np.linspace(x-w*.36,x+w*.36,5):
    R.append(surface(T,N,float(xx),H+.32,0,['urban_roof_tile']))
  for x in [-14.6,15.9]:
   R.append(clear(T,N,[x,1.5,0],[0,1,0],18,'true passage between independent blocks'))
 elif k==3:
  Y=5.4
  for x in [-12.5,-8.3,-3.1,2.4]:
   for z in [-5.7,5.9]:
    B.append(bearing(T,N,x,z));R.append(inside_join(T,N,[x,.48,z],['relay_slope_dark','relay_stone_pale']))
    R.append(hit(T,N,[x+.65,4.60,z],[-1,0,0],1.3,['relay_stone_pale'],'actual grounded plinth support'))
  for x in [-12.9,0.0,12.9]:
   for z in [-6.1,6.7]:B.append(bearing(T,N,x,z));R.append(surface(T,N,x,5.63,z,['relay_stone_pale']))
  for cx,cz,base,high,r0 in [(-4.8,-1.2,11.14,35.6,3.2),(7.9,-1.4,10.38,27.7,2.05)]:
   rr=np.linspace(r0,.72,7);levels=np.linspace(base,base+high,7)
   for e in [-1,1]:
    for f in [-1,1]:
     xx=cx+e*r0;zz=cz+f*r0
     R.append(inside_join(T,N,[xx,Y+.28,zz],['relay_stone_pale','relay_mast_iron']))
     R.append(hit(T,N,[xx+.40,base-.5,zz],[-1,0,0],.8,['relay_mast_iron','relay_tile_roof'],'actual static frame rooted in stationary service shell'))
   for j in range(6):
    r=(rr[j]+rr[j+1])/2;y=(levels[j]+levels[j+1])/2
    R.append(hit(T,N,[cx+r+.55,y,cz+r],[-1,0,0],1.15,['relay_mast_iron','relay_mast_pale','relay_mast_oxide'],'actual tapered steel leg'))
    R.append(clear(T,N,[cx,y-.4,cz],[0,1,0],.5,'open static lattice void'))
   R.append(surface(T,N,cx,base+high+2.4,cz,['relay_mast_oxide']))
 elif k==4:
  Y=1.8
  for x in [-30,-20,0,20,30]:
   for z in [-13,8,13]:B.append(bearing(T,N,x,z))
  for x in np.linspace(-28,28,15):
   for z in [8.8,10.2,12.6]:
    R.append(surface(T,N,float(x),Y,z,['port_apron_surface','port_marking_white','port_marking_ochre'],.05));R.append(clear(T,N,[float(x),Y+.16,z],[0,1,0],3.0,'clear cargo handling apron lane'))
  for i,x in enumerate([-21.75,0.,21.75]):
   for j,z in enumerate([-8.9,-3.9,1.1]):
    n=[2,3,2][(i+j)%3]
    for q in [-5.0,0,5.0]:R.append(surface(T,N,x+q,Y+n*3.15,z,['port_box_rust','port_box_blue','port_box_jade','port_box_ochre','port_box_pale']))
    for h in range(n):
     R.append(hit(T,N,[x,Y+h*3.15+1.45,z+2.0],[0,0,-1],.5,['port_box_rust','port_box_blue','port_box_jade','port_box_ochre','port_box_pale'],'actual separated cargo stack envelope'))
   for q in [-6,0,6]:R.append(surface(T,N,x+q,Y+.90,5.62,['port_apron_stone']))
  for x in [-10.9,10.9]:
   for z in [-8.9,-3.9,1.1]:R.append(clear(T,N,[x,Y+.20,z],[0,1,0],4.0,'separate cargo row lane'))
 failures=[x for x in B+R if not x['pass']]
 results.append({'file':row['file'],'sha256':row['sha256'],'bearingTests':len(B),'independentRoleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes' for x in R),'failures':failures})
 print(row['file'],len(B),len(R),'failed',len(failures),failures[:4],flush=True)
Q={'scope':'Actual independent GLB ray/role local geometry tests. Not engineering certification, navigation, source installation or operations.','designs':len(results),'bearingTests':sum(x['bearingTests']for x in results),'roleTests':sum(x['independentRoleTests']for x in results),'closedVolumeContactTests':sum(x['closedVolumeContactTests']for x in results),'failureCount':sum(len(x['failures'])for x in results),'models':results};(D/'art-role-geometry-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print('PASS'if Q['failureCount']==0 else 'HOLD',Q['failureCount']);assert Q['failureCount']==0
