"""Constrained face with rectangular relief voids; stock outer edge is exactly four native cell-space corners.
Earcut outer plane has no edge subdivision; the eight distinct pocket profile surfaces are inserted on shared hole rims.
This design explicitly replaces the larger strip-grid prototype (no claim of runtime mount)."""
from pathlib import Path
import sys,json,gzip,collections,hashlib,math,struct,subprocess,os
import numpy as np
P,W=map(Path,sys.argv[1:3]); data=json.load(gzip.open(P/'native-faces.json.gz'));sources={r['id']:r for r in data['targets']};fits=json.load(gzip.open(P/'placements.json.gz'));oldtri=sum(len(r['triangles']) for r in fits)
(W/'earcut-input.json').write_text(json.dumps([{'id':r['id'],'pockets':r['pockets']} for r in fits]))
subprocess.run(['node',str(P/'earcut-faces.mjs'),str(W/'earcut-input.json'),str(W/'earcut-results.json')],check=True)
outer=json.load(open(W/'earcut-results.json'));counter=collections.defaultdict(collections.Counter);maxCornerError=0;guardTests=0;conservativeHolds=[]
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
  A=[4+4*k+j for j in range(4)];mode=r['profile']
  # All back surfaces are parallel to the stock wall; every rebate is an architectural straight strip.
  # Distinct nested rectangular cross sections implement different useful cast/dado/cassette details.
  # Tier-specific straight section profiles: heavy foundation foot, lower deep rain-screen,
  # mid gallery belt, crown weather cap, narrow radial piers, occupied phase68 spandrels.
  profiles={
    'R01':[(.07,.22,.32),(.045,.055,1.)],
    'R02':[(.045,.14,.50),(.08,.030,.73),(.035,.065,1.)],
    'R03':[(.09,.043,.28),(.035,.06,.60),(.075,.032,1.)],
    'R04':[(.115,.055,.45),(.065,.11,1.)],
    'R05':[(.06,.085,.32),(.04,.065,1.)],
    'R06':[(.045,.17,.45),(.045,.035,.72),(.025,.025,1.)],
    'R07':[(.16,.045,.4),(.04,.03,1.)],
    'R08':[(.205,.055,.52),(.065,.055,1.)],
    'R09':[(.10,.11,.37),(.035,.05,1.)],
    'R10':[(.06,.15,.26),(.07,.075,.69),(.04,.04,1.)],
    'R11':[(0.055, 0.145, 0.24), (0.042, 0.032, 0.69), (0.025, 0.06, 1)],
    'R12':[(0.145, 0.042, 0.28), (0.055, 0.04, 0.58), (0.025, 0.07, 0.84), (0.03, 0.02, 1)],
    'R13':[(0.055, 0.105, 0.18), (0.025, 0.04, 0.43), (0.065, 0.035, 0.74), (0.045, 0.02, 1)],
    'R14':[(0.12, 0.085, 0.26), (0.035, 0.04, 0.42), (0.08, 0.025, 1)],
    'R15':[(0.058, 0.1, 0.33), (0.04, 0.022, 0.66), (0.032, 0.04, 1)],
    'R16':[(0.105, 0.038, 0.36), (0.05, 0.056, 0.74), (0.025, 0.02, 1)],
    'R17':[(0.04, 0.075, 0.22), (0.035, 0.02, 0.44), (0.045, 0.038, 0.72), (0.02, 0.025, 1)],
    'R18':[(0.13, 0.048, 0.33), (0.06, 0.035, 0.7), (0.022, 0.032, 1)],
    'R19':[(0.034, 0.13, 0.25), (0.052, 0.04, 0.58), (0.035, 0.025, 1)],
    'R20':[(0.105, 0.033, 0.32), (0.045, 0.05, 0.68), (0.065, 0.022, 1)],
    'R21':[(0.13, 0.04, 0.46), (0.045, 0.025, 1)],
    'R22':[(0.045, 0.12, 0.3), (0.075, 0.028, 0.54), (0.029, 0.06, 1)],
    'R23':[(0.13, 0.043, 0.25), (0.065, 0.025, 0.69), (0.033, 0.051, 1)],
    'R24':[(0.108, 0.034, 0.24), (0.03, 0.045, 0.48), (0.075, 0.025, 1)],
    'R25':[(0.15, 0.048, 0.24), (0.04, 0.029, 0.52), (0.04, 0.04, 0.76), (0.025, 0.02, 1)],
    'R26':[(0.052, 0.1, 0.42), (0.07, 0.042, 0.73), (0.03, 0.024, 1)],
    'R27':[(0.04, 0.13, 0.2), (0.04, 0.028, 0.48), (0.07, 0.045, 0.76), (0.025, 0.028, 1)],
    'R28':[(0.08, 0.056, 0.29), (0.04, 0.035, 0.52), (0.025, 0.07, 1)],
    'R31':[(0.072, 0.116, 0.22), (0.025, 0.042, 0.52), (0.06, 0.035, 0.81), (0.024, 0.029, 1)],
    'R32':[(0.155, 0.046, 0.23), (0.047, 0.029, 0.58), (0.05, 0.035, 0.82), (0.028, 0.022, 1)],
    'R33':[(0.048, 0.135, 0.26), (0.06, 0.038, 0.51), (0.028, 0.039, 0.76), (0.036, 0.022, 1)],
    'R34':[(0.035, 0.11, 0.21), (0.034, 0.026, 0.45), (0.065, 0.042, 0.76), (0.024, 0.035, 1)],
    'R35':[(0.065, 0.075, 0.31), (0.04, 0.027, 0.68), (0.033, 0.035, 1)],
    'R36':[(0.115, 0.03, 0.35), (0.075, 0.045, 0.66), (0.028, 0.022, 1)],
    'R37':[(0.066, 0.13, 0.24), (0.025, 0.043, 0.48), (0.045, 0.029, 0.77), (0.038, 0.033, 1)],
    'R38':[(0.04, 0.13, 0.22), (0.026, 0.045, 0.62), (0.023, 0.027, 1)],
    'R39':[(0.16, 0.04, 0.32), (0.035, 0.028, 0.61), (0.075, 0.047, 1)],
    'R40':[(0.053, 0.125, 0.22), (0.055, 0.024, 0.49), (0.028, 0.051, 0.77), (0.031, 0.034, 1)],
    'R41':[(0.054, 0.112, 0.27), (0.042, 0.037, 0.59), (0.027, 0.031, 1)],
    'R42':[(0.11, 0.046, 0.24), (0.055, 0.032, 0.55), (0.026, 0.064, 1)],
    'R43':[(0.046, 0.085, 0.24), (0.075, 0.03, 0.66), (0.024, 0.047, 1)],
    'R44':[(0.06, 0.102, 0.35), (0.047, 0.045, 0.69), (0.032, 0.029, 1)],
    'R45':[(0.12, 0.035, 0.35), (0.04, 0.027, 0.72), (0.058, 0.04, 1)],
    'R46':[(0.044, 0.1, 0.28), (0.07, 0.025, 0.58), (0.028, 0.044, 1)],
    'R47':[(0.06, 0.12, 0.22), (0.036, 0.033, 0.49), (0.06, 0.029, 0.76), (0.025, 0.035, 1)],
    'R48':[(0.13, 0.048, 0.26), (0.04, 0.035, 0.57), (0.065, 0.022, 1)],
    'R49':[(0.054, 0.107, 0.23), (0.046, 0.03, 0.62), (0.038, 0.045, 1)],
    'R50':[(0.108, 0.045, 0.23), (0.04, 0.032, 0.48), (0.054, 0.033, 0.76), (0.023, 0.025, 1)],
    'R51':[(0.115, 0.045, 0.3), (0.045, 0.035, 0.7), (0.028, 0.04, 1)],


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
 if np.min(cr@n)<=1e-8 or len(set(tuple(sorted(t)) for t in tri))!=len(tri):
  # Never publish a degenerate constrained face. Revert whole source face to exact stock corner geometry.
  assert r['pockets'],(r['id'],np.min(cr@n))
  conservativeHolds.append({'id':r['id'],'source':r['source'],'rejectedPocketCount':len(r['pockets']),'minimumProjectedLocalArea':float(np.min(cr@n)),'reason':'Constrained triangulation zero/tiny projected local area or duplicate triangle; entire geometry held stock'})
  r['pockets']=[];r['preTriangulationHeld']=True;U=np.asarray([[0,0],[1,0],[1,1],[0,1]],float);dep=np.zeros(4);Vlocal=C0.astype(np.float32);Vworld=(Vlocal+O.astype(np.float32)).astype(np.float32)
  tri=np.asarray([[0,1,2],[0,2,3]],int);cr=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]]);flip=cr@n<0;tri[flip]=tri[flip,::-1];cr=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]])
 assert np.min(cr@n)>1e-8,(r['id'],np.min(cr@n));assert len(set(tuple(sorted(t)) for t in tri))==len(tri)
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
 r.update(vertices=Vworld.astype(float).tolist(),verticesLocal=Vlocal.astype(float).tolist(),cellOrigin=src['origin'],triangles=tri.tolist(),uv=U.tolist(),normal=n.tolist(),cellMeshHash=src['cellMeshHash'],maxInwardDepth=float(dep.max()),topology='four exact stock local corners + constrained outer holes; shared bevel rims')
 cc=counter[r['design']];cc.update(sourceFaces=1,geometryCandidates=bool(r['pockets']),pockets=len(r['pockets']),candidateTriangles=len(tri),candidateVertices=len(Vworld),pocketM2=sum((z-x)*(w-y)*L*H for x,y,z,w in r['pockets']))
