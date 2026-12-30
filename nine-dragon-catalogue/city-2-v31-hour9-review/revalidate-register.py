#!/usr/bin/env python3
import gzip,hashlib,json, pathlib,sys
previous,current,out=map(pathlib.Path,sys.argv[1:4])
out.mkdir(exist_ok=True,parents=True)
receipt=[]
for f in sorted(current.glob('*')):
 if not (previous/f.name).is_file():continue
 p=previous/f.name
 if f.suffix=='.gz':
  a,b=gzip.decompress(p.read_bytes()),gzip.decompress(f.read_bytes())
 elif f.suffix=='.json':
  a,b=json.loads(p.read_text()),json.loads(f.read_text())
  for d in (a,b):
   if isinstance(d,dict):
    for k in ['sourceCommit','commit','verifiedSourceDependencyCount']: d.pop(k,None)
  a,b=(json.dumps(v,separators=(',',':'),sort_keys=True).encode() for v in (a,b))
 elif f.suffix=='.csv':a,b=p.read_bytes(),f.read_bytes()
 else:continue
 sha=lambda b:hashlib.sha256(b).hexdigest()
 receipt.append(dict(name=f.name,before=sha(a),after=sha(b),semanticIdentical=a==b))
old=json.loads((previous/'register-summary.json').read_text());new=json.loads((current/'register-summary.json').read_text())
assert all(r['semanticIdentical'] for r in receipt)
assert new['privateViews']==186708 and new['housingBlocks']==8857
result={'previous':old['sourceCommit'],'current':new['sourceCommit'],'releaseSHA256':new['releaseSHA256'],'currentDependencies':new['verifiedSourceDependencyCount'],'previousDependencies':old['verifiedSourceDependencyCount'],'filesCompared':len(receipt),'identicalFilesModuloPinAndDependencyCount':sum(r['semanticIdentical'] for r in receipt),'currentStockCounts':{'housingBlocks':new['housingBlocks'],'closedViews':new['privateViews'],'cuts':new['cuts'],'cards':new['cards'],'faces':new['faces']},'files':receipt,'scope':'current native worker data; no live rendering state or stock/candidate gameplay claim'}
(out/'register-revalidation.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k!='files'},indent=2))
