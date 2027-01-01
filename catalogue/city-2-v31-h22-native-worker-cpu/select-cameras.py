"""Use current actual source fixed/settled eyes; tight re-aims are inspections, not gameplay."""
import pathlib,json,gzip,collections,sys,hashlib,math
P,M,R,prior,other=map(pathlib.Path,sys.argv[1:6]);fresh=json.load(open(P/'route-lenses.json'))
for c in fresh:
 if 'eyes' not in c:c['eyes']=c['eye']
old={x['id']:x for x in fresh}
check=[]
for pkg in [prior,other]:
 for p in pkg.glob('current-*-camera.json'):
  x=json.load(open(p)); n=x['author']['id']
  if n not in old:continue
  c=old[n];assert c['eyes']==x['eye'] and c['target']==x['at'] and c['fov']==x['fov'],p
  check.append({'file':str(p),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
d=json.load(gzip.open(P/'housing-gpu-selected.json.gz'));selected={s['cell'] for s in d['cells']};q={str(r['piece']):r for r in json.load(gzip.open(M/'source-owner-queue.json.gz'))}
def inspection(name,base,groups,loFov=8,hiFov=18):
 s=[s for s in d['cells'] if str(q[s['piece']]['group']) in set(groups)];assert s,name
 lo=[min(x['center'][i]-x['half'][i] for x in s) for i in range(3)];hi=[max(x['center'][i]+x['half'][i] for x in s) for i in range(3)]
 c=[(a+b)*.5 for a,b in zip(lo,hi)];eye=old[base]['eyes'];dist=math.dist(eye,c);extent=math.dist(lo,hi)/2
 fov=max(loFov,min(hiFov,2*math.degrees(math.atan(extent*1.4/dist))))
 return {'id':name,'eyes':eye,'target':c,'fov':fov,'sameExactSourceEye':base,'physicalOwners':[x['piece'] for x in s],'sourceGroups':sorted(groups),'targetBounds':[lo,hi],'inspectionOnly':True}
pairs=[('inspection/whole-city-1889-1910','golden/whole-city',['1889','1892','1895','1910']),('inspection/goodnight-bridge-3752-3764','zone/goodnight-bridge',['3764','3763','3762','3758','3752']),('inspection/tea-hill-2564-2696','golden/tea-hill',['2696','2564','3487'])]
for name,base,groups in pairs:
 if any(str(q[s['piece']]['group']) in groups for s in d['cells']):fresh.append(inspection(name,base,groups))
lenses=[x['id'] for x in fresh if x.get('inspectionOnly')]+['golden/whole-city']
(P/'fresh-authored-cameras.json').write_text(json.dumps(fresh,indent=2));ctx=[];rankHashes={}
for n in ['golden/whole-city','zone/goodnight-bridge','golden/tea-hill']:
 p=R/(n.replace('/','-')+'.json');data=json.load(open(p));rankHashes[p.name]=hashlib.sha256(p.read_bytes()).hexdigest();c=collections.Counter()
 for g in data['ranked']:
  for r in g['rows']:
   if r['cell'] not in selected and not r['nearCell'] and not r['skyline']:c[r['cell']]+=r['wallPixels']
 ctx.extend(k for k,_ in c.most_common(2))
ctx=list(dict.fromkeys(ctx))
(P/'camera-selection.json').write_text(json.dumps({'lenses':[{'lens':x} for x in lenses],'contextCells':ctx,'scope':'Native current author fixed/route-settled eyes, re-aim inspections and complete Whole authored lens. Exact selected source cells plus strongest unchanged source context cells, not full game.'},indent=2))
(P/'fresh-camera-receipt.json').write_text(json.dumps({'currentPin':'854c5ef61bb0f3c9c8b8d782481c63d98c72c081','priorAuthoredEyesAndAimsExact':True,'priorCameraHashes':check,'rankHashes':rankHashes,'lenses':lenses,'contextCells':ctx},indent=2))
print(ctx,lenses,[(x['id'],x['fov']) for x in fresh if x.get('inspectionOnly')])
