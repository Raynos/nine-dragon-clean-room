"""CPU-only exact triangle split feasibility. No new geometry, rendering, or game modifications."""
from pathlib import Path
import json,gzip,base64,numpy as np,hashlib
P=Path(__file__).parent
S=Path('nd2-v31-hour16-phase80-native/publish')
data=json.load(gzip.open(S/'whole-preview-data.json.gz'))
def arr(s,k,dtype,n=None):
 a=np.frombuffer(base64.b64decode(s[k]),dtype=dtype)
 return a.reshape(-1,n) if n else a
def digest(a):return hashlib.sha256(a.tobytes()).hexdigest()
out=[]
for row in data['rows']:
 if not row['phaseBank']:continue
 c=row['candidate'];xyz=arr(c,'pos','<f4',3);n=arr(c,'nrm','i1',4);tone=arr(c,'paint','u1',3);idx=arr(c,'idx','<u4',3);phase=arr(c,'phase','<f4');tags=arr(c,'relief','<f4')
 mask=(tags[idx[:,0]]!=0);assert np.all(tags[idx]==tags[idx[:,0]][:,None]);assert np.all((tags==0)|(tags==80))
 assert int(mask.sum())==row['taggedTriangles']
 attrs={'pos':xyz,'nrm':n,'paint':tone,'phase':phase,'relief':tags}
 # A compact mesh per partition; triangle ordering within each preserved.
 banks={}
 for name,sel in [('sourcePhaseBody',~mask),('opaqueRelief',mask)]:
  origTri=idx[sel];unique,remapped=np.unique(origTri,return_inverse=True);ix2=remapped.reshape(-1,3).astype('<u4')
  a={k:v[unique] for k,v in attrs.items()}
  for k,v in attrs.items():assert a[k][ix2].tobytes()==v[origTri].tobytes()
  # Source data phase/native tone exact; the relief bank may choose separate material.
  banks[name]={'triangles':len(origTri),'vertices':len(unique),'sourceOrdinalIndices':np.flatnonzero(sel).tolist(),'compactedTriangleHash':digest(ix2),'sourceVertexAttributeHash':{k:digest(v) for k,v in a.items()}}
 assert len(banks['opaqueRelief']['sourceOrdinalIndices'])+len(banks['sourcePhaseBody']['sourceOrdinalIndices'])==len(idx)
 assert sorted(banks['opaqueRelief']['sourceOrdinalIndices']+banks['sourcePhaseBody']['sourceOrdinalIndices'])==list(range(len(idx)))
 # After separate native meshes, reconstruct the pre-split candidate triangle
 # vertex record in original ordinal order; every attribute independently byte exact.
 merged=np.empty_like(idx)
 for sel in [~mask,mask]:
  unique,remapped=np.unique(idx[sel],return_inverse=True)
  merged[sel]=unique[remapped.reshape(-1,3)]
 assert merged.tobytes()==idx.tobytes()
 out.append({'cell':row['id'],'candidateTriangles':len(idx),'candidateVerts':len(xyz),'targetReliefTriangles':int(mask.sum()),'untaggedPlusTaggedVertexCount':sum(b['vertices'] for b in banks.values()),'duplicateVertexAllocation':sum(b['vertices'] for b in banks.values())-len(np.unique(idx)),'identicalTriOrdinalPartition':True,'sourceAttributesExact':True,'banks':banks})
result={'scope':'Exact existing phase80 candidate triangles split by constant exact relief tag. This is only a CPU partition proof; two native Whole banks need separate capacity, zero-index/absent handling, GPU upload/restore/actual pixel tests; no material/rendering/collision changes made.','cells':out,'totalTriangles':sum(r['candidateTriangles'] for r in out),'totalTaggedTriangles':sum(r['targetReliefTriangles'] for r in out),'extraVertexAllocation':sum(r['duplicateVertexAllocation'] for r in out)}
(P/'partition-receipt.json').write_text(json.dumps(result,indent=2)+'\n')
print({k:v for k,v in result.items() if k!='cells'});print([{k:v for k,v in r.items() if k!='banks'} for r in out])
