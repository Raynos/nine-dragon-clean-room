from pathlib import Path
import numpy as np, math, random,json,os
from fixture_common import Mesh, mat, Mats
P=Path(__file__).resolve().parent.parent;OUT=P/'models';OUT.mkdir(exist_ok=True)
# Generic historically plausible home furniture; independently authored geometry/material textures.
for name,base,kind,rough,metal in [
 ('teak',(0.40,.29,.20),'wood',.74,0),('weathered_plank',(.48,.37,.25),'wood',.79,0),('dark_wood',(.25,.15,.085),'wood',.67,0),
 ('bamboo_mat',(.60,.51,.34),'burlap',.84,0),('mat_border',(.43,.32,.20),'burlap',.83,0),('linen_cream',(.76,.72,.60),'rice',.91,0),
 ('quilt_indigo',(.18,.29,.40),'rice',.89,0),('quilt_edge',(.10,.19,.28),'rice',.87,0),('quilt_patch',(.36,.48,.47),'rice',.91,0),('quilt_stitch',(.14,.23,.32),'rice',.89,0),
 ('wardrobe_canvas',(.49,.65,.59),'burlap',.86,0),('wardrobe_hem',(.30,.43,.37),'burlap',.83,0),('wardrobe_inner',(.24,.26,.20),'rice',.88,0),
 ('green_iron',(.26,.34,.29),'enamel',.56,.40),('aged_metal',(.41,.44,.42),'metal',.49,.71),('dark_iron',(.15,.17,.16),'metal',.57,.66),('brass_aged',(.55,.37,.17),'metal',.49,.64),
 ('tile_ivory',(.77,.71,.59),'ceramic',.53,0),('tile_celadon',(.41,.54,.45),'ceramic',.51,0),('grout_aged',(.37,.33,.26),'paper',.92,0),
 ('kiln_clay',(.56,.29,.15),'ceramic',.73,0),('fire_clay_dark',(.33,.17,.095),'ceramic',.82,0),('stone_base',(.46,.39,.30),'paper',.88,0),
 ('stove_enamel',(.18,.34,.28),'enamel',.54,.24),('wok_seasoned',(.17,.17,.14),'metal',.47,.66),('paper_case',(.43,.33,.20),'paper',.92,0),
 ('heat_ash',(.27,.23,.19),'paper',.94,0),('ceramic_lid',(.57,.50,.34),'ceramic',.5,0)
]:mat(name,base,kind,rough,metal)
def box(s,m,lo,hi,b=.006):s.box(m,lo,hi,b)
def rod(s,m,a,b,r=.012,n=10):s.rod(m,a,b,r,n)
def loop(s,m,pts,r=.006,n=8):
 for a,b in zip(pts,pts[1:]): rod(s,m,a,b,r,n)
def sqring(x,z,rx,rz,y,power=4,n=48):
 pts=[]
 for i in range(n):
  a=math.tau*i/n
  pts.append(np.array([x+rx*math.copysign(abs(math.cos(a))**(2/power),math.cos(a)),y,z+rz*math.copysign(abs(math.sin(a))**(2/power),math.sin(a))]))
 return np.array(pts)
def cushion(s,m,x,z,rx,rz,base,h,power=4,n=48):
 rings=[sqring(x,z,rx*k,rz*k,base+h*y,power,n)for y,k in [(0,.88),(.13,.98),(.38,1),(.72,.96),(.94,.78),(1,.48)]]
 for a,b in zip(rings,rings[1:]):
  for j in range(n): 
   k=(j+1)%n; c=(a[j]+a[k]+b[j]+b[k])/4; s.quad(m,a[j],a[k],b[k],b[j],(c-np.array([x,base+h*.5,z])))
 s.triangulate_ring(m,rings[0],(0,-1,0));s.triangulate_ring(m,rings[-1],(0,1,0))
def closed_cloth(s,m,fn,nu,nv,offset=(0,-.005,0),normal=(0,1,0),edge=None):
 A=np.array([[fn(i/nu,j/nv)for j in range(nv+1)]for i in range(nu+1)]);B=A+np.array(offset)
 for i in range(nu):
  for j in range(nv):
   a,b,c,d=A[i,j],A[i+1,j],A[i+1,j+1],A[i,j+1];s.quad(m,a,b,c,d,normal)
   a,b,c,d=B[i,j],B[i+1,j],B[i+1,j+1],B[i,j+1];s.quad(m,a,b,c,d,-np.asarray(normal))
 for which in [0,1]:
  n=nv if which==0 else nu
  for last in [False,True]:
   pairs=[((nu if last else 0,j) if which==0 else (j,nv if last else 0))for j in range(n+1)]
   for a,b in zip(pairs,pairs[1:]):s.quad(edge or m,A[a],A[b],B[b],B[a])
