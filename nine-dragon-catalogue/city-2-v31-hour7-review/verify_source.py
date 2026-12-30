#!/usr/bin/env python3
"""Read-only git tree and available content checks for declared source dependency receipts."""
import hashlib,json,pathlib,re,subprocess,sys
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
source=root/'nd2-v31-hour7-root/main-pinned'
pin='977ced6e4e7b61dfa7da2e5b0990efd216524ace'
actual=subprocess.check_output(['git','-C',str(source),'rev-parse','HEAD'],text=True).strip()
assert actual==pin, (actual,pin)
git={}
for line in subprocess.check_output(['git','-C',str(source),'ls-tree','-r',pin],text=True).splitlines():
 a,path=line.split('\t',1); mode,typ,sha=a.split()
 if typ=='blob':git[path]=sha
result={}
for name in ['lower','middle','upper','white','infra','renderer']:
 p=root/f'nd2-v31-hour7-{name}'/'publish'
 checks={}
 for f in p.glob('*.json'):
  if not (f.name.startswith('source-') or f.name=='carrier-source-receipt.json' or f.name in ('capacity-receipt.json','gate-receipt.json','worker-receipt.json')):continue
  d=json.loads(f.read_text())
  if f.name=='source-hashes.json':checks.update(d)
  for key in ('sourceHashes','sourceBlobHashes','dependencies','sourceDependencies'):
   if isinstance(d.get(key),dict):
    checks.update({k:v for k,v in d[key].items() if isinstance(v,str) and re.fullmatch('[a-f0-9]{40}',v)})
  if isinstance(d.get('accessed'),list):
   for row in d['accessed']:
    if row.get('path') and row.get('current'):checks[row['path']]=row['current']
 mismatched=[]
 working_mismatched=[]
 working=0
 for path,expected in checks.items():
  got=git.get(path)
  if got!=expected:mismatched.append(dict(path=path,declared=expected,git=got))
  local=source/path
  if local.is_file():
   b=local.read_bytes(); blob=hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
   working+=1
   if blob!=expected:working_mismatched.append(dict(path=path,declared=expected,git=got,working=blob))
 result[name]={'declared':len(checks),'matchedGit':len(checks)-len(mismatched),'checkedSparseWorkingFileBytes':working,'matchedSparseWorkingFileBytes':working-len(working_mismatched),'mismatches':mismatched,'workingMismatches':working_mismatched}
result['sourcePin']=actual
result['globalDeclarationCount']=sum(v['declared'] for k,v in result.items() if k!='sourcePin')
result['releaseSHA256']=hashlib.sha256((root/'nd2-aerial-trial/city.gz').read_bytes()).hexdigest()
print(json.dumps(result,indent=2))
