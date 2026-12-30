"""Kitchen Line aperture-safe facade and source concrete trims.
All source stock faces, apertures and props are retained; far overlay candidate only."""
import gzip,json,math,sys,collections,hashlib, pathlib
from itertools import product
import numpy as np
src,out=map(pathlib.Path,sys.argv[1:3]); out.mkdir(exist_ok=True,parents=True)
d=json.load(gzip.open(src))
D={
 '01-roof-cornice': 'Stepped warm limestone crown and storm lip',
 '02-floor-belt': 'Long glazed green floor course with recessed shadow trim',
 '03-pier-rib': 'Vertical twin-channel piers on existing blank seams',
 '04-blind-panel': 'Recessed terracotta masonry panel with capping frame',
 '05-foundation': 'Beveled dark stone base fascia and broad ceramic ledge'
}
M={'lead':(.085,.12,.105),'green':(.095,.26,.20),'light':(.64,.53,.37),'stone':(.42,.34,.24),'brick':(.47,.16,.075),'dark':(.065,.055,.04)}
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
   else:return o
   continue
  v=(ca[i]-mid)[[0,2]]
  for axis in (x,z,ax[i],az[i]):
   e=half[0]*abs(x@axis)+half[2]*abs(z@axis)+ha[i,0]*abs(ax[i]@axis)+ha[i,2]*abs(az[i]@axis)
   if e-abs(v@axis)<.002:break
  else:return o
 return None
def padbox(r,m=.06):return [r[0]-m,r[1]-m,r[2]+m,r[3]+m]
def forbidden(f):
 q=[]
 for b in f['bays']+f['cutBays']:
  x,y,w,h=(b[k] for k in ('x','y','wide','high'));hole=b.get('hole')
  if b.get('walk') or b['fill']['is'] in ('shop','door','shutter'):q.append(padbox([x,y,x+w,y+h],.09));continue
  if hole:
   l=x+hole['x'];low=y+hole['y'];r=l+hole['wide'];t=low+hole['high'];extra=.13
   if b['fill'].get('kind')=='shutters':extra=max(extra,w*.18+.07)
   if b['fill']['is']=='balcony':l=x+.03;r=x+w-.03;low=min(low,y-.25);t=max(t,y+2.75)
   q.append([l-extra,low-.13,r+extra,t+.13])
  for k in b.get('hung',[]):
   mid=x+w/2+k['x'];q.append([mid-k['wide']/2-.08,y+k['y']-.08,mid+k['wide']/2+.08,y+k['y']+k['high']+.08])
 return q
def split_interval(lo,hi,blockers,minimum):
 spans=[(lo,hi)]
 for a,b in sorted(blockers):
  spans=[seg for x,y in spans for seg in ((x,min(y,a)),(max(x,b),y)) if seg[1]-seg[0]>=minimum]
 return spans
def horizontal(rectangle,haz,minimum=.60): # clipped long horizontal spans
 x,y,X,Y=rectangle;return [[l,y,r,Y] for l,r in split_interval(x,X,[(r[0],r[2]) for r in haz if min(Y,r[3])-max(y,r[1])>1e-5],minimum)]
def vertical(rectangle,haz,minimum=.67):
 x,y,X,Y=rectangle;return [[x,l,X,r] for l,r in split_interval(y,Y,[(r[1],r[3]) for r in haz if min(X,r[2])-max(x,r[0])>1e-5],minimum)]
