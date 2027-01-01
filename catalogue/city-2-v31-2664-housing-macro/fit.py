"""Source-addressed candidate relief on the actual 21788/21893 stock building envelopes.
Fits are rejected against nominal CPU paint masks, exact worker openings/fixtures, and
neighbor source OBBs; native Passages and native mesh validation follows in validate.mjs."""
import collections,gzip,json,math,sys,pathlib
import numpy as np
src,out=map(pathlib.Path,sys.argv[1:3])
d=json.load(gzip.open(src))
D={
 '01-buttress-cap':'Folded slab shoulder casting with broad inset face and angled edges',
 '02-post-tension-spine':'Tapered post-tension spine, three web planes and recessed central seam',
 '03-louvered-blind-wall':'Solid louver panel across blank masonry fields; not a fake aperture',
 '04-apron-course':'Massive spandrel apron with undercut rain trough and sloped front',
 '05-banded-ceramic-plate':'Pressed ceramic coffer with solid backing and stepped inset panel',
}
def world(f,xyz):
 a=math.radians(f['turn']);c,s=math.cos(a),math.sin(a);x,y,z=xyz;return [f['at'][0]+x*c+z*s,f['at'][1]+y,f['at'][2]-x*s+z*c]
def rotmat(q):
 x,y,z,w=(q[k] for k in ('x','y','z','w'))
 return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
rows=d['rows'];ca=np.array([r['center'] for r in rows]);ha=np.array([r['half'] for r in rows]);R=np.stack([rotmat(r['rot']) for r in rows]); radius=np.einsum('nij,nj->ni',np.abs(R),ha)
def overlaps(a,b,m=.0):return min(a[2],b[2]+m)-max(a[0],b[0]-m)>1e-6 and min(a[3],b[3]+m)-max(a[1],b[1]-m)>1e-6
stats=collections.Counter(); rejected=collections.Counter(); attempt=collections.Counter(); fits=[]; held=[]
def hit_neighbor(f,rect,depth,host):
 a=math.radians(f['turn']);c,s=math.cos(a),math.sin(a)
 T=np.array([[c,0,s],[0,1,0],[-s,0,c]])
 l,b,u,t=rect; half=np.array([(u-l)/2,(t-b)/2,(depth-.006)/2])
 mid=np.array(world(f,[(l+u)/2,(b+t)/2,(depth+.006)/2]))
 proj=np.abs(T)@half
 keep=np.where(np.all(np.abs(ca-mid)<radius+proj-.001,axis=1))[0]
 for i in keep:
  o=rows[i]
  if o['row']==host['row'] and o['piece']==host['piece'] and o['cell']==host['cell']:continue
  U=R[i];dd=ca[i]-mid
  stats['neighborCandidates']+=1
  for v in [*T.T,*U.T,*[np.cross(x,y) for x in T.T for y in U.T]]:
   norm=np.linalg.norm(v)
   if norm<1e-7:continue
   v=v/norm;stats['satAxes']+=1
   if np.abs(T.T@v)@half+np.abs(U.T@v)@ha[i]-abs(dd@v)<.001: break
  else:return ('neighbor OBB',o['row'])
 return None
def forbidden(f):
 near=[]
 for b in f['cutBays']:
  if b.get('walk') or b['fill']['is'] in ('shop','door','shutter'):
   near.append([b['x'],b['y'],b['x']+b['wide'],b['y']+b['high']]); continue
  h=b.get('hole')
  if h:
   l=b['x']+h['x'];r=l+h['wide'];low=b['y']+h['y'];top=low+h['high']
   k=b['fill'].get('kind'); typ=b['fill']['is']
   if k=='shutters':l-=b['wide']*.18;r+=b['wide']*.18
   if typ=='balcony':l=b['x']+.035;r=b['x']+b['wide']-.035;low-=.25;top=max(top,b['y']+2.75)
   near.append([l,low,r,top])
  for k in b.get('hung',[]):
   x=b['x']+b['wide']/2+k['x'];near.append([x-k['wide']/2-.04,b['y']+k['y']-.04,x+k['wide']/2+.04,b['y']+k['y']+k['high']+.04])
 return near
