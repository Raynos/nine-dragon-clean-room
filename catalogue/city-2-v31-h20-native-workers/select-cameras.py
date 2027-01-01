"""Current exact authored source eyes with two inspection reaims on original housing."""
import pathlib,json,gzip,collections,sys,hashlib,math
P,M,R=map(pathlib.Path,sys.argv[1:4]); priorDir=pathlib.Path(sys.argv[4])
fresh=json.load(open(P/'route-lenses.json'))
for c in fresh:
 if 'eyes' not in c:c['eyes']=c['eye']
old={x['id']:x for x in fresh}
priorPaths=[priorDir/'current-whole-city-camera.json',priorDir/'current-square-from-above-camera.json',priorDir/'current-own-window-camera.json']
for p in priorPaths:
 x=json.load(open(p));c=old[x['author']['id']]
 assert c['eyes']==x['eye'] and c['target']==x['at'] and c['fov']==x['fov'],p
load=lambda p:json.load(gzip.open(p))
d=load(P/'housing-gpu-selected.json.gz');selected={s['cell'] for s in d['cells']};q={str(r['piece']):r for r in load(M/'source-owner-queue.json.gz')}
def inspection(name,base,groups,minfov=8,maxfov=26):
 s=[s for s in d['cells'] if str(q[s['piece']]['group']) in groups]; assert s
 lo=[min(x['center'][i]-x['half'][i] for x in s) for i in range(3)];hi=[max(x['center'][i]+x['half'][i] for x in s) for i in range(3)]
 c=[(a+b)*.5 for a,b in zip(lo,hi)]; eye=old[base]['eyes'];dist=math.dist(eye,c);extent=math.dist(lo,hi)/2
 fov=max(minfov,min(maxfov,2*math.degrees(math.atan(extent*1.5/dist))))
 return {'id':name,'eyes':eye,'target':c,'fov':fov,'sameExactAuthoredEye':base,'physicalOwners':[x['piece'] for x in s],'sourceGroups':sorted(groups),'targetBounds':[lo,hi],'inspectionOnly':True}
fresh.extend([inspection('inspection/whole-city-1891-1893-1896-1899','golden/whole-city',{'1891','1893','1896','1899'},8,20),inspection('inspection/square-from-above-476-481','golden/square-from-above',{'476','481'},8,24)])
lenses=['inspection/whole-city-1891-1893-1896-1899','golden/whole-city','golden/square-from-above','inspection/square-from-above-476-481']
(P/'fresh-authored-cameras.json').write_text(json.dumps(fresh,indent=2))
ctx=[];rankHashes={}
for n in ['golden/whole-city','golden/square-from-above','golden/own-window']:
 p=R/(n.replace('/','-')+'.json'); data=json.load(open(p)); rankHashes[p.name]=hashlib.sha256(p.read_bytes()).hexdigest()
 c=collections.Counter()
 for g in data['ranked']:
  for r in g['rows']:
   if r['cell'] not in selected and not r['nearCell'] and not r['skyline']:c[r['cell']]+=r['wallPixels']
 ctx.extend(x for x,_ in c.most_common(2))
ctx=list(dict.fromkeys(ctx))
(P/'camera-selection.json').write_text(json.dumps({'lenses':[{'lens':x} for x in lenses],'contextCells':ctx,'scope':'Current actual authored Whole City and Square From Above fixed source lenses, tight same-eye existing architecture inspections, current source exact FAR context ranks. Not gameplay or full city.'},indent=2))
(P/'fresh-camera-receipt.json').write_text(json.dumps({'currentPin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','routeLens':'Current native actual source fixed cameras, and own-window SpringCamera local Physics source re-solve used for context rank','priorEyesAndAimsExact':True,'priorCameraHashes':[hashlib.sha256(x.read_bytes()).hexdigest() for x in priorPaths],'rankHashes':rankHashes,'lenses':lenses,'contextCells':ctx},indent=2))
print(ctx,lenses)