def fit_profile(design,r):
 x,y,X,Y=r;w=X-x;h=Y-y
 if design=='01-roof-cornice':
  return [rect(x,y,X,Y,.050,'stone'),rect(x,y+h*.34,X,Y,.086,'light',.051),rect(x,y+h*.76,X,Y,.120,'lead',.087)]
 if design=='02-floor-belt':
  return [rect(x,y,X,Y,.041,'dark'),rect(x,y+h*.22,X,Y,.094,'green',.043)]
 if design=='03-pier-rib':
  return [rect(x,y,X,Y,.040,'stone'),rect(x+w*.14,y,X-w*.14,Y,.085,'light',.041),rect(x+w*.42,y+.035,x+w*.58,Y-.035,.105,'lead',.086)]
 if design=='04-blind-panel':
  return [rect(x,y,X,Y,.035,'dark'),rect(x+w*.065,y+h*.065,X-w*.065,Y-h*.065,.067,'brick',.036),rect(x+w*.065,y+h*.79,X-w*.065,Y-h*.065,.102,'light',.069),rect(x+w*.065,y+h*.065,X-w*.065,y+h*.18,.095,'stone',.068)]
 if design=='05-foundation':
  return [rect(x,y,X,Y,.033,'lead'),rect(x,y+h*.12,X,y+h*.77,.075,'stone',.034),rect(x,y+h*.77,X,Y,.116,'green',.033),rect(x,y,X,y+h*.12,.080,'dark',.034)]
 raise ValueError(design)
fits=[];rejected=collections.Counter();attempts=collections.Counter(); blocks=set();faceids=set();groups=collections.Counter();maskChecks=0;nativeChecks=0;overlapChecks=0
for block in d['targets']+d['foundations']:
 for f in block['fronts']:
  if f.get('bands') or f.get('rock') or f.get('before'):rejected['cut or special plane']+=1;continue
  near=forbidden(f);prior=[]
  for frag in f['fragments']:
   lo,hi=frag['lo'],frag['hi'];l,b=map(lambda v:v+.035,lo);r,t=map(lambda v:v-.035,hi)
   if r-l<.4 or t-b<.2:continue
   stock=[padbox(q,.065) for q in frag['masks']]
   def attempt(design,rectangle,reason):
    global maskChecks,nativeChecks,overlapChecks
    x,y,X,Y=rectangle
    if X-x<.11 or Y-y<.10:return False
    parts=fit_profile(design,rectangle);attempts[design]+=1
    for p in parts:
     bb=bounds(p);nativeChecks+=len(near);maskChecks+=len(stock);overlapChecks+=len(prior)
     if p['lo'][0]<l-1e-6 or p['hi'][0]>r+1e-6 or p['lo'][1]<b-1e-6 or p['hi'][1]>t+1e-6 or min(p['hi'][i]-p['lo'][i] for i in range(3))<=.002 or p['hi'][2]>.120001 or p['hi'][2]>f['reach']+.000001: rejected['local envelope']+=1;return False
     if any(overlaps(bb,z) for z in near):rejected['native aperture or egress']+=1;return False
     if any(overlaps(bb,z) for z in stock):rejected['stock painted aperture']+=1;return False
     if any(overlaps(bb,z) for z in prior):rejected['previous relief']+=1;return False
     if hit_neighbor(f,p,block) is not None:rejected['neighbor packed OBB']+=1;return False
    fits.append({'design':design,'piece':block['piece'],'row':frag['row'],'cell':frag['cell'],'activeIndex':frag['activeIndex'],'sourceCenter':frag['center'],'sourceHalf':frag['half'],'sourceMeshSHA256':frag['meshSHA256'],'group':block['group'],'front':f['id'],'at':f['at'],'turn':f['turn'],'bounds':[x,y,X-x,Y-y],'sourceSeed':f['seed'],'stockSeed':frag['own'],'phase':[frag['u0'],frag['u1']],'reason':reason,'parts':parts})
    prior.append(rectangle);blocks.add(block['piece']);faceids.add(f['id']);return True
   if block.get('structural'):
    y=b+.08;Y=min(t,y+1.04)
    for z in horizontal([l,y,r,Y],near+stock+prior,.7):attempt('05-foundation',z,'measured native as16 foundation cladding')
    continue
   # Crown immediately below original roof edge, no raised structure or invented roof.
   if f['high']-hi[1]<.04:
    for z in horizontal([l,max(b,t-.29),r,t],near+stock+prior,.65):attempt('01-roof-cornice',z,'existing source top edge, non-protruding height')
   offset=(frag['paint']['as']-64)/4
   start=math.floor((f['at'][1]+b-offset)/3)-1
   end=math.ceil((f['at'][1]+t-offset)/3)+1
   # A repeated course on the clear portions of native storey seams. Intentionally alternate wider
   # bands at every third seam for a legible large outline, not every small pane.
   for k in range(start,end):
    y0=3*k+offset-f['at'][1];y=y0+2.66;hh=.19 if k%3 else .29
    if y>=b and y+hh<=t:
     for z in horizontal([l,y,r,y+hh],near+stock+prior,.60):attempt('02-floor-belt',z,'source floor course')
   n=max(1,math.floor(f['wide']/2.9+.5));bw=f['wide']/n
   for k in range(n+1):
    mid=k*bw
    x=max(l,mid-.12); X=min(r,mid+.12)
    if X-x<.13:continue
    for z in vertical([x,b,X,t],near+stock+prior,.88):
     # Limit each exposed pier to 6m segments, preserving broad rhythm and cell ownership.
     y=z[1];endY=z[3]
     while y+.85<=endY:
      Y=min(endY,y+5.75)
      attempt('03-pier-rib',[x,y,X,Y],'existing bay seam / vertical rhythm');y=Y+.025
   for q in f['cutBays']:
    if q['fill']['is']!='wall' or q.get('walk') or q.get('hole') or q['high']<1.15:continue
    x=max(l,q['x']+.13);X=min(r,q['x']+q['wide']-.13);y=max(b,q['y']+.18);Y=min(t,q['y']+q['high']-.18)
    if X-x<.55 or Y-y<.6:continue
    # Largest free rectangle bounded by existing worker blind bay and painted-far keepouts.
    hz=near+stock+prior
    ys=sorted(set([y,Y,*[max(y,min(Y,c[j])) for c in hz for j in (1,3) if min(X,c[2])-max(x,c[0])>0 and min(Y,c[3])-max(y,c[1])>0]]))
    candidates=[]
    for i,a in enumerate(ys):
     for B in ys[i+1:]:
      if B-a<.60:continue
      for z in horizontal([x,a,X,B],hz,.52):candidates.append(z)
    candidates.sort(key=lambda r:-(r[2]-r[0])*(r[3]-r[1]))
    for z in candidates[:5]:
     # 1 firm inset panel per original blank bay on a matching fragment.
     if attempt('04-blind-panel',z,'native closed bay, no invented aperture'):break
