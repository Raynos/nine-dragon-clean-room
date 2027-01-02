"""Two independently authored major structural studies in conventional freely chosen local metres. No source geometry or source fit.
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
 global N
 prev=N;N=128 if kind in ('period_plank','worn_worktop','wood') else (96 if kind in ('aged_plaster_soft','aged_vertical_porcelain','aged_mosaic','company_checker','glazed_tile') else 64)
 seed=sum((i+3)*ord(x)for i,x in enumerate(name));a=periodic_noise(4,4,seed);b=periodic_noise(13,15,seed+1);c=periodic_noise(36,44,seed+2);f=periodic_noise(64,64,seed+3);cell,gap=cellular(10,13,seed+4)
 seam=np.exp(-(gap/.075)**2);grain=(c-.5)*.1+(f-.5)*.05;run=periodic_noise(19,3,seed+5);weather=periodic_noise(5,11,seed+6)
 if kind=='limestone':
  pigment=.92+.22*(a-.5)+.16*(b-.5)+grain-.06*seam;h=.095*(a-.5)+.055*(b-.5)+.03*(c-.5)-.012*seam
 elif kind=='aged_plaster_soft':
  # Broad subdued color aging with genuine high-frequency mineral microstructure.
  fine=periodic_noise(43,37,seed+71);runs=periodic_noise(23,5,seed+72);damp=smooth((runs-.26)/.66)*smooth((weather-.12)/.86)
  pigment=.89+.18*(a-.5)+.11*(b-.5)+.065*(fine-.5)-.145*damp
  h=.012*(a-.5)+.007*(b-.5)+.011*(fine-.5)-.008*damp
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
 elif kind=='shaft_mineral':
  # Non-directional fractured mineral noise, no repeated stylized wave or stripes.
  coarse=periodic_noise(7,8,seed+31);gran=periodic_noise(28,31,seed+32);fissure=np.exp(-(gap/.085)**2)
  pigment=.94+.15*(coarse-.5)+.13*(weather-.5)+.11*(b-.5)+.085*(gran-.5)-.10*fissure
  h=.09*(coarse-.5)+.06*(b-.5)+.067*(gran-.5)-.024*fissure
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
 elif kind=='mirror_silver':
  pigment=.98+.012*(a-.5)+.008*(b-.5);h=.001*(b-.5)+.0007*(f-.5)
 elif kind=='iron':
  pigment=.85+.24*(run-.5)+.19*(a-.5)+.08*(c-.5);h=.03*(b-.5)+.012*(c-.5)+.006*(f-.5)
 elif kind=='wood':
  fibre=periodic_noise(29,3,seed+11);grainLong=periodic_noise(53,5,seed+12);knots,_=cellular(3,6,seed+13);pigment=.90+.32*(fibre-.5)+.18*(grainLong-.5)+.13*(a-.5)-.11*np.exp(-(knots/.16)**2);h=.045*(fibre-.5)+.030*(grainLong-.5)+.025*(f-.5)
 elif kind=='wood_long':
  fibre=periodic_noise(3,31,seed+11);grainLong=periodic_noise(5,53,seed+12)
  pigment=.91+.20*(fibre-.5)+.12*(grainLong-.5)+.075*(a-.5);h=.020*(fibre-.5)+.015*(grainLong-.5)+.010*(f-.5)
 elif kind=='period_plank':
  x,y=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);Y=y*8;row=np.floor(Y).astype(int);rng=np.random.default_rng(seed+54);X=x+np.array([.1,.54,.24,.85,.34,.67,.02,.58])[row%8]
  seamY=np.minimum(Y%1,1-Y%1);seamX=np.minimum(X%1,1-X%1);gap=np.maximum(np.exp(-(seamY/.032)**2),.54*np.exp(-(seamX/.018)**2))
  rng=np.random.default_rng(seed+55);board=rng.uniform(.75,1.14,(8,2))[row%8,np.floor(X).astype(int)%2];fine=periodic_noise(8,63,seed+12);fibre=periodic_noise(15,45,seed+17);knots=periodic_noise(14,7,seed+13)
  wear=smooth((weather-.26)/.62)*smooth((knots-.34)/.52);pigment=(.96+.30*(fine-.5)+.26*(fibre-.5)+.14*(a-.5)+.075*(f-.5)-.20*wear)*board*(1-.31*gap);h=.032*(fibre-.5)+.012*(fine-.5)-.023*gap
 elif kind=='worn_worktop':
  rust=smooth((weather-.22)/.53)*smooth((b-.31)/.42);scratches=periodic_noise(57,5,seed+28);pits=periodic_noise(72,61,seed+29)
  pigment=.90+.20*(a-.5)+.11*(c-.5)+.08*(pits-.5)-.24*rust+.15*(scratches-.5);h=.037*(b-.5)+.031*(pits-.5)+.022*(scratches-.5)-.015*rust
 elif kind=='brick':
  u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);row=v*8;brick=(u*4+.5*(np.floor(row)%2))%1;dr=np.minimum(row%1,1-row%1);dx=np.minimum(brick,1-brick);mortar=np.maximum(np.exp(-(dr/.075)**2),np.exp(-(dx/.052)**2));pigment=.92+.25*(a-.5)+.13*(b-.5)+grain-.30*mortar;h=.045*(a-.5)+.028*(c-.5)-.020*mortar
 elif kind=='glazed_tile':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);X=xx*5;Y=yy*5;dist=np.minimum(np.minimum(X%1,1-X%1),np.minimum(Y%1,1-Y%1));grout=1-smooth((dist-.017)/.056);rng=np.random.default_rng(seed+54);tile=rng.uniform(.82,1.13,(5,5))[Y.astype(int)%5,X.astype(int)%5];damp=smooth((weather-.29)/.52)*smooth((run-.20)/.56);glaze=.93+.12*(a-.5)+.11*(b-.5)+.055*(f-.5)-.17*damp;pigment=glaze*tile*(1-.40*grout);h=.045*(b-.5)+.018*(c-.5)-.045*grout
 elif kind=='aged_vertical_porcelain':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);X=xx*12;Y=yy*6
  dx=np.minimum(X%1,1-X%1);dy=np.minimum(Y%1,1-Y%1);g=1-smooth((np.minimum(dx,dy)-.025)/.075)
  rng=np.random.default_rng(seed+18);levels=rng.uniform(.82,1.10,(6,12));tile=levels[Y.astype(int)%6,X.astype(int)%12]
  pigment=(.93+.06*(a-.5)+.045*(b-.5))*tile*(1-.40*g);h=.021*(b-.5)-.031*g
 elif kind=='aged_mosaic':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);X=xx*14;Y=yy*14;row=np.floor(Y);X+=.5*(row%2)
  dx=np.minimum(X%1,1-X%1);dy=np.minimum(Y%1,1-Y%1);g=1-smooth((np.minimum(dx,dy)-.018)/.075)
  rng=np.random.default_rng(seed+18);levels=rng.uniform(.79,1.07,(14,14));tile=levels[Y.astype(int)%14,X.astype(int)%14]
  pigment=(.92+.19*(a-.5)+.09*(b-.5))*tile*(1-.33*g);h=.015*(b-.5)-.014*g
 elif kind=='company_checker':
  xx,yy=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);X=xx*8;Y=yy*8;dx=np.minimum(X%1,1-X%1);dy=np.minimum(Y%1,1-Y%1);g=1-smooth((np.minimum(dx,dy)-.025)/.075)
  dark=((np.floor(X)+np.floor(Y))%2)
  rng=np.random.default_rng(seed+91);wear=rng.uniform(.82,1.07,(8,8))[Y.astype(int)%8,X.astype(int)%8];pigment=(.89+.20*(a-.5)+.10*(b-.5))*wear*(1-.35*dark)*(1-.29*g);h=.012*(b-.5)-.013*g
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
 if kind=='worn_worktop':rgb=rgb*(1-rust[...,None]*.65)+rust[...,None]*np.array([.34,.13,.05])*.65
 rgb=seam_regularize(rgb);h=seam_regularize(h);dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.5;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.5;normal=seam_regularize(np.stack([-dx*4.2,-dy*4.2,np.ones_like(dx)],axis=-1));normal/=np.linalg.norm(normal,axis=-1,keepdims=True);normal=normal*.5+.5;ao=np.clip(.96+.15*(a-.5)-.07*seam,0.76,1);R=np.clip(rough+.09*(b-.5)+.055*(c-.5),.08,1);M=np.full_like(R,metal);R=np.clip(R+rust*.34,.08,1) if kind=='worn_worktop' else R;M=M*(1-.82*rust) if kind=='worn_worktop' else M;orm=seam_regularize(np.stack([ao,R,M],axis=-1));MAT[name]={'base':png(rgb),'normal':png(normal),'orm':png(orm)}
 def seam_metric(im):return [float(np.abs(im[:,0]-im[:,-1]).mean()),float(np.abs(im[0]-im[-1]).mean())]
 QA[name]={'baseRepeatSeamMean':seam_metric(rgb),'normalRepeatSeamMean':seam_metric(normal),'ormRepeatSeamMean':seam_metric(orm),'size':[N,N]}
 N=prev
def material(name,base,kind,rough=.88,metal=0.):RECIPES[name]=(name,base,kind,rough,metal)


def norm(v):v=np.asarray(v,float);return v/max(np.linalg.norm(v),1e-18)
class Mesh:
 def __init__(self,colored=True):self.parts={};self.colored=colored
 def tri(self,m,a,b,c,guide=None,uv=None,scale=.65,vn=None,vc=None):
  a,b,c=map(lambda x:np.asarray(x,float),(a,b,c));n=np.cross(b-a,c-a);L=np.linalg.norm(n)
  if L<1e-12:raise ValueError('degenerate triangle')
  n/=L
  if guide is not None and np.dot(n,guide)<0:b,c=c,b;n=-n;uv=None if uv is None else [uv[0],uv[2],uv[1]];vn=None if vn is None else [vn[0],vn[2],vn[1]];vc=None if vc is None else [vc[0],vc[2],vc[1]]
  p=np.stack([a,b,c]);axis=int(np.argmax(abs(n)));scale=.23 if m in ('masonry_old','damp_masonry','civil_concrete','weathered_sandstone') and uv is None else scale;u=p[:,[k for k in range(3)if k!=axis]]*scale if uv is None else np.asarray(uv,float)
  if uv is None and m in ('indigo_tile','eggplant_dado','old_rose','ivory_tile'):u=p[:,[k for k in range(3)if k!=axis]]*1.25
  if uv is None and m in ('wall_dark_board','wall_warm_board','roof_board','floor_board'):
   u=p[:,[2,1]]*.82 if axis==0 else (p[:,[0,1]]*.82 if axis==2 else p[:,[0,2]]*.82)
  if uv is None and m.startswith(('beacon_pale_cast','beacon_green_cast','beacon_rust_cast','urban_plaster_')):u=p[:,[k for k in range(3)if k!=axis]]*.19
  if uv is None and m in ('practice_mineral','cut_cast'):u=p[:,[k for k in range(3)if k!=axis]]*.46
  if uv is None and m in ('valley_rock','quay_stone','hoist_mineral') and axis==0:u=p[:,[2,1]]*.31
  if uv is None and m in ('valley_rock','quay_stone','hoist_mineral') and axis==2:u=p[:,[0,1]]*.31
  normals=np.broadcast_to(n,(3,3)).copy() if vn is None else np.asarray(vn,float).copy();normals/=np.linalg.norm(normals,axis=1,keepdims=True);bad=(normals@n)<.45;normals[bad]=n;colors=np.ones((3,3)) if vc is None else np.asarray(vc,float)
  if vc is None and m in ('wall_dark_board','wall_warm_board','roof_board','floor_board','indigo_tile','eggplant_dado','old_rose','ivory_tile'):
   x,y,z=p.T;damp=np.exp(-np.maximum(y-.025,0)/1.6);weather=(.5+.5*np.sin(.62*x+.41*z+.23*y))*(.5+.5*np.sin(.32*x-.62*z+.11*y));colors=np.array([.99-.12*damp-.09*weather,.99-.10*damp-.07*weather,.98-.15*damp-.08*weather]).T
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
  if vc is None and m.startswith('archfoot_') and m not in ('archfoot_jade','archfoot_bronze'):
   x,y,z=p.T;rain=(.5+.5*np.sin(.51*x+.61*z+.072*y))*(.5+.5*np.sin(.20*x-.24*z+.33*y));damp=np.exp(-np.maximum(y-.1,0)/2.6);mineral=(.5+.5*np.cos(.19*x+.31*z+.48*y));run=(.5+.5*np.sin(x*.72+z*.58+.032*y))
   colors=np.array([.99-.115*rain-.12*damp-.06*mineral-.045*run,.99-.09*rain-.065*damp-.045*mineral-.035*run,.98-.17*rain-.145*damp-.09*mineral-.06*run]).T
  if vc is None and m.startswith(('ring_','frame_cast','frame_wet','portal_cast','portal_wet','portal_ochre','portal_cream')) and m!='ring_rust':
   x,y,z=p.T;damp=np.exp(-np.maximum(y,0)/5.5);rain=(.5+.5*np.sin(.40*x+.28*z+.056*y))*(.5+.5*np.cos(.21*x-.32*z+.31*y));mineral=(.5+.5*np.cos(.21*y+.19*x+.42*z));silt=(.5+.5*np.sin(.68*x-.57*z+.055*y))
   colors=np.array([.99-.13*rain-.15*damp-.065*mineral-.052*silt,.99-.095*rain-.08*damp-.045*mineral-.037*silt,.984-.18*rain-.16*damp-.09*mineral-.058*silt]).T
  if vc is None and m.startswith(('nave_cast','nave_pale','nave_wet','nave_red','nave_floor','grid_cast','grid_wet','flight_cast','flight_wet')):
   x,y,z=p.T;damp=np.exp(-np.maximum(y,0)/4.4);rain=(.5+.5*np.sin(.48*x+.29*z+.049*y))*(.5+.5*np.cos(.23*x-.31*z+.28*y));strata=.5+.5*np.cos(.19*x+.35*z+.36*y)
   colors=np.array([.99-.12*rain-.17*damp-.07*strata,.99-.10*rain-.08*damp-.05*strata,.98-.17*rain-.18*damp-.09*strata]).T
  if vc is None and m.startswith(('yard_paver_','yard_core','yard_edge','yard_foundation')):
   x,y,z=p.T;weather=(.5+.5*np.sin(.27*x+.18*z))*(.5+.5*np.cos(.19*x-.25*z));wet=(.5+.5*np.sin(.55*x+.12*z+.4))*(.5+.5*np.sin(.15*x-.36*z));edge=np.exp(-np.maximum(y-.05,0)/1.8)
   colors=np.array([.985-.18*weather-.19*wet-.065*edge,.985-.15*weather-.15*wet-.035*edge,.99-.21*weather-.15*wet-.075*edge]).T
  if vc is None and m in ('drain_rock','drain_rock_dark','drain_shale','drain_wall','drain_cast'):
   x,y,z=p.T;depth=np.exp(-np.maximum(y,0)/8.5);phase=.77*y+.18*x+.12*z+.24*np.sin(.49*x-.32*z);strata=.5+.5*np.sin(phase);run=(.5+.5*np.sin(.53*x+.17*z+.041*y))*(.5+.5*np.cos(.16*x-.29*z+.087*y));mineral=.5+.5*np.sin(.24*x+.19*z+.66*y)
   colors=np.array([.99-.18*depth-.14*strata-.10*run-.07*mineral,.99-.08*depth-.11*strata-.09*run-.045*mineral,.99-.14*depth-.17*strata-.14*run-.095*mineral]).T
  if vc is None and m in ('wall_gym_upper','wall_clinic_upper','wall_repair_upper','wall_shrine_upper','hospital_green','cream_porcelain_dado','aged_celadon','wall_shrine_low','old_company_checker','aged_green_mosaic'):
   x,y,z=p.T;run=(.5+.5*np.sin(.93*x+.64*z+.11*y))*(.5+.5*np.sin(.31*x-.81*z+.14*y+.9));aging=.5+.5*np.cos(.41*x+.29*z+.32*y+.2)
   low=np.exp(-np.maximum(y,.0)/.85);damp=(.11*run+.055*aging)*(.48+.52*low);colors=np.array([.98-damp-.05*low,.98-.80*damp-.07*low,.98-1.17*damp-.10*low]).T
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
   if m not in MAT:
    if m.startswith('shell_'):
     original=m[6:]
     if original not in MAT:build_material(*RECIPES[original])
     MAT[m]=MAT[original];QA[m]=QA[original]
    else:build_material(*RECIPES[m])
   ar=np.asarray(rows,'<f4');u,inv=np.unique(ar,axis=0,return_inverse=True);typ=5123 if len(u)<=65535 else 5125;ix=inv.astype('<u2'if typ==5123 else '<u4');access.append({'bufferView':add(ix.tobytes(),34963),'componentType':typ,'count':len(ix),'type':'SCALAR','min':[int(ix.min())],'max':[int(ix.max())]});ii=len(access)-1;at={'POSITION':attr(u[:,:3],'VEC3'),'NORMAL':attr(u[:,3:6],'VEC3'),'TEXCOORD_0':attr(u[:,6:8],'VEC2')};
   if self.colored:at['COLOR_0']=attr(u[:,8:11],'VEC3')
   allP.append(u[:,:3]);tex={}
   for k in ('base','normal','orm'):
    images.append({'bufferView':add(MAT[m][k]),'mimeType':'image/png','name':m+'-'+k});textures.append({'sampler':0,'source':len(images)-1});tex[k]=len(textures)-1
   mats.append({'name':m,'pbrMetallicRoughness':{'baseColorTexture':{'index':tex['base']},'metallicRoughnessTexture':{'index':tex['orm']},'roughnessFactor':1,'metallicFactor':1},'normalTexture':{'index':tex['normal'],'scale':1},'occlusionTexture':{'index':tex['orm'],'strength':.75},'doubleSided':False});prim.append({'attributes':at,'indices':ii,'material':len(mats)-1,'mode':4});
   if m in {'safelight_glass':[.78,.04,.01],'amber_bulb':[.95,.58,.18],'stage_lantern':[.8,.4,.09],'stove_embers':[.95,.18,.025],'cool_cyan':[.15,.82,1.0],'violet_light':[.68,.10,.9]}:mats[-1]['emissiveFactor']={'safelight_glass':[.78,.04,.01],'amber_bulb':[.95,.58,.18],'stage_lantern':[.8,.4,.09],'stove_embers':[.95,.18,.025],'cool_cyan':[.15,.82,1.0],'violet_light':[.68,.10,.9]}[m];mats[-1]['emissiveTexture']={'index':tex['base']};mats[-1]['extensions']={'KHR_materials_emissive_strength':{'emissiveStrength':5}}
  P=np.concatenate(allP);doc={'asset':{'version':'2.0','generator':'Independent environment geometry'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':name}],'meshes':[{'name':name,'primitives':prim}],'materials':mats,'textures':textures,'images':images,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'bufferViews':views,'accessors':access,'buffers':[{'byteLength':len(binary)}],'extensionsUsed':['KHR_materials_emissive_strength']};j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);binary.extend(b'\0'*((-len(binary))%4));blob=struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(binary))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(binary),0x004e4942)+binary;file=OUT/(name+'.glb');file.write_bytes(blob);return {'file':file.name,'sha256':hashlib.sha256(blob).hexdigest(),'triangles':sum(len(rows)//3 for rows in self.parts.values()),'bytes':len(blob),'localBounds':[P.min(0).tolist(),P.max(0).tolist()],'materials':len(mats)}

