"""Independent period treadle and textile furnishings, generic local metres.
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
for n,b,k,r,m in [('elm_table',(.45,.29,.17),'wood',.61,0),('dark_wood_frame',(.31,.22,.13),'wood',.63,0),('gold_trim',(.63,.46,.23),'metal',.46,.68),('black_enamel',(.12,.15,.14),'enamel',.45,.22),('thread_ivory',(.69,.64,.52),'burlap',.85,0),('thread_blue',(.28,.42,.53),'burlap',.85,0),('thread_red',(.53,.26,.22),'burlap',.85,0),('thread_green',(.37,.48,.32),'burlap',.85,0)]:mat(n,b,k,r,m)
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
def wheel(s,m,cx,cy,cz,r,t=.010,N=24):
 # Cast open-spoked wheel, physically swept closed rim.
 pts=[[cx,cy+r*math.cos(i*math.tau/N),cz+r*math.sin(i*math.tau/N)]for i in range(N+1)];curve(s,m,pts,t,10)
 for i in range(6):
  a=i*math.tau/6;rod(s,m,[cx,cy+t*1.20*math.cos(a),cz+t*1.20*math.sin(a)],[cx,cy+r*math.cos(a),cz+r*math.sin(a)],t*.62,8)
 rod(s,'brass_rubbed',[cx-.018,cy,cz],[cx+.018,cy,cz],t*1.85,14)
def bent_arm(s,m,points,radii,N=22):
 pts=np.array(points,float);rings=[];norms=[];last=None
 for i,(c,r) in enumerate(zip(pts,radii)):
  t=pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)];t/=np.linalg.norm(t)
  q=np.cross(t,[0,0,1.]);q/=np.linalg.norm(q);v=np.cross(t,q);ns=np.array([q*math.cos(k*math.tau/N)+v*math.sin(k*math.tau/N) for k in range(N)]);rings.append(c+r*ns);norms.append(ns)
 def tri(a,b,c,n):
  n=np.array(n);f=np.cross(b-a,c-a);f/=max(np.linalg.norm(f),1e-12)
  if f@n.mean(0)<0:b,c=c,b;n=n[[0,2,1]];f=-f
  for i in range(3):
   if n[i]@f<.10:n[i]=f
  s.tri(m,a,b,c,n)
 for i in range(len(rings)-1):
  for j in range(N):
   k=(j+1)%N;tri(rings[i][j],rings[i][k],rings[i+1][k],[norms[i][j],norms[i][k],norms[i+1][k]])
   tri(rings[i][j],rings[i+1][k],rings[i+1][j],[norms[i][j],norms[i+1][k],norms[i+1][j]])
 s.triangulate_ring(m,rings[0],pts[0]-pts[1]);s.triangulate_ring(m,rings[-1],pts[-1]-pts[-2])
def folded(s,m,cx,cz,w,d,y,h=.032):
 # Closed curved fold across width and a tuck at the ends, non-overlapping
 # physical piece; smoother than stacked untextured source cuboids.
 nx,nz=11,5;A=[];B=[]
 for i in range(nx):
  ar=[];br=[]
  for j in range(nz):
   u=i/(nx-1);v=j/(nz-1);x=cx+w*(u-.5);z=cz+d*(v-.5);shape=.012*math.sin(math.pi*u)*math.sin(math.pi*v)+.004*math.sin(u*math.tau*2)*math.sin(v*math.pi)
   ar.append(np.array([x,y+h+shape,z]));br.append(np.array([x,y,z]))
  A.append(ar);B.append(br)
 for i in range(nx-1):
  for j in range(nz-1):
   s.quad(m,A[i][j],A[i+1][j],A[i+1][j+1],A[i][j+1],(0,1,0));s.quad(m,B[i][j],B[i+1][j],B[i+1][j+1],B[i][j+1],(0,-1,0))
 edges=[[(0,j)for j in range(nz)],[(nx-1,j)for j in range(nz)],[(i,0)for i in range(nx)],[(i,nz-1)for i in range(nx)]]
 for e,n in zip(edges,[(-1,0,0),(1,0,0),(0,0,-1),(0,0,1)]):
  for (i,j),(k,l) in zip(e,e[1:]):s.quad(m,A[i][j],A[k][l],B[k][l],B[i][j],n)
def machine():
 s=Mesh()
 # Fine furniture-grade top above iron treadle frame. Actual pedal and
 # visible open drive wheel are inert historic visual details.
 box(s,'elm_table',(-.52,.720,-.24),(.52,.765,.24),.012)
 for x in (-.438,.438):
  for z in (-.178,.178):
   rod(s,'iron_black',[x,.034,z],[x,.721,z],.020,14)
   box(s,'iron_black',(x-.035,0,z-.045),(x+.035,.036,z+.045),.006)
  curve(s,'iron_black',[[x,.075,-.175],[x,.17,-.121],[x,.28,-.12],[x,.40,0],[x,.28,.12],[x,.17,.121],[x,.075,.175]],.014,12)
  rod(s,'iron_black',[x,.625,-.17],[x,.625,.17],.017,12)
 for z in (-.13,.13):rod(s,'iron_black',[-.438,.14,z],[.438,.14,z],.016,14)
 box(s,'iron_black',(-.28,.112,-.115),(.18,.136,.115),.006)
 for x in np.linspace(-.252,.153,8):
  rod(s,'steel_dull',[x,.138,-.108],[x,.138,.108],.0045,8)
 wheel(s,'iron_black',.395,.39,0,.225,.014,30)
 # real closed black drive belt, guided within original table footprint
 curve(s,'rubber_bakelite',[[.414,.39,-.21],[.414,.62,-.16],[.414,.96,-.075],[.414,1.025,0],[.414,.96,.075],[.414,.62,.16],[.414,.39,.21],[.414,.247,.157],[.414,.168,0],[.414,.247,-.157],[.414,.39,-.21]],.007,10)
 # Smooth black enamel C-frame with shrunk arm and distinct needle access.
 box(s,'black_enamel',(-.205,.765,-.088),(.318,.801,.088),.012)
 bent_arm(s,'black_enamel',[[.255,.803,0],[.255,.873,0],[.247,.955,0],[.206,1.018,0],[.123,1.030,0],[.017,1.030,0],[-.089,1.025,0],[-.142,.997,0],[-.151,.936,0]], [.059,.067,.069,.065,.058,.052,.046,.043,.041])
 # Brass decorative rim and machine identity plate (no logo or source text).
 curve(s,'gold_trim',[[.235,.861,.060],[.235,.942,.066],[.195,1.010,.058],[.115,1.025,.052],[.030,1.026,.046],[-.055,1.023,.042],[-.112,1.008,.041]],.0055,10)
 box(s,'gold_trim',(.040,.992,.050),(.139,1.024,.056),.004)
 rod(s,'steel_dull',[-.151,.819,0],[-.151,.940,0],.006,12)
 box(s,'steel_dull',(-.176,.810,-.025),(-.123,.819,.025),.004)
 box(s,'steel_dull',(-.204,.8015,-.048),(-.088,.809,.048),.004)
 wheel(s,'steel_dull',.337,.982,0,.082,.010,24)
 rod(s,'brass_rubbed',[.318,.982,0],[.370,.982,0],.016,16)
 lathe(s,'thread_blue',.045,0,[(1.073,.028),(1.078,.035),(1.155,.035),(1.163,.028)],24)
 lathe(s,'gold_trim',.045,0,[(1.163,.036),(1.170,.036)],24)
 folded(s,'linen_indigo',-.32,.005,.30,.33,.766,.019)
 folded(s,'linen_sand',-.34,.022,.15,.21,.793,.015)
 # Cloth drop beyond table edge, not a new obstacle; closed textile.
 box(s,'linen_indigo',(-.466,.53,-.282),(-.169,.773,-.244),.005)
 return s
def spoolrack():
 s=Mesh()
 # Four thread spools along a suspended rail, vertical hangers join existing
 # upper support; all visual geometry remains shallow.
 rod(s,'steel_dull',[-.5,.022,0],[.5,.022,0],.013,16)
 for x in [-.495,.495]:
  rod(s,'iron_black',[x,.022,0],[x,2.261,0],.005,12)
  rod(s,'gold_trim',[x,.021,-.018],[x,.021,.018],.015,12)
 for i,x in enumerate([-.36,-.12,.12,.36]):
  lathe(s,'dark_wood_frame',x,0,[(.028,.039),(.042,.048),(.055,.038)],24)
  lathe(s,['thread_ivory','thread_blue','thread_red','thread_green'][i],x,0,[(.045,.032),(.073,.038),(.165,.028),(.187,.024)],26)
  lathe(s,'elm_table',x,0,[(.188,.030),(.197,.032),(.204,.027)],24)
  rod(s,'gold_trim',[x,.204,0],[x,.215,0],.008,10)
 return s
def crate():
 s=Mesh()
 # Open slat-sided work basket and protruding soft textile remnants.
 box(s,'dark_wood_frame',(-.18,0,-.20),(.18,.040,.20),.007)
 for x in [-.154,.154]:
  for z in [-.174,.174]:
   box(s,'elm_table',(x-.015,.04,z-.015),(x+.015,.421,z+.015),.006)
 for y in [.071,.168,.265,.362]:
  for z in [-.185,.185]:box(s,'elm_table',(-.15,y,z-.012),(.15,y+.072,z+.012),.006)
  for x in [-.166,.166]:box(s,'dark_wood_frame',(x-.012,y+.003,-.16),(x+.012,y+.069,.16),.006)
 for z in [-.185,.185]:box(s,'dark_wood_frame',(-.175,.398,z-.011),(.175,.428,z+.011),.004)
 for x in [-.166,.166]:box(s,'elm_table',(x-.010,.400,-.168),(x+.010,.425,.168),.005)
 # Cloth visible above open container and tucked into interior.
 folded(s,'linen_olive',0,0,.31,.34,.344,.055)
 folded(s,'linen_russet',-.014,.006,.24,.30,.420,.058)
 folded(s,'linen_sand',.048,.029,.14,.18,.470,.032)
 return s
def shelf():
 s=Mesh()
 # Three solid storage tiers, separate folded dyed textile stacks; open
 # construction preserves front depth and lower service walkway.
 for x in [-1.50,0,1.50]:
  for z in [-.155,.155]:
   box(s,'dark_wood_frame',(x-.025,0,z-.025),(x+.025,2.2,z+.025),.005)
 for y in [.50,1.10,1.70]:
  box(s,'elm_table',(-1.518,y-.035,-.19),(1.518,y,.19),.007)
  box(s,'dark_wood_frame',(-1.515,y-.051,.164),(1.515,y-.008,.185),.004)
 for m,y in enumerate([.50,1.10,1.70]):
  for k,x in enumerate([-1.23,-.77,-.28,.22,.70,1.19]):
   n=[2,3,4,2,3,2][(m+k)%6];h=.061+((m+k)%3)*.008
   for i in range(n):
    color=['linen_sand','linen_indigo','linen_ivory','linen_russet','linen_olive','linen_charcoal'][(k+m*2+i//2)%6]
    folded(s,color,x+.012*math.sin(i*2+k),.012*(i%2),.36-.007*(i%3),.315-.007*(i%2),y+.002+i*(h+.014),h)
 for x in [-1.50,1.50]:
  rod(s,'iron_black',[x,.13,-.14],[x,1.95,.14],.012,12)
 return s
models=[]
for name,fn in [
 ('period-cast-frame-treadle-sewing-workstation',machine),
 ('suspended-four-spool-textile-thread-rack',spoolrack),
 ('open-slatted-seamstress-cloth-bin-with-folded-remnants',crate),
 ('three-tier-loaded-folded-textile-workshop-rack',shelf)]:
 m=fn();r=m.export(O/(name+'.glb'),name);r['designFamily']=name;models.append(r);print(r['file'],r['triangles'],r['bytes'],flush=True)
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Four independently authored generic period textile workshop furnishing design families. No source fit, source geometry or room data.','models':models},indent=2)+'\n')
