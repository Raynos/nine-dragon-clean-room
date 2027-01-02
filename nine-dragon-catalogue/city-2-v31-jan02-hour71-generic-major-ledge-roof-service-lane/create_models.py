"""Three original static cliff, rooftop and covered urban architectural role models, independent local metres; no source geometry or placements."""
from pathlib import Path
import importlib.util, math, json, numpy as np
D=Path(__file__).resolve().parent
sp=importlib.util.spec_from_file_location('geometry_material_base',D/'geometry_material_base.py');g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g);g.OUT=D/'models';g.OUT.mkdir(exist_ok=True)
Mesh=g.Mesh;beam=g.beam

for t in [
 ('ledge_cast',[.54,.46,.35],'shotcrete',.90,0),('ledge_stone',[.51,.48,.40],'shaft_mineral',.94,0),('ledge_damp',[.35,.39,.34],'wet',.91,0),('ledge_granite',[.59,.54,.45],'limestone',.92,0),('ledge_oxide',[.46,.29,.19],'iron',.78,.42),('ledge_black',[.25,.29,.28],'iron',.75,.39),('ledge_green',[.31,.43,.37],'iron',.64,.40),('ledge_trim',[.60,.46,.26],'iron',.69,.45),('ledge_panel',[.39,.42,.37],'iron',.78,.37),('ledge_cream',[.68,.64,.49],'ceramic',.77,0),
 ('watch_cast',[.47,.43,.34],'shaft_mineral',.93,0),('watch_mineral',[.56,.48,.36],'mineral_fracture',.94,0),('watch_paver',[.57,.52,.42],'limestone',.92,0),('watch_paver_soft',[.53,.49,.40],'shaft_mineral',.92,0),('watch_paver_worn',[.55,.51,.43],'limestone',.93,0),('watch_plinth',[.36,.37,.30],'wet',.93,0),('watch_warm_stone',[.59,.47,.34],'shaft_mineral',.94,0),('watch_stone_course',[.55,.46,.36],'limestone',.90,0),('watch_wet',[.40,.43,.37],'wet',.84,0),('watch_oxide',[.50,.31,.19],'iron',.78,.42),('watch_iron',[.29,.34,.32],'iron',.76,.37),('watch_green',[.36,.47,.39],'iron',.75,.36),('watch_slate',[.31,.39,.41],'iron',.78,.37),('watch_tin',[.53,.44,.35],'corrugated',.81,.27),('watch_tile',[.65,.63,.47],'glazed_tile',.74,0),('watch_wood',[.56,.39,.26],'wood',.86,0),('watch_wood_dark',[.36,.27,.19],'wood',.88,0),
 ('lane_cast',[.50,.45,.37],'rainwall',.95,0),('lane_plaster',[.55,.56,.44],'shotcrete',.94,0),('lane_brick',[.48,.31,.24],'brick',.95,0),('lane_tile',[.56,.62,.53],'glazed_tile',.76,0),('lane_soot',[.33,.33,.29],'wet',.95,0),('lane_stone',[.50,.47,.40],'limestone',.92,0),('lane_floor_worn',[.49,.46,.40],'shaft_mineral',.91,0),('lane_floor_warm',[.52,.47,.39],'limestone',.93,0),('lane_floor_smoke',[.46,.44,.39],'shaft_mineral',.93,0),('lane_wet',[.36,.39,.34],'wet',.79,0),('lane_wood',[.44,.32,.21],'wood',.91,0),('lane_green_wood',[.30,.40,.29],'wood',.90,0),('lane_dark',[.25,.29,.28],'iron',.84,.35),('lane_iron',[.39,.40,.36],'iron',.80,.35),('lane_rust',[.46,.28,.19],'iron',.80,.35),('lane_blue',[.36,.42,.46],'iron',.81,.37),('lane_green',[.33,.43,.37],'iron',.82,.34),('lane_cloth',[.25,.31,.33],'cloth',.97,0),('lane_black_cloth',[.27,.26,.24],'cloth',.97,0),('lane_room',[.56,.43,.32],'wood',.9,0)]:g.material(*t)
