from pathlib import Path
import sys,json,gzip,collections,math,subprocess
import numpy as np
P,W=map(Path,sys.argv[1:3]);data=json.load(gzip.open(P/'fit-planned.json.gz'))
(W/'earcut.json').write_text(json.dumps([{'id':r['id'],'pockets':r['pockets']} for r in data]))
subprocess.run(['node',str(Path(__file__).parent/'earcut-faces.mjs'),str(W/'earcut.json'),str(W/'earcut-result.json')],check=True)
outer=json.load(open(W/'earcut-result.json'));records=[];holds=[];stats=collections.Counter()
def overlap(a,b,c,d):return min(b[0],d[0])-max(a[0],c[0])>1e-9 and min(b[1],d[1])-max(a[1],c[1])>1e-9
def build(r,forced=False):
 C=np.asarray(r['corners']);C0=np.asarray(r['cornersLocal']);O=np.asarray(r['cellOrigin']);N=np.asarray(r['normal'])
 L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0]);n=np.cross(C0[1]-C0[0],C0[3]-C0[0]);n/=np.linalg.norm(n);n*=1 if n@N>0 else -1
 D=r['depth'];mode=r['program']['variant'];ori=r['program']['axis'];q=outer[str(r['id'])]
 pockets=[] if forced else r['pockets']
 uv=[(0,0),(1,0),(1,1),(0,1)] if forced else [tuple(x) for x in q['uv']];dep=[0.]*len(uv);F=[[0,1,2],[0,2,3]] if forced else np.reshape(q['idx'],(-1,3)).tolist()
 def add(u,v,z):
  idx=len(uv);uv.append((u,v));dep.append(D*z);return idx
 def ring(A,B):
  for i in range(4):
   j=(i+1)%4;F.extend([[A[i],A[j],B[j]],[A[i],B[j],B[i]]])
 for k,(a,b,c,d) in enumerate(pockets):
  A=[4+4*k+j for j in range(4)]
  # Actual architectural profiles: different ring counts, direction, stepped/canted/saddle panels and asymmetric wall-depth transitions. 
  # They are not just rescaled boxes; exact stock rectangle boundaries remain.
  if mode in (1,7,17,27): prof=[(.075,.12,.22),(.08,.06,.55),(.03,.09,.83),(.04,.03,1)]
  elif mode in (5,6,14,20,24):prof=[(.12,.09,.38),(.05,.05,1)]
  elif mode in (3,13,22,25,28):prof=[(.05,.11,.28),(.025,.045,.63),(.095,.025,1)]
  elif mode in (2,9,11,15,19,21,26):prof=[(.16,.045,.25),(.06,.025,.55),(.04,.075,1)]
  elif mode in (4,8,16,18):prof=[(.075,.035,.20),(.04,.1,.78),(.03,.025,1)]
  elif mode in (10,23):prof=[(.07,.09,.52),(.035,.035,1)]
  else:prof=[(.09,.06,.32),(.045,.045,.69),(.03,.065,1)]
  aa,bb,cc,dd=a,b,c,d
  for i,(sx,sy,depth) in enumerate(prof):
   dx=min(sx/L,(cc-aa)*.17);dy=min(sy/H,(dd-bb)*.17)
   # lateral asymmetry: insets unequal to make tapered cast jambs and structural ledges.
   shift=(.28 if mode in (4,8,12,16,28) else -.23 if mode in (15,19,21) else 0)
   aa+=dx*(1+shift);cc-=dx*(1-shift);bb+=dy*(1-shift);dd-=dy*(1+shift)
   zz=[depth]*4
   if i==len(prof)-1:
    if mode in (4,8,18,28):zz=[depth*.35,depth,depth,depth*.35]
    elif mode in (7,11,15,21):zz=[depth*.40,depth*.40,depth,depth]
    elif mode in (5,12,20,24,27):zz=[depth,depth*.65,depth,depth*.65]
    elif mode==16:zz=[depth*.55,depth,depth*.58,depth*.85]
   B=[add(aa,bb,zz[0]),add(cc,bb,zz[1]),add(cc,dd,zz[2]),add(aa,dd,zz[3])]
   ring(A,B);A=B
  if mode in (6,12,14,20,24,27):
   mid=add((aa+cc)/2,(bb+dd)/2,1.0 if mode in (6,14,24) else .58)
   for j in range(4):F.append([A[j],A[(j+1)%4],mid])
  else:F.extend([[A[0],A[1],A[2]],[A[0],A[2],A[3]]])
 U=np.asarray(uv,dtype=float);deps=np.asarray(dep)
 Vlocal=(C0[0]+U[:,0,None]*(C0[1]-C0[0])+U[:,1,None]*(C0[3]-C0[0])-deps[:,None]*n).astype(np.float32)
 Vlocal[:4]=C0
 Vworld=(Vlocal+O.astype(np.float32)).astype(np.float32);assert np.array_equal(Vworld[:4],C.astype(np.float32))
 tri=np.asarray(F,dtype=int);cross=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]])
 flip=cross@n<0;tri[flip]=tri[flip,::-1];cross=np.cross(Vlocal[tri[:,1]]-Vlocal[tri[:,0]],Vlocal[tri[:,2]]-Vlocal[tri[:,0]])
 assert np.min(cross@n)>1e-8,'degenerate projection'
 assert len(set(tuple(sorted(q)) for q in tri))==len(tri)
 t=U[tri];a=t[:,1]-t[:,0];b=t[:,2]-t[:,0];area=np.sum(np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0]))/2
 assert abs(area-1)<1e-7,('UV exact partition',area)
 # Face patch is manifold disk. Outer exact four edges only; no perimeter T-junctions; any earcut collinear degeneracy safely held.
 edge=collections.Counter(tuple(sorted((int(x),int(y)))) for a,b,c in tri for x,y in ((a,b),(b,c),(c,a)))
 edgeb=set(k for k,v in edge.items() if v==1);assert edgeb=={(0,1),(1,2),(2,3),(0,3)},('boundary',len(edgeb))
 assert all(v in (1,2) for v in edge.values())
 assert len(uv)-len(edge)+len(tri)==1,'Euler disk'
 # Every nonplanar triangle region is confined within an independent safe rectangle and never crosses an actual source guard.
 tests=0
 for q in tri:
  if np.any(deps[q]>1e-6):
   mn=U[q].min(0);mx=U[q].max(0)
   assert any(a-1e-8<=mn[0] and b-1e-8<=mn[1] and c+1e-8>=mx[0] and d+1e-8>=mx[1] for a,b,c,d in pockets)
   for typ,a,b,c,d in r['guardRects']:
    assert not overlap(mn,mx,[a,b],[c,d]);tests+=1
 yaw=2*math.atan2(r['source']['rot']['y'],r['source']['rot']['w']);co,si=math.cos(yaw),math.sin(yaw);dd=Vworld-np.array(r['source']['center'])
 local=np.column_stack((dd[:,0]*co-dd[:,2]*si,dd[:,1],dd[:,0]*si+dd[:,2]*co))
 assert np.max(np.abs(local)-r['source']['half'])<.003
 return {**r,'pockets':pockets,'vertices':Vworld.astype(float).tolist(),'verticesLocal':Vlocal.astype(float).tolist(),'triangles':tri.tolist(),'uv':U.tolist(),'normal':n.tolist(),'maxInwardDepth':float(deps.max()),'geometryTopologyHeld':forced,'actualNonplanarGuardTests':tests}
