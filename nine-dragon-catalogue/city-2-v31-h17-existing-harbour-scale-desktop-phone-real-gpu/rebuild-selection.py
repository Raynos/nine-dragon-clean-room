"""Rejoin exact original per-tier source rows; never reuse desktop ordinal on phone."""
import sys,pathlib,json,subprocess,hashlib,csv,gzip,shutil
P,X,old,D=map(pathlib.Path,sys.argv[1:5]);latest=sys.argv[5];R=D/'work/source';pub=D/'publish';pub.mkdir(parents=True,exist_ok=True)
orig=json.load(open(old/'publish/source-selection-receipt.json'));ctx=json.load(open(old/'publish/context/context-source-receipt.json'));blobs=orig['sourceBlobs']|ctx['sourceBlobs']
for path,h in blobs.items():
 b=subprocess.check_output(['git','-C',str(P),'rev-parse',latest+':'+path],text=True).strip();assert b==h,(path,b,h)
 if path in ('src/look/dark.ts','pages/city/harbour-light.ts'):continue
 raw=subprocess.check_output(['git','-C',str(P),'show',latest+':'+path]);calc=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest();assert calc==h
 f=R/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(raw)
assert subprocess.check_output(['git','-C',str(P),'show',orig['sourcePin']+':docs/night/silver/views.csv'])==subprocess.check_output(['git','-C',str(P),'show',latest+':docs/night/silver/views.csv'])
rows=list(csv.DictReader(open(X/'ranked-visible-lots.csv')));tiers=json.load(gzip.open(X/'existing-opposite-bank-instanced-source.json.gz'));cfg={}
for key,ph,tier in [('desktop','False',tiers[0]),('phone','True',tiers[1])]:
 ids={};R0=[r for r in rows if r['phone']==ph and r['mode']=='painter']
 for r in R0:
  i=int(r['id']);a=tier['rows'][i]
  assert a['index']==i and a['velocity']==0 and a['part']<=0 and a['pier']>=-1 and a['center'][1]-a['size'][1]/2<.01 and a['size'][1]>=10
  assert json.loads(r['center'])==a['center'] and json.loads(r['size'])==a['size'] and json.loads(r['turn'])==a['turn'] and float(r['seed'])==a['seed']
  prev=ids.get(i);row=dict(a);row['sourceLenses']=[] if not prev else prev['sourceLenses'];row['sourceLenses'].append({'lens':r['shot'],'pixels':int(r['pixels'])});ids[i]=row
 assert len(ids)==(207 if ph=='True' else 320)
 cfg[key]={'sourcePin':latest,'sourcePriorPin':orig['sourcePin'],'sourceBlobs':blobs,'phone':ph=='True','cameras':orig['cameras'],'selectedIndices':sorted(ids),'selectedRows':[ids[i] for i in sorted(ids)],'sourceGeometryCount':len(tier['rows']),'approxScreenPixelsByLens':{q:sum(int(r['pixels']) for r in R0 if r['shot']==q) for q in ('silver/above','silver/south')},'scope':'Exact original visible source ground-static lot union, per-tier independent source indices; no layout or geometry changes.'}
(pub/'source-selection-receipt.json').write_text(json.dumps(cfg,indent=2)+'\n');(D/'work/public').mkdir(exist_ok=True);(D/'work/public/config.json').write_text(json.dumps(cfg,separators=(',',':')))
shutil.copyfile(old/'work/public/stock-source.json.gz',D/'work/public/stock-source.json.gz')
(D/'work/dark-grade-exact.ts').write_text((old/'work-context/dark-grade-exact.ts').read_text());shutil.copyfile(D/'work/dark-grade-exact.ts',pub/'dark-grade-exact.ts')
