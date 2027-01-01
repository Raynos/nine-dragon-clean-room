import collections,gzip,json,math,sys,pathlib
import numpy as np
src,out=map(pathlib.Path,sys.argv[1:3])
d=json.load(gzip.open(src))
D={
 '01-plinth':'Weathered sandstone battered podium field',
 '02-buttress':'Chamfered indigo pilaster field',
 '03-transfer':'Ceramic transfer-storey folded horizontal cladding',
 '04-lattice':'Ivory upper cast concrete panel field',
 '05-cap':'Deep green stepped penthouse crown field',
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
  if o['row']==host['row'] and o['piece']==host['piece'] and o['cell']==host['cell'] and not o.get('was'):continue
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

# Each zone occupies a full architectural register, fragmented strictly at known
# protected apertures and fixtures. Orthogonal partition formed from union mask;
# merging adjacent strips eliminates redundant triangulation.
def difference(rect,obstacles,margin=.04):
 l,b,u,t=rect
 X={l,u}; obs=[]
 for x,y,X1,Y1 in obstacles:
  x=max(l,x-margin); y=max(b,y-margin); X1=min(u,X1+margin); Y1=min(t,Y1+margin)
  if X1-x>1e-7 and Y1-y>1e-7:
   X.update([x,X1]);obs.append((x,y,X1,Y1))
 X=sorted(X); cols=[]
 for x,X1 in zip(X,X[1:]):
  intervals=[[b,t]]
  for p,q,P,Q in obs:
   if P<=x+1e-8 or p>=X1-1e-8:continue
   out=[]
   for r,R in intervals:
    if q>=R or Q<=r:out.append([r,R]);continue
    if q>r:out.append([r,q])
    if Q<R:out.append([Q,R])
   intervals=out
  cols.append((x,X1,intervals))
 active={}; ret=[]
 for x,X1,ivs in cols:
  nxt={}
  for y,Y in ivs:
   key=(round(y,6),round(Y,6))
   if key in active:
    prev=active[key]; nxt[key]=[prev[0],y,X1,Y]
   else:nxt[key]=[x,y,X1,Y]
  ret.extend(v for k,v in active.items() if k not in nxt);active=nxt
 ret+=list(active.values())
 return [q for q in ret if q[2]-q[0]>.105 and q[3]-q[1]>.105]
for host in d['targets']:
 r=host['rows'][0]
 for f in host['fronts']:
  own=r['nominalPaint'][2];assert own==f['seed']
  near=forbidden(f);far=[a['rect'] for a in f['nominalHazards']]
  near+= [[a['left'],a['low'],a['right'],a['high']] for a in f['bands']]
  stats['sourceFronts']+=1;stats['sourceBays']+=len(f['cutBays']);stats['sourceOpenings']+=sum('hole'in b for b in f['cutBays']);stats['sourceClosedViews']+=sum('hole'in b and b['fill']['is'] in ('window','balcony') for b in f['cutBays']);stats['nominalApertures']+=len(f['nominalWindows'])
  stats['sourceCutBandCount']+=len(f['bands'])
  w=f['wide']; h=f['high']; accepted=[]
  for k,low,top,dep in [
    ('01-plinth',3.15,8.95,.16),('02-buttress',8.95,18.05,.21),
    ('03-transfer',18.05,23.05,.18),('04-lattice',23.05,35.10,.13),
    ('05-cap',35.10,h-.045,.26)]:
   B=[.06,low+.015,w-.06,top-.015]
   for rect in difference(B,near+far):
    l,b,u,t=rect; rect=[l+.002,b+.002,u-.002,t-.002];l,b,u,t=rect; attempt[k]+=1
    # stock far form can differ from exact worker: both protected.
    stats['nearComparisons']+=len(near);stats['farComparisons']+=len(far)
    assert not any(overlaps(rect,a,.035) for a in near+far)
    assert not any(overlaps(rect,a,.001) for a in accepted)
    why=hit_neighbor(f,rect,dep,r)
    if why:
     # Window-free material field may use lower dimensional relief where source
     # adjacent solid blocks interfere; never bridge across the neighbor.
     dep0=.035;why=hit_neighbor(f,rect,dep0,r)
     if why:rejected[k+': '+why[0]]+=1;continue
    else:dep0=dep
    fits.append({'id':k,'piece':host['piece'],'activeIndex':host['activeIndex'],'group':host['group'],'row':r['row'],'cell':r['cell'],'sourceCenter':r['center'],'sourceHalf':r['half'],'sourceSeed':own,'front':f['id'],'turn':f['turn'],'faceAt':f['at'],'at':world(f,[l,b,0]),'rect':rect,'w':u-l,'h':t-b,'depth':dep0,'note':'Broad contiguous architectural field partitioned around exact existing apertures; elevation >3.15m above original base','region':B})
    accepted.append(rect);stats['opaqueSqM']+= (u-l)*(t-b)
counts=collections.Counter(p['id'] for p in fits)
assert set(counts)==set(D),counts
summary={'source':d['source'],'releaseSHA256':d['releaseSHA256'],'archiveSHA256':d['archiveSHA256'],'targetPieces':[h['piece'] for h in d['targets']],'targetRows':[h['rows'][0]['row'] for h in d['targets']],'fitFamilies':D,'attempts':dict(attempt),'rejections':dict(rejected),'counts':dict(counts),'stats':dict(stats),'candidatePlacements':len(fits),'sourceCuts':d['cuts'],'sourceApproaches':d['approaches'],'maxDepthM':max(p['depth'] for p in fits),'scope':'Actual far stock shell preserved. Five macro architectural fields clipped to both original near worker and CPU nominal stock aperture masks, plus native sill tests; lower cut level untouched. No live install.'}
(out/'candidate-mounts.json.gz').write_bytes(gzip.compress(json.dumps({'summary':summary,'fits':fits},separators=(',',':')).encode()))
(out/'fit-receipt.json').write_text(json.dumps(summary,indent=2)+'\n')
print(summary)
