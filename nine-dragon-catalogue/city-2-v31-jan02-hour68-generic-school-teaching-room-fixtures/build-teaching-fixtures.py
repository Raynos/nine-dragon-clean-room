"""Independent source-neutral period teaching furniture, static visual scenery only."""
from pathlib import Path
import numpy as np,math,io,json,random
from PIL import Image
from fixture_common import Mesh,mat,Mats
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
for n,b,k,r,m in [
 ('teak_old',(.45,.29,.18),'wood',.68,0),('mortised_wood',(.36,.23,.145),'wood',.73,0),('teak_rubbed',(.49,.33,.20),'wood',.61,0),('ink_painted_wood',(.22,.29,.27),'wood',.72,0),('ink_drawer_face',(.29,.34,.29),'wood',.68,0),
 ('brass_old',(.43,.32,.17),'metal',.57,.67),('iron_dull',(.23,.23,.21),'metal',.64,.55),('slate_dark',(.16,.20,.20),'stone',.85,0),('blackboard_worn_wood',(.29,.19,.12),'wood',.71,0)
]:mat(n,b,k,r,m)
N=192;Y,X=np.mgrid[0:N,0:N].astype(float);X/=N;Y/=N
def png(a):
 f=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(f,format='PNG',optimize=True);return f.getvalue()
def smooth(seed,nx,ny):
 rng=np.random.default_rng(seed);a=rng.random((ny,nx));u=X*nx;v=Y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t)
 return (1-s)*(1-t)*a[j%ny,i%nx]+s*(1-t)*a[j%ny,(i+1)%nx]+(1-s)*t*a[(j+1)%ny,i%nx]+s*t*a[(j+1)%ny,(i+1)%nx]
