"""Read only independent canonical generic glTF binary PNG hashes. No actual engine changes."""
from pathlib import Path
import json,struct,hashlib,collections,sys
D=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]);m=json.load(open(D/'manifest.json'));maps=[]
for x in m['models']:
 p=D/'models'/x['file'];b=p.read_bytes();assert hashlib.sha256(b).hexdigest()==x['sha256'];n,kind=struct.unpack_from('<II',b,12);assert kind==0x4e4f534a;j=json.loads(b[20:20+n]);raw=b[28+n:];names=set()
 for im in j['images']:
  v=j['bufferViews'][im['bufferView']];k=v.get('byteOffset',0);r=raw[k:k+v['byteLength']];assert r[:8]==b'\x89PNG\r\n\x1a\n'and im['mimeType']=='image/png' and im['name'] not in names;names.add(im['name']);maps.append({'genericModel':x['file'],'materialMap':im['name'],'sha256':hashlib.sha256(r).hexdigest(),'encodedBytes':len(r)})
u={q['sha256']:q['encodedBytes']for q in maps};g=collections.defaultdict(set)
for r in maps:g[r['materialMap']].add(r['sha256'])
assert all(len(v)==1 for v in g.values());full=sum(x['encodedBytes']for x in maps);compact=sum(u.values());assert compact<=full
r={'scope':'Exact byte-identity PNG audit of independently authored standalone generic canonical binary model textures. Hypothetical unique encoded PNG payload if a consumer reuses exact same-role digest; no actual GPU memory, loader, drawcall reduction or integrated change claimed.','newDistinctDesignFamilies':0,'embeddedImageReferences':len(maps),'uniqueExactEncodedPNGs':len(u),'materialMapNameSameBytesAcrossModels':True,'originalEncodedPNGBytes':full,'hypotheticalUniqueEncodedPNGBytes':compact,'hypotheticalEncodedPNGBytesSaved':full-compact,'hypotheticalEncodedPNGPercentSaved':100*(1-compact/full),'references':maps};out.write_text(json.dumps(r,indent=2)+'\n');print(len(maps),len(u),full,compact,r['hypotheticalEncodedPNGPercentSaved'])
