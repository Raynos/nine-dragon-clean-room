"""Independent period open-smithy fixtures in generic local metres.
Source-neutral original procedural PBR textures, no source geometry or placement.
"""
from pathlib import Path
import numpy as np,math,io,json,random
from PIL import Image
from fixture_common import Mesh,mat,Mats
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
for n,b,k,r,m in [
 ('brick_fire_old',(.45,.25,.17),'stone',.93,0),('brick_warm',(.56,.33,.23),'stone',.91,0),('brick_dark',(.32,.20,.15),'stone',.95,0),('old_mortar',(.23,.22,.19),'stone',.93,0),
 ('refractory_soot',(.33,.30,.25),'stone',.96,0),('hood_iron_soot',(.21,.22,.21),'metal',.75,.63),('hood_iron_worn',(.31,.28,.24),'metal',.64,.60),('iron_black',(.17,.18,.17),'metal',.70,.55),('rolled_iron_edge',(.33,.30,.25),'metal',.53,.68),('iron_rust',(.43,.26,.17),'metal',.72,.49),('water_dark',(.10,.16,.17),'glass',.19,.08),('elm_heavy',(.40,.26,.16),'wood',.66,0),('aged_timber',(.30,.20,.12),'wood',.74,0),('rubbed_timber',(.48,.31,.18),'wood',.67,0)
]:mat(n,b,k,r,m)
def png(a):
 b=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(b,format='PNG',optimize=True);return b.getvalue()
def textures():
 N=256;Y,X=np.mgrid[0:N,0:N].astype(float);X/=N;Y/=N
 def smooth(seed,nx,ny):
  rng=np.random.default_rng(seed);a=rng.random((ny,nx));u=X*nx;v=Y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t);return (1-s)*(1-t)*a[j%ny,i%nx]+s*(1-t)*a[j%ny,(i+1)%nx]+(1-s)*t*a[(j+1)%ny,i%nx]+s*t*a[(j+1)%ny,(i+1)%nx]
 def maps(rgb,h):
  dy,dx=np.gradient(h);nm=np.stack([-dx*1.8,-dy*1.8,np.ones_like(dx)],-1);nm/=np.linalg.norm(nm,axis=-1,keepdims=True);return png(rgb),png(nm*.5+.5)
 s=smooth(31,13,11);f=smooth(32,76,68);b=smooth(33,6,5)
 for n,col in [('brick_fire_old',[.45,.27,.19]),('brick_warm',[.54,.33,.23]),('brick_dark',[.34,.23,.18]),('old_mortar',[.28,.26,.21]),('refractory_soot',[.34,.31,.27])]:
  col=np.array(col);pat=np.clip((b+.3*s-.53)*.65,0,.35);rgb=col*(1-pat[...,None])+np.array([.22,.21,.19])*pat[...,None];rgb+=(.10*(s-.5)+.07*(f-.5))[...,None];Mats[n]['textures']=maps(rgb,s*.09+f*.04)
 for n,col in [('hood_iron_soot',[.23,.23,.21]),('hood_iron_worn',[.32,.28,.24]),('iron_black',[.19,.20,.18]),('rolled_iron_edge',[.37,.33,.28]),('iron_rust',[.25,.255,.245])]:
  col=np.array(col);pat=np.clip((b+.28*s-.55)*.56,0,.48)
  if n=='iron_rust':
   streak=smooth(71,20,4);pat=np.clip(.70*pat+.48*np.clip((streak-.59)*1.8,0,1),0,.65)
   rust=np.array([.45,.23,.115]);rgb=col*(1-pat[...,None])+rust*pat[...,None];rgb+=((.035*(s-.5)+.018*(f-.5))-.025*Y)[...,None];Mats[n]['textures']=maps(rgb,pat*.11+f*.028)
  else:
   rgb=col*(1-pat[...,None])+np.array([.41,.25,.14])*pat[...,None];rgb+=(.04*(s-.5)+.029*(f-.5))[...,None];Mats[n]['textures']=maps(rgb,pat*.08+f*.02)
 # Broad worn timber grain runs along the working surface, with low
 # contrast soot staining, pitted edge marks and dark longitudinal pores.
 grain=smooth(82,7,36)*.45+smooth(83,8,112)*.55;soot=smooth(84,7,7);scratch=np.clip((smooth(85,15,158)-.78)*2.8,0,.6)*np.clip((soot-.30)*1.6,0,1)
 for n,col in [('elm_heavy',[.36,.28,.20]),('aged_timber',[.27,.21,.15]),('rubbed_timber',[.40,.31,.22])]:
  col=np.array(col);mask=np.clip((soot-.46)*.65,0,.30);rgb=col*(1-mask[...,None])+np.array([.18,.17,.14])*mask[...,None]
  rgb+=((grain-.5)*.20+.04*(f-.5)-scratch*.037)[...,None]
  rgb+=scratch[...,None]*np.array([.035,.029,.020])
  Mats[n]['textures']=maps(rgb,grain*.075-scratch*.019)
 ripple=.007*np.sin(X*math.tau*8+Y*math.tau*3)+.004*np.sin(Y*math.tau*11-X*math.tau*2);rgb=np.array([.10,.15,.16])+(ripple*.35)[...,None];Mats['water_dark']['textures']=maps(rgb,ripple*.35)
