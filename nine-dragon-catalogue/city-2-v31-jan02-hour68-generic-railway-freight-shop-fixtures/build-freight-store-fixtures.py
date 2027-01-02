"""Original independent generic period freight-store scenery furniture in local metres.
No original source meshes, room data, interactive equipment implementation or placements.
"""
from pathlib import Path
import numpy as np,math,io,json,random
from PIL import Image
from fixture_common import Mesh,mat,Mats
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
for n,b,k,r,m in [
 ('green_door_old',(.29,.37,.31),'wood',.75,0),('door_panel_dark',(.245,.31,.25),'wood',.77,0),('crate_timber_old',(.37,.29,.18),'wood',.8,0),('crate_timber_worn',(.46,.37,.25),'wood',.77,0),('crate_end_dark',(.29,.23,.15),'wood',.82,0),('brass_tarnish',(.43,.32,.15),'metal',.58,.58),
 ('angle_steel_dark',(.275,.29,.29),'metal',.68,.58),('angle_shelf_worn',(.36,.38,.36),'metal',.67,.48),('bolt_steel',(.44,.43,.39),'metal',.5,.7),('steel_aged_edge',(.35,.28,.22),'metal',.72,.52),
 ('locker_painted_slate',(.28,.36,.35),'metal',.70,.45),('locker_panel_dark',(.22,.30,.31),'metal',.69,.5),('locker_panel_light',(.32,.39,.37),'metal',.69,.45),('locker_inner',(.16,.21,.22),'metal',.77,.36),('handle_nickel',(.52,.52,.48),'metal',.52,.68),('paper_tag',(.54,.48,.36),'paper',.88,0),('red_tag',(.35,.11,.07),'paper',.9,0)
]:mat(n,b,k,r,m)
def png(a):
 f=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(f,format='PNG',optimize=True);return f.getvalue()
N=192;Y,X=np.mgrid[0:N,0:N].astype(float);X/=N;Y/=N
def smooth(seed,nx,ny):
 rng=np.random.default_rng(seed);g=rng.random((ny,nx));u=X*nx;v=Y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t)
 return (1-s)*(1-t)*g[j%ny,i%nx]+s*(1-t)*g[j%ny,(i+1)%nx]+(1-s)*t*g[(j+1)%ny,i%nx]+s*t*g[(j+1)%ny,(i+1)%nx]
