"""Independent period industrial laundry furnishings, generic local metres.
No original source geometry, source identifiers, fit coordinates or room assets.
"""
from pathlib import Path
import numpy as np,math,random,io,json
from PIL import Image
from fixture_common import Mesh,mat,Mats
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
for n,b,k,r,m in [
 ('iron_black',(.19,.21,.19),'metal',.61,.60),('steel_dull',(.35,.36,.34),'metal',.55,.58),('bronze_dark',(.36,.24,.12),'metal',.58,.62),('copper_aged',(.55,.28,.14),'metal',.59,.70),('copper_polished',(.62,.37,.22),'metal',.42,.68),('brass_rubbed',(.61,.47,.24),'metal',.44,.70),('enamel_cream',(.76,.70,.57),'enamel',.58,.05),('rubber_bakelite',(.16,.11,.085),'leather',.65,.10),('dial_ink',(.10,.095,.078),'paper',.75,0),
 ('linen_press',(.67,.62,.52),'burlap',.90,0),('linen_ivory',(.74,.72,.63),'burlap',.91,0),('linen_sand',(.65,.58,.46),'burlap',.90,0),('linen_olive',(.40,.47,.35),'burlap',.90,0),('linen_russet',(.56,.24,.19),'burlap',.90,0),('linen_indigo',(.30,.39,.49),'burlap',.90,0),('linen_charcoal',(.30,.31,.28),'burlap',.91,0)
]:mat(n,b,k,r,m)
def png(a):
 b=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(b,format='PNG',optimize=True);return b.getvalue()
def bespoke():
 N=384;Y,X=np.mgrid[0:N,0:N].astype(float);X/=N;Y/=N
 def smooth(seed,nx,ny):
  rng=np.random.default_rng(seed);a=rng.random((ny,nx));u=X*nx;v=Y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t);return (1-s)*(1-t)*a[j%ny,i%nx]+s*(1-t)*a[j%ny,(i+1)%nx]+(1-s)*t*a[(j+1)%ny,i%nx]+s*t*a[(j+1)%ny,(i+1)%nx]
 def maps(rgb,h):
  dy,dx=np.gradient(h);nm=np.stack([-dx*1.8,-dy*1.8,np.ones_like(dx)],-1);nm/=np.linalg.norm(nm,axis=-1,keepdims=True);return png(rgb),png(nm*.5+.5)
 gb=smooth(51,17,13);oxide=smooth(52,7,11);tiny=smooth(53,60,70)
 for n,col in [('copper_aged',[.55,.31,.20]),('copper_polished',[.66,.39,.24]),('bronze_dark',[.32,.24,.15]),('brass_rubbed',[.61,.47,.28]),('steel_dull',[.39,.41,.40]),('iron_black',[.23,.26,.25])]:
  col=np.array(col);mask=np.clip((oxide+.27*gb-.58)*1.4,0,.48) if 'copper' in n else np.clip((oxide-.65)*.8,0,.22)
  pat=np.array([.23,.39,.34]) if 'copper' in n else np.array([.35,.27,.20]);br=.015*np.sin(X*math.tau*71+.17*np.sin(Y*math.tau*5));rgb=col*(1-mask[...,None])+pat*mask[...,None];rgb+=(br+.075*(gb-.5)+.032*(tiny-.5))[...,None];Mats[n]['textures']=maps(rgb,br*.25+mask*.04)
 weave=.018*np.sin(X*math.tau*151)+.015*np.sin(Y*math.tau*167);fade=smooth(31,10,11)
 for n,col in [('linen_press',[.68,.64,.55]),('linen_ivory',[.75,.72,.64]),('linen_sand',[.63,.57,.48]),('linen_olive',[.40,.47,.35]),('linen_russet',[.54,.25,.22]),('linen_indigo',[.31,.39,.50]),('linen_charcoal',[.30,.33,.31])]:
  rgb=np.array(col)+(weave+.085*(fade-.5))[...,None]
  # A small irregular woven border and hand-worked stripe, only for dyed linen.
  if n in ('linen_indigo','linen_russet','linen_olive'):
   stripe=(abs((Y%1)-.06)<.012)|(abs((Y%1)-.10)<.005);rgb+=stripe[...,None]*np.array([.065,.06,.045])
  Mats[n]['textures']=maps(rgb,weave*.7)
