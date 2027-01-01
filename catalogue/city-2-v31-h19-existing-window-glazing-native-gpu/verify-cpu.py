"""Audit current existing pane experiment: source owner identity, closed register associations and bounded arithmetic."""
import pathlib,json,gzip,hashlib,collections,itertools,sys,numpy as np
p=pathlib.Path(__file__).resolve().parent;r=pathlib.Path(sys.argv[1]);d=json.load(gzip.open(p/'zone-tea-terraces.json.gz'));cur=json.load(gzip.open(r/'current-native-ledger.json.gz'))
by=collections.defaultdict(list)
for x in cur['rows']:by[(str(x['piece']),str(x['group']),x['cell'],x['row'],x['nativeMeshHash'])].append(x)
owners={x['piece']:x for x in d['admitted'] if 64<=x['paint']<=80}
assert len(owners)==sum(64<=x['paint']<=80 for x in d['admitted'])
for x in d['admitted']:
 hits=by[(x['piece'],x['group'],x['cell'],x['nth'],x['sourceHash'])]
 assert len(hits)==1;h=hits[0];assert h['center']==x['center'] and h['half']==x['half'] and h['far'] and h['phone'] and not any(h[z] for z in ['near','hull','inside','since','was','staticSkyline'])
found=collections.Counter();addr={};held=0;shards=[]
for f in sorted((r/'register').glob('view-addresses-*.json.gz')):
 shards.append({'file':f.name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
 for cell in json.load(gzip.open(f)):
  for row in cell['rows']:
   match=[str(x[1]) for x in row['o'] if str(x[1]) in owners]
   if not match:continue
   if len(match)!=1 or len(row['o'])!=1:held+=len(row['v']);continue
   k=match[0];assert str(row['o'][0][0])==owners[k]['group'];found[k]+=1
   for v in row['v']:
    if v[13]:continue
    ident=(cell['cell'],row['f'][0],row['f'][1],v[0],v[1],v[2]);assert ident not in addr
    addr[ident]={'sourceOwner':k,'kind':v[3],'existingAperture':v[9:13]}
assert set(found)==set(owners),(set(owners)-set(found))
# Bounded input-domain arithmetic. This is synthetic property testing, not
# a GPU pixel proof or an exact recreation of the source PCG/TSL derivatives.
def ss(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
dist,side,vert,lit,awake,reflection,style=np.meshgrid([0,30,74,75,90,120,150,190,500,2000],np.linspace(.001,.7,24),np.linspace(0,1,17),[0,.4,.8,1],[0,1],np.linspace(0,.25,13),[0,1],indexing='ij')
broad=ss(0,1,vert)*(1-ss(.1,.33,side))+.54*ss(.1,.33,side)
strength=ss(75,150,dist)*(1-lit*.85)
grade=ss(.46,.2,side)*strength*(1-awake*.7)
boost=np.minimum(reflection*.7+(broad*.055+.015),.12)*grade
assert np.isfinite(boost).all() and np.min(boost)>=0 and np.max(boost)<=.12
assert np.all(boost[dist<=75]==0);assert np.all(boost[side>=.46]==0)
assert np.max(boost[lit==1])<=.01800000001
report={'sourcePin':d['nativeInfo']['source'],'nativeOwnersAdmitted':len(d['admitted']),'eligibleHousingSourceOwners':len(owners),'actualRegisterMatchedOwners':len(found),'exactClosedNonwalkAddressAssociations':len(addr),'windowKinds':dict(collections.Counter(v['kind'] for v in addr.values())),'currentRegisterFronts':sum(found.values()),'heldAmbiguousViews':held,'currentRegisterShardHashes':shards,'syntheticDomainSamples':int(boost.size),'maxComponentLiftBound':float(boost.max()),'nearZeroSamples':int((dist<=75).sum()),'ultraFarSubpixelZeroSamples':int((side>=.46).sum()),'nightBoundMax':float(np.max(boost[lit==1])),'sourceDataSHA256':hashlib.sha256((p/'zone-tea-terraces.json.gz').read_bytes()).hexdigest(),'scope':'Original current stock source whole owner, address association (not individual visual remaster), synthetic bounded property arithmetic. The original phase, aperture, bars, blind, lighting code, and geometry are not changed by the opt-in diffuse reflection-only harness. Actual GPU/no-op/containment not proven until explicit matched capture.'}
(p/'pane-scope-receipt.json').write_text(json.dumps(report,indent=2)+'\n')
(p/'original-address-associations.json.gz').write_bytes(gzip.compress(json.dumps([[list(k),v] for k,v in addr.items()],sort_keys=True,separators=(',',':')).encode(),mtime=0))
print({k:v for k,v in report.items() if k!='currentRegisterShardHashes'})
