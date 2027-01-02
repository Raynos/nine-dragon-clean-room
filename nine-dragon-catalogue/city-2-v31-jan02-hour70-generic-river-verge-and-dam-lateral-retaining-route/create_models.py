"""Two original generic river-edge and dam-face civil structures in freely chosen metre dimensions.
No source geometry, source placement, collision, water or activation."""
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

for recipe in [
 ('bank_granite',[.54,.51,.43],'limestone',.89,0),('bank_paler_granite',[.58,.54,.44],'limestone',.90,0),
 ('bank_wet_slate',[.43,.46,.40],'wet',.82,0),('bank_earth',[.42,.33,.24],'soil',.93,0),
 ('bank_earth_dark',[.35,.29,.22],'soil',.88,0),('bank_moss',[.29,.40,.23],'moss',.89,0),
 ('bank_cut_rock',[.45,.37,.27],'carved_strata',.94,0),('bank_dark_rock',[.28,.37,.27],'carved_strata',.93,0),
 ('bank_coursed_mineral',[.56,.45,.30],'mineral_fracture',.92,0),('bank_coping',[.63,.57,.45],'limestone',.87,0),
 ('bank_cast_worn',[.56,.48,.34],'rainwall',.91,0),('bank_wood_old',[.46,.34,.235],'wood',.91,0),
 ('bank_wood_gray',[.37,.37,.31],'wood',.92,0),('bank_metal_oxide',[.36,.28,.22],'iron',.78,.30),
 ('bank_green_iron',[.265,.39,.32],'iron',.71,.36),('bank_copper_ring',[.47,.35,.23],'iron',.61,.48),
 ('bank_ceramic_dark',[.31,.39,.34],'glazed_tile',.65,0),('bank_warm_core',[.51,.40,.27],'mineral_fracture',.93,0),('bank_dark_wet_mineral',[.36,.43,.31],'mineral_fracture',.91,0),('bank_rich_oxide',[.54,.35,.21],'mineral_fracture',.93,0),('bank_lamp_ochre',[.74,.51,.23],'ceramic',.58,0)
]:g.material(*recipe)

# Larger authored material maps for old individual bricks and uneven wet shale.
# Seam-safe periodic material, varied damaged mortar/edge bevels, richer macro coloring.
_old_build=g.build_material
def rich(name,base,kind,rough=.88,metal=0):
 if name not in {'refuge_brick','refuge_brick_dark','refuge_slate','refuge_silt','refuge_tread','bank_granite','bank_paler_granite','bank_wet_slate','bank_coursed_mineral','bank_warm_core','bank_dark_wet_mineral','bank_rich_oxide'}:return _old_build(name,base,kind,rough,metal)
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
   elif m.startswith('bank_') and any(q in m for q in ('granite','slate','rock','moss','earth','mineral','coping','cast')):
    salt=.5+.5*np.cos(.52*x+.23*z+.49*y);low=np.exp(-np.maximum(y+4.2,0)/1.1);vc=np.stack([.99-.17*cloud-.15*flow-.08*salt-.16*low,.99-.11*cloud-.09*flow-.045*salt-.07*low,.98-.19*cloud-.18*flow-.07*salt-.20*low],1)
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

def prism(m,ma,corners,y0,y1):
 A=np.array([[x,y0,z]for x,z in corners]);B=np.array([[x,y1,z]for x,z in corners]);m.ring(ma,A,B,A.mean(0),B.mean(0))
def stone_tile(m,ma,quad,y0,y1,bevel=.035):
 # bevel inward around each hand-cut irregular paver top and bottom; individual closed solid.
 P=np.asarray(quad,float);mid=P.mean(0);v=P-mid;v=v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-9);I=P-v*bevel
 rings=[np.c_[I[:,0],np.full(len(P),y0),I[:,1]],np.c_[P[:,0],np.full(len(P),y0+bevel),P[:,1]],np.c_[P[:,0],np.full(len(P),y1-bevel),P[:,1]],np.c_[I[:,0],np.full(len(P),y1),I[:,1]]]
 for j in range(3):
  A,B=rings[j],rings[j+1]
  for k in range(len(P)):
   l=(k+1)%len(P);tip=(A[k]+A[l]+B[k]+B[l])/4
   guide=tip-np.array([mid[0],(y0+y1)/2,mid[1]])
   m.quad(ma,A[k],A[l],B[l],B[k],guide)
 for A,normal in [(rings[0],[0,-1,0]),(rings[-1],[0,1,0])]:
  for k in range(len(P)):m.tri(ma,A.mean(0),A[k],A[(k+1)%len(P)],normal)