bespoke()
def box(s,m,a,b,e=.01):s.box(m,a,b,e)
def rod(s,m,a,b,r=.015,N=16):s.rod(m,a,b,r,N)
def lathe(s,m,x,z,prof,N=32):s.lathe(m,x,z,prof,N)
def curve(s,m,pts,r=.013,N=12):
 pts=np.asarray(pts,float);closed=np.linalg.norm(pts[0]-pts[-1])<1e-8
 if closed:pts=pts[:-1]
 count=len(pts);rings=[];nr=[];last=None
 for i,c in enumerate(pts):
  t=pts[(i+1)%count if closed else min(i+1,count-1)]-pts[(i-1)%count if closed else max(i-1,0)];t/=np.linalg.norm(t)
  if last is None:
   ref=np.eye(3)[int(np.argmin(abs(t)))];q=np.cross(t,ref);q/=np.linalg.norm(q)
  else:
   q=last-t*np.dot(last,t)
   if np.linalg.norm(q)<.01:
    ref=np.eye(3)[int(np.argmin(abs(t)))];q=np.cross(t,ref)
   q/=np.linalg.norm(q)
  last=q;v=np.cross(t,q);n=np.array([q*math.cos(k*math.tau/N)+v*math.sin(k*math.tau/N)for k in range(N)]);nr.append(n);rings.append(c+r*n)
 def smoothtri(a,b,c,n):
  n=np.array(n);face=np.cross(b-a,c-a);face/=max(np.linalg.norm(face),1e-12)
  if face@n.mean(0)<0:b,c=c,b;n=n[[0,2,1]];face=-face
  for i in range(3):
   if face@n[i]<.12:n[i]=face
  s.tri(m,a,b,c,n)
 for k in range(count if closed else count-1):
  kk=(k+1)%count
  for j in range(N):
   jj=(j+1)%N
   smoothtri(rings[k][j],rings[k][jj],rings[kk][jj],[nr[k][j],nr[k][jj],nr[kk][jj]])
   smoothtri(rings[k][j],rings[kk][jj],rings[kk][j],[nr[k][j],nr[kk][jj],nr[kk][j]])
 if not closed:
  s.triangulate_ring(m,rings[0],pts[0]-pts[1]);s.triangulate_ring(m,rings[-1],pts[-1]-pts[-2])
def iron(s,cx,cz):
 # Tapered closed cast iron shoe, dark taper handle and curved cord.
 outline=[(-.092,-.103),(.092,-.103),(.094,.018),(.058,.093),(0,.142),(-.058,.093),(-.094,.018)]
 def prism(m,levels):
  rings=[]
  for y,scale in levels:rings.append(np.array([[cx+x*scale,y,cz+z*scale]for x,z in outline]))
  for k in range(len(rings)-1):
   for i in range(len(outline)):
    j=(i+1)%len(outline);a,b,c,d=rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i];ctr=(a+b+c+d)/4;s.quad(m,a,b,c,d,ctr-np.array([cx,ctr[1],cz]))
  s.triangulate_ring(m,rings[0],(0,-1,0));s.triangulate_ring(m,rings[-1],(0,1,0))
 prism('steel_dull',[(.879,1),(.893,1),(.905,.95)])
 prism('iron_black',[(.906,.92),(.923,.91),(.960,.69),(.968,.52)])
 # A smooth swept black handle, physically separate underlying brass supports.
 for zz in [-.065,.074]:
  rod(s,'brass_rubbed',[cx,.957,cz+zz],[cx,.980,cz+zz],.016,12)
 curve(s,'rubber_bakelite',[[cx,.972,cz-.072],[cx,1.008,cz-.076],[cx,1.038,cz-.037],[cx,1.042,cz+.044],[cx,1.014,cz+.075],[cx,.976,cz+.075]],.019,14)
 rod(s,'bronze_dark',[cx,.947,cz-.102],[cx,.947,cz-.128],.014,12)
