"""Drowned Market actual archive-front architecture trims. Native box/room keepout fitting.
All source stock faces, apertures and props are retained; far overlay candidate only."""
import gzip,json,math,sys,collections,hashlib, pathlib
from itertools import product
import numpy as np
src,out=map(pathlib.Path,sys.argv[1:3]); out.mkdir(exist_ok=True,parents=True)
d=json.load(gzip.open(src))
D={
 '01-stringcourse': 'Stacked glazed ceramic stringcourse and drip lip',
 '02-pier-rib': 'Tall shallow structural buttress rib with capital',
 '03-blind-panel': 'Closed masonry blind-bay inset relief (not a window)',
 '04-crown-coping': 'Two-stage existing top-bank coping profile',
 '05-flood-plinth': 'Flood weathered basal plinth with horizontal seam'
}
M={'lead':(.065,.10,.095),'green':(.21,.39,.31),'light':(.53,.47,.34),'stone':(.32,.30,.25),'brick':(.39,.215,.12),'dark':(.065,.055,.04)}
def world(f,xyz):
 a=math.radians(f['turn']);c,s=math.cos(a),math.sin(a);x,y,z=xyz;return [f['at'][0]+x*c+z*s,f['at'][1]+y,f['at'][2]-x*s+z*c]
def rect(l,b,r,t,deep,m,lo=.006):return {'lo':[l,b,lo],'hi':[r,t,deep],'mat':m,'rgb':M[m]}
def overlaps(a,b):return min(a[2],b[2])-max(a[0],b[0])>1e-5 and min(a[3],b[3])-max(a[1],b[1])>1e-5
def bounds(q):return [*q['lo'][:2],*q['hi'][:2]]
# All upright actual packed rows (including nonfar), including hull OBB guards; preserve original boxes/rows.
rows=d['rows']; ca=np.array([r['center'] for r in rows]);ha=np.array([r['half'] for r in rows]);rot=np.array([2*math.atan2(r['rot']['y'],r['rot']['w']) for r in rows]);ar=np.abs(np.cos(rot));sr=np.abs(np.sin(rot));
ax=np.stack([np.cos(rot),-np.sin(rot)],axis=1);az=np.stack([np.sin(rot),np.cos(rot)],axis=1); radius=np.stack([ar*ha[:,0]+sr*ha[:,2],ha[:,1],sr*ha[:,0]+ar*ha[:,2]],axis=1); tilted=np.array([r.get("tilt",False) for r in rows]);
def rotmat(q):
 x,y,z,w=(q[k] for k in ('x','y','z','w'))
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
R3=np.stack([rotmat(r['rot']) for r in rows]);radius[tilted]=np.einsum('nij,nj->ni',np.abs(R3[tilted]),ha[tilted])
def hit_neighbor(f,q,block):
 lo=np.array(q['lo']);hi=np.array(q['hi']);mid=np.array(world(f,(lo+hi)/2));half=(hi-lo)/2;a=math.radians(f['turn']);x=np.array([math.cos(a),-math.sin(a)]);z=np.array([math.sin(a),math.cos(a)]);proj=np.array([abs(x[0])*half[0]+abs(z[0])*half[2],half[1],abs(x[1])*half[0]+abs(z[1])*half[2]])
 keep=np.where(np.all(np.abs(ca-mid)<radius+proj-.002,axis=1))[0]
 for i in keep:
  o=rows[i]
  if o.get('piece')==block['piece'] and o.get('group')==block['group']:continue
  if tilted[i]:
   T=np.array([[x[0],0,z[0]],[0,1,0],[x[1],0,z[1]]]); U=R3[i];delta=ca[i]-mid
   axes=[*T.T,*U.T,*[np.cross(v,w) for v in T.T for w in U.T]]
   for a3 in axes:
    norm=np.linalg.norm(a3)
    if norm<1e-8:continue
    a3=a3/norm
    extent=np.abs(T.T@a3)@half+np.abs(U.T@a3)@ha[i]
    if extent-abs(delta@a3)<.002:break
   else:return o['row']
   continue
  v=(ca[i]-mid)[[0,2]]
  for axis in (x,z,ax[i],az[i]):
   e=half[0]*abs(x@axis)+half[2]*abs(z@axis)+ha[i,0]*abs(ax[i]@axis)+ha[i,2]*abs(az[i]@axis)
   if e-abs(v@axis)<.002:break
  else:return o['row']
 return None
def proposal(f,b):
 l,low=b['x'],b['y'];w,h=b['wide'],b['high'];r,t=l+w,low+h;hole=b.get('hole');typ=b['fill']['is'];band=.06
 if f.get('street') or b.get('walk') or f.get('before') or f.get('rock') or f['reach']<.09 or w<.6:return None,[]
 # Entirely separate typologies, not alternate colors.
 if typ=='wall' and hole is None and low<.06 and h>=.40:
  ht=min(h-.08,.72);return '05-flood-plinth',[rect(l+band,low+.02,r-band,low+ht,.05,'dark'),rect(l+band,low+ht*.65,r-band,low+ht,.077,'brick',.05)]
 if typ=='wall' and hole is None and abs(t-f['high'])<.012 and h>=.2:
  ht=min(h-.025,.52);return '04-crown-coping',[rect(l+band,t-ht,r-band,t-.015,.045,'stone'),rect(l+band,t-ht*.56,r-band,t-.015,.079,'light',.045)]
 if typ=='wall' and hole is None and h>1.25 and w>1.1:
  # Closed panel, no false aperture, with substantial contrasting inset.
  A=l+w*.13;B=r-w*.13;C=low+h*.12;E=t-h*.12
  return '03-blind-panel',[rect(A,C,B,E,.029,'stone'),rect(A+.06,C+.06,B-.06,E-.06,.061,'brick',.03),rect(A+.06,C+.06,B-.06,C+.22,.08,'dark',.062)]
 if typ not in ('window','balcony') or not hole or h<1.4:return None,[]
 # A source storey top beam or a vertical rib, no additional window or sign.
 if b['row']%3==1:
  y=t-.18; return '01-stringcourse',[rect(l+.065,y,r-.065,t-.025,.035,'green'),rect(l+.065,t-.075,r-.065,t-.025,.079,'light',.036)]
 if b['col']%2==1 and typ=='window':
  x=l+.11;wid=min(.20,w*.10); ymin=low+.16;ymax=t-.13
  return '02-pier-rib',[rect(x,ymin,x+wid,ymax,.047,'light'),rect(x-.04,ymax-.16,x+wid+.04,ymax,.079,'stone',.048)]
 return None,[]
