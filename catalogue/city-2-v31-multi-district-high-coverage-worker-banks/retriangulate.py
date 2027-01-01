"""Constrained face with rectangular relief voids; stock outer edge is exactly four native cell-space corners.
Earcut outer plane has no edge subdivision; the distinct pocket profile surfaces are inserted on shared hole rims.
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
   # Tall skinned partywall: T-web core, shallow vertical crossbar, 4 corners + 4 interior nodes.
   B=inner(a,b,c,d,.11,[.18,.18,.42,.42]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   E=add(aa+(cc-aa)*.24,bb+(dd-bb)*.34,.96);K=add(aa+(cc-aa)*.76,bb+(dd-bb)*.34,.96)
   I=add(aa+(cc-aa)*.66,bb+(dd-bb)*.77,.84);T=add(aa+(cc-aa)*.34,bb+(dd-bb)*.77,.84)
   M=add((aa+cc)*.5,bb+(dd-bb)*.61,.42)
   F.extend([[B[0],B[1],K],[B[0],K,E],[B[1],B[2],I],[B[1],I,K],[B[2],B[3],T],[B[2],T,I],[B[3],B[0],E],[B[3],E,T],[E,K,M],[K,I,M],[I,T,M],[T,E,M]])
  elif mode=='v':
   # Lower skinned face: diagonal asymmetric flute divided into a deep groove and shoulder.
   B=inner(a,b,c,d,.105,[.22,.22,.44,.44]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   E=add(aa+(cc-aa)*.22,bb+(dd-bb)*.24,.97)
   T=add(aa+(cc-aa)*.38,bb+(dd-bb)*.78,.94)
   K=add(aa+(cc-aa)*.70,bb+(dd-bb)*.55,.38)
   F.extend([[B[0],B[1],E],[B[1],K,E],[B[1],B[2],K],[B[2],B[3],T],[B[2],T,K],[B[3],B[0],E],[B[3],E,T],[E,K,T]])
  elif mode=='k':
   # Phase64 fold: offset inner frame with two distinct sill heights and one asymmetrically deep chamber.
   B=inner(a,b,c,d,.13,[.25,.25,.48,.48]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   G=inner(aa,bb,cc,dd,.08,[.46,.56,.87,.94]);ring(B,G)
   aa,bb=uv[G[0]];cc,dd=uv[G[2]]
   E=add(aa+(cc-aa)*.27,(bb+dd)*.5,.95);K=add(aa+(cc-aa)*.72,(bb+dd)*.5,.69)
   F.extend([[G[0],G[1],K],[G[0],K,E],[G[1],G[2],K],[G[2],G[3],E],[G[2],E,K],[G[3],G[0],E]])
  elif mode=='w':
   # Guarded medium-shell octagon: clip corners progressively; two-level crossed interior.
   B=inner(a,b,c,d,.12,[.15,.21,.45,.42]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   dx=(cc-aa)*.17;dy=(dd-bb)*.17;ll=aa+dx*.4;rr=cc-dx*.4;tt=bb+dy*.4;bt=dd-dy*.4
   G=[add(ll+dx,tt,.74),add(rr-dx,tt,.74),add(rr,tt+dy,.52),add(rr,bt-dy,.91),add(rr-dx,bt,.92),add(ll+dx,bt,.86),add(ll,bt-dy,.64),add(ll,tt+dy,.58)]
   for j in range(4):
    k2=(j+1)%4;F.extend([[B[j],G[(j*2-1)%8],G[j*2]],[B[j],B[k2],G[(j*2+1)%8]],[B[j],G[(j*2+1)%8],G[j*2]]])
   Q=add((ll+rr)*.5,(tt+bt)*.5,.97)
   F.extend([[G[j],G[(j+1)%8],Q] for j in range(8)])
  elif mode=='c':
   # Long shallow shell: curved-looking horizontal camber with three off-axis nodes.
   B=inner(a,b,c,d,.09,[.28,.28,.64,.64]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   E=add(aa+(cc-aa)*.24,bb+(dd-bb)*.46,.91);G=add(aa+(cc-aa)*.5,bb+(dd-bb)*.34,.57);T=add(aa+(cc-aa)*.76,bb+(dd-bb)*.46,.91)
   F.extend([[B[0],B[1],G],[B[0],G,E],[B[1],B[2],T],[B[1],T,G],[B[2],B[3],T],[B[3],E,T],[B[3],B[0],E],[E,G,T]])
  elif mode=='s':
   # Narrow phase72/75: crossed diagonal rib on two nested frames with opposite step heights.
   B=inner(a,b,c,d,.10,[.20,.27,.42,.40]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   G=inner(aa,bb,cc,dd,.075,[.68,.89,.76,.93]);ring(B,G)
   aa,bb=uv[G[0]];cc,dd=uv[G[2]]
   RIB=add((aa+cc)*.5,(bb+dd)*.5,.41)
   F.extend([[G[j],G[(j+1)%4],RIB] for j in range(4)])
  elif mode=='a':
   # Compact house gable-like inward diamond, four shoulder facets and a recessed sloped midface.
   B=inner(a,b,c,d,.14,[.21,.24,.52,.44]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];mu=(aa+cc)*.5;mv=(bb+dd)*.5
   G=[add(mu,bb+(dd-bb)*.13,.68),add(cc-(cc-aa)*.11,mv,.85),add(mu,dd-(dd-bb)*.17,.96),add(aa+(cc-aa)*.13,mv,.69)]
   for j in range(4):
    jj=(j+1)%4;F.extend([[B[j],B[jj],G[j]],[B[j],G[j],G[(j-1)%4]]])
   Q=add(mu+(cc-aa)*.08,mv,.92);F.extend([[G[j],G[(j+1)%4],Q] for j in range(4)])
  elif mode=='b':
   # Long tower flutes, two nested shoulder rings and two deep off-centre vertical bars.
   B=inner(a,b,c,d,.12,[.20,.21,.43,.43]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   G=inner(aa,bb,cc,dd,.08,[.55,.60,.82,.83]);ring(B,G)
   aa,bb=uv[G[0]];cc,dd=uv[G[2]]
   E=add(aa+(cc-aa)*.29,bb+(dd-bb)*.28,.98);K=add(aa+(cc-aa)*.70,bb+(dd-bb)*.33,.73);I=add(aa+(cc-aa)*.70,bb+(dd-bb)*.75,.68);T=add(aa+(cc-aa)*.30,bb+(dd-bb)*.76,.96)
   F.extend([[G[0],G[1],K],[G[0],K,E],[G[1],G[2],I],[G[1],I,K],[G[2],G[3],T],[G[2],T,I],[G[3],G[0],E],[G[3],E,T],[E,K,T],[K,I,T]])
  elif mode=='d':
   # Tall housing bank tapered hexagonal field; integral side returns plus central cross brace.
   B=inner(a,b,c,d,.15,[.18,.21,.45,.48]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]];dx=(cc-aa)*.19;dy=(dd-bb)*.15
   G=[add(aa+dx,bb+dy,.67),add(cc-dx,bb+dy,.69),add(cc-dx*.4,bb+(dd-bb)*.48,.53),add(cc-dx,dd-dy,.93),add(aa+dx,dd-dy,.91),add(aa+dx*.4,bb+(dd-bb)*.48,.59)]
   F.extend([[B[0],B[1],G[1]],[B[0],G[1],G[0]],[B[1],B[2],G[2]],[B[1],G[2],G[1]],[B[2],G[3],G[2]],[B[2],B[3],G[4]],[B[2],G[4],G[3]],[B[3],B[0],G[5]],[B[3],G[5],G[4]],[B[0],G[0],G[5]]])
   M=add((aa+cc)*.5,(bb+dd)*.5,.73);F.extend([[G[j],G[(j+1)%6],M] for j in range(6)])
  elif mode=='e':
   # Raked upper bank: asymmetrical inner chamber and five-node inclined ridge.
   B=inner(a,b,c,d,.14,[.24,.26,.47,.41]);ring(A,B)
   aa,bb=uv[B[0]];cc,dd=uv[B[2]]
   G=inner(aa,bb,cc,dd,.08,[.65,.56,.90,.79]);ring(B,G)
   aa,bb=uv[G[0]];cc,dd=uv[G[2]]
   E=add(aa+(cc-aa)*.24,bb+(dd-bb)*.24,.96);K=add(aa+(cc-aa)*.76,bb+(dd-bb)*.30,.72);I=add(aa+(cc-aa)*.68,bb+(dd-bb)*.75,.98);T=add(aa+(cc-aa)*.32,bb+(dd-bb)*.70,.65);M=add(aa+(cc-aa)*.48,bb+(dd-bb)*.52,.78)
   F.extend([[G[0],G[1],K],[G[0],K,E],[G[1],G[2],I],[G[1],I,K],[G[2],G[3],T],[G[2],T,I],[G[3],G[0],E],[G[3],E,T],[E,K,M],[K,I,M],[I,T,M],[T,E,M]])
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
receipt=dict(outerCornerWorldMaxErrorMeters=maxCornerError,actualSourceStockCornerComparisons=len(fits)*4,sourceFaces=len(fits),oldFullStripCandidateTriangles=oldtri,newConstrainedCandidateTriangles=sum(len(r['triangles']) for r in fits),actualNonPlanarGuardRectangleChecks=guardTests,designs={k:dict(v) for k,v in counter.items()},scope='Candidate constrained triangulation only. Every candidate reproduces actual native cell corner bytes; entire outer perimeter has four exact vertices. Distinct profile surfaces share pocket edges; no gameplay integration.')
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