def flat_folds(s,m,cx,cz,w,d,y):
 # Individually closed folded fabric surface; tucked hem rolled under.
 # Surface is wavy across short axis, actual geometry rather than paper card.
 nx,nz=13,9;A=[];B=[]
 for i in range(nx):
  row=[];below=[]
  for j in range(nz):
   u=i/(nx-1);v=j/(nz-1);x=cx+(u-.5)*w;z=cz+(v-.5)*d
   h=y+.012*math.sin(math.pi*u)*math.sin(math.pi*v)+.004*math.sin(u*6*math.pi)*math.sin(v*math.pi)
   row.append(np.array([x,h,z]));below.append(np.array([x,y-.008,z]))
  A.append(row);B.append(below)
 for i in range(nx-1):
  for j in range(nz-1):
   s.quad(m,A[i][j],A[i+1][j],A[i+1][j+1],A[i][j+1],(0,1,0))
   s.quad(m,B[i][j],B[i+1][j],B[i+1][j+1],B[i][j+1],(0,-1,0))
 edges=[[(0,j)for j in range(nz)],[(nx-1,j)for j in range(nz)],[(i,0)for i in range(nx)],[(i,nz-1)for i in range(nx)]]
 for e,n in zip(edges,[(-1,0,0),(1,0,0),(0,0,-1),(0,0,1)]):
  for (i,j),(k,l) in zip(e,e[1:]):s.quad(m,A[i][j],A[k][l],B[k][l],B[i][j],n)
def station():
 s=Mesh()
 # Raised industrial padded board over tapered steel leg assemblies; clear
 # both long standing sides, no added storage/collision underneath.
 box(s,'iron_black',(-1.275,.800,-.343),(1.125,.846,.455),.019)
 box(s,'linen_press',(-1.271,.840,-.341),(1.121,.875,.451),.016)
 for x in (-1.18,1.03):
  for z in (-.245,.355):
   box(s,'steel_dull',(x-.025,.032,z-.025),(x+.025,.808,z+.025),.007)
   box(s,'iron_black',(x-.041,0,z-.041),(x+.041,.040,z+.041),.005)
  rod(s,'iron_black',[x,.115,-.245],[x,.115,.355],.018,14)
  rod(s,'steel_dull',[x,.16,-.23],[x,.67,.335],.018,14)
 for z in (-.245,.355):
  rod(s,'iron_black',[-1.18,.722,z],[1.03,.722,z],.021,14)
 for x in (-.8,.52):
  iron(s,x,.055)
  curve(s,'rubber_bakelite',[[x,.948,-.075],[x,.995,-.107],[x+.045,1.34,-.202],[x+.075,1.84,-.29],[x+.043,2.55,-.34],[x+.012,3.25,-.395],[x,4.09,-.442]],.011,11)
 for x,m in ((-.36,'linen_indigo'),(1.06,'linen_russet')):
  flat_folds(s,m,x,.13,.43,.48,.890)
 # short loose second layers establish fold thickness and tactile material.
 flat_folds(s,'linen_sand',-.33,.14,.29,.31,.911)
 return s
