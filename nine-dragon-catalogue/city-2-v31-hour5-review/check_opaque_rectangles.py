import json,gzip,pathlib,sys,collections,math
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.');result={}
def overlap(a,b):
 return min(a[2],b[2])-max(a[0],b[0])>1e-6 and min(a[3],b[3])-max(a[1],b[1])>1e-6
for n in ['hanging','station','2664']:
 p=root/f'nd2-v31-hour5-{n}'/'publish'
 read=lambda f:json.load(gzip.open(p/f,'rt'))
 stock=read('source-native.json.gz');fits=read('placements.json.gz')['accepted']
 fronts={(str(t['piece']),f['id']):f for t in stock['targets'] for f in t['fronts']}
 accepted=collections.defaultdict(list);count=0;checks=0;areas=0;conflicts=[]
 for r in fits:
  k=str(r['piece']),r['front'];f=fronts[k];a=r['rect']
  assert 0<=a[0]<a[2]<=f['wide']+1e-6 and 0<=a[1]<a[3]<=f['high']+1e-6,(n,k,a,f['wide'],f['high'])
  assert int(r['sourceSeed'])==int(f['seed'])
  protect=[h['rect'] for h in f['nominalHazards']]
  protect += [[s['left'],s['low'],s['right'],s['high']] for s in f['bands']]
  for b in f['cutBays']:
   if b.get('walk') or b['fill']['is'] in ['door','shop','shutter']:protect.append([b['x'],b['y'],b['x']+b['wide'],b['y']+b['high']]);continue
   h=b.get('hole')
   if h:protect.append([b['x']+h['x'],b['y']+h['y'],b['x']+h['x']+h['wide'],b['y']+h['y']+h['high']])
   for item in b.get('hung',[]):
    x=b['x']+b['wide']/2+item['x'];protect.append([x-item['wide']/2,b['y']+item['y'],x+item['wide']/2,b['y']+item['y']+item['high']])
  for b in protect+accepted[k]:
   checks+=1
   if overlap(a,b):conflicts.append((k,a,b))
  accepted[k].append(a);count+=1;areas+=(a[2]-a[0])*(a[3]-a[1])
 assert not conflicts,(n,conflicts[:5])
 result[n]=dict(count=count,faces=len(accepted),nonOverlappingAreaM2=round(areas,3),checkedPairs=checks,conflicts=len(conflicts),scope='rectangular stock worker apertures, cut bands, walking bays, fixtures, nominal protected masks and accepted peer rectangles; independent of renderer visibility')
print(json.dumps(result,indent=2))
