"""Independent original source-neutral architectural landmark, stair tower, garden pavilion, and covered connector architecture.
Geometry, dimensions, material maps, placement and visual design freely authored.
No source game data, source measurement, source assets or external images.
"""
import math,json,struct,hashlib,io,pathlib,numpy as np
from PIL import Image
from collections import Counter
O=pathlib.Path(__file__).resolve().parent;M=O/'models';M.mkdir(exist_ok=True)
NORM=lambda v: np.asarray(v,dtype=float)/max(np.linalg.norm(v),1e-12)
def sha(b):return hashlib.sha256(b).hexdigest()

class Mesh:
 def __init__(self): self.p=[];self.n=[];self.uv=[];self.i=[];self.components=0
 def face(self,vertices,uv=None):
  q=np.asarray(vertices,float);n=NORM(np.cross(q[1]-q[0],q[2]-q[0]));assert np.linalg.norm(n)>.99
  if uv is None:uv=[(0,0),(1,0),(1,1),(0,1)][:len(q)]
  begin=len(self.p);self.p.extend(q);self.n.extend([n]*len(q));self.uv.extend(uv)
  for k in range(1,len(q)-1):self.i.extend([begin,begin+k,begin+k+1])
 def prism(self,cross,axis):
  A=np.asarray(cross,float);area=np.sum(A[:,0]*np.roll(A[:,1],-1)-A[:,1]*np.roll(A[:,0],-1))
  if area<0:A=A[::-1]
  maps=lambda a,t:np.array([a[0],t,a[1]]) if axis=='y' else np.array([a[0],a[1],t])
  lo=np.array([maps(a,-.5)for a in A]);hi=np.array([maps(a,.5)for a in A]);axisv=np.array([0,1,0]if axis=='y' else[0,0,1])
  def face(q,desired,uv):
   q=np.asarray(q);n=np.cross(q[1]-q[0],q[2]-q[0])
   if np.dot(n,desired)<0:q=q[::-1];uv=uv[::-1]
   self.face(q,uv)
  for k in range(len(A)):
   j=(k+1)%len(A);d=A[j]-A[k];normal=maps(np.array([d[1],-d[0]]),0)
   face([lo[k],lo[j],hi[j],hi[k]],normal,[(k/len(A),0),((k+1)/len(A),0),((k+1)/len(A),1),(k/len(A),1)])
  # Ear clipping the closed, possibly concave cross section.
  def cr(a,b,c):return float((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
  remaining=list(range(len(A)));tris=[]
  while len(remaining)>3:
   found=False
   for t,j in enumerate(remaining):
    i=remaining[t-1];k=remaining[(t+1)%len(remaining)]
    if cr(A[i],A[j],A[k])<=1e-12:continue
    if any(min(cr(A[i],A[j],A[l]),cr(A[j],A[k],A[l]),cr(A[k],A[i],A[l]))>=-1e-12 for l in remaining if l not in (i,j,k)):continue
    tris.append((i,j,k));remaining.pop(t);found=True;break
   assert found,'invalid polygon profile'
  tris.append(tuple(remaining))
  for tri in tris:
   uv=[tuple(A[k]+.5)for k in tri]
   face(lo[list(tri)],-axisv,uv)
   face(hi[list(tri)],axisv,uv)
  self.components+=1
 def tube_profile(self,profile,count,phase=0):
  # long local y axis, closed caps. Every ring radius inside canonical envelope.
  rs=[np.array([[r*math.cos(phase+2*math.pi*k/count),y,r*math.sin(phase+2*math.pi*k/count)]for k in range(count)])for y,r in profile]
  for j in range(len(rs)-1):
   for k in range(count):
    l=(k+1)%count;q=[rs[j][k],rs[j+1][k],rs[j+1][l],rs[j][l]]
    normal=np.cross(q[1]-q[0],q[2]-q[0]);target=(q[0]+q[-1])/2;target[1]=0
    uv=[(k/count,j/(len(rs)-1)),(k/count,(j+1)/(len(rs)-1)),(l/count if l else 1,(j+1)/(len(rs)-1)),(l/count if l else 1,j/(len(rs)-1))]
    if np.dot(normal,target)<0:q=q[::-1];uv=uv[::-1]
    self.face(q,uv)
  for k in range(count):
   l=(k+1)%count
   for j,s in [(0,-1),(-1,1)]:
    q=[np.array([0,profile[j][0],0]),rs[j][k],rs[j][l]];n=np.cross(q[1]-q[0],q[2]-q[0])
    if n[1]*s<0:q=q[::-1]
    self.face(q,[(.5,.5),(.5+.5*math.cos(2*math.pi*k/count),.5+.5*math.sin(2*math.pi*k/count)),(.5+.5*math.cos(2*math.pi*l/count),.5+.5*math.sin(2*math.pi*l/count))])
  self.components+=1

def chamfered(amt=.1,axis='y'):
 b=.5;a=b-amt;q=[(-a,-b),(a,-b),(b,-a),(b,a),(a,b),(-a,b),(-b,a),(-b,-a)]
 m=Mesh();m.prism(q,axis);return m

def box_matrix(lo,hi,axis='y'):
 lo,hi=np.asarray(lo),np.asarray(hi);d=hi-lo;assert (d>0).all();m=np.eye(4);m[:3,:3]=np.diag(d);m[:3,3]=(lo+hi)/2
 # Generic beam is canonical Y-long. Orient longest axis as Y so wood grain
 # runs along the timber and the beveled endcaps remain across its cross section.
 if axis=='long':
  k=int(np.argmax(d));order={0:[1,0,2],1:[0,1,2],2:[0,2,1]}[k]
  Q=np.eye(3)[:,order]
  if np.linalg.det(Q)<0:Q[:,0]*=-1
  m[:3,:3]=Q@np.diag(d[order])
 return m

def rod_matrix(a,b,r):
 a=np.asarray(a,float);b=np.asarray(b,float);v=b-a;L=np.linalg.norm(v);assert L>.0001;y=v/L;ref=np.array([0.,0.,1.])if abs(y[2])<.9 else np.array([1.,0.,0.]);x=NORM(np.cross(y,ref));z=np.cross(x,y);m=np.eye(4);m[:3,:3]=np.stack([x*2*r,y*L,z*2*r],1);m[:3,3]=(a+b)*.5;return m

def sheet_matrix(center,u,v,width,length,thickness,margin=0):
 u=NORM(u);v=NORM(v);up=NORM(np.cross(v,u));assert up[1]>0 and abs(np.dot(u,v))<1e-6
 m=np.eye(4);m[:3,:3]=np.stack([u*(width-margin),up*thickness,v*(length-margin)],1);m[:3,3]=np.asarray(center)-up*thickness/2;return m

def weld_qa(mesh):
 p=np.asarray(mesh.p);ix=np.asarray(mesh.i).reshape(-1,3);assert len(ix)>0 and np.isfinite(p).all()
 q=np.rint(p*1e7).astype('i8');un,rev=np.unique(q,axis=0,return_inverse=True);t=rev[ix];assert (t[:,0]!=t[:,1]).all()and(t[:,0]!=t[:,2]).all()and(t[:,1]!=t[:,2]).all()
 area=np.linalg.norm(np.cross(p[ix[:,1]]-p[ix[:,0]],p[ix[:,2]]-p[ix[:,0]]),axis=1);assert area.min()>1e-9
 edges=Counter(tuple(sorted((int(a),int(b))))for tt in t for a,b in ((tt[0],tt[1]),(tt[1],tt[2]),(tt[2],tt[0])))
 assert all(n==2 for n in edges.values()),Counter(edges.values())
 oriented=Counter((int(a),int(b))for tt in t for a,b in ((tt[0],tt[1]),(tt[1],tt[2]),(tt[2],tt[0])))
 assert all(oriented[(b,a)]==n for (a,b),n in oriented.items()),'winding orientation boundary'
 vol=np.einsum('ij,ij->',p[ix[:,0]],np.cross(p[ix[:,1]],p[ix[:,2]]))/6
 assert vol>0,vol
 return {'triangles':len(ix),'weldedVertices':len(un),'allEdgesTwoOpposite':True,'volume':float(vol),'bounds':[p.min(0).tolist(),p.max(0).tolist()]}

def rail_profile():
 m=Mesh();m.tube_profile([(-.5,.43),(-.48,.5),(-.45,.5),(-.42,.46),(.42,.46),(.45,.5),(.48,.5),(.5,.43)],10);return m

def tapered_wall():
 m=Mesh();m.prism([(-.5,-.44),(-.44,-.5),(.44,-.5),(.5,-.44),(.5,.36),(.44,.5),(-.44,.5),(-.5,.36)],'y');return m

def channel():
 m=Mesh();m.prism([(-.5,-.5),(-.31,-.5),(-.31,.29),(.31,.29),(.31,-.5),(.5,-.5),(.5,.5),(-.5,.5)],'y');return m

def i_beam():
 m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.5,-.34),(.12,-.34),(.12,.34),(.5,.34),(.5,.5),(-.5,.5),(-.5,.34),(-.12,.34),(-.12,-.34),(-.5,-.34)],'y');return m

def barrel():
 m=Mesh();m.tube_profile([(-.5,.42),(-.46,.5),(-.40,.5),(-.37,.42),(.37,.42),(.40,.5),(.46,.5),(.5,.42)],16);return m

def corrugated_rain():
 m=Mesh();xx=np.linspace(-.5,.5,65);top=.18+.31*(.5+.5*np.cos(2*np.pi*8*(xx+.5)))**2;bottom=top-.26
 for j in range(len(xx)-1):
  a,b=xx[j:j+2];y0,y1=top[j:j+2];z0,z1=bottom[j:j+2];u0,u1=a+.5,b+.5
  m.face([(a,y0,-.5),(a,y0,.5),(b,y1,.5),(b,y1,-.5)],[(u0,0),(u0,1),(u1,1),(u1,0)]);m.face([(a,z0,-.5),(b,z1,-.5),(b,z1,.5),(a,z0,.5)],[(u0,0),(u1,0),(u1,1),(u0,1)]);m.face([(a,z0,-.5),(a,y0,-.5),(b,y1,-.5),(b,z1,-.5)]);m.face([(a,z0,.5),(b,z1,.5),(b,y1,.5),(a,y0,.5)])
 m.face([(-.5,bottom[0],-.5),(-.5,bottom[0],.5),(-.5,top[0],.5),(-.5,top[0],-.5)]);m.face([(.5,bottom[-1],-.5),(.5,top[-1],-.5),(.5,top[-1],.5),(.5,bottom[-1],.5)]);m.components=1;return m

def rounded_pot():
 m=Mesh();m.tube_profile([(-.5,.28),(-.44,.39),(-.25,.5),(.20,.46),(.38,.30),(.5,.28)],14);return m

def lamp_case():
 m=Mesh();m.tube_profile([(-.5,.38),(-.42,.50),(.28,.48),(.42,.28),(.5,.21)],12);return m

def B(k,a,b):return k,box_matrix(a,b,'long')

def R(k,a,b,r):return k,rod_matrix(a,b,r)

def rotY(c,angle):
 x=math.radians(angle);a=np.eye(4);a[:3,:3]=[[math.cos(x),0,math.sin(x)],[0,1,0],[-math.sin(x),0,math.cos(x)]];a[:3,3]=c;return a

def local_to(a,b,c,angle):
 A=rotY(c,angle)
 for k,m in b:a.append((k,A@m))

def box(a,k,x0,x1,y0,y1,z0,z1):a.append(B(k,[x0,y0,z0],[x1,y1,z1]))

def ext(a,k,x,y,z,w,h,d):box(a,k,x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2)

def extV(a,k,x,y,z,w,h,d):a.append((k,box_matrix([x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2],'y')))

def slab(a,k,x0,x1,z0,z1,y=.0,th=.18):box(a,k,x0,x1,y-th,y,z0,z1)

def post(a,k,x,z,y0,y1,w=.26):box(a,k,x-w/2,x+w/2,y0,y1,z-w/2,z+w/2)

def beam(a,k,x0,x1,y0,y1,z0,z1):box(a,k,x0,x1,y0,y1,z0,z1)

def floor_grid(a,x0,x1,z0,z1,y,style='public-ochre-floor',sx=1.25,sz=1.25):
 nx=max(1,math.ceil((x1-x0)/sx));nz=max(1,math.ceil((z1-z0)/sz))
 for i in range(nx):
  l=x0+(x1-x0)*i/nx;r=x0+(x1-x0)*(i+1)/nx
  for j in range(nz):
   b=z0+(z1-z0)*j/nz;t=z0+(z1-z0)*(j+1)/nz
   box(a,style,l+.009,r-.009,y-.065,y,b+.009,t-.009)

def wall_panels(a,x0,x1,y0,y1,z0,z1,style='tea-plaster',pitch=2.2):
 n=max(1,math.ceil((x1-x0)/pitch))
 for i in range(n):
  l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n
  box(a,style,l+.014,r-.014,y0,y1,z0,z1)

def seat_bench(a,x0,x1,z0,z1,y=.46,style='tea-timber',back=False):
 box(a,style,x0,x1,y-.075,y,z0,z1)
 for x in (x0+.15,x1-.15):
  box(a,style,x-.085,x+.085,0,y-.08,z0+.07,z1-.07)
 if back:
  box(a,style,x0,x1,y+.19,y+.47,z1-.095,z1)
  for x in (x0+.13,x1-.13):box(a,style,x-.04,x+.04,y,y+.49,z1-.075,z1)

def table(a,x,z,w,d,y=.79,style='tea-timber'):
 ext(a,style,x,y,z,w,.09,d)
 for dx in (-w*.39,w*.39):
  for dz in(-d*.37,d*.37):post(a,style,x+dx,z+dz,0,y-.045,.12)

def multi_shelf(a,x0,x1,z0,z1,y0,y1,frame='repair-blue-cabinet',shelf='repair-dull-metal',shelves=4):
 for x in (x0+.06,x1-.06):
  for z in(z0+.07,z1-.07):post(a,frame,x,z,y0,y1,.095)
 for j in range(shelves+1):
  y=y0+(y1-y0)*j/shelves
  box(a,shelf,x0,x1,y-.05,y+.015,z0,z1)

def lintel_sign(a,x0,x1,y,z,frame,field):
 box(a,frame,x0,x1,y-.19,y+.19,z-.15,z+.15)
 box(a,field,x0+.15,x1-.15,y-.12,y+.12,z+.15,z+.20)
 # Original abstract raised ribs, not text or borrowed logo.
 n=int(max(3,(x1-x0)*2.4))
 for i in range(n):
  x=x0+.25+(x1-x0-.50)*(i+.5)/n
  if i%4!=3:ext(a,frame,x,y,z+.225,.045,.13,.035)

def guard(role,mn,mx,angle=0,center=(0,0,0)):
 return {'genericRole':role,'localMin':list(mn),'localMax':list(mx),'genericYawDegrees':angle,'genericLocalFrameTranslation':list(center)}