_base_builder=g.build_material
def rich_material(name,base,kind,rough=.88,metal=0.):
 if not name.startswith(('ledge_','watch_','lane_')) or kind not in {'iron','wood','cloth'}:
  return _base_builder(name,base,kind,rough,metal)
 N=g.N;seed=sum((i+5)*ord(t) for i,t in enumerate(name));u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N)
 coarse=g.periodic_noise(5,7,seed);mid=g.periodic_noise(18,23,seed+1);fine=g.periodic_noise(62,73,seed+2);long=g.periodic_noise(30,4,seed+3);micro=g.periodic_noise(87,93,seed+4)
 if kind=='iron':
  weather=g.smooth(np.clip((coarse*.45+mid*.55-.42)/.24,0,1));chips=g.smooth(np.clip((mid*.52+fine*.36+micro*.12-.55)/.16,0,1));rust=weather*(.28+.62*chips)
  if name in {'ledge_black','watch_iron','lane_dark','lane_iron'}:rust*=.55
  if name in {'ledge_oxide','watch_oxide','lane_rust'}:rust=np.clip(.30+rust*.88,0,1)
  pig=.93+.14*(coarse-.5)+.17*(long-.5)+.12*(fine-.5)+.10*(micro-.5)
  rgb=np.asarray(base)[None,None,:]*pig[...,None]
  under=np.array([.34,.212,.128])[None,None,:]*(.75+.45*mid[...,None]+.14*fine[...,None])
  rgb=rgb*(1-rust[...,None])+under*rust[...,None]
  h=.025*(coarse-.5)+.028*(mid-.5)+.023*(fine-.5)-.024*chips
  M=np.clip(metal*(1-.53*rust),0,1);R=np.clip(rough-.03+.09*rust+.045*(fine-.5),.12,1)
 elif kind=='wood':
  grain=g.periodic_noise(52,5,seed+5);rings=g.periodic_noise(22,3,seed+6);chip=g.smooth(np.clip((coarse*.55+mid*.45-.54)/.25,0,1))
  pig=.91+.38*(grain-.5)+.20*(rings-.5)+.19*(coarse-.5)+.10*(fine-.5)-.16*chip
  rgb=np.asarray(base)[None,None,:]*pig[...,None]
  rgb*=1+chip[...,None]*np.array([.02,.01,-.08])
  h=.045*(grain-.5)+.03*(rings-.5)+.025*(fine-.5)-.018*chip;M=np.zeros_like(h);R=np.clip(rough+.04*grain,.12,1)
 else:
  weave=.5+.25*np.cos(2*np.pi*40*u)+.25*np.sin(2*np.pi*42*v);fold=.50+.5*np.sin(2*np.pi*(4*u+.16*np.sin(2*np.pi*v)))
  pig=.91+.19*(coarse-.5)+.12*(mid-.5)+.09*(weave-.5)+.07*(fold-.5)
  rgb=np.asarray(base)[None,None,:]*pig[...,None];h=.032*(mid-.5)+.015*(fold-.5)+.009*(weave-.5);M=np.zeros_like(h);R=np.full_like(h,rough)
 rgb=g.seam_regularize(rgb);h=g.seam_regularize(h);dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.5;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.5
 normal=g.seam_regularize(np.stack([-dx*8,-dy*8,np.ones_like(h)],axis=-1));normal/=np.linalg.norm(normal,axis=2,keepdims=True);normal=normal*.5+.5
 ao=np.clip(.95+.10*(coarse-.5)-.06*(mid-.5),.79,1);orm=g.seam_regularize(np.stack([ao,R,M],axis=-1))
 g.MAT[name]={'base':g.png(rgb),'normal':g.png(normal),'orm':g.png(orm)}
 def sm(a):return [float(np.abs(a[:,0]-a[:,-1]).mean()),float(np.abs(a[0]-a[-1]).mean())]
 g.QA[name]={'baseRepeatSeamMean':sm(rgb),'normalRepeatSeamMean':sm(normal),'ormRepeatSeamMean':sm(orm),'size':[N,N]}
g.build_material=rich_material

def box(m,ma,x0,x1,y0,y1,z0,z1):
 if x1>x0 and y1>y0 and z1>z0:m.box(ma,[x0,y0,z0],[x1,y1,z1])

def oct_box(m,ma,x0,x1,y0,y1,z0,z1,r=.045):
 # Chamfered corners, bottom/top rings with inset for fabric/iron cast forms.
 r=min(r,(x1-x0)*.2,(z1-z0)*.2,(y1-y0)*.28)
 def ring(y,inset):
  a,b=x0+inset,x1-inset;c,d=z0+inset,z1-inset;q=max(.008,r-inset*.32)
  return np.array([[a+q,y,c],[b-q,y,c],[b,y,c+q],[b,y,d-q],[b-q,y,d],[a+q,y,d],[a,y,d-q],[a,y,c+q]])
 R=[ring(y0,r*.42),ring(y0+r*.55,0),ring(y1-r*.55,0),ring(y1,r*.42)]
 for i,(A,B) in enumerate(zip(R[:-1],R[1:])):
  mid=(A.mean(0)+B.mean(0))/2
  for k in range(8):l=(k+1)%8;m.quad(ma,A[k],A[l],B[l],B[k],(A[k]+A[l]+B[k]+B[l])/4-mid)
 for A,n in [(R[0],[0,-1,0]),(R[-1],[0,1,0])]:
  for k in range(8):m.tri(ma,A.mean(0),A[k],A[(k+1)%8],n)

