"""Constrained face with rectangular relief voids; stock outer edge is exactly four native cell-space corners.
Earcut outer plane has no edge subdivision; the eight distinct pocket profile surfaces are inserted on shared hole rims.
This design explicitly replaces the larger strip-grid prototype (no claim of runtime mount)."""
from pathlib import Path
import sys,json,gzip,collections,hashlib,math,struct,subprocess,os
import numpy as np
P,W=map(Path,sys.argv[1:3]); data=json.load(gzip.open(P/'native-faces.json.gz'));sources={r['id']:r for r in data['targets']};fits=json.load(gzip.open(P/'arc-radial-pocket-preflight.json.gz'));oldtri=2*len(fits)
(W/'earcut-input.json').write_text(json.dumps([{'id':r['id'],'pockets':r['pockets']} for r in fits]))
subprocess.run(['node',str(P/'earcut-faces.mjs'),str(W/'earcut-input.json'),str(W/'earcut-results.json')],check=True)
outer=json.load(open(W/'earcut-results.json'));counter=collections.defaultdict(collections.Counter);maxCornerError=0;guardTests=0;precisionHolds=[]
for r in fits:
 src=sources[r['id']];C=np.array(r['corners'],dtype=float);N=np.array(r['normal']);L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0])
 # Actual float32 values that native Cells.make placed in its cell-local stock geometry. The source extract independently asserts every one against the actual combined far cell arrays.
 fpos=np.asarray(src['facePos']);loc=np.asarray(src['faceLocalPos']);C0=np.array([loc[np.argmin(np.linalg.norm(fpos-p,axis=1))] for p in C]);O=np.asarray(src['origin']);assert len(np.unique(C0,axis=0))==4
 n=np.cross(C0[1]-C0[0],C0[3]-C0[0]);n/=np.linalg.norm(n);n*=1 if n@N>0 else -1
 q=outer[str(r['id'])];uv=[tuple(u) for u in q['uv']];depth=[0.]*len(uv);F=np.reshape(q['idx'],(-1,3)).tolist();D=r['depth']
 def add(u,v,z):idx=len(uv);uv.append((u,v));depth.append(D*z);return idx
 def ring(A,B):
  assert len(A)==len(B)==4
  for i in range(4):
   j=(i+1)%4;F.extend([[A[i],A[j],B[j]],[A[i],B[j],B[i]]])
 def inner(a,b,c,d,inset,zlist):
  dx=min(inset/L,(c-a)*.22);dy=min(inset/H,(d-b)*.22)
  return [add(a+dx,b+dy,zlist[0]),add(c-dx,b+dy,zlist[1]),add(c-dx,d-dy,zlist[2]),add(a+dx,d-dy,zlist[3])]
 for k,(a,b,c,d) in enumerate(r['pockets']):
  A=[4+4*k+j for j in range(4)];mode=r['design']
  # All back surfaces are parallel to the stock wall; every rebate is an architectural straight strip.
  # Distinct nested rectangular cross sections implement different useful cast/dado/cassette details.
  # Tier-specific straight section profiles: heavy foundation foot, lower deep rain-screen,
  # mid gallery belt, crown weather cap, narrow radial piers, occupied phase68 spandrels.
  # Each is an actual distinct multi-step profile; six original levels, inner/outer differ.
  profiles={
   'outer-foundation-pilaster':[(.15,.06,.25),(.06,.11,.65),(.025,.06,1.)],
   'inner-foundation-pilaster':[(.07,.15,.23),(.12,.055,.69),(.04,.035,1.)],
   'outer-low-retaining-web':[(.115,.065,.35),(.05,.13,.74),(.035,.04,1.)],
   'inner-low-retaining-web':[(.18,.045,.28),(.035,.08,.62),(.08,.03,1.)],
   'outer-deep-bearing-spandrel':[(.045,.18,.26),(.13,.05,.67),(.035,.07,1.)],
   'inner-deep-bearing-spandrel':[(.06,.13,.35),(.12,.035,.74),(.04,.055,1.)],
   'outer-middle-arc-coffer':[(.09,.075,.18),(.06,.065,.51),(.05,.055,.79),(.03,.03,1.)],
   'inner-middle-arc-coffer':[(.055,.11,.24),(.095,.045,.57),(.045,.085,.84),(.025,.035,1.)],
   'outer-upper-setback-web':[(.13,.035,.37),(.055,.07,.70),(.04,.04,1.)],
   'inner-upper-setback-web':[(.055,.11,.32),(.08,.035,.64),(.025,.07,1.)],
   'outer-crown-spandrel':[(.045,.16,.24),(.075,.04,.58),(.035,.095,.81),(.025,.025,1.)],
   'inner-crown-spandrel':[(.13,.045,.32),(.05,.095,.67),(.025,.04,1.)]
  }
  if mode not in profiles:raise ValueError(mode)
  # Limit nested insets to maintain projected positive winding; actual bay and guard bounds never shift.
  aa,bb,cc,dd=a,b,c,d
  for sx,sy,z in profiles[mode]:
   dx=min(sx/L,(cc-aa)*.18);dy=min(sy/H,(dd-bb)*.18)
   aa+=dx;cc-=dx;bb+=dy;dd-=dy
   B=[add(aa,bb,z),add(cc,bb,z),add(cc,dd,z),add(aa,dd,z)]
   ring(A,B);A=B
  F.extend([[A[0],A[1],A[2]],[A[0],A[2],A[3]]])

 U=np.asarray(uv);dep=np.asarray(depth);Vlocal=(C0[0]+U[:,0,None]*(C0[1]-C0[0])+U[:,1,None]*(C0[3]-C0[0])-dep[:,None]*n).astype(np.float32)
 # Four actual source corner values remain byte-identical, including opposite corner reconstructed analytically.
 Vlocal[:4]=C0
 Vworld=(Vlocal+O.astype(np.float32)).astype(np.float32)
 maxCornerError=max(maxCornerError,float(np.max(np.abs(Vworld[:4]-C))));assert np.array_equal(Vworld[:4],C.astype(np.float32))
 # Consistent exterior winding based on projected world normal; each triangle covers only a positive area.
 tri=np.asarray(F,int);cr=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]])
 flip=cr@n<0;tri[flip]=tri[flip,::-1];cr=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]])
 if np.min(cr@n)<=1e-8:
  precisionHolds.append(r['id']);r['pockets']=[];r['precisionGeometryHeld']=True
  U=np.asarray([[0,0],[1,0],[1,1],[0,1]],float);dep=np.zeros(4);Vlocal=C0.astype(np.float32);Vworld=(Vlocal+O.astype(np.float32)).astype(np.float32)
  tri=np.array([[0,1,2],[0,2,3]]);cr=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]]);tri[cr@n<0]=tri[cr@n<0,::-1]
  cr=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]]);assert np.min(cr@n)>1e-8
 assert len(set(tuple(sorted(t)) for t in tri))==len(tri)
 # Positive projected UV area exactly covers the original face, with no overlaps or holes in model surface.
 t=U[tri];a=t[:,1]-t[:,0];b=t[:,2]-t[:,0];area=np.sum(np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0]))/2;assert abs(area-1)<1e-7,(r['id'],area)
 # No vertex was inserted on any outer edge. Every hole rim vertex remains in the common boundary of outer and inner triangulations.
 edges=np.any((abs(U)<1e-9)|(abs(U-1)<1e-9),axis=1);assert np.sum(edges)==4
 for i in tri:
  if np.any(dep[i]>.00001):
   mn=U[i].min(0);mx=U[i].max(0);assert any(a-1e-8<=mn[0] and b-1e-8<=mn[1] and c+1e-8>=mx[0] and d+1e-8>=mx[1] for a,b,c,d in r['pockets'])
   for typ,a,b,c,d in r['guardRects']:
    assert min(mx[0],c)-max(mn[0],a)<=1e-8 or min(mx[1],d)-max(mn[1],b)<=1e-8,(r['id'],typ);guardTests+=1
 # Exact native OBB containment in world, not just approximate UV bounds.
 y=2*math.atan2(src['rot']['y'],src['rot']['w']);co,si=math.cos(y),math.sin(y);dd=Vworld-np.array(src['center']);test=np.column_stack((dd[:,0]*co-dd[:,2]*si,dd[:,1],dd[:,0]*si+dd[:,2]*co));assert np.max(np.abs(test)-src['half'])<.003
 r.update(source={k:src[k] for k in ('piece','row','activePieceIndex','group','cell','center','half','rot','face','paint','meshHash','phase','coords','own')},areaM2=r['surfaceArea'],geometryHeld=r['guardHeld'],vertices=Vworld.astype(float).tolist(),verticesLocal=Vlocal.astype(float).tolist(),cellOrigin=src['origin'],triangles=tri.tolist(),uv=U.tolist(),normal=n.tolist(),cellMeshHash=src['cellMeshHash'],maxInwardDepth=float(dep.max()),topology='four exact stock local corners + constrained outer holes; shared bevel rims')
 cc=counter[r['design']];cc.update(sourceFaces=1,geometryCandidates=bool(r['pockets']),pockets=len(r['pockets']),candidateTriangles=len(tri),candidateVertices=len(Vworld),pocketM2=sum((z-x)*(w-y)*L*H for x,y,z,w in r['pockets']))
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(fits,separators=(',',':')).encode(),compresslevel=9))
receipt=dict(outerCornerWorldMaxErrorMeters=maxCornerError,actualSourceStockCornerComparisons=len(fits)*4,sourceFaces=len(fits),stockRadialTriangles=oldtri,newConstrainedCandidateTriangles=sum(len(r['triangles']) for r in fits),actualNonPlanarGuardRectangleChecks=guardTests,designs={k:dict(v) for k,v in counter.items()},localPrecisionHolds=precisionHolds,scope='H22 radial candidate constrained triangulation only; no new models or gameplay install. Every candidate reproduces actual native cell corner bytes; entire outer perimeter has four exact vertices. Retained profile surfaces share pocket edges; no gameplay integration.')
(P/'constrained-topology-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2),flush=True)