from functools import lru_cache
@lru_cache(maxsize=96)
def texture(seed,base,style,roughFactor,metalFactor):
 S=256;rng=np.random.default_rng(seed);Y,X=np.mgrid[:S,:S]/S
 def octave(level,terms=7):
  # True periodic smooth value noise, no harmonic diagonal/grid stripe.
  n=level;g=rng.normal(0,1,(n,n));xx=X*n;yy=Y*n;ix=xx.astype(int);iy=yy.astype(int);fx=xx-ix;fy=yy-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
  a=g[iy%n,ix%n]*(1-fx)+g[iy%n,(ix+1)%n]*fx
  b=g[(iy+1)%n,ix%n]*(1-fx)+g[(iy+1)%n,(ix+1)%n]*fx
  a=a*(1-fy)+b*fy;return (a-a.mean())/(a.std()+1e-6)
 f=octave(3);g=octave(8);h=octave(19);j=octave(45);rocktype=style in ('limestone','slate','sandstone','ochre','concrete')
 if style=='age-limestone':
  # Broad true staggered limestone joints and low-chroma damp mineral veils.
  yy=Y*4;row=np.floor(yy).astype(int);xx=X*2+(row%2)*.5;u=xx%1;v=yy%1;cl=np.floor(xx).astype(int)%2
  dx=np.minimum(u,1-u);dy=np.minimum(v,1-v);joint=np.maximum(np.exp(-dx*65),np.exp(-dy*48));edge=np.maximum(np.exp(-dx*18),np.exp(-dy*14))
  mineral=(np.sin((cl*27+row*11+seed%163)*13.782)*7319.23)%1
  runoff=np.maximum(0,np.sin(2*np.pi*(5*X+.08*g+.055*np.sin(2*np.pi*Y)))-.20)**1.7
  damp=np.clip(.22+.22*f+.12*g+.20*runoff,0,.78);dust=np.clip(.50+.19*f-.10*h,0,1)
  gain=.96+.10*(mineral-.5)+.037*f+.030*g+.015*h+.009*j-.16*damp-.025*edge
  rock=np.asarray(base)[None,None,:]*gain[...,None]
  binder=np.array([.31,.303,.265])[None,None,:]*(.91+.04*g[...,None])
  col=rock*(1-joint[...,None]*.76)+binder*joint[...,None]*.76
  col=col*(1-.04*dust[...,None])+np.array([.61,.57,.46])[None,None,:]*.04*dust[...,None]
  rough=.016*g+.015*h+.010*j-.050*joint-.014*edge
 elif style=='age-steel':
  # Patchy oxide not uniform grey paint: low-value steel, bound russet islands,
  # mineral streaks. Metallic/roughness correlated to the very same oxide field.
  veins=np.maximum(0,np.sin(2*np.pi*(6*X+.11*g+.035*np.sin(2*np.pi*Y)))-.25)
  oxidation=np.clip(.32+.25*f+.23*g+.10*h+.13*veins,0,.86)
  flakes=np.clip(.5+.25*h+.17*j,0,1);steel=np.asarray(base)[None,None,:]*(.90+.055*f+.033*g+.016*h)[...,None]
  rust=np.array([.35,.205,.125])[None,None,:]*(.88+.13*g[...,None]+.05*j[...,None])
  col=steel*(1-.66*oxidation[...,None])+rust*(.66*oxidation[...,None])
  col*=1-.055*flakes[...,None];rough=.015*g+.014*h+.010*j+.037*oxidation+.012*flakes
 elif style=='age-terracotta':
  yy=Y*8;row=np.floor(yy).astype(int);xx=X*4+(row%2)*.5;u=xx%1;v=yy%1;cl=np.floor(xx).astype(int)%4
  joint=np.maximum(np.exp(-np.minimum(u,1-u)*65),np.exp(-np.minimum(v,1-v)*55))
  warm=(np.sin((cl*31+row*19+seed%177)*13.989)*17301.32)%1
  damp=np.clip(.22+.20*f+.10*g,0,.65);salt=np.clip(.24+.18*g+.12*h,0,.5)
  gain=.94+.10*(warm-.5)+.037*f+.022*g+.014*h+.009*j-.10*damp
  tile=np.asarray(base)[None,None,:]*gain[...,None];binder=np.array([.34,.302,.255])[None,None,:]*(.91+.04*g[...,None])
  col=tile*(1-.65*joint[...,None])+binder*.65*joint[...,None]
  col=col*(1-.09*salt[...,None])+np.array([.55,.49,.40])[None,None,:]*.09*salt[...,None]
  rough=.016*g+.013*h+.008*j-.057*joint
 elif style=='age-plaster':
  stains=np.maximum(0,np.sin(2*np.pi*(6*X+.10*g+.055*np.sin(2*np.pi*Y)))-.1)**1.7
  damp=np.clip(.28+.19*f+.13*g+.15*stains,0,.8);chips=np.clip((h-.68)*.28+(g-.65)*.17,0,.33)
  old=np.asarray(base)[None,None,:]*(.97+.040*f+.028*g+.017*h-.18*damp)[...,None]
  under=np.array([.37,.33,.26])[None,None,:]*(.97+.06*j[...,None])
  col=old*(1-chips[...,None])+under*chips[...,None];rough=.018*g+.015*h+.007*j-.025*chips
 elif style=='age-wood':
  grain=np.sin(2*np.pi*(21*X+.11*f+.034*g))+.34*np.sin(2*np.pi*(38*X+.06*g))
  wet=np.clip(.26+.21*f+.14*g,0,.72);chip=np.maximum(0,h-.7)*.15
  gain=.91+.043*f+.066*grain+.017*h-.12*wet
  col=np.asarray(base)[None,None,:]*gain[...,None];col=col*(1-.04*chip[...,None])+np.array([.51,.41,.28])[None,None,:]*.04*chip[...,None]
  rough=.016*grain+.011*g+.006*j
 elif rocktype:
  strata=2*np.pi*(3*Y+.18*f+.075*g);beds=np.sin(strata)
  thin=2*np.pi*(6*Y+.42*f+.10*g);seams=np.exp(-abs(np.sin(thin))*11)*np.clip(.35+.25*f,0,.80)
  shatter=np.exp(-abs(np.sin(2*np.pi*(5*X+3*Y+.33*f+.16*g)))*10)
  wash=np.maximum(0,np.sin(2*np.pi*(7*X+.16*g+.08*np.sin(2*np.pi*Y)))-.45)**1.4
  freckles=np.maximum(0,j-.3)*.17+np.maximum(0,h-.8)*.12
  rough=.019*g+.016*h+.012*j+.012*beds-.028*seams-.010*shatter
  gain=.94+.060*f+.043*g+.029*h+.018*j+.014*beds-.10*seams-.045*shatter-.085*wash+.045*freckles
  if style=='slate':gain-=.015*f;rough-=.010*beds
  if style=='concrete':gain=.96+.035*f+.030*g+.025*h+.014*j-.09*wash-.045*seams;rough=.010*g+.015*h+.009*j-.012*seams
  col=np.asarray(base)[None,None,:]*gain[...,None]
  mineral=np.clip((.55+.20*f+.13*g)[...,None],.25,.80)
  stain=wash[...,None]*.055;col=col*(1-stain)+mineral*np.array([.25,.145,.085])[None,None,:]*stain
 elif style=='brick':
  # Actual periodic staggered masonry units, mortar and shallow chipped relief.
  # No photographed or original source imagery. Physical metre UV defines pitch.
  yy=Y*12.;row=np.floor(yy).astype(int);xx=X*6.+(row%2)*.5;col0=np.floor(xx).astype(int)%6
  u=xx%1.;v=yy%1.;dx=np.minimum(u,1-u);dy=np.minimum(v,1-v)
  mortar=np.maximum(np.exp(-dx*75.),np.exp(-dy*60.));face=(np.sin((col0*17+row*29+seed%173)*12.9898)*43758.5453)%1
  warm=.88+.19*face+.045*g+.028*h+.014*j
  base0=np.asarray(base)[None,None,:]*warm[...,None]
  jointCol=np.array([.37,.345,.29])[None,None,:]*(.90+.035*f[...,None])
  col=base0*(1-.65*mortar[...,None])+jointCol*(.65*mortar[...,None]);rough=.018*g+.018*h+.009*j-.065*mortar
 elif style=='cutstone':
  # Chiseled supports and coping are dense limestone/cast mineral repair,
  # not laminated wood or shiny overdramatic rock bands.
  fleck=np.maximum(0,h-.7)*.16+np.maximum(0,j-.6)*.09
  runoff=np.maximum(0,np.sin(2*np.pi*(9*X+.09*g))-.62)*.65
  gain=.955+.026*f+.034*g+.035*h+.017*j-.07*runoff+.055*fleck
  rough=.009*f+.012*g+.016*h+.006*j
  col=np.asarray(base)[None,None,:]*gain[...,None]
 elif style=='moss':
  latent=.68*f+.34*g+.18*j;small=np.maximum(0,latent-.2);gain=.88+.11*f+.08*g+.055*h+.025*j;rough=.012*f+.037*small+.008*j
  col=np.asarray(base)[None,None,:]*gain[...,None]
 elif style in ('ceramic','floor-tile'):
  u=(X*5)%1.;v=(Y*5)%1.;joint=np.exp(-np.minimum.reduce([u,1-u,v,1-v])*33)
  glaze=.97+.045*f+.027*g+.015*h-.20*joint+.025*j
  rough=.013*h+.011*j-.022*joint;col=np.asarray(base)[None,None,:]*glaze[...,None]
 elif style=='clear-glass':
  # Transparent layer stays colour-smooth; no fake mottled water texture.
  gain=.986+.009*f+.006*g+.003*j;rough=.002*g+.0015*j
  col=np.asarray(base)[None,None,:]*gain[...,None]
 elif style=='fish-sculpture':
  gain=.977+.026*f+.012*g+.007*h+.004*j;rough=.006*g+.003*h+.002*j
  col=np.asarray(base)[None,None,:]*gain[...,None]
 elif style in ('canvas','paper'):
  weave=np.sin(2*np.pi*32*X)*np.cos(2*np.pi*28*Y);wet=np.maximum(0,.5*g+.25*f-.20)
  gain=.93+.055*f+.038*g+.016*h+.019*weave-.03*wet;rough=.008*h+.010*weave+.004*j
  col=np.asarray(base)[None,None,:]*gain[...,None]
 elif style=='iron':
  chip=np.clip(.38+.35*g+.16*h,0,1);gain=.91+.09*f+.07*g-.13*chip+.02*j;rough=.014*h+.02*chip
  col=np.asarray(base)[None,None,:]*gain[...,None]*(1-.19*chip[...,None])
 elif style=='woven-rush':
  # Periodic independent reed warp/weft; fine fibers and broad reed bands.
  warp=np.sin(2*np.pi*24*X);weft=np.sin(2*np.pi*12*Y);over=(.5+.5*np.sin(2*np.pi*12*X)*np.cos(2*np.pi*12*Y));groove=np.exp(-((warp+1)*4.0)**2);gain=.91+.12*warp+.05*weft*over+.045*f+.025*g-.11*groove
  rough=.03*warp+.02*weft*over+.015*f
  col=np.asarray(base)[None,None,:]*gain[...,None]
 elif style=='wood':
  grain=np.sin(2*np.pi*(18*X+.12*f+.03*g))+.5*np.sin(2*np.pi*39*X);gain=.91+.11*f+.13*grain+.04*h;rough=.025*grain+.016*h
  col=np.asarray(base)[None,None,:]*gain[...,None]
 else:
  gain=.96+.07*f+.055*g+.035*j;rough=.015*g+.025*j
  col=np.asarray(base)[None,None,:]*gain[...,None]
 dx=(np.roll(rough,-1,1)-np.roll(rough,1,1))*.5;dy=(np.roll(rough,-1,0)-np.roll(rough,1,0))*.5
 normal=np.stack([-4.2*dx,-4.2*dy,np.ones_like(dx)],-1);normal/=np.maximum(1e-9,np.linalg.norm(normal,axis=-1,keepdims=True))
 def png(a):
  z=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(z,'PNG',optimize=True);return z.getvalue()
 # Keep the actual periodic function intact while choosing a deterministic low-gradient
 # tile origin for seam-prone images. Shared 2D translation is applied to color/normal
 # together, preserving relief/color correlation, not an edge blur or QA relaxation.
 b=np.clip(np.rint(col*255),0,255).astype('u1');n=np.clip(np.rint((.5+.5*normal)*255),0,255).astype('u1')
 edgeCache={}
 def edge(A,axis,i):
  key=(id(A),axis)
  if key not in edgeCache:
   Z=A.astype('f4')/255.;d=np.abs(np.roll(Z,-1,axis=axis)-Z).mean(axis=(1-axis,2));edgeCache[key]=(d,float(d.sum(dtype='f8')))
  delta,total=edgeCache[key];local=float(delta[(i-1)%S])
  return local/max(1e-5,(total-local)/(S-1)),local
 rm0=np.clip(roughFactor+.045*f+.042*g+.027*h+.015*j,.08,.99)
 mm0=np.clip(metalFactor*(.92+.075*f+.04*g),0,1)
 if style=='clear-glass':rm0=np.clip(roughFactor+.007*f+.005*g+.003*h,.08,.99)
 if style=='age-steel':rm0=np.clip(rm0+.15*oxidation,.08,.99);mm0=np.clip(mm0*(1-.76*oxidation),0,1)
 MR=np.clip(np.rint(np.stack([np.ones_like(rm0),rm0,mm0],-1)*255),0,255).astype('u1')
 shifts=[0,0]
 for axis in [0,1]:
  if max(edge(b,axis,0)[0],edge(n,axis,0)[0],edge(MR,axis,0)[0])>=2 or max(edge(b,axis,0)[1],edge(n,axis,0)[1],edge(MR,axis,0)[1])>=.04:
   ranks=[(max(edge(b,axis,i)[0],edge(n,axis,i)[0],edge(MR,axis,i)[0]),max(edge(b,axis,i)[1],edge(n,axis,i)[1],edge(MR,axis,i)[1]),i) for i in range(0,S,4)]
   shifts[axis]=min(ranks)[2]
 if any(shifts):
  col=np.roll(col,(-shifts[0],-shifts[1]),axis=(0,1));normal=np.roll(normal,(-shifts[0],-shifts[1]),axis=(0,1))
 # Actual glTF metallic-roughness PBR texture (G=roughness, B=metallic).
 # Broad stochastic photo-free roughness corresponds to material/weather profile.
 roughMap=rm0.copy();metalMap=mm0.copy()
 if any(shifts):roughMap=np.roll(roughMap,(-shifts[0],-shifts[1]),axis=(0,1));metalMap=np.roll(metalMap,(-shifts[0],-shifts[1]),axis=(0,1))
 packedMR=np.stack([np.ones_like(roughMap),roughMap,metalMap],-1)
 # All channels use same periodic value-noise source. Actual seam diagnostic
 # verifies albedo and normal; MR continuous periodic roughness is independently checked.
 return png(col),png(.5+.5*normal),png(packedMR)

def glb(name,desc,nodes):
 used=list(dict.fromkeys(k for k,m in nodes));data=bytearray();views=[];access=[];images=[];textures=[];materials=[];meshes=[];gNodes=[]
 def add(b,target=None):
  while len(data)%4:data.append(0)
  i=len(views);q={'buffer':0,'byteOffset':len(data),'byteLength':len(b)}
  if target:q['target']=target
  views.append(q);data.extend(b);return i
 def acc(a,typ,ct,target,limits=False):
  an=np.asarray(a);q={'bufferView':add(an.tobytes(),target),'componentType':ct,'type':typ,'count':len(an)}
  if limits:q.update(min=an.min(0).tolist(),max=an.max(0).tolist())
  j=len(access);access.append(q);return j
 matIDs={}
 for k in used:
  mesh,m=STYLE_MESH[k]
  if m not in matIDs:
   base,rough,metal,style=MATS[m];a,b,c=texture(int(sha(m.encode())[:8],16),base,style,rough,metal);ids=[]
   for png in (a,b,c):
    ii=len(images);images.append({'bufferView':add(png),'mimeType':'image/png'});ids.append(len(textures));textures.append({'sampler':0,'source':ii})
   matIDs[m]=len(materials);mat={'name':m,'pbrMetallicRoughness':{'baseColorTexture':{'index':ids[0]},'metallicFactor':1.0,'roughnessFactor':1.0,'metallicRoughnessTexture':{'index':ids[2]}},'normalTexture':{'index':ids[1],'scale':.65}}
   if 'glazed-clear' in m:
    mat['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,.16]
    mat['alphaMode']='BLEND';mat['doubleSided']=False
   materials.append(mat)
  p=np.asarray(mesh.p,'<f4');n=np.asarray(mesh.n,'<f4');uv=np.asarray(mesh.uv,'<f4');idx=np.asarray(mesh.i,'<u4')
  meshes.append({'name':k,'primitives':[{'attributes':{'POSITION':acc(p,'VEC3',5126,34962,True),'NORMAL':acc(n,'VEC3',5126,34962),'TEXCOORD_0':acc(uv,'VEC2',5126,34962)},'indices':acc(idx,'SCALAR',5125,34963),'material':matIDs[m],'mode':4}]})
 bounds=[];tris=0;kindcounts=Counter()
 for i,(k,m) in enumerate(nodes):
  m=np.round(m,7)
  assert np.linalg.det(m[:3,:3])>0;mesh=STYLE_MESH[k][0];p=np.asarray(mesh.p);wp=p@m[:3,:3].T+m[:3,3];wn=np.asarray(mesh.n)@np.linalg.inv(m[:3,:3]);uv=np.empty((len(p),2),dtype='<f4');uv0=np.argmax(np.abs(wn),axis=1);matname=STYLE_MESH[k][1];sty=MATS[matname][3]
  # Physical metre-scale, direction-correct planar projection from original
  # independent generic transformed vertices. Every flat face receives a
  # stable local metre texture density, avoiding stretched per-block grain.
  # Shared geometry and index accessors remain byte identical.
  period={'iron':1.18,'wood':.89,'moss':1.10,'cutstone':1.65,'canvas':1.2,'paper':.95,'ceramic':1.25,'floor-tile':1.65,'brick':1.60,'pane':1.65,'woven-rush':.80,'age-limestone':2.30,'age-steel':1.22,'age-terracotta':1.62,'age-plaster':2.15,'age-wood':.94}.get(sty,2.35)
  for axis,(u,v,sg) in enumerate(((2,1,-1),(0,2,-1),(0,1,1))):
   hit=uv0==axis;uv[hit,0]=wp[hit,u]*sg*np.sign(wn[hit,axis])/period;uv[hit,1]=wp[hit,v]/period
  g=meshes[used.index(k)]['primitives'][0];attrs=dict(g['attributes']);attrs['TEXCOORD_0']=acc(uv,'VEC2',5126,34962)
  gNodes.append({'mesh':len(meshes),'name':'assembly-%03d-%s'%(i,k),'matrix':m.T.flatten().tolist()});meshes.append({'name':k+'-metre-UV','primitives':[dict(g,attributes=attrs)]})
  bounds.extend([wp]);tris+=len(mesh.i)//3;kindcounts[k]+=1
 for node in gNodes:node['mesh']-=len(used)
 meshes=meshes[len(used):]
 allp=np.concatenate(bounds);j={'asset':{'version':'2.0','generator':'Original generic public utility architecture'},'scene':0,'scenes':[{'nodes':list(range(len(gNodes))),'name':name}],'nodes':gNodes,'meshes':meshes,'materials':materials,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'textures':textures,'images':images,'accessors':access,'bufferViews':views,'buffers':[{'byteLength':len(data)}]}
 jb=json.dumps(j,separators=(',',':')).encode();jb+=b' '*((-len(jb))%4);data.extend(b'\0'*((-len(data))%4));raw=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(data))+struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(data),b'BIN\0')+data
 p=M/(name+'.glb');p.write_bytes(raw);return {'model':p.name,'description':desc,'sha256':sha(raw),'bytes':len(raw),'actualInstanceTriangleCount':tris,'uniqueMeshTriangleCount':sum(len(STYLE_MESH[k][0].i)//3 for k in used),'closedComponents':len(nodes),'styleCounts':dict(kindcounts),'bounds':[allp.min(0).tolist(),allp.max(0).tolist()],'styleMeshQA':{k:weld_qa(STYLE_MESH[k][0])for k in used}}

# Freely authored material palette; real base-color, tangent normal and
# metallic-roughness images embedded per material. No borrowed textures.
MATS={
 'seep-dark-limestone':((.40,.39,.32),.93,0,'limestone'),
 'washed-stone-paving':((.51,.47,.37),.91,0,'cutstone'),
 'light-lime-plaster':((.68,.62,.49),.92,0,'concrete'),
 'brick-damp-mineral':((.40,.23,.16),.95,0,'sandstone'),
 'cream-ceramic-glaze':((.62,.57,.43),.69,.04,'ceramic'),
 'old-jade-ceramic':((.20,.39,.31),.73,.035,'ceramic'),
 'muted-blue-ceramic':((.21,.37,.47),.76,.025,'ceramic'),
 'stained-cream-floor':((.55,.52,.42),.87,.01,'floor-tile'),
 'worn-ochre-floor':((.49,.39,.22),.93,0,'cutstone'),
 'weathered-deck-timber':((.43,.29,.17),.91,0,'wood'),
 'old-dark-timber':((.26,.16,.095),.88,0,'wood'),
 'reddish-hardwood':((.48,.23,.13),.85,.01,'wood'),
 'pale-record-cabinet-wood':((.52,.36,.22),.84,.015,'wood'),
 'oxidized-green-iron':((.17,.30,.25),.78,.50,'iron'),
 'dark-cast-iron':((.19,.22,.22),.72,.66,'iron'),
 'weathered-zinc-steel':((.35,.42,.44),.74,.61,'iron'),
 'red-oxide-steel':((.37,.17,.11),.78,.55,'iron'),
 'worn-bronze-brass':((.52,.34,.13),.68,.77,'brass'),
 'oily-machined-steel':((.29,.31,.29),.59,.86,'iron'),
 'rust-fleck-wheel-metal':((.40,.25,.13),.73,.77,'iron'),
 'indigo-enamel-frame':((.17,.29,.39),.76,.42,'iron'),
 'chalk-blackboard-green':((.095,.19,.16),.92,0,'concrete'),
 'warm-floor-chalk':((.71,.67,.55),.94,0,'cutstone'),
 'bundle-record-paper':((.52,.40,.25),.93,0,'paper'),
 'rice-sack-jute':((.54,.39,.22),.98,0,'canvas'),
 'washed-cotton-ivory':((.70,.64,.54),.96,0,'canvas'),
 'washed-cotton-blue':((.27,.41,.53),.95,0,'canvas'),
 'washed-cotton-moss':((.29,.40,.23),.96,0,'canvas'),
 'washed-cotton-oxide':((.51,.24,.18),.96,0,'canvas'),
 'washed-cotton-ochre':((.62,.47,.22),.96,0,'canvas'),
 'aged-lacquer-oxblood':((.43,.16,.11),.82,.015,'wood'),
 'stone-worn-gray':((.40,.42,.40),.91,0,'concrete'),
}
def panelcloth(seed=0,nx=21,ny=15):
 # Thin but closed cloth volume, genuinely folded/sagging geometry instead
 # of a flat placeholder or alpha cutout. Source-neutral local normalized.
 rng=np.random.default_rng(seed);m=Mesh();x=np.linspace(-.5,.5,nx);y=np.linspace(-.5,.5,ny);A=np.empty((ny,nx,3));B0=A.copy()
 ph=rng.uniform(0,6.28);n=3+seed%3
 for j,v in enumerate(y):
  for i,u in enumerate(x):
   # Weight bows the hanging hem; top edge fixed at the line.
   hang=.5-v;d=.13*np.sin(2*np.pi*(n*u+.16*np.sin(3.5*v)+ph))*(.18+.82*hang)+.045*np.sin(2*np.pi*(1.2*u-1.2*v))
   hem=-.038*(1-(2*u)**2)*hang;yy=v+hem;A[j,i]=[u,yy,d+.011];B0[j,i]=[u,yy,d-.011]
 def tri(a,b,c):m.face([a,b,c])
 for j in range(ny-1):
  for i in range(nx-1):
   a,b,c,d=A[j,i],A[j,i+1],A[j+1,i+1],A[j+1,i];aa,bb,cc,dd=B0[j,i],B0[j,i+1],B0[j+1,i+1],B0[j+1,i]
   if (i+j)%2:tri(a,b,d);tri(b,c,d);tri(aa,dd,bb);tri(bb,dd,cc)
   else:tri(a,b,c);tri(a,c,d);tri(aa,cc,bb);tri(aa,dd,cc)
 boundary=[(0,i)for i in range(nx)]+[(j,nx-1)for j in range(1,ny)]+[(ny-1,i)for i in range(nx-2,-1,-1)]+[(j,0)for j in range(ny-2,0,-1)]
 for k,(j,i)in enumerate(boundary):
  jj,ii=boundary[(k+1)%len(boundary)];m.face([A[j,i],B0[j,i],B0[jj,ii],A[jj,ii]])
 m.components=1;return m

def annular_rim(count=32,outer=.5,inner=.36):
 # Real closed annulus, no filled aperture. Local y is axle direction.
 m=Mesh();tops=[np.array([[r*math.cos(2*math.pi*i/count),.5,r*math.sin(2*math.pi*i/count)] for i in range(count)])for r in [outer,inner]]
 lows=[a-np.array([0,1,0])for a in tops]
 # Orient each quad to independently expected normal; all edge loops closed.
 def face(q,target):
  q=np.asarray(q);n=np.cross(q[1]-q[0],q[2]-q[0])
  if n@target<0:q=q[::-1]
  m.face(q)
 for i in range(count):
  j=(i+1)%count;rad=NORM((tops[0][i]+tops[0][j])*np.array([1,0,1]))
  face([lows[0][i],tops[0][i],tops[0][j],lows[0][j]],rad)
  face([lows[1][i],lows[1][j],tops[1][j],tops[1][i]],-rad)
  face([tops[0][i],tops[1][i],tops[1][j],tops[0][j]],[0,1,0])
  face([lows[0][i],lows[0][j],lows[1][j],lows[1][i]],[0,-1,0])
 m.components=1;return m
def sack_form():
 m=Mesh();m.tube_profile([(-.5,.27),(-.46,.42),(-.32,.48),(.10,.5),(.33,.43),(.43,.21),(.48,.16),(.5,.24)],14,.10);return m
def tapered_hopper():
 m=Mesh();m.prism([(-.50,.5),(.50,.5),(.50,-.08),(.18,-.5),(-.18,-.5),(-.50,-.08)],'z');return m
def tapered_moulded_post():
 m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.45,-.32),(.35,.34),(.50,.50),(-.50,.50),(-.35,.34),(-.45,-.32)],'y');return m
