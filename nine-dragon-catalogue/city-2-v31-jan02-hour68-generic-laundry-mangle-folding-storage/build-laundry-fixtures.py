"""Original source-neutral period domestic laundry workshop visual furniture. No source assets or source content."""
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
def ring(s,m,x,y,z,R,r,n=40,k=10):
 def pt(a,b):
  A=a*2*math.pi/n;B=b*2*math.pi/k;u=R+r*math.cos(B);p=[x+r*math.sin(B),y+u*math.cos(A),z+u*math.sin(A)];normal=[math.sin(B),math.cos(B)*math.cos(A),math.cos(B)*math.sin(A)];return p,np.array(normal)
 for a in range(n):
  for b in range(k):
   p,na=pt(a,b);q,nb=pt((a+1)%n,b);r0,nc=pt((a+1)%n,(b+1)%k);t,nd=pt(a,(b+1)%k)
   s.tri(m,p,q,r0,[na,nb,nc]);s.tri(m,p,r0,t,[na,nc,nd])
def mangle():
 s=Mesh()
 # visual period appliance. The two opposing iron frames and softly
 # textured broad rollers are static solid scenery, wheel on one end.
 for x in (-.96,.76):
  box(s,'cast_iron',(x-.10,0,-.47),(x+.10,.075,.42),.012)
  for z in (-.23,.23):
   box(s,'cast_iron',(x-.054,.074,z-.052),(x+.054,1.47,z+.052),.01)
   box(s,'deep_iron',(x-.078,.075,z-.078),(x+.078,.22,z+.078),.008)
   for u in (-1,1):
    rod(s,'aged_brass',(x+u*.072,.16,z-.12),(x+u*.072,.16,z-.025),.012,12)
  box(s,'cast_iron',(x-.08,1.43,-.30),(x+.08,1.55,.30),.014)
  box(s,'cast_iron',(x-.077,.67,-.29),(x+.077,.76,.29),.009)
  for y in (.92,1.20):
   box(s,'iron_edge',(x-.081,y-.105,-.115),(x+.081,y+.105,.115),.01)
   rod(s,'deep_iron',(x-.10,y,0),(x+.101,y,0),.058,24)
   for z in (-.075,.075):rod(s,'aged_brass',(x+.086,y,z),(x+.105,y,z),.014,10)
 for y in (.92,1.2):
  rod(s,'cloth_roller',(-.88,y,0),(.68,y,0),.121,36)
  rod(s,'roller_cap',(-.895,y,0),(-.881,y,0),.113,36);rod(s,'roller_cap',(.681,y,0),(.695,y,0),.113,36)
 for x in (-.84,.64):
  box(s,'cast_iron',(x-.048,.74,.02),(x+.048,.80,.59),.006)
 wood(s,'walnut_top',(-.89,.80,.045),(.70,.84,.625),.009,0)
 rod(s,'deep_iron',(-.875,.29,-.22),(.675,.29,-.22),.045,20)
 rod(s,'iron_edge',(-.87,1.47,.21),(.67,1.47,.21),.042,20)
 x=.99;cy=1.095;cz=0;R=.402
 ring(s,'cast_iron',x,cy,cz,R,.024)
 for i in range(6):
  a=math.tau*i/6;c=(x,cy+R*.955*math.cos(a),cz+R*.955*math.sin(a));b=(x,cy+.075*math.cos(a),cz+.075*math.sin(a));rod(s,'cast_iron',b,c,.017,12)
 rod(s,'iron_edge',(.842,cy,0),(1.050,cy,0),.076,24)
 rod(s,'aged_brass',(1.050,cy,0),(1.073,cy,0),.045,24)
 return s
def folding():
 s=Mesh();W=2.65;D=1.
 # Broad clean use surface with solid end grain and a rub-worn outer-lip.
 # Every original linen stack can rest on continuous tabletop.
 wood(s,'walnut_top',(-W/2,.816,-D/2),(W/2,.88,D/2),.009,0)
 for x in (-1.215,1.215):
  for z in (-.40,.40):
   wood(s,'wood_cabinet_old',(x-.065,0,z-.061),(x+.065,.818,z+.061),.008,1)
   wood(s,'wood_edge_rubbed',(x-.067,.035,z-.064),(x+.067,.13,z+.064),.005,1)
 for z in (-.40,.40):
  wood(s,'wood_cabinet_old',(-1.15,.681,z-.045),(1.15,.811,z+.045),.006,0)
  wood(s,'wood_deep_back',(-1.15,.245,z-.034),(1.15,.31,z+.034),.004,0)
 for x in (-1.215,1.215):
  wood(s,'wood_cabinet_old',(x-.043,.68,-.34),(x+.043,.81,.34),.005,2)
  wood(s,'wood_deep_back',(x-.036,.25,-.34),(x+.036,.32,.34),.005,2)
 return s
def storage():
 s=Mesh();w=4.31
 # Original-period freestanding timber/iron shelf with wide four-tier
 # surfaces; no contents. Continuous flat surfaces, sides and back gussets
 # remain within the depth of the generic frame.
 for x in (-w/2+.03,w/2-.03):
  wood(s,'wood_cabinet_old',(x-.03,0,-.16),(x+.03,2.40,.16),.004,1)
  box(s,'iron_edge',(x-.027,.025,-.158),(x+.027,.12,.158),.003)
 for y in (.4,.95,1.5,2.05):
  wood(s,'wood_edge_rubbed',(-2.125,y-.03,-.17),(2.125,y,.17),.001,0)
  wood(s,'wood_cabinet_old',(-2.124,y-.095,-.156),(2.124,y-.031,-.119),.005,0)
  wood(s,'wood_cabinet_old',(-2.124,y-.095,.119),(2.124,y-.031,.156),.005,0)
  for x in (-2.09,2.09):
   for z in (-.124,.124):
    box(s,'aged_brass',(x-.014,y-.058,z-.013),(x+.014,y-.035,z+.013),.002)
 return s
models=[]
for key,fn,desc in [
 ('antique-cast-iron-laundry-mangle-and-feed-table',mangle,'Static period cast iron twin-roller laundry scenery assembly.'),
 ('long-mortised-timber-linen-folding-table',folding,'Broad solid mortised worktable, empty continuous top.'),
 ('wide-four-tier-wooden-parcel-storage-wall',storage,'Wide freestanding four-tier empty timber storage frame.')]:
 m=fn().export(O/(key+'.glb'),desc);m['designFamily']=key;models.append(m);print(m['file'],m['triangles'],m['bytes'])
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independently authored static period laundry furniture furniture design families, empty and source-independent.','models':models},indent=2)+'\n')
