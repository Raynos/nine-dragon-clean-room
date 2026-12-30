import json,gzip,pathlib,hashlib,struct,numpy as np,sys
p=pathlib.Path(sys.argv[1]);rows=json.load(gzip.open(p/'placements.json.gz'));reps={}
for e in rows:
 if e['design'] not in reps or e['triangles']>reps[e['design']]['triangles']:reps[e['design']]=e
out=[]
for d,e in sorted(reps.items()):
 b=(p/e['glb']).read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);raw=b[28+n:];tri=[]
 for prim in j['meshes'][0]['primitives']:
  def read(k,dtype):
   a=j['accessors'][k];v=j['bufferViews'][a['bufferView']];s=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(raw,dtype=dtype,count=a['count']*(3 if a['type']=='VEC3' else 1),offset=s)
  V=read(prim['attributes']['POSITION'],np.float32).reshape(-1,3);I=read(prim['indices'],np.uint32).reshape(-1,3);tri.append(V[I])
 all=np.concatenate(tri);lo=all.reshape(-1,3).min(0);hi=all.reshape(-1,3).max(0);norm=np.round((all-lo)/np.maximum(1e-8,hi-lo),5).astype('float32')
 out.append(dict(design=d,representative=e['glb'],triangles=len(all),normalisedTriangleHash=hashlib.sha256(norm.tobytes()).hexdigest()))
assert len(out)==5 and len({r['normalisedTriangleHash'] for r in out})==5
(p/'design-proof.json').write_text(json.dumps({'count':len(out),'designs':out},indent=2)+'\n')
