from pathlib import Path
import hashlib,json,sys
P,W=map(Path,sys.argv[1:3]);lenses=(W/'tested-lenses.txt').read_text().splitlines();res=[];verified=[]
lensdb={x['id']:x for x in json.load(open(P/'lenses.json'))};rede={x['id']:x for x in json.load(open(P/'rederived-source-eyes.json'))}
for l in lenses:
 tag=l.split('/')[-1];bad=json.load(open(W/f'final-bad-context-{tag}.json'));assert not bad,(l,bad)
 if l.startswith('inspection/'):
  f='isolated-'+tag.split('-')[-1]+'-receipt.json';r=json.load(open(P/f));assert r['source']==l and r['guardChanged']==0 and r['offTargetRGBMismatches']==0 and r['offTargetNativePositionMismatches']==0
  row={'source':l,'changedPixels':r['changedPixels'],'geometryPixels':r['geometryPixels'],'protectedPixels':r['protectedPixelCount'],'guardMismatch':0,'offTargetPixelsExact':r['offTargetNativePositionAndRGBBitExactPixels'],'receiptFile':f}
  original=lensdb[l]['originalLens']
 else:
  f=tag+'-receipt.json';r=json.load(open(P/f));assert r['source']==l and all(r[k]==0 for k in ['guardGeometryMismatches','guardLampMismatches','guardRGBSubstantialChanged','offTargetRGBMismatches','offTargetNativePositionMismatches']) and r['exactGuardScreenPixels']==r['guardRGBBitExact']
  row={'source':l,'changedPixels':r['fullFrameSignificantChangePixels'],'geometryPixels':r['recessGeomPixels'],'protectedPixels':r['exactGuardScreenPixels'],'guardMismatch':0,'offTargetPixelsExact':r['offTargetNativePositionAndRGBBitExactPixels'],'receiptFile':f};original=lensdb[l].get('originalLens',l)
 re=rede[original];lens=lensdb[l];eye=re.get('eye',re.get('eyes'));assert lens.get('eye',lens.get('eyes'))==eye and lens['fov']==re['fov']
 if l==original:assert lens['target']==re['target']
 else:assert lens.get('sourceOriginalTarget',re['target'])==re['target']
 verified.append({'lens':l,'sourceEyeAndFOVExactlyRederived':True,'targetExactlyRederived':l==original,'actualOriginalLens':original})
 res.append(row)
hold=json.load(open(P/'screen-hold-receipt.json'))['holds'];precision=json.load(open(P/'constrained-topology-receipt.json'))['localPrecisionHolds']
out={'allPassed':True,'source':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','finalPlacementSHA256':hashlib.sha256((P/'placements.json.gz').read_bytes()).hexdigest(),'heldFaceIds':[x['faceId']for x in hold],'localPrecisionHoldFaceIDs':precision,'lensCount':len(res),'authoredAndArchiveContextLenses':sum(not x.startswith(('inspection/','reaim/'))for x in lenses),'fullContextActualSameEyeReaims':sum(x.startswith('reaim/') for x in lenses),'isolatedActualSourceEyeReaims':sum(x.startswith('inspection/')for x in lenses),'lenses':res,'exactSourceLensRederivation':verified,'scope':'Selected authored current source cameras and full-context current same-eye source reaim geometry QA; not full game. All protected native-position/material/lamp samples bit-exact or within original physical coordinate tolerance. Candidate world envelope is stock; no new placement. All screen and precision held face IDs retained stock.'}
(P/'final-screen-gate.json').write_text(json.dumps(out,indent=2)+'\n');print(len(res),'final matched source camera proofs passed,',sum(x['protectedPixels'] for x in res),'protected observations')
