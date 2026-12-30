"""Known 76438c9 FAR concrete gate proof, not actual shader/GPU execution."""
import sys,pathlib,json,gzip,base64,numpy as np
P=pathlib.Path(sys.argv[1]);shotfile=pathlib.Path(sys.argv[2]);data=json.load(gzip.open(P/'v31-far-art-pilot-data.json.gz'));shots=json.load(open(shotfile));records=[]
def decode(raw,dt,n):return np.frombuffer(base64.b64decode(raw),dt).reshape(-1,n)
for s in data['cells']:
 if s['paint']['as']!=16:continue
 yheight=2*s['half'][1];assert yheight>=1.2-1e-6
 # Original source upright face high bit is exactly 0 at low end/1 at
 # upper endpoint. Its ideal derivatives ratio is source height.
 pos=np.array(s['stock']['pos']).reshape(-1,3);nrm=np.array(s['stock']['nrm']).reshape(-1,4)
 vertical=np.abs(nrm[:,1])<64
 high=(nrm[:,3]&128)>0
 assert np.allclose(pos[vertical,1],s['center'][1]-s['at'][1]+np.where(high[vertical],s['half'][1],-s['half'][1]),atol=.00003)
 # Candidate geometry uses constant high for its new vertices. Known
 # shader's fwidth(high) lower bound is 1e-6; smoothstep(.45,.7,tall)
 # saturates to 1 when abs(dY/dx)+abs(dY/dy) >=7e-7 m/pixel.
 r=s['replacement'];V=decode(r['pos'],'<f4',3).astype(float)+np.array(s['at']);N=decode(r['nrm'],'i1',4).astype(int);I=decode(r['idx'],'<u4',3)
 ncap=8 if s['preserveBottom'] else 4;n=N[I[:,0],:3];vert=np.abs(n[:,1])/np.linalg.norm(n,axis=1)<=.6
 tri=I[vert & (I.max(axis=1)<len(V)-ncap)]
 assert np.all((N[tri,3]&128)==0)
 T=V[tri];per=[]
 for z in shots:
  eye=np.asarray(z['eye'],float);fw=np.asarray(z['target'],float)-eye;fw/=np.linalg.norm(fw);up=np.asarray(z.get('up',[0,1,0]),float)
  right=np.cross(fw,up);right/=np.linalg.norm(right);U=np.cross(right,fw)
  d=T-eye;dep=d@fw;ok=(dep>.101).all(axis=1)
  D=d[ok];Y=T[ok,:,1];dep=dep[ok]
  f=400/np.tan(np.radians(z['fov'])/2)
  screen=np.stack([(D@right)*f/dep+640,(D@U)*f/dep+400],axis=2)
  inside=(screen[:,:,0].min(1)<=1280)&(screen[:,:,0].max(1)>=0)&(screen[:,:,1].min(1)<=800)&(screen[:,:,1].max(1)>=0)
  # Perspective affine reciprocal-depth and attribute/depth interpolation.
  p=screen[inside];D=dep[inside];Y=Y[inside];k=len(p)
  M=p[:,1:]-p[:,:1];det=M[:,0,0]*M[:,1,1]-M[:,0,1]*M[:,1,0]
  good=np.abs(det)>1e-7;p=p[good];D=D[good];Y=Y[good];M=M[good]
  if not len(p):per.append({'lens':z['id'],'triangles':0,'viewCrossingOrDegenerate':int(k-len(p))});continue
  reciprocal=1/D;over=Y*reciprocal
  gradF=np.linalg.solve(M,(reciprocal[:,1:]-reciprocal[:,:1])[...,None])[...,0]
  gradG=np.linalg.solve(M,(over[:,1:]-over[:,:1])[...,None])[...,0]
  # Sample all three projected corners and centroid in perspective-correct
  # interpolation. This is analytical CPU screen differential evidence
  # only, not GPU fwidth quantization, clipping, visibility or performance.
  fvals=np.column_stack([reciprocal,reciprocal.mean(1)]);gvals=np.column_stack([over,over.mean(1)])
  grad=(gradG[:,None,:]*fvals[:,:,None]-gradF[:,None,:]*gvals[:,:,None])/(fvals[:,:,None]**2)
  width=np.abs(grad).sum(2);mn=float(width.min());assert mn>7e-7,(s['piece'],z['id'],mn)
  per.append({'lens':z['id'],'triangles':len(p),'idealSampledMinimumWorldYDerivativeMPerPixel':mn,'samples':int(width.size),'viewCrossingOrDegenerate':int(k-len(p))})
 records.append({'piece':s['piece'],'stockHeightM':yheight,'stockStandingSaturated':True,'freshFacetConstantHigh':True,'testedNonflatTriangles':len(T),'lenses':per})
mins=[r['idealSampledMinimumWorldYDerivativeMPerPixel'] for q in records for r in q['lenses'] if r['triangles']]
out={'scope':'Known 76438c9 cityWalls FAR concrete only: original source high endpoint verified, tall>=1.2m admitted saturates original stands. Candidate nonflat triangles constant-high checked in packed native bytes. Perspective analytical CPU gradient at projected vertices/centroids of nondegenerate overlapping-frustum source-lens triangles. No actual GPU fwidth, visibility, clipping or runtime proof; unknown material/near phase held.','concreteOwners':len(records),'sourceStandingUpperThresholdM':.7,'candidateHeightDerivativeThresholdMPerPixel':7e-7,'testedProjectionTriangleInstances':sum(r['triangles'] for q in records for r in q['lenses']),'testedProjectionSamples':sum(r.get('samples',0) for q in records for r in q['lenses']),'minimumIdealSampledWorldYDerivativeMPerPixel':min(mins),'records':records}
(P/'concrete-phase-policy-validation.json').write_text(json.dumps(out,indent=2)+'\n')
print({k:v for k,v in out.items() if k!='records'})