def boiler():
 s=Mesh()
 lathe(s,'iron_black',0,0,[(0,.26),(.038,.31),(.062,.31),(.078,.285)],40)
 lathe(s,'copper_aged',0,0,[(.060,.285),(.082,.329),(.14,.352),(.21,.350),(.96,.350),(1.015,.338),(1.105,.284),(1.205,.205),(1.27,.125),(1.293,.074),(1.32,.052)],48)
 for y in (.19,.91):
  lathe(s,'copper_polished',0,0,[(y-.021,.350),(y-.014,.359),(y+.014,.359),(y+.022,.35)],48)
 for y in (.28,.58,.82):
  # Vertical seam visually indicated with discreet rivets; lower band and
  # brass pressure face are integrated visible role, not a new machine.
  rod(s,'bronze_dark',[-.22,y,.275],[-.222,y,.289],.008,10)
 lathe(s,'brass_rubbed',0,0,[(1.31,.046),(1.34,.054),(1.38,.054),(1.40,.037)],24)
 # Existing front gauge role, circular physical bezel and off-white enamel,
 # short needle as a separate inert miniature indicator inside protected face.
 rod(s,'bronze_dark',[0,.70,.328],[0,.70,.352],.099,32)
 rod(s,'brass_rubbed',[0,.70,.351],[0,.70,.365],.091,36)
 rod(s,'enamel_cream',[0,.70,.365],[0,.70,.370],.079,36)
 for i in range(9):
  a=-math.pi*.8+i*math.pi*1.6/8;u=.063*math.sin(a);v=.70+.063*math.cos(a)
  rod(s,'dial_ink',[u*.92,.70+(v-.70)*.92,.3705],[u,.70+(v-.70),.371],.0025,6)
 rod(s,'dial_ink',[-.012,.692,.373],[.044,.742,.373],.0032,8)
 rod(s,'brass_rubbed',[0,.70,.371],[0,.70,.375],.008,16)
 return s
def pipebank():
 s=Mesh()
 # Shallow old transfer pipes with rolled seam flanges, an authentic vertical
 # feed and horizontal distribution, generic orientation along wall.
 rod(s,'copper_aged',[-2,3.20,0],[2,3.20,0],.044,22)
 rod(s,'copper_aged',[-1.80,0,0],[-1.80,3.20,0],.043,22)
 rod(s,'copper_polished',[-1.872,3.20,0],[-1.73,3.20,0],.057,24)
 # Defined T collar and realistic seam/flange spacing within original depth.
 for x in [-1.98,-1.55,-.85,-.08,.80,1.44,1.97]:
  rod(s,'copper_polished',[x-.024,3.20,0],[x+.024,3.20,0],.064,24)
  rod(s,'bronze_dark',[x-.039,3.2,0],[x-.022,3.2,0],.055,20)
 for y in [.08,.70,1.35,2.04,2.69,3.13]:
  rod(s,'copper_polished',[-1.8,y-.025,0],[-1.8,y+.025,0],.064,24)
  rod(s,'bronze_dark',[-1.8,y-.04,0],[-1.8,y-.025,0],.055,20)
 # Shallow clamps around the tube, no new protrusion into the room.
 for x in [-1.20,.22,1.55]:
  curve(s,'iron_black',[[x,3.13,-.002],[x,3.147,.046],[x,3.19,.059],[x,3.23,.052],[x,3.26,.020],[x,3.267,-.012]],.007,10)
 for y in [.40,1.50,2.54]:
  curve(s,'iron_black',[[-1.869,y,-.002],[-1.852,y,.047],[-1.81,y,.060],[-1.776,y,.051],[-1.742,y,.021],[-1.732,y,-.010]],.007,10)
 return s
