"""Three independent generic static civil architecture families in freely chosen local dimensions.
No source geometry or location, no collision, installation or dynamic flood implementation."""
from pathlib import Path
import importlib.util, math, json, numpy as np, hashlib
D=Path(__file__).resolve().parent
prior=D/'geometry_material_base.py'
sp=importlib.util.spec_from_file_location('geometry_material_base', prior);g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g);g.OUT=D/'models';g.OUT.mkdir(exist_ok=True)
beam=g.beam; footing=g.footing
# Independent palettes, true physically embedded maps.
for recipe in [
 ('refuge_brick',[.43,.29,.21],'brick',.94,0),('refuge_brick_dark',[.30,.24,.19],'brick',.95,0),
 ('refuge_stone',[.61,.57,.46],'limestone',.9,0),('refuge_wet_base',[.31,.37,.31],'wet',.71,0),
 ('refuge_old_mortar',[.34,.32,.27],'shotcrete',.91,0),('refuge_silt',[.39,.40,.35],'basalt',.87,0),
 ('refuge_green_iron',[.26,.40,.35],'iron',.67,.31),('refuge_rust_iron',[.45,.25,.16],'iron',.7,.38),
 ('refuge_copper',[.39,.44,.31],'iron',.62,.42),('refuge_glazed',[.45,.56,.43],'glazed_tile',.56,0),
 ('refuge_bronze',[.62,.41,.24],'iron',.56,.46),('refuge_blackened',[.27,.29,.29],'iron',.73,.30),
 ('refuge_cream_cast',[.65,.60,.47],'shotcrete',.89,0),('refuge_ochre',[.56,.47,.36],'limestone',.9,0),
 ('refuge_tread',[.48,.475,.43],'limestone',.94,0),('refuge_slate',[.39,.415,.39],'basalt',.93,0),
]:g.material(*recipe)

# Larger authored material maps for old individual bricks and uneven wet shale.
# Seam-safe periodic material, varied damaged mortar/edge bevels, richer macro coloring.
_old_build=g.build_material
def rich(name,base,kind,rough=.88,metal=0):
 if name not in {'refuge_brick','refuge_brick_dark','refuge_slate','refuge_silt','refuge_tread'}:return _old_build(name,base,kind,rough,metal)
 restore=g.N;g.N=256;N=g.N
 seed=sum((i+7)*ord(c) for i,c in enumerate(name));rng=np.random.default_rng(seed)
 a=g.periodic_noise(5,6,seed);b=g.periodic_noise(18,23,seed+1);f=g.periodic_noise(77,83,seed+2);r=g.periodic_noise(29,4,seed+3)
 u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N)
 if 'brick' in name:
  row=np.floor(10*v).astype(int);vx=5*u+.5*(row%2);col=np.floor(vx).astype(int)%5
  fx=vx%1;fy=(10*v)%1
  offX=(b-.5)*.045+(f-.5)*.02;offY=(b-.5)*.05+(f-.5)*.025
  jx=np.minimum(fx+offX,1-(fx+offX));jy=np.minimum(fy+offY,1-(fy+offY));gap=np.minimum(jx,jy)
  face=g.smooth(np.clip((gap-.031)/.065,0,1));brickTone=rng.uniform(.72,1.18,(10,5))[row,col];grain=.88+.15*(a-.5)+.16*(b-.5)+.12*(f-.5)
  # Varied burnt/buff masonry with damp soot, thin uneven mineral joints.
  soot=g.smooth(np.clip((r*.62+a*.38-.54)/.35,0,1))
  pigment=np.clip(brickTone*grain*(1-.22*soot),.50,1.15)
  rgb=np.asarray(base)[None,None,:]*pigment[...,None]
  rgb*=1+g.smooth(np.clip((a-.45)/.45,0,1))[...,None]*np.array([-.11,.05,-.03])
  mortar=np.array([.31,.27,.22])[None,None,:]*(.88+.22*b[...,None]+.08*f[...,None]);rgb=mortar*(1-face[...,None])+rgb*face[...,None]
  h=.21*face+.064*(a-.5)+.046*(b-.5)+.026*(f-.5);ao=np.clip(.78+.17*face+.06*b,.70,1)
 else:
  grain=.85+.18*(a-.5)+.21*(b-.5)+.11*(f-.5)
  chips,edge=g.cellular(11,9,seed+4);fiss=np.exp(-(edge/.095)**2)
  # irregular nonregular mineral tonal bedding, not square colored slabs.
  layer=.5+.5*np.sin(2*np.pi*(3*v+.21*np.sin(u*2*np.pi)))
  weather=g.smooth(np.clip((a-.30)/.58,0,1))
  pigment=np.clip(grain+.10*(layer-.5)-.08*fiss,.62,1.12);rgb=np.asarray(base)[None,None,:]*pigment[...,None]*(1+weather[...,None]*np.array([-.06,.035,.005]))
  h=.11*(a-.5)+.09*(b-.5)+.043*(f-.5)-.035*fiss+.027*(layer-.5);ao=np.clip(.92+.14*(b-.5)-.09*fiss,.71,1)
 rgb=g.seam_regularize(rgb,width=4);h=g.seam_regularize(h,width=4)
 dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.5;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.5
 norm=np.stack([-dx*13,-dy*13,np.ones_like(dx)],axis=-1);norm=g.seam_regularize(norm,width=4);norm/=np.linalg.norm(norm,axis=-1,keepdims=True);norm=norm*.5+.5
 orm=g.seam_regularize(np.stack([ao,np.clip(rough+.14*(b-.5)+.08*(f-.5),.08,1),np.full_like(ao,metal)],axis=-1),width=4)
 g.MAT[name]={'base':g.png(rgb),'normal':g.png(norm),'orm':g.png(orm)}
 def seam(q):return [float(np.abs(q[:,0]-q[:,-1]).mean()),float(np.abs(q[0]-q[-1]).mean())]
 g.QA[name]={'baseRepeatSeamMean':seam(rgb),'normalRepeatSeamMean':seam(norm),'ormRepeatSeamMean':seam(orm),'size':[256,256]}
 g.N=restore