def maps(rgb,h):
 dy,dx=np.gradient(h);n=np.stack([-dx*1.4,-dy*1.4,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return png(rgb),png(n*.5+.5)
fine=smooth(17,70,80);grain=.58*smooth(11,14,4)+.31*smooth(12,37,8)+.11*smooth(13,92,12);stain=smooth(16,7,5);chips=np.clip((smooth(18,31,18)+.25*fine-.85)*2.8,0,.52)
for n,col in [('green_door_old',[.30,.39,.32]),('door_panel_dark',[.26,.33,.27]),('crate_timber_old',[.38,.29,.18]),('crate_timber_worn',[.47,.36,.24]),('crate_end_dark',[.29,.22,.15])]:
 c=np.array(col);mix=np.clip((stain-.48)*.52,0,.3);rgb=c*(1-mix[...,None])+np.array([.21,.19,.15])*mix[...,None];rgb+=((grain-.5)*.11+(fine-.5)*.028)[...,None]
 if 'door' in n:rgb=rgb*(1-chips[...,None])+np.array([.43,.32,.20])*chips[...,None]
 Mats[n]['textures']=maps(rgb,grain*.065+chips*.036)
for n,col,rust in [
 ('angle_steel_dark',[.275,.29,.29],[.38,.23,.135]),('angle_shelf_worn',[.38,.385,.36],[.43,.26,.15]),('bolt_steel',[.45,.43,.39],[.34,.25,.19]),('steel_aged_edge',[.37,.30,.23],[.46,.23,.125]),('brass_tarnish',[.43,.34,.18],[.22,.27,.20]),
 ('locker_painted_slate',[.28,.36,.35],[.44,.25,.126]),('locker_panel_dark',[.23,.31,.31],[.39,.235,.13]),('locker_panel_light',[.32,.40,.38],[.44,.26,.13]),('locker_inner',[.17,.22,.22],[.31,.21,.15]),('handle_nickel',[.52,.52,.48],[.36,.29,.22])
]:
 c=np.array(col);streak=smooth(51,22,4);mix=np.clip((streak+.35*stain-.69)*.65,0,.4);scuff=np.clip((smooth(52,37,23)-.76)*2,0,.45);mix=np.clip(mix+scuff*.23,0,.52);rgb=c*(1-mix[...,None])+np.array(rust)*mix[...,None];rgb+=((fine-.5)*.035+scuff*.035)[...,None];Mats[n]['textures']=maps(rgb,mix*.06+fine*.02)
def box(s,m,a,b,e=.006):s.box(m,a,b,e)
def rod(s,m,a,b,r,N=12):s.rod(m,a,b,r,N)
def woodbox(s,m,a,b,e=.006,axis=1):
 start=len(s.parts[m][0]) if m in s.parts else 0;box(s,m,a,b,e);P,N,U=s.parts[m];d=np.eye(3)[axis]
 for i in range(start,len(P),3):
  n=np.array(N[i]);g=d-n*(n@d)
  if np.linalg.norm(g)<.15:
   k=int(np.argmin(abs(n)));g=np.eye(3)[k]-n*n[k]
  g/=np.linalg.norm(g);u=np.cross(n,g);u/=np.linalg.norm(u)
  for k in range(i,i+3):q=np.array(P[k]);U[k]=[float(q@u*1.8),float(q@g*1.8)]
def desk():
 s=Mesh()
 # Reclaimed painted door field, structurally continuous upper support;
 # shallow inset panel detail and former handle, all decorative.
 woodbox(s,'green_door_old',(-.45,.710,-.25),(.45,.75,.25),.005,0)
 for x in (-.198,.198):
  woodbox(s,'door_panel_dark',(x-.151,.749,-.167),(x+.151,.751,.167),.001,0)
 # Curved old brass handle remains on tabletop's one edge.
 rod(s,'brass_tarnish',[.378,.762,.10],[.378,.762,.15],.0105,16)
 for z in (.10,.15):rod(s,'brass_tarnish',[.378,.7505,z],[.378,.760,z],.008,12)
 # Four open slat crates, two stacked at each end; real negative space,
 # slightly staggered slat colour, visible box corners and dark interior.
 for side in (-1,1):
  x=side*.28
  for j in range(2):
   y=.005+j*.352;h=.349;w=.315;D=.422
   for sx in (-1,1):
    for sz in (-1,1):
     xx=x+sx*(w*.5-.019);z=sz*(D*.5-.02)
     woodbox(s,'crate_end_dark',(xx-.017,y,z-.017),(xx+.017,y+h,z+.017),.002,1)
   for sz in (-1,1):
    z=sz*(D*.5-.011)
    for row in range(3):
     lo=y+.008+row*.114;hi=lo+.095;m='crate_timber_old' if (row+j+side)%2 else 'crate_timber_worn'
     woodbox(s,m,(x-w*.5+.011,lo,z-.009),(x+w*.5-.011,hi,z+.009),.003,0)
   for sx in (-1,1):
    xx=x+sx*(w*.5-.012)
    woodbox(s,'crate_timber_old',(xx-.008,y+.009,-D*.5+.014),(xx+.008,y+h-.012,D*.5-.014),.003,2)
   # A shallow independent joining cleat on each crate's front, below
   # former reclaimed tabletop and not occupying interactive surface.
   for xx in (x-.103,x+.103):
    for yy in (y+.044,y+.158,y+.273):
     rod(s,'brass_tarnish',[xx,yy,.208],[xx,yy,.212],.003,8)
 return s
def shelf():
 s=Mesh()
 # Four angle uprights with genuine two-leg sections and outward return.
 for sx in (-1,1):
  for sz in (-1,1):
   x=sx*.5;z=sz*.2
   if sx<0:xa,xb=x,x+.034
   else:xa,xb=x-.034,x
   if sz<0:za,zb=z,z+.004
   else:za,zb=z-.004,z
   box(s,'angle_steel_dark',(xa,0,za),(xb,1.9,zb),.001)
   xa2,xb2=(x,x+.004)if sx<0 else(x-.004,x)
   za2,zb2=(z+.0045,z+.034)if sz<0 else(z-.034,z-.0045)
   box(s,'angle_steel_dark',(xa2,0,za2),(xb2,1.9,zb2),.001)
 for j in range(5):
  y=.10+j*.44
  box(s,'angle_shelf_worn',(-.494,y-.030,-.194),(.494,y,.194),.002)
  for sz in (-1,1):
   z=sz*.188
   box(s,'steel_aged_edge',(-.466,y-.029,z-.008),(.466,y-.018,z+.008),.001)
  for sx in (-1,1):
   x=sx*.472
   for sz in (-1,1):
    z=sz*.199
    rod(s,'bolt_steel',[x,y-.017,z-sz*.004],[x,y-.017,z],.006,10)
 # Rear diagonal tension strap, genuinely slender and away from retained
 # shelf stock surfaces. All levels remain accessible and open.
 rod(s,'angle_steel_dark',[-.464,.12,-.194],[.464,1.78,-.194],.004,12)
 rod(s,'angle_steel_dark',[.464,.12,-.194],[-.464,1.78,-.194],.0035,12)
 return s
def moved(s,parts_before,angle,c):
 angle=math.radians(angle);R=np.array([[math.cos(angle),0,math.sin(angle)],[0,1,0],[-math.sin(angle),0,math.cos(angle)]]);c=np.array(c,float)
 for m,(P,N,U)in s.parts.items():
  start=parts_before.get(m,0)
  for i in range(start,len(P)):P[i]=(np.asarray(P[i])@R.T+c).tolist();N[i]=(np.asarray(N[i])@R.T).tolist()
def locker_door(s,w,h,m,opened=False):
 # Hinged door local x=0 at hinge; real vent slots through the steel skin.
 # Individual plate segments separated with very fine seams, no dark
 # decal masquerading as open grille.
 u=.061;end=w-.058;edge=.002;front=.013
 box(s,m,(0,0,-.006),(u,h,front),.0018)
 box(s,m,(end+.001,0,-.006),(w,h,front),.0018)
 lower=h-.139
 box(s,m,(u+.001,0,-.006),(end,h-.141,front),.0018)
 for k in range(4):
  y=lower+k*.022;hi=y+.012
  box(s,m,(u+.001,y,-.006),(end,hi,front),.0008)
 box(s,m,(u+.001,h-.049,-.006),(end,h,front),.0018)
 # Raised inset metal grip and a small blank paper label, visually distinct
 # from the actual ventilating apertures.
 box(s,'locker_inner',(w-.064,h*.46,.012),(w-.027,h*.60,.017),.003)
 box(s,'handle_nickel',(w-.053,h*.475,.016),(w-.033,h*.585,.032),.003)
 if not opened:
  box(s,'handle_nickel',(.073,h*.39,.0135),(.155,h*.49,.018),.001)
  box(s,'paper_tag',(.077,h*.397,.0175),(.151,h*.484,.019),.0008)
def lockers():
 s=Mesh();W=1.;D=.45;H=1.8
 # Genuine cabinet enclosure: separate side, back, roof, floor and
 # internal bin walls, with real depth behind one ajar upper door.
 box(s,'locker_painted_slate',(-.5,.08,-.225),(-.478,1.8,.193),.006)
 box(s,'locker_painted_slate',(.478,.08,-.225),(.5,1.8,.193),.006)
 box(s,'locker_panel_dark',(-.477,.08,-.225),(.477,1.8,-.205),.003)
 box(s,'locker_painted_slate',(-.478,1.774,-.203),(.478,1.8,.205),.005)
 box(s,'locker_inner',(-.478,.081,-.203),(.478,.105,.202),.003)
 for x in (-.1667,.1667):box(s,'locker_inner',(x-.009,.107,-.202),(x+.009,1.772,.203),.003)
 box(s,'locker_inner',(-.476,.910,-.201),(.476,.929,.204),.003)
 for sx in (-1,1):box(s,'steel_aged_edge',(sx*.43-.027,0,-.194),(sx*.43+.027,.081,.177),.006)
 for j in range(2):
  for i in range(3):
   x=-.5+i/3+.010;y=.100+j*.840;h=.826;w=.311;opened=(i==1 and j==1)
   before={m:len(v[0])for m,v in s.parts.items()};m=['locker_panel_dark','locker_panel_light','locker_painted_slate'][(i+j)%3]
   locker_door(s,w,h,m,opened)
   moved(s,before,-8.5 if opened else 0,[x,y,.2045 if opened else .207])
 return s
models=[]
for name,fn in [('reclaimed-painted-door-and-four-open-crate-supports-desk',desk),('five-level-rolled-angle-iron-open-storage-shelving',shelf),('six-compartment-vented-steel-lockers-with-ajar-door',lockers)]:
 r=fn().export(O/(name+'.glb'),name);r['designFamily']=name;models.append(r);print(r['file'],r['triangles'],r['bytes'])
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independently authored source-neutral freight-store scenery furniture model families; no source geometry or data.' ,'models':models},indent=2)+'\n')
