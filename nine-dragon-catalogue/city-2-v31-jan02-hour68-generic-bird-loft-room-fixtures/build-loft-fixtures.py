"""Original source-neutral period bird loft furnishing scenery. Local metres.
No original assets, birds, source room identities, source transforms, or source data.
"""
from pathlib import Path
import numpy as np,math,io,json,random
from PIL import Image
from fixture_common import Mesh,mat,Mats
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
for n,b,k,r,m in [
 ('aged_board',(.36,.26,.17),'wood',.72,0),('nest_dark_elm',(.31,.23,.15),'wood',.78,0),('nest_rubbed_oak',(.46,.34,.23),'wood',.66,0),('board_edge_honey',(.43,.30,.19),'wood',.66,0),('iron_nail',(.24,.24,.21),'metal',.54,.65),
 ('rice_sack_old',(.47,.40,.29),'burlap',.91,0),('rice_sack_beige',(.58,.51,.37),'burlap',.9,0),('rice_sack_mottled',(.40,.35,.265),'burlap',.93,0),('jute_seam',(.35,.29,.20),'burlap',.9,0),('cloth_tag_red',(.39,.09,.055),'burlap',.9,0),
 ('blue_polymer',(.095,.22,.48),'enamel',.59,0),('blue_worn',(.17,.30,.48),'plastic',.62,0),('lid_warm',(.53,.49,.39),'plastic',.68,0),('hose_green',(.10,.23,.17),'plastic',.58,0)
]:mat(n,b,k,r,m)
def png(a):
 f=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(f,format='PNG',optimize=True);return f.getvalue()
N=192;Y,X=np.mgrid[0:N,0:N].astype(float);X/=N;Y/=N
def smooth(seed,nx,ny):
 rng=np.random.default_rng(seed);g=rng.random((ny,nx));u=X*nx;v=Y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t)
 return (1-s)*(1-t)*g[j%ny,i%nx]+s*(1-t)*g[j%ny,(i+1)%nx]+(1-s)*t*g[(j+1)%ny,i%nx]+s*t*g[(j+1)%ny,(i+1)%nx]
