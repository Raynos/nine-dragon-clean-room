"""Read-only recheck of accepted geometry candidate records against exact archived
source/native extraction and guard masks, separate from proposal search."""
import gzip,json,pathlib,sys,collections,hashlib,math
import numpy as np
from PIL import Image
P=pathlib.Path(sys.argv[1]);source=json.load(gzip.open(P/'source-native.json.gz'));host=source['targets'][0];row=host['rows'][0];records=json.load(gzip.open(P/'placements.json.gz'))['accepted'];G=json.load(gzip.open(P/'native-candidate-scene.json.gz'))
def rot(q):
 x,y,z,w=[q[k] for k in 'xyzw'];return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def overlaps(a,b,m):
 return (min(a[2],b[2]+m)>max(a[0],b[0]-m)+1e-6 and min(a[3],b[3]+m)>max(a[1],b[1]-m)+1e-6)
def masks(f):
 ans=[]
 for b in f['cutBays']:
  x,y=b['x'],b['y'];w,h=b['wide'],b['high']
  if b.get('walk') or b['fill']['is'] in ('shop','door','shutter'):ans.append([x,y,x+w,y+h]);continue
  if (g:=b.get('hole')):
   a,c=x+g['x'],y+g['y'];u,t=a+g['wide'],c+g['high']
   if b['fill'].get('kind')=='shutters':a-=w*.18;u+=w*.18
   if b['fill']['is']=='balcony':a=x+.035;u=x+w-.035;c-=.25;t=max(t,y+2.75)
   ans.append([a,c,u,t])
  for q in b.get('hung',[]):
   center=x+w/2+q['x'];ans.append([center-q['wide']/2-.04,y+q['y']-.04,center+q['wide']/2+.04,y+q['y']+q['high']+.04])
 return ans,[r['rect'] for r in f['nominalHazards']]
by={f['id']:f for f in host['fronts']};groups=collections.defaultdict(list);counts=collections.Counter()
oth=[r for r in source['rows'] if (r['row'],r['piece'],r['cell'])!=(row['row'],row['piece'],row['cell'])]
OR=np.stack([rot(r['rot']) for r in oth]);C=np.array([r['center'] for r in oth]);H=np.array([r['half'] for r in oth]);A=np.einsum('nij,nj->ni',np.abs(OR),H)
verts=np.array(G['attrs']['position']['array']).reshape(-1,3);I=np.array(G['index']);vi=ii=0
for p in records:
 f=by[p['front']];q=p['rect'];w,h=p['w'],p['h'];l,b,u,t=q
 assert (p['piece'],p['activeIndex'],p['group'],p['row'],p['cell'],p['sourceSeed'])==(host['piece'],host['activeIndex'],host['group'],row['row'],row['cell'],f['seed'])
 assert w>=.79 and h>=.79 and l>=.045 and b>=.045 and u<=f['wide']-.045 and t<=f['high']-.035 and p['depth']<=.44
 actual,nom=masks(f)
 for m in actual:assert not overlaps(q,m,.038);counts['actualMasks']+=1
 for m in nom:assert not overlaps(q,m,.042);counts['nominalMasks']+=1
 for prior in groups[f['id']]:assert not overlaps(q,prior,.022);counts['candidatePairChecks']+=1
 groups[f['id']].append(q)
 a=math.radians(f['turn']);cs,sn=math.cos(a),math.sin(a);R=np.array([[cs,0,sn],[0,1,0],[-sn,0,cs]])
 ext=np.array([w/2,h/2,(p['depth']-.006)/2]);ctr=np.array(f['at'])+R@np.array([(l+u)/2,(b+t)/2,(p['depth']+.006)/2])
 possible=np.where(np.all(np.abs(C-ctr)<A+np.abs(R)@ext-.001,axis=1))[0]
 for j in possible:
  Q=OR[j];delta=C[j]-ctr;axes=[*R.T,*Q.T,*[np.cross(x,y) for x in R.T for y in Q.T]]
  sep=False
  for x in axes:
   mag=np.linalg.norm(x)
   if mag<1e-7:continue
   n=x/mag
   if (np.abs(R.T@n)@ext+np.abs(Q.T@n)@H[j])-abs(delta@n)<.001:sep=True;break
  assert sep,(p,oth[j]);counts['neighborSAT']+=1
 S=verts[vi:vi+p['vertices']];expected=np.array(f['at'])+R@np.array([l,b,0])
 assert np.max(np.abs(expected-p['at']))<1e-8
 local=(S-expected)@R
 assert np.min(local)>=-.00005 and np.max(local-np.array([w,h,p['depth']]))<.00005
 J=I[ii:ii+3*p['triangles']];assert min(J)>=vi and max(J)<vi+len(S)
 vi+=len(S);ii+=len(J);counts['exactPlacements']+=1
assert vi==len(verts) and ii==len(I)
modelHashes=[]
for m in json.load(open(P/'native-models.json'))['native']:
 v=np.array(m['attrs']['position']['array']).reshape(-1,3);v=(v-v.min(axis=0))/np.maximum(1e-10,v.max(axis=0)-v.min(axis=0));bs=np.round(v,5).astype('<f4').tobytes()+np.array(m['index'],dtype='<u4').tobytes();modelHashes.append(dict(id=m['id'],normalizedShapeSHA256=hashlib.sha256(bs).hexdigest()))
assert len(set(r['normalizedShapeSHA256'] for r in modelHashes))==5
alphaCheck=[]
for f in json.load(open(P/'material-receipt.json'))['faces']:
 F=by[f['face']];W,H=f['resolution'];u=(np.arange(W)+.5)*F['wide']/W;v=F['high']-(np.arange(H)+.5)*F['high']/H
 mask=(v[:,None]<3.05)|(v[:,None]>F['high']-.075)|(u[None,:]<.07)|(u[None,:]>F['wide']-.07)
 for a in [*masks(F)[0],*masks(F)[1]]:
  mask|=(u[None,:]>=a[0]-.075)&(u[None,:]<=a[2]+.075)&(v[:,None]>=a[1]-.075)&(v[:,None]<=a[3]+.075)
 rgba=np.array(Image.open(P/'material-fields'/f['file']));assert rgba.shape==(H,W,4);bad=int(np.count_nonzero(rgba[mask,3]));assert bad==0
 alphaCheck.append(dict(face=f['face'],protectedTexels=int(mask.sum()),protectedNonzeroAlpha=bad,textureSHA256=hashlib.sha256((P/'material-fields'/f['file']).read_bytes()).hexdigest()))
report=dict(source=source['source'],targetPiece=host['piece'],targetRow=row['row'],checks=counts,uniqueNormalizedDesigns=modelHashes,materialChecks=alphaCheck)
(P/'independent-fit-check.json').write_text(json.dumps(report,indent=2)+'\n');print(report)
