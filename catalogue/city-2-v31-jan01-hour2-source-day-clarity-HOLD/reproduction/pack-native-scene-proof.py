"""Optional lossless compressed original actual native source scene-pass proof: XOR payload relative to known exact stock or strong sample."""
from pathlib import Path
import sys,json,hashlib,gzip,numpy as np
src=Path(sys.argv[1]);dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
j=json.load(open(src/'shader-capture-receipt.json'));tags=['stock-a','stock-b','noop','moderate','strong','strong-repeat','restored','audit','restored-after-audit'];seen={};raws={};rows=[]
sha=lambda b:hashlib.sha256(b).hexdigest()
for tag in tags:
 l=j[tag]['linear'];b=(src/l['rawFile']).read_bytes();h=sha(b);assert h==l['sha256'] and len(b)==l['bytes'];raws[tag]=b
 if h in seen:row={'mode':tag,'sameExactNativeBytesAs':seen[h],'rawBytes':len(b),'rawSHA256':h}
 else:
  seen[h]=tag;base=None
  if tag not in ('stock-a','audit'):
   base='strong' if tag=='strong-repeat' else 'stock-a'
   packed=np.bitwise_xor(np.frombuffer(b,np.uint8),np.frombuffer(raws[base],np.uint8)).tobytes()
  else: packed=b
  gz=gzip.compress(packed,compresslevel=6,mtime=0);path=tag+('.xor.gz' if base else '.rgba16f.gz');(dest/path).write_bytes(gz)
  raw=gzip.decompress(gz);decoded=np.bitwise_xor(np.frombuffer(raw,np.uint8),np.frombuffer(raws[base],np.uint8)).tobytes() if base else raw;assert decoded==b
  row={'mode':tag,'payload':path,'payloadSHA256':sha(gz),'payloadBytes':len(gz),'xorAgainst':base,'rawSHA256':h,'rawBytes':len(b)}
 rows.append(row)
(dest/'raw-native-proof-index.json').write_text(json.dumps({'scope':'Exact actual GPU native source Day MSAA4 resolved scenePass RGBA16F bytes, lossless gzip or XOR gzip. Shared exact duplicate bytes referenced rather than counted as unique. This is not a model or gameplay screenshot. Reconstruct payloads in order, verify SHA, then run validate-native-day.py.','rows':rows},indent=2)+'\n')
print('compressed proof bytes',sum(x.get('payloadBytes',0) for x in rows))