g.build_material=rich
# Continuous source-independent local world-scale vertex modulation; stair grade is relative to stair floor,
# never discrete sawtooth painted tiles. UV axis reoriented so brick beds always run horizontal.
class Mesh(g.Mesh):
 stair=False
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  p=np.asarray([a,b,c],float);x,y,z=p.T;nn=np.cross(p[1]-p[0],p[2]-p[0]);axis=int(np.argmax(np.abs(nn)))
  if uv is None and 'brick' in m:
   u=p[:,2] if axis==0 else p[:,0];v=p[:,1] if axis in (0,2) else p[:,2];uv=np.stack([u*.64,v*.94],axis=1)
  if vc is None:
   yy=y-np.clip(27*.255-z*(.255/.31),0,27*.255) if self.stair else y
   damp=np.exp(-np.maximum(0,yy)/1.05);flow=(.5+.5*np.cos(.79*z+.53*x+.089*yy))*(.5+.5*np.sin(.26*z-.57*x+.3*yy));cloud=(.5+.5*np.sin(.28*z+.15*x+.08*yy))*(.5+.5*np.cos(.23*z-.31*x+.13*yy));alk=.5+.5*np.sin(.23*x+.41*z-.33*yy)
   if 'brick' in m or 'cream_cast' in m or 'ochre' in m:
    vc=np.stack([.98-.16*damp-.17*flow-.11*cloud-.04*alk,.98-.09*damp-.13*flow-.08*cloud-.03*alk,.96-.18*damp-.17*flow-.09*cloud-.04*alk],1)
   elif any(q in m for q in ('tread','stone','slate','silt','wet_base')):
    vc=np.stack([.98-.17*cloud-.16*flow-.04*damp,.99-.13*cloud-.12*flow-.04*damp,.98-.16*cloud-.13*flow-.04*damp],1)
   elif any(q in m for q in ('iron','bronze','copper','blackened')):
    vc=np.stack([.99-.13*cloud-.08*flow,.99-.18*cloud-.10*flow,.97-.22*cloud-.13*flow],1)
  return super().tri(m,a,b,c,guide,uv,scale,vn,vc)

