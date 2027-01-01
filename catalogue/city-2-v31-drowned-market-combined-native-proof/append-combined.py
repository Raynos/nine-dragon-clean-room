"""Append unchanged actual worker face candidates and actual opaque whole-owner candidate payload, tagged for same-draw-slot CPU replay."""
import sys,pathlib,json,gzip,struct,numpy as np,hashlib
P,W,WP,OP=map(pathlib.Path,sys.argv[1:5])
fits=json.load(gzip.open(WP/'placements.json.gz'));rows={r['id']:r for r in json.load(gzip.open(WP/'native-faces.json.gz'))['targets']}
oplf=json.load(gzip.open(OP/'placements.json.gz'));payload=json.load(gzip.open(OP/'candidate-scene.json.gz'))
C=np.asarray(payload['linearColors'],dtype=np.float32).reshape(-1,4);A=np.asarray(payload['positions'],dtype=np.float32).reshape(-1,3);I=np.asarray(payload['indices'],dtype=np.uint32).reshape(-1,3)
assert len(A)==len(C) and len(I)==sum(r['candidateTriangles'] for r in oplf)
swatch,lookup=np.unique(C[:,:3],axis=0,return_inverse=True);assert len(swatch)<256
(P/'opaque-color-table.json').write_text(json.dumps(swatch.tolist())+'\n')
ids=[];camera=json.load(open(W/'camera.json'));held=set(camera['explicitHeldIDs']);mw=set(camera['markedWorkerFaces'])-held;mo=set(camera['markedOpaqueOwners'])-held
def chunk(f,V,nr,paint,owners,F):
 f.write(struct.pack('<III',len(V),F.size,2))
 for a in (V,nr,paint,owners,F):f.write(np.ascontiguousarray(a).tobytes())
with (W/'scene.bin').open('ab') as f:
 for r in fits:
  d=rows[r['id']];assert r['source']['piece']==d['piece']
  if not r['pockets'] or r.get('screenGeometryHeld') or r['id'] not in mw:continue
  A0=np.array(r['vertices'],dtype=np.float32);F0=np.array(r['triangles'],dtype=np.uint32);U0=np.array(r['uv']);V=A0[F0.ravel()];U=U0[F0.ravel()];F=np.arange(len(V),dtype=np.uint32).reshape(-1,3)
  cross=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);n=cross/np.linalg.norm(cross,axis=1)[:,None]
  q=np.rint(n*127).astype(np.int8);flat=np.abs((V-np.asarray(r['corners'][0]))@np.asarray(r['normal'])).reshape(-1,3).max(1)<.0002;q[flat]=np.rint(np.asarray(d['normal'])*127).astype(np.int8)
  nr=np.zeros((len(V),4),dtype=np.int8);nr[:,:3]=np.repeat(q,3,axis=0);nr[:,3]=d['paint']['as']
  paint=np.zeros((len(V),3),dtype=np.uint8);paint[:,0]=d['paint']['tint'];paint[:,1]=np.rint(d['coords'][0]+U[:,0]*(d['coords'][1]-d['coords'][0])).astype(np.uint8);paint[:,2]=d['own'];owners=np.ones(len(V),np.float32)*r['id']
  chunk(f,V,nr,paint,owners,F);ids.append(r['id'])
 vi=ti=0
 for i,r in enumerate(oplf):
  nv,nt=r['candidateVertices'],r['candidateTriangles'];V0=A[vi:vi+nv];F0=I[ti:ti+nt]-vi;colors=lookup[vi:vi+nv];vi+=nv;ti+=nt
  assert F0.min()>=0 and F0.max()<nv
  id=1000+i
  if id not in mo:continue
  V=V0[F0.ravel()];F=np.arange(len(V),dtype=np.uint32).reshape(-1,3)
  cross=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);norm=np.linalg.norm(cross,axis=1);assert norm.min()>1e-10
  q=np.rint(cross/norm[:,None]*127).astype(np.int8);nr=np.zeros((len(V),4),dtype=np.int8);nr[:,:3]=np.repeat(q,3,axis=0);nr[:,3]=100 # Diagnostic reserved class only, not native renderer ABI
  paint=np.zeros((len(V),3),dtype=np.uint8);paint[:,0]=colors[F0.ravel()].astype(np.uint8)
  assert np.array_equal(paint[:,0].reshape(-1,3)[:,0],paint[:,0].reshape(-1,3)[:,1])
  assert np.array_equal(paint[:,0].reshape(-1,3)[:,0],paint[:,0].reshape(-1,3)[:,2])
  owners=np.ones(len(V),np.float32)*id;chunk(f,V,nr,paint,owners,F);ids.append(id)
assert vi==len(A) and ti==len(I)
(W/'geometry-ids.txt').write_text('\n'.join(map(str,ids))+'\n')
print('appended exact existing fitted geometry',sum(i<1000 for i in ids),'worker faces,',sum(i>=1000 for i in ids),'opaque owners')