def wedge_tread():
 m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.5,.5),(-.50,.50)],'y');return m

# Useful immutable canonical geometry profiles, shared per material/style.
# Every actual instance has direction-correct metre UV in the exported GLB.
STYLE_MESH={}
def sty(k,material,p=None):
 STYLE_MESH[k]=(p if p is not None else chamfered(.035),material)
# Structure base/bearing and actual weatherproofing.
for k,mat in [
 ('foundation','seep-dark-limestone'),('walk-stone','washed-stone-paving'),('wall-plaster','light-lime-plaster'),
 ('brick-plinth','brick-damp-mineral'),('cream-wall-tile','cream-ceramic-glaze'),('jade-panel','old-jade-ceramic'),('blue-panel','muted-blue-ceramic'),
 ('cream-floor','stained-cream-floor'),('ochre-floor','worn-ochre-floor'),('timber-deck','weathered-deck-timber'),('dark-timber','old-dark-timber'),
 ('rust-timber','reddish-hardwood'),('pale-cabinet','pale-record-cabinet-wood'),('green-iron','oxidized-green-iron'),('carbon-steel','dark-cast-iron'),
 ('zinc-iron','weathered-zinc-steel'),('oxide-red','red-oxide-steel'),('bronze','worn-bronze-brass'),('machine-steel','oily-machined-steel'),
 ('wheel-metal','rust-fleck-wheel-metal'),('blue-iron','indigo-enamel-frame'),('chalkboard','chalk-blackboard-green'),('chalk-white','warm-floor-chalk'),
 ('record-paper','bundle-record-paper'),('jute','rice-sack-jute'),('oxblood-timber','aged-lacquer-oxblood'),('gray-stone','stone-worn-gray'),
 ]:sty(k,mat)
for k,mat,profile in [
 ('green-i','oxidized-green-iron',i_beam()),('carbon-i','dark-cast-iron',i_beam()),
 ('red-i','red-oxide-steel',i_beam()),('blue-i','indigo-enamel-frame',i_beam()),
 ('zinc-channel','weathered-zinc-steel',channel()),('grease-channel','oily-machined-steel',channel()),
 ('timber-post','old-dark-timber',tapered_moulded_post()),('red-post','aged-lacquer-oxblood',tapered_moulded_post()),
 ('stone-pier','seep-dark-limestone',tapered_wall()),('wall-solid','light-lime-plaster',tapered_wall()),
 ('weather-roof','weathered-zinc-steel',corrugated_rain()),('oxide-roof','red-oxide-steel',corrugated_rain()),
 ('green-roof','oxidized-green-iron',corrugated_rain()),
 ('green-rail','oxidized-green-iron',rail_profile()),('dark-rail','dark-cast-iron',rail_profile()),('bronze-rail','worn-bronze-brass',rail_profile()),
 ('rail-foot','dark-cast-iron',chamfered(.08)),('stair-stone','washed-stone-paving',wedge_tread()),
 ('stair-timber','weathered-deck-timber',chamfered(.02)),('stair-edge','worn-bronze-brass',chamfered(.04)),
 ('dark-drum','dark-cast-iron',barrel()),('zinc-drum','weathered-zinc-steel',barrel()),('wheel-rim','rust-fleck-wheel-metal',annular_rim(32,.5,.33)),
 ('machined-rim','oily-machined-steel',annular_rim(28,.5,.38)),('axle-drum','oily-machined-steel',barrel()),
 ('jute-sack','rice-sack-jute',sack_form()),('grain-hopper','old-dark-timber',tapered_hopper()),
 ('enamel-hopper','oxidized-green-iron',tapered_hopper()),('water-pot','old-jade-ceramic',rounded_pot()),
 ('ivory-lamp','cream-ceramic-glaze',lamp_case()),('bronze-lamp','worn-bronze-brass',lamp_case()),
 ]:sty(k,mat,profile)
for i,(k,m)in enumerate([('lndry-ivory','washed-cotton-ivory'),('lndry-blue','washed-cotton-blue'),('lndry-moss','washed-cotton-moss'),('lndry-red','washed-cotton-oxide'),('lndry-ochre','washed-cotton-ochre')]):sty(k,m,panelcloth(i+1))

def bar(a,k,p,q,r):a.append(R(k,p,q,r))
def railing(a,p,q,h=1.02,postPitch=1.30,style='green-rail',top='bronze-rail',lower=True):
 p=np.asarray(p,float);q=np.asarray(q,float);up=np.array([0.,h,0.]);n=max(1,math.ceil(np.linalg.norm(q-p)/postPitch))
 bar(a,top,p+up,q+up,.043)
 if lower:bar(a,style,p+up*.47,q+up*.47,.023)
 for t in np.linspace(0,1,n+1):
  v=p+t*(q-p);bar(a,style,v,v+up,.032);extV(a,'rail-foot',v[0],v[1]-.005,v[2],.14,.04,.14)
def stairs(a,x0,x1,z0,z1,y0,y1,n,style='stair-stone',railStyle='green-rail',withrails=True):
 dz=(z1-z0)/n;dh=(y1-y0)/n
 for i in range(n):
  f=z0+dz*i;y=y0+dh*(i+1);lo,hi=sorted([f,f+dz])
  box(a,style,x0,x1,y-.165,y,lo,hi)
  zz=f+(.035 if dz>0 else -.035);box(a,'stair-edge',x0+.045,x1-.045,y-.002,y+.012,zz-.018,zz+.018)
 if withrails:
  for x in [x0+.06,x1-.06]:
   railing(a,[x,y0,z0],[x,y1,z1],h=.88,postPitch=1.15,style=railStyle,top='bronze-rail');bar(a,'carbon-steel',[x,y0-.17,z0],[x,y1-.17,z1],.07)
def flight_guards(prefix,x0,x1,z0,z1,y0,y1,n,head=1.90):
 G=[];dz=(z1-z0)/n;rise=(y1-y0)/n
 for i in range(n):
  f=z0+dz*i;lo,hi=sorted([f,f+dz]);y=y0+(i+1)*rise
  G.append(guard(f'{prefix}-tread-{i+1:02d}',[x0+.22,y+.035,lo+.037],[x1-.22,y+head,hi-.037]))
 return G
def deck_planks(a,x0,x1,z0,z1,y,style='timber-deck',boardW=.48,th=.14):
 n=max(1,math.ceil((x1-x0)/boardW))
 for i in range(n):
  l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n;box(a,style,l+.006,r-.006,y-th,y,z0,z1)
def flat_canopy(a,x0,x1,z0,z1,y,style='weather-roof',beamStyle='green-i'):
 n=max(1,math.ceil((x1-x0)/1.10))
 for i in range(n):
  l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n;a.append((style,sheet_matrix([(l+r)/2,y+.03,(z0+z1)/2],[1,0,0],[0,0,1],r-l-.022,z1-z0,.14)))
 box(a,beamStyle,x0,x1,y-.22,y-.03,z0-.06,z0+.12);box(a,beamStyle,x0,x1,y-.21,y-.03,z1-.11,z1+.07)
def gable_roof(a,x0,x1,z0,z1,y0,yPeak,style='weather-roof',trim='red-i'):
 mid=(z0+z1)*.5
 for zA,zB,yA,yB in [(z0,mid,y0,yPeak),(mid,z1,yPeak,y0)]:
  v=np.array([0.,yB-yA,zB-zA]);L=np.linalg.norm(v);v/=L
  n=math.ceil((x1-x0)/1.10)
  for i in range(n):
   l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n;a.append((style,sheet_matrix([(l+r)/2,(yA+yB)/2+.025,(zA+zB)/2],[1,0,0],v,r-l-.022,L,.14)))
 box(a,trim,x0,x1,yPeak-.13,yPeak+.03,mid-.055,mid+.055)
 for z in [z0,z1]:box(a,trim,x0,x1,y0-.19,y0-.02,z-.055,z+.055)
def panel(a,k,x0,x1,y0,y1,z,width=.95):
 n=max(1,math.ceil((x1-x0)/width))
 for i in range(n):
  l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n;box(a,k,l+.012,r-.012,y0,y1,z-.09,z+.09)
def rear_band(a,k,x0,x1,y,z,h=.16):
 box(a,k,x0,x1,y-h/2,y+h/2,z-.055,z+.045)
def rear_pier(a,k,x,y0,y1,z,w=.13):
 box(a,k,x-w/2,x+w/2,y0,y1,z-.075,z+.04)
def suspended_lamp(a,k,x,y,z,h=.35,attachY=4.0):
 extV(a,k,x,y,z,.34,h,.34);bar(a,'dark-rail',[x,y+h/2-.008,z],[x,attachY,z],.017)
def clothes(a,k,x,y,z,w,h,depth=.34,turn=0):
 # top fixed to architectural cable, local sheet extends to slightly bowed hem.
 local=box_matrix([x-w/2,y-h,z-depth/2],[x+w/2,y,z+depth/2],'y')
 if turn:
  A=rotY([x,y-h/2,z],turn);A[:3,3]=[x,y-h/2,z];local=A@np.diag([w,h,depth,1])
 a.append((k,local))
def upholstered_sack(a,x,y,z,diam=.60,height=.82):
 extV(a,'jute-sack',x,y+height*.5,z,diam,height,diam*.84)
def straight_pot_row(a,x0,x1,y,z,k='water-pot',count=4):
 for xx in np.linspace(x0,x1,count):extV(a,k,xx,y+.22,z,.33,.44,.33)

# Original generic riverside, gorge, carrier and ring-street architecture.
# Every new dimension/shape/pose independent; no original game mesh/placement.
MATS.update({
 'old-terracotta-brick':((.51,.26,.18),.94,0,'brick'),
 'red-clay-remedial-brick':((.62,.32,.20),.93,0,'brick'),
 'soot-brown-brick':((.26,.20,.16),.96,0,'brick'),
 'yellowed-street-limewash':((.67,.58,.39),.94,0,'concrete'),
 'coastal-worn-bluegreen-plaster':((.28,.43,.42),.94,0,'concrete'),
 'weathered-rose-limewash':((.59,.38,.31),.94,0,'concrete'),
 'gorge-damp-dark-mineral':((.25,.29,.27),.96,0,'limestone'),
 'old-blue-tile-glaze':((.17,.34,.41),.79,.02,'ceramic'),
 'old-warm-cream-ceramic':((.72,.65,.48),.78,.02,'ceramic'),
 'smoky-green-pane-opaque':((.092,.20,.19),.45,.02,'pane'),
 'muted-brown-pane-opaque':((.23,.16,.09),.59,.01,'pane'),
 'warm-reflected-pane-opaque':((.50,.32,.13),.51,.01,'pane'),
 'muted-steel-blue-pane-opaque':((.13,.24,.31),.49,.02,'pane'),
 'old-dark-shutter-plank':((.19,.29,.24),.94,.0,'wood'),
 'aged-cream-painted-shutter':((.51,.48,.36),.90,.0,'wood'),
 'rust-patched-ochre-metal':((.52,.35,.16),.78,.45,'iron'),
 'wet-cliff-brown-foundation':((.28,.25,.19),.97,0,'limestone'),
 'muted-indigo-service-metal':((.17,.28,.38),.82,.50,'iron'),
 'deep-wine-painted-wood':((.42,.19,.13),.87,0,'wood'),
 'worn-light-timber-lintel':((.50,.35,.19),.91,0,'wood'),
 'dusty-mid-violet-plaster':((.40,.35,.42),.94,0,'concrete'),
})
for k,m in [
 ('brick-red','old-terracotta-brick'),('brick-repair','red-clay-remedial-brick'),('brick-soot','soot-brown-brick'),
 ('plaster-yellow','yellowed-street-limewash'),('plaster-teal','coastal-worn-bluegreen-plaster'),('plaster-rose','weathered-rose-limewash'),('plaster-violet','dusty-mid-violet-plaster'),
 ('gorge-stone','gorge-damp-dark-mineral'),('blue-glaze','old-blue-tile-glaze'),('cream-glaze','old-warm-cream-ceramic'),
 ('pane-green','smoky-green-pane-opaque'),('pane-brown','muted-brown-pane-opaque'),('pane-warm','warm-reflected-pane-opaque'),('pane-blue','muted-steel-blue-pane-opaque'),
 ('shutter-green','old-dark-shutter-plank'),('shutter-cream','aged-cream-painted-shutter'),('ochre-iron','rust-patched-ochre-metal'),
 ('wet-stone','wet-cliff-brown-foundation'),('indigo-iron','muted-indigo-service-metal'),('wine-timber','deep-wine-painted-wood'),('light-lintel','worn-light-timber-lintel')
]:sty(k,m,chamfered(.014))
# Thin closed rectangular bars and angular stiffened architecture; not tiny props.
sty('cage-square','oxidized-green-iron',chamfered(.045))
sty('cage-dark','dark-cast-iron',chamfered(.045))
sty('cage-ochre','rust-patched-ochre-metal',chamfered(.045))
sty('ring-pulley-shell','oily-machined-steel',annular_rim(20,.5,.30))
sty('service-pipe-round','weathered-zinc-steel',barrel())
sty('bronze-coping','worn-bronze-brass',channel())
def ground_base(a,x0,x1,z0,z1,mat='ochre-floor'):
 slab(a,'wet-stone',x0,x1,z0,z1,-.025,.35);floor_grid(a,x0+.06,x1-.06,z0+.07,z1-.07,.035,mat,1.4,1.4)
