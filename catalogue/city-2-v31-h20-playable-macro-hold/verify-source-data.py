"""Independent serialized current native source mesh + source face-only mask verification."""
import numpy as np,gzip,json,base64,hashlib,pathlib
P=pathlib.Path(__file__).resolve().parent
out=[]
for name in ('golden-square-from-above','zone-golden-carp','golden-whole-city'):
 f=P/(name+'.json.gz');raw=gzip.decompress(f.read_bytes());d=json.loads(raw);rows=d['rows'];owners=d['admitted'];counts={}
 assert len(rows)==len({r['id'] for r in rows})
 for r in rows:
  if r.get('compactContext'):
   assert not r['target'] and r['stock'] is None and r['mask'] is None and len(r['stockHash'])==64 and r['taggedTriangles']==0
   counts.setdefault('compactContext',{'cells':0,'vertices':0,'triangles':0,'maskBytes':0,'stockHashes':0});q=counts['compactContext'];q['cells']+=1;q['vertices']+=r['stockRoom']['vertices'];q['triangles']+=r['triangles'];q['stockHashes']+=1
   continue
  m=r['stock'];b={k:base64.b64decode(m[k]) if m[k] else b'' for k in ('pos','nrm','paint','idx')};assert hashlib.sha256(b['pos']+b['nrm']+b['paint']+b['idx']).hexdigest()==r['stockHash']
  n=len(b['pos'])//12;i=np.frombuffer(b['idx'],dtype='<u4').reshape(-1,3);assert n==r['stockRoom']['vertices'] and i.size==r['stockRoom']['indices'] and np.max(i,initial=0)<n
  assert len(b['nrm'])==n*4 and len(b['paint']) in (0,n*3)
  if not r['target']:
   assert r['mask'] is None and r['maskHash'] is None and r['taggedTriangles']==0
   counts.setdefault('context',{'cells':0,'vertices':0,'triangles':0,'originalSourceBytes':0,'maskBytes':0});q=counts['context'];q['cells']+=1;q['vertices']+=n;q['triangles']+=i.size//3;q['originalSourceBytes']+=sum(map(len,b.values()))
   continue
  a=base64.b64decode(r['mask']);mask=np.frombuffer(a,dtype='<f4');assert len(mask)==n and hashlib.sha256(a).hexdigest()==r['maskHash'];assert set(np.unique(mask))<={0.,1.,2.,3.,4.}
  expected=np.zeros(n,dtype='<f4');nr=np.frombuffer(b['nrm'],dtype='i1').reshape(-1,4)
  selected=[x for x in owners if x['cell']==r['id']]
  for s in selected:
   j=s['vertexOffset'];assert j+24<=n;faced=0
   for off in range(j,j+24,4):
    if abs(int(nr[off,1]))>2:continue
    assert np.all((nr[off:off+4,3].astype(int)&127)==s['paint']);expected[off:off+4]=s['family'];faced+=1
   assert faced==4
  assert np.array_equal(expected,mask);t=mask[i];assert np.all(t==t[:,:1]);assert int((t[:,0]>0).sum())==r['taggedTriangles']==len(selected)*8
  counts.setdefault('target',{'cells':0,'vertices':0,'triangles':0,'originalSourceBytes':0,'maskBytes':0});q=counts['target'];q['cells']+=1;q['vertices']+=n;q['triangles']+=i.size//3;q['originalSourceBytes']+=sum(map(len,b.values()));q['maskBytes']+=len(a)
 assert sum(r['taggedTriangles'] for r in rows)==len(owners)*8
 out.append({'lens':name,'sourcePin':d['nativeInfo']['source'],'sourceDataSHA256':hashlib.sha256(raw).hexdigest(),'ownerCount':len(owners),'exactFaceTags':len(owners)*4,'banks':counts})
(P/'serialized-source-proof.json').write_text(json.dumps({'scope':'All stock original serialized source arrays rehashed, owner-face tag reconstructed independently from exact current source native normal/tone and owner offsets; target/context cells disjoint, all context stock has no macro attribute; actual full-context arrays rehashed where serialized, whole-city compact context has per-cell native stock hashes independently checked in separate source pass. Not GPU or rendered-pixel claim.','lenses':out},indent=2)+'\n');print(out)
