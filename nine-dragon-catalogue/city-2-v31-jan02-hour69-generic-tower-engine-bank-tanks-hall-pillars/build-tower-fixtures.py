"""Original source-neutral industrial and civic interior static scenery. No source data or source content."""
from pathlib import Path
import numpy as np,math,io,json,random
from PIL import Image
from fixture_common import Mesh,mat,Mats
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
for n,b,k,r,m in [
 ('wood_cabinet_old',(.40,.28,.18),'wood',.72,0),('wood_deep_back',(.27,.21,.15),'wood',.79,0),('wood_edge_rubbed',(.48,.34,.22),'wood',.64,0),('wood_drawer_face',(.40,.29,.19),'wood',.69,0),('walnut_top',(.44,.30,.19),'wood',.63,0),
 ('aged_brass',(.43,.34,.18),'metal',.55,.67),('aged_nickel',(.48,.49,.45),'metal',.55,.65),('black_iron',(.22,.235,.22),'metal',.7,.49),('filing_olive',(.29,.34,.28),'metal',.75,.4),('filing_grey',(.33,.36,.34),'metal',.74,.42),('filing_drawer_olive',(.35,.38,.31),'metal',.70,.43),('filing_drawer_grey',(.36,.38,.35),'metal',.70,.43),('filing_deep',(.17,.20,.19),'metal',.78,.4),('blank_paper',(.58,.53,.43),'paper',.9,0)
]:mat(n,b,k,r,m)
N=192;Y,X=np.mgrid[0:N,0:N].astype(float);X/=N;Y/=N
def png(a):
 f=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(f,format='PNG',optimize=True);return f.getvalue()
def smooth(seed,nx,ny):
 rng=np.random.default_rng(seed);a=rng.random((ny,nx));u=X*nx;v=Y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t)
 return (1-s)*(1-t)*a[j%ny,i%nx]+s*(1-t)*a[j%ny,(i+1)%nx]+(1-s)*t*a[(j+1)%ny,i%nx]+s*t*a[(j+1)%ny,(i+1)%nx]
