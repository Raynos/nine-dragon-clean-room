import json,gzip,hashlib,csv,sys,collections
from pathlib import Path
p=Path(sys.argv[1]); s=json.loads((p/'register-summary.json').read_text()); m=json.loads((p/'view-manifest.json').read_text())
faces=set(); views=set(); dims=collections.Counter(); bysource=collections.Counter(); matched_groups=collections.Counter(); n=0; rows=0
for f in m['parts']:
 b=(p/f['file']).read_bytes(); assert len(b)==f['bytes']; assert hashlib.sha256(b).hexdigest()==f['sha256']
 arrived=json.loads(gzip.decompress(b)); assert [x['cell'] for x in arrived]==f['cells']
 a_count=0; v_count=0
 for c in arrived:
  for x in c['rows']:
   key=(c['cell'],x['f'][0],x['f'][1]); assert key not in faces;faces.add(key);rows+=1;a_count+=1
   owner=x['o']
   for v in x['v']:
    ident=key+tuple(v[:3]);assert ident not in views;views.add(ident)
    assert all(z>0 for z in [v[7],v[8],v[11],v[12]]);dims[v[3]]+=1;n+=1;v_count+=1
    if len(owner)==1:
     assert len(owner[0])==3; bysource[owner[0][2]]+=1;matched_groups[owner[0][0]]+=1
    elif not owner:bysource['unmatched']+=1
    else:bysource['ambiguous']+=1
 assert a_count==f['faces'] and v_count==f['views']
assert len(faces)==s['faces']==44493 and n==s['privateViews']==186708
assert dict(dims)==s['viewKinds']
blocks=json.loads(gzip.decompress((p/'housing-blocks.json.gz').read_bytes())); assert len(blocks)==8857 and len({x[0] for x in blocks})==8857
groups=json.loads(gzip.decompress((p/'groups.json.gz').read_bytes()));unique={q['id'] for q in groups}
assert sum(q['housingBlocks'] for q in groups)==8857
for k,v in matched_groups.items():assert k in unique;assert next(q for q in groups if q['id']==k)['windowViews']==v
assert len([q for q in groups if q['housingBlocks'] and not q['facadeFaces']])==82
with (p/'unmatched-housing-groups.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['group','housing_blocks','covered_or_gone_candidate_blocks','midpoint_location_cues','nominal_bands'])
 for q in sorted((q for q in groups if q['housingBlocks'] and not q['facadeFaces']),key=lambda q:-q['housingBlocks']):
  w.writerow([q['id'],q['housingBlocks'],q['coveredHousing'],json.dumps(q['locations']),json.dumps(q['bands'])])
proof={'commit':s['sourceCommit'],'shardsVerified':len(m['parts']),'distinctFaceKeys':rows,'distinctClosedViewKeys':n,'housingBlocks':len(blocks),'housingGroupsWithoutUniqueFront':82,'viewsByExactSourceShapeOrUnmatched':dict(bysource),'allPositiveLocalDimensions':True,'schema':'cell + face.id + ordinal + row + col + seed; original source group/piece only when uniquely known','scope':'exact stock native render data inventory after cuts, not apartment count or live visibility/integration'}
(p/'register-verification.json').write_text(json.dumps(proof,indent=2)+'\n');print(proof)