def box(m,ma,x0,x1,y0,y1,z0,z1):m.box(ma,[x0,y0,z0],[x1,y1,z1])
def chamfer(m,ma,x0,x1,y0,y1,z0,z1,c=.03):
 # Eight corner plans and bevels at top/bottom; rigid closed stone.
 assert min(x1-x0,z1-z0,y1-y0)>2*c
 def ring(y,d):
  a,b=x0+d,x1-d;p,q=z0+d,z1-d;s=c
  return np.array([[a+s,y,p],[b-s,y,p],[b,y,p+s],[b,y,q-s],[b-s,y,q],[a+s,y,q],[a,y,q-s],[a,y,p+s]])
 rs=[ring(y0,c*.6),ring(y0+c,0),ring(y1-c,0),ring(y1,c*.7)]
 for j in range(3):
  A,B=rs[j],rs[j+1]
  for k in range(8):
   n=(k+1)%8;w=(A[k]+A[n]+B[k]+B[n])/4;guide=w-np.array([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2]);m.quad(ma,A[k],A[n],B[n],B[k],guide)
 for A,normal in [(rs[0],[0,-1,0]),(rs[-1],[0,1,0])]:
  for k in range(8):m.tri(ma,A.mean(0),A[k],A[(k+1)%8],normal)
