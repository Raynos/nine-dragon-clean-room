"""Independent period industrial display furniture and inert scenery trays in generic local metres.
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

def bench():
 s=Mesh()
 box(s,'elm_heavy',(-2.23,.775,-.45),(2.23,.86,.45),.015)
 for x in (-2.07,0,2.07):
  for z in (-.355,.355):
   box(s,'aged_timber',(x-.063,0,z-.06),(x+.063,.776,z+.06),.012)
  box(s,'rubbed_timber',(x-.052,.20,-.39),(x+.052,.30,.39),.006)
  rod(s,'iron_black',[x,.14,-.33],[x,.69,.33],.014,12)
 for z in (-.355,.355):
  for a,b in ((-2.07,-.055),(.055,2.07)):
   box(s,'aged_timber',(a,.663,z-.039),(b,.772,z+.039),.008)
 for a,b in ((-2.07,-.06),(.06,2.07)):
  box(s,'aged_timber',(a,.17,-.047),(b,.28,.047),.007)
 # Mortise peg ends, worn steel corner shoes and veneer details below
 # the continuous flat display surface.
 for x in (-2.07,0,2.07):
  for z in (-.355,.355):
   box(s,'hood_iron_soot',(x-.066,.015,z-.063),(x+.066,.09,z+.063),.004)
   k=1 if z>0 else -1
   for y in (.705,.748):
    rod(s,'rolled_iron_edge',[x,y,z+k*.060],[x,y,z+k*.065],.010,10)
 return s
def tray():
 s=Mesh()
 # A generic inert steel-sided industrial display crate, no operative
 # machinery or shape-specific internal design. Recess is simply a flat
 # dark backing plane. Four solid independent side rails and a base.
 box(s,'refractory_soot',(-.299,.004,-.217),(.299,.165,.217),.002)
 for side in (-1,1):
  z=.247*side
  box(s,'hood_iron_soot',(-.314,0,z-.0165),(.314,.193,z+.0165),.007)
  box(s,'rolled_iron_edge',(-.321,.181,z-.017),(.321,.20,z+.017),.004)
  box(s,'iron_rust',(-.308,.012,z-.016),(.308,.027,z+.016),.003)
  # Weathered blistered rail faces and rivet heads stay inside envelope.
  for x in (-.252,-.125,0,.125,.252):
   rod(s,'iron_black',[x,.098,z+side*.015],[x,.098,z+side*.018],.007,10)
  for x in (-.22,.22):
   box(s,'hood_iron_worn',(x-.014,.036,z-.019),(x+.014,.168,z+.019),.003)
 for side in (-1,1):
  x=.327*side
  box(s,'hood_iron_soot',(x-.017,0,-.224),(x+.017,.194,.224),.007)
  box(s,'rolled_iron_edge',(x-.016,.181,-.229),(x+.016,.20,.229),.004)
  box(s,'iron_rust',(x-.016,.013,-.218),(x+.016,.028,.218),.003)
  for z in (-.15,0,.15):
   rod(s,'iron_black',[x+side*.015,.105,z],[x+side*.018,.105,z],.007,10)
  for z in (-.16,.16):
   box(s,'hood_iron_worn',(x-.019,.038,z-.014),(x+.019,.169,z+.014),.003)
 # Small front and rear exterior corner collars do not extend beyond
 # overall frame. Subtle shallow surface detail only.
 for x in (-.294,.294):
  for z in (-.246,.246):
   box(s,'iron_black',(x-.012,.034,z-.015),(x+.012,.174,z+.015),.004)
 return s
models=[]
for name,fn in [('period-industrial-thick-top-mortised-display-bench',bench),('aged-riveted-steel-inert-display-tray',tray)]:
 r=fn().export(O/(name+'.glb'),name);r['designFamily']=name;models.append(r);print(r['file'],r['triangles'],r['bytes'],flush=True)
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Two independently authored source-neutral generic industrial scenery furnishing families. No original source geometry, identities, or placements.','models':models},indent=2)+'\n')
