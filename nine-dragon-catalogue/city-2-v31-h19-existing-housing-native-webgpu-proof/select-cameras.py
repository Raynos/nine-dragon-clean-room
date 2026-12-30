"""Choose current exact authored source eyes and two tight same-eye reaims at existing source housing.
Reaims are explicit inspection comparisons, not real gameplay poses."""
import pathlib,json,gzip,collections,sys,hashlib,math
P,M,R=map(pathlib.Path,sys.argv[1:4]); priorDir=pathlib.Path(sys.argv[4])
fresh=json.load(open(P/'route-lenses.json'))
for c in fresh:
 if 'eyes' not in c:c['eyes']=c['eye']
old={x['id']:x for x in fresh}
priorPaths=[priorDir/'current-own-window-camera.json',priorDir/'current-train-bridge-camera.json',pathlib.Path(sys.argv[5])]
for p in priorPaths:
 x=json.load(open(p));c=old[x['author']['id']]
 assert c['eyes']==x['eye'] and c['target']==x['at'] and c['fov']==x['fov'],p
load=lambda p:json.load(gzip.open(p))
d=load(P/'housing-gpu-selected.json.gz');selected={s['cell'] for s in d['cells']}
q={str(r['piece']):r for r in load(M/'source-owner-queue.json.gz')}
def inspection(name,base,groups,minfov=8,maxfov=26):
 s=[s for s in d['cells'] if str(q[s['piece']]['group']) in groups]; assert s
 lo=[min(x['center'][i]-x['half'][i] for x in s) for i in range(3)];hi=[max(x['center'][i]+x['half'][i] for x in s) for i in range(3)]
 c=[(a+b)*.5 for a,b in zip(lo,hi)]; eye=old[base]['eyes'];dist=math.dist(eye,c);extent=math.dist(lo,hi)/2
 fov=max(minfov,min(maxfov,2*math.degrees(math.atan(extent*1.5/dist))))
 return {'id':name,'eyes':eye,'target':c,'fov':fov,'sameExactAuthoredEye':base,'physicalOwners':[x['piece'] for x in s],'sourceGroups':sorted(groups),'targetBounds':[lo,hi],'inspectionOnly':True}
fresh.extend([inspection('inspection/own-window-2102-2103','golden/own-window',{'2102','2103'},8,20),inspection('inspection/whole-city-1059','golden/whole-city',{'1059'},8,20)])
lenses=['inspection/own-window-2102-2103','golden/own-window','golden/train-bridge','inspection/whole-city-1059']
(P/'fresh-authored-cameras.json').write_text(json.dumps(fresh,indent=2))
ctx=[];rankHashes={}
for n in ['golden/own-window','golden/train-bridge','golden/whole-city']:
 p=R/(n.replace('/','-')+'.json'); data=json.load(open(p)); rankHashes[p.name]=hashlib.sha256(p.read_bytes()).hexdigest()
 c=collections.Counter()
 for g in data['ranked']:
  for r in g['rows']:
   if r['cell'] not in selected and not r['nearCell'] and not r['skyline']:c[r['cell']]+=r['wallPixels']
 ctx.extend(x for x,_ in c.most_common(2))
ctx=list(dict.fromkeys(ctx))
(P/'camera-selection.json').write_text(json.dumps({'lenses':[{'lens':x} for x in lenses],'contextCells':ctx,'scope':'Current actual source native local Physics + authored source own-window re-solve and two fixed source camera paths; current source exact FAR context rankings (independently matched prior selection). Tight reaims from same verified source eyes, not gameplay or full city.'},indent=2))
(P/'fresh-camera-receipt.json').write_text(json.dumps({'currentPin':'76438c94347052e73e1384f053cf29a1f3a42646','routeLens':'Native actual SpringCamera/local Physics re-solve; train-bridge and whole-city current authored fixed source camera poses','priorEyesAndAimsExact':True,'priorCameraHashes':[hashlib.sha256(x.read_bytes()).hexdigest() for x in priorPaths],'rankHashes':rankHashes,'lenses':lenses,'contextCells':ctx},indent=2))
print(ctx,lenses)
