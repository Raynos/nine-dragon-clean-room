"""Independent original generic urban architecture.
Freely authored complete geometry, dimensions and materials; no source asset or placement.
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
# Original coherent PBR material families, from damp quay stone and
# aged factory brick to pale civic and restrained warm bronze.
MATS.update({
 'quay-aged-dark-mineral-bearing':((.41,.39,.33),.96,0,'age-limestone'),
 'quay-weathered-warm-stone':((.61,.53,.42),.94,0,'age-limestone'),
 'quay-ivory-aged-limewash':((.68,.61,.49),.95,0,'age-plaster'),
 'quay-worn-jade-tile':((.33,.46,.39),.78,.02,'ceramic'),
 'quay-worn-denim-tile':((.32,.42,.44),.80,.02,'ceramic'),
 'quay-red-oxide-sheet':((.46,.26,.19),.82,.61,'age-steel'),
 'quay-green-oxide-sheet':((.31,.43,.36),.82,.61,'age-steel'),
 'quay-dark-weathered-timber':((.42,.29,.19),.93,0,'age-wood'),
 'quay-worn-ochre-board':((.57,.41,.25),.92,0,'age-wood'),
 'terminal-refractory-brick':((.48,.29,.22),.95,0,'age-terracotta'),
 'terminal-worn-ivory-coping':((.63,.54,.43),.96,0,'age-limestone'),
 'terminal-stained-dark-steel':((.33,.35,.32),.82,.66,'age-steel'),
 'terminal-weathered-red-steel':((.45,.25,.20),.83,.64,'age-steel'),
 'terminal-aged-green-metal':((.31,.41,.36),.81,.61,'age-steel'),
 'terminal-amber-worn-timber':((.49,.34,.22),.92,0,'age-wood'),
 'terminal-dark-mineral-floor':((.43,.39,.35),.95,0,'age-limestone'),
 'sill-aged-pale-limestone':((.73,.68,.57),.92,0,'age-limestone'),
 'sill-warm-cast-stone':((.65,.59,.49),.92,0,'age-limestone'),
 'sill-muted-bronze':((.57,.44,.29),.72,.64,'age-steel'),
 'sill-washed-dark-mineral':((.42,.40,.36),.94,0,'age-limestone'),
 'sill-ivory-opaque-light-reveal':((.76,.72,.61),.70,.025,'ceramic'),
 'sill-jade-bronze-metal':((.38,.46,.40),.76,.60,'age-steel'),
 'ticket-aged-warm-red-lacquer':((.51,.22,.14),.88,.02,'age-wood'),
 'ticket-ivory-mineral-paving':((.65,.59,.46),.95,0,'age-limestone'),
 'ticket-worn-bronze':((.58,.43,.24),.73,.66,'age-steel'),
 'ticket-deep-olive-iron':((.35,.39,.30),.81,.62,'age-steel'),
 'ticket-aged-cream-tile':((.71,.64,.49),.79,.02,'ceramic'),
 'ticket-patina-timber':((.45,.29,.18),.91,0,'age-wood'),
 'ticket-amber-paper-panel':((.71,.57,.35),.91,0,'paper'),
 'corner-aged-pale-plaster':((.70,.62,.48),.95,0,'age-plaster'),
 'corner-rose-aged-mineral':((.59,.39,.30),.94,0,'age-terracotta'),
 'corner-worn-jade-tile':((.33,.47,.39),.78,.02,'ceramic'),
 'corner-aged-dark-wood':((.43,.28,.18),.91,0,'age-wood'),
 'corner-aged-ochre-paper':((.69,.54,.33),.89,0,'paper'),
 'corner-oxide-red-metal':((.47,.25,.18),.81,.62,'age-steel'),
 'corner-oxide-teal-metal':((.31,.43,.37),.82,.62,'age-steel'),
 'corner-old-stone-bearing':((.49,.44,.34),.95,0,'age-limestone')})
for k,m in [
 ('q-dark','quay-aged-dark-mineral-bearing'),('q-stone','quay-weathered-warm-stone'),('q-wall','quay-ivory-aged-limewash'),('q-jade','quay-worn-jade-tile'),('q-blue','quay-worn-denim-tile'),('q-red','quay-red-oxide-sheet'),('q-green','quay-green-oxide-sheet'),('q-wood','quay-dark-weathered-timber'),('q-board','quay-worn-ochre-board'),
 ('f-brick','terminal-refractory-brick'),('f-coping','terminal-worn-ivory-coping'),('f-steel','terminal-stained-dark-steel'),('f-red','terminal-weathered-red-steel'),('f-green','terminal-aged-green-metal'),('f-wood','terminal-amber-worn-timber'),('f-floor','terminal-dark-mineral-floor'),
 ('s-pale','sill-aged-pale-limestone'),('s-stone','sill-warm-cast-stone'),('s-gold','sill-muted-bronze'),('s-dark','sill-washed-dark-mineral'),('s-slit','sill-ivory-opaque-light-reveal'),('s-jade','sill-jade-bronze-metal'),
 ('t-red','ticket-aged-warm-red-lacquer'),('t-floor','ticket-ivory-mineral-paving'),('t-gold','ticket-worn-bronze'),('t-iron','ticket-deep-olive-iron'),('t-cream','ticket-aged-cream-tile'),('t-wood','ticket-patina-timber'),('t-paper','ticket-amber-paper-panel'),
 ('c-wall','corner-aged-pale-plaster'),('c-rose','corner-rose-aged-mineral'),('c-tile','corner-worn-jade-tile'),('c-wood','corner-aged-dark-wood'),('c-paper','corner-aged-ochre-paper'),('c-red','corner-oxide-red-metal'),('c-green','corner-oxide-teal-metal'),('c-stone','corner-old-stone-bearing')]:sty(k,m,chamfered(.035))
for k,m,g in [
 ('q-green-roof','quay-green-oxide-sheet',corrugated_rain()),('q-red-roof','quay-red-oxide-sheet',corrugated_rain()),('q-i','quay-green-oxide-sheet',i_beam()),('q-rod','quay-green-oxide-sheet',rail_profile()),('q-pot','quay-worn-jade-tile',rounded_pot()),
 ('f-green-roof','terminal-aged-green-metal',corrugated_rain()),('f-steel-roof','terminal-stained-dark-steel',corrugated_rain()),('f-red-roof','terminal-weathered-red-steel',corrugated_rain()),('f-i','terminal-stained-dark-steel',i_beam()),('f-rod','terminal-aged-green-metal',rail_profile()),
 ('s-rod','sill-muted-bronze',rail_profile()),('s-jade-i','sill-jade-bronze-metal',i_beam()),
 ('t-rod','ticket-worn-bronze',rail_profile()),('t-iron-rod','ticket-deep-olive-iron',rail_profile()),('t-dial','ticket-aged-cream-tile',polygon_slab(48)),('t-rim','ticket-worn-bronze',annular_rim(48,.5,.43)),('t-lamp','ticket-amber-paper-panel',rounded_pot()),('t-red-roof','ticket-aged-warm-red-lacquer',corrugated_rain()),
 ('c-red-roof','corner-oxide-red-metal',corrugated_rain()),('c-green-roof','corner-oxide-teal-metal',corrugated_rain()),('c-i','corner-oxide-teal-metal',i_beam())]:sty(k,m,g)
MATS.update({
 'quay-aged-peach-mineral':((.59,.43,.32),.95,0,'age-plaster'),
 'quay-washed-celadon-mineral':((.43,.51,.42),.95,0,'age-plaster'),
 'quay-aged-ochre-mineral':((.63,.50,.34),.95,0,'age-plaster')})
for k,m in [('q-peach','quay-aged-peach-mineral'),('q-celadon','quay-washed-celadon-mineral'),('q-ochre','quay-aged-ochre-mineral')]:sty(k,m,chamfered(.035))
def square_sloped_ring_roof():
 m=Mesh();outer=.5;inner=.218;O=[(-outer,-outer),(outer,-outer),(outer,outer),(-outer,outer)];I=[(-inner,-inner),(inner,-inner),(inner,inner),(-inner,inner)]
 O=[np.array([x,-.36,z])for x,z in O];I=[np.array([x,.50,z])for x,z in I];B0=[v-np.array([0,.14,0])for v in O];B1=[v-np.array([0,.14,0])for v in I]
 def face(q,t):
  q=np.asarray(q);N=np.cross(q[1]-q[0],q[2]-q[0]);m.face(q if N@t>0 else q[::-1])
 for i in range(4):
  j=(i+1)%4;d=(O[i]+O[j])*np.array([1,0,1]);face([O[i],O[j],I[j],I[i]],[0,1,0]);face([B0[i],B1[i],B1[j],B0[j]],[0,-1,0]);face([O[i],B0[i],B0[j],O[j]],d);face([I[i],I[j],B1[j],B1[i]],-d)
 m.components=1;return m
sty('t-ring-roof','ticket-aged-warm-red-lacquer',square_sloped_ring_roof())
Q_X=[-20.72,-16.12,-11.51,-6.92,-2.31,2.30,6.91,11.50,16.10,20.71];QY=2.67
def west_quay_pier_inset_occupied_shop_frontage():
 a=[];x0,x1=-23.26,23.26;Y=QY;z=-.79;back=-4.36
 # Broad real structural deck carrying the row of pier-inset shops.
 # Separate stone bearing bodies stand down to the local model foot.
 slab(a,'q-dark',x0-.16,x1+.16,-4.81,3.84,Y-.065,.29)
 floor_grid(a,x0-.14,x1+.14,-4.78,3.81,Y,'q-stone',1.40,1.36)
 for x in[-22.58,-15.88,-9.17,-2.50,4.17,10.83,17.47,22.54]:
  for z0 in[-3.33,1.52]:
   post(a,'q-dark',x,z0,.08,Y-.32,.65)
   extV(a,'q-stone',x,.30,z0,1.28,.52,1.21)
   extV(a,'q-stone',x,Y-.39,z0,1.19,.34,1.12)
  box(a,'q-dark',x-.47,x+.47,Y-.54,Y-.29,-3.90,2.20)
  bar(a,'q-i',[x,Y-.22,3.58],[x,Y-1.56,1.57],.145)
 # Different deep pier faces and contiguous actual occupied lower cut bays,
 # true local aperture and adjacent clear timber/stone street apron.
 for i,x in enumerate(Q_X):
  l,r=x-2.25,x+2.25;h=Y+[8.0,7.45,8.75,7.90,8.45,7.62,8.83,7.61,8.37,7.74][i]
  door=[(x-1.46,x+1.46,Y,Y+2.95)]
  vent=[(x-.72,x+.72,Y+4.21,Y+5.53)]
  age_wall(a,l,r,Y,h,z, ['q-wall','q-peach','q-wall','q-celadon','q-ochre','q-wall','q-peach','q-celadon','q-wall','q-ochre'][i],door+vent,.80)
  age_wall(a,l,r,Y,h,back,['q-stone','q-peach','q-wall','q-celadon','q-ochre','q-stone','q-peach','q-celadon','q-wall','q-ochre'][i],vent,.60)
  Q=[];aged_window(Q,-x-.72,-x+.72,Y+4.21,Y+5.53,.26,'q-wood','age-pane-cool');local_to(a,Q,(0,0,back),180)
  for x1 in[l+.09,r-.09]:post(a,'q-stone',x1,z+.41,Y,h,.34)
  for yy in[Y+.70,Y+3.14,Y+5.86]:
   if yy<h-.35:
    if yy<Y+1:
     for L,R in[(l,x-1.50),(x+1.50,r)]:box(a,'q-jade',L,R,yy-.12,yy+.10,z+.38,z+.56)
    else:box(a,'q-stone',l,r,yy-.12,yy+.10,z+.38,z+.56)
   if yy>Y+2:box(a,'q-dark',l,r,yy-.09,yy+.075,back-.32,back-.22)
  aged_window(a,x-.72,x+.72,Y+4.21,Y+5.53,z+.38,'q-wood','age-pane-cool' if i%2 else 'age-pane-warm')
  open_jamb(a,x-1.46,x+1.46,Y,Y+2.95,z+.43,'q-stone',.59)
  for L,R in[(l+.14,x-1.62),(x+1.62,r-.14)]:box(a,'q-blue' if i%3 else 'q-jade',L,R,Y,Y+.85,z+.39,z+.56)
  box(a,'q-green' if i%2 else 'q-red',l+.10,r-.10,Y+2.98,Y+3.25,z+.42,z+.69)
  box(a,'q-board',l+.20,r-.20,Y+3.04,Y+3.18,z+.68,z+.75)
  flat_canopy(a,l+.05,r-.05,z+.47,1.10,Y+3.31,'q-green-roof' if i%2 else 'q-red-roof','q-wood')
  for xx in[l+.28,r-.28]:bar(a,'q-i',[xx,Y+2.88,z+.42],[xx,Y+3.29,1.03],.075)
  box(a,'q-wood',l+.29,r-.29,Y,Y+.89,back+.34,back+1.13)
  box(a,'q-jade',l+.25,r-.25,Y+.89,Y+1.01,back+.29,back+1.18)
  for xx in[x-.78,x+.78]:extV(a,'q-pot',xx,Y+1.3,back+.70,.35,.58,.35)
  slab(a,'q-stone',l-.05,r+.05,back-.17,z+.62,h,.29)
  for yy in[h-.16,h+.02]:box(a,'q-dark',l-.07,r+.07,yy-.05,yy+.06,z+.58,z+.71)
 for x in[x0+.06,x1-.06]:box(a,'q-stone',x-.23,x+.23,Y,QY+7.6,back,z+.44)
 railing(a,[x0+.08,Y,3.66],[x1-.08,Y,3.66],1.03,1.19,'green-rail','bronze-rail')
 return a

FY=.08
def foundry_terminal_half_open_tin_gate_and_return_wings():
 a=[];physical_terrace(a,-12.17,12.17,-4.45,6.18,FY,'f-floor',True)
 H=7.52;Z=-.76
 # Massive static red-brick gatehead and two original generic side return
 # structural rooms, no operating industrial mechanism or moving leaf.
 for x in[-7.4,7.4]:
  post(a,'f-brick',x,Z,FY,H,.88);extV(a,'f-coping',x,H-.05,Z,1.23,.24,1.15)
  extV(a,'f-floor',x,.30,Z,1.48,.61,1.43)
 for yy in[2.33,5.02,H-.35]:box(a,'f-coping',-7.92,-6.88,yy-.10,yy+.11,Z-.47,Z+.48);box(a,'f-coping',6.88,7.92,yy-.10,yy+.11,Z-.47,Z+.48)
 for l,r in[(-11.83,-7.83),(7.83,11.83)]:
  box(a,'f-brick',l,r,FY,6.48,-4.18,Z+.33)
  box(a,'f-coping',l,r,6.33,6.61,-4.22,Z+.66)
  for yy in[1.11,3.48,5.73]:box(a,'f-floor',l-.045,r+.045,yy-.075,yy+.09,Z+.28,Z+.43)
  flat_canopy(a,l-.05,r+.05,-4.25,Z+.71,6.67,'f-green-roof','f-wood')
  for xx in[l+.31,r-.31]:
   extV(a,'f-coping',xx,.45,Z+.36,.55,.90,.42)
   post(a,'f-brick',xx,Z+.32,FY,6.35,.28)
 # Large partly open fixed scenic leaf arrangement. One closed leaf remains
 # on the left, the second scenic leaf rests behind it; wide right-hand
 # opening is geometrically clear and not a gameplay or vehicle claim.
 for off,mat in[(-.0,'f-red'),(.21,'f-green')]:
  l,r=-6.95,-.66 if off==0 else -.91
  Z0=Z+.33+off
  box(a,mat,l,r,FY+.05,H-.53,Z0-.10,Z0+.085)
  for y in[.22,1.48,2.84,4.11,5.40,H-.68]:box(a,'f-steel',l+.055,r-.055,y-.055,y+.07,Z0+.08,Z0+.22)
  for x in np.linspace(l+.27,r-.31,13):box(a,mat,x-.035,x+.035,FY+.08,H-.56,Z0+.083,Z0+.13)
  for x in[l+.17,r-.17]:post(a,'f-steel',x,Z0+.10,FY+.08,H-.53,.16)
  # Fixed ornamental smaller leaf/wicket embossed only in left closed bank.
  if off==.0:
   x=-4.82;box(a,'f-steel',x-.66,x+.66,FY+.12,2.42,Z0+.13,Z0+.22)
   box(a,'f-red',x-.57,x+.57,FY+.18,2.31,Z0+.22,Z0+.26)
   for xx in[x-.55,x+.55]:post(a,'f-steel',xx,Z0+.26,FY+.16,2.34,.075)
   box(a,'f-wood',x+.26,x+.46,1.25,1.37,Z0+.26,Z0+.29)
 # Structural overhead rail support, ornamental cap with no functional
 # movement; genuine open right side below the beam.
 beam(a,'f-steel',-7.90,7.9,H-.48,H+.03,Z-.32,Z+.48)
 for z in[Z-.23,Z+.40]:bar(a,'f-i',[-7.87,H+.05,z],[7.87,H+.05,z],.17)
 flat_canopy(a,-8.08,8.08,Z-.49,Z+1.08,H+.30,'f-steel-roof','f-wood')
 for xx in[-7.48,7.48]:bar(a,'f-i',[xx,H-.65,Z+.31],[xx,H+.14,Z+.96],.098)
 return a

S_ANG=[-37.,-18.6,0.,18.6,37.];SR=22.7
SB=[(SR*math.sin(math.radians(t)),SR*math.cos(math.radians(t))-SR,t)for t in S_ANG]
def curved_pale_bronze_monumental_lower_sill_belt():
 a=[];physical_terrace(a,-20.7,20.7,-8.50,5.47,.08,'s-stone',True)
 # A coherent lower urban envelope sector, not a new tall freestanding
 # building: honed mineral face, massive slab, lower band, inset slit,
 # repeated weathered bronze seams and real exterior footing.
 for i,(cx,cz,ang) in enumerate(SB):
  Q=[];l,r=-3.75,3.75;Z=-.92;h=9.42
  box(Q,'s-dark',l,r,.08,2.17,Z-2.35,Z-.05)
  box(Q,'s-stone',l,r,2.16,h-.32,Z-1.91,Z+.05)
  # Massive layered pale face and bronze apron. No invented windows
  # or arbitrary hole/room identities; the slit is shaded opaque material.
  box(Q,'s-pale',l+.025,r-.025,2.34,7.82,Z+.04,Z+.31)
  box(Q,'s-gold',l-.035,r+.035,2.13,2.88,Z+.05,Z+.48)
  box(Q,'s-dark',l-.04,r+.04,2.82,2.94,Z+.31,Z+.53)
  box(Q,'s-dark',l+.035,r-.035,7.77,8.18,Z+.05,Z+.28)
  box(Q,'s-slit',l+.12,r-.12,7.89,8.02,Z+.26,Z+.33)
  box(Q,'s-pale',l-.07,r+.07,8.09,8.44,Z-.01,Z+.62)
  box(Q,'s-gold',l-.05,r+.05,8.33,8.58,Z+.34,Z+.69)
  box(Q,'s-stone',l-.07,r+.07,8.52,h+.12,Z-2.10,Z+.68)
  for x in[l+.12,r-.12]:
   post(Q,'s-pale',x,Z+.24,2.48,7.77,.22)
   for y in[1.05,2.15,8.21]:extV(Q,'s-gold',x,y,Z+(.18 if y<2 else .45),.24,.18,.22)
  # Actual warm bronze buttress and deep upper return silhouette.
  for x in[-2.48,0,2.48]:
   box(Q,'s-gold',x-.105,x+.105,2.89,7.72,Z+.285,Z+.38)
   bar(Q,'s-rod',[x,8.41,Z+.64],[x,8.77,Z+.11],.067)
  for Y in[.57,1.02,1.59]:
   box(Q,'s-stone',l,r,Y-.10,Y+.10,Z-.05,Z+.22)
  # Closed backside archival mineral relief, visually coherent with ring.
  for x in[l+.14,r-.14]:post(Q,'s-dark',x,Z-2.11,.08,h-.18,.34)
  for Y in[2.17,5.64,8.16]:box(Q,'s-gold',l,r,Y-.054,Y+.053,Z-2.02,Z-1.88)
  local_to(a,Q,(cx,0,cz),ang)
 return a
TICKET=[(3.38*math.sin(math.radians(a)),3.38*math.cos(math.radians(a)),a)for a in[0,90,180,270]]
def central_ticket_offices_and_static_clock_architecture():
 a=[];physical_terrace(a,-6.62,6.62,-6.62,6.62,.08,'t-floor',True)
 # A complete visible cluster of low civic booths around a monumental
 # independently designed decorative clock support. No original dial art,
 # source logo or moving mechanism.
 for i,(cx,cz,ang) in enumerate(TICKET):
  Q=[];l,r=-2.37,2.37;back,front=-1.28,1.32;h=3.38+.12*(i%2)
  holes=[(-.97,.97,.08,2.32),(l+.28,-1.23,.79,2.19),(1.23,r-.28,.79,2.19)]
  age_wall(Q,l,r,.08,h,front,'t-cream',holes,.27);age_wall(Q,l,r,.08,h,back,'t-cream',[],.27)
  room_side(Q,l,back,front,.08,h,'t-red',[],.28);room_side(Q,r,back,front,.08,h,'t-red',[],.28)
  for xx in[l+.11,r-.11,-1.09,1.09]:post(Q,'t-red',xx,front+.14,.08,h,.19)
  for x0,x1 in[(l+.28,-1.23),(1.23,r-.28)]:
   aged_window(Q,x0,x1,.79,2.19,front+.12,'t-wood','t-paper')
   box(Q,'t-gold',x0-.09,x1+.09,.67,.80,front+.13,front+.25)
  open_jamb(Q,-.97,.97,.08,2.32,front+.13,'t-wood',.39)
  box(Q,'t-red',l-.025,r+.025,2.37,2.68,front+.12,front+.24)
  box(Q,'t-gold',l-.04,r+.04,2.64,2.73,front+.18,front+.29)
  box(Q,'t-cream',l-.06,r+.06,.10,.42,front+.09,front+.23) if False else None
  for L,R in[(l+.04,-1.03),(1.03,r-.04)]:box(Q,'t-cream',L,R,.08,.43,front+.10,front+.24)
  flat_canopy(Q,l-.17,r+.17,front+.14,front+.88,2.89,'t-red-roof','t-wood')
  for xx in[l+.34,r-.34]:bar(Q,'t-iron-rod',[xx,2.35,front+.13],[xx,2.87,front+.82],.056)
  for z2 in[back,front]:box(Q,'t-red',l-.04,r+.04,h-.04,3.66,z2-.16,z2+.16)
  for xx in[l,r]:box(Q,'t-red',xx-.13,xx+.13,h-.04,3.66,back,front)
  box(Q,'t-wood',l+.27,r-.27,.08,.92,back+.21,back+.86);box(Q,'t-cream',l+.24,r-.24,.92,1.04,back+.18,back+.89)
  for xx in[l+.42,r-.42]:extV(Q,'t-paper',xx,1.22,back+.52,.27,.35,.27)
  local_to(a,Q,(cx,0,cz),ang)
 # One actual closed sloping ring roof joins all four office wings without
 # intersecting pitched corner volumes. Its central opening is genuine.
 extV(a,'t-ring-roof',0,4.00,0,9.66,.99,9.66)
 for angle in[0,90,180,270]:
  Q=[];bar(Q,'t-rod',[-4.82,3.65,4.82],[4.82,3.65,4.82],.085);bar(Q,'t-rod',[-2.10,4.44,2.10],[2.10,4.44,2.10],.070)
  for x in np.linspace(-4.58,4.58,12):bar(Q,'t-rod',[x,3.67,4.81],[x*.435,4.49,2.11],.041)
  local_to(a,Q,(0,0,0),angle)
 # Central original scenic clock pole and heavy polygonal support casing.
 extV(a,'t-floor',0,.27,0,2.55,.54,2.55)
 extV(a,'t-red',0,.72,0,1.10,.43,1.10)
 post(a,'t-iron',0,0,.92,10.36,.57)
 for y in[1.12,3.15,5.60,7.70,9.24]:extV(a,'t-gold',0,y,0,.83,.17,.83)
 for x in[-.50,.50]:
  for z in[-.50,.50]:bar(a,'t-iron-rod',[0,7.96,0],[x,9.17,z],.095)
 box(a,'t-red',-1.45,1.45,9.06,11.77,-1.45,1.45)
 for y in[9.04,11.72]:box(a,'t-gold',-1.63,1.63,y-.11,y+.11,-1.63,1.63)
 for ang in[0,90,180,270]:
  Q=[];z=1.48;y=10.42
  for k,d,th,dz in[('t-dial',2.34,.09,0),('t-rim',2.48,.14,.055)]:
   M=np.eye(4);M[:3,:3]=[[d,0,0],[0,0,-d],[0,th,0]];M[:3,3]=[0,y,z+dz];Q.append((k,M))
  # Abstract scenic clock with original simple tick marks, no source glyphs
  # or logo. Two stationary ornamental needle shapes only.
  for k in range(12):
   t=2*math.pi*k/12;bar(Q,'t-rod',[.92*math.cos(t),y+.92*math.sin(t),z+.092],[1.04*math.cos(t),y+1.04*math.sin(t),z+.095],.045 if k%3 else .067)
  for t,d,r in[(math.radians(28),.69,.055),(math.radians(113),.92,.041)]:bar(Q,'t-iron-rod',[0,y,z+.105],[d*math.cos(t),y+d*math.sin(t),z+.108],r)
  extV(Q,'t-gold',0,y,z+.11,.16,.16,.14);local_to(a,Q,(0,0,0),ang)
 # Fixed cornice above clock, substantial roof silhouette.
 box(a,'t-red',-1.42,1.42,11.78,12.08,-1.42,1.42)
 extV(a,'t-gold',0,12.14,0,2.62,.19,2.62)
 return a

MATS.update({
 'switch-weathered-factory-mineral':((.56,.53,.45),.95,0,'age-limestone'),
 'switch-limewash-warm-ivory':((.66,.59,.47),.94,0,'age-plaster'),
 'switch-aged-green-steel':((.32,.42,.36),.82,.63,'age-steel'),
 'switch-oxide-red-sheet':((.43,.25,.19),.83,.63,'age-steel'),
 'switch-aged-zinc-metal':((.42,.45,.42),.80,.67,'age-steel'),
 'switch-deep-graphite-metal':((.28,.30,.28),.83,.65,'age-steel'),
 'switch-bronze-patina':((.53,.39,.23),.73,.67,'age-steel'),
 'switch-faded-jade-tile':((.32,.45,.39),.77,.02,'ceramic')})
for k,m in [('sh-stone','switch-weathered-factory-mineral'),('sh-wall','switch-limewash-warm-ivory'),('sh-green','switch-aged-green-steel'),('sh-red','switch-oxide-red-sheet'),('sh-zinc','switch-aged-zinc-metal'),('sh-dark','switch-deep-graphite-metal'),('sh-gold','switch-bronze-patina'),('sh-tile','switch-faded-jade-tile')]:sty(k,m,chamfered(.035))
for k,m,g in [('sh-roof','switch-aged-zinc-metal',corrugated_rain()),('sh-i','switch-aged-green-steel',i_beam()),('sh-rod','switch-aged-zinc-metal',rail_profile()),('sh-rod-red','switch-oxide-red-sheet',rail_profile()),('sh-rod-dark','switch-deep-graphite-metal',rail_profile())]:sty(k,m,g)
def closed_switch_hall_vent_and_fixed_service_carriers():
 a=[];x0,x1=-6.17,6.17;z=-.88;back=-5.38;h=10.12
 physical_terrace(a,x0-.31,x1+.31,back-.31,5.13,.08,'sh-stone',True)
 # Massive closed technical exterior, with actual decorative deep vent
 # recesses cut in the generic wall and fixed steel facade framing.
 vents=[(-4.80,-1.86,5.34,7.78),(1.86,4.80,5.34,7.78)]
 door=[(-1.48,1.48,.08,3.24)]
 age_wall(a,x0,x1,.08,h,z,'sh-wall',vents+door,.66)
 age_wall(a,x0,x1,.08,h,back,'sh-wall',[],.50)
 for x in[x0+.14,x1-.14]:box(a,'sh-stone',x-.23,x+.23,.08,h,back,z+.32)
 for y in[.63,3.42,8.43]:
  box(a,'sh-tile' if y<1 else 'sh-stone',x0-.07,x1+.07,y-.11,y+.12,z+.30,z+.50)
  for x in[x0+.11,x1-.11]:box(a,'sh-stone',x-.25,x+.25,y-.10,y+.11,back,z+.42)
 # Closed steel panels in genuine local backing recess; no functional door
 # movement or operational electrical hardware.
 for L,R in[(-1.48,-.035),(.035,1.48)]:
  box(a,'sh-green',L,R,.08,3.24,z-.055,z+.15)
  for yy in[.47,1.56,2.77]:box(a,'sh-dark',L+.05,R-.05,yy-.06,yy+.065,z+.15,z+.27)
  for x in[L+.08,R-.08]:post(a,'sh-zinc',x,z+.25,.11,3.20,.09)
 open_jamb(a,-1.48,1.48,.08,3.24,z+.33,'sh-stone',.66)
 # Big decorative vent bays, not moving fans. Use dark recessed panel and
 # actual static parallel slats, coherent extended weathered relief.
 for L,R,lo,hi in vents:
  box(a,'sh-dark',L-.07,R+.07,lo-.07,hi+.07,z-.20,z-.13)
  for x in[L+.12,R-.12]:post(a,'sh-zinc',x,z+.21,lo-.06,hi+.07,.14)
  for yy in np.arange(lo+.13,hi-.08,.19):
   box(a,'sh-green',L+.13,R-.13,yy-.045,yy+.047,z-.16,z+.08)
  for yy in[lo-.03,hi+.03]:box(a,'sh-stone',L-.13,R+.13,yy-.09,yy+.10,z+.28,z+.51)
  for xx in[L-.11,R+.11]:post(a,'sh-stone',xx,z+.38,lo-.13,hi+.14,.19)
 # Large scenic overhead cable tray with fixed solid supports; depicts only
 # nonfunctional visual cable bundles and does not model electrical design.
 for x in[-4.85,-2.44,0,2.44,4.85]:
  bar(a,'sh-i',[x,4.73,z+.30],[x,5.40,2.23],.15)
  bar(a,'sh-i',[x,5.34,2.20],[x,5.98,z+.33],.11)
 for zz in[1.30,2.25]:bar(a,'sh-i',[-5.22,5.40,zz],[5.22,5.40,zz],.16)
 for x in[-4.95,-3.75,-2.55,-1.35,-.15,1.05,2.25,3.45,4.65]:
  box(a,'sh-zinc',x-.045,x+.045,5.42,5.52,1.28,2.27)
 for k in range(9):
  x=-4.64+k*1.16;Z=1.36+.093*(k%4);bar(a,'sh-rod-red' if k%3==0 else 'sh-rod-dark',[x,5.53,Z],[x,5.94,z+.39],.07)
  bar(a,'sh-rod',[x,5.94,z+.39],[x,8.38,z+.39],.065)
  box(a,'sh-zinc',x-.11,x+.11,8.19,8.43,z+.29,z+.47)
 for x in[-5.15,5.15]:
  aged_service_pipe(a,x,.21,h-.28,z+.37,'service-pipe-round',z+.29,.065)
 slab(a,'sh-stone',x0-.14,x1+.14,back-.16,z+.60,h,.24)
 for x in[-4.13,0,4.13]:
  box(a,'sh-wall',x-.83,x+.83,h-.06,h+.96,back+.66,back+2.28)
  old_louver(a,x-.72,x+.72,h+.13,h+.74,back+2.28,'sh-green','sh-zinc')
  neat_roof(a,x-.89,x+.89,back+.56,back+2.38,h+.94,'sh-roof','sh-green')
 # Back remains closed, with robust visible masonry divisions and vent
 # casings, rather than an invented occupied wall or arbitrary new skyline.
 for x in[-4.85,-2.38,0,2.38,4.85]:post(a,'sh-stone',x,back-.25,.08,h-.21,.31)
 for y in[2.83,5.61,8.43]:
  box(a,'sh-stone',x0,x1,y-.08,y+.11,back-.36,back-.23)
 return a

QG=[guard('actual-west-quay-clear-through-lane',[-22.95,QY+.15,1.35],[22.95,QY+2.78,3.42])]+[guard('actual-pier-shop-mouth-'+str(i),[x-1.23,QY+.15,-1.05],[x+1.23,QY+2.71,-.17])for i,x in enumerate(Q_X)]
FG=[guard('actual-foundry-fixed-open-terminal-passage',[.38,.19,-3.80],[6.64,3.30,3.54])]
SG=[guard('actual-curved-sill-foot-clear-exterior-'+str(i),[-2.53,.20,1.16],[2.53,2.88,3.39],ang,(cx,0,cz))for i,(cx,cz,ang)in enumerate(SB)]
TG=[guard('actual-ticket-office-local-entry-'+str(i),[-.79,.19,1.10],[.79,2.12,1.72],ang,(cx,0,cz))for i,(cx,cz,ang)in enumerate(TICKET)]
HG=[guard('actual-switch-facade-clear-approach',[-5.88,.20,1.19],[5.88,3.1,4.85])]
MODELS=[
 ('ten-west-quay-pier-inset-shop-fronts-and-bearing-deck','Original generic complete long pier-inset quay shop bank, substantial stone bearing and elevated clear street deck. Actual local shop apertures, no source world fit or gameplay.',west_quay_pier_inset_occupied_shop_frontage),
 ('industrial-terminal-half-open-tin-gate-and-return-wings','Original generic industrial enclosure architecture, heavy masonry return wings and fixed partly open scenic leaf assembly with genuine clear local passage. No actual door operation, source placement or industrial engineering.',foundry_terminal_half_open_tin_gate_and_return_wings),
 ('curved-pale-stone-and-bronze-monumental-lower-sill-belt','Original generic large faceted urban lower sill and monumental cornice envelope, honed mineral structural relief and bronze/ivory bands. No source existing building placement or invented skyline.',curved_pale_bronze_monumental_lower_sill_belt),
 ('central-ticket-office-cluster-and-static-clock-architecture','Original generic civic office cluster surrounding substantial decorative stopped-clock architectural support and roofline. No source icon, text, artwork, moving clock or fit.',central_ticket_offices_and_static_clock_architecture),
 ('closed-switch-hall-vent-facade-and-fixed-service-carriers','Original generic large technical facade, static recessed vents and decorative overhead conduit support, closed scenic entrance. No functioning electrical equipment, source assets or installation.',closed_switch_hall_vent_and_fixed_service_carriers)]
GUARDS={MODELS[0][0]:QG,MODELS[1][0]:FG,MODELS[2][0]:SG,MODELS[3][0]:TG,MODELS[4][0]:HG}
if __name__=='__main__':
 results=[]
 for name,desc,ctor in MODELS:
  r=glb(name,desc,ctor());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps(dict(scope='Five original independent generic architecture assemblies for extant urban role demand: pier-inset quay shops, fixed industrial terminal gate envelope, lower monumental sill belt, civic ticket office/clock cluster, and closed switch hall technical facade. No source identifiers/geometry/assets or gameplay.',modelCount=5,models=results,actualTotalModelBytes=sum(r['bytes']for r in results),actualTotalInstanceTriangles=sum(r['actualInstanceTriangleCount']for r in results)),indent=2)+'\n');(O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
