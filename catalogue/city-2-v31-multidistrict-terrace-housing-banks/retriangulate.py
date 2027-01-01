"""Constrained face with rectangular relief voids; stock outer edge is exactly four native cell-space corners.
Earcut outer plane has no edge subdivision; the seven distinct pocket profile surfaces are inserted on shared hole rims.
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
  if mode=='h':
   # Continuous recessed drip channel in the thin terrace. Long asymmetric
   # inner strip, bevel, two geometry steps, no cuts through the retained slab.
   B=inner(a,b,c,d,.036,[.24,.24,.72,.72]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   G=inner(aa,bb,cc,dd,.021,[.52,.52,1.,1.]);ring(B,G)
   F.extend([[G[0],G[1],G[2]],[G[0],G[2],G[3]]])
  elif mode=='l':
   # Landing slab drain nose: short sloped rectangular slot with two nested offset steps.
   B=inner(a,b,c,d,.060,[.12,.30,.72,.76]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   G=inner(aa,bb,cc,dd,.038,[.51,.71,.98,.92]);ring(B,G)
   F.extend([[G[0],G[1],G[3]],[G[1],G[2],G[3]]])
  elif mode=='v':
   # Pilaster spine: recessed taper with three asymmetrically spaced deep nodes.
   B=inner(a,b,c,d,.15,[.18,.20,.52,.52]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   E=add(aa+(cc-aa)*.50,bb+(dd-bb)*.25,.95);G=add(aa+(cc-aa)*.40,bb+(dd-bb)*.52,.52);T=add(aa+(cc-aa)*.55,bb+(dd-bb)*.77,.94)
   F.extend([[B[0],B[1],E],[B[1],G,E],[B[1],B[2],T],[B[1],T,G],[B[2],B[3],T],[B[3],G,T],[B[3],B[0],E],[B[3],E,G]])
  elif mode=='k':
   # Return buttress fold: large stepped chamber with sloped diagonal plane (2 rings, 2 back facets).
   B=inner(a,b,c,d,.20,[.24,.36,.61,.42]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   G=inner(aa,bb,cc,dd,.08,[.64,.89,.97,.82]);ring(B,G)
   E=add(aa+(cc-aa)*.48,bb+(dd-bb)*.52,.94)
   F.extend([[G[j],G[(j+1)%4],E] for j in range(4)])
  elif mode=='w':
   # Blind backwall two offset fold chambers; shallow transverse ridge maintains pier rhythm.
   B=inner(a,b,c,d,.15,[.28,.28,.52,.52]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   G=inner(aa,bb,cc,dd,.07,[.44,.51,.77,.58]);ring(B,G)
   aa,bb=uv[G[0]];cc,dd=uv[G[2]]
   E=add(aa+(cc-aa)*.26,bb+(dd-bb)*.43,.91);T=add((aa+cc)*.5,bb+(dd-bb)*.34,.55);K=add((aa+cc)*.5,bb+(dd-bb)*.66,.58);I=add(aa+(cc-aa)*.74,bb+(dd-bb)*.57,.96)
   F.extend([[G[0],G[1],T],[G[0],T,E],[G[0],E,G[3]],[G[3],E,K],[G[3],K,G[2]],[G[2],K,I],[G[2],I,G[1]],[G[1],I,T],[T,I,K],[T,K,E]])
  elif mode=='s':
   # Guarded home spandrel: true octagonal inner chamfer, eight display facets over a stepless source outer perimeter.
   B=inner(a,b,c,d,.14,[.16,.19,.40,.38]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   xx=(cc-aa)*.16;yy=(dd-bb)*.16;ll=aa+xx*.5;rr=cc-xx*.5;tt=bb+yy*.5;bt=dd-yy*.5
   G=[add(ll+xx,tt,.65),add(rr-xx,tt,.72),add(rr,tt+yy,.83),add(rr,bt-yy,.92),add(rr-xx,bt,.97),add(ll+xx,bt,.94),add(ll,bt-yy,.86),add(ll,tt+yy,.74)]
   for j in range(4):
    k2=(j+1)%4;F.extend([[B[j],G[(j*2-1)%8],G[j*2]],[B[j],B[k2],G[(j*2+1)%8]],[B[j],G[(j*2+1)%8],G[j*2]]])
   E=add((ll+rr)*.5,(tt+bt)*.5,.98);F.extend([[G[j],G[(j+1)%8],E] for j in range(8)])
  elif mode=='t':
   # Four corners step to a continuous inward diamond web, not a rectangular folded chamber.
   B=inner(a,b,c,d,.105,[.18,.29,.21,.31]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];du=cc-aa;dv=dd-bb
   G=[add(aa+du*.5,bb+dv*.12,.68),add(aa+du*.88,bb+dv*.5,.92),add(aa+du*.5,bb+dv*.88,.78),add(aa+du*.12,bb+dv*.5,.98)]
   for j in range(4):
    k=(j+1)%4;F.extend([[B[j],B[k],G[j]],[B[k],G[k],G[j]]])
   Cc=add(aa+du*.5,bb+dv*.5,.42);F.extend([[G[j],G[(j+1)%4],Cc] for j in range(4)])
  elif mode=='c':
   B=inner(a,b,c,d,.16,[.36,.36,.25,.25]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];du=cc-aa;dv=dd-bb
   # stepped three transverse courses, broad contrasting diagonal profile.
   G=[add(aa+du*.22,bb+dv*.25,.84),add(aa+du*.78,bb+dv*.25,.84),add(aa+du*.78,bb+dv*.75,.96),add(aa+du*.22,bb+dv*.75,.96)];ring(B,G)
   E=add(aa+du*.5,bb+dv*.37,.65);K=add(aa+du*.5,bb+dv*.63,.76)
   F.extend([[G[0],G[1],E],[G[1],G[2],K],[G[1],K,E],[G[2],G[3],K],[G[3],G[0],E],[G[3],E,K]])
  elif mode=='b':
   B=inner(a,b,c,d,.095,[.20,.20,.45,.45]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   E=add(aa+(cc-aa)*.25,bb+(dd-bb)*.5,.95);K=add(aa+(cc-aa)*.75,bb+(dd-bb)*.5,.88)
   F.extend([[B[0],B[1],K],[B[0],K,E],[B[1],B[2],K],[B[2],B[3],E],[B[2],E,K],[B[3],B[0],E]])
  elif mode=='x':
   # Paired opposing folded U chambers with offset central split spine.
   B=inner(a,b,c,d,.12,[.18,.22,.46,.38]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];du=cc-aa;dv=dd-bb
   G=inner(aa,bb,cc,dd,.06,[.62,.82,.69,.93]);ring(B,G)
   aa,bb=uv[G[0]];cc,dd=uv[G[2]];du=cc-aa;dv=dd-bb
   T=add(aa+du*.37,bb+dv*.32,.98);U=add(aa+du*.60,bb+dv*.63,.45);V=add(aa+du*.34,bb+dv*.80,.93)
   F.extend([[G[0],G[1],T],[G[1],U,T],[G[1],G[2],U],[G[2],V,U],[G[2],G[3],V],[G[3],G[0],T],[G[3],T,V],[T,U,V]])
  elif mode=='y':
   # Upper slanted load-transfer ramp backed by a lighter broad split return.
   B=inner(a,b,c,d,.17,[.21,.39,.20,.35]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   G=inner(aa,bb,cc,dd,.07,[.51,.98,.78,.69]);ring(B,G)
   F.extend([[G[0],G[1],G[3]],[G[1],G[2],G[3]]])
  elif mode=='z':
   # Six-point offset triangular spine, preserve continuous outer corners.
   B=inner(a,b,c,d,.12,[.15,.21,.39,.30]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];du=cc-aa;dv=dd-bb
   E=add(aa+du*.30,bb+dv*.28,.94);K=add(aa+du*.67,bb+dv*.44,.62);I=add(aa+du*.44,bb+dv*.72,.98)
   F.extend([[B[0],B[1],E],[B[1],K,E],[B[1],B[2],K],[B[2],I,K],[B[2],B[3],I],[B[3],B[0],E],[B[3],E,I],[E,K,I]])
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
receipt=dict(outerCornerWorldMaxErrorMeters=maxCornerError,actualSourceStockCornerComparisons=len(fits)*4,sourceFaces=len(fits),oldFullStripCandidateTriangles=oldtri,newConstrainedCandidateTriangles=sum(len(r['triangles']) for r in fits),actualNonPlanarGuardRectangleChecks=guardTests,designs={k:dict(v) for k,v in counter.items()},scope='Candidate constrained triangulation only. Every candidate reproduces actual native cell corner bytes; entire outer perimeter has four exact vertices. Seven profile surfaces share pocket edges; no gameplay integration.')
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
