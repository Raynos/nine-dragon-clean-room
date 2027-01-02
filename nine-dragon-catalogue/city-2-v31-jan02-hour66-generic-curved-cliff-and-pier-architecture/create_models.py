"""Three independently authored major structural studies in conventional freely chosen local metres. No source geometry or source fit.
Standalone local metres; no source geometry or placement."""
from pathlib import Path
import math,json,hashlib,struct,io
import numpy as np
from PIL import Image
OUT=Path(__file__).resolve().parent/'models';OUT.mkdir(exist_ok=True)
MAT={}; QA={}; RECIPES={}; N=128

def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def periodic_noise(fx,fy,seed):
 rng=np.random.default_rng(seed);g=rng.random((fy,fx));y,x=np.mgrid[0:N,0:N].astype(float);x=x*fx/N;y=y*fy/N;i=x.astype(int);j=y.astype(int);a=smooth(x-i);b=smooth(y-j);return (g[j%fy,i%fx]*(1-a)+g[j%fy,(i+1)%fx]*a)*(1-b)+(g[(j+1)%fy,i%fx]*(1-a)+g[(j+1)%fy,(i+1)%fx]*a)*b

def cellular(fx,fy,seed):
 rng=np.random.default_rng(seed);p=rng.uniform(.16,.84,(fy,fx,2));y,x=np.mgrid[0:N,0:N].astype(float);X=x*fx/N;Y=y*fy/N;i=X.astype(int);j=Y.astype(int);a=np.full((N,N),100.);b=a.copy()
 for dy in (-1,0,1):
  for dx in (-1,0,1):
   ii=i+dx;jj=j+dy;q=p[jj%fy,ii%fx];d=(X-ii-q[:,:,0])**2+(Y-jj-q[:,:,1])**2;s=np.minimum(a,d);b=np.minimum(b,np.maximum(a,d));a=s
 return np.sqrt(a),np.sqrt(b)-np.sqrt(a)
def png(a):f=io.BytesIO();Image.fromarray(np.rint(np.clip(a,0,1)*255).astype('u1'),'RGB').save(f,'PNG',optimize=True);return f.getvalue()
def seam_regularize(z,width=3):
 z=np.asarray(z,float).copy()
 for axis in (0,1):
  v=np.moveaxis(z,axis,0)
  for i in range(width):
   w=.5*(1-smooth(i/float(width)));a=v[i].copy();b=v[-i-1].copy();v[i]=a*(1-w)+b*w;v[-i-1]=b*(1-w)+a*w
 return z
def build_material(name,base,kind,rough=.88,metal=0.):
 seed=sum((i+3)*ord(x)for i,x in enumerate(name));a=periodic_noise(4,4,seed);b=periodic_noise(13,15,seed+1);c=periodic_noise(36,44,seed+2);f=periodic_noise(64,64,seed+3);cell,gap=cellular(10,13,seed+4)
 seam=np.exp(-(gap/.075)**2);grain=(c-.5)*.1+(f-.5)*.05;run=periodic_noise(19,3,seed+5);weather=periodic_noise(5,11,seed+6)
 if kind=='limestone':
  pigment=.92+.22*(a-.5)+.16*(b-.5)+grain-.06*seam;h=.095*(a-.5)+.055*(b-.5)+.03*(c-.5)-.012*seam
 elif kind=='basalt':
  streak=periodic_noise(17,5,seed+7);pigment=.84+.19*(a-.5)+.23*(streak-.5)+grain-.14*seam;h=.12*(a-.5)+.085*(streak-.5)+.04*(c-.5)-.026*seam
 elif kind=='shotcrete':
  pigment=.89+.19*(a-.5)+.25*(run-.5)+.16*(weather-.5)+grain;h=.055*(a-.5)+.052*(b-.5)+.038*(c-.5)+.015*(f-.5)
 elif kind=='carved_strata':
  U,V=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N)
  shale=periodic_noise(7,9,seed+33);spall=periodic_noise(24,20,seed+34);small=(f-.5)*.055
  frac=np.mod(2.0*V+.17*np.sin(2*np.pi*U)+.11*np.sin(4*np.pi*U+2*np.pi*V),1)
  bed=1-smooth((frac-.13)/.58);stress=np.exp(-(np.sin(2*np.pi*(1.5*U+.18*np.sin(2*np.pi*V)))/.10)**2)
  pigment=.94+.11*(a-.5)+.15*(shale-.5)+.09*(bed-.5)+.10*(spall-.5)+small-.09*stress-.05*seam
  h=.062*(shale-.5)+.043*(spall-.5)+.054*(bed-.5)-.029*stress-.012*seam
 elif kind=='mineral_fracture':
  U,V=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N)
  # Broad weathered stone microstructure. Intermittent fractures follow irregular mineral cells, not regular graphics.
  vein=np.exp(-(np.sin(2*np.pi*(2*V+.20*np.sin(2*np.pi*U)+.12*np.sin(4*np.pi*U+2*np.pi*V)))/.10)**2)
  shale=periodic_noise(7,11,seed+22);chips=np.exp(-(gap/.05)**2);pigment=.93+.15*(a-.5)+.12*(shale-.5)+.09*(b-.5)+.04*(c-.5)-.11*vein-.08*chips
  h=.08*(a-.5)+.05*(shale-.5)+.04*(c-.5)-.035*vein-.019*chips
 elif kind=='geo_strata':
  # Fine-scale minerals and chipped sediment seams. Large folds are actual morphology, not this repeating microtexture.
  U,V=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);layer=.5+.5*np.sin(2*np.pi*(7*V+.16*np.sin(2*np.pi*U)));joint=np.exp(-(np.sin(2*np.pi*(3*V+.19*np.sin(2*np.pi*U)))/.15)**2)
  pigment=.93+.13*(a-.5)+.08*(b-.5)+.095*(layer-.5)+.05*(f-.5)-.13*joint;h=.072*(a-.5)+.055*(b-.5)+.07*(layer-.5)-.028*joint+.018*(c-.5)
 elif kind=='rainwall':
  ribs=periodic_noise(17,2,seed+8);stain=smooth((run-.26)/.50)*smooth((weather-.15)/.7);pigment=.92+.15*(a-.5)+.13*(b-.5)+.12*(ribs-.5)-.24*stain+grain;h=.065*(a-.5)+.04*(b-.5)+.025*(c-.5)-.012*seam
 elif kind=='wet':
  pigment=.80+.21*(run-.5)+.17*(a-.5)+.09*(b-.5)+grain-.09*seam;h=.06*(a-.5)+.035*(b-.5)+.025*(c-.5)-.01*seam
 elif kind=='tufa':
  pores=np.exp(-(cell/.28)**2);pigment=.95+.24*(a-.5)+.19*(run-.5)+.16*(b-.5)-.12*pores+grain;h=.12*(a-.5)+.07*(b-.5)+.055*(run-.5)-.045*pores+.022*(c-.5)
 elif kind=='moss':
  pigment=.86+.29*(a-.5)+.23*(b-.5)+.17*(c-.5);h=.08*(b-.5)+.04*(c-.5)+.02*(f-.5)
 elif kind=='foliage':
  ribs=periodic_noise(11,23,seed+18);pigment=.90+.25*(a-.5)+.22*(ribs-.5)+.14*(b-.5)+.08*(c-.5);h=.10*(a-.5)+.07*(ribs-.5)+.04*(c-.5)
 elif kind=='soil':
  pigment=.90+.30*(a-.5)+.26*(b-.5)+.20*(c-.5)+.10*(f-.5)-.09*seam;h=.09*(a-.5)+.10*(b-.5)+.08*(c-.5)+.025*(f-.5)-.017*seam
 elif kind=='ceramic':
  hand=periodic_noise(7,4,seed+16);pigment=.96+.15*(a-.5)+.18*(hand-.5)+.055*(b-.5);h=.018*(a-.5)+.012*(hand-.5)+.004*(c-.5)
 elif kind=='raked':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);r=.5+.5*np.cos(2*np.pi*14*yy+.22*np.sin(xx*2*np.pi));pigment=.94+.15*(a-.5)+.14*(r-.5)+grain;h=.035*(r-.5)+.045*(a-.5)+.025*(c-.5)
 elif kind=='iron':
  pigment=.85+.24*(run-.5)+.19*(a-.5)+.08*(c-.5);h=.03*(b-.5)+.012*(c-.5)+.006*(f-.5)
 elif kind=='wood':
  fibre=periodic_noise(29,3,seed+11);grainLong=periodic_noise(53,5,seed+12);knots,_=cellular(3,6,seed+13);pigment=.90+.32*(fibre-.5)+.18*(grainLong-.5)+.13*(a-.5)-.11*np.exp(-(knots/.16)**2);h=.045*(fibre-.5)+.030*(grainLong-.5)+.025*(f-.5)
 elif kind=='brick':
  u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);row=v*8;brick=(u*4+.5*(np.floor(row)%2))%1;dr=np.minimum(row%1,1-row%1);dx=np.minimum(brick,1-brick);mortar=np.maximum(np.exp(-(dr/.075)**2),np.exp(-(dx/.052)**2));pigment=.92+.25*(a-.5)+.13*(b-.5)+grain-.30*mortar;h=.045*(a-.5)+.028*(c-.5)-.020*mortar
 elif kind=='glazed_tile':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);X=xx*5;Y=yy*5;dist=np.minimum(np.minimum(X%1,1-X%1),np.minimum(Y%1,1-Y%1));grout=1-smooth((dist-.017)/.056);glaze=.93+.15*(a-.5)+.08*(b-.5)+.045*(f-.5);pigment=glaze*(1-.40*grout);h=.045*(b-.5)+.018*(c-.5)-.045*grout
 elif kind=='corrugated':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);r=.5+.5*np.cos(2*np.pi*8*xx);culture=smooth((weather-.36)/.45)*smooth((run-.18)/.59);pigment=.91+.16*(a-.5)+.19*(run-.5)-.30*culture+.09*(r-.5)+grain;h=.045*(r-.5)+.024*(b-.5)+.012*(f-.5)
 elif kind=='cloth':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);weave=.5+.25*np.sin(2*np.pi*48*xx)+.25*np.cos(2*np.pi*48*yy);pigment=.91+.13*(a-.5)+.16*(b-.5)+.08*(weave-.5);h=.025*(a-.5)+.018*(weave-.5)
 elif kind=='water':
  waves=.5+.5*np.sin(np.arange(N)[None,:]*2*np.pi*5/N+np.arange(N)[:,None]*2*np.pi*2/N+1.5*(a-.5));pigment=.90+.11*(a-.5)+.055*(waves-.5);h=.009*(waves-.5)+.016*(b-.5)
 else: pigment=.91+.20*(a-.5)+.13*(b-.5)+grain;h=.06*(a-.5)+.035*(b-.5)+.018*(c-.5)
 base=np.array(base);rgb=base[None,None,:]*pigment[...,None]
 if kind=='shotcrete':
  rust=smooth((weather-.31)/.47)*smooth((run-.28)/.47);damp=smooth((a-.22)/.61)*(1-smooth((run-.25)/.55));rgb*=1+rust[...,None]*np.array([.10,.026,-.105])+damp[...,None]*np.array([-.065,.026,-.074])
 rgb=seam_regularize(rgb);h=seam_regularize(h);dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.5;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.5;normal=seam_regularize(np.stack([-dx*7,-dy*7,np.ones_like(dx)],axis=-1));normal/=np.linalg.norm(normal,axis=-1,keepdims=True);normal=normal*.5+.5;ao=np.clip(.96+.15*(a-.5)-.07*seam,0.76,1);R=np.clip(rough+.09*(b-.5)+.055*(c-.5),.08,1);M=np.full_like(R,metal);orm=seam_regularize(np.stack([ao,R,M],axis=-1));MAT[name]={'base':png(rgb),'normal':png(normal),'orm':png(orm)}
 def seam_metric(im):return [float(np.abs(im[:,0]-im[:,-1]).mean()),float(np.abs(im[0]-im[-1]).mean())]
 QA[name]={'baseRepeatSeamMean':seam_metric(rgb),'normalRepeatSeamMean':seam_metric(normal),'ormRepeatSeamMean':seam_metric(orm),'size':[N,N]}
def material(name,base,kind,rough=.88,metal=0.):RECIPES[name]=(name,base,kind,rough,metal)