counts=collections.Counter(x['design'] for x in fits);assert set(counts)==set(D),counts
summary={'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'targetBlocks':len(d['targets']),'foundationPieces':len(d['foundations']),'targetFragments':d['checkedFragments'],'sourceFronts':sum(len(h['fronts']) for h in d['targets']),'sourceBays':sum(len(f['bays']) for h in d['targets'] for f in h['fronts']),'sourceOpenings':sum(sum('hole' in b for b in f['cutBays']) for h in d['targets'] for f in h['fronts']),'nativeClosedViews':sum(sum(b['fill']['is'] in ('window','balcony') and not b.get('walk') and 'hole' in b for b in f['cutBays']) for h in d['targets'] for f in h['fronts']),'nominalStockWindows':d['stockWindows'],'nominalStockMasks':d['sourceMasks'],'stockPaintMaskChecks':maskChecks,'nativeOpeningsApproachChecks':nativeChecks,'overlapChecks':overlapChecks,'fittedBlocksIncludingFoundations':len(blocks),'fittedFaces':len(faceids),'designs':D,'fitCounts':dict(counts),'attemptCounts':dict(attempts),'rejectCounts':dict(rejected),'candidateModuleInstances':len(fits),'partCount':sum(len(x['parts']) for x in fits),'farTriangles':sum(len(x['parts'])*10 for x in fits),'envelopeMaxDepthM':.120,'sourceCuts':d['cuts'],'approaches':d['approaches'],'note':'Exact original worker front + strict per-split-cell native pack paint mask projection. All stock source geometry retained. No live admission or shader derivative claim.'}
print(json.dumps(summary,indent=2))
(out/'placements.json.gz').write_bytes(gzip.compress(json.dumps({'summary':summary,'fits':fits},separators=(',',':')).encode()))
(out/'fit-receipt.json').write_text(json.dumps(summary,indent=2)+'\n')
(out/'source-receipt.json').write_text(json.dumps({'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'dependencies':d['dependencies']},indent=2)+'\n')
