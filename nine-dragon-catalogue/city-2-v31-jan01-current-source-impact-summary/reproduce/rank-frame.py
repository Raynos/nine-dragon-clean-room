import sys,numpy as np,json,gzip,collections,os
from pathlib import Path
p,owners,out=sys.argv[1:4]; W,H=map(int,sys.argv[4:6]); rec=json.loads(sys.argv[6])
a=np.fromfile(p,dtype='<f4').reshape(H*W,13); rows=json.load(gzip.open(owners));valid=a[:,6]>=0; sid=a[:,11].astype(np.int32); near=a[:,10]>.5; upright=np.abs(a[:,4])<.45; flat=a[:,4]>.6; lower=a[:,4]<-.6
# Land source vertices are native appended land; no owner row. Every box contributes exactly 24 vertices.
kind=np.rint(a[:,6]).astype(np.int32);land=(sid==0)&(kind==4)&valid;clear=valid&~near&~land;u,count=np.unique(sid[clear],return_counts=True)
results=[]
for i,n in zip(u,count):
 if i<=0:continue
 r=rows[i];mask=clear&(sid==i);ls={**r,'pixels':int(n),'wallPixels':int(np.count_nonzero(mask&upright)),'topPixels':int(np.count_nonzero(mask&flat)),'lowerPixels':int(np.count_nonzero(mask&lower))}
 results.append(ls)
results.sort(key=lambda x:(-x['pixels'],x['cell'],x['row'] or -1))
cl=[r for r in results if not r['staticSkyline'] and not r['possibleCover']];held=[r for r in results if r['staticSkyline'] or r['possibleCover']]
groups=collections.Counter(); mats=collections.Counter()
for x in cl:
 k=x['paint'];f=64 if isinstance(k,int) and 64<=k<80 else k
 mats[str(f)]+=x['wallPixels'];groups[(str(x['group']),str(f))]+=x['wallPixels']
summary={'sourcePin':'9354cb494088c0af2cf7a01f7832feefa5a6b6a3','lens':rec['id'],'scope':'Current native source triangle CPU first-hit stock geometry, front-cull and original seen/static near gate. Source stock without live district dressing, potential cover and static skyline marked/held. Not gameplay or appearance render. Counts per exact camera only.','sourceCamera':rec,'actualFirstHits':int(np.count_nonzero(valid)),'nearStockHits':int(np.count_nonzero(valid&near)),'farLandHits':int(np.count_nonzero(land&~near)),'farSteepLandHits':int(np.count_nonzero(land&~near&upright)),'farFlatLandHits':int(np.count_nonzero(land&~near&flat)),'farClearOwnersRows':len(cl),'farHeldOwnersRows':len(held),'farClearOwnerWallPixels':sum(x['wallPixels'] for x in cl),'farClearOwnerTopPixels':sum(x['topPixels'] for x in cl),'farHeldOwnerPixels':sum(x['pixels'] for x in held),'materialsWallSamples':dict(mats),'groupsTopWallSamples':[{'group':g,'material':k,'pixels':p} for (g,k),p in groups.most_common(50)],'rows':results}
Path(out).write_text(json.dumps(summary,separators=(',',':'))+'\n')
print(rec['id'],'rank',summary['farSteepLandHits'],summary['farClearOwnerWallPixels'],summary['farHeldOwnerPixels'],groups.most_common(4),flush=True)
