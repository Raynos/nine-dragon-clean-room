"""Independent actual embedded GLB local geometry, common bearing datum, open civic route and role checks."""
from pathlib import Path
from collections import Counter
import json,struct,hashlib,io,numpy as np,math
from PIL import Image
ROOT=Path(__file__).resolve().parent;M=json.load(open(ROOT/'manifest.json'));results=[];HASH=lambda z:hashlib.sha256(z).hexdigest()
def parse(row):
 p=ROOT/'models'/row['file'];b=p.read_bytes();assert HASH(b)==row['sha256'];n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[];names=[]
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
  if key not in _cache:_cache[key]=closed_components(T,N,mat)+independent_axis_box_components(T,N,mat)+closed_chunks(T,N,mat)+closed_chunks(T,N,mat,12)
  out.append(hit_inside_components(_cache[key],point))
 return {'role':'actual same-point two distinct solid material volumes','point':point,'materials':materials,'actual':out,'pass':all(out)}
def norm(v):
 v=np.asarray(v,float);return v/np.linalg.norm(v)
def roof(T,N,x,y,z,mats,tol=.035):
 R=surface(T,N,x,y,z,mats,tol);R['role']='actual exposed roof or deck plane';return R
def downward(T,N,x,y,z,dist,mats,role):return hit(T,N,[x,y,z],[0,-1,0],dist,mats,role)
def closed_sliding(T,N,mat,n=16):
 Q=T[N==mat];out=[];seen=set()
 for i in range(len(Q)-n+1):
  q=Q[i:i+n];pts=np.rint(q*1e6).astype('i8');edges=Counter()
  for tri in pts:
   for j in range(3):edges[tuple(sorted((tuple(tri[j]),tuple(tri[(j+1)%3]))))]+=1
  if edges and set(edges.values())=={2}:
   key=tuple(sorted(tuple(a)for a in np.unique(pts.reshape(-1,3),axis=0)))
   if key in seen:continue
   seen.add(key);out.append((q,q.min((0,1)),q.max((0,1))))
 return out
_station_bank={}
def station_roof_join(T,N,p,ma):
 if ma not in _station_bank:_station_bank[ma]=closed_components(T,N,ma)+independent_axis_box_components(T,N,ma)+closed_sliding(T,N,ma)
 # Explicit both actual material volumes. Ring sector may have any primitive stream offset.
 if 'station_steel' not in _station_bank:_station_bank['station_steel']=closed_components(T,N,'station_steel')+independent_axis_box_components(T,N,'station_steel')
 a=hit_inside_components(_station_bank['station_steel'],p);b=hit_inside_components(_station_bank[ma],p)
 return {'role':'actual same-point two distinct solid material volumes','point':p,'materials':['station_steel',ma],'actual':[a,b],'pass':bool(a and b)}
def append(name,B,R):
 results.append({'file':name,'bearingTests':len(B),'roleTests':len(R),'closedVolumeContactTests':sum(x['role']=='actual same-point two distinct solid material volumes'for x in R),'exposedPlaneTests':sum('plane'in x['role'] for x in R),'failureCount':sum(not x['pass']for x in B+R),'failures':[x for x in B+R if not x['pass']]})
def area(T,N,mats,y,expected,role):
 cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);sel=np.isin(N,mats)&(cross[:,1]>0)&(np.max(np.abs(T[:,:,1]-y),axis=1)<2e-5);ar=float(cross[sel,1].sum()/2)
 return {'role':role,'actual':ar,'expected':expected,'pass':bool(abs(ar-expected)<.003)}


def A(r,t,y=0):return np.array([r*math.cos(t),y,r*math.sin(t)])
def slope2(a,b,c,d,lo,hi,steps):return [(a+(b-a)*i/steps,lo+(hi-lo)*i/steps)for i in range(steps+1)]
# 1. Actual radial promenade: independently parse every angular walk/step and radial arrival. Presence, joint, clearance, bearings.
row=M['models'][0];T,N,_=parse(row);B=[];R=[];a0=.70;da=.34;ri=14.65;ro=19.45;R0=13.2;R1=15.75;H=7.20;rise=.68;gapA=a0+(da-.105)/6;gapB=a0+(da-.105)*4/6;rr=ro+2.90;Y0=H-.80
for t in np.linspace(a0+.04,a0+5*da-.04,15):
 for rad in [13.55,15.35]:
  p=A(rad,t);B.append(bearing(T,N,p[0],p[2]))
