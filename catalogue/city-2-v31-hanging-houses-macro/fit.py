"""Source-addressed candidate relief on the actual 21788/21893 stock building envelopes.
Fits are rejected against nominal CPU paint masks, exact worker openings/fixtures, and
neighbor source OBBs; native Passages and native mesh validation follows in validate.mjs."""
import collections,gzip,json,math,sys,pathlib
import numpy as np
src,out=map(pathlib.Path,sys.argv[1:3])
d=json.load(gzip.open(src))
D={
 '01-charred-stone-plinth':'Deep fractured stone footwall with oblique chamfers and raised courses',
 '02-terracotta-rainscreen':'Stacked alternating angled clay spandrel plates on a solid wall bed',
 '03-oxidized-folded-service':'Broad oxidized folded-screen panel with a recessed dark zig profile',
 '04-chevron-pier':'Large cast concrete chevron masonry stiffener in two diagonal wedge masses',
 '05-roof-cornice-field':'Thick projecting stepped roof termination with angled weather coping',
}
M={'teal':(.13,.23,.21),'rim':(.48,.38,.23),'black':(.07,.09,.09),'sand':(.48,.37,.30),'earth':(.27,.20,.16),'patina':(.18,.33,.27),'iron':(.10,.15,.15)}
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
  assert len(f['bands'])==0 and f['bays']==f['cutBays']
  near=forbidden(f);far=[a['rect'] for a in f['nominalHazards']]; accepted=[]
  stats['sourceFronts']+=1;stats['sourceBays']+=len(f['cutBays']);stats['sourceOpenings']+=sum('hole'in b for b in f['cutBays']);stats['sourceClosedViews']+=sum('hole'in b and b['fill']['is'] in ('window','balcony') for b in f['cutBays']);stats['nonWalkClosedViews']+=sum('hole'in b and not b.get('walk') and b['fill']['is'] in ('window','balcony') for b in f['cutBays'])
  stats['nominalApertures']+=len(f['nominalWindows'])
  def place(k,rect,depth,note,bay=None):
   attempt[k]+=1
   l,b,u,t=rect;w=u-l;h=t-b
   why=None
   if l<.045 or u>f['wide']-.045 or b<.045 or t>f['high']-.035 or w<.79 or h<.79 or depth>min(.44,f['reach']):why=('native envelope',None)
   else:
    stats['nearComparisons']+=len(near);stats['farComparisons']+=len(far)
    if any(overlaps(rect,a,.038) for a in near):why=('actual worker aperture / route / fixture',None)
    elif any(overlaps(rect,a,.042) for a in far):why=('nominal painted stock opening or fixture',None)
    elif any(overlaps(rect,a,.022) for a in accepted):why=('prior assembly',None)
    else:why=hit_neighbor(f,rect,depth,r)
   if why:rejected[k+': '+why[0]]+=1;return False
   fits.append({'id':k,'piece':host['piece'],'activeIndex':host['activeIndex'],'group':host['group'],'row':r['row'],'cell':r['cell'],'sourceCenter':r['center'],'sourceHalf':r['half'],'sourceSeed':own,'front':f['id'],'turn':f['turn'],'faceAt':f['at'],'at':world(f,[l,b,0]),'rect':rect,'w':w,'h':h,'depth':depth,'note':note,'bay':bay})
   accepted.append(rect);return True
  # Macro facade fields. Fit broad rectangles in the union of real/nominal
  # blank masonry. Avoid a false opening or any fake balcony; no site geometry is removed.
  # Five distinct profiles vary by elevation. Cluster colour rather than random patches.
  zones=[
    ('01-charred-stone-plinth',3.05,11.95,.28),
    ('02-terracotta-rainscreen',11.95,22.5,.22),
    ('03-oxidized-folded-service',22.5,33.1,.25),
    ('04-chevron-pier',33.1,42.1,.37),
    ('05-roof-cornice-field',42.1,f['high']-.045,.42)
  ]
  # Quantized grid inscribed within original white-space. Full rectangle checks
  # follow against exact continuous rectangles and source neighboring boxes.
  step=.10; nx=int((f['wide']-.10)/step); ny=int((f['high']-.10)/step)
  xs=np.arange(nx+1)*step+.05; ys=np.arange(ny+1)*step+.05
  unsafe=np.zeros((ny,nx),dtype=bool)
  for q in near+far:
   unsafe|=((ys[:-1,None]<q[3]+.075)&(ys[1:,None]>q[1]-.075)&(xs[None,:-1]<q[2]+.075)&(xs[None,1:]>q[0]-.075))
  for k,y0,y1,depth in zones:
   grid=~unsafe.copy()
   grid[(ys[:-1]<y0)|(ys[1:]>y1),:]=False
   def best_rect(grid):
    # Histogram intersection scans all spans for the greatest safe area.
    # Width 0.8m, height 0.8m minimum; no tiny sill/trim throughput.
    best=(0,None)
    h=np.zeros(nx,dtype=np.int32)
    for j,row in enumerate(grid):
     h=np.where(row,h+1,0)
     stack=[]
     for i,v in enumerate([*h,0]):
      l=i
      while stack and stack[-1][1]>v:
       l,hh=stack.pop()
       w=i-l
       if w>=8 and hh>=8:
        score=w*hh
        if score>best[0]:best=(score,(l,j+1-hh,i,j+1))
      if v and (not stack or stack[-1][1]<v):stack.append((l,v))
    return best[1]
   for _ in range(60):
    q=best_rect(grid)
    if not q:break
    l,b,u,t=q
    rect=[float(xs[l]),float(ys[b]),float(xs[u]),float(ys[t])]
    # Prefer a shallow coherent near-to-far band over details. Only shrink
    # depth if a stock neighbor rejects the geometry at thicker depth.
    ok=place(k,rect,depth,'macro blank wall field: native masks and neighbor guard')
    if not ok:ok=place(k,rect,.105,'macro blank wall field: shallow alternative')
    if ok:
     grid[max(0,b-1):min(ny,t+1),max(0,l-1):min(nx,u+1)]=False
    else:
     # Split around the central cell instead of dropping unknown clear flanks.
     grid[(b+t)//2,(l+u)//2]=False
counts=collections.Counter(p['id'] for p in fits)
print('counts',counts,'attempts',attempt,'stats',stats,'rejects',rejected)
assert set(counts)==set(D),counts
summary={'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'targetPieces':[h['piece'] for h in d['targets']],'targetRows':[h['rows'][0]['row'] for h in d['targets']],'fitFamilies':D,'attempts':dict(attempt),'rejections':dict(rejected),'counts':dict(counts),'stats':dict(stats),'candidatePlacements':len(fits),'sourceCuts':d['cuts'],'sourceApproaches':d['approaches'],'maxDepthM':max(p['depth'] for p in fits),'scope':'Stock source shell preserved. Extra far visuals only, no installed runtime or collision. Strict CPU worker and nominal mask keepouts; no GPU derivative or masking claim.'}
(out/'candidate-mounts.json.gz').write_bytes(gzip.compress(json.dumps({'summary':summary,'fits':fits},separators=(',',':')).encode()))
(out/'fit-receipt.json').write_text(json.dumps(summary,indent=2)+'\n')