def river_verge():
 m=Mesh();rng=np.random.default_rng(772);L=31.6;n=32;zs=np.linspace(0,L,n+1)
 # Long smooth bent river-edge alignment and actual three-row irregular flagstone way.
 def c(z):return 2.9*math.sin(z/31.6*math.pi*.92)-.86*math.sin(z/31.6*2*math.pi)
 def at(z,q):return [c(z)+q,z]
 def quad(z0,z1,q0,q1):return [at(z0,q0),at(z1,q0),at(z1,q1),at(z0,q1)]
 # Continuous rock-backed longitudinal verge, cut as closed adjacent wedge bands.
 # Terraced horizontal cross-section left toward river: no invented water mesh.
 for i,(z0,z1) in enumerate(zip(zs,zs[1:])):
  # broad earth under legitimate missing tiles, coherent top datum
  prism(m,'bank_earth',quad(z0,z1,-2.22,2.42),-.32,.06)
  # original generic cut wall: irregular inset toe and compression crown, integrated under edge
  def section(z):
   x=c(z);a=.16*math.sin(z*.73)+.09*math.sin(z*2.0)
   return np.array([[x-2.09,-.32,z],[x-2.25+a*.20,-1.14,z],[x-2.45+a*.18,-2.12,z],[x-2.77+a*.13,-4.16,z],[x+2.38,-4.16,z],[x+2.38,-.32,z]])
  A,B=section(z0+.003),section(z1-.003);mid=(A.mean(0)+B.mean(0))/2
  # nonconvex side profile filled by triangulated section (shape convex in exterior rock/coping section)
  m.ring('bank_cut_rock',A,B,A.mean(0),B.mean(0))
  # Rear taper edge near timber repairs: lower coherent mineral band, dark wet toe.
  for k in range(3):
   lo=-3.92+k*1.20;hi=lo+1.17;stone_tile(m,'bank_dark_wet_mineral' if k==0 else 'bank_warm_core',quad(z0+.02,z1-.02,2.31,2.49),lo,hi,.026)
  # Four distinct physical horizontal battered block courses under the water edge of the existing way.
  for k in range(4):
   lo=-4.16+k*1.00;hi=lo+.972;zz0=z0+.013;zz1=z1-.013;offset=-3.18+.227*k;vr=.018*math.sin(i*.73+k*.87);n0=offset+vr;n1=n0+.68
   mat=('bank_dark_wet_mineral' if k==0 else 'bank_warm_core' if (i+2*k)%7<2 else 'bank_coursed_mineral' if (i+k)%11 else 'bank_rich_oxide')
   stone_tile(m,mat,quad(zz0,zz1,n0,n1),lo,hi,.027)
  # top weathered compression cap below the actual narrow curb, no blend through the recessed land core.
  stone_tile(m,'bank_cast_worn',quad(z0+.014,z1-.014,-2.48,-1.94),-.18,.038,.024)
  # lower mineral boundary coping: separate stone stones, narrow cast lip.
  stone_tile(m,'bank_coping' if i%4 else 'bank_granite',quad(z0+.018,z1-.014,-2.25,-1.96),-.06,.26,.027)
  # exposed paving, three band lanes with irregular staggered stone block lengths and missing patches.
  for k,(lo,hi) in enumerate([(-1.93,-.66),(-.66,.62),(.62,1.96)]):
   # 11 percent missing flagstones leave the coherent already solid compacted-earth substrate exposed.
   if (i*37+k*19)%17 in (0,1):continue
   za=z0+.025+rng.uniform(.0,.046);zb=z1-.025-rng.uniform(.006,.05);a=lo+.018+rng.uniform(.008,.04);b=hi-.019-rng.uniform(.008,.044)
   small=np.array(quad(za,zb,a,b),float);small[:,0]+=rng.uniform(-.018,.018,4);small[:,1]+=rng.uniform(-.023,.023,4)
   mat=['bank_granite','bank_granite','bank_granite','bank_paler_granite','bank_wet_slate','bank_granite'][(i*13+k*7)%6]
   stone_tile(m,mat,small,.064,.19,.025)
 # Deep restrained buttressed supports anchor the existing retaining route from the water side.
 for z in [3.05,9.62,15.88,22.35,28.4]:
  zz=float(z)
  for k,(lo,hi,w0,w1) in enumerate([(-4.14,-3.07,-3.46,-2.79),(-3.07,-2.07,-3.30,-2.61),(-2.07,-1.07,-3.04,-2.39),(-1.07,-.19,-2.79,-2.18)]):
   stone_tile(m,'bank_warm_core' if k else 'bank_dark_wet_mineral',quad(zz-.34,zz+.34,w0,w1),lo,hi,.036)
 # Long low kerb in first bend; weathered iron rail after the original-style high drop.
 for z in np.arange(13.5,L-.4,1.75):
  p=at(float(z),-2.06);x,zz=p
  stone_tile(m,'bank_cast_worn',[[x-.12,zz-.12],[x+.12,zz-.12],[x+.12,zz+.12],[x-.12,zz+.12]],.25,.42,.02)
  m.rod('bank_green_iron',[x,.42,zz],[x,1.37,zz],.051,8)
 for z0,z1 in zip(np.arange(13.5,L-.4,1.75)[:-1],np.arange(13.5,L-.4,1.75)[1:]):
  for hh in [.79,1.34]:
   a=at(float(z0),-2.06);b=at(float(z1),-2.06);m.rod('bank_green_iron',[a[0],hh,a[1]],[b[0],hh,b[1]],.044,9)
 # Long repaired fences bounding far side of actual path, separate open gaps and buttresses.
 for z0,z1 in [(1.0,6.8),(10.2,13.6),(18.8,25.3),(27.6,30.5)]:
  for z in np.arange(z0,z1,.27):
   z=float(z);a=at(z,2.17);b=at(min(z+.23,z1),2.17)
   if b[1]-a[1]<.065:continue
   prism(m,'bank_wood_gray' if int(z*10)%3 else 'bank_wood_old',[[a[0]-.055,a[1]],[b[0]-.055,b[1]],[b[0]+.055,b[1]],[a[0]+.055,a[1]]],.10,1.67+(.10*math.sin(z*3.1)))
  for z in np.linspace(z0,z1,4):
   xx,zz=at(float(z),2.24);m.rod('bank_wood_old',[xx,.08,zz],[xx,1.82,zz],.088,6)
  for y in [.52,1.36]:
   a=at(z0,2.25);b=at(z1,2.25);beam(m,'bank_wood_gray',[a[0],y,a[1]],[b[0],y,b[1]],.11,.12)
 # Distant-read service lamps; opaque static visual only.
 for z in [4.1,12.7,22.4,29.4]:
  xx,zz=at(z,2.10)
  m.rod('bank_green_iron',[xx,.18,zz],[xx,3.18,zz],.045,10)
  m.rod('bank_green_iron',[xx,3.18,zz],[xx-.46,3.34,zz],.043,10)
  m.rod('bank_metal_oxide',[xx-.46,3.34,zz],[xx-.46,3.17,zz],.038,8)
  m.rod('bank_lamp_ochre',[xx-.46,2.96,zz],[xx-.46,3.17,zz],.115,10)
  m.rod('bank_metal_oxide',[xx-.46,3.14,zz],[xx-.46,3.22,zz],.20,12,r2=.12)
 return m

