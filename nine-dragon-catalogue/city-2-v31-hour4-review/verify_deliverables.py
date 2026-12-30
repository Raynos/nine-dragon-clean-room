import pathlib,json,zipfile,hashlib,sys
from PIL import Image
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
names=['station-north','kitchen-line','west-market','blindbacks','adjacent-housing','new-tower-capacity','root']
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
packages={}
for name in names:
 dirs=[root/f'nd2-v31-hour4-{name}'/'publish']
 if name=='new-tower-capacity':dirs.append(root/f'nd2-v31-hour4-{name}'/'route-publish')
 files=[];pics=[];zips=[]
 for d in dirs:
  for f in sorted(d.rglob('*')):
   if not f.is_file():continue
   path=str(f.relative_to(root));entry={'path':path,'bytes':f.stat().st_size,'sha256':h(f)}
   files.append(entry)
   if f.suffix.lower()=='.jpg':
    with Image.open(f) as im:
     dim=list(im.size);im.verify()
    pics.append({**entry,'width':dim[0],'height':dim[1]})
   if f.suffix.lower()=='.zip':
    with zipfile.ZipFile(f) as z:assert z.testzip() is None
    zips.append(entry)
 packages[name]={'fileCount':len(files),'files':files,'jpegCount':len(pics),'photographs':pics,'zipCount':len(zips),'zips':zips}
# Exact route lens was not re-aimed.
p=root/'nd2-v31-hour4-new-tower-capacity'/'route-publish'
r=json.load(open(p/'route-render-manifest.json'));v=json.load(open(p/'route-visibility.json'))
lenses={x['id']:x for x in json.load(open(root/'nd2-v31-hour4-root/publish/route-lenses.json'))}
assert r['route']==lenses['zone/hanging-village']
assert r['candidateTriangles']==2970
route={}
for x in v['results']:
 assert x['eyes']==lenses[x['id']]['eyes'] and x['target']==lenses[x['id']]['target'] and x['fov']==lenses[x['id']]['fov']
 assert sum(x[k] for k in ['visibleSegments','occludedSegments','outOfFrame','nearSegments','coverHeld'])==178
 assert x['visibleSegments']<=x['hitSamples']
 route[x['id']]={k:x[k] for k in ['visibleSegments','occludedSegments','outOfFrame','nearSegments','coverHeld','tested','hitSamples']}
assert route['zone/hanging-village']['visibleSegments']==38
out={'sourcePin':v['source'],'packages':packages,'jpegCount':sum(x['jpegCount'] for x in packages.values()),'zipCount':sum(x['zipCount'] for x in packages.values()),'routeRender':{'sourceLensNoReAim':True,'camera':r['route']['id'],'stockTriangles':r['stockTriangles'],'candidateTriangles':r['candidateTriangles'],'routeVisibility':route,'scope':v['scope']}}
print(json.dumps(out,indent=2))
