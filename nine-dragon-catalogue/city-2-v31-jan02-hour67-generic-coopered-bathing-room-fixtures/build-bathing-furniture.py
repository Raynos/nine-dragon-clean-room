"""Original source-neutral period domestic bathing scenery, local metres.
Closed segmented wood and dark patinated brass/iron rings, actual inset water surfaces.
"""
from pathlib import Path
import numpy as np,math,io,json,random
from PIL import Image
from fixture_common import Mesh,mat,Mats
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
for n,b,k,r,m in [
 ('stave_elm',(.45,.29,.17),'wood',.68,0),('stave_oak',(.39,.245,.145),'wood',.67,0),('stave_light',(.48,.32,.2),'wood',.66,0),('wet_stave_dark',(.29,.20,.125),'wood',.69,0),('rim_wood',(.47,.30,.19),'wood',.56,0),('iron_patina',(.28,.28,.245),'metal',.58,.65),('brass_patina',(.40,.32,.18),'metal',.49,.67),('water_deep',(.12,.22,.20),'glass',.17,.04),('aged_copper',(.36,.25,.14),'metal',.48,.55)
]:mat(n,b,k,r,m)
def png(a):
 f=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(f,format='PNG',optimize=True);return f.getvalue()
# Directional long grain with restrained stain, custom unwrap follows each
# stave from floor to rim. Grain cannot run crosswise on the standing panels.
N=256;Y,X=np.mgrid[0:N,0:N].astype(float);X/=N;Y/=N
def smooth(seed,nx,ny):
 rng=np.random.default_rng(seed);g=rng.random((ny,nx));u=X*nx;v=Y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t)
 return (1-s)*(1-t)*g[j%ny,i%nx]+s*(1-t)*g[j%ny,(i+1)%nx]+(1-s)*t*g[(j+1)%ny,i%nx]+s*t*g[(j+1)%ny,(i+1)%nx]
