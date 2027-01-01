import json,hashlib,pathlib,subprocess,csv,gzip
P=pathlib.Path('nd2-v31-hour16-root/main-pinned');X=pathlib.Path('nd2-v31-hour16-root/publish/existing-harbour-audit');D=pathlib.Path('nd2-v31-hour17-harbour-preflight');mirror=D/'work/source';pub=D/'publish'
receipt=json.load(open(X/'source-receipt.json'));assert receipt['source']=='7b8b3eaf09dc262ff3538e605e7c3244a37980ab'
extra=['pages/city/hours.ts'];paths=set(receipt['sourceBlobs'])|set(extra);latest='3839de8d612bc2470d95567d901d01f660678eb8'
blobs={};latestRows={}
for path in sorted(paths):
 blob=subprocess.check_output(['git','-C',str(P),'rev-parse','HEAD:'+path],text=True).strip();raw=subprocess.check_output(['git','-C',str(P),'show','HEAD:'+path])
 calc=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest();assert calc==blob
 if path in receipt['sourceBlobs']:assert blob==receipt['sourceBlobs'][path]
 b2=subprocess.check_output(['git','-C',str(P),'rev-parse',latest+':'+path],text=True).strip();assert b2==blob,(path,b2,blob)
 f=mirror/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(raw);blobs[path]=blob;latestRows[path]=b2
raw=subprocess.check_output(['git','-C',str(P),'show','HEAD:docs/night/silver/views.csv'],text=True)
newRaw=subprocess.check_output(['git','-C',str(P),'show',latest+':docs/night/silver/views.csv'],text=True);assert raw==newRaw
shots=[]
for q in csv.DictReader(raw.splitlines()):
 if q['build']!='thirteenth' or q['shot'] not in ('above','south'):continue
 shots.append({'id':q['shot'],'eye':[float(q[k]) for k in ('x','y','z')],'target':[float(q[k]) for k in ('at_x','at_y','at_z')],'fov':float(q['fov']),'hour':float(q['hour']),'rain':float(q['rain']),'exactSource':'docs/night/silver/views.csv thirteenth'})
assert len(shots)==2
data=json.load(gzip.open(X/'existing-opposite-bank-instanced-source.json.gz'));desktop=data[0];assert desktop['phone']==False
R=list(csv.DictReader(open(X/'ranked-visible-lots.csv')));ids=set();sel=[]
for q in shots:
 v=[r for r in R if r['shot']=='silver/'+q['id'] and r['phone']=='False' and r['mode']=='painter'][:10];assert len(v)==10
 for row in v:
  i=int(row['id']);a=desktop['rows'][i];assert a['index']==i and a['velocity']==0 and a['part']<=0 and a['pier']>=-1 and a['center'][1]-a['size'][1]/2<.01 and a['size'][1]>=10
  assert json.loads(row['center'])==a['center'] and json.loads(row['size'])==a['size'] and json.loads(row['turn'])==a['turn'] and float(row['seed'])==a['seed']
  ids.add(i);sel.append({'lens':q['id'],'rankPixels':int(row['pixels']),**a})
mask=sorted(ids)
cfg={'sourcePin':receipt['source'],'sourceBlobs':blobs,'newMainChecked':latest,'newMainIdenticalBlobs':latestRows,'historicalH16AuditSHA256':receipt['sha256'],'photosSourceViewsSHA256':hashlib.sha256(raw.encode()).hexdigest(),'cameras':shots,'selectedIndices':mask,'selectedRows':sel,'preservation':'Ground existing desktop static lots only; original 7,104 instanced parts, all original attrs + index and order, no geometry, no new buildings; optional one-scalar mask on candidate only. Phone remains stock.'}
(pub/'source-selection-receipt.json').write_text(json.dumps(cfg,indent=2)+'\n')
(D/'work/public').mkdir(exist_ok=True)
(D/'work/public/config.json').write_text(json.dumps(cfg,separators=(',',':')))
(D/'work/public/stock-source.json.gz').write_bytes((X/'existing-opposite-bank-instanced-source.json.gz').read_bytes())
print('selection',len(mask),[(q['id'],sum(r['rankPixels'] for r in sel if r['lens']==q['id'])) for q in shots])
