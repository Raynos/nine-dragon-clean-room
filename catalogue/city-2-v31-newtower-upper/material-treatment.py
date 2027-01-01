"""Coordinated large-scale limestone / weathered bronze upper material. Uses untouched stock and exact native aperture union.
This is a CPU art texture proxy, not a new game renderer, shader patch or additional model count."""
from pathlib import Path
import numpy as np,json,gzip,sys,math
from scipy.ndimage import distance_transform_edt
from PIL import Image
P,W=map(Path,sys.argv[1:3]);src={r['id']:r for r in json.load(gzip.open(P/'native-faces.json.gz'))['targets']};fits=json.load(gzip.open(P/'placements.json.gz'))
opaque=0;total=0;beforeColor=[];afterColor=[]
for r in fits:
 id=r['id'];s=src[id];C=np.asarray(r['corners']);L=np.linalg.norm(C[1]-C[0]);H=np.linalg.norm(C[3]-C[0])
 q=np.load(W/f'face-{id:03}.npz');rgb=q['stock'];lamp=q['lamp'];guard=q['guard'];NY,NX=guard.shape
 X=(np.arange(NX)[None,:]+.5)/NX*L;Y=C[0,1]-(np.arange(NY)[:,None]+.5)/NY*H;phase=s['phase'];sector=int(math.floor((s['angle']+math.pi)/(math.pi/5)))
 y=s['center'][1]
 stone=np.array([.57,.44,.285]);grey=np.array([.29,.365,.375]);copper=np.array([.53,.29,.115]);jade=np.array([.19,.325,.295]);dark=np.array([.078,.12,.15]);cream=np.array([.61,.49,.34])
 if y<420:base=stone if sector%3!=1 else cream
 elif y<443:base=stone if sector%4<2 else jade
 else:base=copper if sector%3!=1 else stone
 field=np.zeros_like(rgb)+base
 # Macro band from decoded phase over four storeys. This is a deliberately broad architectural horizontal course, not new windows.
 cycle=np.mod(Y-phase*3,12.)
 darkband=(cycle<.88)|(cycle>10.65)
 rustband=(cycle>8.3)&(cycle<9.15)
 field[np.broadcast_to(darkband,(NY,NX))]=dark
 field[np.broadcast_to(rustband,(NY,NX))]=.7*copper+.3*stone
 # Broad full-column edge pilasters, restrained weathered copper up top.
 edge=(X<.52)|(X>L-.52);field[np.broadcast_to(edge,(NY,NX))]=grey if y<443 else copper
 sunAge=.03*np.cos(X*.56-Y*.51)+.021*np.sin(Y*.4+X*.7)
 dist=distance_transform_edt(~guard,sampling=(H/NY,L/NX))
 # Smooth transition only on the physically opaque field; never paint a guarded texel.
 blend=np.clip(dist/.24,.30,1.)*.92;blend[guard]=0
 trial=(rgb*(1-blend[:,:,None])+field*(.88+sunAge[:,:,None])*blend[:,:,None]).astype(np.float32)
 trial[guard]=rgb[guard];assert np.array_equal(trial[guard],rgb[guard])
 Image.fromarray(np.rint(np.clip(trial+lamp,0,1)**(1/2.2)*255).astype(np.uint8),'RGB').save(W/f'face-{id:03}.png',optimize=True)
 np.savez_compressed(W/f'face-{id:03}.npz',stock=rgb,trial=trial,lamp=lamp,guard=guard)
 if (~guard).any():beforeColor.append(rgb[~guard].mean(0));afterColor.append(trial[~guard].mean(0))
 opaque+=int((~guard).sum());total+=guard.size
(P/'material-receipt.json').write_text(json.dumps({'opaqueTexels':opaque,'sourceTexels':total,'exactGuardTexels':total-opaque,'meanStockOpaqueColor':np.mean(beforeColor,axis=0).tolist(),'meanTrialOpaqueColor':np.mean(afterColor,axis=0).tolist(),'technique':'Coordinated warm limestone / bronze upper tiers, stone/patina intermediate, source-phase four-storey deep shadow transfer courses. Opaque-only blend transitions keep exact stock window/fixture guard texels. No new geometry or model count.'},indent=2)+'\n')
