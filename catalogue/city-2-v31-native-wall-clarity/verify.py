"""Independent receipt check against the pinned Git source and trial hashes."""
from pathlib import Path
import subprocess as sp,json,hashlib,csv,sys,io
P=Path(__file__).parent;main=Path(sys.argv[1])
def git(*args):return sp.check_output(['git','-C',str(main),*args])
pin=git('rev-parse','HEAD').decode().strip();assert pin=='5d502e81f370f7e6b195d766661a28ebf1cf45f9'
tree={}
for x in git('ls-tree','-rz',pin).split(b'\0'):
 if not x:continue
 meta,path=x.split(b'\t',1);mode,typ,oid=meta.split();tree[path.decode()]=oid.decode()
allrefs=set();byfile={};views=[]
for f in sorted(P.glob('*.json')):
 o=json.load(open(f))
 if not isinstance(o,dict):continue
 h=o.get('sourceHashes',{})
 for name,want in h.items():
  assert tree.get(name)==want,(name,tree.get(name),want)
  allrefs.add(name)
 if h:byfile[f.name]=len(h)
 if 'results' in o and f.name.endswith('-receipt.json'):
  for r in o['results']:
   assert not r['gameplayCaptured'];assert r['sourcePackedStockLight']
   for s in r['strengths']:
    assert s['excludedHDRExact'] and s['excludedRGBExact'] and s['strongBurnExact']
    assert s['changedRGBPixels']<=r['eligiblePixels']
   views.append(r)
assert len(views)==16
raw=git('show',pin+':docs/night/galleries/controls.csv')
rows=raw.decode().splitlines()
for cam in json.load(open(P/'trace-lenses.json')):
 assert hashlib.sha256(raw).hexdigest()==cam['sourceSHA256']
 assert tree[cam['sourcePath']]==cam['sourceGitBlob']
 assert rows[cam['sourceLine']-1].split(',')[2]==cam['row']['simulation_s']
a=json.load(open(P/'baseline-shader.json'))['results'];b=json.load(open(P/'candidate-shader.json'))['results'];base=[x for x in b if x['search']=='']
assert a==base,'raw and normalized stage hashes or metrics differ on default'
for stage in [False,True]:
 n=[x for x in b if x['phone']==stage and x['k']=='native']
 o=[x for x in b if x['phone']==stage and x['k']=='other']
 for field in ['rawFragmentHash','rawVertexHash']:assert len(set(x[field] for x in o))==1
 assert n[0]['rawFragmentHash']==n[1]['rawFragmentHash'] and n[0]['rawVertexHash']==n[1]['rawVertexHash']
 for x in n[2:]:
  assert x['textureSamples']==n[0]['textureSamples']
  assert x['derivativeCalls']==n[0]['derivativeCalls']
  assert x['expCalls']==n[0]['expCalls']+1
t=json.load(open(P/'native-tone-census-receipt.json'))['total']
assert t['desktop']['sourceRowsWithHousingOrBackPaint']==t['phone']['sourceRowsWithHousingOrBackPaint']==13930
assert t['desktop']['registeredHousingIDsWithAnyNativePaint']==8511
assert t['desktop']['eligibleVerticalPackedCorners']==222880
assert all(r['factor'] in (.84,.72) and r['excludedExact'] for r in json.load(open(P/'math-receipt.json'))['tests'])
sp.check_call(['git','-C',str(main),'apply','--check',str((P/'v31-wall-clarity.patch').resolve())])
receipt={'pin':pin,'sourceHashesVerifiedUnique':len(allrefs),'sourceHashCountsByReceipt':byfile,'rawDefaultShaderExact':True,'otherMaterialRawShaderExact':True,'deviceShaderCompiled':False,'variants':'moderate .84, strong .72','cpuFrames':len(views),'cpuSourcePixels':sum(r['W']*r['H'] for r in views),'eligiblePixels':sum(r['eligiblePixels'] for r in views),'nearPixelsExact':sum(r['nearPixels'] for r in views),'moderateChangedRGB':sum(r['strengths'][0]['changedRGBPixels'] for r in views),'strongChangedRGB':sum(r['strengths'][1]['changedRGBPixels'] for r in views),'stockRowsWithHousingOrBackPaint':13930,'registeredHousingOwnersPotential':8511,'installedModels':0,'newModels':0,'photos':sorted(f.name for f in P.glob('*.jpg')),'gameplayCaptured':False}
(P/'summary-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(receipt)