for t in [gapA+.023,gapB-.023]:
 p=A(rr+.94,t);B.append(bearing(T,N,p[0],p[2]))
for j in range(5):
 a=a0+j*da;b=a+da;y=H+j*rise;sa=b-.105
 intervals=[(a,sa,y)]+[(sa+.105*k/4,sa+.105*(k+1)/4,y+rise*(k+1)/4)for k in range(4)]
 for aa,bb,yy in intervals:
  for t in [aa+(bb-aa)*f for f in [.23,.50,.77]]:
   for r in [15.15,16.38,17.72,18.9]:
    p=A(r,t,yy);R.append(roof(T,N,p[0],yy,p[2],['crown_board','crown_board_worn'],.012));R.append(clear(T,N,(p+[0,.12,0]).tolist(),[0,1,0],2.12,'actual unchanged center arc/step head clearance'))
  # Prior center fell precisely on shared angular wedge seam in 4 of 5 flat intervals.
  # Two interior witnesses are on both sides, unchanged positive-volume rule.
  for f in [.47,.53]:
   t=aa+(bb-aa)*f;v=A(15.10,t,yy-.145);R.append(inside_join(T,N,v.tolist(),['crown_rock','crown_board_worn']))
 for t in np.linspace(a+.05,sa-.008,3):
  v=A(15.35,float(t),y-.23);R.append(inside_join(T,N,v.tolist(),['crown_rock','crown_under']))
  v=A(19.26,float(t),y-.13);R.append(inside_join(T,N,v.tolist(),['crown_under','crown_board']))
  p=A(R1-.22,float(t),y-2.20);q=A(ro-.22,float(t),y-.30);v=p+(q-p)*.033;R.append(inside_join(T,N,v.tolist(),['crown_rock','crown_jade']))
 # New outer relief buttress actual positive volume join to continuous rock wall, plus common grounding.
 mid=a+.1695
 for Yq in [1.15,3.35,y-2.12]:
  v=A(R1-.115,mid,Yq);R.append(inside_join(T,N,v.tolist(),['crown_rock','crown_sandstone']))
 v=A(R1+.46,mid);B.append(bearing(T,N,v[0],v[2]))
 # The outer edge span under the deck stays open outside original radial wall role, no fake solid blocking.
 p=A(18.25,a+.12,y-1.10);R.append(clear(T,N,p.tolist(),[0,-1,0],.55,'actual open external cantilever volume away from brackets'))
for k in range(5):
 rb=rr-(rr-ro)*k/5;ra=rr-(rr-ro)*(k+1)/5;yy=Y0+.80*(k+1)/5
 rmid=(ra+rb)*.5
 for tt in [gapA+.023,gapB-.023]:
  beamC=(H-.29)+(Y0-.32-(H-.29))*(rmid-(ro+.08))/((rr+1.32)-(ro+.08))
  v=A(rmid,tt,max(yy-.255,beamC+.05));R.append(inside_join(T,N,v.tolist(),['crown_under','crown_board']))
 for t in [gapA+(gapB-gapA)*f for f in [.25,.50,.75]]:
  p=A((ra+rb)*.5,t,yy);R.append(roof(T,N,p[0],yy,p[2],['crown_board'],.01));R.append(clear(T,N,(p+[0,.12,0]).tolist(),[0,1,0],2.12,'actual lower radial arrival head clearance'))
for r in [rr+.28,rr+.79,rr+1.37]:
 for t in [gapA+.046,gapA+.061,gapA+.077]:
  p=A(r,t,Y0);R.append(roof(T,N,p[0],Y0,p[2],['crown_board_worn'],.012));R.append(clear(T,N,(p+[0,.12,0]).tolist(),[0,1,0],2.12,'actual lower arrival landing clearance'))
for t in [gapA+.023,gapB-.023]:
 p=A(rr+.94,t,Y0-.18);R.append(inside_join(T,N,p.tolist(),['crown_rock','crown_board_worn']))
# Explicit continuous actual angular and radial plate area. No geometric surface waiver.
cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);sel=np.isin(N,['crown_board','crown_board_worn'])&(cross[:,1]>1e-8);areaNow=float(cross[sel,1].sum()/2)
areaExpect=0
for j in range(5):
 for delta in [.34-.105]+[.105/4]*4:
  n=max(1,math.ceil(delta/.042));areaExpect+=.5*(ro**2-ri**2)*n*math.sin(delta/n)
for k in range(5):
 rb=rr-(rr-ro)*k/5;ra=rr-(rr-ro)*(k+1)/5;areaExpect+=.5*(rb**2-ra**2)*3*math.sin((gapB-gapA)/3)