def quilt(s,x0,x1,z0,z1,y,drop,seed):
 # Folded domestic cover rises over a tucked mattress and falls around existing edge.
 def fn(u,v):
  x=x0+(x1-x0)*u;z=z0+(z1-z0)*v
  fall=drop*(max(0,abs(2*v-1)-.76)/.24)**1.65
  folds=(math.sin(u*18+v*5)+.55*math.sin(u*39-v*12))*.006
  w=math.sin(math.pi*u)*math.sin(math.pi*v)
  return (x,y-fall+folds+w*.017,z)
 # Quilt panels share exact continuous geometry; narrow recessed joins baked into the actual height
 # rather than overlapping stitches that can spark at a distance.
 def shape(u,v):
  x,h,z=fn(u,v); seamx=abs(u*6-round(u*6));seamz=abs(v*5-round(v*5))
  h-=.003*(math.exp(-(seamx/.045)**2)+math.exp(-(seamz/.045)**2))
  return x,h,z
 closed_cloth(s,'quilt_indigo',shape,48,35,(0,-.0045,0),edge='quilt_edge')
 
def iron_bed():
 s=Mesh(); x=.916; z=.560
 # Proper tubular steel frames, arched corners and upright spindle ends, not oversized furniture.
 for sign in [-1,1]:
  top=.876 if sign<0 else .555; xx=x*sign
  pts=[(xx,.017,-z),(xx,top-.075,-z),(xx,top-.025,-z+.015),(xx,top,-z+.065),(xx,top,z-.065),(xx,top-.025,z-.015),(xx,top-.075,z),(xx,.017,z)]
  loop(s,'green_iron',pts,.016,12)
  rod(s,'green_iron',(xx,.28,-z),(xx,.28,z),.014,12)
  for i in range(1,8):
   zz=-z+i*(2*z/8);rod(s,'green_iron',(xx,.29,zz),(xx,top-.008,zz),.0075,9)
  for zz in [-z,z]:
   s.lathe('dark_iron',xx,zz,[(0,.019),(.028,.019),(.033,.015)],12)
 for zz in [-z,z]:
  box(s,'green_iron',[-x,.258,zz-.012],[x,.313,zz+.012],.005)
  for xx in [-.83,.83]:s.lathe('aged_metal',xx,zz,[(.275,.018),(.305,.018)],10)
 for i in range(9):
  xx=-.81+i*.2025;box(s,'dark_wood',[xx-.022,.292,-.54],[xx+.022,.319,.54],.004)
 cushion(s,'linen_cream',0,0,.872,.538,.315,.122,5)
 cushion(s,'linen_cream',-.61,0,.202,.345,.435,.066,4)
 quilt(s,-.32,.853,-.602,.602,.463,.117,42)
 box(s,'paper_case',[.18,.002,-.20],[.61,.162,.20],.009);box(s,'paper_case',[.17,.147,-.21],[.62,.172,.21],.005)
 return s
