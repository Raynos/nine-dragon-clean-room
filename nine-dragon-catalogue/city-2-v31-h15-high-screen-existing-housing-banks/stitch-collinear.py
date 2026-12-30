"""Conform earcut bridges where aligned disjoint pockets share a straight planar edge.
Every stock perimeter and every existing rim vertex is unchanged. Split only interior triangle edges
at already-existing collinear UV + depth points; no new vertex, no aperture geometry moved."""
from pathlib import Path
import json,gzip,sys,collections,hashlib,struct, numpy as np
P,W=map(Path,sys.argv[1:3]);fits=json.load(gzip.open(P/'placements.json.gz'));fit=json.load(open(P/'fit-receipt.json'));by=collections.defaultdict(collections.Counter);added=0;stitches=0
for r in fits:
 v=np.asarray(r['uv'],float);V=np.asarray(r['verticesLocal'],float);C0=V[0];N=np.asarray(r['normal']);z=(V-C0)@N
 # Exact source geometry uses float32 positions; source rim vertices share zero depth to ≤8e-6m.
 # Use source UV for exact point-on-edge; require depth interpolation at actual world tolerance, not condition on UV alone.
 t=np.asarray(r['triangles'],int).tolist();before=len(t)
 def area(f):
  a,b,c=v[f];d=b-a;e=c-a;return abs(d[0]*e[1]-d[1]*e[0])
 # Earcut can emit zero projected area bridge triangles when float input has near-collinear
 # coincident hole boundaries. Remove only mathematically zero-UV area artifacts.
 t=[f for f in t if area(f)>1e-12]
 for it in range(200):
  ec=collections.Counter(tuple(sorted((a,b))) for f in t for a,b in zip(f,[f[1],f[2],f[0]]))
  changed=False;done=[]
  for f in t:
   split=False
   for i in range(3):
    a,b,c=f[i],f[(i+1)%3],f[(i+2)%3]
    if ec[tuple(sorted((a,b)))]!=1 or a<4 and b<4:continue
    d=v[b]-v[a];l=d@d;assert l>1e-14
    q=((v-v[a])@d)/l;res=v-(v[a]+q[:,None]*d)
    zz=z[a]+q*(z[b]-z[a]);good=(q>1e-7)&(q<1-1e-7)&(np.linalg.norm(res,axis=1)<1e-10)&(np.abs(z-zz)<8e-6)
    good[c]=False;inner=list(np.flatnonzero(good))
    if not inner:continue
    path=[a,*sorted(inner,key=lambda j:q[j]),b]
    tt=[[x,y,c] for x,y in zip(path,path[1:])];assert all(area(cc)>1e-12 for cc in tt),(r['id'],f,tt)
    done.extend(tt);changed=True;split=True;break
   if not split:done.append(f)
  t=done
  if not changed:break
 else:raise RuntimeError(('stitch failed to converge',r['id']))
 done=t
 F=np.asarray(done,int)
 cr=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
 assert np.min(cr@N)>1e-9
 UV=v[F];a=UV[:,1]-UV[:,0];b=UV[:,2]-UV[:,0];assert abs(np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0]).sum()/2-1)<1e-7
 edges=collections.Counter(tuple(sorted((a,b))) for f in F for a,b in zip(f,np.r_[f[1:],f[0]]))
 assert {e for e,k in edges.items() if k==1}=={(0,1),(1,2),(2,3),(0,3)},(r['id'],collections.Counter(edges.values()))
 assert max(edges.values())==2
 if len(F)>before:stitches+=1
 added+=len(F)-before
 r['triangles']=F.tolist();r['topology']+='; aligned pocket bridges conformed without new vertex'
 by[r['design']].update(faces=1,finalTriangles=len(F),trianglesAddedByConforming=len(F)-before)
(P/'placements.json.gz').write_bytes(gzip.compress(json.dumps(fits,separators=(',',':')).encode(),mtime=0))
for name,c in by.items():fit['designs'][name]['finalTriangles']=c['finalTriangles'];fit['designs'][name]['finalAddedTriangles']=c['finalTriangles']-2*c['faces']
fit['finalOutwardTriangles']=sum(c['finalTriangles'] for c in by.values());fit['addedOutwardTriangles']=fit['finalOutwardTriangles']-2*len(fits)
fit['topology']+='; exact conforming collinear interior edges'
(P/'fit-receipt.json').write_text(json.dumps(fit,indent=2)+'\n')
receipt={'sourceFaces':len(fits),'facesWithStitchedAlignedEdges':stitches,'trianglesAddedByConforming':added,'finalOutwardTriangles':fit['finalOutwardTriangles'],'allInternalEdgesIncidence2':True,'onlyFourOuterStockEdgesBoundary':True,'positionsUVDepthUnchanged':True,'designs':dict(by),'scope':'Defensive exact watertightness pass before complete source-owner closed GLB preview export. Candidate surfaces have no T junctions across disjoint aligned pocket borders.'}
(P/'conforming-edge-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
# regenerate single-face per-geometry verification before complete-owner archive.
src=(P/'build.py').read_text();exec(src[src.index('def glb('):src.index('def bake(')])
reps=[]
whole_count=collections.Counter(str(r['piece']) for r in json.load(gzip.open(P/'source-owner-queue.json.gz')))
for name in by:
 candidates=[x for x in fits if x['design']==name and x['pockets'] and whole_count[str(x['source']['piece'])]==1]
 if not candidates:continue
 r=max(candidates,key=lambda x:sum((c-a)*(d-b)*x['areaM2'] for a,b,c,d in x['pockets']))
 path=P/(name+'.glb');reps.append({'file':path.name,'faceId':r['id'],'source':r['source'],'design':name,**glb(r,path)})
(P/'representatives.json').write_text(json.dumps(reps,indent=2)+'\n')
print(receipt)