(P/'pretriangulation-hold-receipt.json').write_text(json.dumps(conservativeHolds,indent=2)+'\n')
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(fits,separators=(',',':')).encode(),compresslevel=9))
receipt=dict(outerCornerWorldMaxErrorMeters=maxCornerError,actualSourceStockCornerComparisons=len(fits)*4,sourceFaces=len(fits),oldFullStripCandidateTriangles=oldtri,newConstrainedCandidateTriangles=sum(len(r['triangles']) for r in fits),actualNonPlanarGuardRectangleChecks=guardTests,designs={k:dict(v) for k,v in counter.items()},scope='Candidate constrained triangulation only. Every candidate reproduces actual native cell corner bytes; entire outer perimeter has four exact vertices. Retained profile surfaces share pocket edges; no gameplay integration.')
(P/'constrained-topology-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2),flush=True)
# Re-use the validated binary exporter function, without launching the full build.
src=(P/'build.py').read_text();exec(src[src.index('def glb('):src.index('def bake(')])
reps=[]
for name in counter:
 subset=[r for r in fits if r['design']==name and r['pockets']]
 if not subset:continue
 rep=max(subset,key=lambda r:sum((c-x)*(d-y)*r['areaM2'] for x,y,c,d in r['pockets']))
 path=P/(name+'.glb');reps.append({'file':path.name,'faceId':rep['id'],'source':rep['source'],'design':name,**glb(rep,path)})
(P/'representatives.json').write_text(json.dumps(reps,indent=2)+'\n')
