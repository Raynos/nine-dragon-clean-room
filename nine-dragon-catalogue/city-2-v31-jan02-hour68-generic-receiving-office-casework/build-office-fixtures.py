"""Original source-neutral period office and postal room scenery. No source doors/content assets."""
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
def pigeonholes():
 s=Mesh();w=1.;d=.45;h=1.8
 # Stand-alone empty 35-cubby carcass. Every cubby has actual floor,
 # side partitions, recess depth; source-specific door patterns, papers
 # and closure states are intentionally NOT part of this generic model.
 wood(s,'wood_cabinet_old',(-.5,.10,-.225),(-.474,h,.225),.003,1)
 wood(s,'wood_cabinet_old',(.474,.10,-.225),(.5,h,.225),.003,1)
 wood(s,'wood_cabinet_old',(-.473,h-.025,-.223),(.473,h,.224),.003,0)
 wood(s,'wood_deep_back',(-.472,.103,-.225),(.472,h-.027,-.210),.002,1)
 wood(s,'wood_cabinet_old',(-.473,.100,-.208),(.473,.128,.219),.002,0)
 box(s,'black_iron',(-.46,0,-.193),(.46,.099,.165),.004)
 W=(w-.06)/5;H=(h-.16)/7
 for i in range(1,5):
  x=-.47+i*W
  wood(s,'wood_edge_rubbed',(x-.006,.130,-.207),(x+.006,h-.028,.196),.0015,1)
 for j in range(7):
  y=.13+j*H
  wood(s,'wood_cabinet_old',(-.469,y-.008,-.206),(.469,y+.010,.198),.0015,0)
  for i in range(5):
   x=-.47+i*W
   wood(s,'wood_edge_rubbed',(x+.008,y-.005,.193),(x+W-.008,y+.008,.199),.001,0)
 return s
def filing():
 s=Mesh();w=.9;d=.45;h=1.6
 for side in (-1,1):
  x0=-.45 if side<0 else .005;x1=-.005 if side<0 else .45;hh=h if side<0 else h-.06;c='filing_olive'if side<0 else 'filing_grey';dc='filing_drawer_olive'if side<0 else 'filing_drawer_grey'
  # Independent closed case panels; the four actual drawer apertures
  # have a true dark recessed interior, not a printed decal.
  box(s,c,(x0,0,-.225),(x0+.018,hh,.205),.003)
  box(s,c,(x1-.018,0,-.225),(x1,hh,.205),.003)
  box(s,'filing_deep',(x0+.019,.002,-.224),(x1-.019,hh-.018,-.207),.002)
  box(s,c,(x0+.019,hh-.018,-.205),(x1-.019,hh,.205),.003)
  box(s,'filing_deep',(x0+.019,0,-.205),(x1-.019,.035,.204),.002)
  lower=.04;dy=(hh-.02-lower)/4;ax=x0+.016;bx=x1-.016
  for j in range(4):
   y=lower+j*dy;hi=y+dy;out=.05 if side<0 and j==2 else 0.;zf=.205+out
   # Drawer side walls and bottom create a genuinely hollow pulled drawer.
   box(s,'filing_deep',(ax+.010,y+.012,-.18+out),(bx-.010,y+.024,zf-.005),.002)
   for x in (ax+.012,bx-.012):box(s,c,(x-.006,y+.026,-.177+out),(x+.006,hi-.018,zf-.002),.002)
   box(s,dc,(ax+.005,y+.006,zf-.01),(bx-.005,hi-.006,zf+.014),.003)
   mid=(ax+bx)*.5;Y0=y+dy*.55;z=zf+.014
   box(s,'aged_nickel',(mid-.045,Y0-.020,z),(mid+.045,Y0+.019,z+.006),.002)
   box(s,'blank_paper',(mid-.036,Y0-.014,z+.005),(mid+.036,Y0+.013,z+.008),.0008)
   yy=y+dy*.30
   for x in (mid-.022,mid+.022):rod(s,'aged_nickel',[x,yy,z],[x,yy,z+.012],.008,10)
   rod(s,'aged_nickel',[mid-.022,yy,z+.012],[mid+.022,yy,z+.012],.006,12)
   if side<0 and j==2:
    # Small extra stop within old slightly open drawer envelope.
    box(s,'aged_nickel',(mid-.014,yy-.006,z+.009),(mid+.014,yy+.006,z+.016),.002)
 return s
def desk():
 s=Mesh();w=.9;d=.5;h=.75
 wood(s,'walnut_top',(-.45,.72,-.25),(.45,h,.25),.006,0)
 for side in (-1,1):
  x0=-.43 if side<0 else .17;x1=x0+.26
  wood(s,'wood_cabinet_old',(x0,.06,-.23),(x0+.016,.72,.22),.004,1)
  wood(s,'wood_cabinet_old',(x1-.016,.06,-.23),(x1,.72,.22),.004,1)
  wood(s,'wood_deep_back',(x0+.018,.061,-.23),(x1-.018,.718,-.214),.002,1)
  box(s,'black_iron',(x0+.02,0,-.21),(x1-.02,.06,.20),.003)
  dy=(.71-.08)/3
  for j in range(3):
   y=.08+j*dy;hi=y+dy;out=.05 if side<0 and j==1 else 0;zf=.22+out
   wood(s,'wood_drawer_face',(x0+.010,y+.006,zf-.01),(x1-.010,hi-.006,zf+.014),.003,0)
   for x in (x0+.020,x1-.020):wood(s,'wood_cabinet_old',(x-.006,y+.020,-.20+out),(x+.006,hi-.024,zf-.004),.002,2)
   wood(s,'wood_deep_back',(x0+.022,y+.015,-.197+out),(x1-.022,y+.027,zf-.005),.002,0)
   mid=(x0+x1)*.5;yy=y+dy*.51;z=zf+.014
   for x in (mid-.023,mid+.023):rod(s,'aged_brass',[x,yy,z],[x,yy,z+.012],.006,10)
   rod(s,'aged_brass',[mid-.023,yy,z+.012],[mid+.023,yy,z+.012],.005,12)
   if side<0 and j==1:box(s,'aged_brass',(mid-.011,yy-.005,z+.009),(mid+.011,yy+.005,z+.016),.002)
 # Authentic six open letter slots, shallow hutch raised from continuous
 # work surface, no source-specific slips or books included.
 H=.9;back=-.17
 wood(s,'wood_deep_back',(-.432,h,back-.08),(.432,H-.004,back-.068),.002,1)
 for x in (-.432,.417):wood(s,'wood_cabinet_old',(x,h,back-.067),(x+.015,H,back+.08),.002,1)
 wood(s,'wood_edge_rubbed',(-.415,h,back-.066),(.415,h+.025,back+.079),.002,0)
 wood(s,'wood_edge_rubbed',(-.415,H-.017,back-.066),(.415,H,back+.08),.002,0)
 for i in range(1,6):
  x=-.432+.864*i/6
  wood(s,'wood_edge_rubbed',(x,H-.125,back-.066),(x+.009,H-.018,back+.069),.0015,1)
 return s
models=[]
for name,fn in [('empty-open-thirty-five-cell-wooden-postal-cubby-carcass',pigeonholes),('paired-four-drawer-aged-metal-filing-cabinets-with-open-drawer',filing),('double-pedestal-wooden-office-desk-with-six-letter-cubbies',desk)]:
 r=fn().export(O/(name+'.glb'),name);r['designFamily']=name;models.append(r);print(r['file'],r['triangles'],r['bytes'])
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independently authored source-neutral generic postal and clerical visual scenery furniture families. No original source papers, parcel state or placement.','models':models},indent=2)+'\n')
