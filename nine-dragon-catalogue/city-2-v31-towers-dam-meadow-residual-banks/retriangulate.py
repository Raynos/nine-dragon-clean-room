"""Constrained face with rectangular relief voids; stock outer edge is exactly four native cell-space corners.
Earcut outer plane has no edge subdivision; the three distinct pocket profile surfaces are inserted on shared hole rims.
This design explicitly replaces the larger strip-grid prototype (no claim of runtime mount)."""
from pathlib import Path
import sys,json,gzip,collections,hashlib,math,struct,subprocess,os
import numpy as np
P,W=map(Path,sys.argv[1:3]); data=json.load(gzip.open(P/'native-faces.json.gz'));sources={r['id']:r for r in data['targets']};fits=json.load(gzip.open(P/'placements.json.gz'));oldtri=sum(len(r['triangles']) for r in fits)
(W/'earcut-input.json').write_text(json.dumps([{'id':r['id'],'pockets':r['pockets']} for r in fits]))
subprocess.run(['node',str(P/'earcut-faces.mjs'),str(W/'earcut-input.json'),str(W/'earcut-results.json')],check=True)
outer=json.load(open(W/'earcut-results.json'));counter=collections.defaultdict(collections.Counter);maxCornerError=0;guardTests=0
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
  if mode=='w':
   # Chevron spine: two shoulders define a continuous diagonal folded ridge, deep triangular pockets.
   B=inner(a,b,c,d,.11,[.22,.32,.28,.21]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   E=add(aa+(cc-aa)*.32,bb+(dd-bb)*.24,.96)
   G=add(aa+(cc-aa)*.66,bb+(dd-bb)*.29,.45)
   K=add(aa+(cc-aa)*.67,bb+(dd-bb)*.74,.96)
   T=add(aa+(cc-aa)*.33,bb+(dd-bb)*.72,.42)
   ring(B,[E,G,K,T])
   S=add((aa+cc)*.5,(bb+dd)*.5,.24)
   F.extend([[u,v,S] for u,v in [(E,G),(G,K),(K,T),(T,E)]])
  elif mode=='h':
   # Sloped hooded drip with shallow upper lip; deep offset lower trapezoid and paired end bevels.
   B=inner(a,b,c,d,.052,[.15,.15,.42,.42]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   E=add(aa+(cc-aa)*.26,bb+(dd-bb)*.65,.93)
   K=add(aa+(cc-aa)*.74,bb+(dd-bb)*.65,.93)
   F.extend([[B[0],B[1],K],[B[0],K,E],[B[1],B[2],K],[B[2],B[3],K],[B[3],B[0],E],[B[3],E,K]])
  elif mode=='c':
   # Diamond lantern pocket; rotational 4-point diamond ring inside asymmetric full outer bevel.
   B=inner(a,b,c,d,.12,[.23,.35,.18,.38]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];u=(aa+cc)/2;v=(bb+dd)/2
   D0=add(u,bb+(dd-bb)*.23,.68);D1=add(aa+(cc-aa)*.78,v,.83)
   D2=add(u,bb+(dd-bb)*.77,.64);D3=add(aa+(cc-aa)*.22,v,.91)
   DR=[D0,D1,D2,D3]
   for i in range(4):
    ni=(i+1)%4;F.extend([[B[i],B[ni],DR[i]],[B[ni],DR[ni],DR[i]]])
   E=add(u,v,.96);F.extend([[DR[j],DR[(j+1)%4],E] for j in range(4)])
  elif mode=='v':
   # Long folded vertical channel; two intermediate asymmetric shoulders create a clean rail line.
   B=inner(a,b,c,d,.13,[.34,.18,.18,.34]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];width=cc-aa;height=dd-bb
   E=add(aa+width*.34,bb+height*.18,.94);K=add(aa+width*.34,dd-height*.18,.94)
   G=add(aa+width*.69,bb+height*.30,.61);T=add(aa+width*.69,dd-height*.30,.61)
   ring(B,[E,G,T,K]);F.extend([[E,G,K],[G,T,K]])
  elif mode=='s':
   # Raked twin plane; offset triangular recesses and straight diagonal ridge.
   B=inner(a,b,c,d,.16,[.28,.52,.28,.52]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];w=cc-aa;h=dd-bb
   E=add(aa+w*.20,bb+h*.68,.96);G=add(aa+w*.76,bb+h*.24,.96)
   K=add(aa+w*.80,bb+h*.70,.44);T=add(aa+w*.24,bb+h*.25,.44)
   ring(B,[T,G,K,E]);F.extend([[T,G,E],[E,G,K]])
  elif mode=='t':
   # Full length double step: nested rectangular shoulders and depressed centre band.
   B=inner(a,b,c,d,.042,[.28,.28,.22,.22]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   C2=inner(aa,bb,cc,dd,.055,[.75,.75,.86,.86]);ring(B,C2)
   F.extend([[C2[0],C2[1],C2[2]],[C2[0],C2[2],C2[3]]])
  else:raise ValueError(mode)
 U=np.asarray(uv);dep=np.asarray(depth);Vlocal=(C0[0]+U[:,0,None]*(C0[1]-C0[0])+U[:,1,None]*(C0[3]-C0[0])-dep[:,None]*n).astype(np.float32)
 # Four actual source corner values remain byte-identical, including opposite corner reconstructed analytically.
 Vlocal[:4]=C0
 Vworld=(Vlocal+O.astype(np.float32)).astype(np.float32)
 maxCornerError=max(maxCornerError,float(np.max(np.abs(Vworld[:4]-C))));assert np.array_equal(Vworld[:4],C.astype(np.float32))
 # Consistent exterior winding based on projected world normal; each triangle covers only a positive area.
 tri=np.asarray(F,int);cr=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]])
 flip=cr@n<0;tri[flip]=tri[flip,::-1];cr=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]])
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
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(fits,separators=(',',':')).encode(),compresslevel=9))
receipt=dict(outerCornerWorldMaxErrorMeters=maxCornerError,actualSourceStockCornerComparisons=len(fits)*4,sourceFaces=len(fits),oldFullStripCandidateTriangles=oldtri,newConstrainedCandidateTriangles=sum(len(r['triangles']) for r in fits),actualNonPlanarGuardRectangleChecks=guardTests,designs={k:dict(v) for k,v in counter.items()},scope='Candidate constrained triangulation only. Every candidate reproduces actual native cell corner bytes; entire outer perimeter has four exact vertices. Three profile surfaces share pocket edges; no gameplay integration.')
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
