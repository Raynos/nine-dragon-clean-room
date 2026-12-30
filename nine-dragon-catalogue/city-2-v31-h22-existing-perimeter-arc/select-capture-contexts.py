import gzip,json,collections,sys,pathlib,math
P,R=map(pathlib.Path,sys.argv[1:3])
fit=json.load(gzip.open(P/'placements.json.gz'));owners={x['owner']for x in fit if x['pockets'] and not x.get('screenGeometryHeld')}
gate={a['piece']:{q['lens']:q for q in a['currentGate']}for a in json.load(gzip.open(P/'native-owner-admission.json.gz'))}
queue=json.load(open(R/'publish/group0-ring-queue.json'));refs=json.load(gzip.open(R/'area/collected/current-ranked-refs.json.gz'))
lenses={l['id']:l for l in json.load(open(P/'lenses.json'))}
rows=[]
for name in ['golden/river','zone/riverside','golden/bridges','golden/train-bridge','harbour/wide-3000ms']:
 source=next(x for x in queue['primary']if x['lens']==name);eligible=[]
 for x in source['owners']:
  p=x['piece'];g=gate[p][name]
  assert not(g['near']or g['possibleCover']or g['skyline']), (p,name,g)
  if p in owners:eligible.append(x)
 target={x['cell']for x in eligible}
 by=collections.Counter()
 for x in refs:
  if x['lens']==name and x['cell']not in target and not x['possibleCards130']and not x['skyline']:
   by[(x['cell'],bool(x['nearCell']))]+=x['pixels']
 context=[{'cell':c,'mode':'near-stock' if near else 'far-stock','archivedExactCurrentRankPixels':n}for (c,near),n in by.most_common(6)]
 l=lenses[name]
 for c in l.get('localCells',[]):
  if c not in target and not any(x['cell']==c for x in context):context.append({'cell':c,'mode':'near-stock','archivedExactCurrentRankPixels':None,'source':'current exact original route collision local cell'})
 eye=l.get('eyes',l.get('eye'));print(name,len(eligible),sum(x['wallPixels']for x in eligible),target,context)
 rows.append({'lens':name,'camera':{'eye':eye,'target':l['target'],'fov':l['fov'],'up':l.get('up',[0,1,0]),'quat':l.get('quat'),'feet':l.get('feet',l.get('hero')),'kind':l.get('kind',l.get('scope'))},'selectedOwners':eligible,'targetCells':sorted(target),'contextCells':context,'historicalExactCurrentWallSamples':sum(x['wallPixels']for x in eligible),'sourceGuardAssociationCount':sum(x['sourceRegisterViewCount']for x in eligible),'sourceOrdinalGuard':'All selected owners current exact FAR and phone, current per-lens near/card/skyline predicates clear. Context cell ranking from source-rejoined historical stock first-hit samples, not current GPU visibility.'})
(P/'capture-plan.json').write_text(json.dumps({'sourcePin':queue['sourcePin'],'scope':'CPU candidate capture plan. Lens-specific exact current clear source owner subset; use their exact source cells and independent current context cells. Current actual screenshot capture still pending. For original positional route lenses derive fresh current source camera; archived traces use exact quaternion/up. Stock and candidate same source admission, hold all candidate faces if strict protected or off-target first-hit moves.','lenses':rows},indent=2)+'\n')
