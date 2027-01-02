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
mineral('weathered_warm_cast',[.43,.37,.30],17511,.87)
mineral('cast_cool_old_lime',[.40,.41,.37],17513,.89)
mineral('aged_ochre_mineral_belt',[.41,.30,.22],17517,.88)
mineral('moss_dark_ceramic_plinth',[.27,.35,.31],17519,.79,1.2)
mineral('dark_aged_joint',[.34,.31,.27],17523,.92)
mineral('water_stained_foundation',[.31,.34,.28],17529,.72,1.4)
mineral('wet_mineral_runoff',[.25,.31,.27],17531,.73,1.5)
mineral('salt_bleached_foundation',[.39,.40,.32],17533,.82,1.2)
mineral('aged_stone_return',[.43,.38,.31],17539,.90)
mineral('dark_stone_return',[.40,.36,.30],17541,.91)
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

# Main high structural pier, broad vertical recessed channels, deliberate
# irregular panel course rhythm, narrow oxidized mineral datums near foot.
xx=[-1.72,-1.68,-1.57,-1.51,-1.24,-1.20,-1.16,-.61,-.56,-.52,.52,.56,.61,1.16,1.20,1.24,1.51,1.57,1.68,1.72]
yy=[-4.,-3.94,-3.80,-3.58,-3.52,-3.43,-3.24,-3.14,-2.93,-2.83,-2.65,-2.57,-2.50,-1.09,-1.04,-.98,.61,.66,.72,2.18,2.23,2.29,3.55,3.62,3.76,3.84,3.95,4.]
vertical=[-1.20,1.20];cross=[-2.57,2.23]
def pierz(i,j,x,y):
 h=.045
 if i in (0,len(xx)-1)or j in (0,len(yy)-1):h-=.035
 if min(abs(x-k)for k in vertical)<.028:h-=.032
 if abs(x)<.575 and abs(x)>.53 and (y<-2.45 or y>2.35):h-=.014
 if min(abs(y-k)for k in cross)<.032:h-=.022
 if min(abs(y-k)for k in [-1.04,.66])<.025 and abs(x)>1.20:h-=.016
 if -3.52<y<-3.14:h-=.018
 if abs(y+2.65)<.10 or abs(y-3.76)<.10:h+=.025
 return h+.003*math.sin(i*3+j*.83)
def piermat(i,j):
 x=(xx[i]+xx[i+1])/2;y=(yy[j]+yy[j+1])/2
 if min(abs(x-k)for k in vertical)<.023 or (min(abs(y-k)for k in cross)<.026 and abs(x)>1.14):return 'dark_aged_joint'
 if y<-3.54:return 'moss_dark_ceramic_plinth'
 if -3.54<y<-3.10:return 'aged_ochre_mineral_belt'
 if abs(x)>1.24:return 'cast_cool_old_lime'
 return 'weathered_warm_cast'
panel('aged-vertical-cast-pier-relief-facing',xx,yy,pierz,piermat,'dark_aged_joint',.095,'Closed monumental cast structural pier facing with vertical recessed boardform channels, uneven cast courses, weathered mineral pores, oxidized belt and damp muted ceramic-like mineral plinth.')
# Lower architectural water-contact foundation: irregular rough ledges and
# mineral tide stains, no new openings and no fake luminous surfaces.
xx=[-1.73,-1.67,-1.35,-1.29,-.79,-.74,-.69,-.05,0,.06,.70,.75,.80,1.30,1.36,1.67,1.73]
yy=[-4.10,-4.04,-3.82,-3.73,-3.48,-3.39,-3.19,-3.1,-2.42,-2.33,-1.57,-1.48,-.66,-.56,.34,.43,1.30,1.38,2.25,2.34,3.13,3.22,3.77,3.83,4.,4.10]
courses=[-3.74,-3.39,-2.33,-1.48,-.56,.43,1.38,2.34,3.22,3.83]
def wetz(i,j,x,y):
 h=.035+.007*math.sin(i*1.5+j*2.1)
 if min(abs(y-k)for k in courses)<.038:h-=.034
 if i in (0,len(xx)-1):h-=.023
 if abs(y-3.77)<.10:h+=.031
 return h
def wetmat(i,j):
 y=(yy[j]+yy[j+1])/2
 if min(abs(y-k)for k in courses)<.029 and y<-1.53:return 'wet_mineral_runoff'
 if y<-1.53:return 'wet_mineral_runoff'
 if y<.43:return 'water_stained_foundation'
 return 'salt_bleached_foundation'if y>2.3 else 'water_stained_foundation'
panel('waterline-aged-structural-plinth-facing',xx,yy,wetz,wetmat,'dark_aged_joint',.095,'Closed heavy lower pier waterline plinth facing with thick irregular mineral ledges, dark runoff stone, restrained moss mineral staining and bleached upper foundation.')
# Long return face, horizontal stone course shadow lines and staggered
# structural bays, smaller mineral band near bottom. Different form-work role.
xx=[-2.93,-2.86,-2.72,-2.65,-1.99,-1.94,-1.88,-1.19,-1.14,-1.08,-.41,-.35,-.29,.29,.35,.41,1.08,1.14,1.19,1.88,1.94,1.99,2.65,2.72,2.86,2.93]
yy=[-4.,-3.93,-3.69,-3.5,-3.43,-3.37,-2.71,-2.64,-2.58,-1.82,-1.75,-1.69,-.93,-.86,-.79,-.03,.04,.10,.87,.94,1.,1.76,1.83,1.90,2.64,2.71,2.77,3.52,3.59,3.65,3.93,4.]
lines=[-3.43,-2.64,-1.75,-.86,.04,.94,1.83,2.71,3.59];vert=[-1.94,-1.14,-.35,.35,1.14,1.94]
def retz(i,j,x,y):
 h=.038+.004*math.sin(i*2.3+j*.8)
 if min(abs(y-k)for k in lines)<.032:h-=.037
 if min(abs(x-k)for k in vert)<.022 and ((np.searchsorted(lines,y)%3)==(np.searchsorted(vert,x)%3)):h-=.023
 if i in (0,len(xx)-1)or j in(0,len(yy)-1):h-=.022
 return h
def retmat(i,j):
 x=(xx[i]+xx[i+1])/2;y=(yy[j]+yy[j+1])/2
 if min(abs(y-k)for k in lines)<.030 and (abs(x)>2.3 or y<-2.4):return 'dark_stone_return'
 if y<-3.43:return 'moss_dark_ceramic_plinth'
 return 'aged_stone_return'
panel('long-return-aged-mineral-course-facing',xx,yy,retz,retmat,'dark_aged_joint',.095,'Closed long structural wall return facing: heavy horizontal mineral courses and shallow staggered joints, real depth, old ochre stone and damp bottom mineral band.')
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independent source-neutral structural wall facings; original designs, no original project source or fixtures.','models':models},indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in models])
