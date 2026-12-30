import json,gzip,pathlib,collections,csv,sys,subprocess
p=pathlib.Path(sys.argv[1]);source=pathlib.Path(sys.argv[2])
manifest=json.load(open(p/'area-lens-manifest.json'))
assert manifest['nativeInfo']['source']==subprocess.check_output(['git','-C',str(source),'rev-parse','HEAD'],text=True).strip()
tree={}
for l in subprocess.check_output(['git','-C',str(source),'ls-tree','-r','HEAD'],text=True).splitlines():
 a,path=l.split('\t',1);m,t,h=a.split();tree[path]=h
assert all(tree[path]==sha for path,sha in manifest['sourceHashes'].items())
c=collections.defaultdict(lambda:dict(clear=0,all=0,near=0,cover=0,sky=0,walls=0,lenses={},rows=set()))
for f in sorted((p/'lenses').glob('*.json.gz')):
 d=json.load(gzip.open(f,'rt'));assert d['pin']==manifest['nativeInfo']['source'];lens=d['source']['id']
 for row in d['ranked']:
  a=c[row['key']];a['clear']+=row['clear'];a['all']+=row['total'];a['cover']+=row['coverRisk'];a['sky']+=row['skyline'];a['near']+=row['nearCell'];a['walls']+=row['wall'];a['lenses'][lens]={k:row[k] for k in ('clear','total','coverRisk','skyline','nearCell','wall')}
  a['rows'].update((r['cell'],r['row'],r['piece']) for r in row['rows'])
ranked=sorted(c,key=lambda k:(-c[k]['clear'],-c[k]['all'],k))
out=[dict(rank=i,key=k,clearPixels=c[k]['clear'],totalPixels=c[k]['all'],possibleCoverPixels=c[k]['cover'],possibleSkylinePixels=c[k]['sky'],nearCellPixels=c[k]['near'],nonHorizontalPixels=c[k]['walls'],lensCounts=c[k]['lenses'],uniqueRowCount=len(c[k]['rows'])) for i,k in enumerate(ranked,1)]
(p/'admission-area-ranked.json').write_text(json.dumps(dict(pin=manifest['nativeInfo']['source'],cameraCount=len(manifest['result']),rasterSamples=len(manifest['result'])*960*600,verifiedSourceDependencies=len(manifest['sourceHashes']),criteria='Closest visible stock triangle, broad source row at least 30 m2, >=90m range. Includes roof/undersides. Possible covers from open current post-story cards <=130m either camera/hero and skyline flagged, no live district state or retrace. Counts across lenses are samples, not unique pixels or installed artwork.',groupKeys=len(ranked),ranked=out),indent=2)+'\n')
with open(p/'top100-admission-area.csv','w') as f:
 w=csv.DictWriter(f,fieldnames=list(out[0]));w.writeheader();w.writerows(out[:100])
print([(r['key'],r['clearPixels'],r['possibleCoverPixels'],r['uniqueRowCount']) for r in out[:20]])
