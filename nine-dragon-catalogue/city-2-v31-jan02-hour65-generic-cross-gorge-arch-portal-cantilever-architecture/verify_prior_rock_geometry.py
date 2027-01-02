"""Verify V4 exact oriented source-neutral prior local geometric payload, ignoring color/material groups only."""
from pathlib import Path
import struct,json,numpy as np,hashlib,sys,collections
P=Path(__file__).resolve().parent
assert len(sys.argv)==2,'usage: python verify_prior_rock_geometry.py prior-generic-portal.glb'
a=Path(sys.argv[1]);b=P/'models/opposed-hewn-rock-rail-cut-and-rectangular-portal-frames.glb'
def unpack(p):
 raw=p.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);data=raw[n+28:];out=[];cols=[]
 def access(k):
  a=j['accessors'][k];v=j['bufferViews'][a['bufferView']];dt={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];N={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];return np.frombuffer(data,dt,a['count']*N,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,N)
 for part in j['meshes'][0]['primitives']:
  at=part['attributes'];q=access(part['indices']).reshape(-1,3);geo=np.concatenate([access(at[k])[q]for k in ['POSITION','NORMAL','TEXCOORD_0']],axis=2).astype('<f4')
  out.extend([np.ascontiguousarray(t).tobytes()for t in geo])
  vc=access(at['COLOR_0'])[q].astype('<f4');cols.extend([np.ascontiguousarray(t).tobytes()for t in vc])
 return collections.Counter(out),collections.Counter(cols),hashlib.sha256(raw).hexdigest()
old,oc,osh=unpack(a);new,nc,nsh=unpack(b)
# Primitive regrouping with the same float32 values can select the sign of an equal zero differently
# during exact binary vertex deduplication. Record exact payload drift separately, require no other difference.
signedZeroPayloadDiff=sum((old-new).values())
def canonical_zero(counter):
 out=collections.Counter()
 for k,v in counter.items():
  x=np.frombuffer(k,'<f4').copy();x[x==0]=0.;out[x.tobytes()]+=v
 return out
old=canonical_zero(old);new=canonical_zero(new);assert old==new and oc!=nc
out={'scope':'Prior independent generic model oriented POSITION/NORMAL/TEXCOORD_0 full float32 triangle multiset exact after explicit signed-zero normalization, no source data. Material regrouping may change signed zero bits only; no geometric value drift.','oldSHA256':osh,'newSHA256':nsh,'exactGeometryTriangles':sum(old.values()),'signedZeroOnlyRawPayloadDifferenceTriangles':signedZeroPayloadDiff,'oldGeometryMissing':sum((old-new).values()),'newGeometryAdded':sum((new-old).values()),'actualColorMultisetChanged':True}
(P/'exact-prior-rock-material-only-geometry-validation.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