def solid_skin(a,x0,x1,y0,y1,z0,z1,style,openings=()):
 # Exact rectangular aperture wall assembled from non-overlapping bands. All
 # holes are genuine generic cut volumes (not texture alpha).
 holes=[(float(l),float(r),float(b),float(t)) for l,r,b,t in openings]
 assert all(x0<=l<r<=x1 and y0<=b<t<=y1 for l,r,b,t in holes)
 ys=sorted(set([y0,y1]+[q for h in holes for q in h[2:]]))
 for lo,hi in zip(ys,ys[1:]):
  if hi-lo<.0001:continue
  spans=sorted((l,r)for l,r,b,t in holes if b<(lo+hi)*.5<t)
  cur=x0
  for l,r in spans:
   if l-cur>.001:box(a,style,cur,l,lo,hi,z0,z1)
   assert l>=cur-1e-6
   cur=r
  if x1-cur>.001:box(a,style,cur,x1,lo,hi,z0,z1)
def masonry_band(a,x0,x1,y,z,depth=.18,k='gray-stone'):
 box(a,k,x0,x1,y-.12,y+.12,z-depth,z+.06)
 box(a,'cream-glaze',x0,x1,y+.08,y+.13,z-.03,z+.075)
def old_louver(a,x0,x1,y0,y1,z,k='shutter-green',fr='dark-timber'):
 # Real attached solid slats, deep closed shutter leaves.
 box(a,fr,x0-.07,x1+.07,y0-.045,y0+.06,z-.07,z+.07)
 box(a,fr,x0-.07,x1+.07,y1-.07,y1+.045,z-.07,z+.07)
 for x in[x0,x1,(x0+x1)*.5]:box(a,fr,x-.045,x+.045,y0,y1,z-.065,z+.065)
 n=max(3,math.ceil((y1-y0)/.16))
 for r in range(n):
  yy=y0+(r+.5)*(y1-y0)/n;extV(a,k,(x0+x1)/2,yy,z,(x1-x0)-.04,.105,.10)
def framed_window(a,x0,x1,y0,y1,zfront,style='pane-green',frame='cage-square',sill='gray-stone',split=2,depth=.28,shade=False,cage=False):
 # Recess physically cut by solid_skin; the pane is deliberately opaque PBR
 # reflection art, not synthetic gameplay lamp or transparent source claim.
 w=x1-x0;h=y1-y0;zp=zfront-depth
 box(a,'dark-timber',x0,x1,y0,y1,zp-.075,zp-.015)
 for x in (x0+.037,x1-.037):box(a,frame,x-.038,x+.038,y0,y1,zp-.015,zp+.082)
 for y in[y0+.042,y1-.042]:box(a,frame,x0,x1,y-.04,y+.04,zp-.015,zp+.082)
 for i in range(split):
  l=x0+w*i/split;r=x0+w*(i+1)/split
  box(a,style,l+.045,r-.045,y0+.066,y1-.066,zp,zp+.025)
  if i:box(a,frame,l-.036,l+.036,y0+.02,y1-.02,zp,zp+.065)
 box(a,frame,x0+.01,x1-.01,y0+h*.54-.028,y0+h*.54+.028,zp+.012,zp+.072)
 box(a,sill,x0-.14,x1+.14,y0-.115,y0+.035,zfront-.14,zfront+.20)
 box(a,sill,x0-.10,x1+.10,y1+.005,y1+.12,zfront-.13,zfront+.14)
 # Visible thick reveal trim and optional exterior head awning.
 for x in[x0-.045,x1+.045]:box(a,'cream-glaze',x-.052,x+.052,y0-.01,y1+.035,zfront-.095,zfront+.033)
 if shade:
  flat_canopy(a,x0-.18,x1+.18,zfront-.04,zfront+.61,y1+.35,'weather-roof','green-i')
  for x in[x0-.09,x1+.09]:bar(a,'cage-square',[x,y1+.33,zfront+.53],[x,y1-.08,zfront+.02],.034)
 if cage:
  zz=zfront+.22;bar(a,frame,[x0-.025,y0+.02,zz],[x1+.025,y0+.02,zz],.025);bar(a,frame,[x0-.025,y1-.02,zz],[x1+.025,y1-.02,zz],.025)
  for x in np.linspace(x0+.035,x1-.035,max(4,math.ceil(w/.25))):bar(a,frame,[float(x),y0+.03,zz],[float(x),y1-.03,zz],.017)
  for x in[x0+.02,x1-.02]:
   bar(a,frame,[x,y0+.03,zz],[x,y0+.03,zfront-.01],.017);bar(a,frame,[x,y1-.03,zz],[x,y1-.03,zfront-.01],.017)
def door_leaf(a,x0,x1,y0,y1,z,style='shutter-green',pair=False):
 w=x1-x0;n=max(5,int(w/.23))
 for i in range(n):
  l=x0+w*i/n;r=x0+w*(i+1)/n
  box(a,style,l+.008,r-.008,y0+.035+(i%3)*.008,y1,z-.075,z+.04)
 for y in[y0+.25,(y0+y1)*.52,y1-.18]:
  box(a,'carbon-steel',x0+.02,x1-.02,y-.036,y+.038,z+.035,z+.095)
 for x in[x0+.06,x1-.06,(x0+x1)*.5] if pair else [x0+.06,x1-.06]:
  box(a,'dark-timber',x-.055,x+.055,y0+.01,y1+.045,z-.06,z+.08)
 for xx in((x0+x1)*.5-.12,(x0+x1)*.5+.12) if pair else (x1-.19,):
  bar(a,'bronze-rail',[xx,y0+.88,z+.05],[xx,y0+1.08,z+.05],.024)
def doorway_trim(a,x0,x1,y0,y1,z,s='gray-stone'):
 for x in[x0-.09,x1+.09]:post(a,s,x,z-.015,y0,y1+.12,.18)
 box(a,s,x0-.22,x1+.22,y1,y1+.20,z-.17,z+.17)
def balcony_cage(a,x0,x1,y,z0,z1,h=2.2,style='cage-square',cap='green-roof',entry='left',content=True):
 # Actual cantilevered ledge with closed PBR components and open internal
 # access. Frame members are real geometry, not alpha fence texture.
 slab(a,'gray-stone',x0-.10,x1+.10,z0-.06,z1+.08,y,.19)
 for x in[x0+.32,x1-.32,(x0+x1)*.5]:
  bar(a,'green-i',[x,y-.15,z1-.08],[x,y-.88,z0+.045],.078)
 for yy in[y+.12,y+h*.45,y+h]:
  bar(a,style,[x0,yy,z1],[x1,yy,z1],.045)
  if entry!='left':bar(a,style,[x0,yy,z0],[x0,yy,z1],.040)
  if entry!='right':bar(a,style,[x1,yy,z0],[x1,yy,z1],.040)
 for x in np.linspace(x0,x1,max(5,math.ceil((x1-x0)/.19))):bar(a,style,[float(x),y,z1],[float(x),y+h,z1],.025)
 for x,side in[(x0,'left'),(x1,'right')]:
  if entry==side:continue
  for zz in np.linspace(z0,z1,max(4,math.ceil((z1-z0)/.23))):bar(a,style,[x,y,float(zz)],[x,y+h,float(zz)],.025)
 for xx in[x0,x1]:bar(a,style,[xx,y+h,z0],[xx,y+h,z1],.045)
 if cap:
  flat_canopy(a,x0-.11,x1+.11,z0-.09,z1+.11,y+h+.07,cap,'green-i')
 if content:
  for xx in[x0+.53,x1-.54]:
   extV(a,'water-pot',xx,y+.22,z1-.32,.34,.44,.34)
   extV(a,'dark-timber',xx,y+.43,z1-.32,.16,.03,.16)
  box(a,'dark-timber',x1-.69,x1-.29,y+.02,y+.45,z0+.14,z0+.54)
def aged_service_pipe(a,x,y0,y1,z,style='service-pipe-round',wallZ=0,r=.077):
 bar(a,style,[x,y0,z],[x,y1,z],r)
 for y in np.linspace(y0+.24,y1-.25,max(3,int((y1-y0)/1.35))):
  extV(a,'carbon-steel',x,float(y),z,r*2.65,.115,r*2.65)
  box(a,'carbon-steel',x-.11,x+.11,float(y)-.045,float(y)+.045,min(z,wallZ)-.04,max(z,wallZ)+.04)
def rail_front(a,x0,x1,y,z,k='cage-square',h=.96):
 bar(a,'bronze-rail',[x0,y+h,z],[x1,y+h,z],.038)
 bar(a,k,[x0,y+h*.47,z],[x1,y+h*.47,z],.023)
 for x in np.linspace(x0,x1,max(3,math.ceil((x1-x0)/.76))):bar(a,k,[float(x),y-.025,z],[float(x),y+h,z],.034)
def wet_course(a,x0,x1,y0,y1,z,k='blue-glaze'):
 solid_skin(a,x0,x1,y0,y1,z-.08,z+.06,k,())
 # actual upper tile edge and independent mineral base.
 box(a,'gray-stone',x0,x1,y1-.025,y1+.075,z-.03,z+.11)
def jamb_hood(a,x,y,z,style='dark-timber'):
 extV(a,'ivory-lamp',x,y,z+.33,.26,.34,.27)
 bar(a,'dark-rail',[x,y+.15,z+.33],[x,y+.21,z-.02],.021)

# Independent source-neutral specialty trade materials and original closed shapes;
# no source images or exact source dimensions/placement copied.
MATS.update({
 'reeds-amber-basket':((.56,.39,.18),.94,0,'woven-rush'),
 'reeds-dark-rush':((.38,.34,.17),.96,0,'woven-rush'),
 'reeds-cream-woven':((.67,.56,.31),.93,0,'woven-rush'),
 'oxidized-bell-bronze':((.42,.30,.15),.72,.61,'moss'),
 'burnished-bell-rim':((.56,.41,.19),.54,.84,'iron'),
 'ash-weathered-dark-masonry':((.24,.24,.23),.94,0,'cutstone'),
 'refractory-oxide-brick':((.46,.28,.18),.93,0,'brick'),
 'charcoal-ash-mass':((.20,.20,.18),.98,0,'limestone'),
 'repair-sky-enamel':((.19,.38,.43),.77,.36,'iron'),
 'repair-brass-ochre':((.52,.37,.19),.78,.32,'iron'),
 'deep-rush-painted-wood':((.24,.31,.17),.94,0,'wood'),
 'patinated-industrial-cream':((.54,.50,.39),.90,0,'concrete'),
})
for k,m in [('rush-gold','reeds-amber-basket'),('rush-dark','reeds-dark-rush'),('rush-cream','reeds-cream-woven'),('ash-stone','ash-weathered-dark-masonry'),('ash-brick','refractory-oxide-brick'),('ash-mass','charcoal-ash-mass'),('repair-aqua','repair-sky-enamel'),('repair-ochre','repair-brass-ochre'),('rush-timber','deep-rush-painted-wood'),('industrial-cream','patinated-industrial-cream')]:sty(k,m,chamfered(.035))
def hollow_profile(outer,inner,n=32,openBase=True):
 """Manifold annular shell with actual cavity, shaped lip and closed rim."""
 m=Mesh();R=lambda yy,r:np.array([[r*math.cos(2*math.pi*i/n),yy,r*math.sin(2*math.pi*i/n)] for i in range(n)])
 a=[R(y,r)for y,r in outer];b=[R(y,r)for y,r in inner]
 for k,seq,out in [(0,a,True),(1,b,False)]:
  for j in range(len(seq)-1):
   for i in range(n):
    p=(i+1)%n;q=[seq[j][i],seq[j+1][i],seq[j+1][p],seq[j][p]];normal=np.cross(q[1]-q[0],q[2]-q[0]);expect=(q[0]+q[3])*.5;expect[1]=0
    if (np.dot(normal,expect)>0)!=out:q=q[::-1]
    m.face(q)
 for end,direction in [(0,-1),(-1,1)]:
  for i in range(n):
   k=(i+1)%n;q=[a[end][i],a[end][k],b[end][k],b[end][i]];vv=np.cross(q[1]-q[0],q[2]-q[0])
   if vv[1]*direction<0:q=q[::-1]
   m.face(q)
 m.components=1;return m
def bell_shell():
 o=[(-.5,.50),(-.465,.497),(-.40,.455),(-.26,.36),(-.03,.294),(.20,.25),(.36,.21),(.46,.168),(.5,.154)]
 i=[(y,r-.045-(.015 if j<2 else 0))for j,(y,r)in enumerate(o)]
 return hollow_profile(o,i,36)
def basket_body():
 o=[(-.5,.28),(-.44,.33),(-.14,.42),(.26,.48),(.43,.5),(.5,.497)]
 i=[(y,r-.055)for y,r in o]
 return hollow_profile(o,i,24)
sty('bronze-bell-shell','oxidized-bell-bronze',bell_shell());sty('bronze-bell-rim','burnished-bell-rim',annular_rim(32,.5,.42))
sty('rush-basket-shell','reeds-amber-basket',basket_body());sty('rush-woven-rim','reeds-dark-rush',annular_rim(24,.5,.43))
sty('rush-rolled-mat','reeds-cream-woven',barrel())
sty('signal-mast-ring','repair-brass-ochre',annular_rim(24,.5,.34))
def bin_wedge():
 m=Mesh();m.prism([(-.5,-.5),(.5,-.5),(.5,.5),(-.15,.5)],'z');return m
sty('ash-sloped-bin','ash-weathered-dark-masonry',bin_wedge())
def braced_post(a,x,z,y0,y1,w=.32,steel='green-i'):
 ext(a,'ash-stone' if steel=='carbon-i' else 'gray-stone',x,y0+.12,z,w*1.55,.24,w*1.55);post(a,steel,x,z,y0+.18,y1,w);ext(a,steel,x,y1-.12,z,w*1.2,.24,w*1.2)
def segmented_stairs(a,x0,x1,z0,z1,y0,y1,n,style='stair-stone',railStyle='green-rail'):
 stairs(a,x0,x1,z0,z1,y0,y1,n,style,railStyle,False)
 pieces=max(3,math.ceil(abs(z1-z0)/.85))
 for x in[x0+.06,x1-.06]:
  for j in range(pieces):
   t0=j/pieces;t1=(j+1)/pieces;za=z0+(z1-z0)*t0;zb=z0+(z1-z0)*t1;ya=y0+(y1-y0)*t0;yb=y0+(y1-y0)*t1
   railing(a,[x,ya,za],[x,yb,zb],.88,2.0,railStyle,'bronze-rail')
   bar(a,'carbon-steel',[x,ya-.17,za],[x,yb-.17,zb],.07)
def transformed_flight_guards(prefix,x0,x1,z0,z1,y0,y1,n,angle,center):
 g=flight_guards(prefix,x0,x1,z0,z1,y0,y1,n)
 for q in g:q['genericYawDegrees']=angle;q['genericLocalFrameTranslation']=list(center)
 return g
def walkway_edge(a,x0,x1,y,z0,z1,rail='green-rail',material='timber-deck'):
 deck_planks(a,x0,x1,z0,z1,y,material,.43,.17)
 railing(a,[x0,y,z0+.035],[x1,y,z0+.035],1.02,1.25,rail,'bronze-rail')
def shop_back_wall(a,x0,x1,y0,y1,z,windows,finish='plaster-yellow'):
 solid_skin(a,x0,x1,y0,y1,z-.23,z,finish,windows)
 for i,(l,r,b,t)in enumerate(windows):framed_window(a,l,r,b,t,z,'pane-green'if i%2 else 'pane-brown','cage-dark','gray-stone',2,.20,False,False)

# Source-independent original civic craft architecture colors/geometry, not any authored source mesh.
MATS.update({
 'shadow-screen-warm-ivory':((.78,.69,.49),.96,0,'canvas'),
 'shadow-screen-aged-nacre':((.58,.63,.57),.96,0,'paper'),
 'painted-sign-scarlet':((.66,.18,.115),.78,.02,'wood'),
 'painted-sign-jade':((.20,.49,.37),.78,.02,'wood'),
 'painted-sign-indigo':((.22,.35,.56),.78,.02,'wood'),
 'painted-sign-gold':((.73,.53,.21),.77,.02,'wood'),
 'ceramic-repair-biscuit':((.61,.40,.24),.79,.01,'ceramic'),
 'ceramic-repair-indigo':((.21,.39,.61),.66,.03,'ceramic'),
 'ceramic-repair-vermilion':((.57,.25,.16),.71,.03,'ceramic'),
 'ceramic-repair-celadon':((.31,.53,.39),.67,.03,'ceramic'),
 'reclaimed-brass-gold':((.59,.47,.23),.70,.61,'brass'),
 'masonry-ochre-render':((.56,.39,.22),.92,0,'concrete'),
 'masonry-dust-olive':((.37,.44,.30),.93,0,'concrete'),
 'old-ceramic-white-blue':((.68,.66,.53),.66,.015,'ceramic'),
 'ceramic-faded-indigo':((.23,.40,.52),.73,.02,'ceramic'),
 'ceramic-ochre-repair':((.58,.42,.23),.77,.01,'ceramic')})
