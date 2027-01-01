"""Reproduce exact current native source owner/parent mapping from frozen H20 and H21 CPU projection ranking."""
import gzip,json,pathlib,sys,collections,csv
h,p=map(pathlib.Path,sys.argv[1:3]);tiers=json.load(gzip.open(h/'current-native-stock-register.json.gz'));cfg=json.load(open(h/'source-selection-receipt.json'));rank=list(csv.DictReader(open(p/'ranked-current-source-owners.csv')))
def bottom(r):return r['center'][1]-r['size'][1]/2
def top(r):return r['center'][1]+r['size'][1]/2
def key(r):return (r['center'][0],r['center'][2],r['seed'])
def elig(r):
 if r['velocity']!=0 or r['pier']<-1 or bottom(r)<.5:return None
 if r['part']==0 and r['returnSide']==0:return 'plant_room'
 if r['part']==-1 and r['returnSide']==0 and min(r['size'][0],r['size'][2])>=10 and r['size'][1]>=10:return 'raised_tower_mass'
 if abs(r['part']+.75)<.025:return 'hip_crown'
 return None
out={}
for tier,t in zip(['desktop','phone'],tiers):
 rows=t['rows'];parents=collections.defaultdict(list);selected=set(cfg[tier]['selectedIndices']);byView=collections.defaultdict(dict)
 for v in rank:
  if v['tier']==tier:byView[int(v['sourceIndex'])][v['lens']]=int(v['pixels'])
 for r in rows:
  if r['returnSide']==0 and r['velocity']==0 and r['pier']>=-1:parents[key(r)].append(r)
 accepted=[];bad=[];errors=[];contact=[];classes=collections.Counter()
 for q in rows:
  c=elig(q)
  if not c:continue
  classes[c]+=1;matches=[r for r in parents[key(q)] if r['index']!=q['index'] and abs(top(r)-bottom(q))<.001 and r['center'][1]<q['center'][1]]
  if len(matches)!=1:bad.append((q['index'],c,[r['index']for r in matches]));continue
  r=matches[0]
  if c=='plant_room':
   dimfit=q['size'][0]<=r['size'][0]+.001 and q['size'][2]<=r['size'][2]+.001;turnmatch=q['turn']==r['turn'];assert r['index'] in selected
  elif c=='raised_tower_mass':dimfit=q['size'][0]<=r['size'][0]+.001 and q['size'][2]<=r['size'][2]+.001;turnmatch=q['turn']==r['turn'];assert r['part']==-1
  else:
   dimfit=q['size'][0]<=r['size'][2]+.001 and q['size'][2]<=r['size'][0]+.001;turnmatch=abs(q['turn'][0]+r['turn'][1])<1e-6 and abs(q['turn'][1]-r['turn'][0])<1e-6;assert r['part']==-1
  if not dimfit or not turnmatch:errors.append((q['index'],c,dimfit,turnmatch,q['size'],r['size'],q['turn'],r['turn']))
  contact.append(abs(top(r)-bottom(q)));views=byView[q['index']]
  accepted.append({'index':q['index'],'class':c,'physicalKey':list(key(q)),'sourceRow':q,'parentIndex':r['index'],'parentPart':r['part'],'parentSourceRow':r,'sourceH20ParentSelected':r['index'] in selected,'contactTopError':abs(top(r)-bottom(q)),'footprintFitsParent':dimfit,'turnMatchesParent':turnmatch,'approxVisiblePixels':views})
 assert not bad and not errors
 out[tier]={'sourceCurrentRows':len(rows),'eligibleClassCounts':dict(classes),'parentMatchedCount':len(accepted),'unmatched':bad,'footprintOrTurnIssues':errors,'maxContactError':max(contact),'acceptedRows':accepted,'visibleUnion':{c:sum(1 for a in accepted if a['class']==c and a['approxVisiblePixels'])for c in classes},'topVisible':sorted([{'index':a['index'],'class':a['class'],'parentIndex':a['parentIndex'],'maxViewPixels':max(a['approxVisiblePixels'].values(),default=0),'views':a['approxVisiblePixels']}for a in accepted],key=lambda r:r['maxViewPixels'],reverse=True)[:30]}
raw=json.dumps(out,separators=(',',':')).encode()
if (p/'elevated-parent-receipt.json.gz').exists():
 assert json.loads(gzip.decompress((p/'elevated-parent-receipt.json.gz').read_bytes()))==out
else:(p/'elevated-parent-receipt.json.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
print({k:(v['parentMatchedCount'],v['eligibleClassCounts'],v['maxContactError'])for k,v in out.items()})
