"""Independent verification of exact native preview buffers, stock context equality, camera source, data identity. No GPU capture."""
import pathlib,sys,json,gzip,base64,hashlib,numpy as np
P=pathlib.Path(sys.argv[1]);pilot=json.load(gzip.open(P/'v31-far-art-pilot-data.json.gz'))
sets=[];srows=pilot['cells'];cam=json.load(open(P/'preview-cameras.json'))
for f in sorted(P.glob('whole-preview-*.json.gz')):
 source=f.name.removesuffix('.json.gz');r=json.load(open(P/(source+'-receipt.json')));raw=gzip.decompress(f.read_bytes());D=json.loads(raw)
 assert hashlib.sha256(raw).hexdigest()==r['dataSHA256']
 assert D['nativeInfo']['source']==pilot['sourcePin']==r['nativeInfo']['source']
 assert D['accepted']==r['accepted'] and D['held']==r['held'] and D['camera']==r['camera'] and D['inspection']==r['inspection']
 scopes=set(r['selectedGroups']);planned=[s for s in srows if s['sourceGroup'] in scopes]
 assert len(planned)==r['selectedNativeOwners'];held={s['piece'] for s in r['held']};ok=[s for s in planned if s['piece'] not in held];assert len(ok)==D['accepted']
 targetcells={s['cell'] for s in ok};seen=set();counts=[]
 for x,m in zip(D['rows'],r['rows']):
  assert all(x[k]==v for k,v in m.items())
  for mode in ('stock','candidate'):
   z=x[mode];a=[base64.b64decode(z[k]) if z[k] is not None else b'' for k in ('pos','nrm','paint','idx')]
   assert hashlib.sha256(b''.join(a)).hexdigest()==x[mode+'Hash']
   pos=np.frombuffer(a[0],'<f4').reshape(-1,3);nrm=np.frombuffer(a[1],'i1').reshape(-1,4);paint=np.frombuffer(a[2],'u1').reshape(-1,3);idx=np.frombuffer(a[3],'<u4')
   assert np.isfinite(pos).all() and len(pos)==len(nrm)==len(paint) and np.all(idx<len(pos))
   rr=x['stockRoom' if mode=='stock' else 'capacity']
   assert len(pos)<=rr['vertices'] and len(idx)<=rr['indices'] and len(idx)%3==0 and len(idx)//3==x[mode+'Triangles']
  changed=x['stockHash']!=x['candidateHash'];assert changed==x['changed']==(x['id'] in targetcells)
  if not changed:
   assert x['stock']==x['candidate']
  else:
   expect=sum(s['replacement']['indices']//3-12 for s in ok if s['cell']==x['id'])
   assert x['candidateTriangles']-x['stockTriangles']==expect;seen.add(x['id'])
  counts.append({'cell':x['id'],'changed':changed,'stockTriangles':x['stockTriangles'],'candidateTriangles':x['candidateTriangles'],'stockHash':x['stockHash'],'candidateHash':x['candidateHash']})
 assert seen==targetcells
 lens=next(s for s in cam if s['eye']==D['camera']['eye'] and s['target']==D['camera']['target'] and s['fov']==D['camera']['fov']);diag=next(s for s in cam if s['id'].startswith('inspection-') and s['eye']==D['inspection']['eye'] and s['target']==D['inspection']['target'] and s['fov']==D['inspection']['fov']);assert lens['eye']==diag['eye']
 sets.append({'file':f.name,'packedSHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'rawJSONSHA256':r['dataSHA256'],'groups':r['selectedGroups'],'sourceLens':lens['id'],'sameEyeReaim':diag['id'],'admittedOwners':D['accepted'],'heldOwners':len(held),'changedNativeCells':len(seen),'unchangedContextCells':len(counts)-len(seen),'exactNativeBufferRows':counts})
assert len(sets)==3,sets
(P/'preview-binary-validation.json').write_text(json.dumps({'scope':'Independent native preview decoded buffer hashes, native indices/attribute lengths/capacity, unchanged stock context and exact planned native candidate triangle delta/cameras. GPU-ready input only; no GPU or live gameplay capture.', 'sets':sets},indent=2)+'\n')
print([(x['groups'],x['admittedOwners'],x['changedNativeCells'],x['unchangedContextCells']) for x in sets])
