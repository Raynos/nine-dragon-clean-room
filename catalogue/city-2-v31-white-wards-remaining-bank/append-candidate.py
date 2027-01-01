import sys,pathlib,json,gzip,struct,numpy as np
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2]);rows=json.load(gzip.open(P/'placements.json.gz'));data=json.load(gzip.open(P/'native-faces.json.gz'))['targets']
# Stock scene extract file remains original for reproducibility; append only once after extraction.
with (W/'scene.bin').open('ab') as f:
 for r,d in zip(rows,data):
  assert r['source']['piece']==d['piece']
  if not r['pockets'] or r.get('geometryHeld'):continue
  V=np.array(r['vertices'],dtype=np.float32);F=np.array(r['triangles'],dtype=np.uint32);U=np.array(r['uv']);n=np.zeros_like(V)
  cross=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
  for k in range(3):np.add.at(n,F[:,k],cross)
  n/=np.linalg.norm(n,axis=1)[:,None]
  nr=np.zeros((len(V),4),dtype=np.int8);nr[:,:3]=np.rint(n*127).astype(np.int8);nr[:,3]=d['paint']['as']
  paint=np.zeros((len(V),3),dtype=np.uint8);paint[:,0]=d['paint']['tint'];paint[:,1]=np.rint(d['coords'][0]+U[:,0]*(d['coords'][1]-d['coords'][0])).astype(np.uint8);paint[:,2]=d['own'];ids=np.ones(len(V),np.float32)*r['id']
  f.write(struct.pack('<III',len(V),F.size,2))
  for a in (V,nr,paint,ids,F):f.write(a.tobytes())
ids=[r['id'] for r in rows if r['pockets'] and not r.get('geometryHeld')]
(W/'geometry-ids.txt').write_text('\n'.join(map(str,ids))+'\n')
print('appended',len(ids),'actual changed outward face replacement chunks; remaining original faces retained')
