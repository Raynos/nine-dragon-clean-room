import gzip,json,pathlib,collections
P=pathlib.Path(__file__).parent;Q=pathlib.Path('nd2-v31-hour22-opaque-queue')
D=json.load(gzip.open(Q/'current-native-extraction.json.gz'));F=json.load(gzip.open(Q/'exact-h22-opaque-owner-plan.json.gz'));stock=json.load(gzip.open(Q/'stock-reaim-evidence.json.gz'));assert F['sourcePin']==D['receipt']['source']=='854c5ef61bb0f3c9c8b8d782481c63d98c72c081'
src={r['piece']:r for r in F['selectedExactRows']};used=set(src);sets=[]
for i,f in enumerate(F['selectedFamilies']):
 sets.append({'profile':i,'name':f'{i+1:02d}-'+f['family'],'description':f['architecturalTreatment'],'owners':f['sourceOwners']})
assert len(sets)==18 and len(used)==48
rows=[r for r in D['rows']if r['piece']in used]
for r in rows:
 p=src[r['piece']];v=p['firstHitCurrentStock'];assert v['combined']>=100 and not p['materialHold'];r['prior']={**r['prior'],'clearFAR':v['combined'],'scope':'fresh exact stock side/lower reaim first-hit','freshStock':v}
out={**D,'rows':rows,'group':[r for r in D['group']if r['id']in used]}
json.dump(out,gzip.open(P/'source-native.json.gz','wt'),separators=(',',':'))
(P/'source-native-receipt.json').write_text(json.dumps({**D['receipt'],'actualNativeRows':len(rows),'wholeOwnerCount':len(used),'selectionExactSourceRows':len(rows),'currentSourcePinUnchanged':True}))
(P/'model-selection.json').write_text(json.dumps({'families':sets,'freshStockReaimReceipts':stock,'freshStockFirstHitByOwner':{k:r['firstHitCurrentStock'] for k,r in src.items()},'selectedOwners':len(used),'selectedModels':len(sets),'sourcePin':D['receipt']['source'],'scope':'Existing whole original owners only. Every source owner >=100 actual current stock same-eye reaim side/lower pixels. No code27/38/short16 material holds.'},indent=2)+'\n')
print(len(sets),len(used))
