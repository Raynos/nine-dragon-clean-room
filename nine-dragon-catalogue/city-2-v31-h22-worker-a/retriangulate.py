"""Constrained face with rectangular relief voids; stock outer edge is exactly four native cell-space corners.
Earcut outer plane has no edge subdivision; the eight distinct pocket profile surfaces are inserted on shared hole rims.
This design explicitly replaces the larger strip-grid prototype (no claim of runtime mount)."""
from pathlib import Path
import sys,json,gzip,collections,hashlib,math,struct,subprocess,os
import numpy as np
P,W=map(Path,sys.argv[1:3]); data=json.load(gzip.open(P/'native-faces.json.gz'));sources={r['id']:r for r in data['targets']};fits=json.load(gzip.open(P/'placements.json.gz'));oldtri=sum(len(r['triangles']) for r in fits)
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
    'R11':[(.04,.19,.24),(.13,.035,.65),(.03,.065,.82),(.05,.025,1.)],
    'R12':[(.045,.19,.24),(.065,.04,.61),(.032,.095,.83),(.045,.028,1.)],
    'R13':[(.10,.045,.29),(.035,.16,.62),(.085,.024,.82),(.032,.055,1.)],
    'R14':[(.16,.055,.27),(.045,.08,.64),(.065,.025,1.)],
    'R15':[(.032,.16,.16),(.072,.035,.48),(.041,.095,.75),(.025,.031,1.)],
    'R16':[(.055,.14,.39),(.045,.038,.76),(.035,.10,1.)],
    'R17':[(.18,.037,.46),(.045,.065,.79),(.038,.029,1.)],
    'R18':[(.11,.035,.34),(.038,.066,.63),(.065,.027,1.)],
    'R19':[(.035,.12,.25),(.08,.048,.50),(.043,.055,.82),(.025,.028,1.)],
    'R20':[(.14,.032,.31),(.065,.044,.70),(.025,.021,1.)],
    'R21':[(.043,.10,.31),(.033,.045,.72),(.025,.035,1.)],
    'R22':[(.07,.10,.29),(.038,.045,.68),(.04,.025,1.)],
    'R23':[(.11,.040,.24),(.04,.070,.48),(.065,.030,.85),(.025,.028,1.)],
    'R24':[(.13,.032,.48),(.043,.041,.76),(.028,.025,1.)],
    'R25':[(.035,.075,.35),(.035,.045,.69),(.02,.027,1.)],
    'R26':[(.033,.12,.26),(.055,.03,.62),(.03,.07,1.)],
    'R27':[(.038,.16,.24),(.060,.03,.48),(.028,.085,.78),(.025,.022,1.)],
    'R28':[(.040,.11,.32),(.055,.035,.71),(.029,.065,1.)],
    'R29':[(.15,.036,.31),(.028,.041,.70),(.031,.022,1.)],
    'R30':[(.065,.11,.31),(.045,.040,.65),(.028,.025,1.)],
    'R31':[(.12,.029,.27),(.035,.043,.64),(.025,.024,1.)],
    'R32':[(.16,.045,.26),(.045,.087,.51),(.09,.028,.79),(.035,.025,1.)],
    'R33':[(.045,.18,.20),(.085,.04,.53),(.032,.095,.79),(.035,.024,1.)],
    'R34':[(.16,.04,.22),(.045,.09,.52),(.085,.04,.83),(.03,.022,1.)],
    'R35':[(.18,.065,.28),(.035,.09,.59),(.08,.03,.81),(.04,.028,1.)],
    'R36':[(.033,.13,.21),(.069,.04,.48),(.04,.10,.78),(.025,.027,1.)],
    'R37':[(.04,.19,.24),(.065,.043,.56),(.038,.095,.84),(.045,.028,1.)],
    'R38':[(.105,.038,.36),(.055,.06,.65),(.058,.025,1.)],
    'R39':[(.038,.15,.24),(.082,.035,.60),(.025,.095,.81),(.034,.026,1.)],
    'R40':[(.048,.12,.25),(.064,.036,.57),(.029,.08,1.)],
    'R41':[(.13,.035,.31),(.036,.041,.65),(.033,.024,1.)],
    'R42':[(.12,.035,.21),(.044,.07,.52),(.07,.025,.84),(.025,.022,1.)],
    'R43':[(.037,.083,.32),(.038,.041,.74),(.02,.030,1.)],
    'R44':[(.16,.035,.31),(.045,.05,.68),(.035,.022,1.)],
    'R45':[(.041,.18,.17),(.065,.035,.51),(.032,.082,.82),(.025,.028,1.)],
    'R46':[(.18,.042,.26),(.032,.09,.52),(.075,.03,.84),(.027,.028,1.)],
    'R47':[(.043,.09,.26),(.043,.05,.60),(.02,.025,1.)],
    'R48':[(.15,.035,.34),(.055,.045,.76),(.026,.025,1.)],
    'R49':[(0.035, 0.2, 0.2), (0.092, 0.055, 0.56), (0.045, 0.085, 0.83), (0.025, 0.03, 1.0)],
    'R50':[(0.043, 0.15, 0.23), (0.05, 0.032, 0.61), (0.075, 0.055, 0.82), (0.022, 0.045, 1.0)],
    'R51':[(0.17, 0.042, 0.2), (0.04, 0.09, 0.44), (0.075, 0.025, 0.81), (0.036, 0.025, 1.0)],
    'R52':[(0.038, 0.165, 0.26), (0.07, 0.035, 0.61), (0.038, 0.08, 0.81), (0.03, 0.028, 1.0)],
    'R53':[(0.05, 0.13, 0.3), (0.065, 0.05, 0.72), (0.025, 0.035, 1.0)],
    'R54':[(0.19, 0.038, 0.24), (0.036, 0.06, 0.57), (0.081, 0.025, 0.83), (0.035, 0.03, 1.0)],
    'R55':[(0.16, 0.055, 0.19), (0.06, 0.075, 0.57), (0.072, 0.031, 0.84), (0.028, 0.025, 1.0)],
    'R56':[(0.028, 0.12, 0.22), (0.04, 0.042, 0.59), (0.033, 0.092, 0.81), (0.024, 0.025, 1.0)],
    'R57':[(0.055, 0.1, 0.27), (0.038, 0.085, 0.52), (0.042, 0.032, 0.86), (0.026, 0.025, 1.0)],
    'R58':[(0.041, 0.12, 0.26), (0.068, 0.03, 0.63), (0.032, 0.075, 1.0)],
    'R59':[(0.12, 0.035, 0.39), (0.048, 0.047, 0.72), (0.027, 0.025, 1.0)],
    'R60':[(0.045, 0.13, 0.16), (0.086, 0.04, 0.48), (0.036, 0.09, 0.78), (0.035, 0.03, 1.0)],
    'R61':[(0.13, 0.037, 0.29), (0.06, 0.06, 0.55), (0.063, 0.035, 0.8), (0.025, 0.025, 1.0)],
    'R62':[(0.04, 0.17, 0.24), (0.075, 0.031, 0.59), (0.042, 0.07, 0.85), (0.028, 0.026, 1.0)],
    'R63':[(0.043, 0.13, 0.29), (0.058, 0.035, 0.65), (0.028, 0.075, 1.0)],
    'R64':[(0.035, 0.145, 0.24), (0.073, 0.042, 0.53), (0.028, 0.085, 0.81), (0.027, 0.028, 1.0)],
    'R65':[(0.119, 0.035, 0.28), (0.055, 0.067, 0.63), (0.05, 0.028, 0.82), (0.025, 0.022, 1.0)],
    'R66':[(0.155, 0.041, 0.24), (0.038, 0.083, 0.58), (0.064, 0.031, 0.83), (0.027, 0.025, 1.0)],
    'R67':[(0.045, 0.085, 0.27), (0.041, 0.04, 0.63), (0.025, 0.029, 1.0)],
    'R68':[(0.155, 0.037, 0.34), (0.041, 0.059, 0.7), (0.029, 0.025, 1.0)],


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
 r.update(vertices=Vworld.astype(float).tolist(),verticesLocal=Vlocal.astype(float).tolist(),cellOrigin=src['origin'],triangles=tri.tolist(),uv=U.tolist(),normal=n.tolist(),cellMeshHash=src['cellMeshHash'],maxInwardDepth=float(dep.max()),topology='four exact stock local corners + constrained outer holes; shared bevel rims')
 cc=counter[r['design']];cc.update(sourceFaces=1,geometryCandidates=bool(r['pockets']),pockets=len(r['pockets']),candidateTriangles=len(tri),candidateVertices=len(Vworld),pocketM2=sum((z-x)*(w-y)*L*H for x,y,z,w in r['pockets']))
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(fits,separators=(',',':')).encode(),compresslevel=9))
receipt=dict(outerCornerWorldMaxErrorMeters=maxCornerError,actualSourceStockCornerComparisons=len(fits)*4,sourceFaces=len(fits),oldFullStripCandidateTriangles=oldtri,newConstrainedCandidateTriangles=sum(len(r['triangles']) for r in fits),actualNonPlanarGuardRectangleChecks=guardTests,designs={k:dict(v) for k,v in counter.items()},localPrecisionHolds=precisionHolds,scope='Candidate constrained triangulation only. Every candidate reproduces actual native cell corner bytes; entire outer perimeter has four exact vertices. Retained profile surfaces share pocket edges; no gameplay integration.')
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
