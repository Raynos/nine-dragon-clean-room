"""West Market actual archive-front architecture trims. Native box/room keepout fitting.
All source stock faces, apertures and props are retained; far overlay candidate only."""
import gzip,json,math,sys,collections,hashlib, pathlib
from itertools import product
import numpy as np
src,out=map(pathlib.Path,sys.argv[1:3]); out.mkdir(exist_ok=True,parents=True)
d=json.load(gzip.open(src))
D={
 '01-terraced-crown': 'Three-stage stepped crown course across actual topmost wall',
 '02-vertical-buttress': 'Stacked tapered edge pier with capital and foot',
 '03-blind-spandrel': 'Deep inset glazed masonry cassette on an actual blind bay',
 '04-belt-course': 'Two-stage projecting floor edge with dark soffit',
 '05-lintel-hood': 'Folded existing window head relief and drip profile'
}
M={'lead':(.08,.15,.15),'green':(.28,.42,.36),'light':(.61,.49,.31),'stone':(.46,.42,.34),'brick':(.45,.235,.12),'dark':(.10,.075,.05)}
nominal=json.load(open(out/'nominal-mask.json'))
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
def proposals(f,b):
 l,low=b['x'],b['y'];w,h=b['wide'],b['high'];r,t=l+w,low+h;hole=b.get('hole');typ=b['fill']['is']
 if b.get('walk') or low<2.28 or f.get('before') or f.get('rock') or typ in ('door','shop','shutter') or w<1.0:return
 if typ=='wall' and hole is None and abs(t-f['high'])<.02 and h>.35:
  q=min(.38,h-.055)
  for a,A in [(l+.035,r-.035),(l+.16,r-.16),(l+.11,l+w*.5-.04),(l+w*.5+.04,r-.11)]:
   yield '01-terraced-crown',[rect(a,t-q,A,t-.02,.075,'stone'),rect(a,t-q*.66,A,t-.02,.15,'dark',.076),rect(a,t-.11,A,t-.025,.23,'light',.151)]
 # Longitudinal bays are split only at the true storey; no extra volume crosses a window.
 if typ=='wall' and hole is None and h>1.6:
  x=l+w*.20; X=l+w*.80;y=low+h*.16;Y=low+h*.85
  yield '03-blind-spandrel',[rect(x,y,X,Y,.07,'dark'),rect(x+.12,y+.12,X-.12,Y-.12,.13,'green',.071),rect(x+.17,y+.15,X-.17,y+.26,.19,'light',.131)]
 if h>2.3 and (f['id'].endswith('z-') or b['col']==0 or b['col']%3==2 or b['col']==round(f['wide']/w)-1) and b['row']%3!=1:
  for x,wid in ((l+.07,.30),(r-.38,.30),(l+.15,.18),(l+.36,.20),(r-.25,.18),(r-.56,.22),(l+.10,.22)):
   y=low+.15;Y=t-.13
   yield '02-vertical-buttress',[rect(x,y,x+wid,Y,.075,'green'),rect(x+.045,y+.10,x+wid-.045,Y-.10,.15,'stone',.076),rect(x-.025,Y-.25,x+wid+.025,Y,.21,'light',.151),rect(x-.025,y,x+wid+.025,y+.18,.19,'lead',.151)]
 if h>1.5 and b['row']%4 in (1,3):
  for y in (t-.24,low+.03,t-.18,low+.16):
   for a,A in [(l+.055,r-.055),(l+.1,r-.10),(l+.055,l+w*.5),(l+w*.5+.035,r-.035)]:
    yield '04-belt-course',[rect(a,y,A,y+.14,.08,'dark'),rect(a,y+.06,A,y+.14,.22,'light',.081)]
 if typ=='window' and hole and hole['wide']>1.0:
  A=l+hole['x']-.04;B=A+hole['wide']+.08;Y=low+hole['y']+hole['high']+.105
  for YY in (Y,Y+.09,Y+.18):
   yield '05-lintel-hood',[rect(A,YY,B,YY+.16,.08,'lead'),rect(A+.065,YY+.05,B-.065,YY+.16,.22,'green',.081),rect(A+.025,YY+.115,B-.025,YY+.16,.26,'light',.221)]