for k,m in [
 ('shadow-ivory','shadow-screen-warm-ivory'),('shadow-nacre','shadow-screen-aged-nacre'),
 ('sign-scarlet','painted-sign-scarlet'),('sign-jade','painted-sign-jade'),('sign-indigo','painted-sign-indigo'),('sign-gold','painted-sign-gold'),
 ('tile-biscuit','ceramic-repair-biscuit'),('tile-blue','ceramic-repair-indigo'),('tile-vermilion','ceramic-repair-vermilion'),('tile-celadon','ceramic-repair-celadon'),('masonry-ochre','masonry-ochre-render'),('masonry-olive','masonry-dust-olive'),('white-blue','old-ceramic-white-blue'),('indigo-ceramic','ceramic-faded-indigo'),('ochre-ceramic','ceramic-ochre-repair')]:sty(k,m,chamfered(.025))
sty('reclaim-bronze','reclaimed-brass-gold',chamfered(.05));sty('red-wood','aged-lacquer-oxblood',chamfered(.035))
# Real gently curved closed screen panels, with attached physical rails and frame.
sty('screen-fold-ivory','shadow-screen-warm-ivory',panelcloth(8));sty('screen-fold-nacre','shadow-screen-aged-nacre',panelcloth(11))
def ring_skin():
 return annular_rim(48,.5,.37)
sty('repair-sign-arch-ring','reclaimed-brass-gold',ring_skin())
# Closed round bowl wall and foot, no filled aperture; local Y is upright.
def bowl_shell():
 return hollow_profile([(-.5,.24),(-.44,.33),(-.22,.43),(.34,.49),(.5,.5)],[(-.5,.12),(-.44,.18),(-.22,.35),(.34,.42),(.5,.435)],32)
sty('bowl-ivory','old-ceramic-white-blue',bowl_shell());sty('bowl-jade','old-jade-ceramic',bowl_shell());sty('bowl-blue','ceramic-faded-indigo',bowl_shell())
def floorpattern(a,x0,x1,z0,z1,y,k0,k1,k2,step=.65):
 nx=math.ceil((x1-x0)/step);nz=math.ceil((z1-z0)/step)
 for i in range(nx):
  for j in range(nz):
   l=x0+(x1-x0)*i/nx;r=x0+(x1-x0)*(i+1)/nx;q=z0+(z1-z0)*j/nz;s=z0+(z1-z0)*(j+1)/nz
   k=k2 if (i+j)%7==0 else k1 if (i-j)%4==0 else k0;box(a,k,l+.009,r-.009,y-.045,y,q+.009,s-.009)
def screen_frame(a,x,z,y,w,h,style='screen-fold-ivory',turn=0):
 b=[];extV(b,style,0,y+h*.5,0,w,h,.18)
 for l in[-w*.5-.13,w*.5+.13]:post(b,'red-post',l,0,y-.10,y+h+.24,.25)
 for yy in[y+.025,y+h-.025]:box(b,'dark-timber',-w*.5-.17,w*.5+.17,yy-.11,yy+.11,-.14,.14)
 for l in[-w*.5-.13,w*.5+.13]:ext(b,'gray-stone',l,y-.05,0,.54,.17,.54)
 local_to(a,b,(x,0,z),turn)
def fixed_wall_posts(a,xs,zs,y0,y1,w=.36,k='red-post'):
 for x in xs:
  for z in zs:braced_post(a,x,z,y0,y1,w,k)



# Weathered independently authored palette. No source paint, texture, mesh or
# coordinate is copied. Local structural variants have realistic muted material
# families and actual oxide-dependent roughness/metalness, not random bright paint.
MATS.update({
 'heritage-limestone-warm-course':((.58,.54,.44),.92,0,'age-limestone'),
 'heritage-limestone-dark-damp':((.36,.36,.32),.95,0,'age-limestone'),
 'heritage-limestone-pale-repair':((.72,.67,.56),.92,0,'age-limestone'),
 'heritage-terracotta-aged-masonry':((.48,.28,.20),.94,0,'age-terracotta'),
 'heritage-terracotta-smoked-course':((.34,.23,.18),.95,0,'age-terracotta'),
 'heritage-plaster-warm-ochre-wash':((.57,.49,.35),.95,0,'age-plaster'),
 'heritage-plaster-lichen-sage':((.37,.43,.38),.95,0,'age-plaster'),
 'heritage-plaster-ivory-wash':((.68,.63,.51),.94,0,'age-plaster'),
 'heritage-steel-oxide-graphite':((.24,.26,.25),.69,.78,'age-steel'),
 'heritage-steel-oxide-green':((.29,.37,.31),.74,.68,'age-steel'),
 'heritage-steel-oxide-red':((.40,.23,.17),.75,.68,'age-steel'),
 'heritage-steel-oxide-brown':((.37,.31,.25),.72,.72,'age-steel'),
 'heritage-steel-pale-zinc':((.41,.45,.43),.70,.73,'age-steel'),
 'heritage-wood-oiled-dark':((.30,.22,.15),.93,0,'age-wood'),
 'heritage-wood-oxide-red':((.42,.26,.19),.91,0,'age-wood'),
 'heritage-wood-faded-ochre':((.49,.39,.27),.91,0,'age-wood'),
 'heritage-ceramic-dark-teal':((.24,.34,.31),.81,.015,'ceramic'),
 'heritage-ceramic-muted-amber':((.56,.40,.24),.78,.02,'ceramic'),
 'heritage-ceramic-aged-cream':((.60,.56,.47),.82,.01,'ceramic'),
 'heritage-window-deep-cool':((.12,.19,.19),.5,.02,'pane'),
 'heritage-window-warm-dim':((.33,.28,.17),.58,.01,'pane')})
for k,m in [
 ('age-lime','heritage-limestone-warm-course'),('age-damp','heritage-limestone-dark-damp'),('age-coping','heritage-limestone-pale-repair'),
 ('age-brick','heritage-terracotta-aged-masonry'),('age-brick-dark','heritage-terracotta-smoked-course'),
 ('age-ochre','heritage-plaster-warm-ochre-wash'),('age-sage','heritage-plaster-lichen-sage'),('age-ivory','heritage-plaster-ivory-wash'),
 ('age-steel','heritage-steel-oxide-graphite'),('age-green-steel','heritage-steel-oxide-green'),('age-red-steel','heritage-steel-oxide-red'),
 ('age-brown-steel','heritage-steel-oxide-brown'),('age-zinc','heritage-steel-pale-zinc'),
 ('age-wood','heritage-wood-oiled-dark'),('age-red-wood','heritage-wood-oxide-red'),('age-tan-wood','heritage-wood-faded-ochre'),
 ('age-tile-teal','heritage-ceramic-dark-teal'),('age-tile-amber','heritage-ceramic-muted-amber'),('age-tile-cream','heritage-ceramic-aged-cream'),
 ('age-pane-cool','heritage-window-deep-cool'),('age-pane-warm','heritage-window-warm-dim')]:sty(k,m,chamfered(.035))
for k,m,p in [
 ('age-i','heritage-steel-oxide-graphite',i_beam()),('age-green-i','heritage-steel-oxide-green',i_beam()),('age-red-i','heritage-steel-oxide-red',i_beam()),
 ('age-rail','heritage-steel-oxide-graphite',rail_profile()),('age-green-rail','heritage-steel-oxide-green',rail_profile()),('age-red-rail','heritage-steel-oxide-red',rail_profile()),
 ('age-roof-red','heritage-steel-oxide-red',corrugated_rain()),('age-roof-green','heritage-steel-oxide-green',corrugated_rain()),('age-roof-zinc','heritage-steel-pale-zinc',corrugated_rain()),
 ('age-red-post','heritage-wood-oxide-red',tapered_moulded_post()),('age-timber-post','heritage-wood-oiled-dark',tapered_moulded_post()),
 ('age-hub','heritage-steel-oxide-brown',barrel()),('age-wheel-ring','heritage-steel-oxide-graphite',annular_rim(40,.5,.385)),('age-wheel-inner-rim','heritage-steel-oxide-brown',annular_rim(36,.5,.415)),
 ('age-lime-column','heritage-limestone-warm-course',tapered_wall())]:sty(k,m,p)
def polygon_slab(n=16):
 m=Mesh();m.prism([(.5*math.cos(2*math.pi*i/n),.5*math.sin(2*math.pi*i/n))for i in range(n)],'y');return m
def arch_ring():
 m=Mesh();n=18;out=[(.5*math.cos(math.pi*i/n),.5*math.sin(math.pi*i/n))for i in range(n+1)];inn=[(.365*math.cos(math.pi*i/n),.365*math.sin(math.pi*i/n))for i in range(n,-1,-1)]
 m.prism(out+inn,'z');return m
def arch_spandrel2(sign):
 pts=[(0,.5),(.5,.5),(.5,0)]+[(.5*math.cos(math.pi*i/18),.5*math.sin(math.pi*i/18))for i in range(1,9)];m=Mesh();m.prism([(sign*x,y)for x,y in pts],'z');return m
def fixed_sail_panel():
 m=Mesh();m.prism([(-.31,-.5),(.31,-.5),(.5,.5),(-.5,.5)],'z');return m
def roof_block():
 m=Mesh();m.prism([(-.50,-.5),(.5,-.5),(.5,.25),(.30,.5),(-.30,.5),(-.50,.25)],'z');return m
sty('age-polygon-foundation','heritage-limestone-dark-damp',polygon_slab(16))
sty('age-polygon-floor','heritage-limestone-warm-course',polygon_slab(16))
sty('age-arch-ring','heritage-limestone-pale-repair',arch_ring())
sty('age-arch-left','heritage-limestone-warm-course',arch_spandrel2(-1))
sty('age-arch-right','heritage-limestone-warm-course',arch_spandrel2(1))
sty('age-mill-blade','heritage-wood-oxide-red',fixed_sail_panel())
sty('age-mill-cap','heritage-steel-oxide-red',roof_block())

def age_ground(a,x0,x1,z0,z1):
 slab(a,'age-damp',x0,x1,z0,z1,-.035,.35)
 # Real large contiguous paving blocks with small varied mineral patches,
 # subtle low-chroma material variation rather than checker-board toy colors.
 nx=max(1,math.ceil((x1-x0)/1.70));nz=max(1,math.ceil((z1-z0)/1.38))
 for i in range(nx):
  l=x0+(x1-x0)*i/nx;r=x0+(x1-x0)*(i+1)/nx
  for j in range(nz):
   b=z0+(z1-z0)*j/nz;h=z0+(z1-z0)*(j+1)/nz
   k='age-coping' if (i*13+j*7)%31==0 else ('age-damp' if (i*7+j*19)%43==0 else 'age-lime')
   box(a,k,l+.009,r-.009,-.035,.035,b+.009,h-.009)

def aged_bearing(a,x,z,y0,y1,w=.38,mat='age-i'):
 ext(a,'age-damp',x,y0+.10,z,w*1.65,.20,w*1.65)
 post(a,mat,x,z,y0+.16,y1,w)
 ext(a,'age-brown-steel' if 'i' in mat else 'age-coping',x,y1-.10,z,w*1.22,.20,w*1.22)

def aged_window(a,x0,x1,y0,y1,z,frame='age-wood',pane='age-pane-cool'):
 # Authentic opaque shaded window in shallow true-cut frame recess. No fake transparency/navigability.
 box(a,pane,x0+.08,x1-.08,y0+.10,y1-.08,z-.18,z-.09)
 for x in[x0+.06,x1-.06]:box(a,frame,x-.06,x+.06,y0,y1,z-.15,z+.035)
 for yy in[y0+.06,y1-.06]:box(a,frame,x0,x1,yy-.06,yy+.06,z-.15,z+.035)
 xx=(x0+x1)*.5;box(a,frame,xx-.04,xx+.04,y0+.08,y1-.08,z-.15,z+.037)
 yy=(y0+y1)*.5;box(a,frame,x0+.08,x1-.08,yy-.028,yy+.028,z-.15,z+.037)
 box(a,'age-coping',x0-.12,x1+.12,y0-.11,y0+.045,z-.23,z+.11)

def gate_portal(a,c,R,spring,height,z,wall0,wall1,mat='age-lime',depth=.88):
 # True jambs and curved arch with identical outer-chord spandrel closure.
 solid_skin(a,wall0,wall1,.035,height,z-depth*.5,z+depth*.5,mat,[(c-R,c+R,.035,spring+R-.035)])
 inner=R*.73
 for d in[-1,1]:
  half=(R-inner)*.5; x=c+d*(inner+half)
  box(a,mat,x-half,x+half,.035,spring+.042,z-depth*.55,z+depth*.55)
  box(a,'age-damp',x-half-.045,x+half+.045,.035,.28,z-depth*.63,z+depth*.63)
 M=np.diag([2*R,2*R,depth*1.14,1.]);M[:3,3]=[c,spring,z];a.append(('age-arch-ring',M))
 M=np.diag([2*R,2*R,depth,1.]);M[:3,3]=[c,spring,z]
 # Spandrel mesh uses actual matching circular outside radius. Wall mat
 # is warm lime by design, no gap between arch curve and wall.
 a.append(('age-arch-left',M.copy()));a.append(('age-arch-right',M.copy()))


# Additional restrained original material choices. Existing weathered mineral and
# oxide-map program remains identical; variations intentionally reflect layer/use
# differences rather than arbitrary saturated blocks.
MATS.update({
 'district-thermal-refractory-sienna':((.45,.28,.21),.96,0,'age-terracotta'),
 'district-thermal-refractory-soot':((.29,.22,.18),.97,0,'age-terracotta'),
 'district-limewashed-peach-repair':((.60,.45,.34),.94,0,'age-plaster'),
 'district-mineral-celadon-weatherwash':((.36,.46,.40),.94,0,'age-plaster'),
 'district-weathered-cornice-ivory':((.68,.62,.49),.93,0,'age-limestone'),
 'district-aged-steel-shadowed-teal':((.23,.34,.31),.76,.64,'age-steel'),
 'district-weathered-sunbleached-slat':((.51,.40,.28),.94,0,'age-wood'),
 'district-weathered-wine-slat':((.38,.23,.18),.94,0,'age-wood'),
 'district-slate-faded-roof':((.35,.40,.39),.80,.63,'age-steel'),
 'district-old-ceramic-warm-biscuit':((.56,.43,.28),.81,.005,'ceramic')})
for k,m in [
 ('district-refractory','district-thermal-refractory-sienna'),('district-soot','district-thermal-refractory-soot'),
 ('district-peach','district-limewashed-peach-repair'),('district-celadon','district-mineral-celadon-weatherwash'),
 ('district-coping','district-weathered-cornice-ivory'),('district-shadow-steel','district-aged-steel-shadowed-teal'),
 ('district-sun-slat','district-weathered-sunbleached-slat'),('district-wine-slat','district-weathered-wine-slat'),
 ('district-biscuit','district-old-ceramic-warm-biscuit')]:sty(k,m,chamfered(.025))
sty('district-slate-roof','district-slate-faded-roof',corrugated_rain())
sty('district-shadow-i','district-aged-steel-shadowed-teal',i_beam())

def age_wall(a,x0,x1,y0,y1,z,mat,holes=(),depth=.42,face=1):
 solid_skin(a,x0,x1,y0,y1,z-depth*.5,z+depth*.5,mat,holes)

def open_portal_trim(a,x0,x1,y0,y1,z,mat='age-coping'):
 for x in[x0+.08,x1-.08]:box(a,mat,x-.085,x+.085,y0,y1,z-.17,z+.14)
 box(a,mat,x0-.08,x1+.08,y1-.12,y1+.06,z-.19,z+.15)

def plank_edge(a,x0,x1,z0,z1,y,mat='age-wood'):
 slab(a,'age-damp',x0,x1,z0,z1,y-.12,.17)
 deck_planks(a,x0,x1,z0,z1,y,mat,.58,.13)

def lower_covered_stair(a,x0,x1,z0,z1,y0,y1,n,mat='age-lime'):
 segmented_stairs(a,x0,x1,z0,z1,y0,y1,n,mat,'age-rail')

# Refined independent guild/civic material bank; all textures procedural.
MATS.update({
 'gilded-dining-oxblood-lacquer':((.49,.145,.10),.78,.01,'age-wood'),
 'gilded-dining-patina-gold':((.69,.49,.23),.55,.69,'age-steel'),
 'gilded-dining-green-ceramic':((.20,.42,.33),.65,.02,'ceramic'),
 'gilded-dining-bone-porcelain':((.80,.76,.62),.50,.015,'ceramic'),
 'gilded-dining-red-embossed-fabric':((.41,.13,.14),.94,0,'canvas'),
 'gilded-dining-dark-lacquer':((.29,.19,.13),.79,.01,'age-wood'),
 'gilded-dining-amber-window':((.65,.43,.20),.81,.015,'paper'),
 'gilded-dining-muted-lantern-silk':((.79,.30,.17),.91,0,'paper'),
 'covered-passage-sea-green-timber':((.40,.55,.46),.93,0,'age-wood'),
 'covered-passage-old-olive-green-steel':((.34,.47,.39),.75,.65,'age-steel'),
 'covered-passage-matte-weathered-wires':((.52,.54,.47),.70,.62,'age-steel'),
 'covered-passage-gray-green-tin':((.41,.46,.42),.81,.63,'age-steel'),
 'covered-passage-warm-lamp-enamel':((.77,.57,.32),.68,.02,'ceramic'),
 'covered-passage-white-lamp-enamel':((.76,.78,.73),.65,.02,'ceramic'),
 'retained-terrace-crumbled-aged-red-clay':((.48,.26,.18),.97,0,'age-terracotta'),
 'retained-terrace-buff-weathered-rubble':((.63,.55,.42),.98,0,'age-limestone'),
 'retained-terrace-deep-slate-mortar':((.34,.36,.34),.97,0,'age-limestone'),
 'retained-terrace-muted-rose-limewash':((.67,.47,.40),.94,0,'age-plaster'),
 'retained-terrace-muted-green-limewash':((.42,.54,.47),.94,0,'age-plaster'),
 'compound-oxided-painted-gate-red':((.51,.24,.16),.77,.65,'age-steel'),
 'compound-grey-olive-planks':((.43,.49,.39),.92,0,'age-wood'),
 'compound-glazed-ochre-coping':((.62,.44,.22),.74,.02,'ceramic'),
 'compound-waterline-dark-patina-tile':((.18,.34,.30),.82,.01,'ceramic'),
 'roof-amber-board-weathered-honey':((.55,.40,.24),.95,0,'age-wood'),
 'roof-oxidized-copper-red-worn':((.47,.27,.21),.76,.74,'age-steel'),
 'roof-static-tension-cord-wrapped':((.43,.36,.27),.93,0,'woven-rush'),
 'roof-utility-slate-green-tin':((.33,.42,.35),.78,.62,'age-steel')})
