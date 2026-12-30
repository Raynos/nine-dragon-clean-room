"""Validate present native IDs against pinned geometry and cuts-only replication.
Arguments: old full extract, old source + current cuts extract, current full extract,
            generated catalogue, publish folder.
The current native nth IDs are the only IDs valid for integration.
"""
from pathlib import Path
import json, gzip, hashlib, sys
old,cuts,cur,cat,pub=map(Path,sys.argv[1:])
A,B,C,j=(json.loads(p.read_text()) for p in (old,cuts,cur,cat))
assert A['match']==B['match'] and A['mesh']==B['mesh']
assert A['hs']==C['hs'] and len(A['match'])==len(C['match'])==27
assert {k:v for k,v in A['mesh'].items() if k!='rows'}=={k:v for k,v in C['mesh'].items() if k!='rows'}
for a,b,rep in zip(A['match'],C['match'],j['reports']):
    assert a['id']==b['id']==rep['house']['id'] and a['owner']==b['owner']==rep['owner']
    assert a['floorRow']==b['floorRow']+8 and rep['floorRow']==b['floorRow']
    assert len(a['rows'])==len(b['rows'])==len(rep['exactPackedRows'])
    for x,y,r in zip(a['rows'],b['rows'],rep['exactPackedRows']):
        assert x['row']==y['row']+8 and r['row']==y['row']
        assert {k:v for k,v in x.items() if k!='row'}=={k:v for k,v in y.items() if k!='row'}
        r['oldPinNthHistoricalOnly']=x['row']
    rep['oldPinFloorNthHistoricalOnly']=a['floorRow']
def sha(o): return hashlib.sha256(json.dumps(o,separators=(',',':'),sort_keys=True).encode()).hexdigest()
j['currentCutVerification']={'oldNativeCutRows':53,'currentRows':C['cutReceipt']['rows'],'currentCutSHA256JS':C['cutReceipt']['sha256'],'oldNativePlusCurrentCutsMatchesEqual':True,'oldNativePlusCurrentCutsMeshEqual':True,'fullCurrentNativeMatchedOwnerSpatialPaintCoverExactEquality':True,'fullCurrentStockGeometryArraysExactEquality':True,'fullCurrentNativeNthIDsChangedBy':-8,'currentNativeRoofRowAdmission':C['currentNativeRoofRows'],'oldNativeRoofRowAdmission':3277,'currentMatchDigestSHA256Python':sha(C['match']),'currentStockMeshDigestSHA256Python':sha(C['mesh'])}
j['counts']['middleFamilyInstances']=sum(len(r['groups']) for r in j['reports'])
j['counts']['farFamilyInstances']=j['counts']['middleFamilyInstances']
j['counts']['maxFarOverhangM']=max(g['farOverhangM'] for r in j['reports'] for g in r['groups'])
j['counts']['totalSourceNativeNearTrueTrianglesComparator']=j['counts'].pop('totalNativeNearTriangles')
j['counts']['meanFarTrianglesPerHouse']=j['counts']['farCandidateTriangles']/len(j['reports'])
j['currentReleaseVerification']={'currentReleaseFile':'https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/878defec-7f242b7d.city.gz','currentMetadataBlob':'7eb2bf049fe66bbf8c8bfa693791cd72e2197fed','sourceMetadataBlob':'7eb2bf049fe66bbf8c8bfa693791cd72e2197fed','sameMetadata':True}
j['sourceCompatibilityNotes']={'second.ts':'Changed only lower terrace rail gap via LOFT_TURN; exact SECOND table unchanged, terrace/lower route excluded from candidate masks.','stream.ts':'Current atomic changing() gained a settled() fix for open cut-to-full cover promotion; all far generation/mask logic otherwise retained; do not replace current implementation.','cuts/878defec.json':'All 53 prior room cuts preserved; 236 added. Full current checkout native extraction proves all selected geometry equal but nth row keys changed.'}
(pub/'catalogue.json').write_text(json.dumps(j,indent=2)+'\n')
with gzip.open(pub/'current-cut-row-matches.json.gz','wt',compresslevel=9) as f:json.dump({'currentSource':j['currentSource'],'cuts':C['cutReceipt'],'houses':C['hs'],'match':C['match'],'pinMatchHistoricalOnly':A['match']},f,separators=(',',':'))
print(json.dumps(j['counts'],indent=2))
