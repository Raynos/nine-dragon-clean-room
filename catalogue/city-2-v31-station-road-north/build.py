"""Station Road North: actual stock group2634 architectural models, conservative render-only candidates.
Source slabs, unpainted cores and plinths retain their stock OBB/top planes. Two thin face-local
relief families mount only outside native worker apertures, nominal stock far masks and neighbor OBBs.
No collider mutation; no live renderer claim."""
import collections,copy,gzip,hashlib,json,math,pathlib,struct,sys
from itertools import product
import numpy as np
source,out,register=map(pathlib.Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
d=json.load(gzip.open(source)); rows=d['rows']; groups=[r for r in rows if str(r['group'])=='2634']
DESIGNS={
 '01-slab-drip-fascia':'Full stock slab top; bevelled continuous recessed rain channel edge',
 '02-stair-core-casing':'Original opaque slender stair shell with tapered recessed vertical structural panels',
 '03-plinth-buttress-band':'Heavy existing opaque footing with shallow stepped trapezoidal buttress panels',
 '04-folded-end-pilaster':'Clear existing housing flank strip with folded trapezoidal stiffener, contrasting edge',
 '05-spandrel-cassette':'Large solid chamfered ceramic/masonry cassette on clear opaque housing area'
}
STOCK={r['piece']:r for r in groups}; owned={}; openings=0; faces=0
for f in register.glob('view-addresses-*.json.gz'):
 for cell in json.load(gzip.open(f)):
  for row in cell['rows']:
   for o in row['o']:
    if str(o[0])=='2634' and row['v']:
     owned[str(o[1])]=owned.get(str(o[1]),0)+len(row['v']);openings+=len(row['v']);faces+=1
assert len(owned)==72 and openings==867
# Mesh helper with indexed exact vertices and explicit outward winding.
FACES=[(0,1,2,-1,1,1),(0,-1,2,1,1,1),(1,1,0,1,2,-1),(1,-1,0,1,2,1),(2,1,0,1,1,1),(2,-1,0,-1,1,1)]
def struct_mesh(r,design):
 H=r['half'];v=[];t=[];m=[];weld={}
 def pt(p):
  p=tuple(round(float(x),7) for x in p)
  if p not in weld:weld[p]=len(v);v.append(p)
  return weld[p]
 def poly(p,mat):
  q=[pt(a) for a in p]
  for i in range(1,len(q)-1):t.append((q[0],q[i],q[i+1]));m.append(mat)
 for axis,sign,u,us,k,ks in FACES:
  W,L,E=H[u],H[k],H[axis];rect=[(-W,-L),(W,-L),(W,L),(-W,L)]
  def xyz(p,z):
   a=[0.,0.,0.];a[axis]=sign*(E-z);a[u]=us*p[0];a[k]=ks*p[1];return a
  if axis==1 or (design=='02-stair-core-casing' and axis!=2):poly([xyz(p,0) for p in rect],0);continue
  if design=='01-slab-drip-fascia':
   # Thick full-width lip + deep shadowed bottom reveal. Keep stock footprint and top.
   prof1=[(-.96,-.76),(.96,-.76),(.96,.66),(-.96,.66)]
   prof2=[(-.91,-.54),(.91,-.54),(.91,.46),(-.91,.46)]
   layers=[(rect,0,0),([(a*W,b*L) for a,b in prof1],min(.045,E*.05),1),([(a*W,b*L) for a,b in prof2],min(.14,E*.12),2)]
  elif design=='02-stair-core-casing':
   # Broad taper with high crown and a narrowed toe. Solid structural shell, no fake opening.
   profile=[(-.48,-.83),(.48,-.83),(.82,.75),(-.82,.75)]
   layers=[(rect,0,0),([(a*W,b*L) for a,b in profile],min(.19,E*.15),3)]
  else:
   # Two linked shoulders and a broad stepped sloping base panel; no through opening.
   p1=[(-.88,-.72),(.88,-.72),(.74,.82),(-.74,.82)]
   p2=[(-.72,-.57),(.72,-.57),(.55,.67),(-.55,.67)]
   layers=[(rect,0,0),([(a*W,b*L) for a,b in p1],.055,1),([(a*W,b*L) for a,b in p2],min(.24,E*.15),3)]
  for i in range(len(layers)-1):
   a,z,ma=layers[i];b,Z,mb=layers[i+1]
   for j in range(4):
    k0=(j+1)%4;poly([xyz(a[j],z),xyz(a[k0],z),xyz(b[k0],Z),xyz(b[j],Z)],mb)
  a,z,ma=layers[-1];poly([xyz(q,z) for q in a],ma)
 return v,t,m
def overlay_mesh(design,w,h):
 # All positive local coordinates, maximum depth 80mm. Closed convex faceted relief,
 # with unlike profile geometries for the two source-fit housing details.
 if design=='04-folded-end-pilaster':
  rings=[([(0,0),(w,0),(w,h),(0,h)],.004), ([(w*.22,h*.02),(w*.78,h*.02),(w*.90,h*.97),(w*.10,h*.97)],.079)]
 else:
  rings=[([(w*.10,0),(w*.90,0),(w,h*.15),(w,h*.85),(w*.90,h),(w*.10,h),(0,h*.85),(0,h*.15)],.004),
         ([(w*.14,h*.07),(w*.86,h*.07),(w*.94,h*.19),(w*.94,h*.81),(w*.86,h*.93),(w*.14,h*.93),(w*.06,h*.81),(w*.06,h*.19)],.05),
         ([(w*.21,h*.12),(w*.79,h*.12),(w*.88,h*.25),(w*.88,h*.75),(w*.79,h*.88),(w*.21,h*.88),(w*.12,h*.75),(w*.12,h*.25)],.077)]
 v=[(x,y,z) for p,z in rings for x,y in p];n=len(rings[0][0]);t=[];m=[]
 def poly(ids,mat):
  for i in range(1,len(ids)-1):t.append((ids[0],ids[i],ids[i+1]));m.append(mat)
 poly(list(reversed(range(n))),0)
 for j in range(len(rings)-1):
  for i in range(n):k=(i+1)%n;poly([j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i],1 if j==0 else 2)
 poly(list(range((len(rings)-1)*n,len(rings)*n)),3)
 return v,t,m
def validate(v,t,m,lo,hi,struct=False):
 assert len(t)==len(m) and all(all(lo[k]-2e-6<=p[k]<=hi[k]+2e-6 for k in range(3)) for p in v)
 edges=collections.Counter();directions=collections.Counter();sv=0
 for a,b,c in t:
  assert len({a,b,c})==3 and max(a,b,c)<len(v); A,B,C=np.array(v[a]),np.array(v[b]),np.array(v[c]);cross=np.cross(B-A,C-A);assert cross@cross>1e-14
  sv+=float(A@cross)/6
  for u,w in ((a,b),(b,c),(c,a)):edges[tuple(sorted((u,w)))]+=1;directions[(u,w)]+=1
 assert all(n==2 for n in edges.values()) and all(directions[(a,b)]==directions[(b,a)]==1 for a,b in edges)
 assert sv>0
 if struct:
  assert all(abs(min(p[k] for p in v)-lo[k])<2e-6 and abs(max(p[k] for p in v)-hi[k])<2e-6 for k in range(3))
  top=[q for q in t if all(abs(v[j][1]-hi[1])<2e-6 for j in q)]
  assert len(top)==2 and all(sum(abs(v[j][k])>1e-6 for k in (0,2))==2 for q in top for j in q)
 return sv
# Actual neighbor OBBs, conservative broad phase and all 15 separating axes for tilted rows.
def rotmat(q):
 x,y,z,w=(q[k] for k in ('x','y','z','w'));return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
CA=np.array([r['center'] for r in rows]);HA=np.array([r['half'] for r in rows]);R=np.stack([rotmat(r['rot']) for r in rows]);RAD=np.einsum('nij,nj->ni',np.abs(R),HA)
def world(f,p):
 a=math.radians(f['turn']);c,s=math.cos(a),math.sin(a);x,y,z=p
 return [f['at'][0]+x*c+z*s,f['at'][1]+y,f['at'][2]-x*s+z*c]
def neighbor(f,rect,r):
 x,y,X,Y=rect;h=np.array([(X-x)/2,(Y-y)/2,.0395]);mid=np.array(world(f,[(x+X)/2,(y+Y)/2,.0405]));a=math.radians(f['turn']);c,s=math.cos(a),math.sin(a);T=np.array([[c,0,s],[0,1,0],[-s,0,c]])
 radius=np.abs(T)@h
 for i in np.where(np.all(np.abs(CA-mid)<RAD+radius-.001,axis=1))[0]:
  q=rows[i]
  if q['piece']==r['piece'] and q['row']==r['row'] and q['cell']==r['cell']:continue
  U=R[i];delta=CA[i]-mid
  for axis in [*T.T,*U.T,*[np.cross(v,w) for v in T.T for w in U.T]]:
   norm=np.linalg.norm(axis)
   if norm<1e-8:continue
   axis=axis/norm
   if np.abs(T.T@axis)@h+np.abs(U.T@axis)@HA[i]-abs(delta@axis)<.002:break
  else:return q['row']
 return None
def overlap(a,b,p=.0):return min(a[2],b[2]+p)-max(a[0],b[0]-p)>1e-5 and min(a[3],b[3]+p)-max(a[1],b[1]-p)>1e-5
def forbidden(f):
 q=[]
 for b in f['bays']:
  if b.get('hole'):
   h=b['hole'];x=b['x']+h['x'];y=b['y']+h['y'];X=x+h['wide'];Y=y+h['high'];pad=.10
   if b['fill'].get('kind')=='shutters':pad=max(pad,.18*b['wide']+.05)
   if b['fill']['is']=='balcony':x=b['x']+.02;X=b['x']+b['wide']-.02;y=b['y']-.03
   q.append([x-pad,y-.10,X+pad,Y+.10])
  if b.get('walk') or b['fill']['is'] in ('door','shop'):q.append([b['x'],b['y'],b['x']+b['wide'],b['y']+b['high']])
  for h in b['hung']:
   u=b['x']+b['wide']/2+h['x'];q.append([u-h['wide']/2-.04,b['y']+h['y']-.04,u+h['wide']/2+.04,b['y']+h['y']+h['high']+.04])
 return q
# Structural source rows never touch window-owning stock pieces.
struct=[];over=[];rejected=collections.Counter();counts=collections.Counter();sourceChecks=collections.Counter()
for r in groups:
 if r['piece'] in owned or not r['far'] or r['inside'] or r['hull'] or r['was'] or r['tilt']:continue
 fam={'slab':'01-slab-drip-fascia','shell':'02-stair-core-casing','':'03-plinth-buttress-band'}.get(r['kind'])
 if not fam:continue
 assert r['paint']['as'] in (16,18)
 v,t,m=struct_mesh(r,fam);vol=validate(v,t,m,[-x for x in r['half']],r['half'],True)
 struct.append(dict(design=fam,mode='within-stock-envelope',source=r,vertices=v,indices=t,materials=m,volume=vol,triangles=len(t)));counts[fam]+=1
for h in d['targets']:
 assert len(h['rows'])==1
 r=h['rows'][0]
 for f in h['fronts']:
  if not f['cameraFacing'] or f.get('street') or f.get('before') or f.get('rock') or f['reach']<.09 or f['bands'] or f['bays']!=f['cutBays']:
   rejected['non-facing/route/cut face']+=1;continue
  s=f['stock']
  if s['faceCornerError']>.003 or s['phaseError']>.003 or s['own']!=f['seed']:rejected['stock/archive identity mismatch']+=1;continue
  near=forbidden(f); far=s['hazards'];allhaz=near+far;prev=[]
  # Try long exterior stiffeners at the actual seam (no imaginary window, no new silhouette)
  W,H=f['wide'],f['high'];positions=[(.07,.30),(W-.30,W-.07)]
  # For each seam find free vertical intervals against near + far masks, then take longest
  for x,X in positions:
   spans=[(.08,H-.08)]
   for a,b,c,e in allhaz:
    if min(X,c+.06)<=max(x,a-.06):continue
    new=[]
    for l,u in spans:
     if e+.06<=l or b-.06>=u:new.append((l,u));continue
     if b-.06>l:new.append((l,b-.06))
     if e+.06<u:new.append((e+.06,u))
    spans=new
   if not spans:continue
   y,Y=max(spans,key=lambda q:q[1]-q[0]); 
   if Y-y<1.15:continue
   rect=[x,y,X,Y]
   candidates=[('04-folded-end-pilaster',rect)]
   for fam,rect in candidates:
    sourceChecks['actual archive rectangles']+=len(near);sourceChecks['nominal far rectangles']+=len(far)
    if any(overlap(rect,q,.055) for q in allhaz):rejected['aperture or nominal mask']+=1;continue
    if neighbor(f,rect,r) is not None:rejected['adjacent OBB']+=1;continue
    if any(overlap(rect,p,.015) for p in prev):continue
    x,y,X,Y=rect;vv,t,m=overlay_mesh(fam,X-x,Y-y);validate(vv,t,m,[0,0,0],[X-x,Y-y,.08])
    over.append(dict(design=fam,mode='far-face-only',source=r,front=f['id'],faceAt=f['at'],turn=f['turn'],rect=rect,stockSeed=s['own'],frontSeed=f['seed'],vertices=vv,indices=t,materials=m,triangles=len(t)));counts[fam]+=1;prev.append(rect)
  # Closed stock panel only. Find substantial clear rectangle in native bare bay.
  # Alternate candidates are independent fitting trials, not multiple credited instances.
  candidates=[]
  for b in f['bays']:
   if b.get('hole') or b.get('walk') or b['fill']['is']!='wall':continue
   l,low,Wb,Hb=b['x'],b['y'],b['wide'],b['high']
   for fr in [.82,.68,.51]:
    ww=Wb*fr;hh=Hb*.54;rect=[l+(Wb-ww)/2,low+(Hb-hh)/2,l+(Wb+ww)/2,low+(Hb+hh)/2]
    if ww>=.75 and hh>=.55:candidates.append(rect)
  for rect in sorted(candidates,key=lambda q:-(q[2]-q[0])*(q[3]-q[1])):
   sourceChecks['actual archive rectangles']+=len(near);sourceChecks['nominal far rectangles']+=len(far)
   if any(overlap(rect,q,.06) for q in allhaz):rejected['aperture or nominal mask']+=1;continue
   if any(overlap(rect,p,.025) for p in prev):continue
   if neighbor(f,rect,r) is not None:rejected['adjacent OBB']+=1;continue
   fam='05-spandrel-cassette';x,y,X,Y=rect;vv,t,m=overlay_mesh(fam,X-x,Y-y);validate(vv,t,m,[0,0,0],[X-x,Y-y,.08])
   over.append(dict(design=fam,mode='far-face-only',source=r,front=f['id'],faceAt=f['at'],turn=f['turn'],rect=rect,stockSeed=s['own'],frontSeed=f['seed'],vertices=vv,indices=t,materials=m,triangles=len(t)));counts[fam]+=1;prev.append(rect)
   break
print('initial fit',dict(counts),'reject',dict(rejected),'checks',dict(sourceChecks))
assert set(counts)==set(DESIGNS),counts
obj={'sourceCommit':d['source'],'releaseSHA256':d['releaseSHA256'],'models':DESIGNS,'structural':struct,'overlays':over,'initialRejections':dict(rejected),'sourceChecks':dict(sourceChecks),'sourceOpeningCount':openings,'sourceWindowPieces':len(owned),'sourceWindowFaces':faces,'sourceGroupRows':len(groups)}
(out/'candidate-preflight.json.gz').write_bytes(gzip.compress(json.dumps(obj,separators=(',',':')).encode(),compresslevel=6))