# Repeated model families are permitted to vary only within measured native wall rectangles.
# Each candidate must be strictly clear even when the original worker/packed CPU patterns disagree.
for host in d['targets']:
 r=host['rows'][0]
 for f in host['fronts']:
  own=r['nominalPaint'][2];assert own==f['seed'];assert f.get('before',0)==0
  if not f['phaseMatch'] or f['bands'] or f['bays']!=f['cutBays']:
   stats['heldModifiedFronts']+=1;continue
  near=forbidden(f);far=[a['rect'] for a in f['nominalHazards']]; accepted=[]
  stats['sourceFronts']+=1;stats['sourceBays']+=len(f['cutBays']);stats['sourceOpenings']+=sum('hole'in b for b in f['cutBays']);stats['sourceClosedViews']+=sum('hole'in b and b['fill']['is'] in ('window','balcony') for b in f['cutBays']);stats['nonWalkClosedViews']+=sum('hole'in b and not b.get('walk') and b['fill']['is'] in ('window','balcony') for b in f['cutBays'])
  stats['nominalApertures']+=len(f['nominalWindows'])
  def place(k,rect,depth,note,bay=None):
   attempt[k]+=1
   l,b,u,t=rect;w=u-l;h=t-b
   why=None
   if l<.045 or u>f['wide']-.045 or b<.045 or t>f['high']-.035 or w<.68 or h<.59 or w*h<.91 or depth>min(.80,f['reach']):why=('native envelope',None)
   else:
    stats['nearComparisons']+=len(near);stats['farComparisons']+=len(far)
    if any(overlaps(rect,a,.038) for a in near):why=('actual worker aperture / route / fixture',None)
    elif any(overlaps(rect,a,.042) for a in far):why=('nominal painted stock opening or fixture',None)
    elif any(overlaps(rect,a,.022) for a in accepted):why=('prior assembly',None)
    else:why=hit_neighbor(f,rect,depth,r)
   if why:rejected[k+': '+why[0]]+=1;return False
   fits.append({'id':k,'piece':host['piece'],'activeIndex':host['activeIndex'],'group':host['group'],'row':r['row'],'cell':r['cell'],'sourceCenter':r['center'],'sourceHalf':r['half'],'sourceSeed':own,'front':f['id'],'turn':f['turn'],'faceAt':f['at'],'at':world(f,[l,b,0]),'rect':rect,'w':w,'h':h,'depth':depth,'note':note,'bay':bay})
   accepted.append(rect);return True
  # Derive maximal rectangular opaque clear regions from the union of worker
  # fixture and packed procedural masks. Each region is large enough to read at
  # distance; render-only face geometry is attached outside the original plane,
  # never replacing a stock aperture, collider or roof.
  margin=.06
  protect=[(max(.10,a[0]-margin),max(.10,a[1]-margin),min(f['wide']-.10,a[2]+margin),min(f['high']-.10,a[3]+margin)) for a in near+far]
  protect=[a for a in protect if a[2]>a[0] and a[3]>a[1]]
  ys=sorted(set([.10,f['high']-.10]+[v for a in protect for v in (a[1],a[3])]))
  xs=sorted(set([.10,f['wide']-.10]+[v for a in protect for v in (a[0],a[2])]))
  # Run-length rectangles derived from continuous interval edges; dedupe prior
  # to capacity checks. Longest clear uninterrupted region takes precedence.
  candidates=[]
  for i,y in enumerate(ys):
   for t in ys[i+1:]:
    if t-y<.63:continue
    if t-y>f['high']-.18:continue
    active=sorted((a[0],a[2]) for a in protect if a[1]<t-1e-6 and a[3]>y+1e-6)
    intervals=[];left=.10
    for l,u in active:
     if l>left:intervals.append((left,l))
     left=max(left,u)
    if left<f['wide']-.10:intervals.append((left,f['wide']-.10))
    for l,u in intervals:
     if u-l<.74 or (u-l)*(t-y)<1.05:continue
     # Narrow inset tolerance for physical edge separation.
     rect=(l+.013,y+.013,u-.013,t-.013)
     candidates.append(rect)
  candidates=sorted(set(candidates),key=lambda q: ((q[2]-q[0])*(q[3]-q[1]), min(q[2]-q[0],q[3]-q[1])),reverse=True)
  for rect in candidates:
   l,b,u,t=rect;w=u-l;h=t-b
   if any(overlaps(rect,a,.038) for a in accepted):continue
   # Distinct architectural silhouettes, not palette variants. Select by native
   # rectangle role and aspect ratio, with broad fields favored.
   if (b<.30 or t>f['high']-.30) and w>2.25 and h>.62: k='01-buttress-cap';depth=.48
   elif h>1.6*w and h>1.7:k='02-post-tension-spine';depth=.44
   elif w>2.4*h and w>2.0:k='04-apron-course';depth=.50
   elif w>1.18 and h>1.18 and abs(w-h)<max(w,h)*.65:k='03-louvered-blind-wall';depth=.38
   else:k='05-banded-ceramic-plate';depth=.34
   if place(k,rect,depth,'Maximal protected opaque region'):continue
   # Do not rasterize slivers: if broad source face is occupied by its adjacent
   # wall, visible face is unavailable. Smaller legal depth retains same major
   # surface area, with honest relief candidate only.
   if place(k,rect,max(.15,depth*.5),'Reduced-depth broad opaque avoidance'):continue
counts=collections.Counter(p['id'] for p in fits)
print('counts',counts,'attempts',attempt,'stats',stats,'rejects',rejected)
assert set(counts)==set(D),counts
summary={'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'targetPieces':[h['piece'] for h in d['targets']],'targetRows':[h['rows'][0]['row'] for h in d['targets']],'fitFamilies':D,'attempts':dict(attempt),'rejections':dict(rejected),'counts':dict(counts),'stats':dict(stats),'candidatePlacements':len(fits),'sourceCuts':d['cuts'],'sourceApproaches':d['approaches'],'maxDepthM':max(p['depth'] for p in fits),'scope':'Stock source shell preserved. Extra far visuals only, no installed runtime or collision. Strict CPU worker and nominal mask keepouts; no GPU derivative or masking claim.'}
(out/'candidate-mounts.json.gz').write_bytes(gzip.compress(json.dumps({'summary':summary,'fits':fits},separators=(',',':')).encode()))
(out/'fit-receipt.json').write_text(json.dumps(summary,indent=2)+'\n')
