"""Read-only independent candidate check: exact source archive addresses,
closed window view counts, opaque placement bounds and mask/peer intersections,
representative normalized geometry uniqueness and source hit coverage.
"""
import csv,gzip,json,pathlib,sys,hashlib,numpy as np,collections,struct
p=pathlib.Path(sys.argv[1]);reg=pathlib.Path(sys.argv[2]);rank=pathlib.Path(sys.argv[3]);read=lambda f:json.load(gzip.open(p/f,'rt'))
s=read('source-native.json.gz');d=read('placements.json.gz');fits=d['accepted'];fby={(str(t['piece']),f['id']):(t,f) for t in s['targets']for f in t['fronts']}
by=collections.defaultdict(list);checks=collections.Counter()
def overlap(a,b):
 return min(a[2],b[2])-max(a[0],b[0])>1e-6 and min(a[3],b[3])-max(a[1],b[1])>1e-6
for a in fits:
 k=(str(a['piece']),a['front']);t,f=fby[k];q=a['rect'];rr=t['rows'][0]
 assert str(a['group'])==str(t['group'])and a['cell']==rr['cell'] and a['row']==rr['row'] and a['activeIndex']==t['activeIndex'] and a['sourceSeed']==f['seed'] and a['sourceCenter']==rr['center'] and a['sourceHalf']==rr['half']
 assert .035<=q[0]<q[2]<=f['wide']-.025+1e-7 and .035<=q[1]<q[3]<=f['high']-.025+1e-7
 assert f['phaseMatch']and f['bays']==f['cutBays']and not f['bands']
 protect=[x['rect']for x in f['nominalHazards']]
 for b in f['cutBays']:
  if b.get('walk') or b['fill']['is'] in ('door','shop','shutter'):protect.append([b['x'],b['y'],b['x']+b['wide'],b['y']+b['high']]);continue
  h=b.get('hole')
  if h:protect.append([b['x']+h['x'],b['y']+h['y'],b['x']+h['x']+h['wide'],b['y']+h['y']+h['high']])
  for item in b.get('hung',[]):
   cx=b['x']+b['wide']/2+item['x'];protect.append([cx-item['wide']/2,b['y']+item['y'],cx+item['wide']/2,b['y']+item['y']+item['high']])
 assert not any(overlap(q,g)for g in protect+by[k]),(a,k)
 checks['maskAndPeerChecks']+=len(protect+by[k]);by[k].append(q);checks['exactMounts']+=1
stockrows=collections.Counter();faceReg={}
with gzip.open(reg/'face-register.csv.gz','rt')as f:
 for row in csv.DictReader(f):
  if row['source_group'] in ('2668','2669'):
   stockrows[row['source_group']]+=int(row['private_views']);faceReg[(row['source_piece'],row['face'])]=int(row['private_views'])
nativeviews=collections.Counter()
for t in s['targets']:
 group=str(t['group'])
 for f in t['fronts']:
  k=(str(t['piece']),f['id']);n=sum(bool(x.get('hole'))and x['fill']['is'] in ('window','balcony')for x in f['cutBays']);assert faceReg[k]==n,(k,n,faceReg[k]);nativeviews[group]+=n
assert nativeviews==stockrows=={'2668':461,'2669':204}
r=json.load(open(rank));gr=[]
for group in ['2668','2669']:
 t=[x for x in s['targets']if str(x['group'])==group];a=[x for x in fits if str(x['group'])==group];tids={str(x['piece'])for x in t};pids={str(x['piece'])for x in a}
 found=next(x for x in r['ranked']if x['key']=='group:'+group);sourceHitPieces=set(found['pieces'])
 # Every previous high-resolution source hit row still maps exact current center/cell/index.
 current={(str(x['piece']),x['row'],x['cell']):x for x in s['rows'] if str(x['group'])==group}
 matched=[]
 for c,n,piece,_,paint in found['rows']:
  x=current[(str(piece),n,c)];assert x['paint']['as']==paint
  matched.append({'piece':piece,'row':n,'cell':c,'center':x['center'],'half':x['half'],'paint':paint,'fitted':piece in pids})
 gr.append({'group':group,'stockHomes':sum(x.startswith('') for x in s['groups2668and2669']['housingStableIds'] if x in tids), 'eligibleFullFarOwners':len(tids),'fittedOwners':len(pids),'fittedFaces':len({x['front']for x in a}),'acceptedAssemblies':len(a),'mountAreaM2':sum(x['w']*x['h']for x in a),'stockClosedViews':nativeviews[group],'priorNativeSourceVisiblePixels':found['totalPixels'],'previousVisibleExactPieces':len(sourceHitPieces),'fittedVisibleSourcePieces':len(sourceHitPieces&pids),'exactSourceRankRowReplay':matched})
 gr[-1].pop('stockHomes')
# Distinguish five genuine shapes after translation/scale normalization, not dye.
hashes={}
for m in json.load(open(p/'native-models.json'))['native']:
 pos=np.array(m['attrs']['position']['array']).reshape(-1,3);lo=pos.min(0);span=pos.max(0)-lo;a=np.round((pos-lo)/np.maximum(span,1e-10),5);v=np.sort(a,axis=0) # normalize by actual bounding extents
 # Use triangle coordinate sets as topology/geometry identity (not asset colors).
 tris=a[np.array(m['index']).reshape(-1,3)]
 sig=sorted(tuple(sorted(tuple(v)for v in tr))for tr in tris)
 hashes[m['id']]=hashlib.sha256(repr(sig).encode()).hexdigest()
assert len(hashes)==len(set(hashes.values()))==5
out={'source':s['source'],'fitCounts':dict(checks),'geometryHashes':hashes,'facesVerified':len(faceReg),'stockClosedViews':dict(stockrows),'groups':gr,'scope':'Archive address and opaque mask validation. Source rank replay checks row identity only; prior source-pixel counts are not current gameplay.'}
(p/'independent-fit-receipt.json').write_text(json.dumps(out,indent=2)+'\n');print({k:v for k,v in out.items() if k!='groups'})