def maps(rgb,h):
 dy,dx=np.gradient(h);n=np.stack([-dx*1.4,-dy*1.4,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return png(rgb),png(n*.5+.5)
grain=.60*smooth(11,14,4)+.29*smooth(12,39,8)+.11*smooth(13,83,13);stain=smooth(16,8,5);fine=smooth(31,75,80);scratch=np.clip((smooth(41,29,9)-.78)*2.8,0,.5)*np.clip((stain-.3)*1.3,0,1)
for n,col in [('wood_cabinet_old',[.41,.30,.21]),('wood_deep_back',[.28,.21,.15]),('wood_edge_rubbed',[.47,.34,.23]),('wood_drawer_face',[.38,.28,.19]),('walnut_top',[.45,.32,.21])]:
 c=np.array(col);mix=np.clip((stain-.47)*.6,0,.28);rgb=c*(1-mix[...,None])+np.array([.19,.16,.13])*mix[...,None];rgb+=((grain-.5)*.12+(fine-.5)*.023-scratch*.04)[...,None];Mats[n]['textures']=maps(rgb,grain*.065-scratch*.022)
for n,col,pat in [
 ('aged_brass',[.43,.34,.19],[.23,.27,.20]),('aged_nickel',[.48,.49,.45],[.35,.27,.19]),('black_iron',[.22,.24,.23],[.40,.24,.13]),('filing_olive',[.31,.36,.29],[.43,.26,.135]),('filing_grey',[.32,.36,.34],[.43,.28,.165]),
 ('filing_drawer_olive',[.36,.39,.32],[.45,.27,.13]),('filing_drawer_grey',[.35,.39,.35],[.43,.27,.15]),('filing_deep',[.18,.21,.19],[.31,.22,.16])
]:
 c=np.array(col);streak=smooth(61,19,5);m=np.clip((streak+.35*stain-.74)*.7,0,.43);scuff=np.clip((smooth(63,37,25)-.78)*2.2,0,.4);m=np.clip(m+scuff*.2,0,.5);rgb=c*(1-m[...,None])+np.array(pat)*m[...,None];rgb+=((fine-.5)*.026+scuff*.03)[...,None];Mats[n]['textures']=maps(rgb,m*.052+fine*.018)
def box(s,m,a,b,e=.004):s.box(m,a,b,e)
def rod(s,m,a,b,r,N=12):s.rod(m,a,b,r,N)
def wood(s,m,a,b,e=.004,axis=1):
 start=len(s.parts[m][0])if m in s.parts else 0;box(s,m,a,b,e);P,N,U=s.parts[m];d=np.eye(3)[axis]
 for i in range(start,len(P),3):
  n=np.array(N[i]);g=d-n*(g0:=n@d)
  if np.linalg.norm(g)<.15:g=np.eye(3)[int(np.argmin(abs(n)))];g=g-n*(g@n)
  g/=np.linalg.norm(g);u=np.cross(n,g);u/=np.linalg.norm(u)
  for k in range(i,i+3):q=np.array(P[k]);U[k]=[float(q@u*1.8),float(q@g*1.8)]

for n,b,k,r,m in [('cast_iron',(.19,.235,.225),'metal',.72,.48),('iron_edge',(.32,.34,.31),'metal',.68,.58),('cloth_roller',(.65,.60,.48),'burlap',.87,0),('roller_cap',(.37,.34,.29),'metal',.66,.5),('deep_iron',(.125,.16,.16),'metal',.81,.35)]:mat(n,b,k,r,m)
Mats['cast_iron']['textures']=Mats['filing_olive']['textures']
Mats['iron_edge']['textures']=Mats['aged_nickel']['textures']
Mats['deep_iron']['textures']=Mats['black_iron']['textures']
# Independent reclaimed plank top: longitudinal scratches, fine wood pores,
# narrow rubbed seams between planks, non-repeating knot offsets per board.
Y0,X0=np.mgrid[0:384,0:384].astype(float);X0/=384;Y0/=384
def field(nx,ny,sd):
 a=np.random.default_rng(sd).random((ny,nx));u=X0*nx;v=Y0*ny;ix=u.astype(int);iy=v.astype(int);f=u-ix;g=v-iy;f=f*f*(3-2*f);g=g*g*(3-2*g)
 return (1-f)*(1-g)*a[iy%ny,ix%nx]+f*(1-g)*a[iy%ny,(ix+1)%nx]+(1-f)*g*a[(iy+1)%ny,ix%nx]+f*g*a[(iy+1)%ny,(ix+1)%nx]
w=.06*np.sin(Y0*math.tau)*np.sin(X0*math.tau*3);wave=(X0+w)%1;knot=np.zeros_like(X0)
for cx,cy in [(0.18,.37),(.56,.74),(.86,.16)]:
 dx=(X0-cx+.5)%1-.5;dy=(Y0-cy+.5)%1-.5;radius=np.sqrt((dx*28)**2+(dy*10)**2);knot+=np.exp(-radius**2)*(.56+.44*np.cos(radius*27));wave+=.009*np.exp(-radius**2)*np.cos(dy*30)
grain=.28*np.sin(wave*math.tau*91+field(10,4,100)*3)+.18*np.sin(wave*math.tau*171+field(16,7,101)*4)+.30*(field(71,7,102)-.5)*2+.18*(field(18,3,103)-.5)*2
seam=np.exp(-np.minimum((X0*3)%1,1-(X0*3)%1)*125);board=np.array([-.027,.018,-.009])[np.minimum(2,(X0*3).astype(int))];scratch=np.maximum(0,field(125,10,104)-.85)*5;wear=field(9,8,105)
L=board+grain*.043-.09*seam-.051*knot-.025*scratch+(wear-.5)*.042
rgb=np.array([.42,.30,.205])[None,None,:]+L[...,None]
height=grain*.021-seam*.045-knot*.018+scratch*.009
Mats['walnut_top']['textures']=maps(rgb,height)

# Coherent worn lacquer and patinated cast iron palettes, roughness and
# neutral concrete deliberately varied at broad scale rather than flat gray.
for n,b,k,r,m in [('painted_copper_red',(.49,.25,.16),'metal',.62,.4),('iron_oxide_dark',(.21,.24,.23),'metal',.73,.45),('warm_brass',(.58,.44,.23),'metal',.47,.7),('stone_foot',(.43,.43,.39),'paper',.88,0),('lacquer_red',(.55,.10,.065),'paper',.59,0),('lacquer_shadow',(.34,.075,.06),'paper',.67,0),('lacquer_worn_edge',(.62,.16,.095),'paper',.60,0),('gold_leaf_dark',(.47,.30,.12),'metal',.55,.55),('gold_leaf_high',(.65,.47,.22),'metal',.52,.6),('dial_cream',(.62,.59,.46),'paper',.66,0),('dial_ink',(.095,.11,.10),'paper',.70,0)]:mat(n,b,k,r,m)
for n,col,pat in [('painted_copper_red',[.45,.235,.15],[.26,.24,.18]),('warm_brass',[.54,.42,.22],[.22,.30,.23]),('lacquer_red',[.54,.125,.075],[.29,.095,.06]),('lacquer_shadow',[.34,.08,.06],[.19,.075,.045]),('lacquer_worn_edge',[.59,.155,.09],[.38,.11,.065]),('gold_leaf_dark',[.40,.29,.12],[.27,.16,.07]),('gold_leaf_high',[.63,.45,.19],[.35,.23,.08]),('stone_foot',[.40,.40,.37],[.27,.30,.27])]:
 c=np.array(col);p=np.array(pat);v=smooth(83,11,5);f=smooth(91,47,59);w=np.clip((v+.45*stain-.72)*.8,0,.55);sp=np.clip((smooth(92,54,38)-.80)*2.7,0,.40);rgb=c*(1-w[...,None])+p*w[...,None]+((fine-.5)*.018+sp*.023)[...,None];Mats[n]['textures']=maps(rgb,w*.073+sp*.032)
Mats['iron_oxide_dark']['textures']=Mats['black_iron']['textures']
def dial(s,x,y,z,r):
 # Decorative static gauge face only, no working instrumentation.
 rod(s,'deep_iron',(x,y,z-.125),(x,y,z-.0315),r*.70,24)
 rod(s,'deep_iron',(x,y,z-.032),(x,y,z+.055),r,32)
 rod(s,'warm_brass',(x,y,z+.056),(x,y,z+.072),r*.94,32)
 rod(s,'dial_cream',(x,y,z+.073),(x,y,z+.075),r*.82,32)
 for j in range(11):
  a=(.75+j/10*1.5)*math.pi;at=(x+math.cos(a)*r*.64,y+math.sin(a)*r*.64,z+.076);bt=(x+math.cos(a)*r*.77,y+math.sin(a)*r*.77,z+.076);rod(s,'dial_ink',at,bt,r*.018,6)
 a=1.1;rod(s,'dial_ink',(x,y,z+.078),(x+math.cos(a)*r*.60,y+math.sin(a)*r*.60,z+.078),r*.018,7)
 rod(s,'deep_iron',(x,y,z+.078),(x,y,z+.086),r*.045,10)
def pump():
 s=Mesh();W,D,H=4.5,4.,2.4
 box(s,'stone_foot',(-W/2,0,-D/2),(W/2,.34,D/2),.045)
 box(s,'deep_iron',(-2.04,.345,-1.80),(2.04,.45,1.80),.018)
 box(s,'cast_iron',(-1.91,.451,-1.70),(1.91,1.69,1.70),.055)
 # Raised vertical cast ribs and inset service covers along actual sides.
 for x in [-1.76,-.88,0,.88,1.76]:
  box(s,'iron_oxide_dark',(x-.065,.455,-1.78),(x+.065,1.74,1.78),.014)
 for e in (-1,1):
  x0=e*1.91
  for j in (-.95,.0,.95):
   box(s,'iron_edge',(x0-.025 if e<0 else x0-.002,.70,j-.31),(x0+.002 if e<0 else x0+.025,1.40,j+.31),.015)
   for z in (j-.24,j+.24):
    for y in (.76,1.34):rod(s,'warm_brass',(x0+e*.026,y,z),(x0+e*.043,y,z),.025,10)
 for x in (-.9,.9):
  # Long rust-red drum scenery, all sides, two broad banded collars.
  rod(s,'painted_copper_red',(x,1.92,-1.5),(x,1.92,1.5),.454,40)
  for z in (-1.44,1.39):
   rod(s,'iron_oxide_dark',(x,1.92,z-.047),(x,1.92,z+.047),.468,40)
   for k in range(10):
    ang=k*math.tau/10;px=x+.405*math.cos(ang);py=1.92+.405*math.sin(ang)
    rod(s,'warm_brass',(px,py,z-.056),(px,py,z-.048),.024,10)
  for z,e in [(-1.50,-1),(1.50,1)]:
   rod(s,'iron_edge',(x,1.92,z),(x,1.92,z+e*.025),.34,28)
  # Broad static decorative neck collar. Existing external source pipe is
  # retained; new scenery stops at the original drum's top plane.
  rod(s,'cast_iron',(x,2.20,-.80),(x,2.39,-.80),.22,28)
  rod(s,'warm_brass',(x,2.345,-.80),(x,2.40,-.80),.245,32)
 for x in (-.54,0,.54):dial(s,x,1.20,1.81,.17)
 for x in (-1.71,1.71):
  for z in (-1.55,1.55):rod(s,'warm_brass',(x,.34,z),(x,.40,z),.05,12)
 return s
def tank():
 s=Mesh();W=2.40
 box(s,'stone_foot',(-1.20,0,-1.20),(1.20,.30,1.20),.025)
 s.lathe('painted_copper_red',0,0,[(.30,.535),(.34,.88),(.44,1.06),(.57,1.12),(2.82,1.12),(3.05,1.04),(3.20,.75),(3.27,.26),(3.295,.20)],48)
 for Y in (.50,1.80,3.0):
  s.lathe('gold_leaf_dark',0,0,[(Y,.98 if Y==3.0 else 1.11),(Y+.02,1.16 if Y!=3.0 else 1.075),(Y+.10,1.16 if Y!=3.0 else 1.075),(Y+.12,1.10 if Y!=3.0 else .98)],48)
  for i in range(12):
   a=math.tau*i/12;x=math.cos(a);z=math.sin(a);r=(1.16 if Y!=3.0 else 1.075);rod(s,'warm_brass',(x*r,Y+.07,z*r),(x*(r+.012),Y+.07,z*(r+.012)),.025,10)
 # Broad decorative cap collar, preserved original source pipe emerges
 # exactly from top plane of model.
 s.lathe('iron_oxide_dark',0,0,[(3.24,.28),(3.28,.28),(3.3,.22)],32)
 for a in (0,math.pi):
  for y in (.77,1.29,2.37):
   x=1.112*math.cos(a);z=1.112*math.sin(a);rod(s,'warm_brass',(x,y,z),(x*1.014,y,z*1.014),.024,10)
 return s
def pillar():
 s=Mesh();W=1.10;H=9.60
 box(s,'lacquer_shadow',(-.537,0,-.537),(.537,H,.537),.019)
 # Long panels meet original core footprint; shallow edge rails remain
 # inside the stock core away from the three source-shaped cuff bands.
 for a in (-1,1):
  for j in (-1,1):
   x=a*.507;z=j*.507
   box(s,'lacquer_worn_edge',(x-.039,.23,z-.039),(x+.039,H-.23,z+.039),.004)
 for e in (-1,1):
  d=e*.542
  box(s,'lacquer_red',(-.448,.20,d-.007),(.448,H-.2,d+.004 if e<0 else d+.005),.004)
  box(s,'lacquer_red',(d-.008,.21,-.448),(d+.004 if e<0 else d+.005,H-.21,.448),.004)
 for Y in (.5,3.,6.):
  # Distinct decorative three-course broad gold collar, exact old
  # fit envelope around the real tall rectangular column.
  box(s,'gold_leaf_dark',(-.61,Y,-.61),(.61,Y+.055,.61),.009)
  box(s,'gold_leaf_high',(-.60,Y+.056,-.60),(.60,Y+.164,.60),.009)
  box(s,'gold_leaf_dark',(-.608,Y+.166,-.608),(.608,Y+.22,.608),.007)
  for q in (-.35,0,.35):
   for a in (-1,1):
    # Recessed oxidised appliqué inset into outer trim, not new ornament outside.
    box(s,'gold_leaf_dark',(q-.039,Y+.071,a*.601-.004),(q+.039,Y+.148,a*.601+.004),.002)
    box(s,'gold_leaf_dark',(a*.601-.004,Y+.071,q-.039),(a*.601+.004,Y+.148,q+.039),.002)
 # Thick block foot and head in same core width; no extra horizontal footprint.
 box(s,'lacquer_worn_edge',(-.548,.004,-.548),(.548,.19,.548),.009)
 box(s,'lacquer_worn_edge',(-.548,H-.19,-.548),(.548,H-.004,.548),.009)
 return s
models=[]
for key,fn,desc in [
 ('large-ribbed-cast-iron-twin-drum-industrial-scenery-bank',pump,'Static decorative industrial twin-drum scenery assembly; nonfunctional.'),
 ('large-patina-copper-jacketed-vertical-decorative-tank',tank,'Static decorative vertical industrial vessel, nonfunctional.'),
 ('tall-red-lacquer-column-with-three-aged-gold-collars',pillar,'Tall generic square visible architectural column, three metallic decorative cuff bands.')]:
 m=fn().export(O/(key+'.glb'),desc);m['designFamily']=key;models.append(m);print(m['file'],m['triangles'],m['bytes'])
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independently authored static visual industrial and architectural scenery families, nonfunctional, source independent.','models':models},indent=2)+'\n')
