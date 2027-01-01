"""Candidate-only repeat discrepancies: ray intersections of ACTUAL selected source geometry.
Not exact rasterization; does not claim cause merely from nearest candidate hit.
"""
import numpy as np, pathlib, gzip,json,base64
from PIL import Image
P=pathlib.Path(__file__).parent
data=json.load(gzip.open(P/'whole-preview-data.json.gz'))
def d64(s,dtype):return np.frombuffer(base64.b64decode(s),dtype=dtype)
X=[];T=[];cells=[];rows=[]
for row in data['rows']:
 m=row['candidate'];pos=d64(m['pos'],'<f4').reshape(-1,3)
 pos=(pos+np.array(m['at'],dtype='<f4')).astype('<f4').astype(np.float64)
 idx=d64(m['idx'],'<u4').reshape(-1,3)
 relief=d64(m['relief'],'<f4') if m['relief'] else np.zeros(len(pos))
 X.append(pos[idx]);T.append(relief[idx[:,0]]);cells.extend([row['id']]*len(idx));rows.extend(range(len(idx)))
a=np.concatenate(X);tag=np.concatenate(T);cells=np.array(cells);rows=np.array(rows)
v0=a[:,0];e1=a[:,1]-v0;e2=a[:,2]-v0
res=[]
for k,cam in enumerate(data['cameras']):
 c=np.asarray(cam['eye']);forward=np.asarray(cam['target'])-c;forward/=np.linalg.norm(forward)
 right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward)
 delta=lambda n,m:np.max(abs(imgs[n]-imgs[m]),2)
 imgs={name:np.asarray(Image.open(P/f'{k}-phase-{name}.png').convert('RGB')).astype('int16') for name in ['stock','candidate','candidate-repeat']}
 changed=np.argwhere(delta('candidate','candidate-repeat')>0)
 d0=delta('stock','candidate')
 h,w=d0.shape;tanfov=np.tan(np.radians(cam['fov']/2))
 tvec=c-v0;qvec=np.cross(tvec,e1)
 details=[]
 for y,x in changed:
  ray=forward+right*(((x+.5)/w)*2-1)*(w/h)*tanfov+up*(1-((y+.5)/h)*2)*tanfov
  ray/=np.linalg.norm(ray)
  hvec=np.cross(ray,e2);det=np.einsum('ij,ij->i',e1,hvec);mask=det>1e-10
  ids=np.where(mask)[0]
  div=det[ids];u=np.einsum('ij,ij->i',tvec[ids],hvec[ids])/div;v=qvec[ids]@ray/div;t=np.einsum('ij,ij->i',e2[ids],qvec[ids])/div
  select=(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>0)
  chosen=ids[select];z=t[select];order=np.argsort(z);chosen=chosen[order];z=z[order]
  if len(chosen):
   row={'pixel':[int(x),int(y)],'repeatDelta':int(delta('candidate','candidate-repeat')[y,x]),'closestCell':cells[chosen[0]],'closestTri':int(rows[chosen[0]]),'closestTag':float(tag[chosen[0]]),'depthM':float(z[0]),'secondGapM':float(z[1]-z[0]) if len(z)>1 else None,'secondCell':str(cells[chosen[1]]) if len(z)>1 else None,'secondTag':float(tag[chosen[1]]) if len(z)>1 else None}
   details.append(row)
  else:details.append({'pixel':[int(x),int(y)],'noRayHit':True})
 gaps=np.array([x['secondGapM'] for x in details if x.get('secondGapM') is not None])
 res.append({'lens':k,'repeatPixels':len(changed),'firstHitTagged80':sum(x.get('closestTag')==80 for x in details),'firstHitAnyChangedCell':sum(x.get('closestCell') in [y['id'] for y in data['rows'] if y['changed']] for x in details),'noRayHit':sum(x.get('noRayHit',False) for x in details),'secondHits':len(gaps),'secondGapBelow1Micrometer':int((gaps<1e-6).sum()),'secondGapBelow1Millimeter':int((gaps<1e-3).sum()),'secondGapBelow1Centimeter':int((gaps<.01).sum()),'secondGapBelow5Centimeters':int((gaps<.05).sum()),'closestSecondGapM':float(min(gaps)) if len(gaps) else None,'details':details})
(P/'repeat-ray-diagnosis.json').write_text(json.dumps({'scope':'Pixel-center CPU ray diagnostic against exact target/native context triangle positions. Candidate-only repeat is local to its changed screen mask; approximate ray intersection and gap not proof of GPU raster cause. Held from promotion.','cases':res},indent=2)+'\n')
print([{k:v for k,v in x.items() if k!='details'} for x in res])
