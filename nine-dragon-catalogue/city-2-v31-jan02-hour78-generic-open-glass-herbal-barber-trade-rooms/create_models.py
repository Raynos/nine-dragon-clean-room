"""Independent complete open trapezoid shop geometry; source nominal dimensions are fit separately.
All code/materials generic local metres; no original textures, actors, dynamic logic or source names."""
from geometry_material_base import *
from pathlib import Path
D=Path(__file__).resolve().parent
# richer but period appropriate palette, physically rough independent repeat maps.
for q in [
 ('indigo_tile',[.34,.35,.48],'glazed_tile',.72,0),('indigo_mosaic',[.34,.31,.42],'aged_mosaic',.82,0),
 ('eggplant_dado',[.16,.15,.24],'glazed_tile',.63,0),('warm_plaster',[.65,.51,.33],'aged_plaster_soft',.92,0),
 ('warm_timber',[.48,.29,.13],'wood',.84,0),('dark_timber',[.27,.17,.085],'wood',.85,0),
 ('smoked_timber',[.30,.20,.11],'wood_long',.91,0),('wall_warm_board',[.50,.32,.18],'period_plank',.86,0),('wall_dark_board',[.31,.20,.11],'period_plank',.91,0),('roof_board',[.36,.26,.17],'period_plank',.90,0),('floor_board',[.34,.25,.16],'period_plank',.87,0),('worn_worktop',[.51,.55,.54],'worn_worktop',.49,.65),('aged_celadon',[.47,.58,.54],'aged_plaster_soft',.92,0),
 ('old_rose',[.63,.36,.35],'glazed_tile',.68,0),('ivory_tile',[.74,.66,.62],'glazed_tile',.68,0),('blush_mosaic',[.58,.47,.45],'aged_mosaic',.81,0),
 ('iron',[.17,.21,.24],'iron',.76,.6),('steel',[.53,.57,.56],'iron',.47,.7),('brass',[.67,.49,.22],'iron',.45,.78),('copper',[.64,.31,.16],'iron',.57,.72),
 ('bronze',[.42,.29,.13],'iron',.61,.72),('red_clay',[.64,.30,.16],'ceramic',.72,0),('jade_ceramic',[.29,.48,.42],'ceramic',.47,0),
 ('cream_ceramic',[.77,.68,.48],'ceramic',.57,0),('dark_charcoal',[.20,.17,.16],'soil',.92,0),
 ('dry_olive',[.36,.43,.19],'foliage',.94,0),('dry_gold',[.57,.40,.16],'foliage',.92,0),('dry_red',[.40,.19,.15],'foliage',.94,0),('dry_sage',[.45,.49,.28],'foliage',.91,0),
 ('deep_wine',[.43,.095,.14],'cloth',.81,0),('petrol_leather',[.14,.30,.32],'cloth',.75,0),
 ('safelight_glass',[.99,.19,.23],'ceramic',.25,0),('amber_bulb',[1,.72,.31],'ceramic',.28,0),
 ('stage_lantern',[.25,.93,.75],'ceramic',.25,0),('stove_embers',[.98,.39,.07],'ceramic',.36,0),
 ('cool_cyan',[.35,.79,1.0],'ceramic',.31,0),('violet_light',[.73,.39,1.0],'ceramic',.31,0),
 ('mirror',[.65,.71,.72],'mirror_silver',.14,.95),('light_glass',[.38,.60,.61],'ceramic',.23,.15),
 ('paper_stock',[.70,.58,.37],'cloth',.88,0)
]:material(*q)
# Child components all closed. Coordinates are standing-room local metres, front at z=-0.3.
A=2.1110329488527912; Bk=2.861452185100948; F=-.3; BACK=-6.; FY=.025; CY=4.4
def aside(z):return A+(Bk-A)*(-z-.3)/5.7
def box(m,mat,x,y,z,w,h,d):m.box(mat,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2])
def rod(m,mat,a,b,r=.012,n=10,r2=None):m.rod(mat,a,b,r,n,r2)
def line(m,mat,points,r=.012,n=8):
 for a,b in zip(points,points[1:]):rod(m,mat,a,b,r,n)
