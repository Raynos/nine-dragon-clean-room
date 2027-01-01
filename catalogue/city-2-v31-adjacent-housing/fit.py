"""Source-addressed candidate relief on the actual 21788/21893 stock building envelopes.
Fits are rejected against nominal CPU paint masks, exact worker openings/fixtures, and
neighbor source OBBs; native Passages and native mesh validation follows in validate.mjs."""
import collections,gzip,json,math,sys,pathlib
import numpy as np
src,out=map(pathlib.Path,sys.argv[1:3])
d=json.load(gzip.open(src))
D={
 '01-belt-ledge':'Continuous articulated ceramic story ledge (six-sided folded section)',
 '02-braced-corner':'Tapered structural corner stiffener across multiple storeys',
 '03-solid-service-panel':'Opaque fluted service panel, not an aperture',
 '04-stepped-crown':'Two-tier stepped eaves/coping at source roofline',
 '05-drip-hood':'Splayed rain hood over existing aperture, no new opening',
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
   if l<.045 or u>f['wide']-.045 or b<.045 or t>f['high']-.035 or w<.12 or h<.09 or depth>min(.44,f['reach']):why=('native envelope',None)
   else:
    stats['nearComparisons']+=len(near);stats['farComparisons']+=len(far)
    if any(overlaps(rect,a,.038) for a in near):why=('actual worker aperture / route / fixture',None)
    elif any(overlaps(rect,a,.042) for a in far):why=('nominal painted stock opening or fixture',None)
    elif any(overlaps(rect,a,.022) for a in accepted):why=('prior assembly',None)
    else:why=hit_neighbor(f,rect,depth,r)
   if why:rejected[k+': '+why[0]]+=1;return False
   fits.append({'id':k,'piece':host['piece'],'activeIndex':host['activeIndex'],'group':host['group'],'row':r['row'],'cell':r['cell'],'sourceCenter':r['center'],'sourceHalf':r['half'],'sourceSeed':own,'front':f['id'],'turn':f['turn'],'faceAt':f['at'],'at':world(f,[l,b,0]),'rect':rect,'w':w,'h':h,'depth':depth,'note':note,'bay':bay})
   accepted.append(rect);return True
  # Crown follows the top of the actual stock block. Test separately for top mask
  # (can be clipped mid-storey). Segment only on source bay division.
  num=math.ceil(f['wide']/3.5)
  for c in range(num):
   l=f['wide']*c/num+.08;t=f['high']-.045;u=f['wide']*(c+1)/num-.08
   for ht in [.64,.44,.27,.18]:
    if place('04-stepped-crown',[l,t-ht,u,t],.40,'roof rim below existing top'):break
  # Strong broad bands at alternating two-storey joints. Use longest clear runs,
  # split at aperture/pipe/hood keepouts. No full-width fake ledge crosses holes.
  levels=sorted(set(round(b['y']+b['high'],4) for b in f['bays'] if b['y']>2.5 and b['high']>2.8 and b['row']%2==1))
  for y in levels:
   if y>f['high']-.8:continue
   low=y-.245;top=y-.055
   # clip x intervals conservatively for all real and nominal masks at this height
   intervals=[[.12,f['wide']-.12]]
   for a in near+far+accepted:
    if a[3]+.046<=low or a[1]-.046>=top:continue
    aa=a[0]-.06;bb=a[2]+.06;new=[]
    for l,u in intervals:
     if bb<=l or aa>=u:new.append([l,u]);continue
     if l<aa:new.append([l,aa])
     if u>bb:new.append([bb,u])
    intervals=new
   for l,u in intervals:
    if u-l<1.0:continue
    if place('01-belt-ledge',[l,low,u,top],.31,'existing 2-storey ledger') :continue
    # Long ledges can be locally obstructed by neighbor geometry: retain actual
    # shorter source-height modules rather than guessing full span.
    n=math.ceil((u-l)/2.8)
    for j in range(n):
     x=l+j*(u-l)/n+.045;X=l+(j+1)*(u-l)/n-.045
     if X-x>.75:place('01-belt-ledge',[x,low,X,top],.31,'existing ledger span after neighbor guard')
  # Corner cold-joint stiffeners on both real returns. Try maximum uninterrupted
  # two-storey segments, preserving actual attached pipes, entry and every aperture.
  for l,u in [(.11,.50),(f['wide']-.50,f['wide']-.11)]:
   intervals=[[3.15,f['high']-.60]]
   for a in near+far+accepted:
    if a[2]+.05<=l or a[0]-.05>=u:continue
    aa=a[1]-.06;bb=a[3]+.06;new=[]
    for b,t in intervals:
     if bb<=b or aa>=t:new.append([b,t]);continue
     if b<aa:new.append([b,aa])
     if t>bb:new.append([bb,t])
    intervals=new
   for b,t in intervals:
    if t-b<1.25:continue
    n=math.ceil((t-b)/6.1)
    for j in range(n):
     p=b+j*(t-b)/n+.04;q=b+(j+1)*(t-b)/n-.04
     if q-p>=1.15:place('02-braced-corner',[l,p,u,q],.31,'angled corner return stiffener')
  # Blank existing masonry field: fluted panel gives a broad visible dark mass
  # instead of inventing more apertures.
  for b in f['cutBays']:
   if b['fill']['is']!='wall' or b['y']<2.7 or b['high']<1.0:continue
   for p in [.17,.23,.32]:
    l=b['x']+b['wide']*p;u=b['x']+b['wide']*(1-p);y=b['y']+b['high']*.22;t=b['y']+b['high']*.78
    if place('03-solid-service-panel',[l,y,u,t],.29,'closed source bay, not window',[b['col'],b['row']]):break
  # Broad over-window cap only where a true original hole and stock dice both
  # actually leave clearance; carries no glass/light/false window.
  for b in f['cutBays']:
   h=b.get('hole')
   if not h or b.get('walk') or b['fill']['is']!='window' or b['y']<3 or h['wide']<1.4 or b['row']%2==1:continue
   l=b['x']+h['x']-.07;u=l+h['wide']+.14; y=b['y']+h['y']+h['high']+.075
   for dy in [0,.13,.22]:
    if place('05-drip-hood',[l,y+dy,u,y+dy+.17],.42,'existing upper-window rainshed',[b['col'],b['row']]):break
counts=collections.Counter(p['id'] for p in fits)
print('counts',counts,'attempts',attempt,'stats',stats,'rejects',rejected)
assert set(counts)==set(D),counts
summary={'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'targetPieces':[h['piece'] for h in d['targets']],'targetRows':[h['rows'][0]['row'] for h in d['targets']],'fitFamilies':D,'attempts':dict(attempt),'rejections':dict(rejected),'counts':dict(counts),'stats':dict(stats),'candidatePlacements':len(fits),'sourceCuts':d['cuts'],'sourceApproaches':d['approaches'],'maxDepthM':max(p['depth'] for p in fits),'scope':'Stock source shell preserved. Extra far visuals only, no installed runtime or collision. Strict CPU worker and nominal mask keepouts; no GPU derivative or masking claim.'}
(out/'candidate-mounts.json.gz').write_bytes(gzip.compress(json.dumps({'summary':summary,'fits':fits},separators=(',',':')).encode()))
(out/'fit-receipt.json').write_text(json.dumps(summary,indent=2)+'\n')