def dam_stair():
 m=Mesh();x0,x1=-9.0,9.0;top=4.90;toe=-.92
 # Continuous massive district edge retaining core in independent local space;
 # inclined face thickness stepped mineral blocks belt from wet toe to paved deck.
 for i in range(10):
  a=x0+i*1.8;b=x0+(i+1)*1.8
  # upper retaining mass, wide solid pavement behind face.
  box(m,'bank_cut_rock',a+.002,b-.002,toe,top-.186,-3.55,0)
  # Heavy compression masonry at exposed front, subtle battered lower courses.
  for k in range(6):
   lo=toe+.89*k;hi=min(lo+.865,top-.17);ext=.45-.048*k
   # Separate closed stone face blocks, meeting only at designed narrow joints.
   aa=a+.018;bb=b-.018;q=[(aa,-.01),(bb,-.01),(bb,ext+.035*math.sin(i*.7+k)),(aa,ext+.03*math.cos(i*.7-k))]
   stone_tile(m,'bank_dark_wet_mineral' if k==0 else 'bank_warm_core' if (i+k)%4 else 'bank_coursed_mineral',q,lo,hi,.036)
 # Exact continuous upper walking deck (independent geometry), broad granite cap.
 floor_tiles(m,x0,x1,-3.62,.01,top,1.3,.90,('bank_granite','bank_granite','bank_paler_granite'))
 # Broad edge parapet with true top access break at stair head. Not a standalone skyline building.
 for a,b in [(x0,-6.8),(-5.05,x1)]:
  nn=max(1,int(round((b-a)/1.27)))
  for i in range(nn):
   q=a+(b-a)*i/nn;v=a+(b-a)*(i+1)/nn
   chamfer(m,'bank_cast_worn',q+.008,v-.009,top,top+.79,.04,.38,.04)
   chamfer(m,'bank_coping',q+.015,v-.015,top+.79,top+.94,-.01,.43,.035)
 for x in [x0+.22,-6.95,-4.89,x1-.22]:
  chamfer(m,'bank_cast_worn',x-.20,x+.20,top,top+1.04,-.08,.53,.037)
  chamfer(m,'bank_coping',x-.26,x+.26,top+1.04,top+1.20,-.15,.60,.048)
 # Three-band lateral entry landing and separate old stone treads, down along exterior face.
 # Original generic 19 stones, freely chosen dimensions and slope.
 entryA=-6.78;entryB=-5.10;front=2.46;near=.53
 floor_tiles(m,entryA,entryB,.012,front,top,.84,.82,('bank_granite','bank_paler_granite','bank_granite'))
 box(m,'bank_warm_core',entryA,entryB,toe,top-.186,.012,front-.15)
 for k in range(7):
  lo=toe+k*.78;hi=min(lo+.754,top-.186)
  if hi-lo>.070:chamfer(m,'bank_dark_wet_mineral' if k==0 else 'bank_coursed_mineral',entryA+.02,entryB-.02,lo,hi,front-.22,front+.065,.027)
 # Lateral stairs run along x rightwards over deep continuous bearing base.
 run=.46;n=19;landing=.55;rise=(top-landing)/n
 for i in range(n):
  a=entryB+i*run+.006;b=entryB+(i+1)*run-.006;y=top-(i+1)*rise
  # A solid load-bearing wedge step block under each actual visible tread.
  box(m,'bank_warm_core',a,b,toe,y-.12,near,front-.15)
  # Individually cut flat tread stones across two bands, understated cool mineral variation.
  for k,(z0,z1) in enumerate([(near,1.48),(1.48,front)]):
   chamfer(m,'bank_granite' if (i+k)%4 else 'bank_wet_slate',a,b,y-.12,y,z0+.005,z1-.005,.022)
  # Complete course-faced exposed stair support, no raw rippled core breakthrough.
  for kk in range(7):
   lo=toe+kk*.77;hi=min(lo+.743,y-.13)
   if hi-lo>.063:
    mat='bank_dark_wet_mineral' if kk==0 else 'bank_warm_core' if (i+kk*3)%7<2 else 'bank_coursed_mineral';chamfer(m,mat,a+.009,b-.009,lo,hi,front-.22,front+.065,.021)
 xb=entryB+n*run
 floor_tiles(m,xb+.01,xb+2.64,near,front,landing,.88,.91,('bank_wet_slate','bank_granite','bank_granite'))
 box(m,'bank_dark_rock',xb+.01,xb+2.64,toe,landing-.185,near,front)
 # Front wet toe channel, retaining foot; separate material band no synthetic water.
 for i in range(6):
  a=entryB+i*(xb+2.64-entryB)/6;b=entryB+(i+1)*(xb+2.64-entryB)/6
  chamfer(m,'bank_wet_slate',a+.01,b-.01,toe-.15,toe+.14,front,front+.34,.036)
 # Single fixed lower mooring ring and lantern held outside walkway.
 x=xb+2.35;z=near+.15
 m.rod('bank_green_iron',[x,landing,z],[x,landing+2.03,z],.046,9)
 m.rod('bank_green_iron',[x,landing+2.03,z],[x,landing+2.14,z+.43],.041,9)
 m.rod('bank_copper_ring',[x,landing+1.86,z+.43],[x,landing+2.14,z+.43],.104,10)
 m.rod('bank_lamp_ochre',[x,landing+1.60,z+.43],[x,landing+1.86,z+.43],.095,10)
 m.rod('bank_metal_oxide',[x,landing+1.84,z+.43],[x,landing+1.95,z+.43],.17,12,r2=.11)
 c=np.array([xb+1.54,landing-.12,front+.04]);r=.15
 for i in range(16):
  a=i*math.pi/8;b=(i+1)*math.pi/8;A=c+[r*math.cos(a),r*math.sin(a),0];B=c+[r*math.cos(b),r*math.sin(b),0];m.rod('bank_copper_ring',A*.998+B*.002,B*.998+A*.002,.032,7)
 return m

spec=[('long-bent-broken-flagstone-river-verge-and-weathered-battered-edge',river_verge),
      ('massive-dam-face-lateral-mineral-descent-and-open-water-landing',dam_stair)]
rows=[f().export(name)for name,f in spec]
out={'scope':'Two independently authored generic static exterior civil route structures in freely chosen local metres. No source geometry, placement, collision, source water, engineering certification or activation.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows}
(D/'manifest.json').write_text(json.dumps(out,indent=2)+chr(10));(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+chr(10));print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