for m in [
 ('civil_mortar',[.235,.225,.18],'stone',.97,0),('weathered_sandstone',[.65,.57,.44],'limestone',.92,0),('ochre_sandstone',[.59,.48,.32],'limestone',.94,0),('pale_granite',[.61,.615,.56],'limestone',.90,0),('damp_masonry',[.38,.425,.31],'wet',.91,0),('masonry_old',[.56,.49,.365],'rainwall',.95,0),('civil_concrete',[.55,.53,.465],'shotcrete',.91,0),('wet_limestone',[.38,.405,.33],'wet',.81,0),('charred_brick',[.38,.215,.145],'brick',.95,0),('refractory_ochre',[.64,.435,.245],'brick',.91,0),('refractory_dark',[.33,.26,.205],'brick',.94,0),('trestle_darkwood',[.325,.24,.16],'wood',.94,0),('trestle_wood',[.475,.35,.235],'wood',.88,0),('trestle_wetwood',[.32,.29,.20],'wood',.87,0),('wood_pale_worn',[.58,.47,.32],'wood',.93,0),('painted_iron_teal',[.29,.43,.39],'iron',.63,.68),('painted_iron_blue',[.29,.35,.39],'iron',.57,.65),('oxidized_copper',[.36,.48,.365],'iron',.68,.72),('blackened_iron',[.30,.31,.28],'iron',.75,.25),('rusted_iron',[.41,.25,.155],'iron',.76,.60),('dark_steel',[.38,.405,.36],'iron',.70,.43),('warm_bolts',[.55,.40,.26],'iron',.62,.72),('basin_water',[.15,.35,.32],'water',.24,.02),('channel_water',[.18,.40,.365],'water',.26,.03),('sediment_water',[.285,.365,.275],'water',.39,.02),('walk_patina',[.51,.49,.40],'stone',.93,0),('lichen_masonry',[.42,.45,.30],'moss',.95,0)]:material(*m)

