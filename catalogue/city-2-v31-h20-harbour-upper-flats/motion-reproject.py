"""Pure-yaw native source image residual, only matched interior roof mask pixels.
Not a frame time or full temporal-AA/gameplay claim.
"""
import pathlib,sys,json,numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion,map_coordinates
from scipy.spatial.transform import Rotation
p=pathlib.Path(sys.argv[1]);out={}
for tier in ['desktop','phone']:
 q=p/tier;receipt=json.load(open(q/'shader-capture-receipt.json'));frames=receipt['stages']
 def read(lens,mode):return np.asarray(Image.open(q/(lens+'-'+mode+'.png')).convert('RGB'),dtype=float)
 def get(lens):return next(x['frame']['camera'] for x in frames if x['id']==lens and x['label']=='stock')
 c0,c1=get('above'),get('above-motion');assert c0['actualPosition']==c1['actualPosition'] and c0['fov']==c1['fov'] and c1['yawOffset']==.004
 a0,a1=read('above','roof-mask'),read('above-motion','roof-mask');m0,m1=a0[:,:,0]>128,a1[:,:,0]>128
 h,w=m0.shape;yy,xx=np.indices((h,w));tan=np.tan(np.deg2rad(c0['fov']/2));d0=np.column_stack((((xx.ravel()+.5)*2/w-1)*tan*w/h,(1-(yy.ravel()+.5)*2/h)*tan,-np.ones(h*w)))
 d1=Rotation.from_quat(c1['quat']).inv().apply(Rotation.from_quat(c0['quat']).apply(d0));u=(d1[:,0]/-d1[:,2]/(tan*w/h)+1)*w/2-.5;v=(1-d1[:,1]/-d1[:,2]/tan)*h/2-.5
 coords=np.vstack([v,u]);matches=(binary_erosion(m0,iterations=1).ravel() & (map_coordinates(binary_erosion(m1,iterations=1).astype(float),coords,order=1,mode='constant')>.999) & (d1[:,2]<0))
 delta=np.hypot(u-xx.ravel(),v-yy.ravel());luma=np.array([.2126,.7152,.0722]);metrics={}
 for mode in ['stock','candidate']:
  z0=read('above',mode)@luma;z1=read('above-motion',mode)@luma;diff=np.abs(z0.ravel()-map_coordinates(z1,coords,order=1,mode='constant'))[matches]
  metrics[mode]={'meanLumaMotionResidual':float(np.mean(diff)),'medianLumaMotionResidual':float(np.median(diff)),'p90LumaMotionResidual':float(np.quantile(diff,.9))}
 out[tier]={'matchedInteriorRoofPixels':int(matches.sum()),'medianProjectedPixelShift':float(np.median(delta[matches])),'pureYawRadians':.004,'metrics':metrics,'meanResidualChangePercent':float(100*(metrics['candidate']['meanLumaMotionResidual']/metrics['stock']['meanLumaMotionResidual']-1))}
(p/'motion-reproject.json').write_text(json.dumps({'scope':'Pure yaw, original same camera center; actual stock and combined native WebGPU matched roof interior. Bilinear reprojected luma residual, not gameplay/hardware temporal-AA guarantee.', 'tiers':out},indent=2)+'\n')
print(json.dumps(out,indent=2))
