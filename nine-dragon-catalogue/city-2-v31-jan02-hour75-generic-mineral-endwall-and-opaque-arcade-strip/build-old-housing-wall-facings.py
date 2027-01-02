from pathlib import Path
from fixture_common import Mesh,mat,Mats
from PIL import Image
import json,math,io,numpy as np
D=Path(__file__).resolve().parent;O=D/'models'
def mineral(name,base,seed,rough,wetpower=1):
 N=192;y,x=np.mgrid[0:N,0:N].astype(float);u=x/N;v=y/N;r=np.random.default_rng(seed)
 def noise(nx,ny,k):
  q=np.random.default_rng(k).uniform(0,1,(ny,nx));X=u*nx;Y=v*ny;i=X.astype(int);j=Y.astype(int);a=X-i;b=Y-j;a=a*a*(3-2*a);b=b*b*(3-2*b)
  return (1-b)*((1-a)*q[j%ny,i%nx]+a*q[j%ny,(i+1)%nx])+b*((1-a)*q[(j+1)%ny,i%nx]+a*q[(j+1)%ny,(i+1)%nx])
 broad=noise(3,3,seed+1);medium=noise(8,9,seed+2);aggregate=noise(34,32,seed+3);strata=noise(4,28,seed+4);flow=noise(18,3,seed+5);grain=r.normal(0,1,(N,N));damp=np.clip((broad*.6+medium*.4-.39)*2.2,0,1)*wetpower;run=np.clip((flow-.52)*2.1,0,1)*(.25+.75*damp);salt=np.clip((medium-.64)*3.1,0,1)*(1-.5*damp);pits=np.clip((aggregate-.76)*4.2,0,1);b=np.asarray(base);l=.90+.31*broad+.17*medium+.09*strata-.30*damp-.40*run+.20*salt-.18*pits+.020*grain
 rgb=b*l[...,None]+salt[...,None]*[.105,.088,.060]+damp[...,None]*[-.037,.026,.006]+run[...,None]*[.021,-.010,-.018]
 h=.027*medium+.04*aggregate+.011*strata-.10*pits-.045*run+.012*grain;dy,dx=np.gradient(h);n=np.stack([-dx*3.2,-dy*3.2,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
 def png(a):q=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(q,format='PNG',optimize=True);return q.getvalue()
 Mats[name]={'base':[1,1,1],'rough':rough,'metal':0,'textures':(png(rgb),png(n*.5+.5))}
mineral('weathered_old_eaves_lime',[.46,.40,.33],1803,.88)
mineral('damp_olive_cement',[.34,.39,.33],1805,.86)
mineral('narrow_worn_clay_base',[.40,.29,.23],1809,.89)
mineral('faded_ochre_plaster',[.49,.42,.35],1811,.86)
mineral('weathered_charcoal_junction',[.32,.31,.27],1817,.92)
mineral('boardcast_salt_trim',[.43,.42,.36],1823,.89)
mineral('oxide_dark_mineral_edge',[.39,.32,.25],1831,.88)
models=[]
# Closed panel geometry: structured variable relief front, congruent rear grid,
# and exact perimeter edge strips. No overlaid floating geometry, no open edges.
def panel(name,xx,yy,zf,faceMat,backMat,dep,description):
 q=Mesh();front=np.array([[[x,y,zf(i,j,x,y)]for i,x in enumerate(xx)]for j,y in enumerate(yy)]);back=front.copy();back[:,:,2]=-dep
 X=len(xx);Y=len(yy)
 for j in range(Y-1):
  for i in range(X-1):
   a,b,c,d=front[j,i],front[j,i+1],front[j+1,i+1],front[j+1,i]
   q.quad(faceMat(i,j),a,b,c,d,[0,0,1])
   a,b,c,d=back[j,i],back[j,i+1],back[j+1,i+1],back[j+1,i]
   q.quad(backMat,a,b,c,d,[0,0,-1])
 for i in range(X-1):
  q.quad(backMat,front[0,i],front[0,i+1],back[0,i+1],back[0,i],[0,-1,0]);q.quad(backMat,front[-1,i],front[-1,i+1],back[-1,i+1],back[-1,i],[0,1,0])
 for j in range(Y-1):
  q.quad(backMat,front[j,0],front[j+1,0],back[j+1,0],back[j,0],[-1,0,0]);q.quad(backMat,front[j,-1],front[j+1,-1],back[j+1,-1],back[j,-1],[1,0,0])
 m=q.export(O/(name+'.glb'),description);m.update(designFamily=name,closedDisjointComponents=1);models.append(m)


# Upper solid old-house endwall, broad continuous vertical field, framed
# upper cornice and weathered mineral bands. No inset hole or invented window.
xx=[-3.50,-3.44,-3.31,-3.24,-2.1,-2.05,-2.0,-.65,-.60,-.55,.55,.60,.65,2.,2.05,2.10,3.24,3.31,3.44,3.50]
yy=[-2.5,-2.43,-2.32,-2.18,-2.13,-2.08,-1.05,-1.01,-.96,.13,.17,.22,1.21,1.26,1.31,2.04,2.10,2.19,2.30,2.41,2.50]
def upperz(i,j,x,y):
 h=.04+.004*math.sin(i*2.4+j*.8)
 if abs(x)>3.3 or abs(y)>2.3:h-=.019
 if min(abs(y-k)for k in [-2.13,2.10])<.038:h-=.045
 if abs(x)>3.2 and abs(y)<2.25:h+=.014
 if abs(x)<3.15 and min(abs(y-k)for k in [-1.01,.17,1.26])<.026:h-=.012
 return h
def uppermat(i,j):
 y=(yy[j]+yy[j+1])/2;x=(xx[i]+xx[i+1])/2
 if y<-2.10:return 'damp_olive_cement'
 if y>2.1 or abs(x)>3.25:return 'boardcast_salt_trim'
 return 'weathered_old_eaves_lime'
panel('occupied-old-house-solid-endwall-facing',xx,yy,upperz,uppermat,'weathered_charcoal_junction',.085,'Original architectural facing for a solid occupied old-house end wall: long weathered mineral fields, shallow irregular form lines, restrained olive weatherline, capped shoulders and authentic unchanged-opening-free solid body role.')
# Narrow structural arcade/window/door-side wall strip, kept continuous
# instead of any fake aperture. Physical width fits narrow original opaque jamb.
xx=[-.74,-.71,-.65,-.57,-.53,-.47,-.18,-.14,-.10,.10,.14,.18,.47,.53,.57,.65,.71,.74]
yy=[-2.05,-1.99,-1.83,-1.76,-1.68,-1.60,-1.25,-1.18,-1.12,-.52,-.46,-.39,.52,.58,.64,1.54,1.60,1.78,1.89,1.98,2.05]
def jambz(i,j,x,y):
 h=.045+.003*math.sin(i*1.6+j*.9)
 if abs(x)>.62:h-=.02
 if min(abs(x-k)for k in [-.53,.53])<.037:h-=.048
 if min(abs(y-k)for k in [-1.68,-1.18])<.036:h-=.025
 if y>1.78:h+=.013
 return h
def jambmat(i,j):
 x=(xx[i]+xx[i+1])/2;y=(yy[j]+yy[j+1])/2
 if y<-1.68:return 'narrow_worn_clay_base'
 if y<-1.18:return 'damp_olive_cement'
 if abs(x)>.55:return 'boardcast_salt_trim'
 return 'faded_ochre_plaster'
panel('old-arcade-opaque-vertical-wall-strip',xx,yy,jambz,jambmat,'weathered_charcoal_junction',.085,'Closed narrow original-look opaque arcade wall lining: recessed vertical construction channels, ochre worn plaster, dark green mineral dado, weathered clay foot; not a functional door, window, or inserted aperture.')
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'Two independent source-neutral architectural facings; original designs, no original project source or fixtures.','models':models},indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in models])
