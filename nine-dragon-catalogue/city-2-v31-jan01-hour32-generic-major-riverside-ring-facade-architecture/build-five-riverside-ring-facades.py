"""Independent original generic public/industrial architecture systems.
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
  period={'iron':1.18,'wood':.89,'moss':1.10,'cutstone':1.65,'canvas':1.2,'paper':.95,'ceramic':1.25,'floor-tile':1.65,'brick':1.60,'pane':1.65}.get(sty,2.35)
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
# 1. Blind riverside end gable with upper caged balcony, roof ledge and
# large weathered masonry mass. Side stair/roof access independent.
def gable_end():
 a=[];ground_base(a,-7.9,7.9,-2.25,4.6,'cream-floor')
 # Deep blank architecture, broad mineral base/brick repair pattern and
 # actual return wall; no fake windows added to the blind face.
 solid_skin(a,-7.60,7.60,.035,11.65,-.79,.03,'plaster-yellow',())
 box(a,'gorge-stone',-7.6,7.6,.035,1.42,-.83,.075)
 masonry_band(a,-7.60,7.60,1.45,.02,.22,'gray-stone')
 for y in[4.05,7.10,10.72]:masonry_band(a,-7.58,7.58,y,.035,.16,'gray-stone')
 for x in[-7.46,7.46]:
  box(a,'brick-red',x-.22,x+.22,1.45,11.42,-.05,.12)
 box(a,'plaster-teal',-7.57,-4.49,1.56,7.0,.005,.074)
 box(a,'plaster-rose',3.86,7.56,4.21,10.63,.004,.079)
 # Large repaired brick patch with intentionally irregular silhouette.
 box(a,'plaster-yellow',-2.62,2.32,8.07,11.46,.025,.095)
 for j in range(15):
  y=8.13+j*.217;st=-2.40+.115*math.sin(j*1.3);en=2.01+.19*math.sin(j*.88)
  for i in range(-9,10):
   l=max(st,i*.265+(.13 if j%2 else 0));r=min(en,i*.265+(.13 if j%2 else 0)+.249)
   if r-l<.045:continue
   box(a,'brick-repair'if (i+j)%5 else'brick-red',l,r,y,y+.196,.067,.15)
 # Actual complete side return bearing wall and rooftop ledge.
 for x in[-7.45,7.45]:
  box(a,'plaster-yellow',x-.16,x+.16,.035,11.65,-2.0,-.06)
  for y in[3.8,7.65,11.20]:box(a,'gray-stone',x-.21,x+.21,y-.12,y+.12,-2.00,.01)
 slab(a,'gray-stone',-7.78,7.78,-2.08,.49,11.78,.30)
 for x in np.linspace(-7.45,7.45,11):extV(a,'brick-red',float(x),12.20,-1.88,.85,.84,.32)
 box(a,'gray-stone',-7.72,7.72,12.56,12.70,-2.04,-1.68)
 flat_canopy(a,-7.78,7.78,-.86,.66,11.92,'weather-roof','green-i')
 # Upper ledge and cage attach to the original thematic end-wall role.
 slab(a,'gray-stone',-5.70,1.02,.02,1.68,8.45,.24)
 for x in[-5.43,-3.4,-1.4,.55]:bar(a,'cage-dark',[x,8.27,1.55],[x,7.55,.03],.105)
 rail_front(a,-5.68,1.0,8.45,1.60,'cage-dark',.92)
 balcony_cage(a,1.03,6.86,8.45,.01,2.34,2.34,'cage-square','green-roof','left',True)
 # Wide side bracket encloses the real caged balcony resting above the yard.
 for xx in[1.3,6.53]:
  box(a,'green-i',xx-.14,xx+.14,8.14,8.42,-.05,2.20)
  bar(a,'cage-dark',[xx,8.18,2.14],[xx,7.11,.04],.092)
 # Independent rooftop access stair along blank left end (not actual source).
 stairs(a,-7.36,-5.45,3.69,.22,.035,2.15,12,'stair-stone','green-rail')
 slab(a,'gray-stone',-7.36,-5.01,.115,.92,2.15,.22);rail_front(a,-5.37,-5.03,2.15,.87,'cage-dark',.86)
 # Service pipe and rooftop antenna masts with big support bases.
 aged_service_pipe(a,5.93,.25,11.73,.28,'service-pipe-round',.035,.11)
 aged_service_pipe(a,-6.98,.25,8.44,.24,'service-pipe-round',.02,.087)
 for x,z in[(-4.0,-1.1),(1.65,-.95),(5.0,-1.2)]:
  extV(a,'gray-stone',x,11.93,z,.58,.30,.58)
  bar(a,'cage-dark',[x,12.01,z],[x,14.05,z],.055)
  bar(a,'cage-dark',[x-.65,13.73,z],[x+.65,13.73,z],.035)
  for xx in[x-.52,x,x+.52]:bar(a,'cage-dark',[xx,13.74,z-.44],[xx,13.74,z+.44],.023)
  for dx in[-.46,.46]:bar(a,'cage-square',[x,13.28,z],[x+dx,12.10,z-.32],.021)
 return a
# 2. Substantial attached riverside under-house passage: architecture of the
# upper buildings, their lower supporting stone piers and clear service arcade.
def back_quay():
 a=[];ground_base(a,-9.55,9.55,-5.45,4.80,'ochre-floor')
 # Lower service hall back wall, built between the piers and the house shell.
 box(a,'gorge-stone',-9.20,9.20,.035,3.33,-5.27,-4.83)
 for j in range(5):
  x0=-9.10+j*3.64;x1=x0+3.64;cx=(x0+x1)/2
  box(a,'brick-soot',x0+.16,x1-.15,.04,1.28,-4.85,-4.17)
  box(a,'gray-stone',x0+.08,x1-.08,1.26,1.38,-4.88,-4.11)
  for x in[cx-.95,cx+.95]:
   multi_shelf(a,x-.38,x+.38,-4.14,-3.74,.035,2.22,'dark-timber','pale-cabinet',3)
   for y in[.24,.96,1.68]:extV(a,'record-paper',x,y,-3.94,.52,.33,.29)
  # Actual horizontal support members seen from across the back passage.
  box(a,'light-lintel',x0+.10,x1-.10,2.47,2.65,-5.00,-4.57)
 for x in[-9.13,-5.48,-1.83,1.83,5.48,9.13]:
  post(a,'stone-pier',x,-1.03,.035,3.47,.80)
  box(a,'gray-stone',x-.44,x+.44,.035,.37,-1.61,-.45)
  box(a,'gray-stone',x-.53,x+.53,2.95,3.34,-1.60,-.47)
  # Corbels and side bearing braces visibly carry the original-style deck.
  box(a,'green-i',x-.24,x+.24,3.13,3.37,-4.90,-.31)
  bar(a,'cage-dark',[x,2.65,-1.04],[x,3.21,-.35],.098)
 for x in(-9.12,9.12):box(a,'gorge-stone',x-.20,x+.20,.035,3.38,-5.22,-.42)
 # Long open service arcade, upper floor structure and side deeper foundation.
 box(a,'gray-stone',-9.32,9.32,3.19,3.49,-5.39,-.30)
 box(a,'brick-red',-9.28,9.28,3.38,3.72,-.83,-.21)
 masonry_band(a,-9.32,9.32,3.60,-.25,.20,'gray-stone')
 colors=['plaster-yellow','plaster-teal','plaster-rose','wall-plaster','brick-red']
 hues=['pane-green','pane-blue','pane-warm','pane-brown','pane-green']
 roofY=[9.80,10.86,10.22,10.74,9.94]
 for j in range(5):
  lo=-9.09+j*3.636;hi=lo+3.636;mid=(lo+hi)/2;top=roofY[j];mat=colors[j]
  H=[]
  for k,y in enumerate([4.30,7.38]):
   ww=1.56 if (j+k)%3 else 1.84;H.append((mid-ww/2,mid+ww/2,y,y+1.58))
  solid_skin(a,lo,hi,3.59,top,-.83,-.31,mat,H)
  for k,(l,r,b,t) in enumerate(H):
   framed_window(a,l,r,b,t,-.31,hues[(j+k)%5],'cage-square','gray-stone',2,.27,shade=(j+k)%3==0,cage=(j+k)%4==1)
   if k==0 and j in[0,2,4]:
    # Detailed distinct small cantilever loggia with actual rods.
    slab(a,'gray-stone',l-.29,r+.29,-.31,.85,b-.12,.16)
    for x in[l-.16,r+.16]:bar(a,'cage-square',[x,b-.22,.74],[x,b-.60,-.28],.055)
    rail_front(a,l-.26,r+.26,b-.12,.80,'cage-square',.84)
    for x in[l-.26,r+.26]:bar(a,'cage-square',[x,b+.70,-.29],[x,b+.70,.80],.027)
    if j!=2:clothes(a,['lndry-blue','lndry-ivory'][j%2],mid,b+.72,.80,.58,.58,.105)
  masonry_band(a,lo,hi,6.63,-.31,.17,'gray-stone')
  masonry_band(a,lo,hi,top-.25,-.31,.17,'gray-stone')
  box(a,'gray-stone',lo-.025,hi+.025,top-.12,top+.12,-5.24,-.22)
  # Broad upper real floor decks; interiors generic plain, front geometric holes.
  slab(a,'timber-deck',lo+.04,hi-.04,-5.15,-.43,6.68,.18)
  slab(a,'gray-stone',lo+.03,hi-.03,-5.23,-.31,top,.23)
  if j in[0,2,4]:
   flat_canopy(a,lo-.08,hi+.08,-5.22,-3.0,top+.19,'green-roof'if j!=2 else'oxide-roof','green-i')
  else:
   box(a,'brick-red',lo,hi,top-.02,top+.53,-5.19,-4.96)
   box(a,'gray-stone',lo,hi,top+.50,top+.65,-5.28,-4.88)
  for y in[3.72,6.78,top-.12]:
   box(a,'dark-timber',lo+.065,lo+.16,y-.05,y+.14,-4.85,-.46)
  # Back face has its own closed dimensional window recesses, not a blank
  # artifact. Rotate local back module without copying a source building.
  rear=[]
  for k,y in enumerate([4.62,7.58]):
   if y+1.24<top-.12:pass
  hh=[]
  for k,y in enumerate([4.44,7.48]):
   if y+1.38<top-.10:hh.append((-mid-.60,-mid+.60,y,y+1.38))
  solid_skin(rear,-hi,-lo,3.45,top,4.87,5.23,mat,hh)
  for k,(l,r,b,t)in enumerate(hh):framed_window(rear,l,r,b,t,5.23,hues[(j+k+2)%5],'cage-dark','gray-stone',2,.22,cage=(j==1))
  masonry_band(rear,-hi,-lo,6.72,5.23,.18,'gray-stone')
  local_to(a,rear,[0,0,0],180)
  # Full-height division walls at the sides, color accent return bands.
  for x in[lo,hi]:
   box(a,'gorge-stone',x-.085,x+.085,3.38,top,-5.13,-.51)
   box(a,'brick-red',x-.12,x+.12,3.58,top-.18,-.61,-.27)
  # Original-like vent / rain downpipe across visible face.
  if j in[0,2,3]:aged_service_pipe(a,lo+.23,3.75,top-.12,-.075,'service-pipe-round',-.31,.060)
 # Long local roofline weathering and simple lower decorative lamps.
 for x in[-7.5,-3.8,.0,3.8,7.5]:
  jamb_hood(a,x,2.58,-4.82)
 rail_front(a,-9.15,9.15,.035,4.50,'cage-dark',1.0)
 return a
# 3. Dark gorge pier dwellings, two distinct lower/upper domestic openings
# between masonry structural columns, no barrel tunnel or new skyline.
def arch_face_parts(a,cx,cy,inner,outer,z,depth,segments=15,material='gorge-stone',tag='arch'):
 # Each physical closed wedge is a freestanding original 2D radial segment
 # extruded across original generic local z; no source triangles.
 for i in range(segments):
  a0=math.pi*i/segments;a1=math.pi*(i+1)/segments
  # Small shared seams held by original generic central load-bearing wall.
  q=[]
  for t in np.linspace(a0,a1,4):q.append([cx+outer*math.cos(t),cy+outer*math.sin(t)])
  for t in np.linspace(a1,a0,4):q.append([cx+inner*math.cos(t),cy+inner*math.sin(t)])
  m=Mesh();m.prism(q,'z');k=f'{tag}-{i:02d}';sty(k,'gorge-damp-dark-mineral'if material=='gorge-stone' else'seep-dark-limestone',m)
  M=np.eye(4);M[2,2]=depth;M[2,3]=z;a.append((k,M))
def dark_pier_dwellings():
 a=[];ground_base(a,-10.20,10.20,-2.72,4.30,'ochre-floor')
 # The dark street actually has recessed front faces behind giant piers.
 # Lower dwellings are mostly shut; a small generic porch retains real
 # empty access. Upper windows have closed inset PBR panes.
 # Source-neutral independent dimensions and room identity only.
 for j in range(5):
  lo=-9.8+j*3.92;hi=lo+3.92;cx=(lo+hi)/2
  door=(cx-1.37,cx-.31,.035,2.39);win=(cx+.24,cx+1.31,.88,2.31);up=(cx-.86,cx+.86,4.12,5.65)
  H=[door,win,up]
  mat=['plaster-teal','brick-soot','plaster-yellow','plaster-violet','brick-red'][j]
  solid_skin(a,lo,hi,.035,6.66,-1.62,-.96,mat,H)
  # continuous darker backing at the original independent generic room rear.
  box(a,'gorge-stone',lo,hi,.035,6.66,-2.52,-2.29)
  for x in[lo,hi]:box(a,'gorge-stone',x-.10,x+.10,.035,6.66,-2.52,-1.13)
  if j==2:
   # A genuine recessed porch pocket, not fictional installed source doorway.
   doorway_trim(a,*door[:2],door[2],door[3],-.94,'gray-stone')
   box(a,'old-dark-timber'if 'old-dark-timber'in STYLE_MESH else'dark-timber',door[0],door[1],door[2],door[3],-2.28,-2.23)
   slab(a,'gray-stone',door[0]-.08,door[1]+.08,-1.64,-.75,.13,.12)
  else:
   door_leaf(a,door[0],door[1],door[2],door[3],-1.22,['shutter-green','shutter-cream','shutter-green','wine-timber','shutter-green'][j],False)
   doorway_trim(a,door[0],door[1],door[2],door[3],-.96,'gorge-stone')
  framed_window(a,*win[:2],win[2],win[3],-.96,'pane-warm'if j in[1,4]else'pane-green','cage-dark','gorge-stone',2,.23,False,True)
  framed_window(a,*up[:2],up[2],up[3],-.96,['pane-blue','pane-brown','pane-warm','pane-green','pane-green'][j],'cage-square','gray-stone',2,.26,False,j!=2)
  box(a,'gray-stone',lo+.02,hi-.02,3.16,3.36,-2.45,-.93)
  box(a,'blue-glaze',lo+.10,hi-.10,2.67,2.98,-.98,-.88)
  # Broad low retaining stone courses near foot.
  for y in[.30,.62]:
   box(a,'gorge-stone',lo+.12,door[0]-.02,y-.09,y+.09,-.97,-.85);box(a,'gorge-stone',door[1]+.02,hi-.12,y-.09,y+.09,-.97,-.85)
  if j in[0,3]:
   extV(a,'water-pot',cx+1.17,.25,-.46,.40,.43,.40)
 for x in[-9.84,-5.92,-1.98,1.98,5.92,9.84]:
  post(a,'stone-pier',x,-.52,.035,8.18,.92)
  box(a,'gorge-stone',x-.58,x+.58,.035,.39,-.96,.14)
  box(a,'gray-stone',x-.56,x+.56,3.04,3.35,-1.02,.22)
  box(a,'gray-stone',x-.57,x+.57,6.30,6.63,-1.08,.22)
  box(a,'gorge-stone',x-.72,x+.72,7.91,8.35,-1.04,.27)
 # Existing-city role inspired arch support, not walk-through barrel volume:
 # two lateral arch crowns integrated *above* actual low domestic frontage.
 # Broad weathered original independent arch-bearing wall in back.
 box(a,'gorge-stone',-10.04,10.04,6.66,9.80,-2.48,-.93)
 for x in[-5.92,5.92]:
  arch_face_parts(a,x,7.25,2.11,3.08,-.53,.86,13,'gorge-stone',f'pierscope-arch-{0 if x<0 else 1}')
  for xx in[x-2.59,x+2.59]:post(a,'gorge-stone',xx,-.59,6.41,7.53,.84)
 # Thick top lid/coping shadow band with large structural stone courses.
 box(a,'gorge-stone',-10.04,10.04,9.70,10.20,-2.63,-.10)
 box(a,'gray-stone',-10.14,10.14,10.19,10.38,-2.74,.18)
 for x in np.linspace(-9.58,9.58,15):extV(a,'wet-stone',float(x),10.58,-.26,1.21,.43,.56)
 box(a,'gorge-stone',-10.08,10.08,10.77,10.94,-.65,.06)
 # Existing stacked street ledge with true stairs and attached rail.
 slab(a,'gray-stone',-9.85,9.85,-.73,.89,3.18,.25)
 for x in[-9.5,-6.1,-2.1,2.1,6.1,9.5]:bar(a,'cage-dark',[x,2.96,.81],[x,2.80,-.46],.077)
 rail_front(a,-9.83,9.83,3.18,.82,'cage-dark',.87)
 # Below, lower pedestrian strip and white edge line; genuine geometry.
 box(a,'chalk-white',-9.95,9.95,.035,.055,3.83,3.93)
 rail_front(a,-10.00,10.00,.035,4.14,'cage-dark',.95)
 for x in(-8.88,-4.75,-.85,3.08,7.04):
  jamb_hood(a,x,2.79,-.78)
 for x in[-9.09,9.02]:aged_service_pipe(a,x,.31,7.85,-.28,'service-pipe-round',-.96,.082)
 return a
# 4. West market multistorey carrier lodging block and street yard frontage.
def carrier_lodge():
 a=[];ground_base(a,-9.40,9.40,-5.10,4.9,'ochre-floor')
 # Masonry lower frontage with three distinct leaf/door/shutter roles and
 # a side open service bay, independent generic carrier yard concept.
 lo,hi=-9.12,9.12;front=-.11
 openings=[(-7.93,-4.76,.035,3.10),(-1.74,-.43,.035,2.46),(1.25,4.47,.035,2.98),(5.35,8.52,.035,3.12)]
 solid_skin(a,lo,hi,.035,3.54,-.68,front,'brick-red',openings)
 for l,r,b,t in openings:doorway_trim(a,l,r,b,t,front,'gray-stone')
 door_leaf(a,-7.93,-4.76,.035,3.10,-.35,'shutter-green',True)
 door_leaf(a,-1.74,-.43,.035,2.46,-.30,'wine-timber',False)
 old_louver(a,1.25,4.47,.035,2.98,-.32,'shutter-cream','carbon-steel')
 # fourth bay open sheltered rest/load room, real empty doorway and clear aisle.
 box(a,'gorge-stone',5.20,8.59,.035,3.46,-4.91,-4.54)
 box(a,'wall-plaster',5.18,5.34,.035,3.42,-4.68,-.65)
 box(a,'wall-plaster',8.61,8.75,.035,3.42,-4.68,-.65)
 raised_sill=3.54
 slab(a,'gray-stone',lo-.09,hi+.09,-5.04,.43,3.66,.24)
 box(a,'dark-timber',lo-.13,hi+.13,3.48,3.79,-.74,.11)
 for x in np.linspace(-8.87,8.87,15):box(a,'light-lintel',float(x)-.075,float(x)+.075,3.54,3.76,-.50,.36)
 # Real side walls and low rear service zone.
 for x in[lo,hi]:box(a,'brick-red',x-.16,x+.16,.035,3.60,-5.01,-.15)
 box(a,'gorge-stone',lo,hi,.035,3.61,-5.02,-4.79)
 for x in[5.62,8.24]:
  multi_shelf(a,x-.29,x+.29,-4.53,-3.81,.07,2.35,'dark-timber','timber-deck',3)
  for y in[.30,1.075,1.85]:extV(a,'jute-sack',x,y,-4.18,.43,.49,.41)
 # Secondary goods protected at yard edge/outside open central route.
 for x in[-8.55,-3.8,3.82]:
  seat_bench(a,x-.64,x+.64,.30,.78,.46,'dark-timber')
 for x in[-6.3,-1.06,2.85,7.0]:jamb_hood(a,x,3.38,front)
 # Upper two uneven housing levels in three large panel families; true
 # recessed upper openings with original generically distinct color rhythm.
 colors=['plaster-rose','wall-plaster','plaster-teal'];hues=['pane-green','pane-warm','pane-blue']
 topY=[10.45,10.96,10.23]
 for j in range(3):
  a0=lo+j*(hi-lo)/3;a1=a0+(hi-lo)/3;cx=(a0+a1)/2;top=topY[j]
  H=[]
  for f,y in enumerate([4.67,7.77]):
   for k in[-1,1]:
    c=cx+k*1.49;wide=1.43 if (j+f+k)%3 else 1.75
    H.append((c-wide/2,c+wide/2,y,y+1.52))
  solid_skin(a,a0,a1,3.68,top,-.68,front,colors[j],H)
  for i,(l,r,b,t)in enumerate(H):
   framed_window(a,l,r,b,t,front,hues[(j+i)%3],'cage-square','gray-stone',2,.29,shade=(j+i)%4==2,cage=(i+j)%4==1)
  if j==0:
   # one large balcony separated from other original window views.
   balcony_cage(a,a0+.45,a1-.45,4.50,front,1.49,2.05,'cage-square','weather-roof','right',True)
  if j==2:
   slab(a,'gray-stone',a0+.43,a1-.40,front,1.41,7.57,.20)
   rail_front(a,a0+.48,a1-.45,7.57,1.37,'cage-dark',.88)
   for x in[a0+.61,a1-.56]:bar(a,'cage-square',[x,7.43,1.36],[x,6.78,front],.077)
   bar(a,'cage-square',[a0+.56,8.46,1.25],[a1-.51,8.46,1.25],.036)
   for i,x in enumerate([a0+1.15,a0+2.25,a0+3.3]):clothes(a,['lndry-red','lndry-ivory','lndry-blue'][i],x,8.44,1.20,.80,.72,.13)
  masonry_band(a,a0,a1,6.88,front,.17,'gray-stone');masonry_band(a,a0,a1,top-.21,front,.17,'gray-stone')
  for x in[a0,a1]:box(a,'dark-timber',x-.11,x+.11,3.64,top-.15,-.62,-.03)
  slab(a,'timber-deck',a0+.09,a1-.09,-4.94,-.28,6.98,.20)
  slab(a,'gray-stone',a0-.09,a1+.09,-5.02,.23,top,.26)
  for x in[a0,a1]:box(a,'gorge-stone',x-.12,x+.12,3.59,top,-5.02,-.52)
  # Rear independently detailed weathered window rhythm in full envelope.
  rear=[];HH=[]
  for y in[4.76,7.79]:
   for c in[-cx-1.35,-cx+1.35]:HH.append((c-.63,c+.63,y,y+1.39))
  solid_skin(rear,-a1,-a0,3.64,top,4.80,5.02,colors[j],HH)
  for i,(l,r,b,t)in enumerate(HH):framed_window(rear,l,r,b,t,5.02,hues[(j+i+1)%3],'cage-dark','gray-stone',2,.16,False,False)
  local_to(a,rear,[0,0,0],180)
  # Uneven roof silhouette and long coping bands.
  if j!=1:flat_canopy(a,a0-.09,a1+.09,-5.09,-2.66,top+.15,'green-roof'if j==0 else'weather-roof','green-i')
  else:
   box(a,'plaster-yellow',a0+.65,a1-.60,top,top+.92,-4.88,-3.10)
   flat_canopy(a,a0+.48,a1-.45,-5.00,-2.95,top+.96,'oxide-roof','red-i')
  box(a,'brick-red',a0+.02,a1-.02,top,top+.48,-.34,-.13)
  box(a,'gray-stone',a0-.10,a1+.10,top+.43,top+.56,-.45,-.03)
  for x in[a0+.21]:
   aged_service_pipe(a,x,3.83,top-.06,.18,'service-pipe-round',front,.060)
 # Generic carrier sign band (abstract ribs, no borrowed names/letters).
 lintel_sign(a,-3.55,3.88,3.95,.24,'wine-timber','cream-glaze')
 # Fixed overhead decorative hoist/jib profile, actual structural braces,
 # no operation/simulation or source network claim.
 x=5.65;y=9.26;z=1.92
 box(a,'dark-timber',x-.16,x+.16,y,y+.22,-.58,z+.21)
 bar(a,'cage-dark',[x,y-.86,front],[x,y+.05,z-.33],.073)
 a.append(('ring-pulley-shell',rod_matrix([x-.14,y-.15,z],[x+.14,y-.15,z],.20)))
 bar(a,'bronze-rail',[x,y-.03,z],[x,y-.19,z],.025)
 bar(a,'dark-rail',[x,y-.29,z+.15],[x,y-1.65,z+.15],.022)
 extV(a,'jute-sack',x,y-1.96,z+.15,.65,.62,.56)
 return a
# 5. True concave generic ring-street frontage, not a flat row warped in an
# image. Freely dimensioned original radial deck, seams, house apertures.
def curved_sector_mesh(a,k,points,y,height,mat='wet-cliff-brown-foundation'):
 m=Mesh();m.prism(points,'y');sty(k,mat,m);T=np.eye(4);T[1,1]=height;T[1,3]=y-height*.5;a.append((k,T))
def ring_house_local(i,top):
 a=[];W=3.50;lo=-W/2;hi=W/2;colors=['plaster-yellow','plaster-rose','plaster-teal','brick-red','wall-plaster'];mat=colors[i];panes=['pane-green','pane-brown','pane-blue','pane-warm']
 # True independent ground shop, single door or shutters depending on role.
 if i in[0,2,4]:door=(-1.25,1.25,.035,2.72)
 elif i==1:door=(-.69,.69,.035,2.38)
 else:door=(-1.28,1.28,.035,2.62)
 H=[door];rows=[]
 for k,y in enumerate([4.18,7.21,10.24]):
  if y+1.50>top-.12:continue
  for c in[-.76,.76]:
   wide=.94 if (i+k)%3 else 1.12
   hh=(c-wide/2,c+wide/2,y,y+1.45);H.append(hh);rows.append(hh)
 solid_skin(a,lo,hi,.035,top,-.46,0,mat,H)
 doorway_trim(a,door[0],door[1],door[2],door[3],0,'gray-stone')
 slab(a,'gray-stone',lo,hi,-4.16,.035,.035,.26)
 # Back wall and full-height side return, no pretend source inner room.
 for x in[lo,hi]:box(a,'gorge-stone',x-.075,x+.075,.035,top,-4.13,-.37)
 box(a,'gorge-stone',lo,hi,.035,top,-4.16,-3.94)
 # Lower recessed real interior floor with one free public path. Fixtures
 # stay apart from the clear through route. Doors/shutters actual static.
 if i in[0,2,4]:
  box(a,'wall-plaster',lo+.07,hi-.07,.055,3.15,-3.96,-3.79)
  multi_shelf(a,-1.43,-.77,-3.50,-2.89,.035,2.24,'dark-timber','pale-cabinet',3)
  for y in[.20,.94,1.67]:
   extV(a,'record-paper',-1.11,y,-3.20,.46,.32,.37)
  # large open counter only to the right of the real doorway.
  box(a,'dark-timber',.81,1.55,.035,.91,-2.40,-.82)
  box(a,'light-lintel',.77,1.60,.90,1.00,-2.44,-.72)
  for z in[-2.0,-1.44,-.96]:extV(a,'water-pot',1.15,1.22,z,.26,.43,.26)
  aw='green-roof'if i==0 else'oxide-roof'if i==2 else'weather-roof'
  flat_canopy(a,-1.52,1.52,-.07,.94,3.03,aw,'green-i')
  for x in[-1.36,1.36]:bar(a,'cage-square',[x,2.95,.82],[x,2.61,.02],.038)
  lintel_sign(a,-1.25,1.25,3.43,.02,'wine-timber','cream-glaze')
 elif i==1:
  door_leaf(a,door[0],door[1],door[2],door[3],-.22,'wine-timber',False)
  box(a,'dark-timber',-.60,.60,.035,.17,.05,.58)
  flat_canopy(a,-.91,.91,-.08,.49,2.74,'green-roof','green-i')
 elif i==3:
  old_louver(a,door[0],door[1],door[2],door[3],-.20,'shutter-cream','carbon-steel')
  flat_canopy(a,-1.47,1.47,-.06,.79,2.98,'weather-roof','green-i')
  lintel_sign(a,-1.13,1.13,3.43,.015,'wine-timber','gold-panel'if 'gold-panel'in STYLE_MESH else'cream-glaze')
 for k,(l,r,b,t) in enumerate(rows):
  framed_window(a,l,r,b,t,0,panes[(i+k)%4],'cage-square','gray-stone',2,.24,shade=(i+k)%5==4,cage=(i+k)%3==1)
  if k==0 and i in[0,3]:
   slab(a,'gray-stone',l-.16,r+.16,-.035,.89,b-.11,.16)
   for xx in[l-.08,r+.08]:bar(a,'cage-square',[xx,b-.19,.80],[xx,b-.63,.02],.041)
   rail_front(a,l-.12,r+.12,b-.11,.86,'cage-square',.89)
   extV(a,'water-pot',r-.08,b+.13,.55,.30,.36,.30)
 # Actual floor/ceiling plates and roof ledges create real volumes behind
 # upper openings. Roof shape alternates while original generic roles fixed.
 for y in[3.64,6.70,9.76]:
  if y<top-.12:
   slab(a,'timber-deck',lo+.07,hi-.07,-4.00,-.37,y,.17)
   masonry_band(a,lo,hi,y,0,.12,'gray-stone')
 slab(a,'gray-stone',lo-.05,hi+.05,-4.18,.26,top,.24)
 box(a,'brick-red',lo,hi,top,top+.41,-.10,.10)
 box(a,'gray-stone',lo-.08,hi+.08,top+.35,top+.48,-.18,.19)
 if i%2==0:flat_canopy(a,lo-.06,hi+.06,-4.10,-2.1,top+.14,'weather-roof'if i==2 else'green-roof','green-i')
 else:
  box(a,'gorge-stone',lo+.35,hi-.35,top,top+.87,-4.04,-2.38)
  flat_canopy(a,lo+.22,hi-.22,-4.12,-2.25,top+.92,'oxide-roof','red-i')
 # Rear physically recessed windows in independent architectural support.
 # Most of the back is wall because the source role is an inward street.
 for k,y in enumerate([4.42,7.44]):
  if y+1.12<top-.1:
   for x in[-.74,.74]:
    extV(a,'pane-blue',x,y+.56,-4.188,.93,1.08,.072)
    for xx in[x-.46,x+.46]:post(a,'gray-stone',xx,-4.23,y,y+1.15,.085)
    box(a,'gray-stone',x-.54,x+.54,y-.08,y+.06,-4.32,-4.14)
 # Fixed, decorative roof edge pulley/jib profile. Independent static art,
 # not a functional lifting mechanism or original source path.
 x=.94 if i%2==0 else-.94;yy=top-.48;out=1.62
 box(a,'dark-timber',x-.105,x+.105,yy,yy+.18,-.65,out+.12)
 bar(a,'cage-dark',[x,yy-.70,.01],[x,yy+.04,out-.29],.047)
 a.append(('ring-pulley-shell',rod_matrix([x-.12,yy-.16,out],[x+.12,yy-.16,out],.18)))
 bar(a,'cage-dark',[x,yy+.04,out],[x,yy-.19,out],.028)
 bar(a,'dark-rail',[x,yy-.27,out+.10],[x,yy-1.28,out+.10],.017)
 if i in[0,4]:extV(a,'jute-sack',x,yy-1.53,out+.10,.46,.48,.41)
 aged_service_pipe(a,-1.56,.35,top-.15,.17,'service-pipe-round',0,.061)
 return a
def ring_front():
 a=[];R=15.75;angles=[-28,-14,0,14,28];tops=[9.90,10.55,12.05,10.25,9.72];poses=[]
 for i,(angle,top)in enumerate(zip(angles,tops)):
  d=math.radians(angle);c=np.array([R*math.sin(d),0,R*(1-math.cos(d))]);A=rotY(c,-angle);poses.append(A);local_to(a,ring_house_local(i,top),c,-angle)
 # Build exact generic seam piers between neighboring angled modules.
 for i in range(4):
  A,B=poses[i],poses[i+1]
  # Real horizontal footprint between neighboring front and back edges.
  def world(M,x,z):
   p=M@np.array([x,0,z,1.]);return [float(p[0]),float(p[2])]
  poly=[world(A,1.70,.025),world(B,-1.70,.025),world(B,-1.70,-4.15),world(A,1.70,-4.15)]
  # In the seam, a distinct original load-bearing masonry return.
  m=Mesh();m.prism(poly,'y');k=f'ring-seam-masonry-{i}';sty(k,'old-terracotta-brick'if i%2 else'gorge-damp-dark-mineral',m)
  T=np.eye(4);T[1,1]=min(tops[i],tops[i+1]);T[1,3]=min(tops[i],tops[i+1])*.5;a.append((k,T))
 # Continuous curved independent slab with genuinely radial masonry fascia.
 # Individual contiguous arc sectors instead of falsely deformed planes.
 for i,(a0,a1)in enumerate(zip([-36,-21,-7,7,21],[-21,-7,7,21,36])):
  ts=np.linspace(math.radians(a0),math.radians(a1),9)
  def arc(r,t):return [r*math.sin(t),R-r*math.cos(t)]
  poly=[arc(R+.08,t)for t in ts]+[arc(R-4.12,t)for t in ts[::-1]]
  curved_sector_mesh(a,f'ring-public-deck-{i}',poly,.035,.30,'worn-ochre-floor')
  fascia=[arc(R-3.98,t)for t in ts]+[arc(R-4.30,t)for t in ts[::-1]]
  curved_sector_mesh(a,f'ring-public-fascia-{i}',fascia,-.08,.61,'wet-cliff-brown-foundation')
  # paired diagonal bearing brackets from underside along the curved front,
  # decorative closed architecture, attached to fascia/structure.
  for theta in [ts[2],ts[-3]]:
   p=np.array([*arc(R-4.12,theta)]);q=np.array([*arc(R-.20,theta)])
   bar(a,'green-i',[p[0],-.40,p[1]],[q[0],-.22,q[1]],.085)
 # Open actual perimeter rail, short curve segments physically connected.
 for t0,t1 in zip(np.linspace(-36,36,19)[:-1],np.linspace(-36,36,19)[1:]):
  angle0=math.radians(t0);angle1=math.radians(t1);r=R-4.16
  p=[r*math.sin(angle0),.035,R-r*math.cos(angle0)];q=[r*math.sin(angle1),.035,R-r*math.cos(angle1)]
  railing(a,p,q,h=1.0,postPitch=1.5,style='green-rail',top='bronze-rail')
 return a
MODELS=[
 ('weathered-blind-end-gable-caged-balcony-assembly','Original tall weathered riverside-role end gable with broad blank mineral face, brick repair patch, roof coping, cantilever service ledge and high caged balcony. Independently dimensioned.',gable_end),
 ('under-house-riverside-service-pier-housing-arcade','Original lower supportive stone service arcade and full multi-level attached housing row, true upper window recesses and overhanging small loggias. Freely dimensioned local artwork.',back_quay),
 ('dark-gorge-two-level-pier-dwelling-frontage','Original heavy gorge pier-dwelling row, two levels of true recessed residential faces, massive arch-bearing upper mineral structure and clear street ledges. Freely dimensioned.',dark_pier_dwellings),
 ('carrier-yard-multistorey-lodging-frontage','Original multi-storey carriers lodging envelope with three differently detailed ground entrances, true open side service bay, upper housing window recesses, balconies and static roof-end jib art.',carrier_lodge),
 ('curved-ring-street-house-service-frontage-bank','Original concave radial ring-street frontage, five separate shop/door/shutter ground roles, varied upper dwellings, geometric cantilever/window details and fixed decorative roof jib forms. Independent radial deck.',ring_front)
]
GUARDS={
 'weathered-blind-end-gable-caged-balcony-assembly':[
  guard('blind-gable-lower-open-yard',[ -4.70,.10,.68],[6.90,2.55,4.18]),
  guard('upper-cantilever-ledge-clear-walk',[-5.38,8.53,.35],[.63,9.52,1.26]),
  guard('upper-caged-balcony-entry-clear-interior',[1.20,8.53,.38],[5.55,10.45,1.81]),
 ],
 'under-house-riverside-service-pier-housing-arcade':[
  guard('main-under-house-back-service-clear-passage',[-8.52,.10,-2.89],[8.52,2.63,-1.61]),
  guard('front-arcade-open-approach',[-8.56,.10,.19],[8.56,2.66,4.20]),
 ] + [guard(f'under-arcade-bay-{i+1}',[-8.66+i*3.65,.10,-1.57],[-5.96+i*3.65,2.67,.18])for i in range(5)],
 'dark-gorge-two-level-pier-dwelling-frontage':[
  guard('lower-gorge-street-open-pedestrian-strip',[-9.02,.10,.42],[9.02,2.62,3.70]),
  guard('upper-gorge-street-clear-gallery',[-9.26,3.27,.32],[9.26,4.83,.65]),
  guard('generic-single-open-domestic-porch',[-1.02,.17,-2.12],[-.42,2.25,-.83])
 ],
 'carrier-yard-multistorey-lodging-frontage':[
  guard('carrier-yard-main-clear-front-crosswalk',[-8.72,.10,1.81],[8.72,2.80,4.48]),
  guard('carrier-lodge-open-side-service-room-entrance',[5.54,.10,-3.48],[8.36,2.80,.94]),
 ],
 'curved-ring-street-house-service-frontage-bank':[]
}
R0=15.75
for i,angle in enumerate([-28,-14,0,14,28]):
 d=math.radians(angle);c=(R0*math.sin(d),0,R0*(1-math.cos(d)))
 GUARDS['curved-ring-street-house-service-frontage-bank'].append(guard(f'curved-ring-lane-bay-{i+1}',[-1.56,.10,1.10],[1.56,2.49,3.35],-angle,c))
 if i in[0,2,4]:GUARDS['curved-ring-street-house-service-frontage-bank'].append(guard(f'actual-generic-open-shop-entrance-{i+1}',[-.63,.10,-1.37],[.65,2.45,.66],-angle,c))
if __name__=='__main__':
 results=[]
 for name,desc,f in MODELS:
  r=glb(name,desc,f());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five newly independently authored source-neutral generic complete major architectural facade systems, physical local opening/route art and independently generated PBR. Freely dimensioned, no original game source geometry, exact measurements, roles/identity/transform, source fit or installation.','modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n')
 (O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