def plank_bed():
 s=Mesh()
 for xx in [-.64,.64]:
  box(s,'teak',[xx-.04,.30,-.54],[xx+.04,.381,.54],.009)
  for zz in [-.49,.49]:
   rod(s,'teak',[xx-.12,.021,zz],[xx,.337,zz*.92],.024,9)
   rod(s,'teak',[xx+.12,.021,zz],[xx,.337,zz*.92],.024,9)
   rod(s,'dark_wood',[xx-.092,.14,zz],[xx+.092,.14,zz],.013,8)
   for side in [-1,1]:box(s,'teak',[xx+side*.12-.018,0,zz-.021],[xx+side*.12+.018,.025,zz+.021],.003)
 for i in range(6):
  za=-.59+i*.196;box(s,'weathered_plank',[-.928,.369,za+.004],[.928,.407,za+.191],.009)
 # Rolled straw sleeping mat and low traditional hard-roll pillow.
 box(s,'mat_border',[-.69,.408,-.50],[.76,.422,.50],.004)
 box(s,'bamboo_mat',[-.68,.419,-.49],[.75,.431,.49],.004)
 for j in range(5):
  z=-.46+j*.225;rod(s,'mat_border',[-.66,.431,z],[.74,.431,z],.001,5)
 # rounded woven pillow, low enough for original sleeping surface.
 cushion(s,'bamboo_mat',-.71,0,.174,.278,.425,.071,3,32)
 # worn narrow folded blanket retaining low bed profile.
 def fn(u,v):return(.12+.71*u+.013*math.sin(v*7)*math.sin(math.pi*u),.454+.014*math.sin(u*16+v*6)+.009*math.sin(u*31-v*5)+.010*math.sin(math.pi*u)*math.sin(math.pi*v),(-.414+.828*v)*(1+.032*math.sin(u*8)))
 closed_cloth(s,'quilt_indigo',fn,28,26,(0,-.005,0),edge='quilt_edge')
 return s
def cloth_wardrobe():
 s=Mesh(); x=.48;z=.254
 for a in [-1,1]:
  for b in [-1,1]:
   rod(s,'aged_metal',(a*x,.015,b*z),(a*x,1.86,b*z),.011,12)
   s.lathe('dark_iron',a*x,b*z,[(0,.016),(.027,.016),(.03,.011)],10)
 for y in [.09,1.83]:
  for a in [-1,1]:
   rod(s,'aged_metal',(-x,y,a*z),(x,y,a*z),.011,10);rod(s,'aged_metal',(a*x,y,-z),(a*x,y,z),.011,10)
 # Canvas is slightly uneven, tensioned on the tubular frame; closed front zipper and stitched hems.
 def panel(axis,sign):
  W=.970 if axis=='z' else .508;D=.257 if axis=='z' else .484
  def fn(u,v):
   w=(u-.5)*W; y=.067+v*1.776
   wave=.006*math.sin(u*27+v*4)+.004*math.sin(u*51-v*3)-.014*math.sin(math.pi*v)
   d=sign*(D+wave)
   return (w,y,d) if axis=='z' else (d,y,w)
  norm=(0,0,sign)if axis=='z' else(sign,0,0);off=tuple(-.003*a for a in norm)
  closed_cloth(s,'wardrobe_canvas',fn,32 if axis=='z' else 20,34,off,norm,edge='wardrobe_hem')
  for v in [.015,.99]:
   loop(s,'wardrobe_hem',[np.asarray(fn(i/32,v))+np.asarray(norm)*.001 for i in range(33)],.004,6)
  if axis=='z' and sign==1:
   for u in [.008,.992,.488,.512]:
    loop(s,'wardrobe_hem',[np.asarray(fn(u,i/34))+np.asarray(norm)*.001 for i in range(35)],.003,6)
   # Brass zipper track and worn pull remain within original actual footprint.
   pts=[(0,.13+i*(1.58/40),.266+math.sin(i*.2)*.002)for i in range(41)];loop(s,'brass_aged',pts,.003,6)
   rod(s,'brass_aged',(-.002,1.28,.270),(.021,1.252,.270),.004,8)
 for axis in ['z','x']:
  for sign in [-1,1]:panel(axis,sign)
 def cap(u,v):return((u-.5)*.974,1.877-.034*math.sin(math.pi*u)*math.sin(math.pi*v),(.5-v)*.526)
 closed_cloth(s,'wardrobe_canvas',cap,26,20,(0,-.004,0),edge='wardrobe_hem')
 return s
