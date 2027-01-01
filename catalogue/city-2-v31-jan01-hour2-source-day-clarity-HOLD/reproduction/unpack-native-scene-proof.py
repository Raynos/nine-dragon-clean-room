from pathlib import Path
import sys,json,hashlib,gzip,numpy as np
p=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True);j=json.load(open(p/'raw-native-proof-index.json'));seen={}
sha=lambda b:hashlib.sha256(b).hexdigest()
for r in j['rows']:
 if 'sameExactNativeBytesAs' in r:b=seen[r['sameExactNativeBytesAs']]
 else:
  x=(p/r['payload']).read_bytes();assert sha(x)==r['payloadSHA256'] and len(x)==r['payloadBytes'];b=gzip.decompress(x)
  if r['xorAgainst']:b=np.bitwise_xor(np.frombuffer(b,np.uint8),np.frombuffer(seen[r['xorAgainst']],np.uint8)).tobytes()
 assert sha(b)==r['rawSHA256'] and len(b)==r['rawBytes'];seen[r['mode']]=b;(out/(r['mode']+'.rgba16f')).write_bytes(b)
print('verified all independent actual GPU raw payloads')
