"""Exact current authored Square source eye and previously recorded real dive eye; tighter reaims explicit inspection."""
import pathlib,json,gzip,collections,sys,hashlib,math
P,M,R=map(pathlib.Path,sys.argv[1:4]); prior=pathlib.Path(sys.argv[4]);other=pathlib.Path(sys.argv[5])
fresh=json.load(open(P/'route-lenses.json'))
for c in fresh:
 if 'eyes' not in c:c['eyes']=c['eye']
old={x['id']:x for x in fresh}
priorPaths=[prior/'current-square-from-above-camera.json',prior/'current-mask-yard-camera.json',prior/'current-whole-city-camera.json']
for p in priorPaths:
 x=json.load(open(p));c=old[x['author']['id']]
 assert c['eyes']==x['eye'] and c['target']==x['at'] and c['fov']==x['fov'],p
ar=next(x for x in json.load(open(prior/'lenses.json')) if x['id']=='archive/dive-9000ms')
br=next(x for x in json.load(open(other/'lenses.json')) if x['id']=='archive/dive-9000ms')
assert ar==br and ar['eye']==[float(ar['trace']['eye_'+i]) for i in 'xyz'];old[ar['id']]={'id':ar['id'],'eyes':ar['eye'],'target':ar['target'],'fov':ar['fov'],'recordedEye':True}
d=json.load(gzip.open(P/'housing-gpu-selected.json.gz'));selected={s['cell'] for s in d['cells']};q={str(r['piece']):r for r in json.load(gzip.open(M/'source-owner-queue.json.gz'))}
def inspection(name,base,groups,loFov=8,hiFov=26):
 s=[s for s in d['cells'] if str(q[s['piece']]['group']) in groups];assert s
 lo=[min(x['center'][i]-x['half'][i] for x in s) for i in range(3)];hi=[max(x['center'][i]+x['half'][i] for x in s) for i in range(3)]
 c=[(a+b)*.5 for a,b in zip(lo,hi)];eye=old[base]['eyes'];dist=math.dist(eye,c);extent=math.dist(lo,hi)/2
 fov=max(loFov,min(hiFov,2*math.degrees(math.atan(extent*1.5/dist))))
 return {'id':name,'eyes':eye,'target':c,'fov':fov,'sameExactSourceEye':base,'physicalOwners':[x['piece'] for x in s],'sourceGroups':sorted(groups),'targetBounds':[lo,hi],'inspectionOnly':True,'recordedEye':bool(old[base].get('recordedEye'))}
fresh.extend([inspection('inspection/recorded-dive-3138-3148','archive/dive-9000ms',{'3138','3139','3142','3143','3145','3146','3147','3148'},8,22),inspection('inspection/square-from-above-486','golden/square-from-above',{'486'},8,22)])
lenses=['inspection/recorded-dive-3138-3148','inspection/square-from-above-486','golden/square-from-above']
(P/'fresh-authored-cameras.json').write_text(json.dumps(fresh,indent=2))
ctx=[];rankHashes={}
for n in ['archive/dive-9000ms','golden/square-from-above','zone/mask-yard']:
 p=R/(n.replace('/','-')+'.json');data=json.load(open(p));rankHashes[p.name]=hashlib.sha256(p.read_bytes()).hexdigest();c=collections.Counter()
 for g in data['ranked']:
  for r in g['rows']:
   if r['cell'] not in selected and not r['nearCell'] and not r['skyline']:c[r['cell']]+=r['wallPixels']
 ctx.extend(x for x,_ in c.most_common(2))
ctx=list(dict.fromkeys(ctx))
(P/'camera-selection.json').write_text(json.dumps({'lenses':[{'lens':x} for x in lenses],'contextCells':ctx,'scope':'Current authored exact Square source eye and previously actual recorded dive eye, tighter same-eye inspections (not original gameplay aim), independently rejoined current source context ranks; not full game.'},indent=2))
(P/'fresh-camera-receipt.json').write_text(json.dumps({'currentPin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','priorAuthoredEyesAndAimsExact':True,'priorCameraHashes':[hashlib.sha256(x.read_bytes()).hexdigest() for x in priorPaths],'archivedRealEyeTraceExactAcrossTwoPriorFrozenPackages':ar,'archiveLensHashes':[hashlib.sha256((x/'lenses.json').read_bytes()).hexdigest() for x in [prior,other]],'rankHashes':rankHashes,'lenses':lenses,'contextCells':ctx},indent=2))
print(ctx,lenses)