def garment(s,m,cx,w,L,phase,style):
 # Closed double-surface hanging cloth. The fold wavelength varies down the
 # drape, with a small twisted hanging hem and no exaggerated curtains.
 nx,ny=21,25;A=[];B=[]
 for j in range(ny):
  t=j/(ny-1);a=[];b=[]
  for i in range(nx):
   u=i/(nx-1);v=2*u-1
   if style==1: # shoulder taper and sleeve/waist suggestions, no human model
    width=(.65+.35*math.exp(-((t-.18)/.13)**2))*(.90+.10*t)
   else:width=.91+.09*math.sin(math.pi*t*.8)
   x=cx+v*w*.5*width+.013*math.sin(phase+t*3)*math.sin(math.pi*t)
   Y=1.54-t*L+.008*math.sin(u*math.tau+phase)*math.sin(math.pi*t)
   z=.035*math.sin(u*math.tau*2.35+phase+.48*t)+.012*math.sin(u*math.tau*3.5-t*4.2)+.006*math.sin(t*15+u*8)
   a.append(np.array([x,Y,z+.0022]));b.append(np.array([x,Y,z-.0022]))
  A.append(a);B.append(b)
 def smooth_normal(arr,j,i,front):
  U=arr[j][min(nx-1,i+1)]-arr[j][max(0,i-1)]
  V=arr[min(ny-1,j+1)][i]-arr[max(0,j-1)][i]
  n=np.cross(V,U);n/=max(np.linalg.norm(n),1e-12)
  return n if front else -n
 def smooth_face(arr,abc,front):
  a,b,c=(np.asarray(arr[j][i])for j,i in abc);n=np.array([smooth_normal(arr,j,i,front)for j,i in abc]);uv=np.array([[i/(nx-1),j/(ny-1)]for j,i in abc]);face=np.cross(b-a,c-a);face/=max(np.linalg.norm(face),1e-12)
  if face@n.mean(0)<0:b,c=c,b;n=n[[0,2,1]];uv=uv[[0,2,1]];face=-face
  for k in range(3):
   if face@n[k]<.10:n[k]=face
  s.tri(m,a,b,c,n,uv)
 for j in range(ny-1):
  for i in range(nx-1):
   for arr,front in ((A,True),(B,False)):
    smooth_face(arr,[(j,i),(j,i+1),(j+1,i+1)],front)
    smooth_face(arr,[(j,i),(j+1,i+1),(j+1,i)],front)
 # All four boundaries closed.
 for j in range(ny-1):
  s.quad(m,A[j][0],B[j][0],B[j+1][0],A[j+1][0],(-1,0,0))
  s.quad(m,A[j][-1],B[j][-1],B[j+1][-1],A[j+1][-1],(1,0,0))
 for i in range(nx-1):
  s.quad(m,A[0][i],B[0][i],B[0][i+1],A[0][i+1],(0,1,0))
  s.quad(m,A[-1][i],B[-1][i],B[-1][i+1],A[-1][i+1],(0,-1,0))
 # Folded cloth loops over rail; no new free-standing support.
 for e in (-1,1):
  x=cx+e*w*.26;curve(s,m,[[x,1.537,-.013],[x,1.594,-.015],[x,1.618,.007],[x,1.594,.026],[x,1.539,.017]],.009,10)
def rail(partial=False):
 s=Mesh();half=2.23 if partial else 2.65
 rod(s,'steel_dull',[-half,1.610,0],[half,1.610,0],.015,20)
 for x in [-half+.035,half-.035]:
  rod(s,'iron_black',[x-.025,1.610,0],[x+.025,1.610,0],.024,20)
 # Front rail leaves original walk-through left region entirely open.
 inds=range(5,9) if partial else range(9)
 colors=['linen_ivory','linen_sand','linen_ivory','linen_ivory','linen_olive','linen_indigo','linen_ivory','linen_russet','linen_ivory']
 for i in inds:
  x=-1.8+i*.42;L=[1.51,1.45,1.53,1.40,1.49,1.53,1.46,1.40,1.50][i];w=.33 if i%3 else .34
  garment(s,colors[i],x,w,L,i*1.12,1 if i%3==1 else 0)
 return s
models=[]
for name,fn,family in [
 ('loaded-period-padded-ironing-station-two-irons-and-overhead-cords',station,'loaded-period-ironing-station'),
 ('upright-copper-industrial-steam-vat-aged-dial-and-seam',boiler,'upright-industrial-steam-vat'),
 ('copper-rear-wall-feed-and-distribution-pipe-bank',pipebank,'copper-feed-distribution-pipe-bank'),
 ('hanging-industrial-linen-rail-asymmetric-clear-passage',lambda:rail(True),'hanging-industrial-linen-rail'),
 ('hanging-industrial-linen-rail-full-loaded-back-run',lambda:rail(False),'hanging-industrial-linen-rail')]:
 m=fn();r=m.export(O/(name+'.glb'),name);r['designFamily']=family;models.append(r);print(r['file'],r['triangles'],r['bytes'],flush=True)
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Four independently authored generic period industrial laundry furnishing design families; hanging rail has two role configurations. No source fit, source geometry or room data.','models':models},indent=2)+'\n')