def maps(rgb,h):
 dy,dx=np.gradient(h);n=np.stack([-dx*2.,-dy*2.,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return png(rgb),png(n*.5+.5)
grain=smooth(11,33,5)*.55+smooth(12,87,9)*.30+smooth(13,146,15)*.15
stain=smooth(16,7,6);fine=smooth(18,100,100);crack=np.clip((smooth(22,113,8)-.77)*2.5,0,.55)*np.clip((stain-.25)*1.4,0,1)
for n,col in [('stave_elm',[.45,.30,.20]),('stave_oak',[.36,.23,.14]),('stave_light',[.48,.33,.225]),('wet_stave_dark',[.29,.20,.13]),('rim_wood',[.46,.30,.20])]:
 c=np.array(col);mix=np.clip((stain-.5)*.52,0,.25);rgb=c*(1-mix[...,None])+np.array([.20,.17,.13])*mix[...,None];rgb+=((grain-.5)*.15+(fine-.5)*.025-.04*crack)[...,None]
 Mats[n]['textures']=maps(rgb,grain*.07-crack*.025)
for n,col,rust in [('iron_patina',[.28,.29,.27],[.40,.22,.13]),('brass_patina',[.42,.33,.19],[.23,.27,.20]),('aged_copper',[.40,.27,.16],[.17,.30,.27])]:
 c=np.array(col);mix=np.clip((smooth(31,13,11)+.3*stain-.63)*.85,0,.6);rgb=c*(1-mix[...,None])+np.array(rust)*mix[...,None];rgb+=((fine-.5)*.035+(stain-.5)*.025)[...,None];Mats[n]['textures']=maps(rgb,mix*.05+fine*.02)
rip=.012*np.sin(X*math.tau*4+Y*math.tau*3)+.008*np.sin(X*math.tau*11-Y*math.tau*2)+.004*np.sin(X*math.tau*27+Y*math.tau*19)
Mats['water_deep']['textures']=maps(np.array([.12,.21,.195])+rip[...,None]*.27,rip*.67)
def face(s,m,pts,n,uv=None):
 pts=list(map(lambda x:np.asarray(x,float),pts));uv=list(uv) if uv is not None else None
 if np.dot(np.cross(pts[1]-pts[0],pts[2]-pts[0]),n)<0:
  pts=[pts[0]]+list(reversed(pts[1:]))
  if uv is not None:uv=[uv[0]]+list(reversed(uv[1:]))
 if len(pts)==4:
  s.tri(m,*pts[:3],uv=None if uv is None else uv[:3]);s.tri(m,pts[0],pts[2],pts[3],uv=None if uv is None else [uv[k] for k in [0,2,3]])
 else:s.tri(m,*pts,uv=uv)
def pt(a,r,y,rx,rz):return np.array([math.cos(a)*rx*r,y,math.sin(a)*rz*r])
def sector(s,m,rx,rz,a,b,y0,y1,out0,out1,in0,in1,caps=True,uvbase=0,inner=None):
 A,B=pt(a,out0,y0,rx,rz),pt(b,out0,y0,rx,rz);C,D=pt(b,out1,y1,rx,rz),pt(a,out1,y1,rx,rz)
 E,F=pt(a,in0,y0,rx,rz),pt(b,in0,y0,rx,rz);G,H=pt(b,in1,y1,rx,rz),pt(a,in1,y1,rx,rz)
 mid=(a+b)/2;rad=np.array([math.cos(mid)/rx,0,math.sin(mid)/rz]);tang=np.array([-math.sin(mid)*rx,0,math.cos(mid)*rz])
 uv=[(uvbase,0),(uvbase+1,0),(uvbase+1,1),(uvbase,1)]
 face(s,m,[A,B,C,D],rad,uv);face(s,inner or m,[E,F,G,H],-rad,uv);face(s,m,[D,C,G,H],[0,1,0]);face(s,m,[A,B,F,E],[0,-1,0])
 if caps:
  face(s,m,[A,D,H,E],-tang);face(s,m,[B,C,G,F],tang)
def ann(s,m,rx,rz,y0,y1,out0,out1,in0,in1,N=64,inner=None):
 for k in range(N):sector(s,m,rx,rz,k*math.tau/N,(k+1)*math.tau/N,y0,y1,out0,out1,in0,in1,False,k*.12,inner)
def ring(s,m,rx,rz,y0,y1,outer,inner):ann(s,m,rx,rz,y0,y1,outer,outer,inner,inner,64)
def disk(s,m,rx,rz,y0,y1,extent=1,N=64):
 lo=[pt(k*math.tau/N,extent,y0,rx,rz)for k in range(N)];hi=[pt(k*math.tau/N,extent,y1,rx,rz)for k in range(N)]
 for k in range(N):
  l=(k+1)%N;rad=(hi[k]+hi[l])*.5;rad[1]=0;face(s,m,[lo[k],lo[l],hi[l],hi[k]],rad)
  face(s,m,[np.array([0,y1,0]),hi[k],hi[l]],[0,1,0]);face(s,m,[np.array([0,y0,0]),lo[k],lo[l]],[0,-1,0])
def tub():
 s=Mesh();rx=.503;rz=.844;h=.62
 # Raised enclosed floor under water level and independently closed shell.
 disk(s,'wet_stave_dark',rx,rz,.015,.088,.922)
 ann(s,'wet_stave_dark',rx,rz,0,.617,.922,.985,.901,.937,72,'wet_stave_dark')
 palette=['stave_elm','stave_oak','stave_light','stave_elm','stave_oak'];rng=random.Random(73)
 for k in range(38):
  a=k*math.tau/38+.004;b=(k+1)*math.tau/38-.004
  sector(s,palette[rng.randrange(len(palette))],rx,rz,a,b,.004,.62,.935,1.,.920,.946,True,k*.237)
 # Genuine repeated hoops, dark seam with restrained aged brass lip. Distinct
 # planes prevent coincident visible surfaces.
 ring(s,'brass_patina',rx,rz,.107,.128,.957,.938)
 ring(s,'iron_patina',rx,rz,.442,.465,.993,.971)
 ring(s,'rim_wood',rx,rz,.609,.619,.989,.936)
 disk(s,'water_deep',rx,rz,.483,.49,.928)
 return s
def vat():
 s=Mesh();rx=.441;rz=.439;h=1.005
 disk(s,'wet_stave_dark',rx,rz,.011,.09,.90)
 ann(s,'wet_stave_dark',rx,rz,0,1.002,.918,.981,.878,.918,64,'wet_stave_dark')
 rng=random.Random(125);pal=['stave_elm','stave_oak','stave_light','stave_elm','stave_oak']
 for k in range(27):
  a=k*math.tau/27+.004;b=(k+1)*math.tau/27-.004
  sector(s,pal[rng.randrange(len(pal))],rx,rz,a,b,.004,1.005,.934,1.,.916,.926,True,k*.19)
 for y,r in [(.14,.955),(.50,.978),(.86,.998)]:ring(s,'iron_patina',rx,rz,y-.013,y+.013,r,r-.019)
 ring(s,'rim_wood',rx,rz,.993,1.001,.982,.922)
 disk(s,'water_deep',rx,rz,.853,.859740,.915)
 # Static generic wooden scoop resting in the vessel, strictly decorative.
 s.rod('stave_elm',[.08,.865,.09],[.327,.995,.18],.012,16)
 return s
models=[]
for name,fn in [('oval-staved-wooden-bathing-tub-with-patinated-hoops-and-water',tub),('upright-coopered-water-vat-with-aged-wood-and-iron-hoops',vat)]:
 r=fn().export(O/(name+'.glb'),name);r['designFamily']=name;models.append(r);print(r['file'],r['triangles'],r['bytes'])
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Two independently authored source-neutral period domestic bathing scenery fixtures, no original source geometry or placement.','models':models},indent=2)+'\n')
