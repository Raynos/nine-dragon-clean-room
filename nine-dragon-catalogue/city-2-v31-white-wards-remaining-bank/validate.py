"""Independent interchange and geometry validation over the five actual representative GLBs."""
import pathlib,gzip,json,struct,sys,hashlib,collections
import numpy as np
P=pathlib.Path(sys.argv[1]);rows=json.load(gzip.open(P/'placements.json.gz'));reps=json.load(open(P/'representatives.json'));D={}
for r in reps:
 b=(P/r['file']).read_bytes();assert hashlib.sha256(b).hexdigest()==r['sha256'];magic,ver,n=struct.unpack_from('<4sII',b);assert magic==b'glTF' and ver==2 and n==len(b);k=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+k]);raw=b[28+k:];assert len(raw)==doc['buffers'][0]['byteLength']
 def a(i):
  z=doc['accessors'][i];v=doc['bufferViews'][z['bufferView']];dt=np.dtype('<f4' if z['componentType']==5126 else '<u4');return np.frombuffer(raw,dtype=dt,offset=v['byteOffset']+z.get('byteOffset',0),count=z['count']*{'VEC3':3,'VEC2':2,'SCALAR':1}[z['type']]).reshape(z['count'],-1)
 q=doc['meshes'][0]['primitives'][0];V=a(q['attributes']['POSITION']);N=a(q['attributes']['NORMAL']);F=a(q['indices']).reshape(-1,3).astype(int)
 assert len(F)==r['triangles'] and len(V)==r['vertices'] and np.isfinite(V).all() and np.isfinite(N).all() and F.min()>=0 and F.max()<len(V)
 X=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);assert np.linalg.norm(X,axis=1).min()>1e-10 and np.allclose(np.linalg.norm(N,axis=1),1,atol=1e-5);assert (np.einsum('ij,ikj->ik',X,N[F])>0).all()
 # Compare normalized topology independent of size and world origin, using original local orientation.
 A=V[F].reshape(-1,3);A=(A-A.min(0))/np.maximum(A.max(0)-A.min(0),1e-10);h=hashlib.sha256(repr(sorted(tuple(sorted(tuple(v) for v in np.round(t,5))) for t in A.reshape(-1,3,3))).encode()).hexdigest()
 D[r['design']]=dict(file=r['file'],sha256=r['sha256'],normalizedShapeSHA256=h,vertices=len(V),triangles=len(F),minTriangleArea=float(np.linalg.norm(X,axis=1).min()*.5),normalUnit=True,allIndexedCornerNormalsPositive=True)
assert len(D)==5 and len(set(v['normalizedShapeSHA256'] for v in D.values()))==5
# Geometry packed bound, not actual allocated GPU capacity. 20B/vertex and 4B/index as original city native budget model.
cells=collections.defaultdict(lambda:dict(sourceFaces=0,stockVertices=0,stockTriangles=0,candidateVertices=0,candidateTriangles=0))
for r in rows:
 c=cells[r['source']['cell']];c['sourceFaces']+=1;c['stockVertices']+=4;c['stockTriangles']+=2;c['candidateVertices']+=len(r['vertices']);c['candidateTriangles']+=len(r['triangles'])
 for v in np.array(r['vertices']):
  p=v-np.array(r['source']['center']);yaw=2*np.arctan2(r['source']['rot']['y'],r['source']['rot']['w']);co,si=np.cos(yaw),np.sin(yaw);loc=np.array([p[0]*co-p[2]*si,p[1],p[0]*si+p[2]*co]);assert (np.abs(loc)<=np.asarray(r['source']['half'])+.003).all()
for c in cells.values():c['addedTriangleCount']=c['candidateTriangles']-c['stockTriangles'];c['estimatedAddedBytes']=20*(c['candidateVertices']-c['stockVertices'])+12*c['addedTriangleCount']
(P/'validation-receipt.json').write_text(json.dumps(dict(uniqueGLBs=5,uniqueNormalizedGeometry=5,zeroDegenerateTriangles=True,allFaceVerticesInsideOriginalSourceBounds=True,representatives=D,scope='Binary structural validation; no native game mount.'),indent=2)+'\n')
(P/'cell-cost-receipt.json').write_text(json.dumps(dict(cells=cells,totalEstimatedAddedBytes=sum(c['estimatedAddedBytes'] for c in cells.values()),totalAddedTriangles=sum(c['addedTriangleCount'] for c in cells.values()),scope='Conservative native geometry byte estimate, excludes textures/UV/reservation; no Whole capacity integration proof.'),indent=2)+'\n')
print('5 unique normalized GLBs validated')