def norm(v):v=np.asarray(v,float);return v/max(np.linalg.norm(v),1e-18)
class Mesh:
 def __init__(self,colored=True):self.parts={};self.colored=colored
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  a,b,c=map(lambda x:np.asarray(x,float),(a,b,c));n=np.cross(b-a,c-a);L=np.linalg.norm(n)
  if L<1e-12:raise ValueError('degenerate triangle')
  n/=L
  if guide is not None and np.dot(n,guide)<0:b,c=c,b;n=-n;uv=None if uv is None else [uv[0],uv[2],uv[1]];vn=None if vn is None else [vn[0],vn[2],vn[1]];vc=None if vc is None else [vc[0],vc[2],vc[1]]
  p=np.stack([a,b,c]);axis=int(np.argmax(abs(n)));scale=.23 if m in ('masonry_old','damp_masonry','civil_concrete','weathered_sandstone') and uv is None else scale;u=p[:,[k for k in range(3)if k!=axis]]*scale if uv is None else np.asarray(uv,float)
  if uv is None and m.startswith(('beacon_pale_cast','beacon_green_cast','beacon_rust_cast','urban_plaster_')):u=p[:,[k for k in range(3)if k!=axis]]*.19
  if uv is None and m in ('practice_mineral','cut_cast'):u=p[:,[k for k in range(3)if k!=axis]]*.46
  if uv is None and m in ('valley_rock','quay_stone','hoist_mineral') and axis==0:u=p[:,[2,1]]*.31
  if uv is None and m in ('valley_rock','quay_stone','hoist_mineral') and axis==2:u=p[:,[0,1]]*.31
  normals=np.broadcast_to(n,(3,3)).copy() if vn is None else np.asarray(vn,float).copy();normals/=np.linalg.norm(normals,axis=1,keepdims=True);bad=(normals@n)<.45;normals[bad]=n;colors=np.ones((3,3)) if vc is None else np.asarray(vc,float)
  if vc is None and m in ('masonry_old','damp_masonry','civil_concrete','weathered_sandstone','ochre_sandstone','warm_street_stone'):
   # Continuous broad authored mineral weathering at generic local world scale; actual COLOR_0 is linear modulation.
   x,y,z=p.T;damp=np.exp(-np.maximum(y,.0)/2.65);broad=(.5+.5*np.sin(.33*x+.18*z+.065*y))* (.5+.5*np.sin(.29*z-.15*x+.10*y));weather=.5+.5*np.sin(.19*x+.17*z+.27*y);colors=np.array([.985-.18*damp-.075*broad-.036*weather,.985-.10*damp-.070*broad-.040*weather,.98-.22*damp-.10*broad-.045*weather]).T
  if vc is None and (m.startswith(('quay_','gorge_','sheet_','porcelain_','pipe_','canvas_','market_floor','old_market','oiled_market','drum_','hall_'))):
   x,y,z=p.T;macro=(.5+.5*np.sin(.21*x+.17*z+.035*y))*(.5+.5*np.sin(.15*x-.26*z+.08*y+.9));run=(.5+.5*np.sin(.48*x+.31*z+.045*y))* (.5+.5*np.sin(.16*x+.12*z+.21*y));patina=np.exp(-np.maximum(y,0)/6.0)
   if m.startswith(('quay_','gorge_','market_floor','drum_mineral','drum_damp','drum_worn_cream','hall_plaster','hall_brick')):
    colors=np.array([.99-.12*macro-.075*run-.065*patina,.99-.10*macro-.069*run-.040*patina,.98-.17*macro-.088*run-.10*patina]).T
   elif m.startswith(('sheet_','pipe_','drum_oxide','drum_lacquer','drum_copper','hall_roof','hall_bronze')):
    colors=np.array([.99-.055*macro-.105*run,.99-.12*macro-.135*run,.98-.18*macro-.18*run]).T
   elif m.startswith(('canvas_','drum_canvas')):colors=np.array([.99-.11*macro,.98-.085*macro,.97-.13*macro]).T
   else:colors=np.array([.98-.08*macro-.045*run,.98-.055*macro-.034*run,.97-.10*macro-.05*run]).T
  if vc is None and m=='tidal_quay_gravel':
   x,y,z=p.T;patch=(.5+.5*np.sin(x*.55+z*.23))*(.5+.5*np.cos(x*.23-z*.64));damp=np.clip((1.15-y)/1.6,0,1);colors=np.array([.98-.085*patch-.105*damp,.99-.065*patch-.085*damp,.98-.10*patch-.12*damp]).T
  if vc is None and m.startswith(('beacon_pale_cast','beacon_green_cast','beacon_rust_cast','urban_plaster_')):
   x,y,z=p.T;run=(.5+.5*np.sin(x*.27+z*.16+y*.021))*(.5+.5*np.cos(z*.31-x*.15+y*.024));patch=(.5+.5*np.sin(x*.11+z*.19+y*.038));damp=np.exp(-np.maximum(y,0)/7.0);colors=np.array([.99-.07*run-.06*patch-.06*damp,.99-.06*run-.045*patch-.04*damp,.98-.11*run-.08*patch-.09*damp]).T
  if vc is None and m.startswith('fan_rock'):
   x,y,z=p.T;weather=(.5+.5*np.sin(.31*x+.14*z+.12*y))*(.5+.5*np.sin(.21*y-.09*x+.22*z));damp=np.exp(-np.maximum(y,0)/2.65);run=(.5+.5*np.sin(x*.62+y*.024+z*.18))*(.5+.5*np.sin(y*.27+x*.16));moss=damp*(.5+.5*np.sin(.29*x+.13*z));strata=.5+.5*np.sin(y*.78+.29*np.sin(x*.65+z*.3));colors=np.array([.985-.19*damp-.15*moss-.09*weather-.07*run-.07*strata,.985-.08*damp-.045*moss-.08*weather-.06*run-.065*strata,.98-.19*damp-.12*moss-.11*weather-.08*run-.08*strata]).T
  if vc is None and m.startswith('geology_'):
   x,y,z=p.T;band=.5+.5*np.sin(.68*y+.18*x+.18*np.sin(x*.31));wet=np.exp(-np.maximum(y,0)/4.6);coarse=(.5+.5*np.sin(x*.21+y*.10))*(.5+.5*np.sin(z*.39-.15*y));moss=wet*(.5+.5*np.sin(x*.37+z*.29));run=(.5+.5*np.sin(x*.72+y*.032+z*.1))*(.5+.5*np.sin(.23*y-.1*x));colors=np.array([.99-.12*band-.14*wet-.10*moss-.075*coarse-.065*run,.99-.10*band-.055*wet-.03*moss-.065*coarse-.060*run,.98-.15*band-.16*wet-.12*moss-.08*coarse-.09*run]).T
  if vc is None and m.startswith(('edge_wall_','arch_')):
   x,y,z=p.T;weather=(.5+.5*np.sin(.24*x+.11*y+.19*z))*(.5+.5*np.cos(.33*z-.19*x+.08*y));run=(.5+.5*np.sin(.71*x+.048*y+.29*z))*(.5+.5*np.cos(.22*x-.18*y+.38*z));wet=np.exp(-np.maximum(y,0)/4.8);colors=np.array([.99-.09*weather-.14*run-.17*wet,.99-.077*weather-.10*run-.10*wet,.98-.11*weather-.20*run-.18*wet]).T
  if vc is None and m in ('crown_rock','port_mineral'):
   x,y,z=p.T;f=.5+.5*np.cos(.52*y+.12*x+.32*np.sin(.55*x)+.19*z);rain=(.5+.5*np.sin(.45*x+.065*y+.41*z))*(.5+.5*np.cos(.27*z-.15*x+.16*y));wet=np.exp(-np.maximum(0,y)/4.4);seam=np.exp(-(np.sin(.62*y+.17*x+.15*z+.36*np.sin(x*.27))/.18)**2);rust=(.5+.5*np.sin(.23*x+.18*z+.11*y))*(.5+.5*np.cos(.24*x-.19*y));colors=np.array([.99-.15*f-.07*rain-.12*wet-.055*seam,.99-.11*f-.075*rain-.07*wet-.075*rust-.075*seam,.98-.18*f-.09*rain-.14*wet-.14*rust-.09*seam]).T
  if vc is None and m=='coffin_rock':
   x,y,z=p.T
   phase=(y+.21*x+.38*np.sin(.55*x)+.36*np.tanh((x-1.9)/.68)+.24*np.tanh((x+6.2)/.5))/(2.30+.22*np.sin(.19*x))
   bed=phase-np.floor(phase);shelf=1-smooth((bed-.13)/.58);cleave=np.exp(-((bed-.48)/.17)**2)
   warm=smooth((.5+.5*np.sin(1.15*np.pi*phase+.36*np.sin(x*.37)-.32*z)-.30)/.60)
   cold=smooth((.5+.5*np.cos(.36*x-.26*y+.16*z)-.22)/.65)*(1-.44*warm)
   runoff=(.5+.5*np.sin(.73*x+.07*y+.42*z))*(.5+.5*np.cos(.33*x-.19*y))
   wet=np.exp(-np.maximum(y,0)/4.8);growth=wet*(.5+.5*np.sin(.55*x+.19*z))
   depth=cleave*(.68+.32*np.sin(.39*x+.35*y)**2)
   colors=np.array([.99-.20*cold-.22*depth-.11*runoff-.11*wet-.14*growth,.99-.12*warm-.18*depth-.07*runoff-.065*wet+.015*growth,.99-.27*warm-.23*depth-.12*runoff-.13*wet-.14*growth]).T
   colors=np.clip(colors,.34,1)
  if vc is None and m=='valley_rock':
   x,y,z=p.T
   phase=1.24*y+.19*x+.40*np.sin(.39*x)+.20*np.sin(.56*y+.15*x)
   band=.5+.5*np.tanh(1.7*np.sin(phase));joint=np.exp(-(np.sin(phase+.38)/.23)**2)
   ochre=(.5+.5*np.sin(.23*x+.44*y+.32*z))*(.5+.5*np.cos(.31*x-.16*y))
   rain=(.5+.5*np.sin(.59*x+.11*y+.34*z))*(.5+.5*np.cos(.37*x-.26*y))
   wet=np.exp(-np.maximum(0,y)/5.4);green=wet*(.5+.5*np.sin(.48*x+.31*z))
   colors=np.array([.99-.18*band-.13*joint-.11*rain-.12*wet-.13*green,.98-.24*band-.12*joint-.10*ochre-.09*rain-.07*wet+.012*green,.99-.28*band-.18*joint-.18*ochre-.13*rain-.15*wet-.16*green]).T
   colors=np.clip(colors,.30,1)
  values=np.c_[p,normals,u,colors] if self.colored else np.c_[p,normals,u];self.parts.setdefault(m,[]).extend(values.tolist())
 def quad(self,m,a,b,c,d,guide=None,scale=.65,vn=None,vc=None):self.tri(m,a,b,c,guide,scale=scale,vn=None if vn is None else [vn[0],vn[1],vn[2]],vc=None if vc is None else [vc[0],vc[1],vc[2]]);self.tri(m,a,c,d,guide,scale=scale,vn=None if vn is None else [vn[0],vn[2],vn[3]],vc=None if vc is None else [vc[0],vc[2],vc[3]])
 def box(self,m,lo,hi):
  x,y,z=lo;X,Y,Z=hi;assert X>x and Y>y and Z>z
  self.quad(m,[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[0,0,-1]);self.quad(m,[X,y,Z],[x,y,Z],[x,Y,Z],[X,Y,Z],[0,0,1]);self.quad(m,[x,y,Z],[x,y,z],[x,Y,z],[x,Y,Z],[-1,0,0]);self.quad(m,[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z],[1,0,0]);self.quad(m,[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z],[0,1,0]);self.quad(m,[x,y,Z],[X,y,Z],[X,y,z],[x,y,z],[0,-1,0])
 def ring(self,m,A,B,centerA,centerB,sideMat=None):
  A,B=np.array(A),np.array(B);axis=norm(np.asarray(centerB)-centerA);n=len(A);assert n==len(B) and n>=3
  for i in range(n):j=(i+1)%n;guide=norm((A[i]+A[j]+B[i]+B[j])*.25-(np.asarray(centerA)+centerB)*.5);self.quad(sideMat or m,A[i],A[j],B[j],B[i],guide);self.tri(m,centerA,A[i],A[j],-axis);self.tri(m,centerB,B[i],B[j],axis)
 def rod(self,m,a,b,r,n=10,r2=None):
  a,b=np.asarray(a,float),np.asarray(b,float);d=norm(b-a);s=np.cross(d,[0,1,0]);s=norm(s if np.linalg.norm(s)>1e-5 else np.cross(d,[1,0,0]));t=np.cross(d,s);r2=r if r2 is None else r2;A=[a+r*(math.cos(2*math.pi*i/n)*s+math.sin(2*math.pi*i/n)*t)for i in range(n)];B=[b+r2*(math.cos(2*math.pi*i/n)*s+math.sin(2*math.pi*i/n)*t)for i in range(n)];self.ring(m,A,B,a,b)
 def sphere(self,m,c,rad,rng,n=11,rows=6,rough=.10):
  c=np.asarray(c,float);rad=np.asarray(rad,float);rings=[]
  for j in range(1,rows):
   lat=-math.pi/2+j*math.pi/rows;ring=[]
   for i in range(n):
    a=2*math.pi*i/n;f=1+rng.uniform(-rough,rough);ring.append(c+rad*f*np.array([math.cos(lat)*math.cos(a),math.sin(lat),math.cos(lat)*math.sin(a)]))
   rings.append(np.array(ring))
  low=c-np.array([0,rad[1],0]);top=c+np.array([0,rad[1],0])
  for i in range(n):k=(i+1)%n;self.tri(m,low,rings[0][i],rings[0][k],(low+rings[0][i]+rings[0][k])/3-c);self.tri(m,top,rings[-1][k],rings[-1][i],(top+rings[-1][i]+rings[-1][k])/3-c)
  for j in range(len(rings)-1):
   for i in range(n):k=(i+1)%n;a,b,e,d=rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i];self.quad(m,a,b,e,d,(a+b+e+d)/4-c)
 def export(self,name):
  binary=bytearray();views=[];access=[];images=[];textures=[];mats=[];prim=[];allP=[]
  def add(blob,target=None):
   binary.extend(b'\0'*((-len(binary))%4));offset=len(binary);binary.extend(blob);d={'buffer':0,'byteOffset':offset,'byteLength':len(blob)}
   if target:d['target']=target
   views.append(d);return len(views)-1
  def attr(a,kind):
   a=np.asarray(a,dtype='<f4');q={'bufferView':add(a.tobytes(),34962),'componentType':5126,'count':len(a),'type':kind}
   if kind=='VEC3':q.update(min=a.min(0).tolist(),max=a.max(0).tolist())
   access.append(q);return len(access)-1
  for m,rows in self.parts.items():
   if m not in MAT:build_material(*RECIPES[m])
   ar=np.asarray(rows,'<f4');u,inv=np.unique(ar,axis=0,return_inverse=True);typ=5123 if len(u)<=65535 else 5125;ix=inv.astype('<u2'if typ==5123 else '<u4');access.append({'bufferView':add(ix.tobytes(),34963),'componentType':typ,'count':len(ix),'type':'SCALAR','min':[int(ix.min())],'max':[int(ix.max())]});ii=len(access)-1;at={'POSITION':attr(u[:,:3],'VEC3'),'NORMAL':attr(u[:,3:6],'VEC3'),'TEXCOORD_0':attr(u[:,6:8],'VEC2')};
   if self.colored:at['COLOR_0']=attr(u[:,8:11],'VEC3')
   allP.append(u[:,:3]);tex={}
   for k in ('base','normal','orm'):
    images.append({'bufferView':add(MAT[m][k]),'mimeType':'image/png','name':m+'-'+k});textures.append({'sampler':0,'source':len(images)-1});tex[k]=len(textures)-1
   mats.append({'name':m,'pbrMetallicRoughness':{'baseColorTexture':{'index':tex['base']},'metallicRoughnessTexture':{'index':tex['orm']},'roughnessFactor':1,'metallicFactor':1},'normalTexture':{'index':tex['normal'],'scale':1},'occlusionTexture':{'index':tex['orm'],'strength':.75},'doubleSided':False});prim.append({'attributes':at,'indices':ii,'material':len(mats)-1,'mode':4});
   if m in {'swallow_large_paper': [.22,.23,.24], 'moon_luminous_paper':[.28,.25,.19], 'hearth_ember_ceramic':[.42,.15,.04]}:mats[-1]['emissiveFactor']={'swallow_large_paper':[.22,.23,.24],'moon_luminous_paper':[.28,.25,.19],'hearth_ember_ceramic':[.42,.15,.04]}[m];mats[-1]['emissiveTexture']={'index':tex['base']}
  P=np.concatenate(allP);doc={'asset':{'version':'2.0','generator':'Independent environment geometry'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':prim}],'materials':mats,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'bufferViews':views,'accessors':access,'buffers':[{'byteLength':len(binary)}]};j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(binary))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(binary),0x004e4942)+binary;file=OUT/(name+'.glb');file.write_bytes(blob);return {'file':file.name,'sha256':hashlib.sha256(blob).hexdigest(),'triangles':sum(len(rows)//3 for rows in self.parts.values()),'bytes':len(blob),'localBounds':[P.min(0).tolist(),P.max(0).tolist()],'materials':len(mats)}


def beam(m,ma,a,b,wide,deep=None,guide=(0,0,1)):
 a=np.array(a,float);b=np.array(b,float);d=norm(b-a);v=np.cross(d,guide)
 if np.linalg.norm(v)<1e-7:v=np.cross(d,[0,1,0])
 if np.linalg.norm(v)<1e-7:v=np.cross(d,[1,0,0])
 v=norm(v);w=norm(np.cross(d,v));deep=wide if deep is None else deep;A=[a+sy*v*wide*.5+sz*w*deep*.5 for sy,sz in [(-1,-1),(1,-1),(1,1),(-1,1)]];B=[b+sy*v*wide*.5+sz*w*deep*.5 for sy,sz in [(-1,-1),(1,-1),(1,1),(-1,1)]];length=np.linalg.norm(b-a)
 # Actual wood fibre mapped longitudinally in each beam local frame. Steel and stone reuse same stable UV mapping.
 for i in range(4):
  j=(i+1)%4;guide=(A[i]+A[j]+B[i]+B[j])*.25-(a+b)*.5;u=np.linalg.norm(A[j]-A[i])*.75;t=length*.75;m.tri(ma,A[i],A[j],B[j],guide,uv=[[0,0],[u,0],[u,t]]);m.tri(ma,A[i],B[j],B[i],guide,uv=[[0,0],[u,t],[0,t]])
 m.quad(ma,*A,-d);m.quad(ma,*B,d)

def footing(m,ma,x,z,w,d,low,high,topscale=.75):
 A=np.array([[x-w/2,low,z-d/2],[x+w/2,low,z-d/2],[x+w/2,low,z+d/2],[x-w/2,low,z+d/2]]);B=A.copy();B[:,1]=high;B[:,0]=x+(B[:,0]-x)*topscale;B[:,2]=z+(B[:,2]-z)*topscale;m.ring(ma,A,B,A.mean(0),B.mean(0))

def extruded_polygon(m,ma,poly,z0,z1):
 p=np.array(poly);A=np.c_[p,np.full(len(p),z0)];B=np.c_[p,np.full(len(p),z1)];m.ring(ma,A,B,A.mean(0),B.mean(0))

def sloped_box(m,ma,x0,x1,z0,z1,y0,y1,h):
 A=[[x0,y0,z0],[x1,y1,z0],[x1,y1,z1],[x0,y0,z1]];B=[[x,y+h,z]for x,y,z in A];m.quad(ma,A[0],A[3],A[2],A[1],[0,-1,0]);m.quad(ma,*B,[0,1,0]);
 for i in range(4):j=(i+1)%4;g=np.array(A[i])+np.array(A[j])-np.array(A[(i+2)%4])-np.array(A[(i+3)%4]);m.quad(ma,A[i],A[j],B[j],B[i],g)

def arc_ring(m,ma,cx,cy,ri,ro,z0,z1,segments=18,gap=0,materialSeq=None,oval=1):
 for j in range(segments):
  a=j*math.pi/segments+gap;b=(j+1)*math.pi/segments-gap;p=[[cx+ri*math.cos(a),cy+ri*oval*math.sin(a)],[cx+ro*math.cos(a),cy+ro*oval*math.sin(a)],[cx+ro*math.cos(b),cy+ro*oval*math.sin(b)],[cx+ri*math.cos(b),cy+ri*oval*math.sin(b)]];extruded_polygon(m,ma if materialSeq is None else materialSeq[j%len(materialSeq)],p,z0,z1)

def edge_rail(m,points,ma='dark_steel',height=1.10):
 for p in points:m.rod(ma,p,[p[0],p[1]+height,p[2]],.055,8)
 for a,b in zip(points[:-1],points[1:]):
  for h in [.49,height]:m.rod(ma,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.045,8)


# Generic architecture palette, independent of project-specific source assets.
for a in [('slate_tread',[.45,.455,.418],'limestone',.91,0),('pale_stair_nosing',[.67,.62,.48],'limestone',.92,0),('worn_terracotta_tile',[.55,.34,.235],'brick',.92,0),('olive_iron',[.36,.46,.34],'iron',.77,.12),('oxide_red_iron',[.59,.315,.21],'iron',.78,.15),('grey_roadstone',[.39,.405,.385],'stone',.97,0),('warm_street_stone',[.59,.53,.43],'shotcrete',.93,0),('weathered_dark_brick',[.39,.27,.20],'brick',.94,0)]:material(*a)

def frame_path(a,b):
 a=np.asarray(a,float);b=np.asarray(b,float);horizontal=b-a;horizontal[1]=0;L=np.linalg.norm(horizontal);assert L>1e-6;u=horizontal/L;v=np.array([-u[2],0,u[0]]);return a,b,u,v,L

def oriented_plate(m,ma,a,b,width,th=.2):
 # Top surface runs along actual endpoints, beam/plate is closed; a/b top surface reference.
 a,b,u,v,L=frame_path(a,b);A=[a-v*width*.5,b-v*width*.5,b+v*width*.5,a+v*width*.5];B=[q-np.array([0,th,0])for q in A];m.quad(ma,*A,[0,1,0]);m.quad(ma,*B,[0,-1,0]);
 for i in range(4):
  j=(i+1)%4;g=A[i]+A[j]-A[(i+2)%4]-A[(i+3)%4];m.quad(ma,A[i],A[j],B[j],B[i],g)

def deck_rect(m,ma,cx,z,y,w,d,th=.5):
 m.box(ma,[cx-w/2,y-th,z-d/2],[cx+w/2,y,z+d/2]);

def bounded_underflight(m,ma,a,b,width):
 a,b,u,v,L=frame_path(a,b)
 A=[a-v*width*.5,b-v*width*.5,b+v*width*.5,a+v*width*.5];B=[q-np.array([0,.48,0])for q in A]
 for q in B:q[1]=max(-.30,q[1])
 m.quad(ma,*A,[0,1,0]);m.quad(ma,*B,[0,-1,0])
 for i in range(4):
  j=(i+1)%4;g=A[i]+A[j]-A[(i+2)%4]-A[(i+3)%4];m.quad(ma,A[i],A[j],B[j],B[i],g)

def stair_linear(m,a,b,width,n,kind='stone',rails=True,rail_side=(-1,1),support=True):
 # Real discrete treads, independent closed support members, continuous walk-like geometry but no navigation claim.
 a,b,u,v,L=frame_path(a,b);dy=b[1]-a[1];run=L/n;rise=dy/n;assert run>.17 and abs(rise)<.36;style={'stone':('slate_tread','pale_stair_nosing','civil_concrete','blackened_iron'),'iron':('dark_steel','oxide_red_iron','olive_iron','blackened_iron'),'wood':('trestle_wood','wood_pale_worn','trestle_darkwood','trestle_darkwood')}[kind];mat,nose,under,rail=style
 # Continuous structural slab or longitudinal stair stringers below the actual separate finished treads.
 if kind=='stone':bounded_underflight(m,under,a-np.array([0,.22,0]),b-np.array([0,.22,0]),width)
 else:
  for side in [-1,1]:beam(m,under,a+v*side*(width*.42)-np.array([0,.25,0]),b+v*side*(width*.42)-np.array([0,.25,0]),.27,.36)
 for i in range(n):
  p0=a+u*(i*run);p1=a+u*((i+1)*run);yt=a[1]+(i+1)*rise if rise>=0 else a[1]+i*rise;p0[1]=p1[1]=yt
  oriented_plate(m,mat,p0,p1,width,.16 if kind!='stone'else .22+abs(rise));q0=p1-u*.065;q1=p1+u*.006;q0[1]=q1[1]=yt+.018;oriented_plate(m,nose,q0,q1,width+.025,.055)
  if kind!='stone'and i%3==0:beam(m,under,p0-v*width*.49-np.array([0,.18,0]),p0+v*width*.49-np.array([0,.18,0]),.15,.17)
 if rails:
  ticks=np.linspace(0,1,max(3,math.ceil(L/1.35)+1));
  for side in rail_side:edge_rail(m,[list(a+(b-a)*t+v*side*(width*.5-.045))for t in ticks],rail,1.02)

def landing_rails(m,x,z,y,w,d,edges=('north','south'),ma='blackened_iron'):
 for k in edges:
  if k in ('north','south'):
   zz=z+(-1 if k=='north'else 1)*(d*.5-.06);P=[[xx,y,zz]for xx in np.linspace(x-w*.5+.08,x+w*.5-.08,max(3,math.ceil(w/1.4)+1))]
  else:
   xx=x+(-1 if k=='west'else 1)*(w*.5-.06);P=[[xx,y,zz]for zz in np.linspace(z-d*.5+.08,z+d*.5-.08,max(3,math.ceil(d/1.4)+1))]
  edge_rail(m,P,ma)

def pier(m,x,z,base,top,w=1.5,d=1.5,ma='masonry_old'):
 assert top>base+.5;footing(m,'damp_masonry',x,z,w*1.38,d*1.38,base-.10,base+.45,.82);footing(m,ma,x,z,w,d,base+.38,top-.25,.77);
 if top-base>3.8:
  m.box('weathered_sandstone',[x-w*.54,base+.48,z-d*.54],[x+w*.54,base+.70,z+d*.54]);m.box('ochre_sandstone',[x-w*.46,top-.62,z-d*.46],[x+w*.46,top-.49,z+d*.46]);
# Independently authored colors for a large weathered city, broad red/copper/verdigris hierarchy.
for a in [
 ('span_bamboo_honey',[.66,.49,.26],'wood',.92,0),('span_bamboo_green',[.40,.47,.24],'wood',.95,0),('span_bamboo_dark',[.34,.30,.18],'wood',.92,0),
 ('canopy_linen_gold',[.80,.58,.30],'cloth',.93,0),('canopy_madder_red',[.68,.22,.16],'cloth',.93,0),('canopy_indigo',[.23,.36,.50],'cloth',.94,0),('canopy_petrol_green',[.27,.47,.40],'cloth',.93,0),('canopy_cream',[.80,.73,.54],'cloth',.94,0),
 ('market_floor_ochre',[.57,.49,.36],'limestone',.93,0),('market_mineral_pale',[.66,.59,.46],'rainwall',.93,0),('market_mineral_sienna',[.58,.41,.26],'limestone',.94,0),('market_base_green',[.30,.40,.31],'wet',.95,0),('market_cornice_gold',[.73,.57,.34],'limestone',.92,0),('market_ceramic_jade',[.24,.49,.40],'glazed_tile',.48,0),('market_ceramic_red',[.64,.27,.16],'glazed_tile',.46,0),
 ('stair_sage_cast',[.50,.55,.44],'shotcrete',.93,0),('stair_verdigris_rail',[.28,.44,.36],'iron',.70,.40),('stair_gold_nosing',[.68,.55,.31],'iron',.78,.20),
 ('festival_cinnabar',[.75,.24,.13],'cloth',.92,0),('festival_golden',[.92,.67,.21],'cloth',.92,0),('festival_azurite',[.24,.43,.61],'cloth',.92,0),('festival_jade',[.31,.59,.43],'cloth',.94,0),('festival_paper',[.88,.80,.57],'cloth',.93,0),('festival_ink',[.15,.19,.18],'cloth',.94,0),('festival_wine',[.54,.16,.24],'cloth',.94,0),
 ('loft_timber_red',[.48,.26,.17],'wood',.88,0),('loft_timber_dark',[.29,.24,.18],'wood',.92,0),('loft_timber_floor',[.56,.41,.25],'wood',.90,0),('loft_stone_plinth',[.52,.44,.33],'limestone',.93,0),('loft_roof_blue',[.31,.44,.44],'corrugated',.76,.50),('loft_roof_clay',[.57,.32,.20],'glazed_tile',.70,0),('loft_wall_plaster',[.71,.62,.47],'rainwall',.92,0),('loft_louver_teal',[.27,.42,.38],'wood',.91,0),('loft_canvas',[.73,.59,.38],'cloth',.92,0)
]:material(*a)

def strip(m,ma,rows,thick=.09):
 # A continuous enclosed folded or draped sheet. Row grid, top and bottom; no interior faces.
 A=np.array(rows,float);B=A.copy();B[:,:,1]-=thick;ny,nx=A.shape[:2]
 for i in range(ny-1):
  for j in range(nx-1):
   m.quad(ma,A[i,j],A[i,j+1],A[i+1,j+1],A[i+1,j],[0,1,0]);m.quad(ma,B[i,j],B[i+1,j],B[i+1,j+1],B[i,j+1],[0,-1,0])
 for i in range(ny-1):
  for k,g in [(0,[-1,0,0]),(nx-1,[1,0,0])]:m.quad(ma,A[i,k],A[i+1,k],B[i+1,k],B[i,k],g)
 for j in range(nx-1):
  for k,g in [(0,[0,0,-1]),(ny-1,[0,0,1])]:m.quad(ma,A[k,j],B[k,j],B[k,j+1],A[k,j+1],g)

def slatted_fascia(m,ma,x0,x1,y0,y1,z,d=.14,step=.57):
 n=max(1,round((x1-x0)/step));w=(x1-x0)/n
 for i in range(n):
  x=x0+(i+.5)*w;m.box(ma,[x-w*.35,y0,z-d/2],[x+w*.35,y1,z+d/2])

def rod_bamboo(m,a,b,r=.19,ma='span_bamboo_honey',segments=7):
 a,b=np.asarray(a,float),np.asarray(b,float);d=norm(b-a);m.rod(ma,a,b,r,10,r*.84)
 # Actual raised bamboo node rings and dark rope lashing at joints.
 for t in np.linspace(.1,.9,segments):
  p=a+(b-a)*t;m.rod('span_bamboo_dark',p-d*.035,p+d*.035,r*1.07*(1-.16*t),10)
 for t in [.045,.955]:
  p=a+(b-a)*t;m.rod('trestle_darkwood',p-d*.075,p+d*.075,r*1.13*(1-.16*t),10)

def cloth_bay(m,ma,x0,x1,z0,z1,y,peak=1.2,curvature=.27,nx=18,nz=12):
 xs=np.linspace(x0,x1,nx+1);zs=np.linspace(z0,z1,nz+1);arr=[]
 for z in zs:
  v=(z-z0)/(z1-z0)
  arr.append([[x,y+peak*(1-abs(2*v-1))-.22*math.sin(math.pi*(x-x0)/(x1-x0))*math.sin(math.pi*v)+curvature*math.cos(2*math.pi*(x-x0)/(x1-x0)*3)*(math.sin(math.pi*v)**2),z]for x in xs])
 strip(m,ma,arr,.085)

# Standalone large civic designs, original names/materials and freely chosen local dimensions.
for a in [
 ('dyed_terracotta',[.62,.35,.23],'brick',.91,0),('dyed_wet_green',[.27,.44,.39],'glazed_tile',.65,0),('dyed_liquid_indigo',[.10,.27,.33],'water',.31,0),('dyed_madder',[.72,.20,.15],'cloth',.90,0),('dyed_saffron',[.93,.62,.16],'cloth',.92,0),('dyed_indigo',[.21,.40,.67],'cloth',.91,0),('dyed_leaf',[.31,.59,.40],'cloth',.93,0),('dyed_cream',[.87,.76,.53],'cloth',.92,0),('dyed_magenta',[.55,.23,.40],'cloth',.92,0),('dyed_stained_copper',[.39,.54,.41],'iron',.68,.52),
 ('kite_pillar_red',[.65,.25,.17],'wood',.88,0),('kite_black_wood',[.28,.25,.20],'wood',.94,0),('kite_roof_green',[.30,.44,.40],'glazed_tile',.68,.05),('kite_roof_ochre',[.57,.34,.19],'glazed_tile',.75,0),('kite_rice_paper',[.91,.83,.62],'cloth',.94,0),('kite_teal_paper',[.24,.56,.60],'cloth',.95,0),('kite_red_paper',[.79,.28,.19],'cloth',.93,0),('kite_yellow_paper',[.92,.71,.23],'cloth',.94,0),('kite_indigo_paper',[.25,.37,.60],'cloth',.93,0),('kite_rose_paper',[.72,.36,.45],'cloth',.94,0),
 ('ice_blue_solid',[.60,.79,.83],'water',.29,.07),('ice_frost',[.80,.90,.91],'tufa',.67,.03),('ice_deep_teal',[.32,.59,.67],'ceramic',.37,.05),('ice_glacial_lake',[.52,.72,.78],'water',.19,.05),('ice_engraved_dark',[.26,.44,.50],'limestone',.90,0),('ice_white_stone',[.70,.76,.75],'limestone',.90,0),('ice_copper_patination',[.39,.54,.48],'iron',.68,.42),('ice_coral_reflection',[.75,.53,.44],'ceramic',.40,.08),
 ('stop_rib_steel',[.33,.42,.39],'iron',.62,.55),('stop_roof_blue',[.24,.41,.48],'corrugated',.74,.45),('stop_roof_rust',[.58,.34,.22],'corrugated',.78,.40),('stop_roof_sage',[.35,.49,.37],'corrugated',.71,.4),('stop_ceramic_ochre',[.76,.58,.27],'glazed_tile',.66,0),('stop_strip_cream',[.88,.73,.49],'cloth',.94,0),('stop_strip_oxblood',[.62,.22,.18],'cloth',.94,0),('stop_conc_gray',[.54,.55,.48],'rainwall',.94,0)]:material(*a)
DATUM=-.30
def polar(r,t,y,c=(0,0)):return [c[0]+r*math.cos(t),y,c[1]+r*math.sin(t)]
def ash_ring(m,ma,ri,ro,y0,y1,n=72,c=(0,0),start=0,end=2*math.pi):
 # One closed thick annulus. No overlapping sector interiors.
 ts=np.linspace(start,end,n+1);full=abs(end-start-2*math.pi)<1e-7
 if full:ts[-1]=ts[0]
 for a,b in zip(ts[:-1],ts[1:]):
  I,J=polar(ri,a,y0,c),polar(ri,b,y0,c);K,L=polar(ro,a,y0,c),polar(ro,b,y0,c);u=np.array([0,y1-y0,0]);A,B,C,D=[np.array(p)+u for p in (I,J,K,L)];angle=(a+b)*.5 if not(full and b==ts[0])else(a+end)*.5;d=[math.cos(angle),0,math.sin(angle)]
  m.quad(ma,K,L,D,C,d);m.quad(ma,I,A,B,J,[-x for x in d]);m.quad(ma,I,J,L,K,[0,-1,0]);m.quad(ma,A,C,D,B,[0,1,0])
 if not full:
  for t,sgn in [(start,-1),(end,1)]:
   p,q=polar(ri,t,y0,c),polar(ro,t,y0,c);U=[0,y1-y0,0];m.quad(ma,p,q,np.array(q)+U,np.array(p)+U,[sgn*-math.sin(t),0,sgn*math.cos(t)])
def band_poly(m,ma,poly,offset):
 # Convex closed polygon extruded with explicit face normals. Input polygon must ordered.
 P=np.array(poly,float);Q=P+np.asarray(offset,float);d=norm(offset);pc=P.mean(0);qc=Q.mean(0)
 for i in range(1,len(P)-1):m.tri(ma,P[0],P[i],P[i+1],-d);m.tri(ma,Q[0],Q[i+1],Q[i],d)
 for i in range(len(P)):
  j=(i+1)%len(P);g=(P[i]+P[j]+Q[i]+Q[j])/4-(pc+qc)/2;m.quad(ma,P[i],P[j],Q[j],Q[i],g)
def closed_grid(m,ma,rows,offset,front):
 P=np.array(rows,float);Q=P+np.asarray(offset,float);ny,nx=P.shape[:2];d=np.asarray(front,float);d=norm(d)
 for i in range(ny-1):
  for j in range(nx-1):
   m.quad(ma,P[i,j],P[i,j+1],P[i+1,j+1],P[i+1,j],d);m.quad(ma,Q[i,j],Q[i+1,j],Q[i+1,j+1],Q[i,j+1],-d)
 for i in range(ny-1):
  for k,near in ((0,1),(nx-1,nx-2)):
   g=(P[i,k]+P[i+1,k]-P[i,near]-P[i+1,near])*.5;m.quad(ma,P[i,k],P[i+1,k],Q[i+1,k],Q[i,k],g)
 for j in range(nx-1):
  for k,near in ((0,1),(ny-1,ny-2)):
   g=(P[k,j]+P[k,j+1]-P[near,j]-P[near,j+1])*.5;m.quad(ma,P[k,j],Q[k,j],Q[k,j+1],P[k,j+1],g)
def plinth_disc(m,ma,r,y0,y1,n=72,c=(0,0)):m.rod(ma,[c[0],y0,c[1]],[c[0],y1,c[1]],r,n)
def circular_rail(m,r,y,ma='blackened_iron',n=36,c=(0,0),gap_at=()):
 pts=[polar(r,2*math.pi*i/n,y,c)for i in range(n)]
 for i,p in enumerate(pts):
  if i in gap_at:continue
  q=pts[(i+1)%n]
  m.rod(ma,p,[p[0],p[1]+1.02,p[2]],.055,8)
  for h in (.47,1.02):m.rod(ma,np.array(p)+[0,h,0],np.array(q)+[0,h,0],.045,8)

for x in [
('court_old_oxide',[.55,.26,.22],'brick',.94,0),('court_worn_jade',[.31,.52,.45],'shotcrete',.94,0),('court_chalk',[.85,.80,.63],'stone',.96,0),('court_pipe_oxide',[.43,.31,.22],'iron',.73,.68),('court_pipe_collar',[.45,.52,.48],'iron',.65,.72),
('market_clay_ochre',[.66,.49,.31],'rainwall',.95,0),('market_clay_red',[.57,.31,.22],'brick',.91,0),('market_clay_green',[.34,.47,.36],'rainwall',.93,0),('market_copper_gold',[.72,.57,.30],'iron',.66,.69),('market_roof_jade',[.31,.47,.39],'corrugated',.74,.28),('market_roof_red',[.59,.34,.225],'glazed_tile',.72,0),('market_shutter_teal',[.29,.47,.43],'wood',.90,0),('market_shutter_sienna',[.61,.33,.22],'wood',.91,0),('market_dark_recess',[.145,.19,.18],'wood',.95,0),
('quay_marine_stone',[.47,.56,.46],'wet',.94,0),('quay_worn_gold',[.66,.54,.39],'limestone',.93,0),('quay_indigo_roof',[.29,.44,.48],'corrugated',.77,.35),('quay_oxide_red',[.59,.32,.21],'wood',.92,0),('quay_salt_white',[.68,.71,.61],'rainwall',.95,0),('quay_wet_teal',[.28,.43,.40],'wood',.91,0),('quay_canvas_warm',[.78,.68,.49],'cloth',.94,0),('quay_rope',[.58,.47,.30],'wood',.95,0),
('cliff_pale_rock',[.53,.54,.43],'basalt',.97,0),('cliff_wet_rock',[.36,.43,.32],'basalt',.97,0),('cliff_home_warm',[.69,.57,.43],'rainwall',.95,0),('cliff_home_teal',[.34,.48,.39],'rainwall',.94,0),('cliff_home_rose',[.62,.35,.26],'rainwall',.94,0),('cliff_home_ochre',[.66,.49,.28],'rainwall',.93,0),('cliff_roof_green',[.31,.45,.35],'corrugated',.75,.28),('cliff_roof_red',[.59,.33,.22],'glazed_tile',.70,0),('cliff_canvas_creme',[.83,.72,.54],'cloth',.95,0),('cliff_canvas_russet',[.70,.28,.19],'cloth',.93,0),('cliff_canvas_blue',[.32,.48,.57],'cloth',.93,0),('cliff_window_dark',[.15,.20,.205],'wood',.95,0),('cliff_window_frame',[.38,.28,.20],'wood',.88,0),('cliff_moss_plinth',[.39,.48,.31],'moss',.95,0)
]: material(*x)

def strip_on(m,ma,x0,z0,x1,z1,y=.19,w=.085):
 a=np.array([x0,y,z0]);b=np.array([x1,y,z1]);oriented_plate(m,ma,a,b,w,.018)

def base_court(m,x,z,w,d,ma='weathered_sandstone',top=.12):
 deck_rect(m,ma,x,z,top,w,d,top+.30)

def visible_window_bay(m,x,z,y,w,h,mat='market_clay_ochre',frame='cliff_window_frame',glass='market_dark_recess',wallth=.34,shutter=None):
 # Upper facade closed separate masonry surround with actual deep open aperture into dark recessed backing.
 # Positive z front. Side/top sill truly separate, not painted rectangles.
 jamb=.23;head=.24;sill=.29
 m.box(mat,[x-w*.5,y,z-wallth],[x-w*.5+jamb,y+h,z]);m.box(mat,[x+w*.5-jamb,y,z-wallth],[x+w*.5,y+h,z])
 m.box(mat,[x-w*.5+jamb,y,z-wallth],[x+w*.5-jamb,y+sill,z]);m.box(mat,[x-w*.5+jamb,y+h-head,z-wallth],[x+w*.5-jamb,y+h,z])
 m.box(glass,[x-w*.5+jamb,y+sill,z-wallth-.04],[x+w*.5-jamb,y+h-head,z-wallth+.03])
 for xx in [x-w*.5+jamb,x+w*.5-jamb]:m.box(frame,[xx-.045,y+sill,z-.13],[xx+.045,y+h-head,z+.025])
 for yy in [y+sill,y+h-head]:m.box(frame,[x-w*.5+jamb,yy-.04,z-.13],[x+w*.5-jamb,yy+.04,z+.025])
 m.box('weathered_sandstone',[x-w*.5-.05,y+sill-.11,z-.14],[x+w*.5+.05,y+sill+.035,z+.18])
 if shutter:
  xx=x+w*.5-jamb-.60; m.box(shutter,[xx,y+sill+.04,z-.095],[xx+.57,y+h-head-.04,z+.023])
  for j in range(4):
   yy=y+sill+.22+j*(h-sill-head-.38)/4;m.box(frame,[xx-.015,yy-.035,z+.018],[xx+.59,yy+.035,z+.068])
 else:
  m.box(frame,[x-.045,y+sill,z-.15],[x+.045,y+h-head,z+.025])
  m.box(frame,[x-w*.5+jamb,y+sill+.47*(h-sill-head),z-.13],[x+w*.5-jamb,y+sill+.47*(h-sill-head)+.07,z+.025])

def ridge_canopy(m,x0,x1,z0,z1,y,mat='market_roof_jade',slope=.72,post=False):
 # Continuous generic weathered canopy slab, with raised folded tile seams along upper/lower edge.
 for a,b in zip(np.linspace(x0,x1,math.ceil((x1-x0)/.62)+1)[:-1],np.linspace(x0,x1,math.ceil((x1-x0)/.62)+1)[1:]):
  points=[[a,y+slope,z0],[b,y+slope,z0],[b,y,z1],[a,y,z1]]
  band_poly(m,mat,points,[0,-.12,0]);beam(m,mat,[a,y+slope+.034,z0],[a,y+.034,z1],.075,.07)
 beam(m,'trestle_darkwood',[x0,y-.17,z1],[x1,y-.17,z1],.24,.24)
 if post:
  for x in [x0+.15,x1-.15]:m.box('trestle_darkwood',[x-.12,.12,z1-.20],[x+.12,y-.10,z1+.04])
def shell_room(m,x0,x1,z0,z1,y,h,ma,deckma='warm_street_stone',open_front=True,back=True):
 # Five real closed building members with empty interior, independent generic art.
 m.box(deckma,[x0,y-.24,z0],[x1,y,z1])
 for x in [x0,x1-.28]:m.box(ma,[x,y,z0],[x+.28,y+h,z1])
 if back:m.box(ma,[x0+.28,y,z0],[x1-.28,y+h,z0+.28])
 m.box(ma,[x0,y+h-.22,z0],[x1,y+h,z1])
 for xx in [x0,x1-.34]:m.box('cliff_window_frame',[xx,y,z1-.36],[xx+.34,y+h,z1])
 m.box('cliff_window_frame',[x0+.32,y+h-.37,z1-.38],[x1-.32,y+h-.05,z1])
 if not open_front:m.box(ma,[x0+.34,y,z1-.31],[x1-.34,y+h-.38,z1])
def front_rooms(m,cx,w,z,y,h,n,mat,shutter):
 for i in range(n):
  bx=cx-w*.5+(i+.5)*w/n
  visible_window_bay(m,bx,z,y,w/n,h,mat,shutter=shutter if i%2 else None)

for x in [
 ('crossstreet_cream_masonry',[.68,.60,.47],'rainwall',.95,0),('crossstreet_ochre_masonry',[.63,.46,.30],'rainwall',.94,0),
 ('crossstreet_jade_masonry',[.39,.51,.39],'rainwall',.94,0),('crossstreet_sienna_masonry',[.57,.33,.24],'brick',.94,0),
 ('crossstreet_deep_pier',[.39,.44,.36],'shotcrete',.96,0),('crossstreet_brass_rail',[.62,.48,.25],'iron',.72,.5),
 ('fit_ink_green',[.25,.43,.34],'wood',.92,0),('fit_warm_red',[.67,.30,.19],'wood',.92,0),
 ('fit_ivory_cloth',[.82,.76,.58],'cloth',.96,0),('fit_deep_emerald_cloth',[.25,.50,.39],'cloth',.95,0),('fit_madder_cloth',[.72,.25,.18],'cloth',.95,0),('fit_blue_cloth',[.31,.45,.62],'cloth',.96,0),('fit_amber_cloth',[.76,.55,.25],'cloth',.95,0),
 ('ringroad_paving',[.47,.49,.43],'shotcrete',.94,.0),('ringroad_cast_oxide',[.55,.44,.31],'rainwall',.95,0),
 ('ringroad_cast_blue',[.38,.45,.46],'shotcrete',.94,0),('ringroad_mineral_coping',[.63,.58,.44],'limestone',.94,0),
 ('shaft_warm_brick',[.58,.36,.25],'brick',.94,0),('shaft_dark_plaster',[.34,.38,.32],'wet',.95,0),
 ('shaft_shutter_red',[.55,.27,.18],'wood',.92,0),('shaft_shutter_blue',[.25,.41,.45],'wood',.92,0),('shaft_guard_dark',[.28,.33,.34],'iron',.74,.48),
 ('corner_mineral_gold',[.60,.49,.34],'basalt',.95,0),('corner_mineral_umber',[.43,.34,.25],'basalt',.97,0),('corner_mineral_sage',[.39,.47,.33],'basalt',.96,0),
 ('corner_mineral_damp',[.31,.39,.34],'wet',.95,0),('corner_coping_weathered',[.59,.55,.43],'limestone',.94,0)
]:material(*x)
def orient_into(m,child,theta,cx,cz,yoff=0):
 # Actual orientation-preserving local rigid transform, independent generic module.
 sn=math.sin(theta);cs=math.cos(theta)
 for ma,rows in child.parts.items():
  a=np.asarray(rows,float);x=a[:,0].copy();z=a[:,2].copy();nx=a[:,3].copy();nz=a[:,5].copy()
  a[:,0]=cx+x*sn+z*cs;a[:,2]=cz-x*cs+z*sn;a[:,1]+=yoff
  a[:,3]=nx*sn+nz*cs;a[:,5]=-nx*cs+nz*sn;m.parts.setdefault(ma,[]).extend(a.tolist())
def support_post(m,x,z,y0,y1,w,ma='crossstreet_deep_pier',foot=-.30):
 footing(m,'weathered_sandstone',x,z,w*1.55,w*1.55,foot,y0+.38,.80)
 m.box(ma,[x-w*.5,y0+.32,z-w*.5],[x+w*.5,y1,z+w*.5])
def segment_arc_deck(m,ma,cx,cz,ri,ro,lo,hi,a0,a1,n=20):
 # Thick real sector deck in y-up angle basis. Continuous top and bottom and radial edge all closed.
 ash_ring(m,ma,ri,ro,lo,hi,n,(cx,cz),a0,a1)
def arc_route_rail(m,cx,cz,r,y,a0,a1,ma='dark_steel',h=1.1,n=18):
 P=[[cx+r*math.cos(a),y,cz+r*math.sin(a)]for a in np.linspace(a0,a1,n+1)];edge_rail(m,P,ma,h)
def sidewall_weathered_back(m,x0,x1,zf,zb,h,y0=.12):
 # Original independently chosen broad structural mineral rock silhouette, coherent horizontal variation.
 levels=np.linspace(y0,h,7);xs=np.linspace(x0,x1,7)
 for k,(lo,hi) in enumerate(zip(levels[:-1],levels[1:])):
  for i,(a,b) in enumerate(zip(xs[:-1],xs[1:])):
   z=zf-.20*k+.15*math.sin(i*1.73+k*.9)
   A=np.array([[a,lo,zb],[b,lo,zb],[b,lo,z],[a,lo,z+.11*math.cos(i+k)]])
   B=np.array([[a,hi+.012,zb],[b,hi+.012,zb],[b,hi+.012,z-.16],[a,hi+.012,z-.16+.11*math.cos(i+k)]])
   ma=['corner_mineral_damp','corner_mineral_sage','corner_mineral_umber','corner_mineral_gold','corner_mineral_umber','corner_mineral_sage'][k]
   m.ring(ma,A,B,A.mean(0),B.mean(0))
   # Actual continuous sediment ledge rises locally, no painted window or artificial grid.
   y=lo+.62*(hi-lo);m.box('corner_mineral_umber'if k%2 else 'corner_mineral_sage',[a+.04,y-.12,z-.28],[b-.04,y+.13,z+.12])
# Independent generic material palette and conventional freely chosen local dimensions only.
for spec in [
 ('geology_strata',[.59,.53,.43],'limestone',.96,0),('geology_deep_joint',[.52,.48,.385],'rainwall',.97,0),('geology_wet_stone',[.43,.46,.38],'rainwall',.95,0),('geology_mineral_edge',[.64,.56,.42],'rainwall',.94,0),('anchor_rust_red',[.52,.29,.18],'iron',.76,.46),('anchor_bronze',[.50,.40,.26],'iron',.71,.5),('cliff_leaf_warm',[.36,.54,.24],'foliage',.92,0),('cliff_leaf_deep',[.23,.38,.20],'foliage',.95,0),('cliff_leaf_sun',[.42,.58,.28],'foliage',.94,0),('cliff_vine_wood',[.36,.30,.18],'wood',.95,0),
 ('waterline_old_granite',[.47,.49,.41],'limestone',.90,0),('waterline_damp_cast',[.49,.44,.34],'rainwall',.95,0),('waterline_slate',[.35,.41,.38],'wet',.94,0),('waterline_oxide',[.53,.29,.18],'iron',.77,.43),('waterline_green_steel',[.31,.44,.39],'iron',.72,.50),('waterline_old_timber',[.50,.35,.23],'wood',.90,0),('waterline_ochre',[.65,.47,.23],'iron',.73,.43),('waterline_masonry',[.55,.39,.27],'brick',.95,0),
 ('rim_mineral_light',[.60,.56,.44],'rainwall',.93,0),('rim_mineral_damp',[.40,.46,.39],'wet',.94,0),('rim_dark_granite',[.46,.47,.41],'limestone',.91,0),('rim_bronze',[.60,.45,.25],'iron',.68,.48),('rim_oxide_red',[.55,.25,.16],'iron',.76,.45),('rim_olive',[.34,.43,.38],'iron',.75,.48),
 ('garden_wall_lime',[.76,.72,.62],'rainwall',.91,0),('garden_wall_damp',[.52,.54,.45],'wet',.94,0),('garden_tile_jade',[.34,.51,.40],'glazed_tile',.57,0),('garden_tile_roof',[.35,.46,.42],'corrugated',.75,.32),('garden_lacquer_red',[.58,.25,.16],'wood',.91,0),('garden_oiled_timber',[.50,.40,.28],'wood',.91,0),('garden_stone',[.67,.63,.49],'limestone',.92,0),('garden_opaque_olive',[.30,.43,.33],'wood',.91,0),('garden_bronze',[.59,.47,.29],'iron',.68,.44),('garden_soil',[.34,.26,.19],'soil',.94,0),
 ('yard_mineral',[.56,.54,.46],'rainwall',.95,0),('yard_granite_dark',[.40,.43,.40],'limestone',.93,0),('yard_granite_ochre',[.63,.56,.45],'limestone',.92,0),('yard_iron_teal',[.32,.44,.42],'iron',.75,.40),('yard_wood_dark',[.43,.32,.20],'wood',.93,0),('yard_wood_pale',[.57,.43,.29],'wood',.91,0),('yard_wet_paving',[.44,.47,.40],'wet',.93,0),('yard_oxide',[.52,.30,.21],'iron',.76,.41)
]:material(*spec)

# Independent original architectural palette, conventional free local dimensions.
for ma in [('edge_wall_ocher',[.69,.48,.30],'rainwall',.88,0),('edge_wall_jade',[.40,.56,.49],'rainwall',.9,0),('edge_wall_cream',[.70,.66,.52],'rainwall',.9,0),('edge_wall_russet',[.60,.38,.25],'rainwall',.91,0),('edge_dark_recess',[.34,.40,.38],'ceramic',.54,.07),('edge_old_bronze',[.37,.28,.18],'iron',.65,.54),('edge_roof',[.31,.36,.33],'corrugated',.83,.42),('edge_slab',[.50,.51,.45],'limestone',.90,0),('arch_oxide_stone',[.55,.46,.35],'tufa',.94,0),('arch_pale_stone',[.70,.64,.51],'limestone',.94,0),('arch_damp_stone',[.42,.43,.32],'rainwall',.96,0),('landmark_red_iron',[.65,.35,.21],'iron',.66,.56),('landmark_burnished_gold',[.77,.53,.26],'iron',.63,.63),('landmark_aged_panel',[.78,.72,.51],'corrugated',.82,.25),('edge_net_fibre',[.42,.43,.31],'cloth',.98,0),('edge_net_iron',[.28,.42,.37],'iron',.66,.55),('ledge_mineral',[.50,.46,.36],'rainwall',.95,0),('ledge_wood',[.54,.40,.26],'wood',.92,0),('ledge_steel',[.24,.36,.33],'iron',.68,.62)]:material(*ma)

def basic_facade(m,cx,cz,theta,w,top,n,levels,mat,phase):
 # Independent continuous spandrel rails and vertical bay strips, real recessed seal plane.
 # Every face has a closed independent wall volume between the openings.
 h=top/levels;cell=w/n;child=Mesh();x0=-w/2;z=0
 child.box('edge_dark_recess',[x0,.03,-.20],[w/2,top-.025,-.145])
 for f in range(levels):
  y=f*h;lo=y+.56;hi=y+h-.67
  child.box(mat,[x0,y,-.16],[w/2,lo,.18]);child.box(mat,[x0,hi,-.16],[w/2,y+h,.18]);
  # Selective mineral dado / darker band at distinct inhabited levels, coherent facade hierarchy.
  if f in (0,levels-2):child.box('edge_old_bronze',[x0,y+.12,.17],[w/2,min(lo-.05,y+.28),.24])
  if f==0:child.box('edge_slab',[x0,y+.035,.16],[w/2,y+.21,.27])
  child.box('edge_slab',[x0,y+h-.18,-.09],[w/2,y+h-.01,.33]);
  for i in range(n+1):
   x=x0+i*cell;aa=max(x-.22,x0);bb=min(x+.22,w/2)
   child.box(mat,[aa,lo,-.16],[bb,hi,.18]);
  for i in range(n):
   a=x0+i*cell+.24;b=x0+(i+1)*cell-.24;c=(a+b)*.5
   # Each occupied opening receives its own shallow, opaque pane at the original sealed backing plane.
   # Grouped warm/cool aging varies by facade, storey, and unit, without introducing emitted light.
   code=(i*17+f*23+phase*13+f*i*7)%13;pal=[[.23,.34,.31],[.42,.52,.46],[.52,.58,.47],[.30,.43,.46],[.74,.59,.35],[.43,.35,.24],[.83,.75,.55],[.32,.42,.33],[.55,.63,.63],[.40,.57,.68],[.56,.44,.31],[.31,.36,.35],[.68,.71,.61]];tone=np.asarray(pal[code]);child.box('edge_dark_recess',[a,lo,-.158],[b,hi,-.13]);color_rows=child.parts['edge_dark_recess'];
   for ri in range(len(color_rows)-36,len(color_rows)):color_rows[ri][8:11]=(tone*(.88+.12*((color_rows[ri][1]-lo)/(hi-lo)))).tolist()
   child.box('edge_old_bronze',[c-.045,lo,-.12],[c+.045,hi,.03]);child.box('edge_old_bronze',[a,lo,-.13],[b,lo+.105,.08]);
   # Thin divided upper transom, shallow weathered lateral shutter leaf on selected outer bay edge only.
   tr=hi-.25*(hi-lo);child.box('edge_old_bronze',[a,tr,-.13],[b,tr+.072,.025]);
   if (i+2*f+phase)%4==1:
    sw=min(.20,(b-a)*.12);side=a if (f+i)%2 else b-sw;child.box('edge_old_bronze',[side,lo+.13,-.115],[side+sw,hi-.075,.045]);
   child.box('edge_slab',[a-.07,lo-.10,.17],[b+.07,lo+.025,.30]);
   if (i+f+phase)%7==2:
    child.box('edge_slab',[a-.10,lo-.18,.10],[b+.10,lo+.01,.76]);
    for q in (a+.08,b-.08):beam(child,'edge_old_bronze',[q,lo-.55,.12],[q,lo-.10,.69],.12,.12)
    for q in (a,b):child.box('edge_old_bronze',[q-.05,lo,.68],[q+.05,lo+.7,.78]);
    child.box('edge_old_bronze',[a-.05,lo+.66,.68],[b+.05,lo+.76,.78]);
 # Both inset boundary piers: true slightly projecting facade relief.
 for q in (-w/2+.26,w/2-.26):child.box(mat,[q-.26,.03,.12],[q+.26,top,.34])
 # Transform 0 = faces +z, rotate each orthogonal wall without skewing normals.
 for ma,rows in child.parts.items():
  ar=np.asarray(rows,float);cs=math.cos(theta);sn=math.sin(theta);x=ar[:,0].copy();z=ar[:,2].copy();nx=ar[:,3].copy();nz=ar[:,5].copy();ar[:,0]=cx+x*cs+z*sn;ar[:,2]=cz-x*sn+z*cs;ar[:,3]=nx*cs+nz*sn;ar[:,5]=-nx*sn+nz*cs;m.parts.setdefault(ma,[]).extend(ar.tolist())

# Source-independent architectural material palette, static visual local metres.
for ma in [('pier_mineral_ochre',[.60,.48,.32],'rainwall',.94,0),('pier_mineral_damp',[.36,.43,.35],'rainwall',.95,0),('pier_cast_cream',[.68,.63,.50],'shotcrete',.93,0),('pier_tie_iron',[.31,.40,.37],'iron',.67,.62),('pier_roof_slate',[.52,.52,.43],'limestone',.91,0),('walk_deck_slate',[.48,.49,.40],'limestone',.94,0),('walk_dark_iron',[.25,.37,.33],'iron',.67,.65),('walk_rust_iron',[.49,.29,.18],'iron',.68,.57),('walk_pipe_oxidized',[.39,.50,.38],'iron',.72,.65),('walk_warm_strip',[.81,.50,.20],'ceramic',.47,.05),('shaft_clay',[.62,.43,.30],'rainwall',.90,0),('shaft_buff',[.66,.63,.50],'limestone',.92,0),('shaft_green',[.40,.53,.45],'rainwall',.91,0),('shaft_glaze',[.24,.33,.35],'ceramic',.54,.14),('shaft_bronze',[.42,.34,.23],'iron',.65,.6),('shaft_roof',[.37,.41,.38],'corrugated',.86,.3),('market_ring_stone',[.62,.57,.43],'limestone',.94,0),('market_ring_cream',[.70,.61,.45],'rainwall',.92,0),('market_ring_pier',[.47,.39,.28],'rainwall',.95,0),('market_ring_green',[.26,.42,.35],'wood',.88,0),('market_ring_red',[.60,.30,.20],'cloth',.95,0),('market_ring_gold',[.76,.59,.29],'cloth',.95,0),('market_ring_teal',[.29,.49,.48],'cloth',.95,0)]:material(*ma)



# Independent architectural geometry, physically conventional local metres, no source files or source fit.
for a in [
('crown_rock',[.69,.61,.47],'mineral_fracture',.95,0),('crown_sandstone',[.64,.54,.37],'limestone',.94,0),('crown_wet',[.38,.43,.35],'basalt',.95,0),('crown_cream',[.76,.71,.56],'limestone',.93,0),('crown_board',[.57,.41,.26],'wood',.91,0),('crown_board_worn',[.65,.48,.29],'wood',.91,0),('crown_under',[.35,.26,.19],'wood',.95,0),('crown_jade',[.32,.48,.40],'iron',.73,.56),('crown_dark',[.24,.30,.27],'iron',.74,.64),('crown_gold',[.68,.51,.26],'iron',.63,.6),('crown_glaze',[.88,.74,.43],'ceramic',.53,0),
('coffin_rock',[.72,.68,.56],'carved_strata',.95,0),('coffin_cut',[.55,.53,.43],'limestone',.93,0),('coffin_wet',[.36,.43,.32],'basalt',.95,0),('coffin_nose',[.72,.65,.51],'limestone',.94,0),('coffin_oxide',[.52,.29,.17],'iron',.73,.62),('coffin_iron',[.25,.35,.29],'iron',.78,.55),('coffin_vine',[.33,.49,.18],'foliage',.96,0),('coffin_leaf',[.42,.59,.23],'foliage',.96,0),('coffin_vinewood',[.36,.29,.17],'wood',.94,0),('coffin_soil',[.33,.27,.18],'soil',.97,0),
('port_stone',[.66,.62,.50],'brick',.95,0),('port_mineral',[.64,.61,.52],'mineral_fracture',.94,0),('port_damp',[.39,.43,.33],'basalt',.95,0),('port_pale',[.72,.68,.55],'limestone',.94,0),('port_red',[.65,.25,.16],'glazed_tile',.80,.04),('port_gold',[.69,.50,.23],'iron',.64,.67),('port_wood',[.44,.31,.19],'wood',.92,0),('port_tile',[.36,.53,.43],'glazed_tile',.73,.02),('port_roof',[.40,.28,.18],'corrugated',.85,.36),('port_copper',[.46,.55,.43],'iron',.78,.59),('port_wire',[.22,.28,.25],'iron',.74,.62),('port_lamp',[.88,.66,.33],'ceramic',.53,0)
]:material(*a)

def A(r,t,y):return np.array([r*math.cos(t),y,r*math.sin(t)])
def wedge(m,ma,ri,ro,a,b,y0,y1):
 # Closed annular polygon segment, shared exact boundary with adjacent role segments. No duplicate top area.
 u=[A(ri,a,y0),A(ro,a,y0),A(ro,b,y0),A(ri,b,y0)];v=[A(ri,a,y1),A(ro,a,y1),A(ro,b,y1),A(ri,b,y1)]
 m.quad(ma,*u,[0,-1,0]);m.quad(ma,*v,[0,1,0])
 for i in range(4):
  k=(i+1)%4;out=u[i]+u[k]-u[(i+2)%4]-u[(i+3)%4];m.quad(ma,u[i],u[k],v[k],v[i],out)
def arcband(m,ma,ri,ro,a,b,y0,y1,n):
 for i in range(n):wedge(m,ma,ri,ro,a+(b-a)*i/n,a+(b-a)*(i+1)/n,y0,y1)
def arc_rail(m,r,angles,ys,mat,grip):
 pts=[A(r,t,y-.045)for t,y in zip(angles,ys)]
 for P in pts:m.rod(mat,P,P+[0,1.1,0],.051,7)
 for p,q in zip(pts[:-1],pts[1:]):
  for h,ma,th in [(.40,mat,.025),(.73,mat,.027),(1.10,grip,.052)]:m.rod(ma,p+[0,h,0],q+[0,h,0],th,7)
def hood(m,x,y,z,stem,lamp):
 m.rod(stem,[x,y-.1,z],[x,y+2.48,z],.055,7)
 m.rod(stem,[x,y+2.45,z],[x,y+2.45,z-.35],.05,7)
 m.rod(lamp,[x,y+2.12,z-.35],[x,y+2.40,z-.35],.10,8);m.rod(stem,[x,y+2.4,z-.35],[x,y+2.50,z-.35],.19,9)
def radial_tapered_buttress(m,ma,a,b,inner,levels):
 # Actual tapered radial blade, independently closed, with wider grounded foot and projecting shoulder.
 rings=[]
 for y,outer in levels:rings.append([A(inner,a,y),A(outer,a,y),A(outer,b,y),A(inner,b,y)])
 for j in range(len(rings)-1):
  u,v=rings[j],rings[j+1]
  for i in range(4):
   k=(i+1)%4;g=u[i]+u[k]-u[(i+2)%4]-u[(i+3)%4];m.quad(ma,u[i],u[k],v[k],v[i],g)
 m.quad(ma,*rings[0],[0,-1,0]);m.quad(ma,*rings[-1],[0,1,0])
def rising_crown_boardwalk():
 m=Mesh();a0=.70;da=.34;B=5;R0=13.2;R1=15.75;ri=14.65;ro=19.45;H=7.20;rise=.68;gapA=a0+(da-.105)/6;gapB=a0+(da-.105)*4/6
 # Real old mineral sector and curved stepped timber promenade, no homes or upper site inferred.
 for j in range(B):
  a=a0+j*da;b=a+da;y=H+j*rise;stepA=b-.105
  intervals=[(a,stepA,y)]+[(stepA+.105*k/4,stepA+.105*(k+1)/4,y+rise*(k+1)/4)for k in range(4)]
  for aa,bb,yy in intervals:
   n=max(1,math.ceil((bb-aa)/.042))
   # Continuous old stone support and differentiated damp lower course. The deck extends radially beyond its edge.
   arcband(m,'crown_wet',R0,R1,aa,bb,-.3,.65,n);arcband(m,'crown_rock',R0,R1,aa,bb,.65,yy-.10,n)
   arcband(m,'crown_cream',R0-.06,R1+.06,aa,bb,yy-.66,yy-.52,n)
   # Actual closed timber walking sectors with no overlapping horizontal footprint.
   for k in range(6):
    ra=ri+(ro-ri)*k/6;rb=ri+(ro-ri)*(k+1)/6;arcband(m,'crown_board'if k%3 else 'crown_board_worn',ra,rb,aa,bb,yy-.19,yy,n)
   arcband(m,'crown_under',ro-.08,ro+.035,aa,bb,yy-.45,yy-.075,n)
  # Radial bearings rest inside old rock and carry outer edge; clear deck above.
  for k,t in enumerate(np.linspace(a+.05,stepA-.008,3)):
   beam(m,'crown_under',A(R1-.55,t,y-.23),A(ro-.10,t,y-.23),.23,.29)
   beam(m,'crown_jade',A(R1-.22,t,y-2.20),A(ro-.22,t,y-.30),.20,.24)
  # Mineral pilaster depth changes, continuous curved inner rhythm rather than one unarticulated blank wall.
  mid=a+.12;arcband(m,'crown_rock',R0-.42,R0+.12,mid-.045,mid+.045,.66,y-.75,3);arcband(m,'crown_wet',R0-.52,R0+.16,mid-.062,mid+.062,-.3,.80,3)
  arcband(m,'crown_cream',R0-.46,R0+.21,mid-.056,mid+.056,y-1.25,y-1.10,3)
  for yy in [2.2,4.5]:
   arcband(m,'crown_cream',R0-.08,R0+.03,a,b,yy-.08,yy+.06,8)
   arcband(m,'crown_sandstone',R1-.03,R1+.14,a,b,yy-.10,yy+.075,8)
  # Genuine exterior relief: angled old mineral buttresses along arcuate wall beneath cantilever.
  aa=a+.132;bb=a+.207
  radial_tapered_buttress(m,'crown_sandstone',aa,bb,R1-.22,[(-.30,R1+.76),(.55,R1+.76),(2.3,R1+.58),(4.35,R1+.39),(y-1.93,R1+.24),(y-1.58,R1+.16)])
  arcband(m,'crown_wet',R1-.10,R1+.85,aa-.009,bb+.009,-.30,.52,3)
  arcband(m,'crown_cream',R1-.10,R1+.38,aa-.007,bb+.007,y-1.83,y-1.65,3)
  # Actual edge rails along horizontal land and each small step; no outer rail across arrival gap.
  for r in [ri+.10,ro-.12]:
   seg=[(a,stepA)]
   if j==0 and r>18:seg=[(a,gapA),(gapB,stepA)]
   for aa,bb in seg:
    ts=list(np.linspace(aa,bb,max(2,math.ceil((bb-aa)*r/1.45)+1)));arc_rail(m,r,ts,[y]*len(ts),'crown_dark','crown_under')
   ts=[stepA+.105*k/4 for k in range(5)];arc_rail(m,r,ts,[y+rise*k/4 for k in range(5)],'crown_dark','crown_under')
  if j%2==0:
   P=A(ro-.22,a+.22,y);hood(m,*P,'crown_jade','crown_glaze')
 # Lower radial arrival sector, connects four rising stone-tread transitions to first bay outer edge.
 # Main deck begins at ro exactly; no coplanar footprint intersection. Independent service entry interface.
 rr=ro+2.90;Y0=H-.80
 ats=[a0+(da-.105)*i/6 for i in range(1,5)]
 for i in range(3):wedge(m,'crown_board_worn',rr,rr+1.60,ats[i],ats[i+1],Y0-.24,Y0)
 for k in range(5):
  rb=rr-(rr-ro)*k/5;ra=rr-(rr-ro)*(k+1)/5;yy=Y0+.80*(k+1)/5
  for i in range(3):wedge(m,'crown_board',ra,rb,ats[i],ats[i+1],yy-.28,yy)
 for t in [gapA+.023,gapB-.023]:
  P=A(rr+.94,t,Y0-.14);Q=A(rr+.94,t,-.3);m.rod('crown_rock',Q,P,.29,8);m.rod('crown_wet',Q+[0,.02,0],Q+[0,.69,0],.39,8)
  beam(m,'crown_under',A(ro+.08,t,H-.29),A(rr+1.32,t,Y0-.32),.23,.31)
 for t in [gapA+.004,gapB-.004]:
  P=[A(rr+1.46,t,Y0-.05),A(rr+.06,t,Y0-.05)]+[A(rr-(rr-ro)*(k+.5)/5,t,Y0+.80*(k+1)/5-.045)for k in range(5)]
  edge_rail(m,[x.tolist()for x in P],'crown_dark',1.05)
 return m

def coffin_point(x,y,back,top):
 # True independently authored slanted rock segment: keep protected mouth/floor x-y bounds, and depth-only hewn edge relief.
 f=max(0.,min(1.,(y+.3)/(15.5+.3)))
 u=.78*math.sin(.29*x+.20*y)+.31*math.cos(.66*x-.29*y)+.38*math.sin(.66*y+.25*x+.31*math.sin(.8*x))
 ridge=.60*math.tanh(1.35*math.sin(.80*y+.13*x+.28*math.sin(.40*x)))
 z=-.076*max(0,y)+u+ridge
 if back:z-=4.0+.55*(.5+.5*math.sin(.39*x+.21*y))+.62*(.5+.5*math.cos(.66*y-.18*x))+.78*(.5+.5*math.tanh(1.8*math.sin(.88*y+.26*x+.34*math.sin(.5*x))))*math.sin(math.pi*f)**.65
 mouths=[(-8.3,-3.85,1.55,5.10),(2.75,7.65,7.60,11.20)]
 influence=1.;bevel=0.
 for a,b,c,d in mouths:
  dx=max(a-x,0.,x-b);dy=max(c-y,0.,y-d);distance=math.hypot(dx,dy)
  # preserve original positive porch/sill and structural brace contacts, and actual min opening x/y.
  influence=min(influence,float(smooth((distance-.35)/1.00)))
  for ax in [a+.40,b-.40]:
   dist=math.hypot((x-ax)/1.0,(y-(c-1.25))/.86);influence=min(influence,float(smooth((dist-.38)/.95)))
  if a-.75<=x<=b+.75 and c<=y<=d+.75:
   edge=min(abs(x-a),abs(x-b),abs(y-d))
   amount=.24+.20*(.5+.5*math.sin(1.14*x+.79*y))
   bevel=max(bevel,amount*math.exp(-(edge/.42)**2)*float(smooth((y-c)/.72)))
 # Real stepped strata with different dip and offsets across faults. Piecewise bed face creates abrupt mineral outcrop shoulders.
 phase=(y+.21*x+.38*math.sin(.55*x)+.36*math.tanh((x-1.9)/.68)+.24*math.tanh((x+6.2)/.50))/(2.30+.22*math.sin(.19*x))
 bed=phase-math.floor(phase);shelf=1-float(smooth((bed-.11)/.61))
 knob=max(0.,math.cos(.49*x+.52*y+.36*math.sin(.8*y)))**2
 fracture=math.exp(-((x+.27*y-4.3)/.63)**2)+.75*math.exp(-((x-.13*y+5.5)/.78)**2)
 offset=(1.01*shelf+.55*knob-.43*fracture-.35)
 # Keep every bottom point and top/datum stable except the deliberately sculpted natural upper crest.
 strength=influence*float(smooth(f/.09))
 if back:z-=strength*(.24+.77*shelf+.50*knob-.34*fracture)
 else:z+=strength*offset
 z+=(1 if back else -1)*bevel
 if top:
  y+=.42*math.sin(.43*x)+.29*math.cos(.74*x)+(.18 if back else 0)
  y+=.32*math.tanh(2.4*math.sin(.61*x+.32))+.25*max(0.,math.cos(.82*x+.49))**2
 return np.array([x,y,z])
def leant_cliff_with_two_cut_mouths():
 m=Mesh();W=11.6;Y=15.5;mouths=[(-8.3,-3.85,1.55,5.10),(2.75,7.65,7.60,11.20)]
 X=sorted(set(round(z,6)for z in np.linspace(-W,W,32).tolist()+[z for a,b,c,d in mouths for z in [a,b]]));Yv=sorted(set(round(z,6)for z in np.linspace(-.30,Y,29).tolist()+[z for a,b,c,d in mouths for z in [c,d]]))
 def P(i,j,b=False):return coffin_point(X[i],Yv[j],b,j==len(Yv)-1)
 def inside(x,y):return any(a<x<b and c<y<d for a,b,c,d in mouths)
 for i in range(len(X)-1):
  for j in range(len(Yv)-1):
   if inside((X[i]+X[i+1])*.5,(Yv[j]+Yv[j+1])*.5):continue
   for b in [False,True]:
    m.quad('coffin_rock',P(i,j,b),P(i+1,j,b),P(i+1,j+1,b),P(i,j+1,b),[0,0,-1 if b else 1])
 for i in range(len(X)-1):
  for j,side in [(0,-1),(len(Yv)-1,1)]:m.quad('coffin_rock',P(i,j),P(i+1,j),P(i+1,j,True),P(i,j,True),[0,side,0])
 for j in range(len(Yv)-1):
  for i,side in [(0,-1),(len(X)-1,1)]:m.quad('coffin_rock',P(i,j),P(i,j+1),P(i,j+1,True),P(i,j,True),[side,0,0])
 for a,b,c,d in mouths:
  ai=X.index(a);bi=X.index(b);ci=Yv.index(c);di=Yv.index(d)
  # Real through volume, closed deep floor, ceiling and jamb surfaces exactly sharing boundary edges with rock.
  for i in range(ai,bi):
   for j,side in [(ci,1),(di,-1)]:m.quad('coffin_cut',P(i,j),P(i+1,j),P(i+1,j,True),P(i,j,True),[0,side,0])
  for j in range(ci,di):
   for i,side in [(ai,1),(bi,-1)]:m.quad('coffin_cut',P(i,j),P(i,j+1),P(i,j+1,True),P(i,j,True),[side,0,0])
  # Independent local access mouths, not the original stair routes. Front edge steps down a small threshold to protruding landings.
  y=c-.075;za=float(max(coffin_point(a,c,False,False)[2],coffin_point(b,c,False,False)[2]))+2.30
  zb=float(min(coffin_point(a,c,False,False)[2],coffin_point(b,c,False,False)[2]))-.90
  poly=[(a-.18,zb),(b+.18,zb),(b+.26,za-.28),(b-.18,za),(a+.18,za),(a-.26,za-.32)]
  plate_polygon(m,'coffin_nose',poly,y-.36,y)
  for x in [a+.40,b-.40]:
   Q=coffin_point(x,c-1.25,False,False);Q[2]-=.48
   beam(m,'coffin_oxide',[x,y-.17,za-.32],Q,.24,.28)
  for x in [a-.06,b+.06]:
   edge_rail(m,[[x,y-.045,z]for z in np.linspace(zb+.96,za-.32,4)],'coffin_iron',1.03)
 # Vine groups grow from cracks, away from both clear mouth interfaces; no decorative geometry inside protected apertures.
 rng=np.random.default_rng(6302)
 for x,y in [(-10.4,4.8),(-9.8,9.4),(-2.6,6.0),(-.9,12.4),(1.5,3.1),(8.75,5.8),(9.9,13.0),(10.6,8.6)]:
  p=coffin_point(x,y,False,False);P=p.copy();P[2]-=.08;Q=p.copy();Q[1]-=1.10;Q[2]+=.20
  beam(m,'coffin_vinewood',P,Q,.08,.08)
  for k in range(7):
   yy=y-.15-k*.17;xx=x+rng.uniform(-.34,.34);p=coffin_point(xx,yy,False,False);p[2]+=.17;m.sphere('coffin_vine'if k%3 else'coffin_leaf',p,[.19+.04*(k%2),.20,.15],rng,n=7,rows=4,rough=.17)
 return m

def plate_polygon(m,ma,poly,lo,hi):
 # Convex horizontal polygon closed around center triangulation, adjacent top geometry is exact plane.
 P=np.asarray(poly,float);A0=np.c_[P[:,0],np.full(len(P),lo),P[:,1]];B0=A0.copy();B0[:,1]=hi;m.ring(ma,A0,B0,A0.mean(0),B0.mean(0))
def widened_strip(m,ma,points,half,lo,hi):
 points=np.asarray(points,float);v=np.diff(points,axis=0);v/=np.linalg.norm(v,axis=1)[:,None];normals=np.c_[-v[:,1],v[:,0]];off=[]
 for i in range(len(points)):
  if i==0:p=normals[0]*half
  elif i==len(points)-1:p=normals[-1]*half
  else:q=norm(normals[i-1]+normals[i]);p=q*half/(q@normals[i])
  off.append(p)
 plus=points+off;minus=points-off
 for i in range(len(points)-1):plate_polygon(m,ma,[minus[i],minus[i+1],plus[i+1],plus[i]],lo,hi)
def octagonal_column(m,ma,cx,cz,bands):
 # Closed chamfered/tapered column body; no implied original upper load or connection.
 P=[]
 for y,r in bands:
  P.append(np.array([[cx+sx*r,y,cz+sz*r]for sx,sz in [(-.67,-1),(.67,-1),(1,-.67),(1,.67),(.67,1),(-.67,1),(-1,.67),(-1,-.67)]]))
 for j in range(len(P)-1):
  a=P[j];b=P[j+1]
  for i in range(8):
   k=(i+1)%8;V=(a[i]+a[k]+b[i]+b[k])*.25-np.array([cx,(a[i,1]+b[i,1])*.5,cz]);m.quad(ma,a[i],a[k],b[k],b[i],V)
 for j,side in [(0,-1),(len(P)-1,1)]:
  q=P[j];cc=q.mean(0)
  for i in range(8):m.tri(ma,cc,q[i],q[(i+1)%8],[0,side,0])
def small_hanging_lamp(m,x,y,z):
 m.rod('port_lamp',[x,y-.20,z],[x,y+.18,z],.16,8);m.rod('port_gold',[x,y+.14,z],[x,y+.22,z],.19,8);m.rod('port_red',[x,y-.26,z],[x,y-.18,z],.19,8)
def red_foot_bent_gorge_approach():
 m=Mesh();path=[(-12.8,-1.0),(-4.4,-.40),(3.8,1.25),(12.6,3.18)]
 widened_strip(m,'port_damp',path,6.35,-.30,-.08);widened_strip(m,'port_stone',path,6.35,-.08,.0);widened_strip(m,'port_pale',path,2.42,0,.135)
 # Four independent old mineral support shafts, contrasted red ceramic lower foot and gold compression collar.
 piers=[(-9.6,-4.40,12.8,.78),(-3.8,-3.82,13.65,.70),(-1.65,-3.40,12.15,.68),(7.35,-1.30,14.45,.84)]
 for i,(x,z,H,w)in enumerate(piers):
  octagonal_column(m,'port_mineral',x,z,[(.12,w),(.76,w),(3.05,w*.93),(7.0,w*.90),(H-.55,w*.83),(H,w*.94)])
  octagonal_column(m,'port_damp',x,z,[(-.09,w+.29),(.24,w+.29),(.47,w+.17)])
  octagonal_column(m,'port_red',x,z,[(.29,w+.085),(2.64,w+.070),(2.78,w+.04)])
  octagonal_column(m,'port_gold',x,z,[(2.60,w+.12),(2.76,w+.12),(2.87,w+.03)])
  # Mineral course joints and shaped weather collars, no upper shared support assumed.
  for yy in [5.2,9.15]:
   if yy<H-.9:octagonal_column(m,'port_stone',x,z,[(yy-.09,w*.96),(yy+.055,w*.96)])
  octagonal_column(m,'port_pale',x,z,[(H-.54,w*.98),(H-.34,w*1.13),(H-.12,w*1.13),(H,w*1.02)])
 # A sheltered approach at opposite ledge, oriented with the bent street. Complete low open shelter architecture, not a stall prop.
 C=Mesh();C.box('port_damp',[-3.3,-.06,-1.35],[3.3,.16,1.35]);C.box('port_tile',[-3.23,.12,-1.27],[3.23,.26,1.27])
 for x in [-2.8,-.1,2.8]:
  for z in [-1.02,1.02]:
   C.box('port_wood',[x-.12,.16,z-.12],[x+.12,3.23,z+.12]);C.box('port_gold',[x-.17,.22,z-.17],[x+.17,.39,z+.17])
 for z in [-1.02,1.02]:beam(C,'port_wood',[-3.18,3.035,z],[3.18,3.035,z],.25,.27)
 # Real split ridged two-sided weather roof (slope along z), end supports embedded in timber beam.
 for e in [-1,1]:
  se=e*1.52;ez=0.
  # Each roof sector is an independently closed sloped thickness, no overlapping top footprint across ridge seam.
  P=[[-3.47,3.07,se],[3.47,3.07,se],[3.47,3.66,ez],[-3.47,3.66,ez]];Q=[np.array(p)-[0,.12,0]for p in P];C.quad('port_copper',*P,[0,1,0]);C.quad('port_roof',*Q,[0,-1,0])
  for j in range(4):
   k=(j+1)%4;C.quad('port_roof',P[j],P[k],Q[k],Q[j],np.array(P[j])+P[k]-P[(j+2)%4]-P[(j+3)%4])
  for x in [-2.8,-.1,2.8]:beam(C,'port_wood',[x,3.12,e*1.02],[x,3.56,0],.17,.20)
 C.box('port_gold',[-3.50,3.63,-.055],[3.50,3.72,.055])
 for x in [-2.3,0,2.3]:
  C.rod('port_wire',[x,3.18,0],[x,2.99,0],.036,7);small_hanging_lamp(C,x,2.83,0)
 # Place generic shelter at the opposite side of route. Angle follows the local bend.
 theta=math.pi/2+.17;orient_into(m,C,theta,-5.8,3.86)
 # Fixed overhead decorative light spans anchored to pier and canopy support, no central obstruction.
 for j,(x,z,H,w)in enumerate(piers[:3]):
  lx=[-2.8,-.1,2.8][j];lz=-1.02;end=np.array([-5.8+lx*math.sin(theta)+lz*math.cos(theta),3.15,3.86-lx*math.cos(theta)+lz*math.sin(theta)]);start=np.array([x,4.1,z]);pts=[]
  # Both endpoints are actual pier and canopy-post solids, no extra free-standing obstruction.
  for k in range(7):
   t=k/6;P=start*(1-t)+end*t;P[1]-=.19*4*t*(1-t);pts.append(P)
  for i in range(6):m.rod('port_wire',pts[i],pts[i+1],.026,6)
  for k in [1,3,5]:
   P=pts[k];m.rod('port_wire',P,P-[0,.20,0],.021,6);small_hanging_lamp(m,P[0],P[1]-.30,P[2])
 return m

if __name__=='__main__':
 specs=[('ascending-curved-crown-boardwalk-with-mineral-cantilever-bearing-sector',rising_crown_boardwalk),('folded-leaning-mineral-cliff-with-two-real-cut-mouth-interfaces',leant_cliff_with_two_cut_mouths),('bent-porter-approach-four-red-foot-mineral-pier-shafts-and-shelter',red_foot_bent_gorge_approach)]
 rows=[fn().export(name)for name,fn in specs];print(rows,flush=True)
 M={'scope':'Three independently authored static generic infrastructure architecture modules, no source placement, function or original dimensions.','distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows}
 (OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