textures()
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
def hearth():
 s=Mesh()
 # Full structural refractory brick base, original role as a coal-bearing
 # masonry table. Soot-dark top face remains a level bearing surface.
 box(s,'old_mortar',(-.744,0,-.519),(.744,.786,.519),.012)
 box(s,'refractory_soot',(-.75,.775,-.525),(.75,.82,.525),.012)
 cols=['brick_fire_old','brick_warm','brick_dark','brick_fire_old','brick_dark']
 # Real separate veneer bricks with narrow mortar channels; no coincident
 # coplanar faces at corner joints. Entire masonry always within outer bounds.
 rng=random.Random(41)
 for row in range(7):
  y=.012+row*.109;hi=y+.098
  for side in (-1,1):
   zz=side*.514;start=-.733-(row%2)*.105;i=0
   while start<.737:
    a=max(-.735,start+.006);b=min(.735,start+.205-.006)
    if b-a>.025:
     box(s,cols[(row*3+i+side)%len(cols)],(a,y,zz-.008),(b,hi,zz+.008),.007)
    start+=.21;i+=1
  for side in (-1,1):
   xx=side*.737;start=-.497-(row%2)*.105;i=0
   while start<.497:
    a=max(-.497,start+.006);b=min(.497,start+.205-.006)
    if b-a>.025:box(s,cols[(row+i*2+side)%len(cols)],(xx-.008,y,a),(xx+.008,hi,b),.007)
    start+=.21;i+=1
 # Outer worn iron retaining strip just below level hearth surface.
 for side in (-1,1):
  z=side*.523;box(s,'hood_iron_worn',(-.688,.730,z-.002),(.688,.752,z+.002),.001)
 return s
def solid_panel(s,m,a,b,c,d,inside,t=.018):
 # Closed thin quadrilateral panel with finite physical thickness along
 # inward direction; opening remains a real hollow, not a solid wedge.
 q=np.array([a,b,c,d],float);v=np.asarray(inside,float);v/=np.linalg.norm(v);r=q+v*t
 s.quad(m,*q,-v);s.quad(m,*r,v)
 for i in range(4):
  j=(i+1)%4;a,b,c,d=q[i],q[j],r[j],r[i];ctr=(a+b+c+d)*.25;s.quad(m,a,b,c,d,ctr-(q.mean(0)+r.mean(0))*.5)
def hood():
 s=Mesh();lo=[[-.84,0,.565],[.84,0,.565],[.84,0,-.565],[-.84,0,-.565]];hi=[[-.22,.94,-.06],[.22,.94,-.06],[.22,.94,-.565],[-.22,.94,-.565]]
 # Three true thin hood faces. Back is supported by existing room wall,
 # lower and upper openings remain genuinely open.
 solid_panel(s,'hood_iron_soot',lo[0],lo[1],hi[1],hi[0],[0,0,-1],.022)
 solid_panel(s,'hood_iron_worn',[.84,0,.531],lo[2],hi[2],[.22,.94,-.097],[-1,0,0],.022)
 solid_panel(s,'hood_iron_worn',lo[3],[-.84,0,.531],[-.22,.94,-.097],hi[3],[1,0,0],.022)
 # Straight continuation duct, open below and above. Leave seam gaps at
 # hidden joints rather than coincident same-facing panel faces.
 solid_panel(s,'hood_iron_soot',[-.22,.941,-.060],[.22,.941,-.060],[.22,1.55,-.060],[-.22,1.55,-.060],[0,0,-1],.018)
 solid_panel(s,'hood_iron_worn',[.219,.941,-.087],[.219,.941,-.565],[.219,1.55,-.565],[.219,1.55,-.087],[-1,0,0],.018)
 solid_panel(s,'hood_iron_worn',[-.219,.941,-.565],[-.219,.941,-.087],[-.219,1.55,-.087],[-.219,1.55,-.565],[1,0,0],.018)
 rod(s,'rolled_iron_edge',[-.827,.014,.565],[.827,.014,.565],.013,12)
 for e in (-1,1):
  rod(s,'rolled_iron_edge',[e*.836,.014,.55],[e*.836,.014,-.552],.012,12)
  rod(s,'rolled_iron_edge',[e*.821,.021,.554],[e*.212,.929,-.058],.010,12)
 for y in [.12,.88]:
  width=.84-(.84-.22)*(y/.94);z=.565-(.565+.06)*(y/.94)
  rod(s,'rolled_iron_edge',[-width+.02,y,z],[width-.02,y,z],.008,12)
  for x in np.linspace(-width+.05,width-.05,7 if y<.5 else 3):rod(s,'iron_black',[x,y+.016,z-.003],[x,y+.016,z+.008],.0055,10)
 return s
