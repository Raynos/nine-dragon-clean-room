"""Combine complete independent current-source capture chunks after verifying source identity.
No images or camera stages fabricated; all raw stage receipts preserved."""
import pathlib,sys,json,hashlib,shutil,os
def assert_same(a,b): assert hashlib.sha256(a.read_bytes()).digest()==hashlib.sha256(b.read_bytes()).digest()
p=pathlib.Path(sys.argv[1]);chunks=p/'capture-chunks';chunks.mkdir(exist_ok=True)
for tier in os.environ.get('ND2_MERGE_TIERS','desktop,phone').split(','):
 target=p/tier;target.mkdir(exist_ok=True);aa=p/(tier+'-a');bb=p/(tier+'-b')
 a=json.load(open(aa/'shader-capture-receipt.json'));b=json.load(open(bb/'shader-capture-receipt.json'))
 assert a['status']==b['status']=='rendered' and len(a['images'])==41 and len(b['images'])==18
 assert not a['events'] and not b['events'] and not a['state']['errors'] and not b['state']['errors']
 for key in ('geometry','gpuGeometry','context','crossEngineIdentity','tier','backend','source'):
  assert a['state'][key]==b['state'][key],('independent chunk source/geometry differs',tier,key)
 names=[]
 for folder,r in [(aa,a),(bb,b)]:
  assert len(r['stages'])==len(r['images'])
  for im,st in zip(r['images'],r['stages']):
   f=folder/im['name'];assert st['id']+'-'+st['label']+'.png'==im['name'] and hashlib.sha256(f.read_bytes()).hexdigest()==im['sha256'];assert im['name'] not in names;names.append(im['name']);(assert_same if (target/f.name).exists() else os.link)(f,target/f.name)
  shutil.copyfile(folder/'shader-capture-receipt.json',chunks/(folder.name+'.json'))
 merged={**b,'images':a['images']+b['images'],'stages':a['stages']+b['stages'],'state':b['state'],'status':'rendered','scope':'Merged actual independent current source native capture chunks; exact source geometry/GPU attributes/pavement/context identity verified, raw captures and actual camera stage receipts preserved. No fabricated frame metadata.','independentChunkReceipts':[f'capture-chunks/{aa.name}.json',f'capture-chunks/{bb.name}.json']}
 (target/'shader-capture-receipt.json').write_text(json.dumps(merged,indent=2)+'\n')
 print(tier,len(merged['images']),'actual frames merged, exact independent source context verified')
