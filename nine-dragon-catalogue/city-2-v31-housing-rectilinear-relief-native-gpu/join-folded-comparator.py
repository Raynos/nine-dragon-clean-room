'''Same camera, same native source shader, same reserved slots for both candidate relief forms.'''
import gzip,json,hashlib,pathlib,sys
p=pathlib.Path(__file__).parent
a=json.load(gzip.open(p/'whole-preview-data.json.gz'));b=json.load(gzip.open(pathlib.Path(sys.argv[1])/'whole-preview-data.json.gz'))
assert a['nativeInfo']==b['nativeInfo'] and a['cameras']==b['cameras'] and a['palette']==b['palette']
for r,s in zip(a['rows'],b['rows']):
 assert r['id']==s['id'] and r['stock']==s['stock'] and r['stockHash']==s['stockHash'] and r['phaseBank']==s['phaseBank'] and r['changed']==s['changed'] and r['stockRoom']==s['stockRoom']
 r['folded']=s['candidate'];r['foldedTriangles']=s['candidateTriangles'];r['foldedHash']=s['candidateHash'];r['foldedCapacity']=s['capacity'];r['rectilinearCapacity']=r['capacity'].copy()
 r['capacity']={k:max(v,s['capacity'][k]) for k,v in r['capacity'].items()}
e=json.dumps(a,separators=(',',':')).encode();(p/'whole-comparison-data.json.gz').write_bytes(gzip.compress(e,mtime=0,compresslevel=9))
(p/'comparison-data-receipt.json').write_text(json.dumps({'dataSHA256':hashlib.sha256(e).hexdigest(),'sourcePin':a['nativeInfo']['source'],'cameras':a['cameras'],'rows':[{k:v for k,v in r.items() if k not in ('stock','candidate','folded')} for r in a['rows']],'scope':'Actual exact same stock cells + folded prior candidate and rectilinear alternative, shared max reservation for true native Whole GPU comparison.'},indent=2)+'\n')
