import json,gzip,sys,pathlib,collections,numpy as np
p,d=map(pathlib.Path,sys.argv[1:3]);q=json.load(gzip.open(p/'source-owner-queue.json.gz'));c=json.load(open(d/'camera.json'))
img=np.fromfile(d/'stock.bin',dtype=np.float32).reshape(c['H'],c['W'],12);labels=img[:,:,11].round().astype(int);good=labels>=0
unique,counts=np.unique(labels[good],return_counts=True);first={q[i]['piece']:int(n)for i,n in zip(unique,counts)};assert all(i in c['taggedOwners']for i in first)
out={**c,'stockFirstHitWallOwners':len(first),'stockFirstHitWallPixels':int(good.sum()),'stockFirstHitByOwner':first,'framePixels':labels.size,'scope':c['scope']}
(d/'stock-owner-visibility.json').write_text(json.dumps(out,indent=2)+'\n');print(out['mode'],out['authoredSourceEye'],len(first),int(good.sum()))
