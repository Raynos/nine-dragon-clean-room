from pathlib import Path
import numpy as np,math,io,json,hashlib
from PIL import Image
from fixture_common import Mesh,mat,Mats
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
# Seamless authored mineral, encaustic faience and patinated metal maps; no imported assets.
def surf(name,color,kind,rough,metal=0):
 N=256; yy,xx=np.mgrid[:N,:N];x=xx/N;y=yy/N;r=np.random.default_rng(sum(map(ord,name)));noise=r.normal(0,1,(N,N))
 def tileNoise(nx,ny,seed):
  g=np.random.default_rng(seed).uniform(-1,1,(ny,nx));u=x*nx;v=y*ny;i=u.astype(int);j=v.astype(int);a=u-i;b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b)
  return (1-a)*(1-b)*g[j%ny,i%nx]+a*(1-b)*g[j%ny,(i+1)%nx]+(1-a)*b*g[(j+1)%ny,i%nx]+a*b*g[(j+1)%ny,(i+1)%nx]
 f=tileNoise(5,7,91)+.25*tileNoise(18,24,92);grain=tileNoise(37,51,93);streak=tileNoise(11,2,94);h=.015*noise+.05*grain
 c=np.array(color)[None,None,:]*np.clip(.91+.10*f+.045*grain+.035*streak+.012*noise,.55,1.18)[...,None]
 if kind=='tile':
  u=x*3;v=y*3;ix=u.astype(int);iy=v.astype(int);dx=np.minimum(u%1,1-u%1);dy=np.minimum(v%1,1-v%1)
  gap=np.clip((np.minimum(dx,dy)-.012)*75,0,1); tilecolors=np.random.default_rng(42).uniform(.75,1.10,(3,3));t=tilecolors[iy%3,ix%3];c=c*t[...,None];c=c*gap[...,None]+np.array([.20,.22,.18])*(1-gap[...,None]);h+=.10*gap
 if kind=='metal':
  patina=np.clip((f+.19*streak-.13)*.48,0,.5);c=c*(1-patina[...,None])+np.array([.16,.29,.21])*patina[...,None];h+=.018*streak
 if kind=='stone':h+=.028*f
 dy,dx=np.gradient(h);n=np.stack([-dx*2.1,-dy*2.1,np.ones_like(dx)],axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
 def png(a):
  b=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(b,format='PNG',optimize=True);return b.getvalue()
 Mats[name]={'base':color,'rough':rough,'metal':metal,'textures':(png(c),png(n*.5+.5))}
surf('dark_mineral_foot',[.34,.37,.32],'stone',.84)
surf('aged_cream_green_faience',[.72,.74,.55],'tile',.57)
surf('oxblood_glazed_collar',[.43,.16,.105],'stone',.49)
surf('antique_warm_brass',[.57,.40,.18],'metal',.48,.56)
surf('deep_patinated_iron',[.29,.37,.32],'metal',.58,.59)
surf('gilt_raised_bead',[.66,.47,.22],'metal',.47,.62)
surf('burnished_red_moulding',[.52,.19,.12],'stone',.44)
s=Mesh();inner=1.605
def ring(y,r,c):return np.array([[-r+c,y,-r],[r-c,y,-r],[r,y,-r+c],[r,y,r-c],[r-c,y,r],[-r+c,y,r],[-r,y,r-c],[-r,y,-r+c]])
def sleeve(profile,mats,inside):
 # Profiles occupy only outer shell. Open continuous core, no hidden solid cap.
 rr=[ring(y,r,c)for y,r,c in profile];yy=[p[0]for p in profile]
 for k in range(len(rr)-1):
  for j in range(8):
   a,b,c,d=rr[k][j],rr[k][(j+1)%8],rr[k+1][(j+1)%8],rr[k+1][j];rad=(a+b+c+d)*.25;rad[1]=0;s.quad(mats[k],a,b,c,d,rad)
 A=ring(yy[0],inner,.001);B=ring(yy[-1],inner,.001)
 for j in range(8):
  k=(j+1)%8;rad=(A[j]+A[k])*.5;rad[1]=0
  s.quad(inside,A[j],A[k],B[k],B[j],-rad)
  s.quad(inside,A[j],rr[0][j],rr[0][k],A[k],(0,-1,0))
  s.quad(inside,B[j],B[k],rr[-1][k],rr[-1][j],(0,1,0))
sleeve([(0.001,1.746,.038),(.032,1.776,.035),(.09,1.776,.035),(.12,1.749,.025),(.44,1.742,.025),(.48,1.776,.035),(.52,1.776,.035),(.549,1.746,.035)],['dark_mineral_foot']*7,'dark_mineral_foot')
sleeve([(.551,1.665,.004),(2.499,1.665,.004)],['aged_cream_green_faience'],'aged_cream_green_faience')
sleeve([(2.501,1.686,.028),(2.528,1.715,.025),(2.557,1.715,.025),(2.583,1.685,.02),(2.713,1.685,.02),(2.743,1.715,.025),(2.77,1.715,.025),(2.799,1.685,.025)],['oxblood_glazed_collar','burnished_red_moulding','oxblood_glazed_collar','oxblood_glazed_collar','oxblood_glazed_collar','burnished_red_moulding','oxblood_glazed_collar'],'oxblood_glazed_collar')
sleeve([(4.351,1.662,.017),(4.374,1.685,.015),(4.4,1.685,.015),(4.414,1.658,.012),(4.486,1.658,.012),(4.5,1.685,.015),(4.526,1.685,.015),(4.549,1.662,.017)],['antique_warm_brass','gilt_raised_bead','antique_warm_brass','antique_warm_brass','antique_warm_brass','gilt_raised_bead','antique_warm_brass'],'antique_warm_brass')
for h in [10,20,30,40]:
 sleeve([(h+.001,1.65,.025),(h+.026,1.676,.024),(h+.055,1.676,.024),(h+.079,1.65,.020),(h+.27,1.65,.020),(h+.294,1.676,.024),(h+.323,1.676,.024),(h+.349,1.65,.025)],['deep_patinated_iron']*7,'deep_patinated_iron')
key='tall-historic-square-column-open-core-facade-cladding-assembly';m=s.export(O/(key+'.glb'),'Independent open-core square column collar and ceramic plinth system; eight closed sleeves, no core or fixtures.');m['designFamily']=key
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'One statically authored abstract cladding system; no original source objects, placements, art or lighting.','models':[m]},indent=2)+'\n');print(m)