def maps(rgb,h):
 dy,dx=np.gradient(h);n=np.stack([-dx*1.4,-dy*1.4,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return png(rgb),png(n*.5+.5)
fine=smooth(31,70,85);grain=.62*smooth(11,14,4)+.27*smooth(12,46,7)+.11*smooth(13,101,13);stain=smooth(16,7,5);scratch=np.clip((smooth(18,28,7)-.78)*2.7,0,.62)*np.clip((stain-.24),0,.7);chips=np.clip((smooth(21,30,22)+.3*fine-.85)*2.4,0,.58)
for n,col in [('teak_old',[.44,.30,.20]),('mortised_wood',[.33,.23,.15]),('teak_rubbed',[.49,.34,.23]),('ink_painted_wood',[.23,.31,.29]),('ink_drawer_face',[.28,.35,.31]),('blackboard_worn_wood',[.34,.23,.16])]:
 c=np.array(col);mix=np.clip((stain-.47)*.54,0,.28);rgb=c*(1-mix[...,None])+np.array([.19,.16,.13])*mix[...,None];rgb+=((grain-.5)*.12+(fine-.5)*.024-scratch*.037)[...,None]
 if 'ink_' in n:rgb=rgb*(1-chips[...,None])+np.array([.43,.30,.18])*chips[...,None]
 Mats[n]['textures']=maps(rgb,grain*.065+chips*.025-scratch*.016)
for n,col,pat in [('brass_old',[.43,.34,.185],[.24,.27,.19]),('iron_dull',[.245,.255,.235],[.42,.25,.14])]:
 c=np.array(col);m=np.clip((smooth(61,17,13)+.3*stain-.68)*.78,0,.48);rgb=c*(1-m[...,None])+np.array(pat)*m[...,None];rgb+=((fine-.5)*.035)[...,None];Mats[n]['textures']=maps(rgb,m*.055+fine*.018)
# Subtle irregular rubbed chalk dust on slate; no authored source notes or text.
dust=np.clip((smooth(75,7,21)+.2*stain-.48)*.43,0,.21);rub=.015*np.sin(X*math.tau*3+Y*math.tau*9);rgb=np.array([.17,.215,.205])+dust[...,None]*np.array([.10,.13,.11])+(fine-.5)[...,None]*.02+rub[...,None]*.28
Mats['slate_dark']['textures']=maps(rgb,dust*.018+fine*.012)
def box(s,m,a,b,e=.006):s.box(m,a,b,e)
def rod(s,m,a,b,r,N=12):s.rod(m,a,b,r,N)
def wood(s,m,a,b,e=.006,axis=1):
 start=len(s.parts[m][0])if m in s.parts else 0;box(s,m,a,b,e);P,N,U=s.parts[m];d=np.eye(3)[axis]
 for i in range(start,len(P),3):
  n=np.array(N[i]);g=d-n*(n@d)
  if np.linalg.norm(g)<.15:g=np.eye(3)[int(np.argmin(abs(n)))];g=g-n*(g@n)
  g/=np.linalg.norm(g);u=np.cross(n,g);u/=np.linalg.norm(u)
  for k in range(i,i+3):q=np.array(P[k]);U[k]=[float(q@u*1.8),float(q@g*1.8)]
def common(s,m):
 # Uniform continuous teaching support, real thick mortised table top,
 # four solid independent tapered-style feet and slotted aprons.
 wood(s,'teak_old',(-.238,.750,-.720),(.238,.826,.720),.006,2)
 for z in (-.656,.656):
  for x in (-.155,.155):
   wood(s,m,(x-.032,.020,z-.034),(x+.032,.750,z+.034),.006,1)
   box(s,'iron_dull',(x-.033,.023,z-.035),(x+.033,.071,z+.035),.004)
  wood(s,m,(-.186,.690,z-.036),(.186,.743,z+.036),.005,0)
 for x in (-.162,.162):
  wood(s,m,(x-.026,.657,-.622),(x+.026,.745,.622),.004,2)
 for z in (-.656,.656):wood(s,'mortised_wood',(-.184,.228,z-.0335),(.184,.277,z+.0335),.005,0)
 for x in (-.165,.165):
  for z in (-.656,.656):rod(s,'brass_old',[x,.700,z],[x,.708,z],.006,8)
def table():
 s=Mesh();common(s,'mortised_wood')
 # Open lower brace and two narrow timber stretchers beneath knee-height.
 wood(s,'mortised_wood',(-.088,.219,-.623),(.088,.287,.623),.004,2)
 for x in (-.150,.15):wood(s,'teak_rubbed',(x-.021,.232,-.625),(x+.021,.275,.625),.004,2)
 return s
def cabinet():
 s=Mesh();common(s,'ink_painted_wood')
 # Actual closed cupboard body and a shallow central drawer with discrete
 # paneled skin; front and matching rear handles remain within footprint.
 wood(s,'ink_painted_wood',(-.178,.143,-.638),(.178,.672,.638),.004,2)
 for side in (-1,1):
  x=side*.180
  wood(s,'ink_drawer_face',(x-.006,.557,-.584),(x+.006,.702,.584),.003,2)
  for z in (-.31,.31):
   wood(s,'ink_painted_wood',(x-.006,.181,z-.284),(x+.006,.527,z+.284),.003,1)
   xx=x+side*.008
   rod(s,'brass_old',[xx,.355,z-.028],[xx,.355,z+.028],.008,12)
  xx=x+side*.013
  for z in (-.055,.055):rod(s,'brass_old',[x,.622,z],[xx,.622,z],.008,10)
  rod(s,'brass_old',[xx,.622,-.055],[xx,.622,.055],.009,14)
 return s
def board():
 s=Mesh()
 # Full dark timber backing and real slate surface. Bare/no notes, so
 # later visual source contexts can retain their own marks separately.
 wood(s,'blackboard_worn_wood',(-1.26,-.069,-.022),(1.26,.944,.022),.005,0)
 box(s,'slate_dark',(-1.19,0,.023),(1.19,.877,.0348),.0015)
 for x in (-1.228,1.228):wood(s,'teak_rubbed',(x-.027,-.054,.020),(x+.027,.931,.034),.004,1)
 for y in (-.031,.911):wood(s,'teak_rubbed',(-1.197,y-.026,.020),(1.197,y+.026,.0335),.004,0)
 # Continuous writing/check tray with independently beveled outward lip.
 wood(s,'teak_old',(-1.23,-.061,.017),(1.23,-.003,.139),.003,0)
 wood(s,'teak_rubbed',(-1.229,-.054,.136),(1.229,-.004,.147),.002,0)
 for x in (-1.1,-.55,0,.55,1.1):
  rod(s,'brass_old',[x,.914,.032],[x,.914,.036],.005,10)
  rod(s,'brass_old',[x,-.032,.032],[x,-.032,.036],.005,10)
 return s
models=[]
for name,fn in [('open-mortised-teak-side-teaching-table-with-lower-brace',table),('ink-painted-side-teaching-cabinet-with-teak-top-and-drawer',cabinet),('wide-timber-framed-slate-teaching-board-with-writing-tray',board)]:
 r=fn().export(O/(name+'.glb'),name);r['designFamily']=name;models.append(r);print(r['file'],r['triangles'],r['bytes'])
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independently authored source-neutral generic teaching room scenery model families. No source geometry, notes, or placement.','models':models},indent=2)+'\n')