def transform(m,ang,x,z,fn):
 p=Mesh(colored=True);fn(p);c,s=math.cos(math.radians(ang)),math.sin(math.radians(ang))
 for mat,rows in p.parts.items():
  a=np.asarray(rows);X=a[:,0].copy();Z=a[:,2].copy();nx=a[:,3].copy();nz=a[:,5].copy();a[:,0]=x+c*X+s*Z;a[:,2]=z-s*X+c*Z;a[:,3]=c*nx+s*nz;a[:,5]=-s*nx+c*nz;m.parts.setdefault(mat,[]).extend(a.tolist())
def prism(m,mat,p,y0,y1):
 p=np.asarray(p,float);c=p.mean(0);N=len(p)
 for i in range(N):
  j=(i+1)%N;a,b=p[i],p[j];A0=[a[0],y0,a[1]];B0=[b[0],y0,b[1]];A1=[a[0],y1,a[1]];B1=[b[0],y1,b[1]]
  m.tri(mat,[c[0],y0,c[1]],A0,B0,[0,-1,0]);m.tri(mat,[c[0],y1,c[1]],B1,A1,[0,1,0]);g=(a+b)/2-c;m.quad(mat,A0,B0,B1,A1,[g[0],0,g[1]])
def shell(dest,low,upper,ceiling,floor,trim):
 m=Mesh(colored=True)
 p=[[-A,F],[A,F],[Bk,BACK],[-Bk,BACK]]
 prism(m,floor,p,0,FY);prism(m,ceiling,p,CY,CY+.045)
 for s in (-1,1):
  # 0.02m inside original side plane; exact 4.182m clear entry, no front wall/external protrusion.
  q=[[s*A,F],[s*Bk,BACK],[s*(Bk-.020),BACK],[s*(A-.020),F]]
  for mat,l,h in [(low,FY,1.25),(trim,1.25,1.30),(upper,1.30,CY)]:prism(m,mat,q,l,h)
  for y,w in [(FY,.04),(1.25,.045),(CY-.10,.10)]:
   # side crown/dado details begin 0.1m behind front; open mouth remains unoccluded.
   z0=F-.1;z1=BACK+.025;a=aside(z0);b=aside(z1)
   prism(m,trim,[[s*(a-.020),z0],[s*(b-.020),z1],[s*(b-.059),z1],[s*(a-.059),z0]],y,y+w)
 for mat,l,h in [(low,FY,1.25),(trim,1.25,1.30),(upper,1.30,CY)]:
  box(m,mat,0,l,BACK+.01,2*Bk-.04,h-l,.02)
 for z in [-1.7,-3.9]:
  box(m,trim,0,CY-.16,z,2*aside(z)-.05,.16,.14)
  for x in [-aside(z)+.12,aside(z)-.12]:box(m,'iron',x,CY-.17,z,.12,.035,.17)
 # Solid rear wall with decorative framed visual only. Source pane remains runtime-owned.
 # No fake pane in the GLB; a private comparison uses the same source pane proxy in both frames.
 for x in [1.225,1.75,2.275]:box(m,trim,x,2.2,-5.86,.048,1.30,.08)
 for y in [2.2,3.06,3.45]:box(m,trim,1.75,y,-5.86,1.10,.05,.08)
 box(m,upper,1.75,2.11,-5.815,1.28,.09,.15)
 for mat,vertices in m.parts.items():dest.parts['shell_'+mat]=vertices
material('decorative_window_preview',[.77,.63,.37],'ceramic',.56,0)
material('decorative_window_dark',[.34,.28,.19],'wood',.85,0)
def bulb(m,x,y,z):
 rod(m,'iron',[x,CY,z],[x,y+.13,z],.012,8)
 rod(m,'iron',[x,y+.12,z],[x,y+.03,z],.045,12,.18)
 rod(m,'amber_bulb',[x,y+.045,z],[x,y-.045,z],.05,12,.042)
def table(m,x0,x1,z0,z1,h,mat='steel'):
 x=(x0+x1)/2;z=(z0+z1)/2
 box(m,mat,x,h-.06,z,x1-x0,.06,z1-z0)
 for X in [x0+.075,x1-.075]:
  for Z in [z0+.075,z1-.075]:box(m,'iron',X,FY,Z,.075,h-FY-.06,.075)
 for Z in [z0+.035,z1-.035]:box(m,'iron',x,h-.22,Z,x1-x0-.10,.12,.05)
 for X in [x0+.08,x1-.08]:box(m,'iron',X,.19,z,.05,.045,z1-z0-.16)