def forbidden(f):
 q=[]
 for b in f['bays']:
  if b.get('walk') or b['fill']['is'] in ('door','shop','shutter'):
   q.append(([b['x']-.05,b['y']-.05,b['x']+b['wide']+.05,b['y']+b['high']+.05],'walk'))
  h=b.get('hole')
  if h:
   l=b['x']+h['x']; x=l+h['wide']; low=b['y']+h['y'];t=low+h['high'];wide=.035
   if b['fill'].get('kind')=='shutters':wide=max(wide,b['wide']*.17+.04)
   if b['fill']['is']=='balcony':l=b['x']+.03;x=b['x']+b['wide']-.03;low=b['y']+h['y']-.22
   q.append(([l-wide,low-.035,x+wide,t+.035],'aperture'))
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
  # All source and stock nominal masks are immutable. Candidate never crosses walk/opening/hung footprint.
  forb=forbidden(f);far=[([q[0]-.015,q[1]-.015,q[2]+.015,q[3]+.015],q[4])for q in nominal[f['id']]['hazards']];prior=[]
  for b in sorted(f['bays'],key=lambda b:(-b['y'],b['x'])):
   used=set()
   for design,parts in proposals(f,b):
    if design in used:continue
    attempts[design]+=1
    why=None
    for q in parts:
     lo,hi=q['lo'],q['hi'];bb=bounds(q)
     if any(not math.isfinite(v) for v in lo+hi) or min(hi[i]-lo[i] for i in range(3))<=.002:why='degenerate';break
     if lo[0]<.001 or lo[1]<.001 or hi[0]>f['wide']-.001 or hi[1]>f['high']-.001 or hi[2]>.261 or hi[2]>f['reach']:why='envelope';break
     if lo[0]<b['x']+.002 or hi[0]>b['x']+b['wide']-.002 or hi[1]>b['y']+b['high']-.002:why='bay envelope';break
     if any(overlaps(bb,w) for w,_ in forb):why='source aperture/hung/walk';break
     if any(overlaps(bb,w) for w,_ in far):why='stock nominal mask';break
     if any(overlaps(bb,w) for w in prior):why='prior relief';break
     if hit_neighbor(f,q,block) is not None:why='neighbor OBB';break
    if why:rejected[why]+=1;continue
    fits.append({'design':design,'piece':block['piece'],'row':row['row'],'cell':row['cell'],'group':block['group'],'front':f['id'],'at':f['at'],'turn':f['turn'],'bay':[b['col'],b['row']],'bounds':[b['x'],b['y'],b['wide'],b['high']],'sourceSeed':seed,'sourceBaySeed':b['seed'],'parts':parts,'strictNominalPaintClear':True,'sourcePieceIndex':row['pieceIndex'],'sourceCenter':row['center'],'sourceHalf':row['half'],'sourceRot':row['rot'],'sourcePaint':row['paint']})
    used.add(design);prior.extend(bounds(q) for q in parts);blocks.add(block['piece']);faceids.add(f['id'])
counts=collections.Counter(x['design'] for x in fits);assert set(counts)==set(D),counts
summary={'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'targetBlocks':len(d['targets']),'targetFragments':sum(len(x['rows']) for x in d['targets']),'sourceFronts':fronts,'sourceBays':bays,'sourceOpenings':openings,'seedMismatchFacesRejected':seed_rej,'fittedBlocks':len(blocks),'fittedFaces':len(faceids),'designs':D,'fitCounts':dict(counts),'attemptCounts':dict(attempts),'rejectCounts':dict(rejected),'candidateModuleInstances':len(fits),'partCount':sum(len(x['parts']) for x in fits),'farTriangles':sum(len(x['parts'])*10 for x in fits),'envelopeMaxDepthM':.260,'sourceCuts':d['cuts'],'approaches':d['approaches'],'fitsByFace':dict(collections.Counter(x['front'][-2:] for x in fits)),'note':'Window and shape fit in original Front frame, all stock unchanged; further native approach check runs separately.'}
print(json.dumps(summary,indent=2))
(out/'placements.json.gz').write_bytes(gzip.compress(json.dumps({'summary':summary,'fits':fits},separators=(',',':')).encode()))
(out/'fit-receipt.json').write_text(json.dumps(summary,indent=2)+'\n')
(out/'source-receipt.json').write_text(json.dumps({'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'dependencies':d['dependencies']},indent=2)+'\n')