def forbidden(f):
 q=[]
 for b in f['bays']:
  h=b.get('hole')
  if h:
   # Keep original bay aperture, native shutters/wings, sill and balcony front clear.
   l=b['x']+h['x']; x=l+h['wide']; low=b['y']+h['y'];t=low+h['high'];wide=.13
   if b['fill'].get('kind')=='shutters':wide=max(wide,b['wide']*.18+.07)
   if b['fill']['is']=='balcony':l=b['x']+.03;x=b['x']+b['wide']-.03;low=b['y']+h['y']-.22
   q.append(([l-wide,low-.13,x+wide,t+.13],'aperture'))
  for k in b.get('hung',[]):
   mid=b['x']+b['wide']/2+k['x'];q.append(([mid-k['wide']/2-.045,b['y']+k['y']-.045,mid+k['wide']/2+.045,b['y']+k['y']+k['high']+.045],'hung'))
 return q
fits=[]; rejected=collections.Counter();attempts=collections.Counter(); fronts=0;bays=0;openings=0;seed_rej=0;blocks=set();faceids=set()
for block in d['targets']:
 row=block['rows'][0]; x,y,z=row['center']; seed=(abs(math.floor(x*7.3+y*13.7+z*5.9+.5))*37)%256
 for f in block['fronts']:
  fronts+=1;bays+=len(f['bays']);openings+=sum('hole'in b for b in f['bays'])
  if f['seed']!=seed or row['was'] is not None:
   seed_rej+=1;continue
  if f['bays']!=f['cutBays'] or f['bands']:
   rejected['cut-bearing-face']+=1;continue
  # Strictly exterior faces. No art for an authored walkway facade.
  forb=forbidden(f);prior=[]
  for b in f['bays']:
   design,parts=proposal(f,b)
   if not design:continue
   attempts[design]+=1
   why=None
   for q in parts:
    lo,hi=q['lo'],q['hi'];bb=bounds(q)
    if any(not math.isfinite(v) for v in lo+hi) or min(hi[i]-lo[i] for i in range(3))<=.002:why='degenerate';break
    if lo[0]<.001 or lo[1]<.001 or hi[0]>f['wide']-.001 or hi[1]>f['high']-.001 or hi[2]>.081 or hi[2]>f['reach']:why='envelope';break
    if any(overlaps(bb,w) for w,_ in forb):why='source aperture / hung keepout';break
    if any(overlaps(bb,w) for w in prior):why='prior relief';break
    if hit_neighbor(f,q,block) is not None:why='neighbor OBB';break
   if why:rejected[why]+=1;continue
   # Final geometry in exact native front axes. Keep stock as immutable collision and visual base.
   fits.append({'design':design,'piece':block['piece'],'row':row['row'],'cell':row['cell'],'group':block['group'],'front':f['id'],'at':f['at'],'turn':f['turn'],'bay':[b['col'],b['row']],'bounds':[b['x'],b['y'],b['wide'],b['high']],'sourceSeed':seed,'sourceBaySeed':b['seed'],'parts':parts})
   prior.extend(bounds(q) for q in parts);blocks.add(block['piece']);faceids.add(f['id'])
counts=collections.Counter(x['design'] for x in fits);assert set(counts)==set(D),counts
summary={'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'targetBlocks':len(d['targets']),'targetFragments':sum(len(x['rows']) for x in d['targets']),'sourceFronts':fronts,'sourceBays':bays,'sourceOpenings':openings,'seedMismatchFacesRejected':seed_rej,'fittedBlocks':len(blocks),'fittedFaces':len(faceids),'designs':D,'fitCounts':dict(counts),'attemptCounts':dict(attempts),'rejectCounts':dict(rejected),'candidateModuleInstances':len(fits),'partCount':sum(len(x['parts']) for x in fits),'farTriangles':sum(len(x['parts'])*10 for x in fits),'envelopeMaxDepthM':.080,'sourceCuts':d['cuts'],'approaches':d['approaches'],'note':'Window and shape fit in original Front frame, all stock unchanged; further native approach check runs separately.'}
print(json.dumps(summary,indent=2))
(out/'placements.json.gz').write_bytes(gzip.compress(json.dumps({'summary':summary,'fits':fits},separators=(',',':')).encode()))
(out/'fit-receipt.json').write_text(json.dumps(summary,indent=2)+'\n')
(out/'source-receipt.json').write_text(json.dumps({'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'dependencies':d['dependencies']},indent=2)+'\n')
