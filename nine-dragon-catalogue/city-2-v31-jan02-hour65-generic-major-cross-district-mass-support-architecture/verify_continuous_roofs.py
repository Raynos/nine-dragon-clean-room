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
 def convex_cap(label,poly,y):
  # Whole analytic inset convex footprint, not a sparse ray grid. Clip every actual upward triangle
  # by all predeclared polygon halfspaces and union their projected polygons.
  poly=np.array(poly,float);center=poly.mean(0);poly=center+(poly-center)*.96
  signed=np.sum(poly[:,0]*np.roll(poly[:,1],-1)-poly[:,1]*np.roll(poly[:,0],-1))
  if signed<0:poly=poly[::-1];signed=-signed
  need=signed*.5;admit=(N[:,1]>.999999)&(np.max(abs(T[:,:,1]-y),axis=1)<4e-5);q=T[admit][:,:,[0,2]]
  out=[]
  for t in q:
   p=list(t)
   for aa,bb in zip(poly,np.roll(poly,-1,axis=0)):
    v=bb-aa
    new=[]
    for i0,c in enumerate(p):
     b0=p[i0-1];u=v[0]*(b0-aa)[1]-v[1]*(b0-aa)[0];z=v[0]*(c-aa)[1]-v[1]*(c-aa)[0]
     if (u>=-1e-10)!=(z>=-1e-10):new.append(b0+(c-b0)*(u/(u-z)))
     if z>=-1e-10:new.append(c)
    p=new
    if not p:break
   if len(p)>=3:out.append(p)
  A=float(union_area(out));missing=max(0.,need-A);passed=bool(missing<=max(1e-5,need*1e-7));tests.append({'label':label,'actualInsetPolygonFootprint':poly.tolist(),'actualProjectedUpwardTrianglePolygonCount':len(out),'planeHeightOrSlopeMinimum':y,'mode':'flat-convex','expectedAreaM2':need,'actualUnionCoverageM2':A,'uncoveredAreaM2':missing,'passed':passed})
 if i==0:
  u=G.SHAFT['x']
  for side in(-1,1):
   cover('actual full shaft top bearing cap',side*u,0,0,4.65,4.52,84.9)
   cover('actual fixed steel top mounting pad',side*u,0,0,4.13,4.04,85.32)
  for j,y in enumerate(G.SHAFT['ties']):
   h=1.65 if j>1 else 1.95
   cover('actual full horizontal cross tie upper flange',0,0,0,(2*u+2.7)*.96,2.85,y+h*.46+.18)
 elif i==1:
  w=G.BLADE['w'];H=G.BLADE['top']
  cover('actual continuous transverse top deck slab',0,0,0,w+.52,13.55,H+1.29)
 elif i==2:
  for j,(lo,hi,w,d,x)in enumerate(G.WING):convex_cap('actual full independently closed inset convex upper cap of each retaining stage',G.wingpoly(w+.06,d+.08,x),hi+.15)
 elif i==3:
  ri,ro,a0,a1,n,H=[G.RIM[q]for q in('in','out','a0','a1','seg','height')]
  for j in range(5):
   lo=1.12+(H-1.12)*j/5;hi=1.12+(H-1.12)*(j+1)/5;rr=ro-j*.085;ir=ri-j*.030
   inner=(ir-.06)*math.cos((a1-a0)/n/2);outer=(rr+.28)*math.cos((a1-a0)/n/2)
   for aa,ab in zip(np.linspace(a0,a1,n+1)[:-1],np.linspace(a0,a1,n+1)[1:]):
    ac=(aa+ab)/2;a=math.pi/2-ac;radius=(inner+outer)/2
    cover('actual solid horizontal upper arc course cap interior sector',radius*math.sin(ac),radius*math.cos(ac),a,(outer-inner)*.86,2*(ir-.06)*math.sin((ab-aa)/2)*.87,hi+.09)
  for aa,ab in zip(np.linspace(a0,a1,n+1)[:-1],np.linspace(a0,a1,n+1)[1:]):
   ac=(aa+ab)/2;a=math.pi/2-ac;inner=(ri-.22)*math.cos((ab-aa)/2);outer=(ro+.06)*math.cos((ab-aa)/2);radius=(inner+outer)/2
   cover('actual complete separate upper structural arc sector cap',radius*math.sin(ac),radius*math.cos(ac),a,(outer-inner)*.86,2*(ri-.22)*math.sin((ab-aa)/2)*.87,H+.58)
 else:
  for x,w,a,z,n in G.CANT:
   c=math.cos(a);s=math.sin(a);back=-4.82
   for j,(lo,hi,dep)in enumerate(G.CANT_LEVELS):
    center=(back+dep)/2;xx=x-s*center;zz=z+c*center
    cover('actual full continuous projecting occupied tier upper cap',xx,zz,a,w*.97,(dep-back)*.97,hi+.075)
   dep=G.CANT_LEVELS[-1][2];hi=G.CANT_LEVELS[-1][1];center=(back+dep)/2
   cover('actual complete whole final occupied roof slab',x-s*center,z+c*center,a,w*.97,(dep-back)*.97,hi+.36)
 passed=all(q['passed']for q in tests);out.append({'file':r['file'],'actualSHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'roofFootprintTests':tests,'passed':passed});print(r['file'],len(tests),'missing',[(q['label'],q['uncoveredAreaM2'])for q in tests if not q['passed']][:10],flush=True)
proof={'scope':'Exact actual exported GLB projected upward polygon union over declared full inset rectangular and convex local roof bearing footprints, and solid curved arc sector interiors. All actual top caps, structural deck closure and stacked tier caps assessed, intentional central space separate. Finite tolerance 1e-5 m² or 1e-7 relative, no source or engineering proof.','allPassed':all(q['passed']for q in out),'models':out};(P/'continuous-roof-footprint-proof.json').write_text(json.dumps(proof,indent=2));assert proof['allPassed']