for k,mat in [
 ('dine-red','gilded-dining-oxblood-lacquer'),('dine-gold','gilded-dining-patina-gold'),('dine-jade','gilded-dining-green-ceramic'),
 ('dine-cream','gilded-dining-bone-porcelain'),('dine-rug','gilded-dining-red-embossed-fabric'),('dine-dark','gilded-dining-dark-lacquer'),
 ('dine-amber','gilded-dining-amber-window'),('dine-silk','gilded-dining-muted-lantern-silk'),('pass-green','covered-passage-sea-green-timber'),
 ('pass-steel','covered-passage-old-olive-green-steel'),('pass-wire','covered-passage-matte-weathered-wires'),('pass-tin','covered-passage-gray-green-tin'),
 ('pass-warm','covered-passage-warm-lamp-enamel'),('pass-white','covered-passage-white-lamp-enamel'),('fall-red','retained-terrace-crumbled-aged-red-clay'),
 ('fall-buff','retained-terrace-buff-weathered-rubble'),('fall-dark','retained-terrace-deep-slate-mortar'),('fall-rose','retained-terrace-muted-rose-limewash'),
 ('fall-green','retained-terrace-muted-green-limewash'),('gate-oxide','compound-oxided-painted-gate-red'),('gate-plank','compound-grey-olive-planks'),
 ('gate-coping','compound-glazed-ochre-coping'),('gate-tile','compound-waterline-dark-patina-tile'),('roof-honey','roof-amber-board-weathered-honey'),
 ('roof-copper','roof-oxidized-copper-red-worn'),('roof-cord','roof-static-tension-cord-wrapped'),('roof-tin','roof-utility-slate-green-tin')]:sty(k,mat)
sty('dine-red-column',STYLE_MESH['dine-red'][1],tapered_moulded_post())
sty('dine-round-top',STYLE_MESH['dine-red'][1],polygon_slab(28))
sty('dine-round-gold',STYLE_MESH['dine-gold'][1],annular_rim(28,.50,.45))
sty('dine-round-jade',STYLE_MESH['dine-jade'][1],polygon_slab(24))
sty('dine-round-cream',STYLE_MESH['dine-cream'][1],polygon_slab(20))
sty('dine-table-stem',STYLE_MESH['dine-dark'][1],barrel())
sty('dine-lantern',STYLE_MESH['dine-silk'][1],rounded_pot())
sty('dine-lamp-cap',STYLE_MESH['dine-gold'][1],barrel())
sty('dine-gold-rod',STYLE_MESH['dine-gold'][1],rail_profile())
sty('pass-i',STYLE_MESH['pass-steel'][1],i_beam());sty('pass-wire-r',STYLE_MESH['pass-wire'][1],rail_profile())
sty('pass-roof',STYLE_MESH['pass-tin'][1],corrugated_rain())
sty('roof-green-rain',STYLE_MESH['roof-tin'][1],corrugated_rain())
sty('roof-cord-round',STYLE_MESH['roof-cord'][1],rail_profile())
sty('roof-copper-i',STYLE_MESH['roof-copper'][1],i_beam())
sty('fall-irregular-buff',STYLE_MESH['fall-buff'][1],tapered_wall())
sty('fall-irregular-red',STYLE_MESH['fall-red'][1],chamfered(.13))
sty('fall-irregular-dark',STYLE_MESH['fall-dark'][1],chamfered(.078))
def physical_terrace(a,x0,x1,z0,z1,y,mat='age-lime',tile=False):
 slab(a,'age-damp',x0,x1,z0,z1,y-.06,.24)
 if tile:floor_grid(a,x0+.01,x1-.01,z0+.01,z1-.01,y,mat,1.40,1.40)
 else:box(a,mat,x0+.005,x1-.005,y-.062,y,z0+.005,z1-.005)
def open_jamb(a,l,r,y,H,z,mat='age-coping',depth=.36):
 for x in[l-.10,r+.10]:box(a,mat,x-.105,x+.105,y,H+.08,z-depth*.5,z+depth*.5)
 box(a,mat,l-.20,r+.20,H-.045,H+.20,z-depth*.6,z+depth*.6)
def fixed_lantern(a,x,y,z,ceiling,scale=1.0):
 bar(a,'dine-gold-rod',[x,y+.32*scale,z],[x,ceiling,z],.018*scale)
 extV(a,'dine-lantern',x,y,z,.44*scale,.63*scale,.44*scale)
 for dy in[-.31,.31]:extV(a,'dine-lamp-cap',x,y+dy*scale,z,.27*scale,.07*scale,.27*scale)
 bar(a,'dine-gold-rod',[x,y-.33*scale,z],[x,y-.52*scale,z],.022*scale)
def panel_gold(a,l,r,y0,y1,z,turn=0,c=(0,0,0),paper=False):
 b=[];box(b,'dine-red',l,r,y0,y1,z-.06,z+.055)
 for x in[l+.045,r-.045]:box(b,'dine-gold',x-.043,x+.043,y0,y1,z+.052,z+.10)
 for y in[y0+.05,y0+(y1-y0)*.48,y1-.05]:box(b,'dine-gold',l,r,y-.037,y+.037,z+.05,z+.10)
 # Individually divided upper gold trellis with selected amber paper field.
 if paper:box(b,'dine-amber',l+.09,r-.09,y0+(y1-y0)*.49,y1-.085,z+.055,z+.082)
 n=max(2,math.ceil((r-l)/.44))
 for x in np.linspace(l+.10,r-.10,n+1):box(b,'dine-gold',x-.018,x+.018,y0+(y1-y0)*.48,y1-.075,z+.085,z+.125)
 for y in np.linspace(y0+(y1-y0)*.48,y1-.075,5):
  box(b,'dine-gold',l+.05,r-.05,y-.018,y+.018,z+.082,z+.122)
 local_to(a,b,c,turn)
def formal_table(a,x,z,i,y=.055):
 # Whole table, broad plinth, chairs and ceramic setting; no floating objects.
 extV(a,'dine-round-top',x,y+.87,z,1.87,.12,1.87)
 extV(a,'dine-round-gold',x,y+.87,z,1.90,.126,1.90)
 extV(a,'dine-table-stem',x,y+.40,z,.35,.79,.35)
 extV(a,'dine-round-top',x,y+.055,z,1.05,.11,1.05)
 extV(a,'dine-round-jade',x,y+.945,z,.64,.045,.64)
 for k in range(6):
  t=2*math.pi*k/6+.35*i;u=x+.65*math.cos(t);v=z+.65*math.sin(t)
  extV(a,'dine-round-cream',u,y+.951,v,.22,.040,.22);extV(a,'dine-round-jade',u,y+.980,v,.15,.023,.15)
 for k in range(4):
  ang=45+90*k+i%2*12;theta=math.radians(ang);u=x+1.30*math.sin(theta);v=z+1.30*math.cos(theta);b=[]
  # Independent low chairs point to table, four legs, jade/red cushion and
  # hand-carved rail on their outward face; each sits on actual floor.
  for s in[-1,1]:
   for t in[-1,1]:post(b,'dine-dark',s*.23,t*.235,y,y+.47,.07)
  extV(b,'dine-red',0,y+.49,0,.56,.105,.57)
  extV(b,'dine-rug',0,y+.567,0,.49,.055,.49)
  for s in[-1,1]:post(b,'dine-red',s*.23,.24,y+.45,y+1.05,.085)
  extV(b,'dine-gold',0,y+1.01,.24,.56,.075,.095)
  for s in[-1,0,1]:box(b,'dine-red',s*.15-.033,s*.15+.033,y+.55,y+1.00,.205,.275)
  local_to(a,b,(u,0,v),ang)
# Independently authored authentic weathered domestic/public architecture.
MATS.update({
 'domestic-third-kitchen-warm-limewash':((.74,.66,.51),.92,0,'age-plaster'),
 'domestic-third-kitchen-moss-tile':((.27,.43,.34),.78,.02,'ceramic'),
 'domestic-third-kitchen-aged-ivory':((.79,.73,.56),.71,.015,'ceramic'),
 'domestic-third-kitchen-caramel-cabinet':((.50,.31,.18),.88,0,'age-wood'),
 'domestic-third-kitchen-dark-lacquer':((.26,.19,.12),.86,.01,'age-wood'),
 'domestic-third-kitchen-slate-metal':((.34,.32,.28),.78,.63,'age-steel'),
 'domestic-third-kitchen-terracotta-jar':((.45,.26,.16),.89,.015,'age-terracotta'),
 'domestic-third-kitchen-blue-green-jar':((.24,.40,.42),.62,.015,'ceramic'),
 'roof-home-sea-green-corrugated-wood':((.37,.49,.42),.88,.12,'age-wood'),
 'roof-home-dark-aged-tin':((.36,.32,.29),.82,.63,'age-steel'),
 'roof-home-dyed-ochre-boards':((.57,.43,.28),.90,0,'age-wood'),
 'roof-home-muted-cream-plaster':((.73,.68,.56),.95,0,'age-plaster'),
 'roof-home-tobacco-wood':((.42,.29,.18),.87,0,'age-wood'),
 'roof-home-old-green-textile':((.31,.44,.35),.96,0,'canvas'),
 'roof-home-aged-ivory-textile':((.70,.64,.51),.94,0,'canvas'),
 'chandler-aged-rope-hemp':((.53,.43,.29),.96,0,'woven-rush'),
 'chandler-oiled-amber-bamboo':((.59,.43,.25),.91,0,'age-wood'),
 'chandler-worn-oxblood-timber':((.43,.22,.16),.88,0,'age-wood'),
 'chandler-muted-aged-terracotta':((.53,.34,.23),.94,0,'age-terracotta'),
 'chandler-warm-ocher-wall':((.64,.56,.40),.93,0,'age-plaster'),
 'chandler-blackened-metalwork':((.29,.28,.25),.80,.66,'age-steel'),
 'scale-tower-dried-lashed-bamboo':((.61,.48,.31),.91,0,'age-wood'),
 'scale-tower-aged-woven-lash':((.38,.30,.20),.94,0,'woven-rush'),
 'scale-tower-muted-red-roof':((.47,.23,.18),.80,.61,'age-steel'),
 'scale-tower-muted-teal-shade':((.31,.45,.38),.96,0,'canvas'),
 'scale-tower-painted-blue-metal':((.35,.43,.44),.77,.64,'age-steel'),
 'school-aged-ivory-masonry':((.68,.63,.50),.93,0,'age-limestone'),
 'school-faded-seafoam-wainscot':((.32,.45,.37),.89,0,'age-plaster'),
 'school-honey-worn-desk':((.55,.36,.20),.90,0,'age-wood'),
 'school-old-green-chalkboard':((.22,.34,.29),.94,0,'age-plaster'),
 'school-aged-red-beam':((.46,.20,.16),.91,.01,'age-wood'),
 'school-opaque-honey-paper':((.66,.53,.34),.88,0,'paper'),
 'school-warm-limestone-paving':((.57,.54,.45),.95,0,'age-limestone')})
for k,m in [('dom-lime','domestic-third-kitchen-warm-limewash'),('dom-green','domestic-third-kitchen-moss-tile'),('dom-ivory','domestic-third-kitchen-aged-ivory'),('dom-wood','domestic-third-kitchen-caramel-cabinet'),('dom-dark','domestic-third-kitchen-dark-lacquer'),('dom-metal','domestic-third-kitchen-slate-metal'),('dom-red','domestic-third-kitchen-terracotta-jar'),('dom-blue','domestic-third-kitchen-blue-green-jar'),('home-green','roof-home-sea-green-corrugated-wood'),('home-roof-base','roof-home-dark-aged-tin'),('home-board','roof-home-dyed-ochre-boards'),('home-lime','roof-home-muted-cream-plaster'),('home-wood','roof-home-tobacco-wood'),('home-cloth','roof-home-old-green-textile'),('home-bed','roof-home-aged-ivory-textile'),('rope-hemp','chandler-aged-rope-hemp'),('rope-bamboo','chandler-oiled-amber-bamboo'),('rope-red','chandler-worn-oxblood-timber'),('rope-tile','chandler-muted-aged-terracotta'),('rope-wall','chandler-warm-ocher-wall'),('rope-metal','chandler-blackened-metalwork'),('scale-bamboo','scale-tower-dried-lashed-bamboo'),('scale-lash','scale-tower-aged-woven-lash'),('scale-red','scale-tower-muted-red-roof'),('scale-teal','scale-tower-muted-teal-shade'),('scale-blue','scale-tower-painted-blue-metal'),('school-wall','school-aged-ivory-masonry'),('school-green','school-faded-seafoam-wainscot'),('school-desk','school-honey-worn-desk'),('school-board','school-old-green-chalkboard'),('school-red','school-aged-red-beam'),('school-paper','school-opaque-honey-paper'),('school-paving','school-warm-limestone-paving')]:sty(k,m,chamfered(.035))
for k,mat,geom in [('dom-jar-red','domestic-third-kitchen-terracotta-jar',rounded_pot()),('dom-jar-blue','domestic-third-kitchen-blue-green-jar',rounded_pot()),('dom-round-white','domestic-third-kitchen-aged-ivory',polygon_slab(24)),('dom-dark-rim','domestic-third-kitchen-slate-metal',annular_rim(24,.5,.38)),('dom-roof','domestic-third-kitchen-slate-metal',corrugated_rain()),('home-roof','roof-home-dark-aged-tin',corrugated_rain()),('home-round-stem','roof-home-tobacco-wood',rail_profile()),('rope-coil','chandler-aged-rope-hemp',annular_rim(36,.5,.32)),('rope-rod','chandler-blackened-metalwork',rail_profile()),('rope-post','chandler-oiled-amber-bamboo',rail_profile()),('scale-bamboo-rod','scale-tower-dried-lashed-bamboo',rail_profile()),('scale-lash-ring','scale-tower-aged-woven-lash',annular_rim(18,.5,.31)),('scale-roof','scale-tower-muted-red-roof',corrugated_rain()),('scale-sail','scale-tower-muted-teal-shade',panelcloth(24)),('scale-i','scale-tower-painted-blue-metal',i_beam()),('school-roof','school-aged-red-beam',corrugated_rain())]:sty(k,mat,geom)

def room_side(a,x,z0,z1,y0,y1,style,holes=(),depth=.30):
 b=[];solid_skin(b,z0,z1,y0,y1,-depth/2,depth/2,style,holes);local_to(a,b,(x,0,0),-90)
def neat_roof(a,x0,x1,z0,z1,y,style,trim):
 slab(a,trim,x0,x1,z0,z1,y,.15);gable_roof(a,x0-.23,x1+.23,z0-.26,z1+.26,y+.02,y+.82,style,trim)
 # Cap gables with a separate closed actual envelope; roof itself fully intact.
 for x in[x0+.01,x1-.01]:
  for i in range(8):
   z=z0+(z1-z0)*(i+.5)/8;h=.76*(1-abs((z-(z0+z1)/2)/((z1-z0)/2)));extV(a,trim,x,y+h/2,z,.22,h,(z1-z0)/8-.008)
def domestic_cabinet(a,l,r,z,y0=.07,y1=.88,side=1):
 d=.66;box(a,'dom-dark',l,r,y0,y0+.11,z-d,z+.04);box(a,'dom-wood',l,r,y0+.095,y1-.075,z-d,z+.025);box(a,'dom-ivory',l-.025,r+.025,y1-.075,y1,z-d-.06,z+.07)
 n=max(1,math.ceil((r-l)/.69))
 for i in range(n):
  u=l+(r-l)*(i+.5)/n;w=(r-l)/n;box(a,'dom-dark',u-w/2+.025,u+w/2-.025,y0+.14,y1-.115,z+.022,z+.06);box(a,'dom-wood',u-w/2+.055,u+w/2-.055,y0+.175,y1-.145,z+.061,z+.085);ext(a,'dom-metal',u,y1-.24,z+.099,min(.16,w*.38),.06,.045)
