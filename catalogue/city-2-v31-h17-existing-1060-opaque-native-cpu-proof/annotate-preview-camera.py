"""Ensure handoff preview contains exact recorded camera quaternion/up.
If the extractor already emitted these, byte-check and retain receipt.
No geometry or GPU rendering changes.
"""
from pathlib import Path
import json,gzip,hashlib
P=Path(__file__).parent;S=Path('nd2-v31-hour17-1060-opaque/publish')
src=next(x for x in json.load(open(S/'source-routes.json')) if x['id']=='harbour/wide-3000ms')
data=json.load(gzip.open(P/'whole-preview-data.json.gz'));rec=json.load(open(P/'whole-preview-data-receipt.json'))
c=data['camera'];assert c['eye']==src['eye'] and c['target']==src['target'] and c['fov']==src['fov']
for key in ('quat','up'):
 if key in src:
  if key in c:assert c[key]==src[key]
  c[key]=src[key]
c['scope']='Exact recorded harbour/wide-3000ms source-eye/target/FOV/quaternion/up; selected FAR cells only, no full city/district dressing. Renderer must use recorded quaternion/up for exact pose.'
raw=json.dumps(data,separators=(',',':')).encode();(P/'whole-preview-data.json.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
rec['camera']=c;rec['dataSHA256']=hashlib.sha256(raw).hexdigest()
(P/'whole-preview-data-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
print(c)
