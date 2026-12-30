import base64,gzip,json,pathlib,sys,hashlib,collections,numpy as np
D=pathlib.Path(__file__).parent
prior=pathlib.Path(sys.argv[1]);data=json.load(gzip.open(prior/'housing-phase-data.json.gz','rt'));packing=json.load(open(prior/'rectilinear-packing-receipt.json'))
assert all(r['protectedTopBottomExact'] for r in packing['records'])
by={(r['piece'],r['cell']):r for r in packing['records']}
summary=[]
for row in data['cells']:
 rec=by[row['piece'],row['cell']]
 r=row['replacement']; nr=np.frombuffer(base64.b64decode(r['nrm']),dtype='i1').reshape(-1,4); st=np.array(row['stock']['nrm'],dtype='i1').reshape(6,4,4); parent=np.zeros_like(nr)
 # For each packed face range, add only the verified, exact stock-parent normal bytes on the generated relief kind 16.
 at=0; counts=[]
 for f in rec['perFace']:
  i=f['face'];nv=f['vertices'];tag=(nr[at:at+nv,3].astype('u1')%128)==16
  assert np.all(st[i,:,:3]==st[i,0,:3]) and np.linalg.norm(st[i,0,:3].astype(float))>=125
  assert not (f['stockExact'] and tag.any())
  parent[at:at+nv,:3][tag]=st[i,0,:3]
  parent[at:at+nv,3][tag]=127
  assert int(tag.sum())==f.get('opaqueReliefTriangles',0)*3
  counts.append({'face':i,'parentNormalInt8':st[i,0,:3].tolist(),'taggedVertices':int(tag.sum())})
  at+=nv
 assert at==len(parent)
 ix=np.frombuffer(base64.b64decode(r['idx']),dtype='<u4').reshape(-1,3)
 tag=parent[:,3]==127
 assert np.all(tag[ix]==tag[ix][:,:1])
 assert np.array_equal(parent[~tag],np.zeros_like(parent[~tag]))
 assert np.all(parent[ix[tag[ix[:,0]]]]==parent[ix[tag[ix[:,0]]]][:,:1,:])
 r['parentNormal']=base64.b64encode(parent.tobytes()).decode()
 summary.append({'piece':row['piece'],'cell':row['cell'],'vertices':int(len(parent)),'taggedVertices':int(tag.sum()),'taggedTriangles':int(tag[ix[:,0]].sum()),'parentNormalSHA256':hashlib.sha256(parent.tobytes()).hexdigest(),'faces':counts,'sourceNativeHash':row['nativeHash']})
data['sourcePin']=sys.argv[2]
raw=json.dumps(data,separators=(',',':')).encode();(D/'housing-seam-data.json.gz').write_bytes(gzip.compress(raw,mtime=0,compresslevel=9))
(D/'parent-normal-packing-receipt.json').write_text(json.dumps({'priorSourceDataSHA256':hashlib.sha256((prior/'housing-phase-data.json.gz').read_bytes()).hexdigest(),'newDecodedSHA256':hashlib.sha256(raw).hexdigest(),'sourcePin':sys.argv[2],'geometryOrPhaseModified':False,'guardedPocketUVBoundsModified':False,'records':summary,'scope':'Packed H14 rectilinear geometry, original Float32 phase, original guard/rim geometry all unchanged. Optional parent normal attribute has exact source Int8 normalized stock per-face normal only for replacement tag vertices; zero elsewhere.'},indent=2)+'\n')
print('owners',len(summary),'tagged',sum(x['taggedVertices'] for x in summary),'triangles',sum(x['taggedTriangles'] for x in summary))