def ring(m,mat,x,y,z,r,th=.018,n=24):
 line(m,mat,[(x+r*math.cos(i*math.tau/n),y+r*math.sin(i*math.tau/n),z) for i in range(n+1)],th,7)
def profile(m,mat,x,y,z,pr,n=16):
 # closed sculpted lathe, supports visible rounded silhouettes and pot rims.
 rs=[np.array([[x+r*math.cos(i*math.tau/n),y+h,z+r*math.sin(i*math.tau/n)]for i in range(n)]) for h,r in pr]
 for i in range(n):
  j=(i+1)%n;m.tri(mat,[x,y+pr[0][0],z],rs[0][i],rs[0][j],[0,-1,0]);m.tri(mat,[x,y+pr[-1][0],z],rs[-1][j],rs[-1][i],[0,1,0])
  for k,(a,b) in enumerate(zip(rs,rs[1:])):
   q=(a[i]+a[j]+b[j]+b[i])/4
   def no(k0,i0):
    aa=pr[max(0,k0-1)];bb=pr[min(len(pr)-1,k0+1)];slope=(bb[1]-aa[1])/max(.001,bb[0]-aa[0]);a0=i0*math.tau/n
    return norm([math.cos(a0),-slope,math.sin(a0)])
   m.quad(mat,a[i],a[j],b[j],b[i],[q[0]-x,0,q[2]-z],vn=[no(k,i),no(k,j),no(k+1,j),no(k+1,i)])

def jar(m,x,y,z,r,h,mat,cap='dark_timber',n=12):
 profile(m,mat,x,y,z,[(0,r*.7),(.08*h,r*.92),(.32*h,r),(.72*h,r*.94),(.91*h,r*.7),(h,r*.61)],n)
 rod(m,cap,[x,y+h-.002,z],[x,y+h+.035,z],r*.67,n)
 rod(m,cap,[x,y+h+.035,z],[x,y+h+.054,z],r*.20,8)
def bevelbox(m,mat,x,y,z,w,h,d,e=.025):
 e=min(e,w*.20,h*.20,d*.20);rings=[]
 for yy,hw,hd in [(y,w/2-e,d/2-e),(y+e,w/2,d/2),(y+h-e,w/2,d/2),(y+h,w/2-e,d/2-e)]:
  c=e*.55;pts=[(-hw+c,-hd),(hw-c,-hd),(hw,-hd+c),(hw,hd-c),(hw-c,hd),(-hw+c,hd),(-hw,hd-c),(-hw,-hd+c)]
  rings.append(np.array([[x+a,yy,z+b]for a,b in pts]))
 for i in range(8):
  j=(i+1)%8;m.tri(mat,[x,y,z],rings[0][i],rings[0][j],[0,-1,0]);m.tri(mat,[x,y+h,z],rings[-1][j],rings[-1][i],[0,1,0])
  for k,(a,b) in enumerate(zip(rings,rings[1:])):
   q=(a[i]+a[j]+b[j]+b[i])/4;g=[q[0]-x,-.12 if k==0 else .12 if k==2 else 0,q[2]-z]
   m.quad(mat,a[i],a[j],b[j],b[i],g)
def salon_bottle(m,x,y,z,r,h,mat,i):
 if i%3==0:
  bevelbox(m,mat,x,y,z,r*1.65,h,r*1.45,.011)
  rod(m,'bronze',[x,y+h,z],[x,y+h+.029,z],r*.38,9)
  rod(m,'bronze',[x,y+h+.027,z],[x+r*.55,y+h+.027,z],.013,8,.009)
 elif i%3==1:
  profile(m,mat,x,y,z,[(0,r*.72),(.10*h,r*.95),(.72*h,r*.95),(.86*h,r*.59),(.94*h,r*.39),(h,r*.39)],12)
  rod(m,'bronze',[x,y+h,z],[x,y+h+.035,z],r*.43,10)
 else:jar(m,x,y,z,r,h,mat,'bronze',12)
def stock_shelves(m,x0,x1,z,ys,put,depth=.32):
 for X in [x0+.032,x1-.032]:
  for Z in [z-depth/2+.022,z+depth/2-.022]:box(m,'iron',X,FY,Z,.052,ys[-1]+.29-FY,.052)
 for j,y in enumerate(ys):
  box(m,'warm_timber',(x0+x1)/2,y-.035,z,x1-x0,.035,depth)
  box(m,'dark_timber',(x0+x1)/2,y-.048,z+depth/2-.012,x1-x0,.048,.024)
  put(x0,x1,z,y,j)
