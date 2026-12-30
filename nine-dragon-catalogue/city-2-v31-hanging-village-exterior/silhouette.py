"""Pure geometric projected union, no material, no lighting, no depth occlusion.
Three views of the current local native models, normalized to shared bounds.
This is a fit/readability diagnostic, not an estimate of actual gameplay silhouette.
"""
import json,sys,numpy as np
from PIL import Image,ImageDraw
from pathlib import Path
src,dst=map(Path,sys.argv[1:])
out=[]
views={'front':[0,0,1],'gorge-diagonal':[.45,.18,1],'below-cradle':[.2,-.45,1]}
for r in json.loads(src.read_text()):
    row={'id':r['house']['id'],'originalNativeNearFlag':r['originalNativeNearFlag'],'views':{}}
    d={k:(np.asarray(r[k]['pos']).reshape(-1,3),np.asarray(r[k]['index']).reshape(-1,3)) for k in ['original','mid','far']}
    for name,eye in views.items():
        v=np.asarray(eye,dtype=float);v/=np.linalg.norm(v);right=np.cross([0,1,0],v);right/=np.linalg.norm(right);up=np.cross(v,right);basis=np.stack([right,up],axis=1)
        project={k:p@basis for k,(p,f) in d.items()}
        allp=np.concatenate(list(project.values()));lo=allp.min(axis=0);hi=allp.max(axis=0);scale=(620/max(hi-lo))
        masks={}
        for k,p in project.items():
            points=(p-lo)*scale+8;points[:,1]=636-points[:,1];im=Image.new('1',(648,648));draw=ImageDraw.Draw(im)
            for face in d[k][1]:draw.polygon([tuple(q) for q in points[face]],fill=1)
            masks[k]=np.asarray(im,dtype=bool)
        stock=masks['original']
        row['views'][name]={'originalCoveredPixels':int(stock.sum())}
        for tier in ['mid','far']:
            m=masks[tier];union=(stock|m).sum();inter=(stock&m).sum()
            row['views'][name][tier]={'maskIoU':round(float(inter/union),4),'sourceSilhouetteRetained':round(float(inter/stock.sum()),4),'newCoveredPixelsOutsideNative':int((m&~stock).sum()),'candidateCoveredPixels':int(m.sum())}
    out.append(row)
dst.write_text(json.dumps({'note':__doc__,'views':views,'models':out},indent=2)+'\n')
for r in out:
    print(r['id'], {k:{t:q[t]['maskIoU'] for t in ['mid','far']} for k,q in r['views'].items()})