def tiled_stove():
 s=Mesh(); w=.597; d=.273
 # Masonry tiled stand, inset usable storage openings, enamel two-ring gas burner.
 box(s,'grout_aged',[-w,0,-d],[w,.789,d-.021],.008)
 # Tile joints are actual narrow grout channels; each tile is clipped around access apertures.
 panelRects=[(-.385,.075,.115,.575),(.143,.465,.082,.604)]
 for y in np.arange(.024,.788,.128):
  y1=min(.790,y+.124)
  for i in range(9):
   x=-w+.004+i*(2*w-.008)/9; x1=x+(2*w-.008)/9-.0035
   pieces=[(x,x1,y,y1)]
   for xa,xb,ya,yb in panelRects:
    new=[]
    for a,b,c,d0 in pieces:
     ix0=max(a,xa);ix1=min(b,xb);iy0=max(c,ya);iy1=min(d0,yb)
     if ix1<=ix0 or iy1<=iy0:new.append((a,b,c,d0));continue
     if ix0-a>.003:new.append((a,ix0-.001,c,d0))
     if b-ix1>.003:new.append((ix1+.001,b,c,d0))
     if iy0-c>.003:new.append((ix0,ix1,c,iy0-.001))
     if d0-iy1>.003:new.append((ix0,ix1,iy1+.001,d0))
    pieces=new
   for a,b,c,d0 in pieces:
    if b-a>.003 and d0-c>.003:box(s,'tile_ivory',[a,c,d-.015],[b,d0,d-.001],.002)
  for sign in [-1,1]:
   for i in range(4):
    zz=-d+.009+i*(2*d-.014)/4;dz=(2*d-.014)/4
    box(s,'tile_ivory',[sign*w-.006 if sign>0 else -w,y,zz],[sign*w if sign>0 else -w+.006,y1,zz+dz-.004],.002)
 for i in range(8):
  x=-w+i*(2*w)/8;box(s,'tile_ivory',[x,.792,-d],[x+(2*w)/8-.004,.805,d],.003)
 box(s,'dark_iron',[-.383,.117,d-.019],[.073,.573,d-.013],.002)
 for y in [.116,.563]:box(s,'aged_metal',[-.383,y,d-.012],[.074,y+.010,d-.001],.002)
 for x in [-.383,.063]:box(s,'aged_metal',[x,.116,d-.012],[x+.010,.573,d-.001],.002)
 for j in range(5):box(s,'dark_iron',[-.36,.185+j*.068,d-.009],[.05,.196+j*.068,d-.004],.002)
 box(s,'dark_wood',[.146,.085,d-.017],[.462,.601,d-.003],.006)
 for x in [.157,.442]:box(s,'teak',[x,.10,d-.003],[x+.012,.587,d+.0001],.002)
 for y in [.103,.575]:box(s,'teak',[.157,y,d-.003],[.454,y+.013,d+.0001],.002)
 rod(s,'brass_aged',[.304,.318,d+.002],[.304,.365,d+.002],.003,7)
 box(s,'stove_enamel',[-.50,.803,-.18],[.31,.865,.183],.013)
 for xx in [-.335,.08]:
  s.lathe('dark_iron',xx,0,[(.865,.105),(.878,.108),(.883,.086),(.881,.058),(.87,.056),(.867,.10)],24)
  s.lathe('aged_metal',xx,0,[(.867,.067),(.885,.067),(.886,.047),(.869,.04)],20)
  for k in range(4):
   a=math.tau*k/4+.39;s0=(xx+math.cos(a)*.068,.879,math.sin(a)*.068);s1=(xx+math.cos(a)*.125,.899,math.sin(a)*.125);rod(s,'dark_iron',s0,s1,.009,9)
  for k in range(10):
   a=math.tau*k/10;s.lathe('dark_iron',xx+math.cos(a)*.081,math.sin(a)*.081,[(.881,.003),(.886,.003)],8)
 for xx in [-.29,.08]:rod(s,'dark_iron',(xx,.835,.182),(xx,.835,.205),.017,12)
 # Original size of modest storage tin, no extra collision extent.
 s.lathe('ceramic_lid',.443,-.061,[(.805,.067),(.81,.069),(.894,.069),(.899,.066)],24)
 return s
