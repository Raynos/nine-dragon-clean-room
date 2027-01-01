import sys,pathlib,json,gzip,struct,numpy as np
P,W=map(pathlib.Path,sys.argv[1:3]);fits=json.load(gzip.open(P/'placements.json.gz'));rows={r['id']:r for r in json.load(gzip.open(P/'native-faces.json.gz'))['targets']}
# A/B software raster only. Each candidate triangle has a hard geometric normal.
# In the production renderer the original face UV/phase would be restored analytically; never integer-quantize new vertices to one stock bay number.
ids=[];held=set(json.load(open(W/'camera.json')).get('heldOwnerIds',[]));heldFaces=set(json.load(open(W/'held.json'))) if (W/'held.json').exists() else set()
with (W/'scene.bin').open('ab') as f:
 for r in fits:
  d=rows[r['id']];assert r['source']['piece']==d['piece']
  if not r['pockets'] or r.get('screenGeometryHeld') or r['source']['piece'] in held or r['id'] in heldFaces:continue
  A=np.array(r['vertices'],dtype=np.float32);F0=np.array(r['triangles'],dtype=np.uint32);U0=np.array(r['uv']);V=A[F0.ravel()];U=U0[F0.ravel()];F=np.arange(len(V),dtype=np.uint32).reshape(-1,3)
  cross=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);norm=np.linalg.norm(cross,axis=1);assert norm.min()>1e-10,(r['id'],'degenerate world triangle');n=cross/norm[:,None]
  q=np.rint(n*127).astype(np.int8);flat=np.abs((V-np.asarray(r['corners'][0]))@np.asarray(r['normal'])).reshape(-1,3).max(1)<.0002;q[flat]=np.rint(np.asarray(d['normal'])*127).astype(np.int8)
  nr=np.zeros((len(V),4),dtype=np.int8);nr[:,:3]=np.repeat(q,3,axis=0);nr[:,3]=d['paint']['as']
  paint=np.zeros((len(V),3),dtype=np.uint8);paint[:,0]=d['paint']['tint'];paint[:,1]=np.rint(d['coords'][0]+U[:,0]*(d['coords'][1]-d['coords'][0])).astype(np.uint8);paint[:,2]=d['own'];owners=np.ones(len(V),np.float32)*r['id']
  f.write(struct.pack('<III',len(V),F.size,2))
  for a in (V,nr,paint,owners,F):f.write(a.tobytes())
  ids.append(r['id'])
(W/'geometry-ids.txt').write_text('\n'.join(map(str,ids))+'\n')
print('appended independent actual source face replacement chunks',len(ids))
