"""Verify authored generic local visual alignment datums against actual exported binary.
These points are not collision, structural/physical bearing, navigation, source fit, or installed placement.
"""
from pathlib import Path
import json, math, hashlib
import numpy as np
D=Path(__file__).resolve().parent
# Use same independently implemented binary parser/ray function, without executing model-specific gate loop.
source=(D/'verify_art_roles.py').read_text().split('def grid_open(')[0]
X={'__file__':str(D/'verify_art_roles.py'),'__name__':'local_art_datum_verifier'};exec(compile(source,str(D/'verify_art_roles.py'),'exec'),X);parse=X['parse'];first=X['first']
M=json.loads((D/'manifest.json').read_text())
# Independently authored local art alignment datums only: exact generic mesh top/underside intersections.
roadR=15.6;theta=math.radians(63.6)
Top=[
 [('low-west-turn',[ -6.75,1.0,0]),('low-east-turn',[6.75,1.0,0]),('high-west-turn',[-6.75,17.6,0]),('high-east-turn',[6.75,17.6,0]),('mid-west-turn',[-6.75,9.3,0]),('mid-east-turn',[6.75,9.3,0])],
 [('low-plank',[ -15.85,2.25,0]),('low-plank-approach',[-12.,2.25,0]),('middle-stone', [5.02,7.36,0]),('upper-stone',[20.32,12.65,0])],
 [('road-left-end',[-roadR*math.sin(theta),11.56,-7+roadR*math.cos(theta)]),('road-right-end',[roadR*math.sin(theta),11.56,-7+roadR*math.cos(theta)]),('lower-stair-landing',[-13.7,.65,-1.2]),('middle-stair-landing',[1.02,7.1,-1.2]),('upper-connection',[1.02,11.66,5.16]),('open-low-cross-street',[0,.58,10])],
 [('top-street-center',[0,13.64,-11.0]),('upper-turn-pad',[-11.9,13.60,-7.1]),('mid-street-center',[0,7.49,0]),('middle-north-turn',[10.1,7.45,-4.5]),('middle-south-turn',[10.15,7.45,4.0]),('lower-turn',[-11.8,1.35,9.0]),('lower-street-center',[0,1.39,12.8])],
 [('low-side-approach',[-16.5,.72,-13.75]),('lower-turn',[-5.5,4.16,-12]),('upper-gallery-connection',[-5.5,7.7,-3.03]),('front-gallery',[0,7.7,4.65]),('west-gallery',[-6.5,7.7,0]),('east-gallery',[6.5,7.7,0])]
]
Foot=[
 [([-8.25,-4.28]),([-8.25,4.28]),([8.25,-4.28]),([8.25,4.28])],
 [([-17.,0]),([-8.,0]),([-4.,-1.15]),([-4.,1.15]),([1.1,-1.15]),([1.1,1.15]),([9.0,0]),([13.2,0]),([17.0,0])],
 [[15.55*math.sin(t),-7+15.55*math.cos(t)]for t in np.radians([-57,-29,29,57])]+[[-7,-1.2],[1.02,-1.8],[1.02,1.5]],
 [[-10.3,-11.],[10.3,-11.],[-10.3,.05],[10.3,.05],[-5.5,1.],[5.5,1.],[-11.9,-7.1],[10.1,-4.5],[10.15,4.0]],
 [[-8.8,5.8],[-4.8,5.8],[4.8,5.8],[8.8,5.8],[-8.3,-2.55],[-8.3,1.2],[8.3,-2.55],[8.3,1.2],[-12,-12],[-5.5,-12],[-5.5,-7.1]]
]
# Only broad original mesh datum surfaces expected, no accessibility/game checks.
rows=[]
for k,row in enumerate(M['models']):
 T,N,images=parse(row);top=[];foot=[]
 for label,pt in Top[k]:
  x,y,z=pt;hit=first(T,N,[x,y+.35,z],[0,-1,0],.8);ok=bool(hit and abs(hit['worldHit'][1]-y)<.055);top.append({'name':label,'authoredGenericLocalXYZ':pt,'actualBinaryHit':hit,'pass':ok});assert ok,(row['file'],label,pt,hit)
 for x,z in Foot[k]:
  hit=first(T,N,[x,-1.0,z],[0,1,0],1.6);ok=bool(hit and -.35<=hit['worldHit'][1]<=.35);foot.append({'authoredGenericLocalXZ':[float(x),float(z)],'actualBinaryUndersideHit':hit,'pass':ok});assert ok,(row['file'],x,z,hit)
 rows.append({'file':row['file'],'actualModelSha256':row['sha256'],'visualLocalTopAlignment':top,'visualLocalUndersideAlignment':foot});print(row['file'],len(top),len(foot),flush=True)
r={'scope':'Actual binary verified visual-only generic local alignment datums, conventional independently authored local metre dimensions. Not source fit, installed placement, collisions, structural/physical bearing or navigation. Actual source/world alignment must be established separately.','newDesignFamilies':0,'totalTopAlignmentPoints':sum(len(x['visualLocalTopAlignment'])for x in rows),'totalUndersideAlignmentPoints':sum(len(x['visualLocalUndersideAlignment'])for x in rows),'models':rows};(D/'generic-local-art-alignment-datums.json').write_text(json.dumps(r,indent=2)+'\n');print('PASS',r['totalTopAlignmentPoints'],r['totalUndersideAlignmentPoints'])