# Original source-neutral larger exterior art palette, real periodic maps.
MATS.update({
 'arrival-aged-vermilion-canvas':((.54,.18,.14),.94,0,'canvas'),
 'arrival-aged-teal-blue-canvas':((.21,.43,.42),.92,0,'canvas'),
 'arrival-weathered-gilt-embroidery':((.69,.51,.25),.90,.02,'woven-rush'),
 'arrival-washed-ivory-embroidery':((.71,.65,.53),.91,0,'woven-rush'),
 'arrival-dark-copper-batten':((.43,.28,.17),.80,.59,'age-steel'),
 'arrival-aged-red-painted-wood':((.45,.23,.18),.90,0,'age-wood'),
 'arrival-muted-pale-stone':((.59,.54,.43),.95,0,'age-limestone'),
 'flight-weathered-teal-steel':((.29,.43,.40),.77,.63,'age-steel'),
 'flight-old-oxblood-steel':((.45,.25,.18),.80,.66,'age-steel'),
 'flight-worn-gilt-brass-edge':((.59,.43,.24),.61,.60,'age-steel'),
 'flight-weathered-grit-stair':((.40,.38,.33),.92,0,'age-limestone'),
 'flight-old-timber-walk':((.50,.40,.27),.92,0,'age-wood'),
 'night-garden-aged-vermilion-timber':((.49,.20,.15),.84,.01,'age-wood'),
 'night-garden-pale-stone-floor':((.63,.59,.50),.91,0,'age-limestone'),
 'night-garden-glazed-jade-terra-cotta':((.21,.42,.32),.72,.02,'ceramic'),
 'night-garden-aged-brass-trim':((.68,.49,.25),.65,.65,'age-steel'),
 'night-garden-dark-roof-ceramic':((.39,.32,.25),.85,.02,'age-terracotta'),
 'night-garden-deep-leaf':((.23,.34,.22),.94,0,'moss'),
 'night-garden-bright-young-leaf':((.35,.43,.27),.94,0,'moss'),
 'night-garden-lacquered-tree-stem':((.39,.29,.21),.89,0,'age-wood'),
 'connector-aged-ivory-tile':((.69,.66,.55),.76,.015,'ceramic'),
 'connector-pale-weathered-stone':((.58,.55,.46),.92,0,'age-limestone'),
 'connector-deep-glazed-jade':((.23,.39,.33),.70,.015,'ceramic'),
 'connector-dark-stained-mineral':((.38,.37,.32),.97,0,'age-limestone'),
 'connector-aged-chrome-painted-bar':((.49,.48,.42),.71,.69,'age-steel'),
 'connector-aged-red-painted-timber':((.44,.24,.19),.9,0,'age-wood')})
for k,m in [('flag-red','arrival-aged-vermilion-canvas'),('flag-teal','arrival-aged-teal-blue-canvas'),('flag-gold','arrival-weathered-gilt-embroidery'),('flag-white','arrival-washed-ivory-embroidery'),('flag-copper','arrival-dark-copper-batten'),('flag-timber','arrival-aged-red-painted-wood'),('flag-pale','arrival-muted-pale-stone'),('fold-steel','flight-weathered-teal-steel'),('fold-red','flight-old-oxblood-steel'),('fold-gold','flight-worn-gilt-brass-edge'),('fold-stair','flight-weathered-grit-stair'),('fold-board','flight-old-timber-walk'),('garden-red','night-garden-aged-vermilion-timber'),('garden-floor','night-garden-pale-stone-floor'),('garden-jade','night-garden-glazed-jade-terra-cotta'),('garden-gold','night-garden-aged-brass-trim'),('garden-roof-base','night-garden-dark-roof-ceramic'),('garden-deep','night-garden-deep-leaf'),('garden-light','night-garden-bright-young-leaf'),('garden-tree','night-garden-lacquered-tree-stem'),('ward-ivory','connector-aged-ivory-tile'),('ward-pale','connector-pale-weathered-stone'),('ward-jade','connector-deep-glazed-jade'),('ward-dark','connector-dark-stained-mineral'),('ward-chrome','connector-aged-chrome-painted-bar'),('ward-red','connector-aged-red-painted-timber')]:sty(k,m,chamfered(.035))
def polyface(pts):m=Mesh();m.prism(pts,'z');return m
# Exact original independently designed abstract decorative graphic motifs; no
# source images/lettering/animal artwork, no external texture references.
sty('flag-chevron-gold','arrival-weathered-gilt-embroidery',polyface([(-.50,.12),(-.13,.36),(.0,.17),(.13,.36),(.50,.12),(.14,-.18),(0,-.08),(-.14,-.18)]))
sty('flag-chevron-ivory','arrival-washed-ivory-embroidery',polyface([(-.50,.12),(-.13,.36),(.0,.17),(.13,.36),(.50,.12),(.14,-.18),(0,-.08),(-.14,-.18)]))
sty('flag-disc-gold','arrival-weathered-gilt-embroidery',polygon_slab(24));sty('flag-disc-ivory','arrival-washed-ivory-embroidery',polygon_slab(24))
for k,m,g in [('flag-copper-rod','arrival-dark-copper-batten',rail_profile()),('flag-pole','arrival-aged-red-painted-wood',tapered_moulded_post()),('flag-roof','arrival-dark-copper-batten',corrugated_rain()),('fold-i','flight-weathered-teal-steel',i_beam()),('fold-red-i','flight-old-oxblood-steel',i_beam()),('fold-roof','flight-old-oxblood-steel',corrugated_rain()),('garden-column','night-garden-aged-vermilion-timber',tapered_moulded_post()),('garden-pot','night-garden-glazed-jade-terra-cotta',rounded_pot()),('garden-tree-rod','night-garden-lacquered-tree-stem',rail_profile()),('garden-rod','night-garden-aged-brass-trim',rail_profile()),('garden-roof','night-garden-dark-roof-ceramic',corrugated_rain()),('garden-disc','night-garden-glazed-jade-terra-cotta',polygon_slab(24)),('ward-column','connector-pale-weathered-stone',tapered_wall()),('ward-arch','connector-pale-weathered-stone',arch_ring()),('ward-arch-left','connector-pale-weathered-stone',arch_spandrel2(-1)),('ward-arch-right','connector-pale-weathered-stone',arch_spandrel2(1)),('ward-rod','connector-aged-chrome-painted-bar',rail_profile()),('ward-roof','connector-aged-red-painted-timber',corrugated_rain())]:sty(k,m,g)
def leafy_cluster():
 # Independently sculpted broad compact evergreen layered canopy volume.
 m=Mesh();m.tube_profile([(-.5,.16),(-.43,.29),(-.25,.43),(-.06,.49),(.18,.48),(.34,.38),(.46,.22),(.5,.10)],16);return m
sty('garden-cluster-deep','night-garden-deep-leaf',leafy_cluster());sty('garden-cluster-light','night-garden-bright-young-leaf',leafy_cluster())

def paired_banner_mast_and_arrival():
 a=[];y=.065;physical_terrace(a,-10.85,10.85,-7.3,7.3,y,'flag-pale',True)
 # Full paired tall decorated arrival gate architecture: real stone bearing
 # bases, large fixed mast towers, protective shade roof, independent art.
 for side in[-1,1]:
  x=side*6.71;z=-1.05;extV(a,'age-damp',x,.25,z,2.20,.37,2.06);extV(a,'flag-pale',x,.60,z,1.63,.36,1.53)
  for u in[-.55,.55]:post(a,'flag-pole',x+u,z,.76,11.22,.28)
  for z1 in[z-.65,z+.65]:box(a,'flag-copper',x-.79,x+.79,.78,1.15,z1-.08,z1+.08)
  for yy in[1.12,3.28,5.44,7.62,9.80,10.90]:box(a,'flag-copper',x-.72,x+.72,yy-.12,yy+.14,z-.23,z+.23)
  for xx in[x-.55,x+.55]:
   bar(a,'flag-copper-rod',[xx,1.0,z],[x,4.26,z+.65],.073);bar(a,'flag-copper-rod',[xx,1.0,z],[x,4.26,z-.65],.073)
  for zz in[z-.35,z+.35]:
   # Paired independent large opposing banners of different colors. Each has
   # actual folded decorative lower hem, rigid display caught in the mast.
   F='flag-red' if side<0 else 'flag-teal';G='flag-gold' if side<0 else 'flag-white';W=4.86;H=6.32;Y=7.04
   box(a,F,x-W/2,x+W/2,Y-H/2,Y+H/2,zz-.074,zz+.074)
   for q in[-1,1]:
    box(a,G,x-W/2+.09,x+W/2-.09,Y+q*(H/2-.24)-.08,Y+q*(H/2-.24)+.08,zz-.077,zz+.077)
    box(a,G,x+q*(W/2-.22)-.07,x+q*(W/2-.22)+.07,Y-H/2+.10,Y+H/2-.10,zz-.075,zz+.075)
   for i in range(3):
    yy=Y+1.31-i*1.27;key='flag-chevron-gold' if side<0 else 'flag-chevron-ivory'
    extV(a,key,x,yy,zz+(.077 if zz>z else -.077),3.24,.75,.065)
   # Independently repeated sun medallion and hand-stitched vertical hems.
   for j in[-1,1]:
    k='flag-disc-gold' if side<0 else 'flag-disc-ivory';v=box_matrix([-.41,-.065,-.41],[.41,.065,.41],'y');R=np.eye(4);ang=math.pi/2;R[:3,:3]=[[1,0,0],[0,math.cos(ang),-math.sin(ang)],[0,math.sin(ang),math.cos(ang)]];R[:3,3]=[x+j*1.25,5.10,zz+(.085 if zz>z else -.085)];a.append((k,R@v))
   for u in[-W/2,-W/2+.71,W/2-.71,W/2]:bar(a,'flag-copper-rod',[x+u,Y-H/2-.16,zz],[x+u,Y+H/2+.09,zz],.032)
   for yy in[Y+H/2+.05,Y-H/2-.09]:bar(a,'flag-copper-rod',[x-W/2-.16,yy,zz],[x+W/2+.16,yy,zz],.072)
   # actual ties contact mast horizontal bars, no detached textile.
   for xx in[x-.56,x+.56]:bar(a,'flag-copper-rod',[xx,10.22,zz],[xx,10.22,z],.037);bar(a,'flag-copper-rod',[xx,4.08,zz],[xx,4.08,z],.037)
  extV(a,'flag-copper',x,11.32,z,1.22,.22,1.05);extV(a,'garden-disc',x,11.61,z,.66,.38,.66)
 # Central public entry roof canopy separated from banner plane, with real
 # support posts and dressed threshold above clear broad axial lane.
 for x in[-2.64,2.64]:
  for z in[-5.73,4.77]:extV(a,'flag-pale',x,.23,z,.69,.34,.69);post(a,'flag-timber',x,z,.37,4.57,.33)
  box(a,'flag-timber',x-.17,x+.17,4.24,4.6,-5.89,4.95)
 for z in[-5.73,4.77]:box(a,'flag-timber',-2.83,2.83,4.28,4.62,z-.18,z+.18)
 for z in[-3.4,.0,2.98]:box(a,'flag-timber',-2.75,2.75,4.28,4.61,z-.11,z+.11)
 gable_roof(a,-2.96,2.96,-5.94,5.00,4.64,5.61,'flag-roof','flag-timber')
 for x in[-2.64,2.64]:
  for z in[-5.73,4.77]:bar(a,'flag-copper-rod',[x,3.53,z],[x-.61*np.sign(x),4.49,z],.10)
 # connected tall mast grounds and lower ceramic posts framing arrival.
 for x in[-10.57,10.57]:railing(a,[x,y,-7.05],[x,y,7.05],1.04,1.5,'green-rail','bronze-rail')
 for i,x in enumerate([-7.91,-5.54,5.54,7.91]):
  extV(a,'flag-pale',x,.14,4.30,.53,.17,.54);post(a,'flag-timber',x,4.30,.22,2.34,.21);extV(a,'dine-lantern',x,2.47,4.30,.38,.40,.38)
 return a

FOLD_SX=[(-4.24,-.47),(.47,4.24)];FOLD_Z=[-3.8,3.8];FOLD_DY=2.48;FOLD_N=12;FOLD_BASE=.065

def six_flight_exterior_fold_tower():
 a=[];y=FOLD_BASE;physical_terrace(a,-5.68,5.68,-6.35,6.35,y,'age-lime',True);H=y+6*FOLD_DY
 # Tall exposed steel four-corner stair tower with actual independent folded
 # flight geometry and continuous landing solids, no game route claim.
 for x in[-4.81,4.81]:
  for z in[-5.38,5.38]:extV(a,'age-coping',x,.28,z,.83,.45,.83);post(a,'fold-i',x,z,.50,H+2.74,.43)
 for n in range(6):
  l,r=FOLD_SX[n%2];z0,z1=FOLD_Z if n%2==0 else FOLD_Z[::-1];Y=y+n*FOLD_DY;Z=Y+FOLD_DY
  # Actual runs sit in alternating x lanes; step tread/side supports from
  # floor to landing, broad opening maintained between the lanes.
  segmented_stairs(a,l,r,z0,z1,Y,Z,FOLD_N,'fold-stair','green-rail')
  for x in[l-.07,r+.07]:bar(a,'fold-red-i',[x,Y-.20,z0],[x,Z-.19,z1],.16)
  for j in[1,5,9]:
   t=(j+.5)/FOLD_N;z=z0+(z1-z0)*t;yy=Y+(j+1)*FOLD_DY/FOLD_N-.22;box(a,'fold-steel',l-.07,r+.07,yy-.13,yy+.07,z-.15,z+.15)
  q0,q1=sorted((z1,5.53 if z1>0 else -5.53));slab(a,'fold-steel',-4.83,4.83,q0,q1,Z,.23);deck_planks(a,-4.83,4.83,q0,q1,Z+.04,'fold-board',.49,.05)
  for x in[-4.81,4.81]:box(a,'fold-steel',x-.23,x+.23,Z-.38,Z-.19,q0,q1)
  for z in[q0,q1]:box(a,'fold-steel',-4.93,4.93,Z-.38,Z-.19,z-.10,z+.10)
  ze=5.42 if z1>0 else -5.42;railing(a,[-4.78,Z+.04,ze],[4.78,Z+.04,ze],1.04,1.3,'green-rail','bronze-rail')
  for x in[-4.78,4.78]:railing(a,[x,Z+.04,q0],[x,Z+.04,q1],1.04,1.2,'green-rail','bronze-rail')
  # Major long external bracing on outside of both flights and rear edges;
  # actual flight clearance unaffected because braces beyond x side bounds.
  for x in[-4.81,4.81]:
   for z in[-5.38,5.38]:post(a,'fold-steel',x,z,Y,Z,.31)
   bar(a,'fold-i',[x,Y+.14,-5.38],[x,Z-.22,5.38],.115)
  for z in[-5.38,5.38]:box(a,'fold-red',-4.94,4.94,Z-.28,Z+.02,z-.13,z+.13)
 # Broad fixed upper red bridge-head landing, elaborate canopy profile.
 slab(a,'fold-steel',-4.83,4.83,-5.53,5.53,H+.01,.22);deck_planks(a,-4.83,4.83,-5.53,5.53,H+.055,'fold-board',.49,.05)
 # Top access opening at last ascent north end; avoid blocking original
 # predeclared stair headroom by top floor only outside last flight x range.
 # Replace full top slab above stair lane with exact hole using separate
 # edge/landing decking; baseline n==5 flight ends at -3.8.
 a[-(math.ceil((4.83+4.83)/.49)+1):]=[]
 for l,r,q,t in[(-4.83,.30,-5.53,5.53),(.30,4.83,-5.53,-3.80),(.30,4.83,3.80,5.53)]:
  slab(a,'fold-steel',l,r,q,t,H+.01,.22);deck_planks(a,l,r,q,t,H+.055,'fold-board',.47,.05)
 for z in[-5.38,5.38]:box(a,'fold-red',-5.05,5.05,H+2.37,H+2.70,z-.16,z+.16)
 for x in[-4.81,4.81]:
  box(a,'fold-steel',x-.16,x+.16,H+2.40,H+2.72,-5.54,5.54)
  for z in[-5.38,5.38]:bar(a,'fold-red-i',[x,H+1.42,z],[x-.92*np.sign(x),H+2.60,z],.12)
 flat_canopy(a,-5.17,5.17,-5.87,5.87,H+2.77,'fold-roof','fold-red')
 for x in[-4.78,4.78]:
  for z in[-5.21,5.21]:bar(a,'flag-copper-rod',[x,H+2.37,z],[x,H+1.79,z],.032);extV(a,'dine-lantern',x,H+1.49,z,.38,.58,.38)
 return a

def planted_pot(a,x,z,y=.065,seed=0,S=1.0):
 # Fully independent stylized layered pines in weathered ceramic planters.
 extV(a,'garden-pot',x,y+.39*S,z,1.25*S,.78*S,1.23*S)
 extV(a,'garden-disc',x,y+.74*S,z,.87*S,.08*S,.87*S)
 h=2.45*S;t=x+.16*S*(-1 if seed%2 else 1)
 bar(a,'garden-tree-rod',[x,y+.73*S,z],[t,y+h,z+.075*S],.115*S)
 for i,(dx,dz,yy,w,dep)in enumerate([(-.48,.0,1.67,1.6,1.1),(.5,.17,1.94,1.62,1.32),(-.16,-.31,2.24,1.35,1.13),(.12,.10,2.53,1.34,1.03)]):
  u=t+dx*S;v=z+dz*S;Y=y+yy*S
  bar(a,'garden-tree-rod',[t,y+h*.59,z],[u,Y-.08*S,v],.065*S)
  extV(a,'garden-cluster-deep',u,Y,v,w*S,.69*S,dep*S)
  extV(a,'garden-cluster-light',u+.11*S,Y+.19*S,v-.08*S,w*.68*S,.48*S,dep*.68*S)