areaExpect+=.5*((rr+1.60)**2-rr**2)*3*math.sin((gapB-gapA)/3)
R.append({'role':'actual radial approach and stepped main deck projected plane area','actual':areaNow,'expected':areaExpect,'pass':bool(abs(areaNow-areaExpect)<.006)})
append(row['file'],B,R)

# 2. Exact true two-mouth geological role. Each front/rear route remains clear across full depth, rock at both flanks.
row=M['models'][1];T,N,_=parse(row);B=[];R=[];mouths=[(-8.3,-3.85,1.55,5.10),(2.75,7.65,7.60,11.20)]
def P(x,y,b=False):
 u=.78*math.sin(.29*x+.20*y)+.31*math.cos(.66*x-.29*y)+.38*math.sin(.66*y+.25*x+.31*math.sin(.8*x));ridge=.60*math.tanh(1.35*math.sin(.80*y+.13*x+.28*math.sin(.40*x)));z=-.076*max(0,y)+u+ridge
 if b:
  f=max(0.,min(1.,(y+.3)/(15.5+.3)));z-=4.0+.55*(.5+.5*math.sin(.39*x+.21*y))+.62*(.5+.5*math.cos(.66*y-.18*x))+.78*(.5+.5*math.tanh(1.8*math.sin(.88*y+.26*x+.34*math.sin(.5*x))))*math.sin(math.pi*f)**.65
 return np.array([x,y,z])
for x in [-10.65,-7.6,-4.15,-1.4,2.0,5.3,9.9]:
 for f in [.25,.65]:
  p=P(x,-.3)*f+P(x,-.3,True)*(1-f);B.append(bearing(T,N,p[0],p[2]))
NM=np.where(np.isin(N,['coffin_cut','coffin_rock']),'coffin_exact_closed_mineral_body',N)
q=T[NM=='coffin_exact_closed_mineral_body'];prec=np.rint(q*1e6).astype('i8');pairs=Counter(tuple(sorted((tuple(tri[i]),tuple(tri[(i+1)%3]))))for tri in prec for i in range(3));assert set(pairs.values())=={2},'combined mouth body does not close'
for a,b,c,d in mouths:
 y=c-.075;za=float(max(P(a,c)[2],P(b,c)[2]))+2.30;zb=float(min(P(a,c)[2],P(b,c)[2]))-.90
 for x in np.linspace(a+.45,b-.45,7):
  for Y in [c+.30,c+1.30,c+2.30,d-.27]:
   R.append(clear(T,N,[float(x),Y,4.8],[0,0,-1],15.0,'actual true original-role aperture generic through-cut from front'))
   R.append(clear(T,N,[float(x),Y,-9.9],[0,0,1],14.6,'actual unobstructed reverse through-cut'))
  for f in [.30,.55,.76]:
   xx=float(x);z=float(P(xx,c)[2]*f+P(xx,c,True)[2]*(1-f));R.append(roof(T,N,xx,c,z,['coffin_cut'],.01))
   z=float(P(xx,d)[2]*f+P(xx,d,True)[2]*(1-f));R.append(hit(T,N,[xx,d-.23,z],[0,1,0],.52,['coffin_cut'],'actual enclosed cut-mouth lintel underside'))
  for z in [za-.43,za-.88,za-1.30]:
   R.append(roof(T,N,float(x),y,z,['coffin_nose'],.01));R.append(clear(T,N,[float(x),y+.10,z],[0,1,0],2.10,'actual open cut-mouth receiving interface'))
 for x in [a+.40,b-.40]:
  q=P(x,c-1.25);q[2]-=.48;v=np.array([x,y-.17,za-.32]);pt=v+(q-v)*.98;R.append(inside_join(T,NM,pt.tolist(),['coffin_oxide','coffin_exact_closed_mineral_body']))
  pt=v+(q-v)*.015;R.append(inside_join(T,N,pt.tolist(),['coffin_oxide','coffin_nose']))
 # Exact bounded rock at both side returns, not unconstrained cut extending beyond intended local opening.
 for x in [a-.39,b+.39]:
  for Y in [c+.4,c+1.6,d-.4]:
   R.append(hit(T,N,[x,Y,4.8],[0,0,-1],9.5,['coffin_rock'],'actual opaque mineral flank beside true mouth'))
append(row['file'],B,R)

