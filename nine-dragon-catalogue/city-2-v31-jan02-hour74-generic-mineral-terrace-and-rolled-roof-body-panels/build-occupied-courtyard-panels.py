from pathlib import Path
from fixture_common import Mesh,mat,Mats
from PIL import Image
import json,math,io,numpy as np
D=Path(__file__).resolve().parent;O=D/'models'
def baked(name,base,kind,seed,rough):
 N=128;y,x=np.mgrid[0:N,0:N].astype(float);xx=x/N;yy=y/N;r=np.random.default_rng(seed)
 def f(nx,ny,s):
  a=np.random.default_rng(s).uniform(0,1,(ny,nx));X=xx*nx;Y=yy*ny;i=X.astype(int);j=Y.astype(int);u=X-i;v=Y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
  return (1-v)*((1-u)*a[j%ny,i%nx]+u*a[j%ny,(i+1)%nx])+v*((1-u)*a[(j+1)%ny,i%nx]+u*a[(j+1)%ny,(i+1)%nx])
 broad=f(4,4,seed+1);mid=f(11,12,seed+2);run=f(17,4,seed+3);fine=r.normal(0,1,(N,N));stain=np.clip((broad*.65+mid*.35-.46)*2,0,1);flow=np.clip((run-.64)*2.6,0,1)*stain
 base=np.array(base);rgb=base*(.93+.10*broad[...,None]-.12*stain[...,None]-.075*flow[...,None]+.009*fine[...,None]);height=.016*mid+.008*fine-.02*flow
 if kind=='tile':
  nx,ny=4,4;u=(xx*nx)%1;v=(yy*ny)%1;i=np.floor(xx*nx).astype(int);j=np.floor(yy*ny).astype(int);cell=r.uniform(.94,1.06,(ny,nx))[j,i]
  e=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v));edge=np.clip((e-.008)/.035,0,1);edge=edge*edge*(3-2*edge)
  grout=base*.73+np.array([.09,.095,.09]);rgb=grout+(rgb*cell[...,None]-grout)*edge[...,None];height+=.038*edge
 dy,dx=np.gradient(height);n=np.stack([-dx*1.6,-dy*1.6,np.ones_like(dx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
 def png(a):q=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(q,format='PNG',optimize=True);return q.getvalue()
 Mats[name]={'base':base.tolist(),'rough':rough,'metal':0,'textures':(png(rgb),png(n*.5+.5))}

def agedMineral(name,base,seed,rough):
 N=128;y,x=np.mgrid[0:N,0:N].astype(float);xx=x/N;yy=y/N;r=np.random.default_rng(seed)
 def f(nx,ny,s):
  a=np.random.default_rng(s).uniform(0,1,(ny,nx));X=xx*nx;Y=yy*ny;i=X.astype(int);j=Y.astype(int);u=X-i;v=Y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
  return (1-v)*((1-u)*a[j%ny,i%nx]+u*a[j%ny,(i+1)%nx])+v*((1-u)*a[(j+1)%ny,i%nx]+u*a[(j+1)%ny,(i+1)%nx])
 broad=f(3,4,seed+1);med=f(7,9,seed+2);coarse=f(17,17,seed+3);flow=f(23,3,seed+4);fine=f(40,39,seed+5)
 wet=np.clip((.68*broad+.32*med-.39)*2.85,0,1);mineral=np.clip((med-.44)*2.8,0,1)
 runoff=np.clip((flow-.60)*3.3,0,1)*(.22+.78*wet)
 salt=np.clip((f(10,11,seed+6)-.66)*3.7,0,1)*(.25+.75*(1-wet))
 pitting=np.clip((coarse*.65+fine*.35-.78)*5.2,0,1);grit=r.normal(0,.024,(N,N))
 # Non-grey warm base but real mineral/green-brown chromatic patches.
 base=np.array(base);luma=.87+.33*broad+.20*med+.10*coarse-.30*wet-.17*runoff+.17*salt-.15*pitting+grit
 rgb=base*luma[...,None]+wet[...,None]*np.array([-.012,.012,.005])+salt[...,None]*np.array([.075,.065,.040])-runoff[...,None]*np.array([.012,.018,.008])
 # Inward formwork scoring and churned aggregates, no floating details.
 board=np.sin(yy*np.pi*2*7 + .17*np.sin(xx*6.28));form=.012*board;h=.040*coarse+.030*med+.016*fine-.12*pitting-.036*wet-.025*runoff+form
 dy,dx=np.gradient(h);normal=np.stack([-dx*3.0,-dy*3.0,np.ones_like(dx)],-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
 def png(a):q=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(q,format='PNG',optimize=True);return q.getvalue()
 Mats[name]={'base':base.tolist(),'rough':rough,'metal':0,'textures':(png(rgb),png(normal*.5+.5))}

# Material separation: aged mineral in original warm/olive palette and
# weathered rolled sheet. Near surface detail is procedural, not baked game content.
agedMineral('old_lime_ochre',[.59,.52,.41],9801,.89)
agedMineral('old_lime_shadow',[.39,.37,.26],9803,.89)
agedMineral('old_lime_salt',[.68,.61,.49],9807,.85)
agedMineral('old_lime_dado',[.46,.39,.29],9811,.89)
agedMineral('muted_green_plaster',[.49,.57,.48],9813,.85)
agedMineral('worn_cream_plaster',[.67,.63,.49],9817,.86)
agedMineral('plaster_damp_joint',[.35,.39,.30],9819,.88)
agedMineral('weathered_teal_sheet',[.36,.51,.50],9823,.68)
agedMineral('oxide_russet_sheet',[.52,.35,.27],9825,.72)
agedMineral('old_sheet_joint',[.25,.30,.27],9827,.75)
agedMineral('salt_bleached_sheet',[.48,.56,.52],9833,.66)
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
# Monumental roof-level party wall with multiple deep hand-cast vertical bays;
# edged mineral belt, rough ochre relief. This is a broad wall lining not a hut.
xx=[-4.95,-4.87,-4.73]; seams=[-3.28,-1.64,0,1.64,3.28]
for x in seams:xx.extend([x-.14,x-.07,x+.07,x+.14])
xx.extend([4.73,4.87,4.95]);xx=sorted(xx)
yy=[-1.8,-1.72,-1.56,-1.50,-1.40,-1.31,-.3,-.23,-.16,.98,1.07,1.16,1.56,1.68,1.8]
def flz(i,j,x,y):
 h=.045
 if i in (0,len(xx)-1) or j in (0,len(yy)-1):h-=.025
 if min(abs(x-v)for v in seams)<.075:h-=.06
 if j in (4,7,10):h-=.035
 return h
def flmat(i,j):
 x=(xx[i]+xx[i+1])/2;y=(yy[j]+yy[j+1])/2
 if min(abs(x-v)for v in seams)<.075 or j in (3,7,10):return 'old_lime_shadow'
 if y<-1.38:return 'old_lime_dado'
 return 'old_lime_salt' if y>1.45 else 'old_lime_ochre'
panel('cast-mineral-terrace-flank-lining',xx,yy,flz,flmat,'old_lime_shadow',.085,'Wide raised-terrace party-wall mineral facing: genuine recessed vertical cast joints, layered damp mineral, worn ochre skin and restrained broad structural bands. Independent closed panel.')
# Sheet metal hut side. Deep rolled standing seams, broad horizontal plate
# breaks and oxide/salt weathering. Actual panel is closed, no fake window.
xx=[-2.48,-2.43,-2.35]; seams=[-1.8,-1.2,-.6,0,.6,1.2,1.8]
for x in seams:xx.extend([x-.08,x-.025,x+.025,x+.08])
xx.extend([2.35,2.43,2.48]);xx=sorted(xx)
yy=[-1.48,-1.39,-1.32,-1.22,-.48,-.42,-.36,.38,.44,.50,1.12,1.22,1.39,1.48]
def sheetz(i,j,x,y):
 v=.06
 if i in (0,len(xx)-1)or j in (0,len(yy)-1):v-=.025
 if min(abs(x-q)for q in seams)<.028:v-=.066
 if j in (5,8,11):v-=.027
 return v
def sheetmat(i,j):
 x=(xx[i]+xx[i+1])/2;y=(yy[j]+yy[j+1])/2
 if min(abs(x-a)for a in seams)<.03 or j in (5,8):return 'old_sheet_joint'
 if y<-1.27 or y>1.22:return 'oxide_russet_sheet'
 k=np.searchsorted(seams,x);return 'salt_bleached_sheet'if k in (1,6) else 'weathered_teal_sheet'
panel('rolled-seam-rooftop-sheet-wall-panel',xx,yy,sheetz,sheetmat,'old_sheet_joint',.075,'Original-design rooftop sheet-metal wall lining, continuous inward standing seams, weathered teal steel panels, oxide banded foot/cap, layered plate joints and mineral patina. Closed facade panel.')
# Compact plaster occupied wall beside a real existing window (NOT a window in
# this source-neutral model): differently spaced structural recessed bays and
# warm/green mineral wall fields, understated cast sill band.
xx=[-3.24,-3.16,-3.08,-2.22,-2.16,-2.10,-.82,-.74,-.66,.66,.74,.82,2.1,2.16,2.22,3.08,3.16,3.24]
yy=[-1.35,-1.28,-1.18,-.93,-.84,-.79,-.72,-.15,-.08,-.02,.78,.86,.94,1.15,1.26,1.35]
def plz(i,j,x,y):
 v=.045
 if i in (0,len(xx)-1)or j in (0,len(yy)-1):v-=.025
 if i in (4,7,10,13):v-=.057
 if j in (5,8,11):v-=.035
 return v
def plmat(i,j):
 x=(xx[i]+xx[i+1])/2;y=(yy[j]+yy[j+1])/2
 if i in (3,4,6,7,9,10,12,13)and j in (3,4,5,6,7,8,9,10,11):return 'plaster_damp_joint'
 if y<-.82:return 'muted_green_plaster'
 if j in (5,8,11):return 'plaster_damp_joint'
 return 'worn_cream_plaster'
panel('occupied-rooftop-mineral-wall-panel',xx,yy,plz,plmat,'plaster_damp_joint',.08,'Compact occupied rooftop mineral wall facing, recessed cast panel bay lines and aged cream glaze with damp muted green dado. Independent closed panel, no inserted windows or doors.')
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independent original source-neutral closed facade structural panel designs; no original project code, placements, fixtures or windows.','models':models},indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in models])