def local(m,child,cx,cz,angle,dy=0):
 # Rigid Y rotation preserving indices; generic authored material coordinates stay local.
 g.orient_into(m,child,angle,cx,cz,dy)

def sloped_z(m,ma,x0,x1,z0,z1,y0,y1,th):
 A=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1]]
 B=[[x,y+th,z]for x,y,z in A]
 m.quad(ma,A[0],A[3],A[2],A[1],[0,-1,0]);m.quad(ma,*B,[0,1,0])
 for i in range(4):
  j=(i+1)%4;guide=np.array(A[i])+np.array(A[j])-np.array(A[(i+2)%4])-np.array(A[(i+3)%4]);m.quad(ma,A[i],A[j],B[j],B[i],guide)
def paver_floor(m,ma,x0,x1,z0,z1,y,nx,nz,base,th=.08):
 # Broad pressed backing keeps tiny bevel/gap seams structurally closed.
 box(m,base,x0,x1,y-th-.09,y-th,z0,z1)
 for i in range(nx):
  for k in range(nz):
   x=x0+(x1-x0)*i/nx;X=x0+(x1-x0)*(i+1)/nx;z=z0+(z1-z0)*k/nz;Z=z0+(z1-z0)*(k+1)/nz
   mat=ma[(i*7+k*5+i//3)%len(ma)]
   oct_box(m,mat,x+.006,X-.006,y-th,y,z+.006,Z-.006,.018)

def guard(m,points,material='ledge_black',height=1.08):
 for A,B in zip(points[:-1],points[1:]):
  A=np.array(A,float);B=np.array(B,float);n=max(1,int(np.linalg.norm(B-A)/1.45));v=(B-A)/n
  for h in [.52,height]:m.rod(material,A+[0,h,0],B+[0,h,0],.032,8)
  for k in range(n+1):
   p=A+k*v;m.rod(material,p,p+[0,height,0],.044,8)
   box(m,material,p[0]-.072,p[0]+.072,p[1]-.006,p[1]+.046,p[2]-.072,p[2]+.072)

def ledge():
 m=Mesh();W=8.7;X=W/2;Z=5.7;H=5.8
 # Complete cast anchor wall with mineral relief bays; deep visual back and closed industrial portal.
 box(m,'ledge_cast',-X,X,-1.36,0,-1.15,.1)
 box(m,'ledge_cast',-X,-1.60,0,H,-1.15,.11);box(m,'ledge_cast',1.60,X,0,H,-1.15,.11);box(m,'ledge_cast',-1.6,1.60,3.14,H,-1.15,.11)
 # Coherent heavy course detail and aged damp toe, not alternating bright tiles.
 for e in [-1,1]:
  a,b=(-X,-1.7) if e<0 else (1.7,X)
  box(m,'ledge_damp',a,b,0,.70,.108,.18)
  for y in [.7,2.12,3.68,5.15]:box(m,'ledge_stone',a,b,y,y+.075,.13,.22)
  for i in range(5):
   y=.76+i*.94
   for k in range(3):
    x=a+(b-a)*(k+.08*(i%2))/3;xx=a+(b-a)*(k+1+.08*(i%2))/3
    if xx>b:xx=b
    if xx-x>.05:oct_box(m,'ledge_stone' if (i+k)%3 else 'ledge_cast',x+.012,xx-.012,y+.06,y+.88,.11,.185,.02)
 for z in [-.94,-.18]:oct_box(m,'ledge_stone',-X-.16,X+.16,H-.21,H+.12,z-.19,z+.19,.04)
 # Real door frame, solid fixed closed leaves; no moving mechanism or functional controls.
 for x in [-1.61,1.61]:
  oct_box(m,'ledge_black',x-.20,x+.20,.02,3.50,.08,.42,.052)
  oct_box(m,'ledge_oxide',x-.10,x+.10,.09,3.35,.37,.47,.024)
 oct_box(m,'ledge_black',-1.81,1.81,3.10,3.49,.09,.45,.04)
 for e in [-1,1]:
  a,b=(-1.45,-.023)if e<0 else (.023,1.45)
  oct_box(m,'ledge_panel',a,b,.075,3.04,.04,.24,.046)
  for y in [.17,1.07,2.0,2.82]:
   box(m,'ledge_black',a+.04,b-.04,y,y+.13,.23,.35)
   for x in np.linspace(a+.13,b-.13,5):m.rod('ledge_trim',[x,y+.065,.34],[x,y+.065,.378],.032,7)
  for x in np.linspace(a+.20,b-.17,4):box(m,'ledge_green',x-.044,x+.044,.24,2.89,.245,.285)
  for y in [1.13,1.52]:
   m.rod('ledge_trim',[e*.14,y,.24],[e*.14,y,.36],.052,10)
 # fixed separate staff shutter, lip and frame to side.
 oct_box(m,'ledge_black',2.68,3.60,.03,2.20,.21,.34,.03)
 oct_box(m,'ledge_green',2.78,3.50,.08,2.12,.34,.42,.026)
 for x in np.linspace(2.85,3.44,6):box(m,'ledge_panel',x-.026,x+.026,.18,2.03,.419,.443)
 # returned cylindrical industrial service duct; collars and enclosed termination solids.
 p=np.array([[-3.79,4.34,-.25],[-3.79,4.34,.20],[-3.65,4.34,.53],[-3.18,4.34,.79],[-2.80,4.34,.84],[2.80,4.34,.84],[3.18,4.34,.79],[3.65,4.34,.53],[3.79,4.34,.20],[3.79,4.34,-.25]])
 for i,(a,b) in enumerate(zip(p[:-1],p[1:])):m.rod('ledge_green',a,b,.36,18)
 for x in [-2.75,-1.02,1.02,2.75]:
  m.rod('ledge_black',[x-.07,4.34,.84],[x+.07,4.34,.84],.405,18)
  beam(m,'ledge_black',[x,4.34,.78],[x,4.34,.11],.14,.13)
 oct_box(m,'ledge_black',.65,1.64,H-.10,H+.82,-.62,.42,.05)
 m.rod('ledge_trim',[1.14,H+.29,.40],[1.14,H+.29,.65],.24,16)
 # Deep water-cut landing and massive paired struts anchored into broad wall foot.
 box(m,'ledge_cast',-X,X,-.57,-.15,.10,Z)
 paver_floor(m,['ledge_granite','ledge_granite','ledge_granite','ledge_stone'],-X,X,.11,Z,.0,10,8,'ledge_damp',.12)
 for x in [-3.03,3.03]:
  box(m,'ledge_black',x-.19,x+.19,-.78,-.52,-.79,Z-.11)
  for y in [-.81,-.54]:box(m,'ledge_oxide',x-.28,x+.28,y,y+.075,-.75,Z-.11)
  beam(m,'ledge_black',[x,-.69,Z-.95],[x,-4.34,-.80],.24,.28)
  beam(m,'ledge_oxide',[x,-.70,1.18],[x,-3.78,-.75],.17,.18)
  oct_box(m,'ledge_cast',x-.48,x+.48,-4.68,-3.79,-1.64,-.60,.058)
 guard(m,[[-X+.05,0,2.6],[-X+.05,0,Z-.10],[X-.05,0,Z-.10],[X-.05,0,.2]])
 return m

def roof_watch():
 m=Mesh();start=-13.8;top=9.2;H=8.8;W=3.25;n=44
 # Broad continuous masonry mass retains the old stair and roof landing without inventing holes.
 for i in range(n):
  a=start+(top-start)*i/n;b=start+(top-start)*(i+1)/n;y=H*(i+1)/n
  box(m,'watch_mineral',a,b,-.55,y-.105,-W/2,W/2)
  for k in range(12):
   lo=k*.76-.55;hi=min(y-.115,lo+.735)
   if hi>lo+.06:oct_box(m,'watch_cast' if (i+k)%11==0 else 'watch_mineral',a+.004,b-.004,lo,hi,W/2-.12,W/2+.07,.018)
  oct_box(m,'watch_paver' if i%5 else 'watch_paver_soft',a+.004,b-.004,y-.105,y,-W/2+.025,W/2-.025,.019)
  box(m,'watch_oxide' if i%6==0 else 'watch_iron',a+.012,a+.060,y-.002,y+.018,-W/2+.085,W/2-.085)
  # side weatherproof post anchored below each rising tread, not in walking core
  if i%4==0:
   x=(a+b)*.5
   m.rod('watch_green',[x,y,W/2-.042],[x,y+1.07,W/2-.042],.040,8)
   m.rod('watch_green',[x,y,-W/2+.042],[x,y+1.07,-W/2+.042],.040,8)
 for e in [-1,1]:
  for h in [.57,1.07]:
   m.rod('watch_green',[start+.1,h+.10,e*(W/2-.042)],[top,H+h,e*(W/2-.042)],.035,10)
 # Weathered masonry hierarchy along both existing route side faces; warm board-formed big courses
 # and a dark base plus sparse large bearing buttresses, not a pale continuous gray ramp.
 for e in [-1,1]:
  z0=e*W/2
  near=z0-.15 if e>0 else z0-.16;far=z0+.14 if e>0 else z0+.16
  for k in range(10):
   lo=-.52+k*.88;hi=lo+.852
   a=max(start,start+(top-start)*((lo+.09)/H));a=min(top-.08,a)
   for j,x in enumerate(np.arange(a,top,1.85)):
    x=float(x);X=min(top,x+1.83);maxY=(x-start)/(top-start)*H+.18
    b=min(hi,maxY-.12)
    if X-x<.05 or b-lo<.055:continue
    mat='watch_plinth' if k==0 else 'watch_warm_stone' if (j*5+k)%9==2 else 'watch_stone_course'
    oct_box(m,mat,x+.008,X-.008,lo,b,near,far,.035)
  # Disciplined structural vertical bearing anchors are visibly thicker at ground and end short of stairs.
  for x in np.arange(start+3.2,top-.2,4.25):
   h=(x-start)/(top-start)*H-.20
   if h<.5:continue
   for k in range(7):
    lo=-.54+k*.85;hi=min(h,lo+.825)
    if hi-lo<.06:continue
    outer=z0+e*(.45-.20*min(1,k/6))
    a,b=sorted([z0-e*.04,outer])
    oct_box(m,'watch_plinth' if k==0 else 'watch_warm_stone',x-.31,x+.31,lo,hi,a,b,.035)
   x=float(x); a,b=sorted([z0-e*.04,z0+e*.33]);oct_box(m,'watch_stone_course',x-.38,x+.38,h-.20,h+.06,a,b,.03)
 # substantial source-inspired upper roof landing, real clear cross route at room front and lower entry.
 box(m,'watch_cast',top,top+8.5,-.55,H-.18,-W/2,5.6)
 paver_floor(m,['watch_paver','watch_paver_worn','watch_paver_soft','watch_paver'],top,top+8.5,-W/2,5.6,H,11,9,'watch_cast',.13)
 paver_floor(m,['watch_paver','watch_paver_soft','watch_paver'],start-2.2,start,-W/2,W/2,0,3,4,'watch_cast',.10)
 # Complete exposed retaining faces below roof, real warm continuous course panels, deep base and tapered buttress pairs.
 for x0,x1,z in [(top,top+8.5,-W/2),(top,top+8.5,5.6)]:
  e=-1 if z<0 else 1
  for k in range(11):
   lo=-.53+k*.86;hi=min(H-.19,lo+.833)
   if hi<lo+.06:continue
   for j,x in enumerate(np.arange(x0-.0,x1,1.50)):
    x=float(x);xx=min(x1,x+1.48)
    if xx-x<.08:continue
    a,b=sorted([z-e*.09,z+e*.12]);mat='watch_plinth' if k==0 else 'watch_stone_course' if (j+k)%4 else 'watch_warm_stone'
    oct_box(m,mat,x+.006,xx-.006,lo,hi,a,b,.025)
  for x in [x0+.52,x0+3.64,x1-.52]:
   for k in range(10):
    lo=-.53+k*.87;hi=lo+.846;outer=z+e*(.50-.20*k/9);a,b=sorted([z-e*.02,outer]);oct_box(m,'watch_plinth' if k==0 else 'watch_warm_stone',x-.37,x+.37,lo,hi,a,b,.035)
   a,b=sorted([z-e*.02,z+e*.38]);oct_box(m,'watch_stone_course',x-.42,x+.42,H-.43,H-.16,a,b,.035)
  for y in [2.17,5.20,H-.20]:
   a,b=sorted([z-e*.06,z+e*.17]);box(m,'watch_warm_stone',x0,x1,y-.10,y+.075,a,b)
 # end face long distinct horizontal rotated trim and dark footing.
 x=top+8.5
 for k in range(11):
  lo=-.53+k*.86;hi=min(H-.19,lo+.83)
  if hi-lo<.06:continue
  for j,z in enumerate(np.arange(-W/2,5.6,1.10)):
   z=float(z);end=min(5.60,z+1.075)
   if end-z<.08:continue
   oct_box(m,'watch_plinth' if k==0 else ('watch_stone_course' if (j+k)%4 else 'watch_warm_stone'),x-.08,x+.13,lo,hi,z+.007,end-.007,.025)
 for z in [-W/2+.52,1.93,5.08]:
  for k in range(10):
   lo=-.53+k*.87;hi=lo+.84;oct_box(m,'watch_warm_stone' if k else 'watch_plinth',x-.065,x+.56-.22*k/9,lo,hi,z-.40,z+.40,.04)
 # Heavy parapet/coping around elevated rear and isolated outer edge. Opening to stair is real.
 for a,b,z in [(top,top+8.5,5.4),(top,top+8.5,-W/2+.1)]:
  box(m,'watch_iron',a,b,H-.01,H+.72,z-.10,z+.10);box(m,'watch_paver',a-.02,b+.02,H+.72,H+.84,z-.16,z+.16)
  for x in np.linspace(a+.10,b-.10,7):box(m,'watch_oxide',x-.045,x+.045,H+.10,H+.74,z-.13,z+.13)
 # Raised louvered service room at side of landing, built as complete pass-through shell and doors both ends.
 a=top+.62;b=top+6.18;z0=.78;z1=4.95;y=H+.02;h=2.82
 box(m,'watch_wood',a,b,y-.03,y+.095,z0,z1)
 # rear and front are solid aged paneling except long louvred front wide aperture.
 for z in [z0,z1]:
  box(m,'watch_tile',a+.08,b-.08,y,y+.70,z-.08,z+.08)
  if z==z1:box(m,'watch_iron',a+.08,b-.08,y+.70,y+h,z-.08,z+.08)
  else:
   box(m,'watch_iron',a+.08,a+1.04,y+.70,y+h,z-.08,z+.08)
   box(m,'watch_iron',b-1.0,b-.08,y+.70,y+h,z-.08,z+.08)
   box(m,'watch_tin',a+1.04,b-1.0,y+2.06,y+h,z-.08,z+.08)
   for i in range(7):
    q=a+1.15+(b-a-2.2)*(i/7);j=a+1.15+(b-a-2.2)*((i+1)/7)
    box(m,'watch_green',q,j,y+.72,y+.87,z-.12,z+.14)
   for k in range(6):
    q=y+.92+k*.176
    # individually tilted long slats with real gaps, directly visible from roof route.
    sloped_z(m,'watch_green',a+1.10,b-1.08,z-.11,z+.12,q+.045,q+.13,.050)
   for k in range(4):
    x=a+1.12+(b-a-2.2)*k/3
    box(m,'watch_oxide',x-.04,x+.04,y+.70,y+2.12,z-.14,z+.15)
 # End walls divide true openings aligned along longitudinal hut centre path.
 cm=(z0+z1)/2;dh=.86
 for x in [a,b]:
  box(m,'watch_iron',x-.10,x+.10,y,y+h,z0,cm-dh)
  box(m,'watch_iron',x-.10,x+.10,y,y+h,cm+dh,z1)
  box(m,'watch_tin',x-.10,x+.10,y+2.26,y+h,cm-dh,cm+dh)
  for z in [cm-dh,cm+dh]:oct_box(m,'watch_oxide',x-.16,x+.16,y,y+2.31,z-.052,z+.052,.025)
  box(m,'watch_wood',x-.14,x+.14,y+2.26,y+2.35,cm-dh,cm+dh)
  box(m,'watch_oxide',x-.18,x+.18,y+.08,y+.115,cm-dh+.05,cm+dh-.05)
 # broad weathered roof overhang: two sloped tin roof leaves and seam ribs.
 xa=a-.22;xb=b+.22;mid=(z0+z1)/2
 sloped_z(m,'watch_tin',xa,xb,z0-.22,mid,y+h+.04,y+h+.60,.13)
 sloped_z(m,'watch_tin',xa,xb,mid,z1+.22,y+h+.60,y+h+.04,.13)
 for x in np.arange(xa+.12,xb,.22):
  m.rod('watch_oxide',[float(x),y+h+.065,z0-.24],[float(x),y+h+.62,mid],.025,6)
  m.rod('watch_oxide',[float(x),y+h+.62,mid],[float(x),y+h+.065,z1+.24],.025,6)
 m.rod('watch_iron',[xa-.04,y+h+.64,mid],[xb+.04,y+h+.64,mid],.052,9)
 # True closed triangular gable infills beneath the two roof leaves instead of a false open roof.
 for x in [a,b]:
  lo=x-.09;hi=x+.09
  A=np.array([[lo,y+h-.025,z0-.04],[lo,y+h+.102,z0-.04],[lo,y+h+.625,mid],[lo,y+h+.102,z1+.04],[lo,y+h-.025,z1+.04]])
  B=A.copy();B[:,0]=hi
  m.ring('watch_tin',A,B,A.mean(0),B.mean(0))
  for z in [z0+.10,z1-.10]:
   beam(m,'watch_wood_dark',[x,y+h+.02,z],[x,y+h+.56,mid],.078,.075)
 
 # External service platforms at upper two-grade landing, clear through doors. Actual fixed infrastructure furniture kept at wall.
 for z in [z0+.33,z1-.32]:
  oct_box(m,'watch_wood_dark',a+1.18,b-1.25,y+.12,y+.74,z-.13,z+.13,.025)
  box(m,'watch_wood',a+1.12,b-1.19,y+.74,y+.82,z-.24,z+.24)
 return m

def lane():
 m=Mesh();L=30.;H=7.2;inner=-2.83;outer=2.72;doorCenters=[3.1,8.1,12.7,17.1,21.9,26.5];openCenter=17.1;half=.69
 # Long continuous rough dressed stone path, recessed centre channel, same floor all the way through.
 for a,b in [(inner+.06,-.26),(.26,outer-.08)]:
  box(m,'lane_soot',0,L,-.22,-.018,a,b)
  for k in range(4):
   z0=a+(b-a)*k/4;z1=a+(b-a)*(k+1)/4
   x=0;i=0
   while x<L-.025:
    w=(.58+.17*((i*11+k*3)%5)) if i else (.43+.16*(k%3));X=min(L,x+w)
    if L-X<.15:X=L
    mat=['lane_stone','lane_stone','lane_floor_worn','lane_floor_warm','lane_stone','lane_floor_smoke','lane_floor_warm'][(i*3+k*5)%7]
    oct_box(m,mat,x+.004,X-.004,-.08,0,z0+.004,z1-.004,.013)
    x=X;i+=1
 box(m,'lane_soot',0,L,-.22,-.16,-.26,.26)
 for e in [-1,1]:box(m,'lane_wet',0,L,-.15,-.03,e*.18-.041,e*.18+.041)
 # masonry occupied wall divided by actual old closed domestic thresholds and one through room.
 at=0
 for i,c in enumerate(doorCenters):
  a=c-half;b=c+half;mat=['lane_cast','lane_plaster','lane_brick','lane_cast','lane_tile','lane_plaster'][i]
  box(m,mat,at,a,-.13,4.3,inner-.35,inner)
  box(m,mat,a,b,2.32,4.3,inner-.35,inner)
  box(m,'lane_soot',at,a,-.06,.73,inner,inner+.035)
  for x in [a,b]:oct_box(m,'lane_green_wood' if c==openCenter else 'lane_wood',x-.085,x+.085,.01,2.40,inner-.09,inner+.07,.021)
  box(m,'lane_wood',a-.085,b+.085,2.30,2.44,inner-.09,inner+.075)
  if c!=openCenter:
   # Shut boarded leaves and offset repair planks.
   box(m,'lane_wood',a+.045,b-.045,.02,2.29,inner-.04,inner+.037)
   for k in range(5):
    x=a+.055+(2*half-.11)*k/5;X=a+.055+(2*half-.11)*(k+1)/5
    box(m,'lane_green_wood' if (k+i)%5==0 else 'lane_wood',x+.006,X-.006,.12,2.18,inner+.031,inner+.069)
   for y in [.33,1.57]:box(m,'lane_dark',a+.075,b-.075,y,y+.085,inner+.07,inner+.113)
  else:
   # independent open room recess with old warm wooden back and side walls.
   z=inner-2.22;X=c+1.13;x=c-1.13
   box(m,'lane_room',x,X,-.14,0,z,inner-.07)
   box(m,'lane_room',x,X,0,2.75,z-.08,z)
   box(m,'lane_brick',x-.07,x,0,2.75,z,inner-.08);box(m,'lane_brick',X,X+.07,0,2.75,z,inner-.08)
   box(m,'lane_wood',x,X,2.75,2.88,z,inner-.08)
   for k in range(6):
    q=x+(X-x)*k/6;box(m,'lane_green_wood' if k%3==1 else 'lane_room',q+.013,q+(X-x)/6-.012,.12,2.61,z,z+.034)
  at=b
 box(m,'lane_cast',at,L,-.13,4.3,inner-.35,inner)
 # Upper outer wall, recessed black windows with old boards; no emissive false source.
 box(m,'lane_soot',0,L,4.3,H,inner-.40,inner-.12)
 box(m,'lane_iron',0,L,4.20,4.35,inner-.12,inner+.09)
 for k,x in enumerate(np.arange(1.6,L,3.15)):
  x=float(x);oct_box(m,'lane_dark',x-.44,x+.44,5.05,6.26,inner-.12,inner-.02,.027)
  for j in range(3):
   if (k+j)%4:box(m,'lane_wood',x-.53,x+.53,5.08+j*.39,5.40+j*.39,inner-.015,inner+.07)
 # Pilasters and exposed long service pipes along the masonry shell.
 for x in [1.7,6.2,10.8,15.15,19.7,24.2,28.4]:
  box(m,'lane_soot',x-.16,x+.16,0,H-.06,inner,inner+.14)
  m.rod('lane_dark',[x+.23,.02,inner+.12],[x+.23,H-.09,inner+.12],.048,8)
  for y in [1.7,3.3,5.8]:m.rod('lane_rust',[x+.23,y-.035,inner+.12],[x+.23,y+.045,inner+.12],.075,8)
 # Outer patched tin wall, selected one large opening to air; irregular physically separate corrugated panels.
 lo,hi=11.20,13.85;mat=['lane_iron','lane_blue','lane_rust','lane_green','lane_wood']
 for a,b in [(0,lo),(hi,L)]:
  x=a;k=0
  while x<b-.10:
   w=.61+.095*((k*7)%5);X=min(b,x+w);h=3.9+.23*(k%4);z=outer+.035*(k%2);m0=mat[(k//3+int(a))%len(mat)] if k%7 else 'lane_iron'
   box(m,m0,x+.013,X-.008,0,h,z,z+.072)
   if m0!='lane_wood':
    for q in np.arange(x+.10,X-.06,.15):m.rod(m0,[float(q),.08,z-.014],[float(q),h-.06,z-.014],.018,6)
   x=X;k+=1
  for y in [.53,1.85,3.22]:box(m,'lane_dark',a,b,y,y+.08,outer+.08,outer+.16)
 for x in [lo,hi]:oct_box(m,'lane_wood',x-.07,x+.07,.02,4.2,outer-.06,outer+.12,.025)
 box(m,'lane_wood',lo,hi,3.20,3.43,outer-.06,outer+.13)
 # Upper horizontal canvas folds and structural roof sectors. Nothing emits; exterior gap remains open.
 for a,b in [(0,lo),(hi,L)]:
  for x in np.arange(a,b,.71):
   X=min(x+.69,b);x=float(x)
   rings=[]
   for j in range(6):
    t=j/5;yy=4.03+(H-.10-4.03)*t+.10*(1-t)*math.sin(x*.71)
    zz=outer+.31*t-.16*math.sin(t*math.pi)+.035*math.sin(t*3.1+x)
    rings.append(np.array([[x,yy,zz],[X,yy+.012,zz+.012],[X,yy+.012,zz+.044],[x,yy,zz+.035]]))
   ma='lane_cloth' if int(x*7)%3 else 'lane_black_cloth'
   for A,B in zip(rings[:-1],rings[1:]):
    for j in range(4):
     k=(j+1)%4;guide=(A[j]+A[k]+B[j]+B[k])/4-(A.mean(0)+B.mean(0))/2;m.quad(ma,A[j],A[k],B[k],B[j],guide)
   for A,n0 in [(rings[0],[0,-1,0]),(rings[-1],[0,1,0])]:
    for j in range(4):m.tri(ma,A.mean(0),A[j],A[(j+1)%4],n0)
 for x in np.arange(.26,L,3.75):
  box(m,'lane_dark',x-.075,x+.075,0,H,outer+.12,outer+.25)
  beam(m,'lane_dark',[x,H-.14,inner],[x,H-.14,outer+.18],.12,.16)
 # Concrete overhead slab with narrow open exterior strip and battered timber cross ledges; main aisle still unobstructed.
 box(m,'lane_cast',0,L,H-.09,H+.25,inner-.43,1.78)
 for a in [5.2,22.05]:
  for z in np.arange(inner+.30,outer-.2,.26):
   box(m,'lane_wood',a,a+2.75,4.89,4.98,float(z),float(z)+.18)
 # End wall has a genuine opening in the static base shell.
 doorW=1.65;box(m,'lane_brick',L,L+.31,0,4.8,inner-.35,-doorW/2)
 box(m,'lane_brick',L,L+.31,0,4.8,doorW/2,outer+.24)
 box(m,'lane_brick',L,L+.31,2.50,4.8,-doorW/2,doorW/2)
 for z in np.arange(inner,outer+.12,.60):box(m,'lane_wood',L+.04,L+.12,4.8,H-.04,float(z)+.012,min(float(z)+.56,outer+.2))
 # empty bracket silhouettes; no working light, illumination or emission.
 for i,x in enumerate(np.linspace(1.1,L-1.2,16)):
  x=float(x);e=(-1 if i%2 else 1)
  z=inner+.11 if e>0 else outer-.09
  box(m,'lane_rust',x-.05,x+.05,2.39,2.80,z-.027,z+.027)
  p=[x,2.72,z];q=[x,2.81,z+.36*e];r=[x,2.61,z+.42*e]
  m.rod('lane_dark',p,q,.025,7);m.rod('lane_dark',q,r,.025,7)
  m.rod('lane_rust',[x,2.47,z],q,.017,6)
 return m
spec=[('cantilevered-weathered-cliff-industrial-portal-landing-and-returned-overhead-duct',ledge),('long-side-grade-roof-service-terrace-and-through-louvered-shed-with-exposed-stair',roof_watch),('long-covered-patched-metal-urban-lane-and-boarded-homes-with-real-recess-and-air-gap',lane)]
rows=[f().export(n)for n,f in spec]
out={'scope':'Three independently authored generic static major environment assemblies in independent local metres. No source geometry, source fit, source collision, functional machinery, route activation or game install.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows}
(D/'manifest.json').write_text(json.dumps(out,indent=2)+chr(10));(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+chr(10));print([(r['file'],r['triangles'],r['bytes'])for r in rows])