def night_garden_pavilion():
 a=[];y=.075;physical_terrace(a,-12.2,12.2,-10.3,10.3,y,'garden-floor',True)
 # Rich roof-scene ornamental terrace: full central pavilion and pavilion-like
 # layered hip canopy, generous independent planted edges, full original art.
 for x in[-11.90,11.90]:
  box(a,'garden-floor',x-.23,x+.23,y,.92,-10.0,10.0);box(a,'garden-jade',x-.28,x+.28,.82,1.02,-10.0,10.0)
  railing(a,[x,.98,-9.92],[x,.98,9.92],.49,1.38,'green-rail','bronze-rail')
 for z in[-9.97,9.97]:
  for l,r in[(-11.91,-2.01),(2.01,11.91)]:box(a,'garden-floor',l,r,y,.92,z-.22,z+.22);box(a,'garden-jade',l,r,.82,1.02,z-.28,z+.28);railing(a,[l,.98,z],[r,.98,z],.49,1.38,'green-rail','bronze-rail')
 # Two long ornamental raised planting lanes support static trees and garden
 # silhouettes, not source geometry/height or actual placed plants.
 for s in[-1,1]:
  x=s*9.03
  for z in[-7.34,-3.69,0,3.69,7.34]:
   extV(a,'garden-floor',x,.18,z,1.82,.21,1.84);planted_pot(a,x,z,.29,seed=int(abs(z)*10)+s,S=1.14)
 for x in[-5.32,5.32]:
  for z in[-7.64,7.64]:planted_pot(a,x,z,y,seed=3,S=.90)
 # Central broad octagonal garden pavilion, real raised open circulation.
 xl,xr=-5.12,5.12;zl,zr=-3.92,3.92;Y=.29;H=4.78
 physical_terrace(a,xl-.47,xr+.47,zl-.47,zr+.47,Y,'garden-floor',True)
 for sx in[-1,1]:
  for sz in[-1,1]:
   x=sx*4.27;z=sz*3.34;extV(a,'garden-floor',x,Y+.14,z,.88,.28,.83);post(a,'garden-column',x,z,Y+.26,H,.46);extV(a,'garden-gold',x,H-.22,z,.76,.47,.72)
 for x in[-4.27,4.27]:box(a,'garden-red',x-.23,x+.23,H-.45,H,-3.54,3.54);box(a,'garden-gold',x-.25,x+.25,H-.42,H-.31,-3.54,3.54)
 for z in[-3.34,3.34]:box(a,'garden-red',-4.48,4.48,H-.45,H,z-.22,z+.22);box(a,'garden-gold',-4.48,4.48,H-.42,H-.31,z-.25,z+.25)
 # upper trellis bands, separate gold and lacquer cross sections.
 for z in[-3.34,3.34]:
  for x in np.linspace(-4.21,4.21,16):box(a,'garden-gold',x-.028,x+.028,H-.85,H-.42,z-.13,z+.13)
  box(a,'garden-red',-4.36,4.36,H-.87,H-.72,z-.15,z+.15)
 for x in[-4.27,4.27]:
  for z in np.linspace(-3.28,3.28,13):box(a,'garden-gold',x-.13,x+.13,H-.85,H-.42,z-.025,z+.025)
  box(a,'garden-red',x-.15,x+.15,H-.87,H-.72,-3.36,3.36)
 # Cross-bracing beams and generously deep layered dark ceramic roof.
 for z in[-3.34,0,3.34]:box(a,'garden-red',-4.41,4.41,H-.27,H+.08,z-.15,z+.15)
 for x in[-4.27,0,4.27]:box(a,'garden-red',x-.15,x+.15,H-.27,H+.08,-3.48,3.48)
 gable_roof(a,-5.10,5.10,-4.10,4.10,H+.10,H+1.10,'garden-roof','garden-red')
 gable_roof(a,-3.66,3.66,-2.12,2.12,H+.69,H+1.48,'garden-roof','garden-red')
 for z in[-4.07,4.07]:box(a,'garden-gold',-5.1,5.1,H+.01,H+.22,z-.14,z+.14)
 # One large formal independent ceremonial table and real six stools in
 # pavilion center, generous open walking lanes on either long side.
 extV(a,'dine-round-top',0,Y+.85,0,2.95,.16,2.95);extV(a,'dine-table-stem',0,Y+.44,0,.46,.89,.46);extV(a,'dine-round-top',0,Y+.065,0,1.45,.13,1.45);extV(a,'dine-round-jade',0,Y+.97,0,.87,.06,.85)
 for i in range(6):
  t=2*math.pi*i/6;u=1.82*math.cos(t);v=1.82*math.sin(t);extV(a,'garden-disc',u,Y+.51,v,.63,.15,.62);extV(a,'dine-table-stem',u,Y+.28,v,.20,.56,.20);extV(a,'garden-disc',u,Y+.05,v,.52,.1,.52)
 # Tall perimeter lantern cords: actual fixed roof posts support independent
 # strands, richly colored against evening sky, no motion/light sim.
 for side in[-1,1]:
  x=side*7.25
  for z in[-6.85,6.85]:extV(a,'garden-floor',x,.23,z,.57,.32,.57);post(a,'garden-red',x,z,.38,4.65,.23);extV(a,'garden-gold',x,4.75,z,.31,.20,.32)
  for z0,z1 in[(-6.85,0),(0,6.85)]:
   prev=None
   for j in range(7):
    t=j/6;z=z0+(z1-z0)*t;yy=4.54-.37*math.sin(math.pi*t);pt=[x,yy,z]
    if prev is not None:bar(a,'garden-rod',prev,pt,.027)
    prev=pt
    if j in[1,3,5]:bar(a,'garden-rod',pt,[x,yy-.23,z],.019);extV(a,'dine-lantern',x,yy-.46,z,.38,.47,.38);extV(a,'dine-lamp-cap',x,yy-.22,z,.25,.055,.25)
  # Cord midpoint is joined to pavilion corner and actual pole structure.
  bar(a,'garden-rod',[x,4.54,0],[side*4.27,H-.03,0],.028)
 return a

MATS.update({'trade-row-worn-ochre-masonry':((.62,.53,.41),.95,0,'age-limestone'),'trade-row-aged-lacquer-red':((.45,.21,.15),.9,0,'age-wood'),'trade-row-teal-window-timber':((.32,.46,.40),.88,0,'age-wood'),'trade-row-muted-creamy-tile':((.66,.59,.45),.82,.02,'ceramic'),'trade-row-oxidized-iron':((.35,.32,.28),.79,.68,'age-steel'),'trade-row-dark-aged-board':((.37,.28,.19),.92,0,'age-wood'),'trade-row-warm-patina-brass':((.64,.46,.24),.69,.61,'age-steel'),'trade-row-muted-purple-dye-cloth':((.36,.27,.34),.93,0,'canvas'),'trade-row-gold-brown-incense':((.57,.39,.23),.94,0,'age-wood'),'trade-row-ivory-paper':((.76,.70,.56),.91,0,'paper')})
for k,m in [('trade-wall','trade-row-worn-ochre-masonry'),('trade-red','trade-row-aged-lacquer-red'),('trade-teal','trade-row-teal-window-timber'),('trade-tile','trade-row-muted-creamy-tile'),('trade-metal','trade-row-oxidized-iron'),('trade-board','trade-row-dark-aged-board'),('trade-gold','trade-row-warm-patina-brass'),('trade-purple','trade-row-muted-purple-dye-cloth'),('trade-incense','trade-row-gold-brown-incense'),('trade-paper','trade-row-ivory-paper')]:sty(k,m,chamfered(.035))
sty('trade-roof','trade-row-oxidized-iron',corrugated_rain());sty('trade-post','trade-row-aged-lacquer-red',tapered_moulded_post());sty('trade-stick','trade-row-gold-brown-incense',rail_profile())
TRADE_CX=[-9.48,-3.16,3.16,9.48]
def four_occupied_workshop_frontages():
 a=[];y=.055;physical_terrace(a,-13.52,13.52,-5.78,8.02,y,'age-lime',True)
 for i,x in enumerate(TRADE_CX):
  l,r=x-3.15,x+3.15;z0,z1=-4.96,3.90;Y=4.37;H=[8.56,9.17,8.73,9.35][i];M=['trade-red','trade-teal','trade-purple','trade-board'][i]
  # Complete connected masonry bays and intentionally distinct coloured shop
  # identities. Rear wall, actual tall three-metre front opening, upper
  # occupied room with separate framed recesses. Generic dimensions only.
  for xx in[l,r]:room_side(a,xx,z0,z1,y,H,'trade-wall',(),.26)
  age_wall(a,l,r,y,H,z0,'trade-wall',[(x-1.65,x+1.65,Y+1.0,Y+3.0)],.33);aged_window(a,x-1.65,x+1.65,Y+1.,Y+3.,z0+.19,M,'trade-paper')
  age_wall(a,l,r,y,Y,z1,'trade-wall',[(x-1.65,x+1.65,y,3.22)],.35);open_jamb(a,x-1.65,x+1.65,y,3.22,z1,M,.49)
  for xx in[l+.12,r-.12]:
   post(a,'trade-post',xx,z1,y,3.89,.27);extV(a,'age-coping',xx,.15,z1,.40,.22,.41)
  for ll,rr in[(l+.10,x-1.67),(x+1.67,r-.10)]:
   box(a,'trade-tile',ll,rr,y,1.22,z1+.14,z1+.21);box(a,M,ll,rr,1.14,1.28,z1+.15,z1+.25)
  box(a,M,l,r,3.53,3.96,z1+.08,z1+.30)
  box(a,'trade-gold',l+.37,r-.37,3.58,3.87,z1+.30,z1+.335)
  # Individual abstract geometric ornamental panels, no text/source graphic.
  for j in range(7):
   xx=l+.50+j*.89;ext(a,M,xx,3.71,z1+.35,.46,.19,.055);ext(a,'trade-paper',xx,3.71,z1+.385,.17,.076,.037)
  slab(a,'trade-board',l,r,z0,z1,Y,.25);floor_grid(a,l+.03,r-.03,z0+.01,z1-.01,Y+.02,'trade-tile',1.1,1.1)
  cuts=[(x-2.37,x-.25,Y+.91,Y+3.04),(x+.25,x+2.37,Y+.91,Y+3.04)]
  age_wall(a,l,r,Y,H,z1,'trade-wall',cuts,.35)
  for ll,rr,b,t in cuts:framed_window(a,ll,rr,b,t,z1+.19,'trade-paper',M,'age-coping',3,.28,False,False)
  for xx in[l+.17,x,r-.17]:post(a,M,xx,z1+.21,Y,H,.24)
  box(a,'trade-tile',l,r,Y,Y+.46,z1+.14,z1+.24);box(a,'trade-gold',l,r,Y+.40,Y+.49,z1+.17,z1+.29)
  for yy in[H-.52,H-.19]:box(a,M,l-.02,r+.02,yy-.08,yy+.08,z1-.02,z1+.23)
  # Actual open shallow upper room terrace, parapet and tiny facade shadows
  # integrated whole-building architecture not separately counted assets.
  slab(a,'trade-board',l+.26,r-.26,z1-.08,z1+.83,Y+.03,.18)
  for xx in[l+.27,r-.27]:railing(a,[xx,Y+.04,z1],[xx,Y+.04,z1+.76],.89,.70,'green-rail','bronze-rail')
  railing(a,[l+.28,Y+.04,z1+.77],[r-.28,Y+.04,z1+.77],.92,1.13,'green-rail','bronze-rail')
  for xx in[l+.70,r-.70]:bar(a,'trade-stick',[xx,Y-.13,z1+.76],[xx,Y-.65,z1-.02],.075)
  gable_roof(a,l-.07,r+.07,z0-.26,z1+.27,H,H+.75,'trade-roof',M)
  slab(a,M,l,r,z0,z1,H-.03,.19)
  # True extensive ground shop depth and workbench, distinctive material
  # roles by bay: gold leaf workshop, incense rows, paper frame racks, timber
  # coffin-maker architectural workshop. All static, no copied art.
  for xx in[l+.30,r-.30]:post(a,'trade-post',xx,z0+.62,y,Y-.09,.21)
  box(a,M,l+.19,r-.19,Y-.27,Y-.03,z0+.50,z0+.73)
  if i==0:
   for xx in[x-1.82,x+1.82]:
    box(a,'trade-board',xx-.83,xx+.83,y,.76,-2.82,-.71);box(a,'trade-gold',xx-.89,xx+.89,.75,.87,-2.87,-.65)
    for z in[-2.58,-1.91,-1.23]:ext(a,'trade-paper',xx,.91,z,.55,.08,.36)
   for yy in[1.22,2.17,3.13]:
    box(a,'trade-board',l+.25,r-.25,yy-.08,yy,z0+.05,z0+.49)
    for xx in np.linspace(l+.63,r-.63,6):box(a,'trade-gold',xx-.24,xx+.24,yy,yy+.55,z0+.08,z0+.20)
  elif i==1:
   for xx in[x-1.93,x+1.93]:
    for z in[-3.53,-1.58]:
     box(a,'trade-board',xx-.71,xx+.71,y,.23,z-.58,z+.58)
     for dx in[-.63,.63]:post(a,'trade-red',xx+dx,z,.22,3.52,.13)
     for yy in[1.18,2.21,3.45]:
      box(a,'trade-board',xx-.73,xx+.73,yy-.075,yy,z-.58,z+.58)
      for k in range(8):
       u=xx-.58+k*.16;bar(a,'trade-stick',[u,yy+.02,z-.39],[u,yy+.71,z+.32],.031)
   box(a,'trade-tile',l+.40,r-.40,y,.19,z0+.12,z0+.63)
  elif i==2:
   for xx in[x-1.87,x+1.87]:
    for z in[-3.21,-1.22]:
     for dx in[-.82,.82]:post(a,'trade-red',xx+dx,z,y,3.39,.14)
     for yy in[.34,1.59,2.92,3.35]:box(a,'trade-board',xx-.88,xx+.88,yy-.065,yy+.025,z-.15,z+.15)
     for j in range(4):
      u=xx-.62+j*.39;box(a,'trade-paper',u-.13,u+.13,.38,1.52,z-.06,z+.06);box(a,'trade-purple' if j%2 else 'trade-paper',u-.13,u+.13,1.63,2.89,z-.062,z+.062)
  else:
   # Large solid handcrafted timber boxes on genuine workshop trestles.
   for xx in[x-1.83,x+1.83]:
    for z in[-2.89,-.68]:
     for dz in[-.63,.63]:
      box(a,'trade-board',xx-.59,xx+.59,y,.67,z+dz-.09,z+dz+.09)
     box(a,'trade-board',xx-.66,xx+.66,.64,1.22,z-1.00,z+1.00);box(a,'trade-gold',xx-.67,xx+.67,1.14,1.25,z-1.02,z+1.02)
     box(a,'trade-board',xx-.69,xx+.69,1.24,1.43,z-1.04,z+1.04)
   for xx in[l+.46,r-.46]:post(a,'trade-red',xx,z0+.46,y,Y-.24,.19)
 # Long continuous real canopy over all four ground entries, red-brown steel
 # shadow separation from tall upper facades; actual center door paths clear.
 for x in[-12.66,-6.32,0,6.32,12.66]:
  extV(a,'age-coping',x,.22,6.45,.45,.33,.47);post(a,'trade-post',x,6.45,.37,3.38,.23)
  box(a,'trade-red',x-.12,x+.12,3.17,3.43,3.75,6.58)
 box(a,'trade-red',-12.78,12.78,3.18,3.42,6.33,6.57)
 flat_canopy(a,-12.88,12.88,3.78,6.73,3.46,'trade-roof','trade-red')
 box(a,'trade-red',-12.78,12.78,3.17,3.41,5.70,5.91)
 for x in TRADE_CX:
  for dx in[-2.25,2.25]:bar(a,'trade-stick',[x+dx,3.28,5.80],[x+dx,3.02,5.80],.026);extV(a,'dine-lantern',x+dx,2.67,5.80,.36,.66,.37)
 return a

MODELS=[
 ('paired-monumental-banner-masts-and-covered-arrival-platform','Original independent static paired monumental banner-mast architectural arrival and covered passage. Independent abstract geometric decorative art, no copied graphic, motion system, source fit or game installation.',paired_banner_mast_and_arrival),
 ('six-flight-folded-exterior-stair-tower-and-covered-bridgehead','Original independent tall six-flight folded exterior stair tower and upper covered bridgehead, steel/stone/board weathered architecture with true open local stair and landing guards. No real-world engineering, source collision or gameplay claim.',six_flight_exterior_fold_tower),
 ('formal-planted-rooftop-lantern-garden-and-pavilion','Original independent large rooftop ornamental garden and furnished sheltered pavilion, stationary lantern cords and independently sculpted stylized planted pines in ceramic pots; no source placement or gameplay.',night_garden_pavilion),
 ('four-occupied-craft-workshop-frontages-and-covered-upper-homes','Original independent massive contiguous craft workshop and upper occupied room frontage bank, four differentiated workshop identities and genuinely open individual ground approaches. No source fit or gameplay.',four_occupied_workshop_frontages)]
GUARDS={
 'paired-monumental-banner-masts-and-covered-arrival-platform':[guard('actual-open-central-covered-arrival-axis',[-1.86,.125,-7.13],[1.86,3.82,7.13])],
 'six-flight-folded-exterior-stair-tower-and-covered-bridgehead':sum([flight_guards('folded-flight-%02d'%n,*FOLD_SX[n%2],*(FOLD_Z if n%2==0 else FOLD_Z[::-1]),FOLD_BASE+n*FOLD_DY,FOLD_BASE+(n+1)*FOLD_DY,FOLD_N,1.88) for n in range(6)],[]),
 'formal-planted-rooftop-lantern-garden-and-pavilion':[guard('central-garden-south-approach',[-1.65,.135,4.56],[1.65,3.18,10.11]),guard('central-garden-north-approach',[-1.65,.135,-10.11],[1.65,3.18,-4.56]),guard('open-pavilion-east-side-aisle',[2.55,.355,-2.75],[3.68,3.56,2.75]),guard('open-pavilion-west-side-aisle',[-3.68,.355,-2.75],[-2.55,3.56,2.75])],
 'four-occupied-craft-workshop-frontages-and-covered-upper-homes':[guard('long-clear-ground-frontage-gallery',[-12.13,.12,4.25],[12.13,2.18,5.36])]+[guard('actual-individual-workshop-door-clear-'+str(i+1),[x-1.43,.12,2.37],[x+1.43,2.72,4.24])for i,x in enumerate(TRADE_CX)]}
if __name__=='__main__':
 results=[]
 for name,desc,ctor in MODELS:
  r=glb(name,desc,ctor());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Four independent large source-neutral exterior architectural landmark, folded stair tower, garden pavilion, and craft frontage systems. Original geometry/materials/dimensions only; no source identifiers, source assets, source fit, installation, moving mechanisms, real-world engineering or safety claim.','modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n')
 (O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