def bender():
 m=Mesh(colored=True);shell(m,'eggplant_dado','indigo_tile','aged_celadon','indigo_mosaic','iron')
 table(m,-2.10,.40,-3.0,-2.0,.86,'worn_worktop')
 for X in [-2.02,.32]:
  for Z in [-2.93,-2.07]:rod(m,'bronze',[X,.86,Z],[X,.868,Z],.023,9)
 # exact three seven-jet bench burners; real individual nozzles, brass manifolds, flame markers.
 for i,x in enumerate([-1.7,-.9,-.1]):
  box(m,'brass',x,.86,-2.525,.44,.12,.15)
  for k in range(7):
   X=x-.19+k*.063;rod(m,'bronze',[X,.98,-2.525],[X,1.035,-2.525],.027,10,.021)
   rod(m,'cool_cyan' if k%2 else 'amber_bulb',[X,1.038,-2.525],[X+.004,1.21+(k%3)*.022,-2.525],.021,8,.002)
  rod(m,'copper',[x-.22,.93,-2.43],[x+.22,.93,-2.43],.025,8)
  if i<2:line(m,'light_glass',[(x-.50,1.22,-2.52),(x,1.18,-2.52),(x+.12,1.35,-2.52)],.013,9)
 # tube rack same original x,z ranges; lower/head rest and edge restraint.
 for y,z in [(.70,-4.25),(1.90,-4.55)]: box(m,'iron',-1.90,y,z,.90,.05,.40)
 for j in range(16):
  x=-2.2+(j%8)*.09;z=-4.2-(j//8)*.15
  rod(m,'light_glass' if j%5 else 'cool_cyan',[x,.05,z],[x-.1,2.55,z-.3],.013,7)
 # Large luminous sample-tube display, retained exact source dimensions and tube positions.
 box(m,'iron',.25,1.0,-5.97,3.10,2.60,.040)
 z=-5.90
 for x,y,r,mat in [(-.75,3,.38,'safelight_glass'),(-.75,3,.26,'amber_bulb'),(1.25,2.9,.40,'violet_light'),(1.25,2.9,.18,'cool_cyan')]:ring(m,mat,x,y,z,r)
 pts=[(.25+.42*(.42 if i%2 else 1)*math.cos(i*math.tau/10+math.pi/2),3.05+.42*(.42 if i%2 else 1)*math.sin(i*math.tau/10+math.pi/2),z)for i in range(11)]
 line(m,'amber_bulb',pts,.018,7)
 line(m,'stage_lantern',[(-1.1+i*.115,2.25+math.sin(i*.9)*.16,z)for i in range(25)],.018,7)
 line(m,'cool_cyan',[(x,y,z)for x,y in[(-1,1.7),(-.4,1.95),(.1,1.55),(.7,1.95),(1.2,1.55),(1.6,1.8)]],.018,7)
 line(m,'safelight_glass',[(-1.1,1.3,z),(1.6,1.3,z)],.018,7)
 for x in [-1.2,1.7]:
  for y in [1.08,3.50]:rod(m,'bronze',[x,y,z-.008],[x,y,z+.022],.035,10)
 return m
def bunch(m,x,y,z,long,mat,seed):
 # each bundle consists of tapered stalks and actual varied leaf clusters, not cones.
 rng=np.random.default_rng(seed);tie=.035
 rod(m,'warm_timber',[x,y-.05,z],[x,y+.015,z],tie,9)
 for j in range(7):
  a=j*2.4;dx=.095*math.cos(a);dz=.095*math.sin(a)
  rod(m,mat,[x,y-.055,z],[x+dx*.7,y-long*.92,z+dz*.7],.009,6,.003)
  for k in range(3):
   t=.27+k*.22;xx=x+dx*math.sin(t*math.pi);zz=z+dz*math.sin(t*math.pi);yy=y-long*t
   # slim sculpted leaf, opposing ridges rather than chunky solid fruit.
   base=np.array([xx,yy,zz]);tip=base+np.array([dx*.80,-.095-rng.uniform(0,.04),dz*.8]);side=norm([dz,0,-dx])*(.022+rng.uniform(0,.014));mid=base*.45+tip*.55;ridge=np.zeros(3);thick=norm(np.cross(tip-base,side))*.006
   A=base;B=mid+side;C=tip;D0=mid-side;E=mid+ridge+thick;G=mid+ridge-thick
   for aa,bb in [(A,B),(B,C),(C,D0),(D0,A)]:m.tri(mat,aa,bb,E,E-mid);m.tri(mat,bb,aa,G,G-mid)
def drying():
 m=Mesh(colored=True);shell(m,'wall_dark_board','wall_warm_board','roof_board','floor_board','dark_timber')
 herbs=['dry_olive','dry_gold','dry_red','dry_sage'];rng=np.random.default_rng(582)
 for j,z in enumerate([-1.1,-2.3,-3.5,-4.7]):
  rod(m,'warm_timber',[-aside(z)+.02,3.55,z],[aside(z)-.02,3.55,z],.029,10)
  for i in range(9):
   x=-1.95+i*.47+rng.uniform(0,.12);long=.60+rng.uniform(0,.5)
   bunch(m,x,3.56,z,long,herbs[(i+j*2)%4],i+j*109)
 # exact two four-level drying racks; all twenty-four tray volumes have sculpted shallow rims.
 for x0,x1 in [(-2.2,-.45),(-.1,1.65)]:
  def fill(a,b,z,y,j):
   for i,x in enumerate([a+.32,a+.88,a+1.44]):
    rod(m,'warm_timber',[x,y,z],[x,y+.045,z],.258,16)
    rod(m,herbs[(i+j)%4],[x,y+.044,z],[x,y+.050,z],.237,16)
    for k in range(8):
     ang=k*2.399;rr=.18*math.sqrt((k+.5)/8)
     X=x+rr*math.cos(ang);Z=z+rr*math.sin(ang)
     rod(m,herbs[(i+j+k)%4],[X,y+.05,Z],[X+.042,y+.077,Z+.023],.013,5,.004)
  stock_shelves(m,x0,x1,-5.50,[.35,.80,1.25,1.70],fill,.60)
 bulb(m,-.9,2.3,-1.7);bulb(m,.6,2.45,-4.1)
 return m
def boiling():
 m=Mesh(colored=True);shell(m,'wall_dark_board','wall_warm_board','roof_board','floor_board','bronze')
 # exact counter footprint. Recessed iron charcoal grate and five clay vessels.
 box(m,'dark_timber',-.775,FY,-1.5,2.65,.755,.70)
 for x in [-1.95,-1.51,-1.07,-.63,-.19,.25]:
  box(m,'warm_timber',x,.105,-1.145,.355,.60,.028)
  box(m,'bronze',x,.685,-1.125,.07,.024,.014)
 box(m,'dark_charcoal',-.78,.78,-1.5,2.76,.06,.80)
 for i,x in enumerate([-1.85,-1.5,-1.05,-.7,-.35]):
  rod(m,'iron',[x,.84,-1.5],[x,.90,-1.5],.16,16)
  rod(m,'stove_embers',[x,.885,-1.5],[x,.900,-1.5],.143,14)
  jar(m,x,.90,-1.5,.13,.24,'red_clay','paper_stock' if i%2 else 'red_clay',14)
  rod(m,'red_clay',[x+.12,1.05,-1.5],[x+.28,1.10,-1.42],.024,8,.017)
 # brass communal kettle, curved handle and short spout in original footprint.
 profile(m,'brass',.12,.84,-1.5,[(0,.17),(.035,.21),(.19,.22),(.36,.20),(.46,.17),(.50,.13)],18)
 rod(m,'bronze',[.12,1.34,-1.5],[.12,1.38,-1.5],.13,14)
 rod(m,'brass',[.12,1.38,-1.5],[.12,1.42,-1.5],.045,10)
 line(m,'bronze',[(.12+.21*math.cos(t),1.18+.32*math.sin(t),-1.5)for t in np.linspace(0,math.pi,13)],.016,8)
 rod(m,'brass',[.30,.98,-1.4],[.44,1.02,-1.3],.025,10,.017)
 def fill(a,b,z,y,j):
  for i,x in enumerate(np.arange(a+.22,b-.12,.33)):
   r=.105+.031*((i*7+j)%5)/4;h=.26+.090*((i*3+j*2)%4)/3
   jar(m,x,y,z,r,h,['red_clay','jade_ceramic','cream_ceramic'][0 if i%5<3 else i%3],'dark_timber',10)
 stock_shelves(m,-2.35,1.80,-5.70,[.50,1.05,1.60,2.15],fill,.33)
 bulb(m,-.9,2.4,-1.9);bulb(m,0,2.9,-4.4)
 # Dynamic steam deliberately absent; preserve original STEAMS emitter externally.
 return m
def salon():
 m=Mesh(colored=True);shell(m,'old_rose','ivory_tile','aged_celadon','blush_mosaic','bronze')
 for idx,z in enumerate([-1.9,-3.9]):
  def station(q):
   box(q,'dark_timber',0,1.0,.025,1.24,1.35,.05)
   box(q,'mirror',0,1.10,.056,1.04,1.15,.022)
   for x in [-.575,.575]:
    for y in [1.15,1.5,1.85,2.20]:
     rod(q,'bronze',[x,y,.055],[x,y,.090],.043,10);rod(q,'amber_bulb',[x,y,.090],[x,y,.13],.032,10,.024)
   for x in [-.39,-.13,.13,.39]:rod(q,'amber_bulb',[x,2.30,.055],[x,2.30,.12],.038,10,.030)
   box(q,'steel',0,.86,.17,1.20,.060,.34)
   box(q,'dark_timber',0,.80,.15,1.12,.055,.30)
   for x in [-.46,.46]:box(q,'iron',x,.66,.095,.05,.14,.14)
   for j,x in enumerate(np.linspace(-.48,.37,6)):salon_bottle(q,x,.92,.16,.035,.13+.026*(j%3),['deep_wine','jade_ceramic','cream_ceramic'][j%3],j)
  transform(m,97.5,-aside(z)+.026,z,station)
  def chair(q):
   rod(q,'steel',[0,FY,0],[0,.07,0],.30,20,.29);rod(q,'steel',[0,.07,0],[0,.42,0],.07,12)
   # rounded upholstered frame, layered padding/trim. Original seat radius and height.
   bevelbox(q,'bronze',0,.42,.02,.54,.045,.56,.018);bevelbox(q,'deep_wine',0,.455,.02,.53,.105,.55,.035)
   bevelbox(q,'bronze',0,.56,-.28,.52,.61,.055,.018);bevelbox(q,'deep_wine',0,.565,-.26,.51,.605,.118,.023);bevelbox(q,'deep_wine',0,.585,-.311,.465,.565,.062,.020)
   bevelbox(q,'deep_wine',0,1.20,-.30,.26,.16,.10,.025)
   for x in [-.31,.31]:
    box(q,'steel',x,.72,-.01,.08,.06,.46);bevelbox(q,'deep_wine',x,.78,-.01,.078,.035,.43,.012);box(q,'steel',x,.5,.01,.04,.22,.06)
   box(q,'steel',0,.18,.51,.40,.04,.22)
   for y in [.72,.91,1.08]:rod(q,'deep_wine',[-.20,y,-.347],[.20,y,-.347],.0045,6)
  transform(m,-97.5,-aside(z)+1.25,z,chair)
 def fill(a,b,z,y,j):
  for i,x in enumerate(np.arange(a+.22,b-.12,.20)):
   salon_bottle(m,x,y,z,.049,.20+(i%4)*.038,['deep_wine','jade_ceramic','cream_ceramic','petrol_leather'][(i+j)%4],i+j)
 stock_shelves(m,-.60,1.90,-5.72,[1.1,1.6,2.1],fill,.32)
 bulb(m,.3,2.75,-2.6)
 return m
MODELS=[('complete-open-glass-tube-bending-workroom',bender),('complete-open-herbal-air-drying-workroom',drying),('complete-open-charcoal-herbal-boiling-workroom',boiling),('complete-open-two-station-period-barber-room',salon)]
if __name__=='__main__':
 rows=[]
 for name,fn in MODELS:
  r=fn().export(name);rows.append(r);print(name,r['bytes'],r['triangles'],flush=True)
 (D/'manifest.json').write_text(json.dumps({'scope':'Four independent complete open trapezoid interior designs. Original source role fit confirmed separately; not installed gameplay. Source runtime effects are held.', 'distinctDesignFamilies':len(rows),'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows},indent=2)+'\n')
 (D/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