def ring_shell(s,m,profile,N=48):
 # Closed annular lathed wall profile; inner surface faces inward, not
 # faux solid disk. All components remain positive closed volumes.
 rings=[np.array([[r*math.cos(i*math.tau/N),y,r*math.sin(i*math.tau/N)]for i in range(N)])for y,r in profile]
 for k in range(len(rings)):
  l=(k+1)%len(rings);dy=profile[l][0]-profile[k][0];dr=profile[l][1]-profile[k][1]
  for i in range(N):
   j=(i+1)%N;a=(i+.5)*math.tau/N;n=[math.cos(a)*dy,-dr,math.sin(a)*dy];s.quad(m,rings[k][i],rings[k][j],rings[l][j],rings[l][i],n)
def vat():
 s=Mesh()
 ring_shell(s,'iron_rust',[(0,.244),(.025,.265),(.095,.281),(.49,.292),(.585,.292),(.608,.300),(.62,.294),(.618,.269),(.585,.258),(.10,.235),(.060,.215)])
 rod(s,'iron_black',[0,.039,0],[0,.072,0],.232,40)
 for y in [.12,.47]:ring_shell(s,'rolled_iron_edge',[(y-.016,.285),(y-.008,.297),(y+.008,.297),(y+.016,.287),(y+.010,.282),(y-.010,.282)],40)
 # Actual round static water, never a square plane protruding through wall.
 rod(s,'water_dark',[0,.546,0],[0,.55,0],.256,48)
 # Riveted vertical seam, slight relief within outer cylinder.
 for y in np.linspace(.17,.43,6):rod(s,'iron_black',[.0,y,.289],[.0,y,.296],.009,10)
 return s
def counter():
 s=Mesh()
 # Thick continuous tool-bearing wood surface, exact top y .95; source
 # independent existing tools can remain seated on it.
 box(s,'elm_heavy',(-1,.884,-.28),(1,.95,.28),.014)
 for x in (-.853,.853):
  for z in (-.198,.198):
   box(s,'aged_timber',(x-.048,0,z-.046),(x+.048,.885,z+.046),.010)
  rod(s,'iron_black',[x,.16,-.17],[x,.67,.17],.012,12)
  box(s,'rubbed_timber',(x-.057,.16,-.205),(x+.057,.22,.205),.006)
  box(s,'aged_timber',(x-.057,.787,-.205),(x+.057,.872,.205),.007)
 for z in (-.19,.19):
  box(s,'aged_timber',(-.855,.795,z-.029),(.855,.864,z+.029),.006)
  box(s,'aged_timber',(-.81,.147,z-.024),(.81,.207,z+.024),.007)
 # Dark old timber apron, separate vertical slats and a visible backing
 # layer, no invented object occupying original source contact surface.
 box(s,'aged_timber',(-.82,.122,.176),(.82,.767,.201),.005)
 for i in range(11):
  x=-.75+i*.143;box(s,'elm_heavy',(x-.065,.137,.200),(x+.065,.752,.222),.005)
 for x in [-.72,.0,.72]:
  rod(s,'iron_black',[x,.19,.221],[x,.19,.230],.008,10)
  rod(s,'iron_black',[x,.70,.221],[x,.70,.230],.008,10)
 return s
models=[]
for name,fn in [
 ('period-refractory-brick-forge-hearth-bearing-base',hearth),
 ('open-three-sided-tapered-smithy-extraction-hood-and-duct',hood),
 ('riveted-round-quench-vat-with-inset-water',vat),
 ('period-smithy-trestle-tool-counter-with-dark-timber-apron',counter)]:
 m=fn();r=m.export(O/(name+'.glb'),name);r['designFamily']=name;models.append(r);print(r['file'],r['triangles'],r['bytes'],flush=True)
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Four independently authored source-neutral period forge furnishing design families. No source fit, source geometry or placement information.','models':models},indent=2)+'\n')