def clay_stove():
 s=Mesh(); w=.597;d=.273
 box(s,'stone_base',[-w,0,-d],[w,.42,d-.017],.01)
 # uneven fired masonry course and soot-darkened twin charcoal braziers.
 for i in range(8):
  xx=-w+.005+i*(2*w-.010)/8;W=(2*w-.010)/8
  for j in range(3):
   y=.018+j*.131;box(s,'kiln_clay',[xx,y,d-.016],[xx+W-.006,y+.125,d-.002],.005)
 for xx in [-.305,.305]:
  s.lathe('kiln_clay',xx,0,[(.421,.151),(.44,.189),(.48,.209),(.645,.210),(.69,.229),(.715,.228),(.718,.181),(.698,.174),(.50,.145),(.44,.148)],32,.012,8)
  box(s,'fire_clay_dark',[xx-.068,.467,.192],[xx+.068,.565,.219],.009)
  box(s,'dark_iron',[xx-.052,.481,.218],[xx+.052,.552,.222],.002)
 # Seasoned wok, with true concave interior, on left; dark lidded clay pot on right.
 s.lathe('wok_seasoned',-.305,0,[(.705,.042),(.724,.107),(.753,.158),(.804,.209),(.865,.237),(.873,.237),(.871,.227),(.816,.196),(.767,.141),(.728,.052),(.715,.041)],40,.008,4)
 for e in [-1,1]:
  pts=[(-.305+e*.213,.848,-.035),(-.305+e*.262,.86,-.035),(-.305+e*.270,.88,0),(-.305+e*.262,.86,.035),(-.305+e*.213,.848,.035)];loop(s,'dark_iron',pts,.008,10)
 s.lathe('wok_seasoned',.305,0,[(.72,.11),(.733,.145),(.85,.146),(.872,.133)],30,.014,9)
 s.lathe('ceramic_lid',.305,0,[(.87,.137),(.878,.137),(.889,.102),(.895,.036),(.898,.020)],30)
 # Small retained fuel pile in original gap (same broad original fixture footprint).
 for k in range(6):
  y=.428+(k//3)*.028;z=-.07+(k%3)*.066
  rod(s,'weathered_plank',(-.145,y,z),(.145,y+.01,z+.018),.012,6)
 return s
def remove_spatial_duplicates(s):
 # Eliminate exact coincident cap triangles at independent connected tubing/cladding joints.
 # Preserve singular outward faces; exact opposite paired caps are internal contact surfaces.
 groups={}
 for matname,part in s.parts.items():
  pos=np.asarray(part[0],dtype='f4').reshape(-1,3,3)
  for i,t in enumerate(pos):
   key=tuple(sorted(tuple(np.round(v.astype(float)*1e6).astype('int64')) for v in t))
   n=np.cross(t[1]-t[0],t[2]-t[0]);n/=np.linalg.norm(n)
   groups.setdefault(key,[]).append((matname,i,n))
 drop={}
 for q in groups.values():
  if len(q)==1:continue
  if len(q)==2 and np.dot(q[0][2],q[1][2])<-.999:
   remove=q
  else:
   remove=q[1:]
  for matname,i,_ in remove:drop.setdefault(matname,set()).add(i)
 for matname,ids in drop.items():
  p=s.parts[matname];keep=[j for j in range(len(p[0])//3)if j not in ids]
  s.parts[matname]=[[a[i*3+k]for i in keep for k in range(3)]for a in p]
 return sum(len(x)for x in drop.values())
spec=[('tile-stove','period-tiled-two-ring-stove.glb',tiled_stove),('clay-stove','traditional-clay-twin-brazier-wok.glb',clay_stove),('iron-bed','painted-tubular-iron-domestic-bed.glb',iron_bed),('plank-bed','low-timber-plank-woven-sleeping-bed.glb',plank_bed),('cloth-wardrobe','canvas-zippered-pipe-wardrobe.glb',cloth_wardrobe)]
results=[]
only=set(filter(None,os.getenv('RESIDENTIAL_REBUILD','').split(',')))
if only and (OUT/'generic-model-manifest.json').exists():
 results=[r for r in json.loads((OUT/'generic-model-manifest.json').read_text())['models'] if r['designFamily'] not in only]
for fam,name,fn in spec:
 if only and fam not in only:continue
 s=fn()
 scale=np.array([1.,1.,.99] if fam=='tile-stove' else [.989,1.,.99] if fam=='cloth-wardrobe' else [1.,1.,1.])
 if np.any(scale!=1):
  for arr in s.parts.values():
   arr[0]=(np.array(arr[0])*scale).tolist()
   normal=np.array(arr[1])/scale;normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-9);arr[1]=normal.tolist()
 removed=remove_spatial_duplicates(s)
 a=s.export(OUT/name,name[:-4]);a['designFamily']=fam;a['exactCoincidentTrianglesRemoved']=removed;results.append(a);print(json.dumps(a),flush=True)
(OUT/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five independent complete generic period residential furniture model designs (local Y up, metres). Source-independent original materials and geometry. Actual source fit, camera proof and integration are separate; not shipped gameplay.','models':results},indent=2)+'\n')
