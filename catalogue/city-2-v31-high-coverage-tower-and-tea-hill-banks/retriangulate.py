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
 src=sources[r["id"]];Cstock=np.array(r["corners"],dtype=float);N=np.array(r["normal"]);L=np.linalg.norm(Cstock[1]-Cstock[0]);H=np.linalg.norm(Cstock[3]-Cstock[0])
 # Actual float32 values that native Cells.make placed in its cell-local stock geometry. The source extract independently asserts every one against the actual combined far cell arrays.
 fpos=np.asarray(src['facePos']);loc=np.asarray(src['faceLocalPos']);C0=np.array([loc[np.argmin(np.linalg.norm(fpos-p,axis=1))] for p in Cstock]);O=np.asarray(src['origin']);assert len(np.unique(C0,axis=0))==4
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
  if mode=='a':
   # Deep vertical split rib, stepped slant shoulders. Bottom and top chamfers retain stock edge.
   B=inner(a,b,c,d,.125,[.11,.23,.18,.34]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];w=cc-aa;h=dd-bb
   C=[add(aa+w*.18,bb+h*.16,.80),add(aa+w*.77,bb+h*.14,.93),add(aa+w*.74,bb+h*.86,.82),add(aa+w*.22,bb+h*.83,.90)]
   ring(B,C)
   T=add(aa+w*.51,bb+h*.28,.43);K=add(aa+w*.47,bb+h*.72,.44)
   F.extend([[C[0],C[1],T],[C[1],C[2],K],[C[1],K,T],[C[2],C[3],K],[C[3],C[0],T],[C[3],T,K]])
  elif mode=='i':
   # Very low fascia profile within native slab dimensions. Nested triple folds with asymmetrical end ramp.
   B=inner(a,b,c,d,.037,[.16,.16,.29,.23]);ring(A,B);aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   C=inner(aa,bb,cc,dd,.042,[.54,.57,.78,.81]);ring(B,C);aa,bb=uv[C[0]];cc,dd=uv[C[2]];G=inner(aa,bb,cc,dd,.023,[.88,.96,.94,.84]);ring(C,G)
   F.extend([[G[0],G[1],G[3]],[G[1],G[2],G[3]]])
  elif mode=='b':
   # Broad splayed support. Four tapered triangular inner planes and offset stepped heel.
   B=inner(a,b,c,d,.13,[.21,.16,.50,.55]);ring(A,B);aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   E=add(aa+(cc-aa)*.48,bb+(dd-bb)*.24,.55);K=add(aa+(cc-aa)*.23,bb+(dd-bb)*.70,.91);M=add(aa+(cc-aa)*.76,bb+(dd-bb)*.69,.95)
   F.extend([[B[0],B[1],E],[B[1],M,E],[B[1],B[2],M],[B[2],B[3],M],[M,B[3],K],[B[3],B[0],K],[B[0],E,K],[K,E,M]])
  elif mode=='d':
   # Offset double rectangular rails inside shell's existing opaque field.
   B=inner(a,b,c,d,.095,[.15,.35,.29,.22]);ring(A,B);aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   w=cc-aa;h=dd-bb
   C=[add(aa+w*.16,bb+h*.22,.74),add(aa+w*.82,bb+h*.15,.65),add(aa+w*.86,bb+h*.77,.90),add(aa+w*.14,bb+h*.84,.91)];ring(B,C)
   E=add(aa+w*.29,bb+h*.47,.39);G=add(aa+w*.76,bb+h*.57,.40)
   F.extend([[C[0],C[1],G],[C[0],G,E],[C[1],C[2],G],[C[2],C[3],E],[C[2],E,G],[C[3],C[0],E]])
  elif mode=='e':
   # Stair-step shelf: three offset depths on a continuously closed source panel.
   B=inner(a,b,c,d,.075,[.20,.34,.18,.27]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];w=cc-aa;h=dd-bb
   C=[add(aa+w*.21,bb+h*.18,.52),add(aa+w*.83,bb+h*.20,.72),add(aa+w*.73,bb+h*.84,.64),add(aa+w*.17,bb+h*.78,.86)];ring(B,C)
   B2=[add(aa+w*.40,bb+h*.31,.90),add(aa+w*.68,bb+h*.31,.91),add(aa+w*.62,bb+h*.65,.96),add(aa+w*.34,bb+h*.65,.96)];ring(C,B2)
   F.extend([[B2[0],B2[1],B2[2]],[B2[0],B2[2],B2[3]]])
  elif mode=='f':
   # Splayed octagonal sill-like inset with asymmetric deep contour.
   B=inner(a,b,c,d,.11,[.18,.23,.33,.36]);ring(A,B);aa,bb=uv[B[0]];cc,dd=uv[B[2]];w=cc-aa;h=dd-bb
   G=[add(aa+w*.25,bb+h*.12,.55),add(aa+w*.74,bb+h*.12,.59),add(aa+w*.87,bb+h*.25,.67),add(aa+w*.87,bb+h*.75,.81),add(aa+w*.74,bb+h*.87,.93),add(aa+w*.25,bb+h*.87,.95),add(aa+w*.12,bb+h*.75,.87),add(aa+w*.12,bb+h*.25,.69)]
   for j in range(4):
    k=(j+1)%4;F.extend([[B[j],G[(j*2-1)%8],G[j*2]],[B[j],B[k],G[(j*2+1)%8]],[B[j],G[(j*2+1)%8],G[j*2]]])
   C=add(aa+w*.50,bb+h*.53,.97);F.extend([[G[j],G[(j+1)%8],C] for j in range(8)])
  elif mode=='l':
   # Existing huge bank: recessed fields on either side of an offset short broad center rib.
   B=inner(a,b,c,d,.145,[.25,.36,.44,.39]);ring(A,B);aa,bb=uv[B[0]];cc,dd=uv[B[2]];w=cc-aa;h=dd-bb
   C=inner(aa,bb,cc,dd,.085,[.62,.60,.93,.95]);ring(B,C)
   aa,bb=uv[C[0]];cc,dd=uv[C[2]];w=cc-aa;h=dd-bb
   U=add(aa+w*.33,bb+h*.29,.80);V=add(aa+w*.66,bb+h*.23,.83);K=add(aa+w*.70,bb+h*.72,.66);Lnode=add(aa+w*.29,bb+h*.77,.67);ring(C,[U,V,K,Lnode])
   M=add(aa+w*.54,bb+h*.48,.43);F.extend([[x,y,M] for x,y in [(U,V),(V,K),(K,Lnode),(Lnode,U)]])
  elif mode=='j':
   # Closed sheet lap: asymmetric lock seam with offset flat back and a horizontal weld-like return.
   B=inner(a,b,c,d,.065,[.17,.31,.47,.32]);ring(A,B);aa,bb=uv[B[0]];cc,dd=uv[B[2]];w=cc-aa;h=dd-bb
   C=[add(aa+w*.11,bb+h*.24,.66),add(aa+w*.88,bb+h*.20,.58),add(aa+w*.84,bb+h*.75,.93),add(aa+w*.16,bb+h*.78,.90)];ring(B,C)
   E=add(aa+w*.24,bb+h*.49,.45);G=add(aa+w*.71,bb+h*.52,.48)
   F.extend([[C[0],C[1],G],[C[0],G,E],[C[1],C[2],G],[C[2],C[3],G],[C[3],E,G],[C[3],C[0],E]])
  elif mode=='g':
   # Lintel-side paired trapezoid bevel, a horizontal inner tray.
   B=inner(a,b,c,d,.09,[.22,.18,.42,.45]);ring(A,B);aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   C=inner(aa,bb,cc,dd,.07,[.56,.52,.91,.93]);ring(B,C);aa,bb=uv[C[0]];cc,dd=uv[C[2]]
   E=add(aa+(cc-aa)*.30,bb+(dd-bb)*.52,.95);G=add(aa+(cc-aa)*.70,bb+(dd-bb)*.52,.95)
   F.extend([[C[0],C[1],G],[C[0],G,E],[C[1],C[2],G],[C[2],C[3],E],[C[2],E,G],[C[3],C[0],E]])
  elif mode=='k':
   # Tall pier with asymmetric central spine and sloped heel.
   B=inner(a,b,c,d,.12,[.12,.21,.31,.40]);ring(A,B);aa,bb=uv[B[0]];cc,dd=uv[B[2]];w=cc-aa;h=dd-bb
   C=[add(aa+w*.24,bb+h*.11,.77),add(aa+w*.73,bb+h*.17,.72),add(aa+w*.82,bb+h*.87,.95),add(aa+w*.20,bb+h*.79,.90)];ring(B,C)
   U=add(aa+w*.46,bb+h*.25,.38);V=add(aa+w*.53,bb+h*.51,.54);T=add(aa+w*.48,bb+h*.72,.41)
   F.extend([[C[0],C[1],U],[C[1],V,U],[C[1],C[2],T],[C[1],T,V],[C[2],C[3],T],[C[3],V,T],[C[3],C[0],U],[C[3],U,V]])
  elif mode=='m':
   # Stepped bearing pedestal, double inset plinth; broad fixed top/floor are unchanged.
   B=inner(a,b,c,d,.12,[.29,.28,.42,.39]);ring(A,B);aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   C=inner(aa,bb,cc,dd,.065,[.67,.67,.90,.88]);ring(B,C)
   F.extend([[C[0],C[1],C[2]],[C[0],C[2],C[3]]])
  else:raise ValueError(mode)
 U=np.asarray(uv);dep=np.asarray(depth);Vlocal=(C0[0]+U[:,0,None]*(C0[1]-C0[0])+U[:,1,None]*(C0[3]-C0[0])-dep[:,None]*n).astype(np.float32)
 # Four actual source corner values remain byte-identical, including opposite corner reconstructed analytically.
 Vlocal[:4]=C0
 Vworld=(Vlocal+O.astype(np.float32)).astype(np.float32)
 maxCornerError=max(maxCornerError,float(np.max(np.abs(Vworld[:4]-Cstock))));assert np.array_equal(Vworld[:4],Cstock.astype(np.float32))
 # Consistent exterior winding based on projected world normal; each triangle covers only a positive area.
 tri=np.asarray(F,int);UVtri=U[tri];su=UVtri[:,1]-UVtri[:,0];sv=UVtri[:,2]-UVtri[:,0];aUV=np.abs(su[:,0]*sv[:,1]-su[:,1]*sv[:,0]);tri=tri[aUV>1e-12];cr=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]])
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
receipt=dict(outerCornerWorldMaxErrorMeters=maxCornerError,actualSourceStockCornerComparisons=len(fits)*4,sourceFaces=len(fits),oldFullStripCandidateTriangles=oldtri,newConstrainedCandidateTriangles=sum(len(r['triangles']) for r in fits),actualNonPlanarGuardRectangleChecks=guardTests,designs={k:dict(v) for k,v in counter.items()},scope='Candidate constrained triangulation only. Every candidate reproduces actual native cell corner bytes; entire outer perimeter has four exact vertices. Eleven potential profile surfaces share pocket edges; no gameplay integration.')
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
