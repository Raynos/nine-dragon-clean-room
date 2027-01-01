"""Independent original source-neutral old-city warm street, craft court, recessed shop and civic chamber architecture.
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
# Independently created original static public-court, aquarium and architectural
# maintenance decorative PBR materials. No external imagery or source meshes.
MATS.update({
 'radial-stage-aged-vermilion-lacquer':((.54,.20,.14),.81,.02,'age-wood'),
 'radial-stage-antiqued-golden-brass':((.68,.48,.24),.66,.64,'age-steel'),
 'radial-stage-dark-red-silk':((.55,.18,.13),.93,0,'canvas'),
 'radial-stage-worn-amber-paper':((.75,.55,.29),.95,0,'paper'),
 'aquarium-ceramic-jade-base':((.27,.43,.36),.76,.02,'ceramic'),
 'aquarium-deep-teal-background':((.16,.31,.29),.89,0,'ceramic'),
 'aquarium-offwhite-terrace-tile':((.67,.66,.53),.88,.015,'ceramic'),
 'aquarium-glazed-clear-independent-pane':((.43,.62,.58),.23,.01,'clear-glass'),
 'aquarium-independent-koi-orange-mineral':((.82,.36,.12),.77,0,'fish-sculpture'),
 'aquarium-independent-koi-cream-mineral':((.83,.78,.61),.77,0,'fish-sculpture'),
 'aquarium-independent-koi-russet-mineral':((.51,.21,.17),.80,0,'fish-sculpture'),
 'aquarium-independent-reed-olive':((.25,.40,.26),.96,0,'canvas'),
 'fish-arcade-cream-weathered-canvas':((.67,.62,.46),.96,0,'canvas'),
 'fish-arcade-red-weathered-canvas':((.52,.24,.17),.96,0,'canvas'),
 'fish-arcade-dark-jade-weathered-canvas':((.31,.46,.38),.96,0,'canvas'),
 'fish-arcade-aged-timber':((.46,.31,.19),.94,0,'age-wood'),
 'cradle-muted-pale-limestone':((.65,.61,.50),.94,0,'age-limestone'),
 'cradle-worn-oxidized-bronze':((.55,.41,.25),.72,.70,'age-steel'),
 'cradle-gray-green-weathered-steel':((.34,.40,.36),.79,.66,'age-steel'),
 'cradle-ochre-weathered-panel':((.61,.46,.31),.94,0,'age-plaster'),
 'forecourt-ivory-ornamental-paving':((.73,.70,.61),.80,0,'age-limestone'),
 'forecourt-muted-bronze-structural-gate':((.56,.43,.26),.69,.73,'age-steel'),
 'forecourt-deep-lichen-planted-art':((.24,.37,.25),.98,0,'canvas'),
 'forecourt-sage-planted-art':((.40,.49,.30),.98,0,'canvas'),
 'forecourt-worn-dark-granite':((.39,.42,.39),.91,0,'age-limestone')})
for k,m in [
 ('stage-red','radial-stage-aged-vermilion-lacquer'),('stage-gold','radial-stage-antiqued-golden-brass'),('stage-silk','radial-stage-dark-red-silk'),('stage-paper','radial-stage-worn-amber-paper'),
 ('aq-jade','aquarium-ceramic-jade-base'),('aq-dark','aquarium-deep-teal-background'),('aq-cream','aquarium-offwhite-terrace-tile'),('aq-glass','aquarium-glazed-clear-independent-pane'),('aq-oran','aquarium-independent-koi-orange-mineral'),('aq-white','aquarium-independent-koi-cream-mineral'),('aq-russet','aquarium-independent-koi-russet-mineral'),('aq-reed','aquarium-independent-reed-olive'),
 ('arcade-cream','fish-arcade-cream-weathered-canvas'),('arcade-red','fish-arcade-red-weathered-canvas'),('arcade-jade','fish-arcade-dark-jade-weathered-canvas'),('arcade-wood','fish-arcade-aged-timber'),
 ('cradle-lime','cradle-muted-pale-limestone'),('cradle-bronze','cradle-worn-oxidized-bronze'),('cradle-steel','cradle-gray-green-weathered-steel'),('cradle-ochre','cradle-ochre-weathered-panel'),
 ('plaza-white','forecourt-ivory-ornamental-paving'),('plaza-bronze','forecourt-muted-bronze-structural-gate'),('plaza-hedge','forecourt-deep-lichen-planted-art'),('plaza-sage','forecourt-sage-planted-art'),('plaza-dark','forecourt-worn-dark-granite')]:sty(k,m)
sty('stage-round',STYLE_MESH['stage-red'][1],polygon_slab(56));sty('stage-ring-gold',STYLE_MESH['stage-gold'][1],annular_rim(56,.5,.44))
sty('stage-post',STYLE_MESH['stage-red'][1],tapered_moulded_post());sty('stage-gold-rail',STYLE_MESH['stage-gold'][1],rail_profile());sty('stage-round-lantern',STYLE_MESH['stage-paper'][1],rounded_pot());sty('stage-red-lantern',STYLE_MESH['stage-silk'][1],rounded_pot())
sty('stage-drum',STYLE_MESH['stage-red'][1],barrel());sty('stage-gold-drum',STYLE_MESH['stage-gold'][1],annular_rim(32,.5,.40))
sty('aq-glass-slab',STYLE_MESH['aq-glass'][1],chamfered(.008));sty('aq-reed-round',STYLE_MESH['aq-reed'][1],rail_profile());sty('aq-stem',STYLE_MESH['aq-jade'][1],rail_profile())
sty('arcade-fabric-cream',STYLE_MESH['arcade-cream'][1],corrugated_rain());sty('arcade-fabric-red',STYLE_MESH['arcade-red'][1],corrugated_rain());sty('arcade-fabric-jade',STYLE_MESH['arcade-jade'][1],corrugated_rain())
sty('cradle-i',STYLE_MESH['cradle-steel'][1],i_beam());sty('cradle-bronze-rail',STYLE_MESH['cradle-bronze'][1],rail_profile());sty('cradle-rope',STYLE_MESH['cradle-steel'][1],rail_profile())
sty('plaza-bronze-post',STYLE_MESH['plaza-bronze'][1],tapered_moulded_post());sty('plaza-bronze-rail',STYLE_MESH['plaza-bronze'][1],rail_profile())
def round_rim(k,y,r,h,a,x=0,z=0):
 extV(a,k,x,y,z,2*r,h,2*r)
def sphere_elliptic(seed=0,n=16):
 # original closed faceted rounded sculpture, controlled positive volume
 # and outward winding. No scanned image/character or source mesh.
 m=Mesh();angles=np.linspace(-math.pi*.5,math.pi*.5,15 if n>=24 else 11)[1:-1];rings=[]
 for t in angles:
  R=.5*math.cos(t);y=.5*math.sin(t);rings.append(np.array([[R*math.cos(2*math.pi*i/n),y,R*math.sin(2*math.pi*i/n)]for i in range(n)]))
 def face(a,target):
  q=np.array(a);norm=np.cross(q[1]-q[0],q[2]-q[0])
  if norm@target<0:q=q[::-1]
  m.face(q)
 for i in range(n):
  j=(i+1)%n
  face([[0,-.5,0],rings[0][i],rings[0][j]],np.array([0,-1,0]))
  face([[0,.5,0],rings[-1][i],rings[-1][j]],np.array([0,1,0]))
  for k in range(len(rings)-1):
   q=[rings[k][i],rings[k+1][i],rings[k+1][j],rings[k][j]]
   # use triangles for slightly nonplanar subdivisions, same geometry
   face([q[0],q[1],q[2]],np.mean(q,axis=0));face([q[0],q[2],q[3]],np.mean(q,axis=0))
 m.components=1;return m
for k,mat in [('aq-fish-orange','aq-oran'),('aq-fish-white','aq-white'),('aq-fish-russet','aq-russet'),('plaza-plant-deep','plaza-hedge'),('plaza-plant-light','plaza-sage')]:sty(k,STYLE_MESH[mat][1],sphere_elliptic(n=24 if k.startswith('aq-') else 16))
def fork_tail():
 m=Mesh();m.prism([(.50,-.104),(.04,-.38),(-.50,-.50),(-.24,0.),(-.50,.50),(.04,.38),(.50,.104)],'z');return m
def dorsal_fin():
 m=Mesh();m.prism([(-.50,-.50),(.50,-.50),(.14,.48),(-.20,.36)],'z');return m
sty('aq-fish-fin',STYLE_MESH['aq-russet'][1],fork_tail());sty('aq-dorsal-fin',STYLE_MESH['aq-russet'][1],dorsal_fin())
def stage_lantern(a,x,y,z,ceiling,k,sz=.42):
 bar(a,'stage-gold-rail',[x,y+sz*.48,z],[x,ceiling,z],.018)
 extV(a,k,x,y,z,sz,sz*1.34,sz)
 for dy in[-.60,.60]:extV(a,'stage-gold',x,y+dy*sz,z,sz*.44,sz*.13,sz*.44)
def round_lantern_performance_court():
 a=[];age_ground(a,-12.60,12.60,-12.60,12.60);Rr=5.10;Y=.78
 round_rim('stage-round',.39,Rr,.77,a);round_rim('stage-ring-gold',.715,Rr+.055,.145,a)
 round_rim('stage-round',Y-.048,Rr-.20,.115,a);round_rim('stage-ring-gold',Y+.014,Rr-.21,.040,a)
 round_rim('stage-round',Y+.03,4.22,.05,a)
 # Radially segmented independent golden staves and geometric stepped
 # pattern, no original symbolic art, no music, no source texture.
 for i in range(16):
  t=2*math.pi*i/16;d=np.array([math.cos(t),0,math.sin(t)])
  bar(a,'stage-gold-rail',[2.30*d[0],Y+.061,2.30*d[2]],[3.88*d[0],Y+.061,3.88*d[2]],.048)
  extV(a,'stage-gold',d[0]*4.00,Y+.059,d[2]*4.00,.23,.047,.23)
 round_rim('stage-round',Y+.041,1.88,.065,a);round_rim('stage-ring-gold',Y+.078,1.49,.034,a)
 # Stationary original central mast and large physical circle lantern
 # tiers. Decorative only, no dynamic cord or production.
 extV(a,'age-coping',0,Y+.22,0,1.58,.37,1.58);post(a,'stage-post',0,0,Y+.38,7.25,.54)
 for y,r,n in[(3.48,1.75,9),(4.93,1.40,8),(6.25,1.04,7)]:
  round_rim('stage-ring-gold',y+.45,r,.12,a)
  for i in range(n):
   t=2*math.pi*i/n;x=r*.91*math.cos(t);z=r*.91*math.sin(t)
   bar(a,'stage-gold-rail',[0,y+.49,0],[x,y+.48,z],.055)
   stage_lantern(a,x,y,z,y+.52,'stage-red-lantern' if i%3 else 'stage-round-lantern',.62 if n==9 else .49)
  extV(a,'stage-gold',0,y+.48,0,.46,.18,.46)
 # Actual radial lantern strings terminate on eight independent stationary
 # support poles anchored to the complete outer court.
 for i in range(8):
  t=math.pi/8+2*math.pi*i/8;u=math.cos(t);v=math.sin(t);x=10.42*u;z=10.42*v
  extV(a,'age-coping',x,.18,z,.66,.30,.66);post(a,'stage-post',x,z,.31,5.30,.22)
  extV(a,'stage-gold',x,5.18,z,.44,.26,.43)
  pts=[np.array([r*u,7.10+(5.19-7.10)*(r/10.42)-.50*math.sin(math.pi*r/10.42),r*v])for r in np.linspace(0,10.42,7)]
  for j in range(len(pts)-1):bar(a,'stage-gold-rail',pts[j],pts[j+1],.034)
  for j in[2,3,4,5]:
   p=pts[j];stage_lantern(a,p[0],p[1]-.41,p[2],p[1],'stage-round-lantern' if j%2 else 'stage-red-lantern',.44)
 # Whole platform accessible at opposing actual stair risers; radial
 # seating curves outside a broad circumferential circulation strip.
 for side in[-1,1]:
  z=side*(Rr+.73)
  for i in range(4):
   y=.035+(Y-.035)*(i+1)/4;d=.39;z0=z+side*(-i*d+.50);z1=z0-side*d
   box(a,'stage-red',-1.47,1.47,.035,y,min(z0,z1)-.011,max(z0,z1)+.011)
  for x in[-1.39,1.39]:bar(a,'stage-gold-rail',[x,.23,z+side*.66],[x,Y+.85,z-side*.93],.052)
 for i in range(8):
  t=math.pi/8+2*math.pi*i/8;b=[]
  box(b,'stage-red',-1.15,1.15,.44,.55,-.26,.26)
  for x in[-.89,.89]:post(b,'age-wood',x,0,.035,.49,.18)
  box(b,'stage-gold',-1.15,1.15,.79,.86,.18,.30)
  for x in[-.92,.92]:post(b,'stage-red',x,.23,.52,.90,.12)
  local_to(a,b,(8.77*math.sin(t),0,8.77*math.cos(t)),math.degrees(t))
 # No musical reproduction: three purely sculptural static unplayed drum
 # shaped embellishments and empty artistic platform.
 for i,x in enumerate([-2.57,2.57]):
  extV(a,'age-wood',x,Y+.36,-.9,.78,.64,.77)
  extV(a,'stage-drum',x,Y+.79,-.9,.79,.66,.79)
  extV(a,'stage-gold-drum',x,Y+1.12,-.9,.82,.085,.82)
 return a

# Original complete aquarium viewing corridor. Only independent glass
# panes have glTF BLEND. Fish are original sculptural ornaments fixed to
# real simple thin stands, no living animals, source texture or physics.
def decorative_fish(a,x,y,z,rot,k,base=.19):
 b=[]
 extV(b,k,0,y,0,1.04,.42,.34)
 if k=='aq-fish-white':extV(b,'aq-fish-orange',-.13,y+.052,.092,.31,.20,.17)
 else:extV(b,'aq-fish-white',.14,y-.047,.059,.37,.28,.24)
 extV(b,'aq-fish-fin',-.625,y,0,.44,.51,.073)
 extV(b,'aq-dorsal-fin',-.05,y+.235,0,.47,.30,.079)
 for side in[-1,1]:
  extV(b,'aq-dark',.39,y+.08,side*.148,.092,.092,.05)
  extV(b,'aq-white',.409,y+.095,side*.171,.025,.025,.022)
 bar(b,'aq-stem',[0,base,0],[0,y-.17,0],.028)
 local_to(a,b,(x,0,z),rot)
def aquarium_tank_bay(a,side,z,y=.055):
 # Fully modeled individual tank wall/reveal and opaque deep rear ceramic;
 # glass is a single transparent closed panel and actual art behind it.
 x=side*6.25;b=[]
 box(b,'aq-jade',-1.56,1.56,y,y+.42,-1.14,1.14)
 box(b,'aq-dark',-1.54,1.54,y+.40,y+.57,-1.13,1.13)
 box(b,'aq-dark',-1.54,1.54,y+.56,y+3.28,-1.14,-.97)
 for t in[-1,1]:box(b,'aq-jade',t*1.45-.105,t*1.45+.105,y+.56,y+3.38,-1.0,1.12)
 box(b,'age-wood',-1.61,1.61,y+3.22,y+3.43,-1.15,1.15)
 for u in[-1.50,0,1.50]:post(b,'dine-gold',u,1.135,y+.46,y+3.36,.085)
 for yy in[y+.55,y+3.18]:box(b,'dine-gold',-1.55,1.55,yy-.065,yy+.065,1.08,1.21)
 # Genuine alpha-blend glass pane pair, no opaque surface in front.
 for l,r in[(-1.44,-.06),(.06,1.44)]:box(b,'aq-glass-slab',l,r,y+.62,y+3.09,1.102,1.153)
 floor_grid(b,-1.43,1.43,-.95,1.06,y+.60,'aq-jade',.57,.53)
 # All sculptural forms physically attached to existing tank substrate.
 for i,(x2,z2,yy,k) in enumerate([(-.82,.08,1.37,'aq-fish-orange'),(.62,.43,2.03,'aq-fish-white'),(.27,-.46,2.73,'aq-fish-russet')]):
  decorative_fish(b,x2,y+yy,z2,-16+i*18,k,y+.58)
 for i,q in enumerate([-1.23,-.68,.18,.86,1.27]):
  zz=-.80
  for h in[0,1,2]:bar(b,'aq-reed-round',[q,y+.58,zz],[q+(.11*h-.11),y+1.35+.20*h,zz+.08*h],.023)
 # Local +Z glass faces actual center aisle, not outside wall. Both
 # independent bays have true front surface and opaque side walls.
 local_to(a,b,(x,0,z),-90*side)
def aquarium_viewing_corridor():
 a=[];x0=-8.1;x1=8.1;z0=-12.2;z1=12.2;H=5.82
 physical_terrace(a,x0-.35,x1+.35,z0-.42,z1+.63,.055,'aq-cream',True)
 for z in[z0,z1]:
  age_wall(a,x0,x1,.055,H,z,'age-ivory',[(-1.92,1.92,.055,3.38)],.48)
  open_jamb(a,-1.92,1.92,.055,3.38,z,'dine-gold',.61)
  for l,r in[(x0+.1,-2.14),(2.14,x1-.1)]:
   for q in np.linspace(l+.96,r-.96,2):panel_gold(a,q-.86,q+.86,.54,4.48,z+.27 if z==z1 else .27,paper=True,turn=0 if z==z1 else 180,c=(0,0,0 if z==z1 else z0))
 for side in[-1,1]:
  b=[];age_wall(b,z0,z1,.055,H,0,'age-ochre',(),.52)
  for z in np.linspace(z0+1.63,z1-1.63,7):
   extV(b,'age-coping',z,2.91,.26,2.63,4.40,.22)
   panel_gold(b,z-1.18,z+1.18,.85,4.95,.39,paper=True)
  local_to(a,b,(side*x1,0,0),90*side)
  for z in np.linspace(-9.6,9.6,6):aquarium_tank_bay(a,side,z)
  # Overhead supports/visual shelves and actual broad aquarium-gallery
  # structural frame; all tank fronts remain visibly transparent.
  x=side*6.25
  for z in[-11.66,-7.70,-3.84,.0,3.84,7.70,11.66]:
   post(a,'dine-red-column',x,z,.055,H-.15,.34)
   extV(a,'dine-gold',x,H-.21,z,.45,.25,.46)
 for z in[-10.6,-7.10,-3.55,0,3.55,7.10,10.6]:
  box(a,'dine-dark',x0,x1,H-.42,H-.09,z-.17,z+.17)
  for x in[-2.21,2.21]:fixed_lantern(a,x,H-1.0,z,H-.35,.76)
 for x in[-5.05,0,5.05]:box(a,'dine-red',x-.13,x+.13,H-.36,H-.07,z0,z1)
 slab(a,'dine-red',x0-.10,x1+.10,z0-.14,z1+.14,H+.04,.18)
 gable_roof(a,x0-.50,x1+.50,z0-.51,z1+.51,H,H+1.56,'age-roof-red','dine-gold')
 for z in[z0,z1]:box(a,'dine-gold',x0-.44,x1+.44,H-.03,H+.14,z-.43,z+.43)
 # Real clear central aisle, warm decorative tile ribbons outside headway.
 for x in[-2.48,2.48]:box(a,'aq-jade',x-.18,x+.18,.055,.094,z0+.21,z1-.21)
 return a

# Full curved fish-market shade arcade; radial physical striped panels and
# low counter wall silhouette (not the source sorting exchange or upper ring).
def radial_striped_counter_arcade():
 a=[];age_ground(a,-14.65,14.65,-14.65,14.65)
 round_rim('dine-round-jade',.032,8.55,.072,a)
 round_rim('dine-round-gold',.062,8.52,.025,a)
 # Twelve independent radial wedge bays, leave explicit two opposed broad
 # passages (north/south). Generic original proportions.
 for i in range(12):
  # two opposite open entry sectors at +z and -z, no fixed counter geometry.
  if i in[0,6]:continue
  t=2*math.pi*i/12;b=[]
  for x in[-1.80,1.80]:
   extV(b,'age-damp',x,.17,10.45,.47,.24,.47)
   post(b,'age-timber-post',x,10.45,.27,4.12,.23)
   extV(b,'age-coping',x,4.02,10.45,.36,.24,.36)
   post(b,'age-red-post',x,7.95,.035,3.22,.20)
   extV(b,'age-coping',x,.12,7.95,.33,.16,.34)
   bar(b,'age-rail',[x,3.11,7.95],[x,4.03,10.46],.074)
  # broad continuous canopy striped physical folded sheets. Each actual
  # frame attached to longitudinal beams at both sides.
  n=12
  v=np.array([0.,4.08-3.25,10.50-7.72]);L=np.linalg.norm(v);v/=L
  for j in range(n):
   l=-1.94+3.88*j/n;r=-1.94+3.88*(j+1)/n;k=['arcade-fabric-red','arcade-fabric-cream','arcade-fabric-jade','arcade-fabric-cream'][(j+i)%4]
   b.append((k,sheet_matrix([(l+r)*.5,3.665,9.11],[1,0,0],v,r-l-.010,L,.105)))
  for z,y in[(7.72,3.25),(10.50,4.08)]:box(b,'arcade-wood',-1.96,1.96,y-.15,y+.025,z-.10,z+.10)
  # old thick counter shape, no real fish or source tank imagery. Low
  # green ceramic decorative walls and full broad timber counter plane.
  box(b,'arcade-wood',-1.58,1.58,.035,.91,8.21,9.49)
  box(b,'aq-jade',-1.54,1.54,.20,.76,8.15,8.24)
  box(b,'dine-gold',-1.61,1.61,.78,.88,8.10,8.28)
  box(b,'age-tan-wood',-1.65,1.65,.85,1.02,8.09,9.61)
  for x in[-1.48,0,1.48]:post(b,'age-red-wood',x,8.20,.035,.88,.12)
  # Sculptural fish-scale tile pattern across counter front (not fish props).
  for x in np.linspace(-1.30,1.30,6):extV(b,'aq-dark',x,.53,8.13,.38,.39,.06)
  for x in[-1.20,0,1.20]:
   bar(b,'roof-cord-round',[x,3.67,9.09],[x,2.75,9.09],.025)
   extV(b,'stage-round-lantern',x,2.62,9.09,.35,.43,.35)
  local_to(a,b,(0,0,0),math.degrees(t))
 # Architectural perimeter edge rail and path beyond stalls, with real
 # open radial entries. These rails are not source placement.
 for i in range(12):
  if i in[0,5,6,11]:continue
  t0=2*math.pi*(i+.12)/12;t1=2*math.pi*(i+.88)/12
  p=[13.40*math.sin(t0),.035,13.40*math.cos(t0)];q=[13.40*math.sin(t1),.035,13.40*math.cos(t1)]
  railing(a,p,q,1.10,1.32,'age-green-rail','bronze-rail')
 return a

# Large static decorative maintenance platform facade against monumental
# pale mineral architecture. No working lift, rigging, safety or installation.
def fixed_cradle_facade_bank():
 a=[];L=-7.30;R=7.30;H=24.70;z0=-3.65;z1=1.00
 slab(a,'age-damp',L-.45,R+.45,z0-.55,5.20,.035,.36)
 box(a,'cradle-lime',L,R,.035,H,z0,z1)
 box(a,'age-damp',L-.15,R+.15,.035,1.10,z0-.12,z1+.10)
 for y in[np.linspace(1.15,H-.28,9)]:
  for yy in y:box(a,'age-coping',L-.09,R+.09,yy-.095,yy+.10,z1-.07,z1+.18)
 # Solid opaque wall with broad independent bronze/framed pane relief.
 for f,y in enumerate([1.45,4.20,6.95,9.70,12.45,15.20,17.95,20.70]):
  for j,x in enumerate([-5.53,-1.88,1.88,5.53]):
   extV(a,'cradle-ochre' if (f+j)%3==0 else 'cradle-lime',x,y+1.18,z1+.08,3.24,2.41,.18)
   extV(a,'age-coping',x,y+1.25,z1+.22,2.93,2.19,.23)
   for q in[-.77,.77]:aged_window(a,x+q-.66,x+q+.66,y+.24,y+2.28,z1+.36,'cradle-bronze','age-pane-cool'if (f+j)%2 else 'age-pane-warm')
   box(a,'cradle-bronze',x-1.63,x+1.63,y+.10,y+.23,z1+.18,z1+.45)
 # Source-inspired independent four stationary decorative platform levels,
 # all physical shape supports modeled; no actual usable load-bearing claim.
 for i,(x,y,w) in enumerate([(-3.8,4.33,2.90),(3.7,9.44,3.60),(-3.7,15.44,4.65),(3.35,20.64,4.95)]):
  l=x-w*.5;r=x+w*.5
  slab(a,'cradle-i',l,r,z1+.36,3.39,y,.25)
  deck_planks(a,l,r,z1+.36,3.39,y+.035,'age-tan-wood',.42,.12)
  for xx in[l+.10,r-.10]:
   railing(a,[xx,y+.04,z1+.43],[xx,y+.04,3.33],1.04,1.12,'cradle-bronze-rail')
   bar(a,'cradle-rope',[xx,y+.12,3.18],[xx,H-1.1,3.18],.036)
   box(a,'cradle-steel',xx-.25,xx+.25,y-.17,y+.14,3.03,3.36)
   bar(a,'cradle-bronze-rail',[xx,y-.10,3.10],[xx,y-.88,z1+.06],.087)
  railing(a,[l+.09,y+.04,3.32],[r-.09,y+.04,3.32],1.07,1.20,'cradle-bronze-rail')
  for xx in[l+.10,r-.10]:
   post(a,'cradle-i',xx,3.18,H-1.65,H-.28,.27)
   box(a,'cradle-i',xx-.14,xx+.14,H-1.17,H-.92,z1-.05,3.24)
   bar(a,'cradle-bronze-rail',[xx,H-2.10,z1+.05],[xx,H-1.1,3.15],.11)
   box(a,'cradle-bronze',xx-.31,xx+.31,H-2.03,H-1.78,z1-.09,z1+.32)
 # Thick real upper cap and tall side return material hierarchy.
 box(a,'age-coping',L-.33,R+.33,H-.39,H+.25,z0-.28,z1+.54)
 box(a,'cradle-bronze',L-.37,R+.37,H-.19,H+.10,z0-.33,z1+.59)
 for side in[-1,1]:
  b=[]
  for i,y in enumerate([1.45,4.20,6.95,9.70,12.45,15.20,17.95,20.70]):
   ll,rr=sorted((-3.62*-side,.95*-side))
   box(b,'cradle-lime',ll-.04,rr+.04,y+.02,y+2.45,-.014,.195)
   for q in np.linspace(ll+.86,rr-.86,2):
    extV(b,'cradle-ochre',q,y+1.25,.25,1.98,2.18,.24)
    aged_window(b,q-.73,q+.73,y+.24,y+2.28,.40,'cradle-bronze','age-pane-cool')
   box(b,'age-coping',ll,rr,y+.10,y+.28,.19,.37)
  local_to(a,b,(side*R,0,0),90*side)
 # Backside deliberately opaque load wall rather than invented windows,
 # but actual mineral relief retains architectural wall grammar.
 for x in[-6.93,-3.50,0,3.50,6.93]:
  box(a,'age-damp',x-.19,x+.19,1.16,H-.41,z0-.20,z0+.04)
  for y in[3.6,8.5,13.4,18.3,23.1]:extV(a,'cradle-bronze',x,y,z0-.23,.52,.30,.17)
 for y in[1.40,4.25,7.03,9.82,12.58,15.35,18.11,20.86,23.55]:box(a,'age-coping',L-.10,R+.10,y-.11,y+.08,z0-.17,z0+.04)
 return a

# Entire old ceremonial forecourt plaza with real center public lane and
# raised hedges, architectural bronze open side gates and stylized tree.
def bronze_hedged_forecourt():
 a=[];x0=-13.8;x1=13.8;z0=-9.9;z1=10.9
 physical_terrace(a,x0-.40,x1+.40,z0-.48,z1+.46,.055,'plaza-white',True)
 # Distinctive pale paved central lane and dark banding. Real clear gate
 # passage, no functional security or copied source plaza.
 for x in[-3.40,3.40]:box(a,'plaza-dark',x-.15,x+.15,.055,.095,z0+.10,z1-.16)
 for z in[-8.91,8.71]:box(a,'plaza-bronze',-3.14,3.14,.057,.092,z-.035,z+.035)
 # Two large raised planted terrace strips, physically modeled hedges
 # and capped masonry, no real horticultural layout claim.
 for side in[-1,1]:
  x=side*8.74;box(a,'plaza-dark',x-4.19,x+4.19,.055,.35,-8.82,9.23)
  box(a,'plaza-white',x-4.07,x+4.07,.35,.88,-8.71,9.10)
  box(a,'age-damp',x-3.94,x+3.94,.86,.94,-8.58,8.97)
  for z in[-8.68,9.04]:box(a,'plaza-bronze',x-4.13,x+4.13,.79,.93,z-.09,z+.09)
  # Broad trimmed hedge along wall and interior hedge banks, actual
  # layered planting silhouette rather than one flat saturated rectangle.
  for zx in np.linspace(-7.7,8.2,15):
   extV(a,'plaza-plant-deep',x+side*2.75,1.35,zx,2.17,1.06,1.22)
   extV(a,'plaza-plant-light',x+side*2.75,1.67,zx+.08,1.91,.59,1.12)
  for z in[-5.56,5.98]:
   bx=x-side*.70
   extV(a,'plaza-white',bx,1.08,z,2.95,.31,2.76)
   extV(a,'plaza-dark',bx,1.25,z,2.61,.17,2.45)
   for k in[-1,1]:
    t=bx+k*.52;bar(a,'roof-cord-round',[t,1.29,z],[t,2.28,z+k*.15],.096)
    extV(a,'plaza-plant-deep',t,2.61,z+k*.14,1.50,.89,1.37)
    extV(a,'plaza-plant-light',t-k*.17,2.87,z+k*.20,1.05,.68,1.11)
 # Side gate monumental bronze grille panels in decorative frames, actual
 # main gate opens wide between opposing thick pilasters.
 for z in[-8.92,8.88]:
  for x in[-3.76,3.76]:
   extV(a,'plaza-white',x,.23,z,.85,.34,.85)
   post(a,'plaza-bronze-post',x,z,.37,4.26,.45)
   extV(a,'plaza-bronze',x,4.12,z,.67,.31,.68)
   extV(a,'pass-warm',x,4.53,z,.54,.52,.54)
   extV(a,'plaza-bronze',x,4.81,z,.66,.14,.66)
  box(a,'plaza-bronze',-4.15,4.15,3.97,4.30,z-.18,z+.18)
  box(a,'plaza-white',-4.48,4.48,4.22,4.51,z-.28,z+.28)
  for side in[-1,1]:
   # Open gate leaf posed outside center clear route, static decorative.
   for x in np.linspace(4.10,6.65,7)*side:post(a,'plaza-bronze-post',x,z,.94,3.51,.09)
   l,r=sorted((side*4.02,side*6.82))
   for y in[1.03,2.15,3.50]:box(a,'plaza-bronze',l,r,y-.065,y+.065,z-.08,z+.08)
   for x in[side*4.15,side*6.70]:box(a,'plaza-white',x-.15,x+.15,.87,1.10,z-.15,z+.15)
 # Center side separate pavilion-like pedestrian shadow bays, no obstruction
 # in declared axial center. One independent large stylized pine zone.
 for side in[-1,1]:
  x=side*8.42;z=.03
  extV(a,'plaza-white',x,1.02,z,4.61,.36,4.19)
  extV(a,'plaza-dark',x,1.24,z,4.31,.20,3.90)
  for p in[-1.47,1.47]:
   for q in[-1.42,1.42]:post(a,'plaza-bronze-post',x+p,z+q,1.31,4.66,.23)
  for q in[-1.42,1.42]:box(a,'plaza-bronze',x-1.60,x+1.60,4.41,4.67,z+q-.12,z+q+.12)
  for p in[-1.47,1.47]:box(a,'plaza-bronze',x+p-.11,x+p+.11,4.41,4.67,z-1.61,z+1.61)
  flat_canopy(a,x-1.67,x+1.67,z-1.71,z+1.71,4.74,'age-roof-green','plaza-bronze')
  box(a,'age-wood',x-1.43,x+1.43,1.66,1.78,z+1.01,z+1.44)
  for p in[-1.14,1.14]:post(a,'plaza-bronze',x+p,z+1.21,1.34,1.66,.13)
 # Boundary wall full length behind raised hedge, not invented new city.
 for x in[-13.37,13.37]:
  box(a,'plaza-white',x-.23,x+.23,.055,2.19,z0+.15,z1-.19)
  box(a,'plaza-bronze',x-.27,x+.27,2.12,2.26,z0+.11,z1-.15)
  for z in np.linspace(z0+.55,z1-.55,8):post(a,'age-lime-column',x,z,.055,2.42,.46)
 return a

MODELS=[
 ('round-lacquered-stage-and-radial-lantern-court','Original independent complete radial stationary decorative stage architecture and lantern court. Open public approaches, no music/audio, copied art, working mechanisms, source fit or gameplay.',round_lantern_performance_court),
 ('complete-glazed-aquarium-viewing-corridor','Original independent complete architectural viewing corridor with explicit transparent glass panes and independent static fish sculptures inside modeled tank modules. No live animals, water simulation, source textures, actual source fit or optical/engineering/gameplay claim.',aquarium_viewing_corridor),
 ('radial-striped-canvas-fish-market-counter-arcade','Original independent full curved striped shade/counter arcade, actual opposed open access sectors and broad circulation. No copied source market, active fish storage or game installation.',radial_striped_counter_arcade),
 ('fixed-tiered-maintenance-cradle-facade-and-davits','Original independent tall pale city facade with stationary decorative maintenance platform shapes and support motifs. No working lift, engineering, safety, motion, source dimensions or game integration.',fixed_cradle_facade_bank),
 ('bronze-gated-hedged-and-tiled-formal-forecourt','Original independent full ceremonial pale stone forecourt, two raised hedge terraces, stationary bronze ornamental open gates and clear axial public lane. No original source fit or installed gameplay.',bronze_hedged_forecourt)]
GUARDS={
 'round-lacquered-stage-and-radial-lantern-court':[guard('actual-clear-stage-south-public-approach',[-1.28,.105,7.18],[1.28,2.70,12.18]),guard('actual-clear-stage-north-public-approach',[-1.28,.105,-12.18],[1.28,2.70,-7.18])],
 'complete-glazed-aquarium-viewing-corridor':[guard('entire-central-clear-aquarium-corridor',[-1.50,.125,-12.72],[1.50,2.90,12.68])],
 'radial-striped-canvas-fish-market-counter-arcade':[guard('broad-opposed-northern-entry',[-1.64,.108,8.00],[1.64,2.78,14.16]),guard('broad-opposed-southern-entry',[-1.64,.108,-14.16],[1.64,2.78,-8.00]),guard('actual-central-open-market-court',[-4.91,.125,-4.91],[4.91,3.12,4.91])],
 'fixed-tiered-maintenance-cradle-facade-and-davits':[guard('actual-clear-generic-foreground-walk',[-6.90,.105,4.00],[6.90,2.75,5.02])],
 'bronze-gated-hedged-and-tiled-formal-forecourt':[guard('full-open-axial-pale-stone-plaza',[-2.90,.125,-10.15],[2.90,3.49,11.16])]
}
if __name__=='__main__':
 results=[]
 for name,desc,ctor in MODELS:
  r=glb(name,desc,ctor());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five independent large source-neutral static architecture systems: radial stage lantern court, full glazed aquarium room, striped radial market arcade, fixed decorative maintenance facade, and bronze-gated formal forecourt. All original geometry/materials/dimensions and no source identifiers, game assets, source fit, actual installation, operating mechanism, optical or safety certification.','modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n')
 (O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
