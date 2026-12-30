"""Validate the actual patched-room import receipts produced by integration.mjs."""
import json,sys
from pathlib import Path
p=Path(sys.argv[1]);pack=Path(sys.argv[2]);baseline=(p/'stock-integration.json').read_bytes()
assert baseline==(p/'default-integration.json').read_bytes()==(p/'invalid-integration.json').read_bytes()
a=json.loads(baseline);b=json.loads((p/'cedar-integration.json').read_text())
assert a.keys()==b.keys();diffs={};ct=0
for k in a:
 assert a[k]['metadata']==b[k]['metadata'] and a[k]['solids']==b[k]['solids']
 old,new=a[k]['pieces'],b[k]['pieces'];assert len(old)==len(new)
 changed=[]
 for i,(o,n) in enumerate(zip(old,new)):
  assert {k:v for k,v in o.items() if k!='hash'}=={k:v for k,v in n.items() if k!='hash'}
  if o['hash']!=n['hash']:changed.append(i)
 assert len(changed)==(5 if a[k]['metadata'].get('kit',{}).get('kind')=='baths' else 0)
 if changed:diffs[k]=changed;ct+=len(changed)
assert ct==50
receipt=json.loads((pack/'receipt.json').read_text())
for q in receipt['rooms']:
 for r in q['pieces']:
  assert a[q['id']]['pieces'][r['index']]['hash']==r['stockSha']
  assert b[q['id']]['pieces'][r['index']]['hash']==r['revisedSha']
receipt2={'actualPatchIntegration':True,'districtRoomCardsTested':len(a),'unchangedUnrelatedCards':len(a)-len(diffs),'changedBathhouseCards':len(diffs),'changedParts':ct,'defaultAndUnknownFlagByteIdenticalToStock':True,'allMetadataPlacementCollisionAndActionDataUnchanged':True,'changedIndicesByRoom':diffs}
(pack/'integration-receipt.json').write_text(json.dumps(receipt2,indent=2)+'\n')
print('stock/default/invalid identical; only',len(diffs),'bathhouses,',ct,'part hashes changed; all layout and metadata preserved.')
