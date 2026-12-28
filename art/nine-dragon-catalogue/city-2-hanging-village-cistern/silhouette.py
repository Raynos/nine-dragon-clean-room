"""Geometry-only screen projection. This does not include roofs or live camera motion."""
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

root=Path(sys.argv[1])
native=json.loads((root/'native-meshes.json').read_text())
mark=np.array([-175.,358.445,-123.8])
width,height=1440,900
focus={
 "cistern":np.array([-165.6,352.72,-107.6]),
 "turbine":np.array([-164.,355.95,-98.4]),
 "cistern_off_axis":np.array([-163.,342.52,-156.2]),
}
az,el=map(math.radians,[30.,-8.])
forward=np.array([math.sin(az)*math.cos(el),math.sin(el),math.cos(az)*math.cos(el)])
right=np.array([-math.cos(az),0.,math.sin(az)])
up=np.cross(right,forward)
focal=height/2/math.tan(math.radians(52/2))

def mask(native,site,eye):
 p=np.array(native['pos']).reshape(-1,3)+site-eye
 depth=p@forward
 assert np.all(depth<0) or np.all(depth>0), 'near-plane clipping not implemented'
 img=Image.new('1',(width,height))
 if np.any(depth<0): return img
 xy=np.column_stack([width/2+focal*(p@right)/depth,height/2-focal*(p@up)/depth])
 d=ImageDraw.Draw(img)
 for face in np.array(native['index']).reshape(-1,3): d.polygon(list(map(tuple,xy[face])),fill=1)
 return img

def andor(m,n):
 a,b=np.asarray(m),np.asarray(n)
 both=int(np.sum(a&b)); either=int(np.sum(a|b)); changed=int(np.sum(a^b))
 return {'bbox0':m.getbbox(),'bbox1':n.getbbox(),'pixels0':int(a.sum()),'pixels1':int(b.sum()),'overlap':both/either if either else None,'changedPixels':changed}

result={}
trial=json.loads((root/'mid-trial.json').read_text())
comparison={}
for distance in [0,2.5,5]:
 o=mark-forward*distance
 a,b=[mask(m,focus['cistern'],o) for m in native['assets']['cistern']]
 c=mask(trial,focus['cistern'],o)
 comparison[str(distance)]={'stock_against_source_high':andor(a,b),'trial_against_source_high':andor(c,b)}
 assert comparison[str(distance)]['trial_against_source_high']['overlap'] > .93
(root/'mid-comparison.json').write_text(json.dumps(comparison,indent=2)+'\n')
for item,q in focus.items():
 kind=item.split('_')[0]; result[item]={}
 for distance in [0,2.5,5]:
  o=mark-forward*distance
  a,b=[mask(m,q,o) for m in native['assets'][kind]]
  result[item][str(distance)] = andor(a,b)
  if distance==0 and item in ('cistern','turbine'):
   for form,im in enumerate([a,b]):im.save(root/f'{item}-form{form}-mark.png')
assert result['cistern_off_axis']['0']['bbox0'] is None
assert result['cistern']['0']['bbox0'] is not None
(root/'nominal-projection.json').write_text(json.dumps({'source':native['commit'],'model':'nominal isolated geometry projection; no occlusion or measured game camera','width':width,'height':height,'yaw':30,'pitch':-8,'vertical_fov_approx':52,'offset_behind_mark_m':[0,2.5,5],'metrics':result},indent=2)+'\n')
print(json.dumps(result,indent=2))