# 3. Bent broad approach four real independent red feet + mineral columns and a physically supported shelter.
row=M['models'][2];T,N,_=parse(row);B=[];R=[];path=np.array([[-12.8,-1.0],[-4.4,-.40],[3.8,1.25],[12.6,3.18]],float)
for a,b in zip(path[:-1],path[1:]):
 v=b-a;u=v/np.linalg.norm(v);n=np.array([-u[1],u[0]])
 for f in [.12,.28,.48,.68,.84]:
  for o in [-1.55,-.7,0,.7,1.55]:
   x,z=a+(b-a)*f+n*o;R.append(roof(T,N,float(x),.135,float(z),['port_pale'],.009));R.append(clear(T,N,[float(x),.25,float(z)],[0,1,0],2.18,'actual open public bent center approach height'))
  for o in [-4.8,0,4.8]:
   x,z=a+(b-a)*f+n*o;B.append(bearing(T,N,float(x),float(z)))
piers=[(-9.6,-4.40,12.8,.78),(-3.8,-3.82,13.65,.70),(-1.65,-3.40,12.15,.68),(7.35,-1.30,14.45,.84)]
for x,z,H,w in piers:
 B.append(bearing(T,N,x,z))
 for y,ma in [(.34,'port_red'),(1.52,'port_red'),(2.72,'port_gold'),(4.2,'port_mineral'),(H-.46,'port_pale')]:
  R.append(inside_join(T,N,[x,y,z],[ma,'port_mineral']))
 R.append(hit(T,N,[x,1.50,z+2.85],[0,0,-1],3.8,['port_red'],'actual visible lower red pier sleeve'))
 R.append(hit(T,N,[x,2.70,z+2.85],[0,0,-1],3.8,['port_gold'],'actual visible gold pier collar'))
theta=math.pi/2+.17
def place(x,y,z):return np.array([-5.8+x*math.sin(theta)+z*math.cos(theta),y,3.86-x*math.cos(theta)+z*math.sin(theta)])
# Actual roof is mixed top copper + underside/edge roof; combine only those local primitive surfaces to audit whole closed roof volume.
NM=np.where(np.isin(N,['port_copper','port_roof']),'actual_mixed_roof',N)
for x in [-2.8,-.1,2.8]:
 for z in [-1.02,1.02]:
  p=place(x,3.19,z);R.append(inside_join(T,NM,p.tolist(),['port_wood','actual_mixed_roof']))
 for z in [-.84,-.40,.40,.84]:
  Y=3.07+.59*(1-abs(z)/1.52);p=place(x,Y,z);R.append(roof(T,N,p[0],Y,p[2],['port_copper'],.02))
for x in [-2.4,-1.5,-.6,.45,1.45,2.4]:
 for z in [-.58,0,.58]:
  p=place(x,.26,z);R.append(roof(T,N,p[0],.26,p[2],['port_tile'],.01));R.append(clear(T,N,(p+[0,.12,0]).tolist(),[0,1,0],2.05,'actual open shelter internal walking path'))
for j,(x,z,H,w)in enumerate(piers[:3]):
 e=place([-2.8,-.1,2.8][j],3.15,-1.02);a=np.array([x,4.1,z]);b=e;v=a+(b-a)/30;v[1]-=.19*4/30*(1-1/30)
 R.append(inside_join(T,N,v.tolist(),['port_wire','port_mineral']))
 v=b-(b-a)*.012;v[1]-=.19*4*.012*.988;R.append(inside_join(T,N,v.tolist(),['port_wire','port_wood']))
append(row['file'],B,R)
Q={'scope':'Independent actual generic geometry, physical bearing, local protected clear route, true cut openings and closed-volume material contacts. No actual gameplay, engineering or original source fit.','models':results,'bearingTests':sum(r['bearingTests']for r in results),'roleTests':sum(r['roleTests']for r in results),'closedVolumeContactTests':sum(r['closedVolumeContactTests']for r in results),'exposedPlaneTests':sum(r['exposedPlaneTests']for r in results),'failureCount':sum(r['failureCount']for r in results)}
(ROOT/'actual-generic-role-clearance-validation.json').write_text(json.dumps(Q,indent=2)+'\n');print({k:v for k,v in Q.items()if k!='models'},flush=True)
for r in results:print(r['file'],r['failureCount'],[{k:v for k,v in x.items()if k!='actual'}|{'actual':x['actual']if isinstance(x.get('actual'),(dict,float,int))or x.get('actual')is None else [bool(q)for q in x.get('actual',[])]}for x in r['failures'][:20]],flush=True)
assert Q['failureCount']==0