def maps(rgb,h):
 dy,dx=np.gradient(h);n=np.stack([-dx*1.35,-dy*1.35,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return png(rgb),png(n*.5+.5)
fine=smooth(67,83,75);grain=.6*smooth(61,13,4)+.3*smooth(62,37,7)+.1*smooth(63,91,11);stain=smooth(64,6,5);pat=np.clip((stain-.50)*.55,0,.30);scratch=np.clip((smooth(66,36,7)-.76)*3,0,.66)*np.clip((stain-.3)*1.4,0,1)
for n,col in [('aged_board',[.40,.295,.21]),('nest_dark_elm',[.29,.218,.15]),('nest_rubbed_oak',[.46,.35,.25]),('board_edge_honey',[.45,.325,.20])]:
 c=np.array(col);rgb=c*(1-pat[...,None])+np.array([.245,.20,.16])*pat[...,None];rgb+=((grain-.5)*.125+(fine-.5)*.025-scratch*.025)[...,None];Mats[n]['textures']=maps(rgb,grain*.065-scratch*.02)
# Woven jute, moderate stitch texture without high-frequency heavy aliasing.
woven=.5*np.sin(X*math.tau*35)+.5*np.sin(Y*math.tau*35);wear=smooth(70,13,9);stain=smooth(71,5,6)
for n,col in [('rice_sack_old',[.50,.43,.32]),('rice_sack_beige',[.58,.52,.40]),('rice_sack_mottled',[.43,.38,.29]),('jute_seam',[.36,.29,.20]),('cloth_tag_red',[.43,.11,.075])]:
 c=np.array(col);mix=np.clip((stain-.50)*.55,0,.25);rgb=c*(1-mix[...,None])+np.array([.28,.26,.21])*mix[...,None];rgb+=((wear-.5)*.07+(fine-.5)*.025+woven*.016)[...,None];Mats[n]['textures']=maps(rgb,woven*.022+wear*.035)
for n,col in [('blue_polymer',[.10,.25,.48]),('blue_worn',[.18,.30,.45]),('lid_warm',[.53,.49,.40]),('hose_green',[.10,.23,.17])]:
 c=np.array(col);scuff=np.clip((smooth(82,7,14)-.59)*1.2,0,.4);scratch=np.clip((smooth(83,19,72)-.83)*2.5,0,.5);rgb=c*(1-scuff[...,None])+np.array([.48,.45,.36])*scuff[...,None];rgb+=((fine-.5)*.018+scratch*.045)[...,None];Mats[n]['textures']=maps(rgb,scuff*.025+scratch*.015)
def box(s,m,a,b,e=.006):s.box(m,a,b,e)
def rod(s,m,a,b,r,N=12):s.rod(m,a,b,r,N)
def woodbox(s,m,a,b,e=.006,axis=1):
 # Real directional grain on every exposed beam/board face, independent
 # of whether its dominant plane is front-on, horizontal or end-grain.
 start=len(s.parts[m][0]) if m in s.parts else 0
 box(s,m,a,b,e);P,N,U=s.parts[m];d=np.eye(3)[axis]
 for i in range(start,len(P),3):
  n=np.array(N[i]);g=d-n*(n@d)
  if np.linalg.norm(g)<.15:
   k=int(np.argmin(abs(n)));g=np.eye(3)[k]-n*n[k]
  g/=np.linalg.norm(g);u=np.cross(n,g);u/=np.linalg.norm(u)
  for k in range(i,i+3):q=np.array(P[k]);U[k]=[float(q@u*1.7),float(q@g*1.7)]

def nest(cols):
 s=Mesh();w=cols*.4/2
 # Continuous exact level shelf surfaces, individual cabinet dividers and
 # narrow hand-worked front returns. Open cubbies, no animals in generic GLB.
 # The separate backboard remains visually substantial and opaque.
 woodbox(s,'nest_dark_elm',(-w+.001,0,-.19),(w-.001,1.5,-.17),.002)
 for k in range(cols+1):
  x=-w+k*.4
  woodbox(s,'aged_board',(x-.012,0,-.169),(x+.012,1.5,.171),.0015)
  woodbox(s,'board_edge_honey',(x-.011,.006,.17),(x+.011,1.494,.1892),.001)
  for y in (.028,.47,.93,1.39):rod(s,'iron_nail',[x,y,.188],[x,y,.19],.0035,8)
 for j in range(4):
  y=.04+j*.46
  # Main support top remains flat; narrow front finish stays at the same
  # source envelope depth and below support plane.
  woodbox(s,'nest_rubbed_oak',(-w,y,-.18),(w,y+.022,.1895),.001,0)
  for k in range(cols):
   x=-w+k*.4
   woodbox(s,'board_edge_honey',(x+.016,y+.002,.177),(x+.384,y+.019,.19),.0015,0)
 # Upper short framing lip lies above the final open nesting support tier.
 woodbox(s,'aged_board',(-w,.003,.157),(w,.035,.187),.002,0)
 woodbox(s,'aged_board',(-w,1.455,.158),(w,1.49,.187),.002,0)
 return s
def face(s,m,pts,desired,uv=None):
 pts=list(map(lambda x:np.asarray(x,float),pts));uv=list(uv)if uv is not None else None
 if np.dot(np.cross(pts[1]-pts[0],pts[2]-pts[0]),desired)<0:
  pts=[pts[0]]+list(reversed(pts[1:]))
  if uv is not None:uv=[uv[0]]+list(reversed(uv[1:]))
 if len(pts)==4:
  s.tri(m,*pts[:3],uv=None if uv is None else uv[:3]);s.tri(m,pts[0],pts[2],pts[3],uv=None if uv is None else [uv[k]for k in [0,2,3]])
 else:s.tri(m,*pts,uv=uv)
def sack(s,m,c,rx,rz,h,seed,axis):
 rng=random.Random(seed);phase=rng.random()*math.tau;N=28;cx,y,cz=c
 # Lumpy rounded superellipse pillow: broad compressed body and short
 # folded shoulders, not spheres or cubes. Individual closed sack.
 pr=[(0,.78),(.045,.90),(.15,.98),(.38,1.),(.67,.986),(.86,.91),(.96,.77),(1.,.64)]
 rings=[]
 for k,(v,rr)in enumerate(pr):
  ring=[]
  for j in range(N):
   a=j*math.tau/N;ca=math.cos(a);sa=math.sin(a);sx=math.copysign(abs(ca)**.53,ca);sz=math.copysign(abs(sa)**.53,sa);wig=.012*math.sin(a*5+phase)+.008*math.sin(a*8+k*.65+phase);X=cx+rx*sx*rr*(1+wig);Z=cz+rz*sz*rr*(1+wig);Y=y+h*v
   ring.append(np.array([X,Y,Z]))
  rings.append(ring)
 for k in range(len(pr)-1):
  for j in range(N):
   l=(j+1)%N;a,b,c1,d=rings[k][j],rings[k][l],rings[k+1][l],rings[k+1][j];n=(a+b+c1+d)/4-np.array([cx,y+h*.5,cz]);face(s,m,[a,b,c1,d],n,[(j/N,k/7),((j+1)/N,k/7),((j+1)/N,(k+1)/7),(j/N,(k+1)/7)])
 for j in range(N):
  l=(j+1)%N;face(s,m,[np.array([cx,y,cz]),rings[0][j],rings[0][l]],[0,-1,0]);face(s,m,[np.array([cx,y+h,cz]),rings[-1][j],rings[-1][l]],[0,1,0])
 # Folded sewn seam ridge on top shoulder, textured narrow dark cord.
 if axis==0:rod(s,'jute_seam',[cx-rx*.60,y+h-.014,cz],[cx+rx*.60,y+h-.014,cz],.005,12)
 else:rod(s,'jute_seam',[cx,y+h-.014,cz-rz*.60],[cx,y+h-.014,cz+rz*.60],.005,12)
def sacks():
 s=Mesh();pal=['rice_sack_old','rice_sack_beige','rice_sack_mottled','rice_sack_beige','rice_sack_old'];rng=random.Random(35)
 for j in range(4):
  base=j*.195;h=.235 if j==3 else .218
  for k in (-1,1):
   m=pal[(j*2+(k>0))%len(pal)]
   if j%2:sack(s,m,(.003*k,base,k*.168),.435,.170,h,rng.randrange(10000),0)
   else:sack(s,m,(k*.225,base,.003*k),.223,.337,h,rng.randrange(10000),1)
 # A faded plain cloth identification tag, visual scenery only. The
 # fold crosses the central join between sacks and carries no lettering.
 box(s,'cloth_tag_red',(-.118,.438,.331),(.118,.545,.345),.003)
 for x in (-.105,.105):rod(s,'jute_seam',[x,.444,.343],[x,.538,.343],.002,8)
 return s
def curve(s,m,pts,r=.012,N=12):
 pts=np.asarray(pts,float);count=len(pts);rings=[];nr=[];last=None
 for i,c in enumerate(pts):
  t=pts[min(i+1,count-1)]-pts[max(i-1,0)];t/=np.linalg.norm(t)
  if last is None:q=np.cross(t,np.eye(3)[int(np.argmin(abs(t)))]);q/=np.linalg.norm(q)
  else:q=last-t*np.dot(last,t);q/=np.linalg.norm(q)
  last=q;v=np.cross(t,q);n=np.array([q*math.cos(k*math.tau/N)+v*math.sin(k*math.tau/N)for k in range(N)]);nr.append(n);rings.append(c+r*n)
 for k in range(count-1):
  for j in range(N):
   l=(j+1)%N;n=nr[k][j]+nr[k][l]+nr[k+1][l]+nr[k+1][j];face(s,m,[rings[k][j],rings[k][l],rings[k+1][l],rings[k+1][j]],n)
 s.triangulate_ring(m,rings[0],pts[0]-pts[1]);s.triangulate_ring(m,rings[-1],pts[-1]-pts[-2])
def drum():
 s=Mesh()
 s.lathe('blue_polymer',0,0,[(0,.257),(.018,.278),(.045,.287),(.058,.284),(.065,.282),(.27,.282),(.279,.29),(.306,.29),(.315,.282),(.565,.282),(.576,.29),(.604,.29),(.614,.282),(.795,.282),(.815,.285),(.844,.269),(.865,.254)],64)
 s.lathe('blue_worn',0,0,[(.845,.261),(.853,.274),(.868,.277),(.882,.271)],64)
 s.lathe('lid_warm',0,0,[(.877,.248),(.885,.265),(.893,.265),(.9,.244)],64)
 # Generic closed lid shallow cap and modest molded grip detail.
 s.lathe('lid_warm',0,0,[(.899,.084),(.905,.084),(.910,.076)],40)
 for j in range(8):
  a=j*math.tau/8;x=.242*math.cos(a);z=.242*math.sin(a);rod(s,'blue_worn',[x,.864,z],[x,.881,z],.008,10)
 # Static draped hose and short dark end, decorative and nonfunctional.
 pts=[(.08,.897,.045),(.116,.896,.112),(.14,.882,.183),(.16,.84,.242),(.168,.748,.285),(.17,.625,.289),(.172,.46,.289),(.173,.31,.287)]
 curve(s,'hose_green',pts,.011,12)
 return s
models=[]
for name,family,fn in [
 ('aged-open-five-column-three-tiered-bird-loft-cubby-cabinet','aged-open-three-tiered-bird-loft-cubby-cabinet',lambda:nest(5)),
 ('aged-open-four-column-three-tiered-bird-loft-cubby-cabinet','aged-open-three-tiered-bird-loft-cubby-cabinet',lambda:nest(4)),
 ('stacked-aged-woven-grain-feed-sacks','stacked-aged-woven-grain-feed-sacks',sacks),
 ('scuffed-blue-household-water-drum-with-inert-draped-hose','scuffed-blue-household-water-drum-with-inert-draped-hose',drum)]:
 r=fn().export(O/(name+'.glb'),name);r['designFamily']=family;models.append(r);print(r['file'],r['triangles'],r['bytes'])
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three original independent generic scenery design families, one alternate cabinet width configuration; no original source assets or data.' ,'models':models},indent=2)+'\n')
