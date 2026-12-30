"""Map current independently confirmed exact fixed-lens rays into the CPU material atlas.
This cannot measure live pixels; it shows whether stock first-hit samples actually
land on an opaque changed CPU texel rather than a protected aperture."""
import json,gzip,pathlib,numpy as np,sys
from PIL import Image
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2]);a=json.load(open(P/'route-proof.json'));atlas=json.load(open(W/'atlas-map.json'));data=json.load(gzip.open(P/'blindback-mask-addresses.json.gz'))
stock=np.asarray(Image.open(W/'atlas-stock.png'));trial=np.asarray(Image.open(W/'atlas-trial.png'))
q=[];T=atlas['tile'];by={(r['row'],r['face']):r for r in data['targets']}
for t in a['hitTests']:
 h=t['hit'];hit=np.array(h['point']);n=np.array(h['normal'])
 opts=[x for x in atlas['faces'] if x['row']==t['row'] and x['piece']==t['piece'] and np.dot(np.array(by[x['row'],x['nativeFace']]['normal']),n)>.98]
 assert len(opts)==1
 x=opts[0];c=np.array(x['corners']);a1=c[1]-c[0];a2=c[3]-c[0]
 u=float(np.dot(hit-c[0],a1)/np.dot(a1,a1));v=float(np.dot(hit-c[0],a2)/np.dot(a2,a2))
 assert -1e-5<=u<=1+1e-5 and -1e-5<=v<=1+1e-5
 aX=x['column']*T+min(T-1,max(0,int(u*T)));aY=x['atlasRow']*T+min(T-1,max(0,int(v*T)));old=stock[aY,aX].tolist();new=trial[aY,aX].tolist()
 q.append(dict(piece=t['piece'],row=t['row'],face=x['nativeFace'],rayGrid=[t['i'],t['j']],hitRangeM=h['distance'],faceUV=[u,v],old=old,new=new,changedCPUAtlasColor=old!=new))
rec={'scope':'Exact current native fixed-lens sample positions mapped to same CPU protected opaque atlas; quantized RGB texture values, not live pixel results or measured pixel coverage','sampleCount':len(q),'changedSamples':sum(x['changedCPUAtlasColor'] for x in q),'sampleRows':q}
(P/'sample-material-receipt.json').write_text(json.dumps(rec,indent=2)+'\n');print(rec)