for r in data:
 try: rr=build(r)
 except AssertionError as e:
  holds.append({'id':r['id'],'piece':r['source']['piece'],'face':r['source']['face'],'reason':str(e),'proposedPockets':len(r['pockets'])})
  rr=build(r,True)
 records.append(rr);stats['triangles']+=len(rr['triangles']);stats['guardContinuousTests']+=rr['actualNonplanarGuardTests'];stats['physicalFaces']+=bool(rr['pockets'])
 stats['pockets']+=len(rr['pockets']);stats['pocketM2']+=sum((c-a)*(d-b)*rr['areaM2'] for a,b,c,d in rr['pockets'])
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(records,separators=(',',':')).encode(),mtime=0))
(P/'geometry-receipt.json').write_text(json.dumps({'geometryHolds':holds,'sourceFaces':len(records),'designsWithGeometry':len(set(r['design'] for r in records if r['pockets'])),'sourceStockCornersExact':len(records)*4,'scope':'Every candidate disk covers exactly original face UV area, original four cell-local boundary vertices exact, all inward triangles continuously guarded and stock OBB-contained. Every invalid candidate held exactly stock. No integrated runtime.',**stats},indent=2))
print('geometry',dict(stats),'holds',len(holds),'families',len(set(r['design'] for r in records if r['pockets'])))