def floor_tiles(m,x0,x1,z0,z1,y,stepx=1.05,stepz=1.14,colors=('refuge_tread','refuge_stone','refuge_ochre'),th=.065):
 nx=max(1,int(round((x1-x0)/stepx)));nz=max(1,int(round((z1-z0)/stepz))); dx=(x1-x0)/nx;dz=(z1-z0)/nz
 # Independent solid substrate under all seams; tiles rest above it and do not overlap.
 box(m,'refuge_old_mortar',x0,x1,y-th-.12,y-th-.001,z0,z1)
 for ix in range(nx):
  for iz in range(nz):
   ma=colors[(ix*5+iz*11+(ix*iz)//5)%len(colors)]
   box(m,ma,x0+dx*ix+.006,x0+dx*(ix+1)-.006,y-th,y,z0+dz*iz+.006,z0+dz*(iz+1)-.006)
def wall_x(m,x0,x1,z0,z1,y0,y1,foot=.6):
 # Lower tidal mark separate continuous damp mineral course, above warm brick and cap.
 q=min(y1,y0+foot);box(m,'refuge_wet_base',x0,x1,y0,q,z0,z1)
 if y1>q:box(m,'refuge_brick',x0,x1,q,y1,z0,z1)
def wall_z(m,z0,z1,x0,x1,y0,y1,foot=.6):
 q=min(y1,y0+foot);box(m,'refuge_wet_base',x0,x1,y0,q,z0,z1)
 if y1>q:box(m,'refuge_brick',x0,x1,q,y1,z0,z1)

def framed_portal_x(m,side,c,zhalf,y0,y1,x):
 # Wide solid cut frame and true open interior passage; no decorative fake hole.
 a,b=c-zhalf,c+zhalf
 if side<0:lo,hi=x-.18,x+.12
 else:lo,hi=x-.12,x+.18
 for z in [a-.13,b+.13]:
  chamfer(m,'refuge_stone',lo,hi,y0,y1,z-.13,z+.13,.025)
 chamfer(m,'refuge_cream_cast',lo-.015,hi+.015,y1,y1+.23,a-.26,b+.26,.027)

def overflow():
 m=Mesh();w=2.08;L=22.8;h=4.18;th=.42;ylo=-.48
 # True long longitudinal overflow lane, low channel, adjacent dry raised refuge bays.
 floor_tiles(m,-w,w,0,L,.10,1.04,1.14,('refuge_slate','refuge_slate','refuge_silt','refuge_slate','refuge_silt'))
 for side in [-1,1]:
  x0,x1=(-w-th,-w) if side<0 else (w,w+th)
  ns=[(5.5,8.60),(17.2,20.3)] if side<0 else [(11.2,14.3)]
  cursor=0
  for z0,z1 in ns:
   wall_x(m,x0,x1,cursor,z0,-.37,h)
   wall_x(m,x0,x1,z0,z1,3.28,h,foot=.08)
   # Open niche 1.55m deep inside retaining wall, broad enough for a real refuge.
   outer=-4.06 if side<0 else 4.06
   a,b=(outer,-w-.002) if side<0 else (w+.002,outer)
   floor_tiles(m,a,b,z0+.01,z1-.01,.72,.88,1.04,('refuge_tread','refuge_tread','refuge_stone'))
   wall_x(m,outer-.36 if side<0 else outer,outer if side<0 else outer+.36,z0,z1,-.36,3.28)
   wall_z(m,z0-.30,z0,a,b,-.36,3.28);wall_z(m,z1,z1+.3,a,b,-.36,3.28)
   box(m,'refuge_brick_dark',a,b,3.28,3.68,z0-.3,z1+.3)
   for q in range(3):
    # Step tops .30,.51,.72 from existing low lane to niche. Each discrete step lies only in its assigned band.
    inward=.34*q;xA=w-.92+inward if side>0 else -w+.92-inward;xB=xA+.30 if side>0 else xA-.30
    lo,hi=sorted((xA,xB));chamfer(m,'refuge_stone',lo,hi,.10,.29+.21*q,z0+.15,z1-.15,.022)
   framed_portal_x(m,side,(z0+z1)/2,(z1-z0)/2,.73,3.03,side*w)
   # Low glazed damp plinth strips around the niche; openings intentionally remain empty.
   bx=outer+(.06 if side<0 else -.06)
   for k in range(6):
    za=z0+.07+(z1-z0-.14)*k/6;zb=z0+.07+(z1-z0-.14)*(k+1)/6-.012
    box(m,'refuge_glazed',bx-.04,bx+.04,.75,1.30,za,zb)
   cursor=z1
  wall_x(m,x0,x1,cursor,L,-.37,h)
  # Static overhead condensate-line on bright rust brackets. Kept above navigation volume.
  px=side*(w-.18)
  m.rod('refuge_green_iron',[px,3.67,.14],[px,3.67,L-.14],.10,12)
  for z in np.arange(1.15,L,2.55):
   zz=float(z);m.rod('refuge_rust_iron',[px,3.67,zz-.055],[px,3.67,zz+.055],.141,12)
   box(m,'refuge_rust_iron',min(px,side*(w-.015)),max(px,side*(w-.015)),3.64,3.69,zz-.04,zz+.04)
 # High structural ribs and complete roof. Actual lane remains open at both ends.
 box(m,'refuge_brick_dark',-w-th,w+th,h,h+.42,0,L)
 for z in np.arange(1.4,L-.4,3.25):
  z=float(z);box(m,'refuge_stone',-w,w,h-.32,h,z-.18,z+.18)
  for side in [-1,1]:
   spans=[(5.5,8.60),(17.2,20.3)] if side<0 else [(11.2,14.3)]
   if any(a-.22<z<b+.22 for a,b in spans):continue
   x0,x1=sorted((side*w,side*(w-.31)));box(m,'refuge_ochre',x0,x1,.10,h-.32,z-.18,z+.18)
 # Raised entry sill with slab stripes, cast end lintels visually distinct.
 floor_tiles(m,-w,w,-1.85,-1.08,.58,1.02,.55,('refuge_tread','refuge_ochre'))
 for j in range(2):chamfer(m,'refuge_stone',-w,w,.10,.29+.24*j,-.04-.51*(j+1),-.06-.51*j,.028)
 return m

def motor(m,x,z):
 # Static pump casing, foundation, horizontal cylinder, capped flanges, bonnet and return line.
 chamfer(m,'refuge_cream_cast',x-.74,x+.74,.02,.28,z-.95,z+.95,.06)
 chamfer(m,'refuge_ochre',x-.60,x+.60,.28,.65,z-.78,z+.78,.055)
 # squared volute housing with a segmented cylindrical service face.
 m.rod('refuge_green_iron',[x,1.20,z-.6],[x,1.20,z+.6],.66,18)
 m.rod('refuge_blackened',[x,1.20,z-.71],[x,1.20,z-.62],.72,18)
 m.rod('refuge_bronze',[x,1.20,z-.78],[x,1.20,z-.72],.41,16)
 m.rod('refuge_rust_iron',[x,1.20,z+.62],[x,1.20,z+.76],.54,16)
 # Rear motor housing and cooling ribs, distinct coaxial cast pieces rather than empty featureless drum.
 m.rod('refuge_blackened',[x,1.20,z+.77],[x,1.20,z+1.35],.43,16)
 for zz in np.linspace(z+.82,z+1.29,6):
  m.rod('refuge_green_iron',[x,1.20,float(zz)-.023],[x,1.20,float(zz)+.023],.475,16)
 m.rod('refuge_bronze',[x,1.20,z+1.35],[x,1.20,z+1.40],.26,14)
 chamfer(m,'refuge_rust_iron',x-.41,x+.41,.29,.77,z+.59,z+1.13,.045)

 for i in range(10):
  a=2*math.pi*i/10;X=x+.57*math.cos(a);Y=1.2+.57*math.sin(a)
  m.rod('refuge_bronze',[X,Y,z-.74],[X,Y,z-.79],.045,6)
 # distinct heavy rising return pipe hugging wall; seats to upper branch.
 s=1 if x>0 else -1
 m.rod('refuge_green_iron',[x,1.82,z],[x,4.55,z],.23,12)
 for y in [2.20,3.92]:m.rod('refuge_rust_iron',[x,y-.08,z],[x,y+.08,z],.305,14)
 m.rod('refuge_green_iron',[x,4.55,z],[x+s*1.23,4.55,z],.23,12)
 return m

def pressure_hall():
 m=Mesh();W=9.2;L=19.0;h=6.5;th=.55
 floor_tiles(m,-W,W,0,L,.04,1.34,1.26,('refuge_slate','refuge_slate','refuge_silt','refuge_slate','refuge_silt'))
 # Four independent raised refuge islands entirely separated by the low arena floor.
 for x in [-4.35,4.35]:
  for z in [6.2,12.5]:
   chamfer(m,'refuge_wet_base',x-1.66,x+1.66,.04,.27,z-1.78,z+1.78,.06)
   chamfer(m,'refuge_cream_cast',x-1.36,x+1.36,.27,.464,z-1.47,z+1.47,.045)
   # tile individual cap pieces separated by joints.
   floor_tiles(m,x-1.25,x+1.25,z-1.33,z+1.33,.65,1.3,1.3,('refuge_tread','refuge_stone','refuge_tread'))
 # Wide operating dais front and independent entry rise.
 for z,y,w in [(1.25,.22,10.4),(.9,.46,9.2)]:
  chamfer(m,'refuge_cream_cast',-w/2,w/2,.04 if y==.22 else .22,y,0,z,.035)
 floor_tiles(m,-4.2,4.2,0,.72,.65,1.05,.72,('refuge_tread','refuge_tread','refuge_stone'))
 floor_tiles(m,-1.86,1.86,L-2.3,L,.62,1.24,1.15,('refuge_tread','refuge_tread','refuge_stone'))
 # Four immobile pump stations side walls; front face of pumps accessible beyond each foot.
 for x in [-7.7,7.7]:
  for z in [6.80,13.9]:motor(m,x,z)
 # Full enclosing shell with two separate true portals.
 for side in [-1,1]:
  x0,x1=(-W-th,-W) if side<0 else (W,W+th)
  if side<0:
   wall_x(m,x0,x1,0,2.10,-.38,h);wall_x(m,x0,x1,2.1,4.50,3.16,h,.1);wall_x(m,x0,x1,4.5,L,-.38,h)
   framed_portal_x(m,-1,3.3,1.2,.06,3.03,-W)
  else:wall_x(m,x0,x1,0,L,-.38,h)
  # Tall plane piers and upper cross heads; no midfloor support in open arena.
  for z in ([1.58,5.0,9.6,14.4,17.7] if side<0 else [2.0,5.0,9.6,14.4,17.7]):
   xa,xb=sorted((side*(W-.35),side*W));chamfer(m,'refuge_cream_cast',xa,xb,.04,h-.36,z-.24,z+.24,.035)
   xa,xb=sorted((side*(W-.51),side*W));chamfer(m,'refuge_ochre',xa,xb,h-.36,h,z-.33,z+.33,.038)
  m.rod('refuge_green_iron',[side*(W-.27),4.55,.3],[side*(W-.27),4.55,L-.3],.22,14)
  for z in np.arange(1.2,L-.4,2.9):m.rod('refuge_rust_iron',[side*(W-.27),4.55,float(z)-.08],[side*(W-.27),4.55,float(z)+.08],.30,14)
 wall_z(m,-th,0,-W,W,-.38,h)
 for a,b in [(-W,-1.28),(1.28,W)]:wall_z(m,L,L+th,a,b,-.38,h)
 wall_z(m,L,L+th,-1.28,1.28,3.43,h,.08)
 for x in [-1.41,1.41]:chamfer(m,'refuge_stone',x-.13,x+.13,.62,3.4,L-.16,L+.16,.026)
 # Static dark-overhead bearing beams and complete roof held well clear.
 box(m,'refuge_brick_dark',-W-th,W+th,h,h+.45,0,L)
 for z in [2.1,6.5,11.2,15.9,18.0]:
  box(m,'refuge_rust_iron',-W,W,h-.53,h-.28,z-.099,z+.099)
  box(m,'refuge_blackened',-W,W,h-.59,h-.53,z-.20,z+.20)
  box(m,'refuge_rust_iron',-W,W,h-.28,h-.19,z-.20,z+.20)
  for x in np.arange(-W+.65,W-.4,1.13):
   for q in [-.13,.13]:m.rod('refuge_bronze',[float(x),h-.59,z+q],[float(x),h-.625,z+q],.033,6)
 # High front mains on opposite ends of dais; large decorative handwheel fixed visual only.
 for x in [-4.65,4.65]:
  m.rod('refuge_copper',[x,0.48,.53],[x,5.92,.53],.36,16)
  for y in [1.02,3.37,5.55]:m.rod('refuge_rust_iron',[x,y-.105,.53],[x,y+.105,.53],.48,16)
  m.rod('refuge_green_iron',[x,5.92,.53],[x,5.92,0],.36,16)
 wheelcenter=np.array([0,2.11,.60]);r=1.08
 chamfer(m,'refuge_blackened',-.38,.38,1.63,2.59,.01,.11,.045)
 chamfer(m,'refuge_bronze',-.26,.26,1.80,2.41,.11,.16,.022)
 m.rod('refuge_blackened',[0,2.11,.03],[0,2.11,.80],.16,12)
 m.rod('refuge_bronze',[0,2.11,.75],[0,2.11,.87],.28,16)
 for k in range(24):
  a=2*math.pi*k/24;b=2*math.pi*(k+1)/24;A=wheelcenter+[r*math.cos(a),r*math.sin(a),.20];B=wheelcenter+[r*math.cos(b),r*math.sin(b),.20]
  # Adjacent end caps tangent / tiny intentional gap avoids coplanar duplicate triangles.
  m.rod('refuge_rust_iron',A*.9999+B*.0001,A*.0001+B*.9999,.058,8)
 for k in range(6):
  a=2*math.pi*k/6;A=wheelcenter+[.28*math.cos(a),.28*math.sin(a),.18];B=wheelcenter+[.94*math.cos(a),.94*math.sin(a),.18];m.rod('refuge_bronze',A,B,.047,8)
 return m

def stair_tunnel():
 m=Mesh();m.stair=True;w=1.14;n=27;run=.31;rise=.255;L=n*run;top=n*rise
 # Closed individual core segments below each tread; no overlaps in walking height.
 for i in range(n):
  z0=i*run;z1=(i+1)*run;y=top-i*rise
  box(m,'refuge_brick_dark',-w,w,-.42,y-.10,z0+.008,z1-.008)
  for k,(a,b) in enumerate([(-w,-.005),(.005,w)]):
   chamfer(m,'refuge_tread' if (i+k)%4 else 'refuge_stone',a,b,y-.10,y,z0+.005,z1-.005,.017)
  # Discrete contrasting stair noses in the existing solid tread front surface, no raised lip.
  box(m,'refuge_ochre',-w+.04,w-.04,y-.14,y-.105,z1-.014,z1-.004)
 # Top and bottom landings, independent source-neutral geometry.
 floor_tiles(m,-w,w,-1.24,0,top,1.12,.62,('refuge_tread','refuge_stone'))
 floor_tiles(m,-w,w,L,L+1.28,0,1.12,.64,('refuge_tread','refuge_stone'))
 # Continuous side walls follow stair pitch, layered damp stone and brick courses.
 for side in [-1,1]:
  x0,x1=(-w-.40,-w) if side<0 else (w,w+.4)
  g.sloped_box(m,'refuge_wet_base',x0,x1,0,.001,0,0,1) if False else None
  # Closed planar sloping retaining courses share exact course boundaries; no jagged per-step wall layers.
  def layer(ma,lo,hi):
   A=np.array([[x0,top+lo,0],[x1,top+lo,0],[x1,lo,L],[x0,lo,L]])
   B=A.copy();B[:,1]+=hi-lo;m.ring(ma,A,B,A.mean(0),B.mean(0))
  layer('refuge_wet_base',-.40,.68);layer('refuge_brick',.68,3.16)
  # A continuous narrow glazed damp-wall skirting, dark muted green instead of scattered bright checker plates.
  xa,xb=sorted([side*(w-.033),side*(w-.006)])
  A=np.array([[xa,top+.54,0],[xb,top+.54,0],[xb,.54,L],[xa,.54,L]]);B=A.copy();B[:,1]+=.12;m.ring('refuge_glazed',A,B,A.mean(0),B.mean(0))
  # Side approach wall return and tall entrance end.
  box(m,'refuge_brick',x0,x1,top-.35,top+3.2,-1.24,0)
  box(m,'refuge_brick',x0,x1,-.35,3.2,L,L+1.28)
  px=side*(w-.15)
  m.rod('refuge_green_iron',[px,top+.92,.10],[px,1.14,L-.1],.057,10)
  for i in [1,6,11,16,21,26]:
   yy=top-i*rise;zz=(i+.5)*run;m.rod('refuge_bronze',[px,yy+.89,zz],[side*(w-.005),yy+.89,zz],.035,8)
 # Complete roof is a closed continuous sloped slab between true portal thresholds.
 # Define direct z-sloped closed parallelepiped avoiding overlap with step courses.
 def zslope(ma,z0,z1,y0,y1,t):
  A=np.array([[-w-.4,y0,z0],[w+.4,y0,z0],[w+.4,y1,z1],[-w-.4,y1,z1]])
  B=A.copy();B[:,1]+=t;m.ring(ma,A,B,A.mean(0),B.mean(0))
 # Roof underside y advances continuously; highest stair top margin >=3.12m.
 zslope('refuge_brick_dark',0,L,top+3.22,3.22,.34)
 box(m,'refuge_brick_dark',-w-.4,w+.4,top+3.22,top+3.56,-1.24,0)
 box(m,'refuge_brick_dark',-w-.4,w+.4,3.22,3.56,L,L+1.28)
 for y,zz in [(top,-1.24),(0,L+1.28)]:
  for side in [-1,1]:
   a,b=sorted([side*(w-.16),side*(w+.40)]);chamfer(m,'refuge_cream_cast',a,b,y,y+2.82,zz-.18,zz+.18,.035)
  chamfer(m,'refuge_ochre',-w-.38,w+.38,y+2.82,y+3.2,zz-.19,zz+.19,.06)
 return m

spec=[
 ('long-recessed-flood-refuge-overflow-gallery-with-alternating-raised-niches',overflow),
 ('broad-immobile-pressure-hall-with-four-raised-refuges-and-side-pump-banks',pressure_hall),
 ('enclosed-long-descending-mineral-stair-with-sloped-roof-and-continuous-rails',stair_tunnel)]
rows=[f().export(name) for name,f in spec]
public={'scope':'Three original independently authored generic static civil architecture designs in freely chosen local metres. Embedded PBR. No source coordinates, source geometry, collision, activation, water/pressure/door behavior, engineering guarantee, or placement.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles'] for r in rows),'bytes':sum(r['bytes'] for r in rows),'models':rows}
(D/'manifest.json').write_text(json.dumps(public,indent=2)+chr(10));(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+chr(10));print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
