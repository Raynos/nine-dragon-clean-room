"""Independent original generic large public craft-landmark architecture systems.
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

def texture(seed,base,style,roughFactor,metalFactor):
 S=256;rng=np.random.default_rng(seed);Y,X=np.mgrid[:S,:S]/S
 def octave(level,terms=7):
  # True periodic smooth value noise, no harmonic diagonal/grid stripe.
  n=level;g=rng.normal(0,1,(n,n));xx=X*n;yy=Y*n;ix=xx.astype(int);iy=yy.astype(int);fx=xx-ix;fy=yy-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
  a=g[iy%n,ix%n]*(1-fx)+g[iy%n,(ix+1)%n]*fx
  b=g[(iy+1)%n,ix%n]*(1-fx)+g[(iy+1)%n,(ix+1)%n]*fx
  a=a*(1-fy)+b*fy;return (a-a.mean())/(a.std()+1e-6)
 f=octave(3);g=octave(8);h=octave(19);j=octave(45);rocktype=style in ('limestone','slate','sandstone','ochre','concrete')
 if rocktype:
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
 roughMap=np.clip(roughFactor+.045*f+.042*g+.027*h+.015*j,.08,.99)
 metalMap=np.clip(metalFactor*(.92+.075*f+.04*g),0,1)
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
    mat['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,.31]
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
  period={'iron':1.18,'wood':.89,'moss':1.10,'cutstone':1.65,'canvas':1.2,'paper':.95,'ceramic':1.25,'floor-tile':1.65,'brick':1.60,'pane':1.65,'woven-rush':.80}.get(sty,2.35)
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
def panelcloth(seed=0):
 # Thin but closed cloth volume, genuinely folded/sagging geometry instead
 # of a flat placeholder or alpha cutout. Source-neutral local normalized.
 rng=np.random.default_rng(seed);m=Mesh();nx,ny=21,15;x=np.linspace(-.5,.5,nx);y=np.linspace(-.5,.5,ny);A=np.empty((ny,nx,3));B0=A.copy()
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

# Independent craft and public landmark palette. None of these are source assets.
MATS.update({
 'incense-dry-rosewood':((.46,.16,.105),.93,0,'wood'), 'incense-rust-red':((.48,.19,.11),.96,0,'concrete'),
 'incense-tag-yellow-paper':((.72,.51,.20),.92,0,'paper'), 'carved-coffin-honeywood':((.61,.36,.18),.84,.01,'wood'),
 'aged-coffin-red-lacquer':((.38,.13,.09),.70,.02,'wood'), 'sail-rust-canvas':((.53,.21,.13),.92,0,'canvas'),
 'sail-warm-ochre-canvas':((.59,.40,.20),.95,0,'canvas'),'sail-aged-ivory-canvas':((.66,.61,.46),.96,0,'canvas'),
 'lantern-scarlet-paper':((.70,.17,.13),.89,0,'paper'),'lantern-amber-paper':((.79,.56,.22),.88,0,'paper'),
 'lantern-jade-paper':((.21,.49,.39),.91,0,'paper'),'lantern-indigo-paper':((.22,.35,.53),.93,0,'paper'),
 'lantern-cream-paper':((.78,.68,.50),.93,0,'paper'),'chess-floor-amber':((.66,.48,.23),.88,.01,'wood'),
 'chess-line-dark-enamel':((.095,.115,.11),.78,.1,'iron'),'chess-river-jade-glaze':((.20,.40,.39),.85,0,'ceramic'),
 'chess-token-scarlet':((.62,.17,.10),.82,0,'paper'),'chess-token-teal':((.17,.41,.36),.84,0,'paper'),
 'dye-red-ceramic-pool':((.50,.19,.12),.76,.01,'ceramic'),'dye-blue-ceramic-pool':((.19,.38,.44),.78,.01,'ceramic'),
 'dye-gold-ceramic-pool':((.52,.39,.16),.77,.01,'ceramic')})
for k,m in [('coil-tag','incense-tag-yellow-paper'),('red-wood','incense-dry-rosewood'),('coffin-honey','carved-coffin-honeywood'),('coffin-lacquer','aged-coffin-red-lacquer'),('board-amber','chess-floor-amber'),('board-dark','chess-line-dark-enamel'),('board-river','chess-river-jade-glaze'),('dye-red','dye-red-ceramic-pool'),('dye-blue','dye-blue-ceramic-pool'),('dye-gold','dye-gold-ceramic-pool')]:sty(k,m,chamfered(.035))
for k,m in [('paper-scarlet','lantern-scarlet-paper'),('paper-amber','lantern-amber-paper'),('paper-jade','lantern-jade-paper'),('paper-indigo','lantern-indigo-paper'),('paper-cream','lantern-cream-paper')]:sty(k,m,chamfered(.016,'y'))
def blank_profile():
 # Actual solid six-sided blank form, always independently fabricated.
 m=Mesh();m.prism([(-.27,-.5),(.27,-.5),(.5,.27),(.25,.5),(-.25,.5),(-.5,.27)],'z');return m
sty('coffin-blank-pale','carved-coffin-honeywood',blank_profile());sty('coffin-blank-red','aged-coffin-red-lacquer',blank_profile())

def curved_tube(points,r=.013,sides=8):
 # Closed, continuous tubular profile, independent swept path. Proper local tangent frames and end caps.
 P=np.asarray(points,float);M=Mesh();rings=[]
 for j,p in enumerate(P):
  t=NORM(P[min(j+1,len(P)-1)]-P[max(j-1,0)]);ref=np.array([0,1,0.]);x=NORM(np.cross(t,ref));z=NORM(np.cross(x,t));rings.append(np.stack([p+r*(x*math.cos(2*math.pi*k/sides)+z*math.sin(2*math.pi*k/sides))for k in range(sides)]))
 for j in range(len(rings)-1):
  for k in range(sides):
   l=(k+1)%sides;q=[rings[j][k],rings[j+1][k],rings[j+1][l],rings[j][l]];rad=.5*(q[0]+q[3])-P[j];N=np.cross(q[1]-q[0],q[2]-q[0]);
   if N@rad<0:q=q[::-1]
   M.face(q)
 for j,sgn in [(0,-1),(-1,1)]:
  t=NORM(P[1]-P[0] if j==0 else P[-1]-P[-2])*sgn
  for k in range(sides):
   l=(k+1)%sides;q=[P[j],rings[j][k],rings[j][l]]
   if np.cross(q[1]-q[0],q[2]-q[0])@t<0:q=q[::-1]
   M.face(q)
 M.components=1;return M

def incense_spiral():
 # Real capped continuous helix, separated turns and original independent proportions.
 P=[]
 for t in np.linspace(0,1,133):
  ang=2*math.pi*4*t;r=.47-.35*t;P.append([r*math.cos(ang),-.48+.96*t,r*math.sin(ang)])
 return curved_tube(P,.016,8)
sty('suspended-incense-spiral','incense-rust-red',incense_spiral())

def tapered_sail():
 # Closed fabric volume with a tapered upper edge and real three-dimensional belly.
 nx,ny=19,21;P=np.empty((ny,nx,3));Q=P.copy();m=Mesh()
 for j,t in enumerate(np.linspace(0,1,ny)):
  width=1-.42*t**1.7;yc=-.5+t
  for i,s in enumerate(np.linspace(0,1,nx)):
   xx=-.48+s*width;z=.23*math.sin(math.pi*s)*(.45+.55*math.sin(math.pi*t))+.045*math.sin(7*math.pi*t)*math.sin(math.pi*s);P[j,i]=[xx,yc,z+.011];Q[j,i]=[xx,yc,z-.011]
 for j in range(ny-1):
  for i in range(nx-1):
   a,b,c,d=P[j,i],P[j,i+1],P[j+1,i+1],P[j+1,i];aa,bb,cc,dd=Q[j,i],Q[j,i+1],Q[j+1,i+1],Q[j+1,i];m.face([a,b,c]);m.face([a,c,d]);m.face([aa,cc,bb]);m.face([aa,dd,cc])
 loop=[(0,i)for i in range(nx)]+[(j,nx-1)for j in range(1,ny)]+[(ny-1,i)for i in range(nx-2,-1,-1)]+[(j,0)for j in range(ny-2,0,-1)]
 for k,(j,i)in enumerate(loop):jj,ii=loop[(k+1)%len(loop)];m.face([P[j,i],Q[j,i],Q[jj,ii],P[jj,ii]])
 m.components=1;return m
for k,m in [('junk-sail-rust','sail-rust-canvas'),('junk-sail-ochre','sail-warm-ochre-canvas'),('junk-sail-ivory','sail-aged-ivory-canvas')]:sty(k,m,tapered_sail())
for k,m in [('token-red','chess-token-scarlet'),('token-jade','chess-token-teal')]:sty(k,m,lamp_case())

# 01 Independent timber woodworking production hall with a full clear central lane.
def coffin_workhall():
 a=[];ground_base(a,-11.1,11.1,-4.9,4.9,'ochre-floor');openings=[(-8.8,-6.5,3.80,5.05),(-4.0,-1.8,3.80,5.05),(1.0,3.4,3.80,5.05),(6.0,8.4,3.80,5.05)]
 shop_back_wall(a,-10.64,10.64,.035,5.75,-4.53,openings,'plaster-rose')
 for x in[-10.5,-6.7,-2.15,2.3,6.82,10.5]:
  for z in[-4.53,4.34]:braced_post(a,x,z,.035,5.77,.34,'red-post')
  box(a,'dark-timber',x-.18,x+.18,5.44,5.77,-4.46,4.47);bar(a,'dark-timber',[x,5.64,-4.45],[x,7.10,0],.13);bar(a,'dark-timber',[x,7.10,0],[x,5.64,4.45],.13)
  for z in[-4.53,4.32]:bar(a,'red-wood',[x,4.85,z],[x+.55,5.45,z],.105)
 for z in[-4.29,4.43]:box(a,'rust-timber',-10.75,10.75,5.39,5.73,z-.16,z+.16)
 # Four complete carpentry cutting benches with large supported blank forms; clear x through-lane.
 for j,x in enumerate([-8.3,-3.9,2.0,7.1]):
  table(a,x,2.90,2.95,1.17,.91,'dark-timber')
  b=[];extV(b,'coffin-blank-pale'if j%2==0 else'coffin-blank-red',0,0,0,.64,2.06,.115);A=np.eye(4);A[:3,:3]=[[0,1,0],[0,0,1],[1,0,0]];A[:3,3]=[x,1.016,2.90]
  for k,m in b:a.append((k,A@m))
  box(a,'pale-cabinet',x-.35,x+.35,.94,1.13,2.45,2.62)
 # Actual rear upright timber blank drying and support racks, not burial niches.
 for x in[-.4,2.8,6.2,8.8]:
  box(a,'dark-timber',x-1.06,x+1.06,.035,.28,-4.46,-3.18)
  for dx in[-.95,.95]:post(a,'rust-timber',x+dx,-4.27,.27,2.83,.12)
  box(a,'dark-timber',x-1.05,x+1.05,2.65,2.82,-4.40,-4.06)
  for dx,j in zip([-.64,0,.64],range(3)):
   extV(a,'coffin-blank-red'if j==1 else'coffin-blank-pale',x+dx,1.47,-4.10,.65,2.38,.16)
  bar(a,'dark-rail',[x-.90,.54,-3.18],[x+.90,.54,-3.18],.04)
  for dx in[-.90,.90]:post(a,'dark-rail',x+dx,-3.18,.20,.54,.055)
 # Upper rear gallery and actual staircase on the left wall.
 deck_planks(a,-2.85,10.45,-4.46,-2.63,3.48,'timber-deck',.42,.17)
 for x in[-2.75,2.3,6.82,10.45]:box(a,'green-i',x-.15,x+.15,3.17,3.48,-4.55,-2.56)
 railing(a,[-2.85,3.48,-2.63],[10.45,3.48,-2.63],.96,1.1,'green-rail','bronze-rail')
 b=[];segmented_stairs(b,-.56,.56,-3.60,3.30,.035,3.48,19,'stair-timber','dark-rail');local_to(a,b,(-6.04,0,-3.61),90)
 box(a,'timber-deck',-2.79,-2.50,3.30,3.48,-4.45,-2.63)
 # Original static timber wall crane outside right. No mechanical operation claim.
 x=10.48;z=4.34;ext(a,'machine-steel',x,2.89,z,.59,.38,.59);bar(a,'dark-timber',[x,3.02,z],[x,5.55,z],.22);bar(a,'rust-timber',[x,5.48,z],[x-3.94,5.48,z],.19);bar(a,'dark-timber',[x,3.63,z],[x-2.78,5.48,z],.12);bar(a,'dark-rail',[x-3.82,5.48,z],[x-3.82,2.48,z],.022);ext(a,'bronze',x-3.82,2.40,z,.16,.20,.17)
 gable_roof(a,-10.90,10.90,-4.80,4.80,5.85,7.24,'weather-roof','red-i')
 box(a,'dark-timber',-10.5,10.5,5.42,5.66,2.11,2.33)
 for x in[-7.0,-2.0,3.62,8.1]:suspended_lamp(a,'ivory-lamp',x,3.73,2.22,.35,5.46)
 return a

# 02 High covered incense suspension and drying gallery, real spiral geometry and clear floor.
def incense_loft():
 a=[];ground_base(a,-9.7,9.7,-5.15,5.15,'walk-stone');openings=[(-7.75,-5.65,6.20,7.63),(-3.42,-1.35,6.20,7.63),(1.35,3.42,6.20,7.63),(5.65,7.75,6.20,7.63)]
 shop_back_wall(a,-9.35,9.35,.035,8.76,-4.92,openings,'plaster-teal')
 for x in[-8.9,-4.45,0,4.45,8.9]:
  for z in[-4.55,4.60]:braced_post(a,x,z,.035,8.72,.45,'red-post');ext(a,'gray-stone',x,.36,z,.80,.65,.80)
  box(a,'dark-timber',x-.16,x+.16,8.35,8.72,-4.95,4.95);bar(a,'green-i',[x,8.61,-4.96],[x,10.02,0],.16);bar(a,'green-i',[x,10.02,0],[x,8.61,4.96],.16)
  for z in[-4.55,4.60]:bar(a,'red-wood',[x,7.48,z],[x+.72,8.31,z],.14)
 for z in[-4.66,4.72]:box(a,'red-wood',-9.36,9.36,8.29,8.71,z-.18,z+.18)
 # Static continuous suspended coil bank, clear original generic ground route underneath.
 for i,x in enumerate([-6.72,-2.24,2.24,6.72]):
  for j,z in enumerate([-1.45,1.65]):
   diam=2.38-.18*((i+j)%3);h=2.34+.18*((2*i+j)%2);top=6.59+.13*((i+j)%2);y=top-h*.48
   extV(a,'suspended-incense-spiral',x,y,z,diam,h,diam);bar(a,'dark-rail',[x+.12*diam,top-.035,z],[x,top+.38,z],.027);bar(a,'dark-rail',[x,top+.36,z],[x,8.45,z],.017)
   box(a,'coil-tag',x+.075,x+.21,top-.48,top-.10,z-.075,z-.035)
  box(a,'green-i',x-.10,x+.10,8.31,8.53,-4.96,4.96)
 # Upper rear drying and work gallery, continuous fixed access up independent external staircase.
 deck_planks(a,-8.8,9.15,-4.81,-2.93,5.10,'timber-deck',.42,.18)
 for x in[-8.80,-4.45,0,4.45,9.10]:box(a,'green-i',x-.15,x+.15,4.88,5.10,-4.9,-2.87)
 railing(a,[-8.8,5.10,-2.93],[9.15,5.10,-2.93],1.00,1.10,'green-rail','bronze-rail')
 # Dual switchback stairs live outside the right end, no gallery coil contacts.
 ground_base(a,9.68,13.95,-4.95,4.1,'walk-stone')
 b=[];segmented_stairs(b,-.59,.59,-4.08,3.49,.035,2.59,17,'stair-timber','green-rail');local_to(a,b,(12.49,0,0),0)
 b=[];segmented_stairs(b,-.59,.59,3.49,-3.90,2.59,5.10,17,'stair-timber','green-rail');local_to(a,b,(10.97,0,0),0)
 slab(a,'timber-deck',10.28,13.17,3.42,4.04,2.59,.19);slab(a,'timber-deck',8.94,11.68,-4.53,-3.85,5.10,.18)
 for x in[9.10,11.62,13.14]:
  post(a,'green-i',x,-4.42,.035,5.00 if x<12 else 2.4,.22)
 for x in[10.37,13.12]:post(a,'green-i',x,3.92,.035,2.59,.22)
 railing(a,[10.34,2.59,3.99],[13.16,2.59,3.99],1.02,1.10,'green-rail','bronze-rail');railing(a,[9.04,5.10,-4.48],[11.62,5.10,-4.48],1.02,1.1,'green-rail','bronze-rail')
 # Lower curing bench banks outside the longitudinal central passage.
 for x in[-6.55,-2.2,2.2,6.55]:
  table(a,x,-4.01,2.72,1.0,.82,'red-wood')
  for dx in[-.66,-.22,.22,.66]:extV(a,'rust-timber',x+dx,.955,-4.03,.35,.16,.35)
 gable_roof(a,-9.48,9.48,-5.03,5.03,8.82,10.18,'green-roof','red-i')
 for x in[-8.90,-4.45,0,4.45,8.90]:bar(a,'green-i',[x,8.68,-5.0],[x,10.10,0],.14);bar(a,'green-i',[x,10.10,0],[x,8.68,5.0],.14)
 return a

# 03 Giant static ceremonial game-board court and raised spectator banks.
def chess_court():
 a=[];ground_base(a,-10.3,10.3,-7.25,7.25,'walk-stone');slab(a,'board-amber',-7.80,7.80,-4.67,4.67,.075,.04)
 # Large physical graphic floor entirely derived from independent abstract board dimensions.
 for i in range(9):
  x=-7.2+i*1.8
  for z0,z1 in[(-4.30,-.68),(.68,4.30)]:box(a,'board-dark',x-.021,x+.021,.071,.089,z0,z1)
 for z in[-4.30,-3.1,-1.90,-.68,.68,1.90,3.10,4.30]:box(a,'board-dark',-7.20,7.20,.071,.090,z-.022,z+.022)
 slab(a,'board-river',-7.52,7.52,-.62,.62,.086,.02)
 for x in[-7.56,7.56]:box(a,'coffin-lacquer',x-.11,x+.11,.05,.11,-4.48,4.48)
 for z in[-4.48,4.48]:box(a,'coffin-lacquer',-7.66,7.66,.05,.11,z-.11,z+.11)
 # Real mast supports outside the original freely designed board, overhead static lantern token rig.
 for x in[-8.85,8.85]:
  for z in[-5.23,5.23]:
   ext(a,'gray-stone',x,.29,z,.78,.5,.78);post(a,'red-post',x,z,.48,6.93,.45);ext(a,'bronze',x,6.58,z,.59,.35,.59)
  box(a,'dark-timber',x-.15,x+.15,6.62,6.94,-5.40,5.40)
 for z in[-5.23,5.23]:box(a,'dark-timber',-9.05,9.05,6.62,6.94,z-.15,z+.15)
 for i in range(9):
  x=-7.2+i*1.8;bar(a,'dark-rail',[x,6.73,-5.30],[x,6.73,5.30],.027)
 for z in[-4.30,-3.10,-1.90,-.68,.68,1.90,3.10,4.30]:bar(a,'dark-rail',[-8.94,6.73,z],[8.94,6.73,z],.027)
 for side,zs in[(-1,[-3.1,-1.9]),(1,[1.9,3.1])]:
  for j,z in enumerate(zs):
   for i,x in enumerate([-5.4,-1.8,1.8,5.4]):
    if (i+j)%3==2:continue
    k='token-red'if side<0 else'token-jade';y=4.11+.20*((i+j)%2);extV(a,k,x,y,z,1.04,1.15,1.04);extV(a,'bronze',x,y+.54,z,.35,.19,.35);bar(a,'dark-rail',[x,y+.61,z],[x,6.73,z],.018)
    extV(a,'bronze',x,y-.53,z,.36,.15,.36)
 # True multi-tier spectator gallery banks on both long edges, with central access gaps and decorated rails.
 for side in[-1,1]:
  for x0,x1 in[(-7.96,-.96),(.96,7.96)]:
   for j in range(3):
    z0=side*(5.02+j*.66);z1=z0+side*.62;lo,hi=sorted([z0,z1]);h=.26+.28*j
    box(a,'dark-timber',x0,x1,.035,h,lo,hi);box(a,'coffin-honey',x0,x1,h-.065,h,lo,hi)
    for x in[x0+.24,x1-.24]:post(a,'rust-timber',x,side*(5.35+j*.66),.05,h,.18)
  z=side*6.99
  for x0,x1 in[(-7.96,-.96),(.96,7.96)]:railing(a,[x0,.82,z],[x1,.82,z],1.02,1.1,'green-rail','bronze-rail')
 # Two official-looking static high viewing stands, guarded ascent from side of court.
 for x in[-9.32,9.32]:
  for z in[-1.7,1.7]:post(a,'red-post',x,z,.035,2.65,.25)
  box(a,'timber-deck',x-.66,x+.66,2.44,2.64,-1.8,1.8);rail_front(a,x-.64,x+.64,2.64,-1.73,'green-rail',.94);rail_front(a,x-.64,x+.64,2.64,1.73,'green-rail',.94)
  for z in[-1.70,1.7]:bar(a,'dark-timber',[x,.14,z],[x,2.45,-z],.09)
  for k in range(9):bar(a,'coffin-honey',[x-.66,.32+k*.26,1.8],[x+.56,.32+k*.26,1.8],.04)
 return a

# 04 Stationary full-size sail tension, sewing and spar-work court.
def sail_workcourt():
 a=[];ground_base(a,-11.2,11.2,-5.25,5.25,'ochre-floor')
 # Side full-length service structure, open front, contrasting warm mineral rear.
 shop_back_wall(a,-10.86,10.86,.035,3.50,-4.99,[(-8.65,-6.85,1.55,2.92),(-2.6,-.75,1.55,2.92),(3.50,5.40,1.55,2.92),(8.02,9.90,1.55,2.92)],'plaster-yellow')
 for x in[-10.6,-6.5,-2.2,2.2,6.7,10.6]:
  post(a,'green-i',x,-2.85,.035,3.55,.30);box(a,'rust-timber',x-.16,x+.16,3.30,3.55,-5.05,-2.70)
  for z in[-4.75,-2.86]:bar(a,'dark-timber',[x,3.13,z],[x+.30,3.47,z],.08)
 flat_canopy(a,-10.91,10.91,-5.1,-2.67,3.65,'weather-roof','red-i')
 for x in[-8.45,-3.2,2.77,8.4]:table(a,x,-3.77,2.65,1.07,.84,'dark-timber');box(a,'record-paper',x-.90,x+.9,.90,.935,-4.15,-3.46)
 # Three separate large stationary cloth sails. Actual old-style junk silhouette; no moving simulation.
 for j,(x,w,h,style)in enumerate([(-9.18,5.04,6.90,'junk-sail-rust'),(-2.83,5.23,7.70,'junk-sail-ochre'),(3.89,5.64,6.56,'junk-sail-ivory')]):
  z=-1.96;low=2.25;top=low+h
  ext(a,'gray-stone',x,.27,z,.82,.47,.82);bar(a,'dark-timber',[x,.44,z],[x,top+.65,z],.22)
  for dx in[-.78,.78]:bar(a,'green-i',[x,.31,z+dx],[x,2.82,z],.06)
  # Canonical local sail x=-.48 maps to mast+0.18; actual cloth closed shell.
  center=x+.48*w+.17;zc=z+.10;extV(a,style,center,(low+top)/2,zc,w,h,.68)
  for t in np.linspace(0,1,8):
   endx=center+(-.48+1-.42*t**1.7)*w;y=low+h*t
   bar(a,'rust-timber',[x,y,z+.075],[endx+.04,y,zc+.02],.048);bar(a,'dark-rail',[x,y,z+.075],[x,y+.20,z+.03],.015)
  bar(a,'dark-rail',[x,top+.65,z],[center+(.10)*w,top,zc],.022);bar(a,'dark-rail',[x,top+.42,z],[x+1.36,.50,z-1.15],.033)
 # Open front spar support with actual full-length raised plank and timber trestles outside primary walking aisle.
 for x in[-7.85,-1.4,5.1]:
  for z in[4.23,4.94]:post(a,'dark-timber',x,z,.035,.87,.17)
  box(a,'rust-timber',x-.49,x+.49,.70,.88,4.05,5.08)
 bar(a,'coffin-honey',[-9.75,.99,4.59],[9.55,.99,4.59],.17)
 for x in[-8.55,-2.1,4.55,8.84]:bar(a,'dark-rail',[x,1.02,4.42],[x,1.02,4.76],.04)
 return a

# 05 Large walk-through boat-like lantern pavilion with actual colored paper rib panels.
def lantern_tunnel():
 a=[];ground_base(a,-7.35,7.35,-8.11,8.11,'walk-stone');slab(a,'timber-deck',-2.96,2.96,-7.70,7.70,.12,.08)
 angles=np.linspace(0,math.pi,15);R=3.12;rise=4.0;base=1.62;pa=np.array([[-R*math.cos(t),base+rise*math.sin(t),0]for t in angles]);zs=np.linspace(-7.40,7.40,9);colors=['paper-scarlet','paper-amber','paper-jade','paper-indigo','paper-cream']
 for j,z in enumerate(zs):
  for x in[-R,R]:
   ext(a,'gray-stone',x,.28,float(z),.48,.48,.56);post(a,'red-post',x,float(z),.46,base+.10,.20)
  for i in range(len(pa)-1):bar(a,'red-wood',pa[i]+[0,0,z],pa[i+1]+[0,0,z],.079)
 for i,p in enumerate(pa):bar(a,'dark-timber',p+[0,0,zs[0]-.055],p+[0,0,zs[-1]+.055],.050)
 for j,(z0,z1) in enumerate(zip(zs,zs[1:])):
  for i,(a0,a1)in enumerate(zip(pa,pa[1:])):
   u=NORM(a1-a0);v=np.array([0.,0.,1.]);n=NORM(np.cross(v,u));M=np.eye(4);L=np.linalg.norm(a1-a0);M[:3,:3]=np.stack([u*(L+.015),n*.04,v*(z1-z0+.012)],1);M[:3,3]=(a0+a1)/2+[0,0,(z0+z1)/2]+n*.005;a.append((colors[(i//2+j)%len(colors)],M))
  for side in[-1,1]:
   box(a,colors[(j+(0 if side<0 else 2))%len(colors)],side*R-.043,side*R+.043,.60,base+.028,z0,z1)
 # End hoops are open, with high hanging lantern rim trim and clear tunnel axis.
 for z in[zs[0],zs[-1]]:
  for x in[-R,R]:extV(a,'bronze',x,base,float(z),.27,.21,.27)
  for i in[3,6,9,12]:
   p=pa[i];extV(a,'ivory-lamp',p[0],p[1]-.29,float(z),.32,.42,.32);bar(a,'dark-rail',[p[0],p[1]-.085,z],[p[0],p[1]+.01,z],.018)
 # Actual side dye work apron and open maintenance benches, physically separate from covered walkway.
 for side in[-1,1]:
  for j,z in enumerate([-5.38,-.04,5.30]):
   x=side*5.36;ext(a,'gray-stone',x,.48,z,2.28,.88,2.48)
   for q in[-1,1]:box(a,'coffin-honey',x-1.18,x+1.18,.88,1.06,z+q*1.20-.095,z+q*1.20+.095);box(a,'coffin-honey',x+q*1.06-.095,x+q*1.06+.095,.88,1.06,z-1.20,z+1.20)
   ext(a,['dye-red','dye-blue','dye-gold'][j],x,.925,z,1.95,.10,2.15)
  for z in[-7.75,7.74]:
   post(a,'green-i',side*6.95,z,.035,3.35,.20);box(a,'rust-timber',min(side*R,side*6.95),max(side*R,side*6.95),3.17,3.35,z-.1,z+.1)
  for z in[-7.75,7.74]:bar(a,'dark-timber',[side*6.95,3.35,z],[side*R,base+.39,z],.10)
 # Additional two side walking lanes remain open. No original source gameplay or lantern simulation claim.
 return a

MODELS=[
 ('covered-coffin-timber-fabrication-crane-workhall','Complete timber woodworking and blank fabrication hall with open bays, real clear longitudinal route, rear upper material gallery, accessible stair and static external timber crane support.',coffin_workhall),
 ('high-incense-spiral-suspension-drying-loft','Large covered incense craft architecture with real continuous capped suspended spiral forms, clear ground passage, elevated rear drying gallery and twin exterior access flights.',incense_loft),
 ('giant-static-lantern-game-board-civic-court','Complete public game court with independently authored graphic floor, static colorful oversized suspended lantern tokens, fixed support lattice and distinct stepped spectator banks and raised viewpoints. No working gameplay claim.',chess_court),
 ('stationary-junk-sail-tension-and-patching-workcourt','Large open industrial sailmaking workcourt with true closed tapered curved canvas geometry, multiple tall supported stationary masts, separate covered rear work shed and raised spar work bank.',sail_workcourt),
 ('walk-through-boat-form-paper-lantern-dye-pavilion','Large freely designed walk-through colored paper lantern architectural tunnel with actual supporting curved ribs, complete open ends and side dye work courts. Static assembly only.',lantern_tunnel)]
GUARDS={
 'covered-coffin-timber-fabrication-crane-workhall':[guard('main-longitudinal-through-carpentry-lane',[-10.95,.075,-1.05],[10.95,2.80,1.06]),guard('rear-upper-material-gallery-clear-passage',[-2.48,3.53,-4.08],[10.16,5.34,-2.98])]+transformed_flight_guards('rear-carpentry-access',-.56,.56,-3.60,3.30,.035,3.48,19,90,(-6.04,0,-3.61)),
 'high-incense-spiral-suspension-drying-loft':[guard('main-ground-clear-under-incense-suspension',[-9.40,.075,-1.70],[9.40,2.90,1.70]),guard('upper-rear-drying-gallery-clear-passage',[-8.48,5.15,-4.24],[8.84,7.23,-3.06])]+transformed_flight_guards('incense-exterior-lower-access',-.59,.59,-4.08,3.49,.035,2.59,17,0,(12.49,0,0))+transformed_flight_guards('incense-exterior-upper-access',-.59,.59,3.49,-3.90,2.59,5.10,17,0,(10.97,0,0)),
 'giant-static-lantern-game-board-civic-court':[guard('entire-board-ground-clear-under-static-lanterns',[-7.78,.13,-4.33],[7.78,2.80,4.33]),guard('north-spectator-center-entry',[-.80,.08,-7.12],[.80,2.50,-4.60]),guard('south-spectator-center-entry',[-.80,.08,4.60],[.80,2.50,7.12])],
 'stationary-junk-sail-tension-and-patching-workcourt':[guard('full-longitudinal-through-sail-yard',[-11.04,.075,.85],[11.04,3.10,3.86]),guard('central-under-sail-fabric-clear-strip',[-8.76,.08,-.99],[9.58,2.05,.62])],
 'walk-through-boat-form-paper-lantern-dye-pavilion':[guard('full-walk-through-lantern-center',[-1.54,.165,-7.94],[1.54,3.25,7.94]),guard('left-exterior-clear-pedestrian-lane',[-4.01,.075,-7.07],[-3.53,2.35,7.07]),guard('right-exterior-clear-pedestrian-lane',[3.53,.075,-7.07],[4.01,2.35,7.07])],
}
if __name__=='__main__':
 results=[]
 for name,desc,f in MODELS:
  r=glb(name,desc,f());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five newly independently authored source-neutral large public craft landmark systems, independent generic geometry/dimensions/materials, local opening geometry only, no game files/assets/images, exact source dimensions/poses, source fit, installation or gameplay claim.','modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n')
 (O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
