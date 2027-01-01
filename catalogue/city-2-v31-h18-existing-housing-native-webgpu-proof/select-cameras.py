import pathlib,json,gzip,collections,sys,hashlib
P,M,R=map(pathlib.Path,sys.argv[1:4])
fresh=json.load(open(P/'route-lenses.json'))
fresh.append({'id':'golden/whole-city','eyes':[520,330,560],'target':[0,235,0],'fov':46,'kind':'authored fixed current source tools/media/shots/golden.js'})
# Same eye and identical prior inspection camera aim/FOV; current authored eye rerun independently.
prior1=json.load(open(sys.argv[4])); prior2=json.load(open(sys.argv[5]))
by={x['id']:x for x in fresh}
assert by['zone/still-pool']['eyes']==prior1['eye'] and by['golden/whole-city']['eyes']==prior2['eye']
fresh.extend([{'id':'inspection/residual-2595','eyes':prior1['eye'],'target':prior1['at'],'fov':prior1['fov']},{'id':'inspection/residual-1060','eyes':prior2['eye'],'target':prior2['at'],'fov':prior2['fov']}])
(P/'fresh-authored-cameras.json').write_text(json.dumps(fresh,indent=2))
lenses=['inspection/residual-2595','zone/still-pool','inspection/residual-1060','golden/whole-city']
selected={s['cell'] for s in json.load(gzip.open(P/'housing-gpu-selected.json.gz'))['cells']}
context=[]
for n in ['zone/still-pool','golden/whole-city']:
 data=json.load(open(R/(n.replace('/','-')+'.json')))
 c=collections.Counter()
 for g in data['ranked']:
  for r in g['rows']:
   if r['cell'] not in selected and not r['nearCell'] and not r['skyline']:c[r['cell']]+=r['wallPixels']
 context.extend([x for x,_ in c.most_common(3)])
context=list(dict.fromkeys(context))
(P/'camera-selection.json').write_text(json.dumps({'lenses':[{'lens':x} for x in lenses],'contextCells':context,'scope':'Current authored Still Pool route re-solved in native collision, current fixed Whole City eye source verified; both prior same-eye reaims included. Existing source FAR subset only, no full game.'},indent=2))
(P/'fresh-camera-receipt.json').write_text(json.dumps({'currentPin':'deeb975c680333613f30cfe6c0f2aa09d0b401b5','routeLens':'Native actual SpringCamera and local Physics re-solve from current marked source','priorEyesExact':True,'priorCameraHashes':[hashlib.sha256(pathlib.Path(x).read_bytes()).hexdigest() for x in sys.argv[4:6]],'fixedSource':'tools/media/shots/golden.js:10 (current exact Git blob)','lenses':lenses},indent=2))
print(context,lenses)
