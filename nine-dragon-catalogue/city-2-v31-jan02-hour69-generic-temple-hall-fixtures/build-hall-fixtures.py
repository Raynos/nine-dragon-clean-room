"""Original source-neutral period decorative red lacquer and dark timber static furniture. No source original artwork or ritual props."""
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

# Deeper tone on the independent wood grain; coherent red lacquer
# and rubbed gold trim under warm hanging-lantern illumination.
for n,b,k,r,m in [('temple_wood',(.32,.195,.12),'wood',.58,0),('temple_dark',(.235,.135,.08),'wood',.72,0),('altar_top',(.35,.215,.135),'wood',.58,0),('temple_edge',(.46,.205,.13),'wood',.55,0),('altar_red',(.43,.095,.06),'paper',.61,0),('jade_accent',(.09,.24,.19),'paper',.56,0)]:mat(n,b,k,r,m)
for n,cl in [('temple_wood',[.31,.19,.12]),('temple_dark',[.24,.13,.08]),('altar_top',[.35,.22,.135]),('temple_edge',[.43,.215,.125])]:
 c=np.asarray(cl);rgb=c[None,None,:]+(grain*.055+(field(70,75,130)-.5)*.024-scratch*.027+(field(9,8,131)-.5)*.05)[...,None];Mats[n]['textures']=maps(rgb,grain*.055-scratch*.021)
Mats['altar_red']['textures']=Mats['lacquer_red']['textures']
def altar():
 s=Mesh();W,D,H=4.1,.99,.92
 wood(s,'altar_top',(-W/2,.79,-D/2),(W/2,H,D/2),.008,0)
 # Deep layered apron and raised rubbed red-and-gold edging.
 for z in (-.455,.455):
  wood(s,'temple_edge',(-1.98,.727,z-.028),(1.98,.786,z+.028),.004,0)
  box(s,'altar_red',(-1.90,.68,z-.02),(1.90,.725,z+.02),.004)
  box(s,'gold_leaf_dark',(-1.88,.706,z-.025),(1.88,.716,z+.025),.002)
 for x in (-1.89,1.89):
  for z in (-.375,.375):
   wood(s,'temple_wood',(x-.065,0,z-.062),(x+.065,.79,z+.062),.007,1)
   wood(s,'temple_dark',(x-.081,.025,z-.077),(x+.081,.16,z+.077),.008,1)
   box(s,'gold_leaf_dark',(x-.071,.165,z-.069),(x+.071,.184,z+.069),.003)
 for x in (-1.89,1.89):
  wood(s,'temple_dark',(x-.05,.637,-.31),(x+.05,.765,.31),.005,2)
  wood(s,'temple_wood',(x-.045,.23,-.30),(x+.045,.30,.30),.005,2)
 for z in (-.375,.375):
  wood(s,'temple_dark',(-1.82,.19,z-.046),(1.82,.25,z+.046),.006,0)
 # Central shallow front board gives existing original decorative inset
 # artwork a real support plane; generic version includes only wood/red.
 # Front is -Z in generic local metres. All original props are absent.
 wood(s,'temple_dark',(-.85,.23,-.495),(.85,.785,-.445),.002,0)
 # Inner red panels at either side of central board, no symbol or copied motif.
 for e in (-1,1):
  x=e*1.31;wood(s,'temple_dark',(x-.39,.53,-.475),(x+.39,.69,-.42),.006,0)
  box(s,'altar_red',(x-.35,.55,-.484),(x+.35,.665,-.476),.002)
  for a in (-.25,0,.25):
   box(s,'gold_leaf_dark',(x+a-.019,.57,-.489),(x+a+.019,.642,-.485),.002)
 return s
def bench():
 s=Mesh();W,D,H=.77,4.62,.45
 wood(s,'altar_top',(-W/2,.355,-D/2),(W/2,H,D/2),.007,2)
 for z in (-2.15,0,2.15):
  for x in (-.27,.27):
   wood(s,'temple_wood',(x-.051,0,z-.063),(x+.051,.355,z+.063),.004,1)
   wood(s,'temple_dark',(x-.065,.024,z-.075),(x+.065,.112,z+.075),.004,1)
  wood(s,'temple_dark',(-.216,.235,z-.034),(.216,.352,z+.034),.004,0)
 for x in (-.27,.27):
  wood(s,'temple_wood',(x-.038,.275,-2.10),(x+.038,.352,2.10),.004,2)
  wood(s,'temple_dark',(x-.032,.136,-2.08),(x+.032,.193,2.08),.003,2)
 return s
def screen():
 s=Mesh();W,H,D=.96,2.4,.13
 # Independently authored empty rectangular backing frame: no
 # source golden reed, text, painting or spiritual object of any sort.
 # Central original artwork can be supported on exact front plane -Z.
 wood(s,'temple_wood',(-.415,.081,-.065),(.415,2.319,.065),.0008,1)
 for x in (-.48,.416):
  wood(s,'altar_red',(x,0,-.058),(x+.064,H,.065),.004,1)
  box(s,'gold_leaf_dark',(x+.014,.055,-.065),(x+.025,2.345,-.055),.001)
  box(s,'gold_leaf_high',(x+.039,.055,-.065),(x+.047,2.345,-.054),.001)
 for y in (0,2.31):
  wood(s,'temple_edge',(-.414,y,-.058),(.414,y+.09,.063),.004,0)
  box(s,'gold_leaf_dark',(-.398,y+.026,-.065),(.398,y+.037,-.055),.001)
  box(s,'gold_leaf_high',(-.399,y+.050,-.065),(.399,y+.058,-.054),.001)
 return s
models=[]
for key,fn,desc in [('large-red-lacquer-mortised-ceremonial-wood-table',altar,'Generic empty period ceremonial table, no offerings or copied symbols.'),('long-dark-timber-mortised-six-leg-hall-bench',bench,'Period long hall seating, independent mortised wood frame.'),('empty-tall-red-lacquer-and-gold-trim-decorative-art-frame',screen,'Empty independently authored backing frame; art not included.')]:
 m=fn().export(O/(key+'.glb'),desc);m['designFamily']=key;models.append(m);print(m['file'],m['triangles'],m['bytes'])
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independently authored source-neutral static period hall furniture/frame designs; no original artwork, ritual content, room or placement.','models':models},indent=2)+'\n')
