"""Optional broad macro-wall color layer, scoped to the exact native four front faces.
Diagnostic texture sheet only: alpha zero over the union of every actual/nominal
aperture/fixture/walk bay guard. Not a copy of the production GPU facade shader."""
import numpy as np
from scipy.ndimage import distance_transform_edt
from PIL import Image
import json,gzip,pathlib,sys
P=pathlib.Path(sys.argv[1]); S=json.load(gzip.open(P/'source-native.json.gz')); h=S['targets'][0]; outdir=P/'material-fields';outdir.mkdir(exist_ok=True)
zones=[(3.05,11.95,[.19,.23,.22]),(11.95,22.5,[.38,.23,.15]),(22.5,33.1,[.16,.30,.25]),(33.1,42.1,[.48,.41,.28]),(42.1,48.5,[.23,.30,.27])]
out=[]
for i,f in enumerate(h['fronts']):
 W=round(f['wide']*24);H=round(f['high']*24);u=(np.arange(W)+.5)*f['wide']/W;v=f['high']-(np.arange(H)+.5)*f['high']/H
 def rect(r,margin=.075):return (u[None,:]>=r[0]-margin)&(u[None,:]<=r[2]+margin)&(v[:,None]>=r[1]-margin)&(v[:,None]<=r[3]+margin)
 actual=np.zeros((H,W),bool);nominal=np.zeros_like(actual)
 for b in f['cutBays']:
  if b.get('walk') or b['fill']['is'] in ('shop','door','shutter'):
   actual|=rect([b['x'],b['y'],b['x']+b['wide'],b['y']+b['high']]);continue
  hole=b.get('hole')
  if hole:
   l=b['x']+hole['x'];r=l+hole['wide'];low=b['y']+hole['y'];top=low+hole['high']
   if b['fill'].get('kind')=='shutters':l-=b['wide']*.18;r+=b['wide']*.18
   if b['fill']['is']=='balcony':l=b['x']+.035;r=b['x']+b['wide']-.035;low-=.25;top=max(top,b['y']+2.75)
   actual|=rect([l,low,r,top])
  for k in b.get('hung',[]):
   x=b['x']+b['wide']/2+k['x'];actual|=rect([x-k['wide']/2-.04,b['y']+k['y']-.04,x+k['wide']/2+.04,b['y']+k['y']+k['high']+.04])
 for q in f['nominalHazards']:nominal|=rect(q['rect'])
 protected=actual|nominal
 # No material over the walk/ground floor, exact facade outer edges or the original roofline.
 protected|=(v[:,None]<3.05)|(v[:,None]>f['high']-.075)|(u[None,:]<.07)|(u[None,:]>f['wide']-.07)
 dist=distance_transform_edt(~protected)*min(f['wide']/W,f['high']/H)
 alpha=np.clip(dist/.25,0,1)*.89;alpha[protected]=0
 rgb=np.zeros((H,W,3))
 # A single composition by height, with dark multi-storey bands and wide column shadows.
 for low,high,c in zones:rgb[(v>=low)&(v<high),:]=c
 rgb[v>=f['high']-.001,:]=zones[-1][2]
 edge=np.minimum(np.abs(u/f['wide']),np.abs(u/f['wide']-1))
 mod=(.91+.09*np.clip(edge/.115,0,1))[None,:]*(.86+.14*np.clip(np.abs((v[:,None]-1)%3-.18)/.24,0,1))
 # Broader 0.55m stone spandrel lines - not a raised trim and not new holes.
 for low,_,_ in zones:mod*=np.where(np.abs(v[:,None]-low)<.24,.68,1)
 rgb=np.clip(rgb*mod[:,:,None],0,1)
 rgba=np.concatenate((np.round(rgb**(1/2.2)*255).astype(np.uint8),np.round(alpha[:,:,None]*255).astype(np.uint8)),axis=2)
 assert (rgba[protected,3]==0).all()
 path=outdir/('face-%d.png'%i);Image.fromarray(rgba,'RGBA').save(path)
 out.append(dict(sourcePiece=h['piece'],currentActiveIndex=h['activeIndex'],group=h['group'],row=h['rows'][0]['row'],cell=h['rows'][0]['cell'],face=f['id'],faceAt=f['at'],turn=f['turn'],wide=f['wide'],high=f['high'],sourceSeed=f['seed'],file=path.name,resolution=[W,H],actualProtectedTexels=int(actual.sum()),nominalProtectedTexels=int(nominal.sum()),unionProtectedTexels=int(protected.sum()),nonZeroMaterialTexels=int(np.count_nonzero(rgba[:,:,3])),protectedNonZeroTexels=int(np.count_nonzero(rgba[protected,3])),nonZeroWallAreaM2=float(np.count_nonzero(rgba[:,:,3])/rgba[:,:,3].size*f['wide']*f['high'])))
report={'source':S['source'],'scope':'Opt-in material layer for the single exactly mapped native housing shell, CPU mask only; do not apply globally by paint seed, no changes to stock household identity/geometry or collision. Exact source shader masks and derivative blend must be rechecked before integration.','faces':out,'totalNonZeroWallAreaM2':sum(q['nonZeroWallAreaM2'] for q in out),'protectedNonZeroTexels':sum(q['protectedNonZeroTexels'] for q in out)}
(P/'material-receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
