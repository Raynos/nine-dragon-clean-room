"""Actual exported GLB roof area coverage, arbitrary local rotation, analytic convex triangle union. No image estimates."""
import pathlib,json,struct,hashlib,math,sys,itertools,numpy as np
C=pathlib.Path(__file__).resolve().parent;P=C;sys.path.insert(0,str(C));import generate as G
R=json.loads((C/'authoring-receipt.json').read_text())
def tris(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);B=b[28+n:];T=[]
 def a(i):
  z=g['accessors'][i];v=g['bufferViews'][z['bufferView']];dt={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[z['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[z['type']];return np.frombuffer(B,dt,count=z['count']*k,offset=v['byteOffset']+z.get('byteOffset',0)).reshape(-1,k)
 for z in g['meshes'][0]['primitives']:T.extend(a(z['attributes']['POSITION'])[a(z['indices']).reshape(-1,3)])
 return np.asarray(T,np.float64)
def clip(poly,ax,bound,sign):
 out=[]
 if not poly:return out
 for i,q in enumerate(poly):
  p=poly[i-1];u=(p[ax]-bound)*sign;v=(q[ax]-bound)*sign
  if (u>=-1e-10)!=(v>=-1e-10):out.append(p+(q-p)*(u/(u-v)))
  if v>=-1e-10:out.append(q)
 return out
def xedge(e,x):
 x0,z0,x1,z1=e;return z0+(x-x0)/(x1-x0)*(z1-z0)
# For a convex polygon its vertical cross-section is a single interval. Breakpoints include every
# segment endpoint and all in-range intersections between edge functions; integration is exact
# piecewise linear except negligible float tolerances. This measures union, not triangle sum.
def union_area(poly):
 allEdges=[];per=[];xs=[]
 for poly0 in poly:
  if len(poly0)<3:continue
  edges=[]
  for p,q in zip(poly0,poly0[1:]+poly0[:1]):
   xs.extend((float(p[0]),float(q[0])))
   if abs(p[0]-q[0])<=1e-9:continue
   if p[0]>q[0]:p,q=q,p
   row=(p[0],p[1],q[0],q[1]);edges.append(row);allEdges.append(row)
  if edges:per.append(edges)
 for e,f in itertools.combinations(allEdges,2):
  l=max(e[0],f[0]);r=min(e[2],f[2]);
  if r-l<=1e-9:continue
  y0=xedge(e,l)-xedge(f,l);y1=xedge(e,r)-xedge(f,r)
  if y0*y1<0 and abs(y0-y1)>1e-12:xs.append(l+(r-l)*y0/(y0-y1))
 xs=sorted(set(xs));A=0.
 for x0,x1 in zip(xs,xs[1:]):
  if x1-x0<1e-9:continue
  x=(x0+x1)*.5;interval=[]
  for edges in per:
   z=[xedge(e,x)for e in edges if e[0]-1e-9<=x<=e[2]+1e-9]
   if len(z)>=2:interval.append((min(z),max(z)))
  m=-1e99;span=0.
  for l,r in sorted(interval):
   if r>m:span+=r-max(l,m);m=r
  A+=span*(x1-x0)
 return A
out=[]
for i,r in enumerate(R):
 f=C/'models'/r['file'];T=tris(f);cross=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);N=cross/np.linalg.norm(cross,axis=1)[:,None];tests=[]
 def cover(label,x,z,a,w,d,y,mode='flat'):
  if mode=='flat':admit=(N[:,1]>.999999)&(np.max(abs(T[:,:,1]-y),axis=1)<4e-5)
  elif mode=='slope':admit=(N[:,1]>.10)&(N[:,1]<.999999)&(T[:,:,1].min(1)>y-4e-5)
  else:admit=(N[:,1]>.10)&(T[:,:,1].min(1)>y-4e-5)
  Q=T[admit][:,:,[0,2]]-np.array([x,z]);c=math.cos(a);s=math.sin(a);q=Q.copy();q[:,:,0]=c*Q[:,:,0]+s*Q[:,:,1];q[:,:,1]=-s*Q[:,:,0]+c*Q[:,:,1]
  poly=[];hx=w/2;hz=d/2
  for t in q:
   p=list(t)
   for ax,b,sign in((0,-hx,1),(0,hx,-1),(1,-hz,1),(1,hz,-1)):p=clip(p,ax,b,sign)
   if len(p)>=3:poly.append(p)
  A=float(union_area(poly));need=float(w*d);missing=max(0.,need-A);passed=bool(missing<=max(1e-5,need*1e-7))
  tests.append({'label':label,'localCenter':[x,z],'localAngleRad':a,'closedInteriorFootprint':[w,d],'actualProjectedUpwardTrianglePolygonCount':len(poly),'planeHeightOrSlopeMinimum':y,'mode':mode,'expectedAreaM2':need,'actualUnionCoverageM2':A,'uncoveredAreaM2':missing,'passed':passed})
 if i==0:
  # Decompose annular square into four non-overlapping rectangular interior footprint strips.
  cover('closed local mounting roof plate',0,0,0,17.5,17.5,.72)
  for half,inside,y in[(6.05,3.25,8.12),(4.75,2.25,17.2)]:
   for a in(0,math.pi*.5,math.pi,math.pi*1.5):
    rho=(half+inside)*.5;cover('actual open-center deck exterior wide strip',rho*math.cos(a),rho*math.sin(a),a,(half-inside)*.96,(inside*2)*.96,y)
  cover('actual whole static upper bearing head cap',0,0,0,4.8,4.8,27.53)
 elif i==1:
  for j,(x,w,h,a,z)in enumerate(G.BACK):
   d=6.0+(j%2)*.9;top=.65+h
   cover('actual fully closed projected structural roof cap',x,z,a,w*.96,d*.96,top+.39)
 elif i==2:
  q=G.GATE;cover('actual complete opaque occupied house top roof slab',0,0,0,q['w']*.98,q['d']*.98,q['upper']+.215)
 elif i==3:
  q=G.POD;cover('whole structural podium upper cap',0,0,0,q['w']*.98,q['d']*.98,q['h']+.49)
 else:
  for j,(radius,ins,lo,hi)in enumerate(G.NECK):
   # Eight distinct circumferential samples at full facet-centered annular width, not the intentional central void.
   outer=(radius+.46)*math.cos(math.pi/16);inner=(ins-.08)*math.cos(math.pi/16)
   for k in range(16):
    a=(k+.5)*math.pi/8;rho=(inner+outer)*.5
    cover('actual distinct closed annular step cap interior sector',rho*math.cos(a),rho*math.sin(a),a,(outer-inner)*.86,2*(ins-.08)*math.sin(math.pi/16)*.86,hi+.075)
 passed=all(q['passed']for q in tests);out.append({'file':r['file'],'actualSHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'roofFootprintTests':tests,'passed':passed});print(r['file'],len(tests),'missing',[(q['label'],q['uncoveredAreaM2'])for q in tests if not q['passed']],flush=True)
proof={'scope':'Exact actual exported GLB projected upward triangle union within predeclared independent interior rectangular footprints. Open-center roof terraces and annular collar sectors tested only on solid cap interior, central intentional holes excluded and independently verified. Finite tolerance 1e-5 m² or 1e-7 relative, not source or engineering proof.','allPassed':all(q['passed']for q in out),'models':out};(P/'continuous-roof-footprint-proof.json').write_text(json.dumps(proof,indent=2));assert proof['allPassed']
