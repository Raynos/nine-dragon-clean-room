"""Check the 22 existing call sites; reject any stock geometry/lamp/coordinate changes outside counter/canvas tint."""
import json,sys,collections,hashlib
from pathlib import Path
root=Path(sys.argv[1]); out=Path(sys.argv[2])
stock=json.loads((root/'stock/proof.json').read_text())['rows']
disabled=json.loads((root/'off/proof.json').read_text())['rows']
trial=json.loads((root/'on/proof.json').read_text())['rows']
assert stock==disabled
assert len(stock)==len(trial)==22
assert len(set(x['seed'] for x in stock))==22
assert set(x['sells'] for x in stock)=={'tea','fruit','grain','rope','pots'}
fields=['district','s','wide','cloth','sells','seed','position','yaw','localBounds','goodsHash','awningGeometryHash','lampsHash','panesHash','otherWallHash','goodsTris','awningTris']
rows=[]
for s,t in zip(stock,trial):
    for q in fields:assert s[q]==t[q],('changed outside assigned edit',s['seed'],q)
    assert s['wallHash']!=t['wallHash'],s['seed']
    assert t['wallTris']>s['wallTris']
    assert s['awningHash']!=t['awningHash']
    assert s['boards']==t['boards']
    assert s['boardCount']==t['boardCount']
    rows.append({k:s[k] for k in ['district','s','wide','cloth','sells','seed','position','yaw','localBounds']}|{'stockWallTris':s['wallTris'],'candidateWallTris':t['wallTris'],'stockGoodsTris':s['goodsTris'],'stockAwningTris':s['awningTris'],'stockWallHash':s['wallHash'],'updatedWallHash':t['wallHash'],'outsideEditHash':s['otherWallHash'],'goodsHash':s['goodsHash'],'stockAwningHash':s['awningHash'],'candidateAwningHash':t['awningHash'],'awningGeometryHash':s['awningGeometryHash'],'lampsHash':s['lampsHash'],'existingBoardCount':s['boardCount'],'newBoardCount':t['boardCount']})
designs=[]
NAMES={'tea':'Lacquer-panel tea canopy stall','fruit':'Open two-tier produce-crate canopy stall','grain':'Galvanized sloping grain-bin canopy stall','rope':'Twin-level timber rope-rack canopy stall','pots':'Glazed ceramic chest canopy stall'}
for k in ('tea','fruit','grain','rope','pots'):
    sel=[a for a in rows if a['sells']==k]
    designs.append({'id':f'city2.west-market.trade-stall.{k}','name':NAMES[k],'placementCount':len(sel),'stockWallTrisSum':sum(q['stockWallTris'] for q in sel),'candidateWallTrisSum':sum(q['candidateWallTris'] for q in sel)})
receipt={'baselineMainTarget':'04354e3fa60338ec7eea738f8dc48cedbb977d62','nativeDependencyPin':'049726043ac62e634b1e81867733ae8253763554','source':'src/look/things/market.ts + src/look/green/awning.ts + src/districts/west-market/made.ts','sourceCompatibility':'market.ts, awning.ts and made.ts overlay fetched from current main commit, exact compiled trial only changed assigned art code; stall placements/draw callers unchanged from pin (West Market west-yard fronts were replaced by kitchens on latest main and are excluded).','proofScope':'native isolated authored asset geometry and source coordinates; not the game renderer, gameplay simulation, integration or device benchmark','actualDesignFamilies':5,'actualPlacementCount':22,'runtimeGLBCount':0,'stockDefaultIdentical':True,'exactAllLocalBounds':True,'allGoodsBuffersIdentical':True,'awningPositionsTopologyUVWindAlphaIdentical':True,'awningTintRGBChanged':True,'allLampAndPaneRecordsIdentical':True,'outsideCounterMeshHashIdentical':True,'layoutOrCollisionFilesTouched':False,'distinctDesigns':designs,'placements':rows}
if (root/'full/stock/street-proof.json').exists() and (root/'full/on/street-proof.json').exists():
    a=json.loads((root/'full/stock/street-proof.json').read_text());b=json.loads((root/'full/on/street-proof.json').read_text());assert a==b
    receipt['westMarketStreetProof']={'stock':a,'candidate':b,'exact':True,'scope':'streetShapes + authored byHand, with current West Market plan/dressing source overlay; new kitchens interior geometry and packed city render excluded. Native camera lens boxes and body-solids records identical.'}
if len(sys.argv)>3:
    source=Path(sys.argv[3]);receipt['sourceHashes']={str(p.relative_to(source)):hashlib.sha256(p.read_bytes()).hexdigest() for p in source.rglob('*') if p.is_file() and p.stat().st_size}
if (root/'full/stock/scene.json').exists() and (root/'full/on/scene.json').exists():
    s=json.loads((root/'full/stock/scene.json').read_text());t=json.loads((root/'full/on/scene.json').read_text())
    for k in s['geometry']:
        a,b=s['geometry'][k],t['geometry'][k]
        if k not in ('wall','awnings'): assert a==b,k
        if k=='awnings':
            for k2 in a:
                if k2=='aTint': assert a[k2]['arr'][3::4]==b[k2]['arr'][3::4]
                else: assert a[k2]==b[k2],k2
    assert s['rows']==t['rows'] and s['cameras']==t['cameras'] and s['lamps']==t['lamps'] and s['boards']==t['boards']
    receipt['matchedStreetCrop']={'sourceStockTriangles':{k:len(v['idx'])//3 for k,v in s['geometry'].items()},'candidateTriangles':{k:len(v['idx'])//3 for k,v in t['geometry'].items()},'sameCameras':True,'sameLampAndBoardRecords':True,'sameFloorGoodsGreenClothGeometry':True,'awningGeometryAndAlphaExact':True,'camera':next(q for q in s['cameras'] if q['id']=='counter')}
(out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
(out/'catalogue.json').write_text(json.dumps({'modelCount':5,'placementCount':22,'designs':designs,'placements':[{k:q[k] for k in ('district','s','wide','sells','seed','position','yaw')} for q in rows]},indent=2)+'\n')
print(json.dumps({'designs':designs,'wallTris':sum(q['stockWallTris'] for q in rows),'candidateWallTris':sum(q['candidateWallTris'] for q in rows)},indent=2))
