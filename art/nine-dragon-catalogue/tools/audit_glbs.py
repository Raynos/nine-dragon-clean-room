"""Read-only Nine Dragon GLB asset budget and embedded texture hash audit.
No game changes, no writes to GLBs. Run on selected folders or entire art/packs exports.
Usage: python audit_glbs.py ROOT [ROOT ...] --out audit.json
"""
import argparse,collections,hashlib,json,struct,pathlib
p=argparse.ArgumentParser();p.add_argument('roots',nargs='+');p.add_argument('--out',default='audit.json');a=p.parse_args()
def read_glb(path):
 b=path.read_bytes();assert b[:4]==b'glTF' and struct.unpack_from('<I',b,4)[0]==2 and struct.unpack_from('<I',b,8)[0]==len(b), f'header error {path}'
 pos=12;g=None;bin_=None
 while pos<len(b):
  n,t=struct.unpack_from('<II',b,pos);pos+=8;data=b[pos:pos+n];assert len(data)==n;pos+=n
  if t==0x4e4f534a:g=json.loads(data.decode().rstrip(' \0'))
  elif t==0x004e4942:bin_=data
 assert g is not None and bin_ is not None
 images=[]
 for i,im in enumerate(g.get('images',[])):
  if 'bufferView' not in im:continue
  bv=g['bufferViews'][im['bufferView']];off=bv.get('byteOffset',0);n=bv['byteLength'];z=bin_[off:off+n];assert len(z)==n
  images.append({'index':i,'name':im.get('name',''),'mimeType':im.get('mimeType',''),'sha256':hashlib.sha256(z).hexdigest(),'bytes':n})
 triangles=0;prim=0
 for m in g.get('meshes',[]):
  for pr in m.get('primitives',[]):
   prim+=1
   if pr.get('mode',4)!=4:continue
   acc=g['accessors'][pr['indices'] if 'indices' in pr else pr['attributes']['POSITION']]
   triangles+=acc['count']//3
 # unique mesh triangles not node-instanced submitted counts; separate field node mesh occurrences.
 return {'bytes':len(b),'uniqueMeshTriangles':triangles,'primitives':prim,'meshNodes':sum('mesh' in n for n in g.get('nodes',[])),'imageCount':len(images),'embeddedBytes':sum(im['bytes'] for im in images),'images':images}
files=[]
for r in a.roots:
 q=pathlib.Path(r)
 files.extend([q] if q.is_file() and q.suffix.lower()=='.glb' else q.rglob('*.glb') if q.is_dir() else [])
files=sorted(set(files));groups=collections.defaultdict(list);items=[];fail=[]
for f in files:
 try:
  v=read_glb(f);v['path']=str(f)
  for im in v['images']:groups[im['sha256']].append({'path':str(f),'image':im['name'],'bytes':im['bytes']})
  items.append(v)
 except Exception as ex:fail.append({'path':str(f),'error':str(ex)})
shared=[{'sha256':sha,'occurrences':len(v),'uniqueFiles':len({x['path'] for x in v}),'bytesPerCopy':v[0]['bytes'],'potentialRepeatedBytes':(len(v)-1)*v[0]['bytes'],'examples':v[:8]} for sha,v in groups.items() if len({x['path'] for x in v})>1]
shared.sort(key=lambda x:x['potentialRepeatedBytes'],reverse=True)
summary={'filesChecked':len(items),'failed':len(fail),'totalGLBBytes':sum(x['bytes'] for x in items),'totalEmbeddedTextureBytes':sum(x['embeddedBytes'] for x in items),'uniqueImageHashes':len(groups),'repeatedImageHashesAcrossFiles':len(shared),'potentialExactDuplicateImageBytes':sum(x['potentialRepeatedBytes'] for x in shared),'note':'Counts include all versions, variants and LODs passed to this invocation. Not a claim of actual runtime VRAM or unique shipped assets. Exact encoded image-byte hash only; no visual similarity grouping, no asset modification. Unique mesh triangles differ from submitted triangles and draw calls.'}
r={'summary':summary,'largestRepeatedImages':shared[:40],'files':[{k:v for k,v in item.items() if k!='images'} for item in items],'failures':fail}
pathlib.Path(a.out).write_text(json.dumps(r,indent=2))
print(json.dumps(summary,indent=2))
print('Top exact cross-file duplicate bytes:')
for x in shared[:6]:print(x['potentialRepeatedBytes'],x['uniqueFiles'],x['examples'][0]['image'],x['examples'][0]['path'])
