"""Independent binary GLB checks, exact normalized extent bounds + open-web projection."""
import json,struct,pathlib,sys,hashlib,collections,numpy as np,gzip
P=pathlib.Path(sys.argv[1]);rep=json.load(open(P/'representatives.json'));allres=[]
def access(g,b,k):
 a=g['accessors'][k];v=g['bufferViews'][a['bufferView']];fmt={5126:'<f4',5125:'<u4'}[a['componentType']];n={'SCALAR':1,'VEC3':3}[a['type']]
 return np.frombuffer(b,fmt,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
def raster(tris,W=600,H=160):
 mask=np.zeros((H,W),bool)
 for t in tris:
  if np.any(~np.isfinite(t)):raise ValueError()
  # normalized position -1..1 to raster.
  xy=(t[:,:2]+1)*np.array([W,H])/2
  x0=max(0,int(np.floor(xy[:,0].min())));x1=min(W,int(np.ceil(xy[:,0].max())))
  y0=max(0,int(np.floor(xy[:,1].min())));y1=min(H,int(np.ceil(xy[:,1].max())))
  if x0>=x1 or y0>=y1:continue
  A,B,C=xy;u=B-A;v=C-A;det=u[0]*v[1]-u[1]*v[0]
  if abs(det)<1e-10:continue
  yy,xx=np.mgrid[y0:y1,x0:x1];xx=xx+.5-A[0];yy=yy+.5-A[1]
  s=(xx*v[1]-yy*v[0])/det;t=(u[0]*yy-u[1]*xx)/det
  mask[y0:y1,x0:x1]|=(s>=-1e-7)&(t>=-1e-7)&(s+t<=1+1e-7)
 return mask
for r in rep:
 p=P/r['file'];raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()==r['sha256']
 assert struct.unpack('<4sII',raw[:12])==(b'glTF',2,len(raw));jlen,jtype=struct.unpack('<II',raw[12:20]);assert jtype==0x4e4f534a;g=json.loads(raw[20:20+jlen]);blen,btype=struct.unpack('<II',raw[20+jlen:28+jlen]);assert btype==0x004e4942;B=raw[28+jlen:];assert len(B)==blen
 faces=[];minDot=1.;minArea=1e20;ext=np.array(r['half'])
 for prim in g['meshes'][0]['primitives']:
  pos=access(g,B,prim['attributes']['POSITION']);norm=access(g,B,prim['attributes']['NORMAL']);idx=access(g,B,prim['indices']).reshape(-1,3)
  assert np.all(idx<len(pos));pts=pos[idx].astype(float);u=pts[:,1]-pts[:,0];v=pts[:,2]-pts[:,0];cross=np.cross(u,v);area=np.linalg.norm(cross,axis=1);assert np.min(area)>1e-8
  n=cross/area[:,None];dots=(norm[idx]*n[:,None,:]).sum(axis=2)
  assert np.all(dots>.999) and np.all(abs(np.linalg.norm(norm,axis=1)-1)<1e-4)
  minDot=min(minDot,float(dots.min()));minArea=min(minArea,float(area.min())*.5);faces.append(pts)
 T=np.concatenate(faces);assert len(T)==r['candidateTriangles'];over=float((np.abs(T)-ext).max());assert over<.0001
 # Candidate projected through apertures, including both side webs and all transverse members.
 proj=raster(T/ext);openfrac=1-float(proj.mean());assert (openfrac>.20 if r['group'] == '127' else openfrac<.15)
 # all source deck plane covered at original y cap (project x,z).
 top=T[np.all(abs(T[:,:,1]-ext[1])<.0001,axis=1)]
 top_proj=raster(top[:,:,[0,2,1]]/ext[[0,2,1]])
 assert top_proj.all(),int(np.count_nonzero(~top_proj))
 bottom=T[np.all(abs(T[:,:,1]+ext[1])<.0001,axis=1)]
 bottom_proj=raster(bottom[:,:,[0,2,1]]/ext[[0,2,1]])
 if r['group']!='127' and r['group']!='1675': assert bottom_proj.all(),int(np.count_nonzero(~bottom_proj))
 if r['id'].startswith('04'): assert bottom_proj.all()
 # Every side projection and the soffit silhouette must remain fully opaque.
 for axes in ([0,1,2],[2,1,0],[0,2,1]):
  assert raster(T[:,:,axes]/ext[axes]).all(), (r['id'],axes)
 # Re-weld decoded Float32 glTF positions and independently require exactly two opposing oriented incidences on EVERY edge.
 welded={};edges=collections.Counter();direction=collections.Counter()
 for t in np.round(T,6):
  q=[welded.setdefault(tuple(x),len(welded)) for x in t];assert len(set(q))==3
  for a,b in zip(q,q[1:]+q[:1]):
   k=tuple(sorted((a,b)));edges[k]+=1;direction[k]+=1 if a<b else -1
 assert set(edges.values())=={2} and set(direction.values())=={0},(r['id'],collections.Counter(edges.values()))
 # exact duplicate oriented triangle geometry = none (coincident reverse faces across
 # physically intersecting solids remain in source data, no duplicate same-facing triangles).
 tri_keys=[]
 for t in T:
  q=[tuple(x) for x in np.round(t,6)];tri_keys.append(min(tuple(q[i:]+q[:i]) for i in range(3)))
 dup=len(tri_keys)-len(set(tri_keys));assert not dup,(r['id'],dup)
 allres.append(dict(file=p.name,triangles=len(T),minNormalDot=minDot,minTriangleAreaM2=minArea,maxOBBOverrunM=over,sideProjectedOpenFraction=openfrac,sideTestPixels=int(proj.size),topExactCoveragePixels=int(top_proj.sum()),topTestPixels=int(top_proj.size),bottomExactCoveragePixels=int(bottom_proj.sum()),bottomTestPixels=int(bottom_proj.size),duplicateOrientedTriangles=dup,weldedClosedManifold=True,weldedVertices=len(welded),watertightEdges=len(edges)))
print(json.dumps(allres,indent=2));(P/'geometry-independent.json').write_text(json.dumps({'validModels':len(allres),'independentBinaryChecks':allres,'scope':'per-mesh topology, open web ray-projection, top deck preserved, geometry bounded to exact original stock source pieces. Not collision.'},indent=2)+'\n')
