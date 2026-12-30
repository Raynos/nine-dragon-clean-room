"""Lossless capture evidence copy, duplicate bytes hardlinked in destination only; all named frame paths retained."""
import pathlib,sys,hashlib,gzip,shutil,os
src=pathlib.Path(sys.argv[1]);dst=pathlib.Path(sys.argv[2]);dst.mkdir(parents=True,exist_ok=True);seen={}
for f in sorted(src.iterdir()):
 if not f.is_file() or f.name=='.stop':continue
 name=f.name;content=f.read_bytes()
 if name.endswith('.resolved.rgb'):
  name+='.gz';content=gzip.compress(content,mtime=0,compresslevel=6)
 q=dst/name;key=hashlib.sha256(content).hexdigest();prior=seen.get(key)
 if q.exists():
  assert q.read_bytes()==content,('existing evidence differs',name)
  if prior and not os.path.samefile(q,prior):q.unlink();os.link(prior,q)
 elif prior:os.link(prior,q)
 else:q.write_bytes(content)
 if not prior:seen[key]=q
 assert hashlib.sha256(q.read_bytes()).hexdigest()==key
print('files',len(list(dst.iterdir())),'unique byte blobs',len(seen))
