"""Independently join exact admitted source owner data to root H23 current rank rows/refs."""
import pathlib,json,gzip,hashlib,sys,collections
P,R=map(pathlib.Path,sys.argv[1:3]);load=lambda p:json.load(gzip.open(p));d=load(P/'housing-phase-data.json.gz')['cells'];selection={x['piece'] for x in load(P/'housing-gpu-selected.json.gz')['cells']};k=lambda x:(str(x['piece']),x['cell'])
all={k(x):x for x in d};rows={k(r):r for r in load(R/'current-native-ranked-rows.json.gz') if k(r) in all};assert len(rows)==len(all)
for key,r in rows.items():
 s=all[key];assert r['row']==s['nth'] and r['pieceIndex']==s['pieceIndex'] and r['center']==s['center'] and r['half']==s['half'] and r['paint']==s['paint'] and r['nativeMeshHash']==s['nativeHash'] and r['far'] and r['phone'] and not r['hull'] and not r['inside'] and not r['near'] and not r['since'] and not r['was'],(key,r,s)
refs=load(R/'current-ranked-refs.json.gz');scope=['golden/whole-city','zone/goodnight-bridge','golden/tea-hill','golden/carp-on-cables','golden/square-from-above','golden/own-window'];by=collections.defaultdict(collections.Counter)
for r in refs:
 key=k(r)
 if key not in all or r['lens'] not in scope:continue
 s=all[key];assert r['row']==s['nth'] and r['center']==s['center'] and r['half']==s['half'] and r['paint']==s['paint']['as']
 if r['nearCell'] or r['possibleCards130'] or r['skyline']:continue
 by[r['lens']][str(r['piece'])]+=r['wallPixels']
prior=json.load(open(P/'current-rank-source-rejoin-receipt.json'));out=[]
for x in prior['rows']:
 name=x['lens'];total=sum(by[name].values());sel=sum(n for p,n in by[name].items() if p in selection)
 assert total==x['allCurrentAdmittedClearFARWallPixels'] and sel==x['actualCurrentSelectedClearFARWallPixels'],(name,total,sel,x)
 out.append({'lens':name,'physicalExactRows':len(by[name]),'totalWallPixels':total,'selectedWallPixels':sel,'scoreMatchesIndependentPhysicalRejoin':True})
(P/'current-root-rank-exact-join.json').write_text(json.dumps({'sourcePin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','currentNativeRankRowsExact':len(rows),'allCurrentSourcePhysicalAndOrdinalFieldsMatch':True,'rootNativeRankSHA256':hashlib.sha256((R/'current-native-ranked-rows.json.gz').read_bytes()).hexdigest(),'rootCurrentRefSHA256':hashlib.sha256((R/'current-ranked-refs.json.gz').read_bytes()).hexdigest(),'routes':out,'scope':'Root historical remap current native exact rows and current rank references independently rejoined to all current actual admitted source rows, including actual current nth and pieceIndex. Not runtime visibility.'},indent=2)+'\n')
print(out)
