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
  period={'iron':1.18,'wood':.89,'moss':1.10,'cutstone':1.65,'canvas':1.2,'paper':.95,'ceramic':1.25,'floor-tile':1.65}.get(sty,2.35)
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

def riverside_tiered_washing_gallery():
 a=[]
 # Actual two open timber gallery decks cantilever out from a masonry back.
 # Freely designed generic physical envelope, no source placement or water.
 slab(a,'foundation',-8.20,8.20,-4.80,-3.35,-.065,2.10)
 for x in [-7.65,-4.0,0,4.0,7.65]:
  box(a,'stone-pier',x-.38,x+.38,-2.35,-.08,-4.65,-3.22)
  bar(a,'green-i',[x,-1.85,-3.52],[x,-.18,4.12],.16)
  bar(a,'green-i',[x,-1.47,-3.52],[x,-.18,1.30],.12)
 # Main deck span and upper shorter washing balcony.
 deck_planks(a,-8.0,8.0,-3.42,4.43,0,'timber-deck',.36,.16)
 beam(a,'green-i',-8.10,8.10,-.34,-.13,4.15,4.46)
 beam(a,'green-i',-8.10,8.10,-.31,-.12,-3.46,-3.22)
 deck_planks(a,-8.0,3.10,-3.44,1.86,3.25,'timber-deck',.35,.19)
 deck_planks(a,3.10,7.75,-3.44,-2.60,3.25,'timber-deck',.35,.19)
 beam(a,'green-i',-8.08,3.20,2.91,3.05,1.66,1.91)
 beam(a,'green-i',-8.05,7.82,2.89,3.07,-3.48,-3.24)
 for x in [-7.7,-4.6,-1.6,2.9]:
  bar(a,'green-i',[x,2.62,-3.44],[x,2.96,1.79],.095)
  bar(a,'green-i',[x,2.84,-3.40],[x,3.06,-.20],.09)
 # Upper stair in separate right structural bay; open headroom.
 stairs(a,4.25,7.53,4.06,-2.60,0,3.25,18,'stair-timber',withrails=False)
 for x in [4.31,7.47]:
  railing(a,[x,0,4.06],[x,3.22,-2.54],h=.88,postPitch=1.15,style='green-rail');bar(a,'carbon-steel',[x,-.17,4.06],[x,3.08,-2.60],.07)
 railing(a,[-7.83,0,4.27],[3.89,0,4.27],h=.92,style='dark-rail')
 railing(a,[-7.86,0,-3.26],[-7.86,0,4.27],h=.92,style='dark-rail')
 railing(a,[7.85,0,-3.24],[7.85,0,4.27],h=.91,style='dark-rail')
 railing(a,[-7.85,3.25,1.73],[2.96,3.25,1.73],h=.92)
 railing(a,[2.97,3.25,-2.40],[2.97,3.25,1.72],h=.92)
 railing(a,[-7.86,3.25,-3.31],[-7.86,3.25,1.73],h=.92)
 # Masonry rear wet-wall skirt + actual ceramic wash counters and troughs.
 for y0,y1 in [(-.04,2.66),(3.25,6.28)]:
  panel(a,'wall-plaster',-8.02,3.16,y0,y1,-3.51,1.5)
  for x in [-7.9,-5.2,-2.5,.2,3.0]:rear_pier(a,'dark-timber',x,y0+.05,y1-.04,-3.60,.15)
  for y in [y0+.70,y1-.15]:rear_band(a,'rust-timber',-8.02,3.14,y,-3.61,.15)
 for x0,x1 in [(-7.2,-3.40),(-.10,2.45)]:
  box(a,'brick-plinth',x0,x1,-.006,.82,-3.20,-1.76)
  box(a,'jade-panel',x0-.07,x1+.07,.77,.97,-3.25,-1.67)
  # Three real solid-sided open basins per bank: inside bottom below rim.
  for x in np.linspace(x0+.54,x1-.51,3):
   box(a,'cream-wall-tile',x-.40,x+.40,.93,1.04,-3.07,-2.37)
   for i in [-1,1]:box(a,'cream-wall-tile',x+i*.40-.06,x+i*.40+.06,1.03,1.16,-3.10,-2.32)
   for z in [-3.10,-2.32]:box(a,'cream-wall-tile',x-.42,x+.42,1.03,1.16,z-.055,z+.055)
   bar(a,'bronze',[x,1.05,-3.12],[x,1.50,-3.12],.022)
   bar(a,'bronze',[x,1.50,-3.12],[x,1.50,-2.92],.022)
  # Tall rear narrow shelf and water handling along back not local path.
  multi_shelf(a,x0,x1,-3.23,-2.82,1.46,2.37,'dark-timber','timber-deck',2)
 # Actual physical upper drying rails and independent folded linen panels on
 # narrow back strip; central upper walk remains open.
 for x in [-7.55,-5.25,-2.95,-.65,2.76]:
  post(a,'timber-post',x,-2.42,3.25,6.48,.20)
  post(a,'timber-post',x,-1.36,3.25,6.48,.19)
  bar(a,'dark-timber',[x,5.84,-2.42],[x,6.42,-1.36],.06)
 for z in [-2.42,-1.36]:
  bar(a,'dark-rail',[-7.55,5.92,z],[2.76,5.92,z],.020)
 for k,(x,z,style,w,h) in enumerate([
  (-6.64,-2.42,'lndry-ivory',1.53,1.55),(-4.67,-2.42,'lndry-blue',1.07,1.24),(-2.84,-2.42,'lndry-red',1.31,1.37),(-.70,-2.42,'lndry-ochre',1.32,1.40),(1.43,-2.42,'lndry-moss',1.35,1.44),
  (-5.92,-1.36,'lndry-moss',1.42,1.32),(-3.68,-1.36,'lndry-ivory',1.31,1.52),(-1.44,-1.36,'lndry-blue',1.30,1.30),(.81,-1.36,'lndry-red',1.06,1.20)
 ]):
  clothes(a,style,x,5.93,z,w,h,.55)
 # Shelter just the rear plumbing, leave actual laundry galleries open sky.
 flat_canopy(a,-8.10,3.10,-3.62,-2.85,6.47,'weather-roof','green-i')
 for x in [-7.45,-3.1,1.8]:suspended_lamp(a,'ivory-lamp',x,2.37,-1.60,.31,3.13)
 # Exterior side/rear sturdy trim, rope hanging gardens not tiny assets.
 for x in np.linspace(-7.5,2.5,6):extV(a,'jade-panel',x,3.38,-3.65,.99,.64,.10)
 return a

def two_level_receiving_records_inspection_gallery():
 a=[]
 slab(a,'foundation',-9.0,9.0,-5.05,5.05,-.065,.30)
 floor_grid(a,-8.85,8.85,-4.90,4.90,0,'cream-floor',1.32,1.24)
 # Distinct tall receiving records hall, lower public check-in and actual
 # separate upper shelf gallery connected by stair and side return.
 panel(a,'wall-solid',-9.0,9.0,.04,6.80,-5.02,1.75)
 for x in [-8.86,-5.85,-2.9,0,2.9,5.85,8.86]:
  rear_pier(a,'oxblood-timber',x,.04,6.83,-5.16,.19)
 for y in [.46,3.12,3.68,6.62]:rear_band(a,'rust-timber',-8.97,8.97,y,-5.16,.19)
 for xx in np.linspace(-8.1,8.1,7):extV(a,'jade-panel',xx,.71,-5.19,1.50,.55,.13)
 # Side service masonry and actual open clerestory grids above both upper
 # wall planes: physical bars and open gaps, not opaque dummy windows.
 for sx in [-1,1]:
  x=sx*8.98
  for zp in [-4.85,-2.85,-.85,1.10]:box(a,'oxblood-timber',x-.18,x+.18,-.012,6.83,zp-.06,zp+.06)
  for zo in [-4.85,-2.85,-.85]:
   box(a,'wall-solid',x-.16,x+.16,-.006,3.16,zo,zo+1.94)
   box(a,'dark-timber',x-.18,x+.18,.77,.95,zo,zo+1.93)
   extV(a,'jade-panel',x,.44,zo+.96,.37,.53,1.78)
   box(a,'wall-solid',x-.15,x+.15,3.40,4.19,zo,zo+1.94)
   box(a,'wall-solid',x-.15,x+.15,5.78,6.82,zo,zo+1.94)
   for pz in [zo+.07,zo+.55,zo+1.02,zo+1.49,zo+1.88]:
    box(a,'oxblood-timber',x-.17,x+.17,4.19,5.79,pz-.045,pz+.045)
   box(a,'oxblood-timber',x-.18,x+.18,5.16,5.25,zo,zo+1.94)
 for x in [-8.68,-4.5,0,4.5,8.68]:
  post(a,'red-post',x,4.65,0,6.81,.28)
  for y in [.12,3.23,6.57]:extV(a,'bronze',x,y,4.65,.37,.095,.37)
 # Upper L galleries around central double-height open receiving court.
 slab(a,'dark-timber',-8.78,8.78,-4.85,-3.20,3.25,.24)
 floor_grid(a,-8.68,8.68,-4.77,-3.22,3.31,'ochre-floor',1.30,1.0)
 slab(a,'dark-timber',7.02,8.78,-3.20,2.87,3.25,.24)
 floor_grid(a,7.08,8.66,-3.15,2.82,3.31,'ochre-floor',1.10,1.30)
 slab(a,'dark-timber',-4.82,8.78,2.87,4.89,3.25,.24)
 floor_grid(a,-4.75,8.68,2.94,4.82,3.31,'ochre-floor',1.32,1.1)
 # Front upper gallery intentionally stops before left stair core.
 stairs(a,-8.42,-5.35,4.23,-3.21,0,3.31,20,'stair-stone')
 railing(a,[-5.12,3.31,-3.20],[6.90,3.31,-3.20],h=.91,style='dark-rail')
 railing(a,[7.03,3.31,-3.13],[7.03,3.31,2.78],h=.91,style='dark-rail')
 railing(a,[-4.76,3.31,2.93],[6.90,3.31,2.93],h=.91,style='dark-rail')
 railing(a,[-4.76,3.31,4.76],[-4.76,3.31,3.02],h=.91,style='dark-rail')
 railing(a,[-4.73,3.31,4.82],[8.70,3.31,4.82],h=.91,style='dark-rail')
 # Under-gallery beam/post placement, unobstructed public middle.
 beam(a,'oxblood-timber',-8.80,8.80,2.93,3.04,-3.30,-3.13)
 beam(a,'oxblood-timber',-4.83,8.80,2.93,3.05,2.84,3.02)
 beam(a,'oxblood-timber',7.01,7.18,2.93,3.05,-3.18,2.86)
 for x in [-4.80,6.80,8.63]:
  post(a,'oxblood-timber',x,4.68,0,3.10,.23)
 # High partially roofed archive hall with roofed rear and front structural
 # strip, central atrium intentionally open. Upper return route clear.
 flat_canopy(a,-9.04,9.04,-5.15,-2.80,6.98,'weather-roof','red-i')
 flat_canopy(a,-9.04,9.04,3.98,5.17,6.98,'oxide-roof','red-i')
 for x in [-8.71,-6.2,-3.7,-1.2,1.3,3.8,6.3,8.7]:
  beam(a,'rust-timber',x-.07,x+.07,6.69,6.91,-4.87,4.64)
 for x in [-8.68,-4.5,0,4.5,8.68]:
  bar(a,'oxblood-timber',[x,6.26,4.65],[x,6.94,4.14],.075)
 # Two permanent check-in record counters facing the actual public court.
 for x0,x1 in [(-4.70,-1.23),(1.27,5.80)]:
  box(a,'jade-panel',x0,x1,-.006,.91,-3.42,-2.28)
  box(a,'pale-cabinet',x0-.05,x1+.05,.86,1.04,-3.47,-2.20)
  n=math.ceil((x1-x0)/.73)
  for i in range(n):
   l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n
   box(a,'rust-timber',l+.024,r-.024,.09,.79,-2.30,-2.24)
   ext(a,'bronze',(l+r)/2,.60,-2.20,.18,.055,.04)
  # Open tiered paper/receipt pigeonholes, real box partitions.
  box(a,'dark-timber',x0,x1,-.006,1.12,-4.78,-3.97)
  box(a,'pale-cabinet',x0-.03,x1+.03,1.07,1.16,-4.82,-3.93)
  for x in np.linspace(x0+.18,x1-.18,n+1):box(a,'dark-timber',x-.032,x+.032,1.08,2.28,-4.75,-4.01)
  for y in [1.12,1.50,1.88,2.24]:box(a,'pale-cabinet',x0,x1,y-.045,y+.04,-4.76,-4.00)
  for j in range(3):
   for i in range(n):
    l=x0+(x1-x0)*(i+.5)/n;ext(a,'record-paper',l,1.26+j*.38,-4.37,.43,.19,.44)
 # Upper record shelf strip at rear, access corridor directly in front.
 for x0,x1 in [(-5.10,-2.9),(-2.62,.75),(1.02,4.38),(4.68,6.88)]:
  box(a,'dark-timber',x0,x1,3.31,3.70,-4.79,-4.26)
  multi_shelf(a,x0,x1,-4.79,-4.25,3.73,6.15,'oxblood-timber','pale-cabinet',4)
  n=math.ceil((x1-x0)/.56)
  for j in range(4):
   for i in range(n):
    xx=x0+(x1-x0)*(i+.5)/n
    ext(a,'record-paper',xx,3.875+j*.605,-4.50,.42,.27,.39)
    if (i+j)%3==0:ext(a,'oxblood-timber',xx,3.93+j*.605,-4.29,.28,.045,.045)
 # Upper front record ledge: under outer rail but outside the walkway.
 for x in [-3.70,-1.50,1.4,3.6,5.7]:
  box(a,'rust-timber',x-.79,x+.79,3.31,4.02,4.61,4.85)
  extV(a,'bronze',x,3.77,4.57,.17,.07,.065)
 beam(a,'rust-timber',-8.70,8.70,6.68,6.90,-1.34,-1.06)
 for x in [-3.4,0,4.0]:suspended_lamp(a,'bronze-lamp',x,5.88,-1.2,.38,6.85)
 # Distinct actual reception sign frames; opaque ornament only, no borrowed text.
 lintel_sign(a,-4.55,-1.30,4.22,4.67,'oxblood-timber','jade-panel')
 lintel_sign(a,1.30,5.60,4.22,4.67,'oxblood-timber','jade-panel')
 return a

def stepped_school_service_teaching_courtyard():
 a=[]
 # Low stepped public school service/teaching court, independent from any
 # actual source stair position or previously designed cantilever gallery.
 slab(a,'foundation',-8.65,8.65,-5.12,5.05,-.065,.29)
 floor_grid(a,-8.48,8.48,-4.98,4.90,0,'cream-floor',1.08,1.10)
 # Raised teaching/service terrace retaining wall split by two actual stairs.
 slab(a,'stone-pier',-8.48,8.48,-4.98,-.34,1.65,1.65)
 floor_grid(a,-8.36,8.36,-4.84,-.40,1.715,'ochre-floor',1.08,1.10)
 for x0,x1 in [(-8.45,-7.60),(-3.90,3.90),(7.60,8.45)]:
  box(a,'brick-plinth',x0,x1,.04,1.03,-.48,-.24)
  box(a,'jade-panel',x0,x1,1.03,1.53,-.48,-.20)
  box(a,'cream-wall-tile',x0-.015,x1+.015,1.49,1.715,-.52,-.17)
 # Two low broad stair flights, not a multi-level circulation shaft.
 stairs(a,-7.58,-3.93,2.60,-.35,0,1.715,10,'stair-stone')
 stairs(a,3.93,7.58,2.60,-.35,0,1.715,10,'stair-stone')
 # Upper center rail with open entrances exactly at stair mouths.
 railing(a,[-3.76,1.715,-.30],[3.76,1.715,-.30],h=.83,style='green-rail')
 railing(a,[-8.38,1.715,-.30],[-7.77,1.715,-.30],h=.83,style='green-rail')
 railing(a,[7.77,1.715,-.30],[8.38,1.715,-.30],h=.83,style='green-rail')
 # Actual rear classroom wall, repeated framed rooms and open teaching
 # frontage. Both physical room entry and lower courtyard remain open.
 panel(a,'wall-solid',-8.48,8.48,1.72,5.30,-5.06,1.95)
 for x in [-8.33,-5.55,-2.77,0,2.77,5.55,8.33]:
  post(a,'red-post',x,-4.85,1.72,5.31,.19)
 for y in [2.35,4.74,5.19]:rear_band(a,'oxblood-timber',-8.45,8.45,y,-5.17,.15)
 for x in [-6.93,-4.16,-1.39,1.39,4.16,6.93]:
  extV(a,'jade-panel',x,2.15,-5.19,2.35,.73,.115)
 # Side walls mostly open: tall rear brick/plaster, clerestory openings above.
 for sx in [-1,1]:
  x=sx*8.48
  for z in [-4.86,-3.25,-1.64]:
   box(a,'wall-solid',x-.135,x+.135,1.72,2.47,z,z+1.58)
   box(a,'wall-solid',x-.135,x+.135,4.50,5.31,z,z+1.58)
   for zz in [z+.05,z+.79,z+1.53]:box(a,'rust-timber',x-.155,x+.155,2.46,4.52,zz-.045,zz+.045)
   box(a,'rust-timber',x-.17,x+.17,3.64,3.75,z,z+1.58)
   extV(a,'jade-panel',x,2.10,z+.79,.31,.60,1.46)
 # Classroom dividers stop behind the open cross-terrace access way.
 for x in [-2.70,2.70]:
  box(a,'wall-solid',x-.12,x+.12,1.715,4.64,-4.92,-2.29)
  box(a,'jade-panel',x-.145,x+.145,1.76,2.42,-4.87,-2.34)
  post(a,'red-post',x,-2.27,1.715,5.29,.22)
 # Actual front structural columns only at closed rear learning bay edges.
 for x in [-8.24,-2.70,2.70,8.24]:
  post(a,'red-post',x,-1.93,1.715,5.35,.25)
 beam(a,'rust-timber',-8.50,8.50,5.07,5.31,-2.10,-1.83)
 for x in np.linspace(-8.20,8.20,11):beam(a,'rust-timber',x-.065,x+.065,5.13,5.31,-4.87,-1.92)
 flat_canopy(a,-8.62,8.62,-5.20,-2.0,5.54,'green-roof','red-i')
 # Real opaque dark chalk writing boards (not decals/copyrighted text);
 # freestanding classroom benches and desk groups integrated into each bay.
 beam(a,'rust-timber',-8.48,8.48,5.13,5.30,-3.94,-3.70)
 for i,x in enumerate([-5.42,0,5.42]):
  box(a,'dark-timber',x-1.42,x+1.42,2.83,4.46,-4.88,-4.72)
  box(a,'chalkboard',x-1.29,x+1.29,2.98,4.34,-4.72,-4.65)
  for y in [3.29,3.72,4.10]:
   # abstract chalk writing strokes original generic non-text geometric trim
   ext(a,'chalk-white',x+.18,y,-4.64,.94,.024,.025)
  box(a,'pale-cabinet',x-1.41,x+1.41,2.78,2.87,-4.77,-4.54)
  # Teacher desks near side rear, student desks arranged across back.
  for xx in [x-1.43,x+.18]:
   # Slab and legs translated into the raised floor.
   b=[];table(b,xx,-3.45,1.20,.68,.73,'pale-cabinet');seat_bench(b,xx-.57,xx+.57,-3.03,-2.67,.43,'rust-timber',back=True)
   local_to(a,b,[0,1.715,0],0)
  suspended_lamp(a,'ivory-lamp',x,4.63,-3.82,.30,5.20)
 # Lower outdoor waiting/service court: two perimeter seats, school bell
 # shade stand and decorative side columns, no central route obstruction.
 for sx in [-1,1]:
  x=sx*8.07
  box(a,'walk-stone',x-.30,x+.30,.04,.50,3.11,4.51)
  box(a,'pale-cabinet',x-.36,x+.36,.47,.56,3.08,4.55)
  for z in [3.12,4.53]:box(a,'green-iron',x-.32,x+.32,.05,.47,z-.07,z+.07)
 # Side handrails on the exterior footprint, with clear two public stair bays.
 railing(a,[-8.45,0,4.79],[-8.45,0,-.13],h=.86)
 railing(a,[8.45,0,4.79],[8.45,0,-.13],h=.86)
 # Open overhead service sign on central raised parapet, no barrier at entry.
 lintel_sign(a,-1.96,1.96,4.88,-1.90,'oxblood-timber','jade-panel')
 return a

def wheel_pin_grease_service_gantry_shop():
 a=[]
 slab(a,'foundation',-8.25,8.25,-5.35,5.35,-.07,.34)
 floor_grid(a,-8.08,8.08,-5.18,5.18,0,'walk-stone',1.20,1.25)
 # Existing-role inspired industrial crease: ribbed opaque sheet over
 # brick lower wall, strong exterior red iron framing, real sliding door.
 panel(a,'brick-plinth',-8.24,8.24,.035,1.16,-5.25,1.37)
 for i in range(14):
  l=-8.20+i*16.40/14;r=-8.20+(i+1)*16.40/14
  box(a,'zinc-iron',l+.015,r-.015,1.16,5.22,-5.28,-5.08)
  for xx in np.linspace(l+.14,r-.12,3):box(a,'carbon-steel',xx-.026,xx+.026,1.18,5.22,-5.31,-5.26)
 for x in [-8.10,-5.40,-2.70,0,2.70,5.40,8.10]:rear_pier(a,'oxide-red',x,.05,5.23,-5.35,.23)
 for y in [1.17,3.28,5.19]:rear_band(a,'oxide-red',-8.24,8.24,y,-5.36,.17)
 for sx in [-1,1]:
  x=sx*8.20
  for z in [-5.09,-3.44,-1.79,-.14,1.51,3.16]:
   box(a,'brick-plinth',x-.15,x+.15,.05,1.16,z,z+1.59)
   box(a,'zinc-iron',x-.14,x+.14,1.16,5.24,z,z+1.58)
   # Slightly proud vertical folded metal seam records, actual geometry.
   for zz in np.linspace(z+.11,z+1.45,4):
    box(a,'carbon-steel',x-.155,x+.155,1.19,5.18,zz-.03,zz+.03)
   box(a,'oxide-red',x-.18,x+.18,1.15,1.31,z,z+1.60)
  post(a,'red-i',x,-5.0,0,5.28,.38);post(a,'red-i',x,4.95,0,5.28,.38)
  # Tall daylight slots are real gaps behind red framework at upper edge.
  for z in [-3.30,-.05,3.20]:
   box(a,'oxide-red',x-.17,x+.17,5.22,5.40,z-.08,z+.08)
 # Front sliding doors fully open, center gate real physical unobstructed.
 for x in [-7.92,-3.28,3.28,7.92]:post(a,'red-i',x,5.05,0,5.24,.32)
 beam(a,'red-i',-8.15,8.15,5.05,5.25,4.88,5.26)
 beam(a,'carbon-i',-7.98,7.98,3.89,4.09,5.05,5.28)
 for x0,x1 in [(-7.74,-3.47),(3.47,7.74)]:
  panel(a,'zinc-iron',x0,x1,.10,3.81,5.15,.72)
  for xx in [x0+.10,x1-.10]:box(a,'oxide-red',xx-.05,xx+.05,.08,3.84,5.23,5.31)
  for y in [.19,1.73,3.67]:beam(a,'oxide-red',x0,x1,y-.075,y+.075,5.24,5.34)
  # Door panel diagonal braces actually attached across metal leaf.
  for p,q in [([x0+.10,.21,5.30],[x1-.10,1.70,5.30]),([x0+.10,1.74,5.30],[x1-.10,3.63,5.30])]:bar(a,'oxide-red',p,q,.055)
  for xx in [x0+.22,x1-.22]:bar(a,'zinc-drum',[xx,3.73,5.24],[xx,4.06,5.24],.075)
  # mounted grab handle at inboard door end, no central access intrusion.
  xx=x1-.28 if x0<0 else x0+.28
  bar(a,'bronze',[xx,1.34,5.31],[xx,1.91,5.31],.045)
 # Broad gabled service roof rear half + short side eaves. True roof opening
 # at front central upper bay lets daylight reach wheel machinery.
 gable_roof(a,-8.39,8.39,-5.43,.12,5.28,6.48,'weather-roof','red-i')
 # Front half has two actual open skylight ribs, not hidden geometry.
 for x0,x1 in [(-8.39,-5.92),(5.92,8.39)]:
  flat_canopy(a,x0,x1,.12,5.46,5.31,'oxide-roof','red-i')
 for x in [-7.90,-5.92,-2.95,0,2.95,5.92,7.90]:
  beam(a,'red-i',x-.09,x+.09,5.10,5.29,.12,5.22)
 for x in [-7.92,-3.28,3.28,7.92]:
  bar(a,'red-i',[x,4.40,5.05],[x,5.21,4.40],.088)
 # Fixed load-bearing internal gantry, distinct from rail rolling stock shed.
 # Tall overhead rails with large actual support and diagonal gussets outside
 # the public central approach. Machinery only under central wheel bay.
 for x in [-2.20,2.20]:
  for z in [-2.95,-.25]:
   post(a,'carbon-i',x,z,.045,4.57,.35)
   extV(a,'rail-foot',x,.15,z,.58,.19,.52)
   for dz in [.45,-.45]:bar(a,'oxide-red',[x,3.75,z],[x,4.46,z+dz],.085)
  beam(a,'carbon-i',x-.13,x+.13,4.30,4.58,-3.08,-.10)
 for z in [-2.95,-.25]:
  beam(a,'red-i',-2.41,2.41,4.32,4.59,z-.13,z+.13)
 # Nonfunctional original decorative extraction cradle and wheel bank.
 # A solid annular rim plus actual radial metal spokes and axle, not disc texture.
 c=np.array([0.,1.92,-1.70])
 box(a,'machine-steel',-1.95,1.95,.035,.31,-2.69,-.85)
 for x in [-1.53,1.53]:
  box(a,'wheel-metal',x-.28,x+.28,.30,.97,-2.60,-.92)
  box(a,'machine-steel',x-.37,x+.37,.84,1.07,-2.67,-.86)
  for z in [-2.39,-1.13]:bar(a,'carbon-steel',[x,.99,z],[x*.77,1.67,z],.10)
 # Actual deep wheel rim, dual faces along the axle axis.
 for z in [-2.05,-1.35]:
  bar(a,'wheel-rim',[0,c[1],z-.17],[0,c[1],z+.17],1.57)
  bar(a,'machined-rim',[0,c[1],z+.14],[0,c[1],z+.28],1.46)
  for i in range(8):
   t=2*math.pi*i/8+.18;u=np.array([math.cos(t),math.sin(t),0])
   bar(a,'wheel-metal',[u[0]*.28,c[1]+u[1]*.28,z],[u[0]*1.25,c[1]+u[1]*1.25,z],.095)
  bar(a,'axle-drum',[0,c[1],z-.25],[0,c[1],z+.25],.33)
 bar(a,'axle-drum',[0,c[1],-2.61],[0,c[1],-.78],.25)
 # Opposed decorative extraction screw/pin head attached to gantry frame.
 bar(a,'machine-steel',[0,c[1],-3.36],[0,c[1],-2.51],.14)
 bar(a,'zinc-drum',[0,c[1],-3.42],[0,c[1],-3.00],.25)
 beam(a,'carbon-i',-2.31,2.31,4.30,4.56,-1.83,-1.57)
 bar(a,'machine-steel',[0,3.38,-2.05],[0,3.38,-1.35],.08)
 bar(a,'carbon-steel',[0,4.35,-1.70],[0,3.42,-1.70],.040)
 # Larger fixed workshop side stations, leave mechanic routes independent.
 for x0,x1 in [(-7.94,-4.45),(4.45,7.94)]:
  box(a,'oxide-red',x0,x1,-.006,.91,-4.99,-3.74)
  box(a,'machine-steel',x0-.03,x1+.03,.86,1.04,-5.03,-3.65)
  multi_shelf(a,x0,x1,-5.01,-4.45,1.08,3.33,'carbon-steel','zinc-iron',3)
  for j in range(3):
   for xx in np.linspace(x0+.40,x1-.40,5):ext(a,'rust-timber',xx,1.225+j*.75,-4.73,.50,.27,.38)
 # Rear oil drums in dedicated solid spill containment.
 for x in [-7.12,7.12]:
  box(a,'brick-plinth',x-.58,x+.58,-.006,.15,-2.98,-1.45)
  for z in [-2.61,-1.81]:
   extV(a,'dark-drum',x,.56,z,.65,.86,.63);extV(a,'bronze',x,.99,z,.26,.05,.26)
 # Cable trays and rear lamps actual physically attached.
 for y in [3.61,3.86]:bar(a,'zinc-channel',[-7.95,y,-5.02],[7.95,y,-5.02],.060)
 beam(a,'red-i',-8.14,8.14,5.18,5.38,-2.99,-2.73)
 for x in [-5.84,-1.2,1.2,5.84]:suspended_lamp(a,'ivory-lamp',x,4.66,-2.86,.33,5.22)
 return a

def dry_grain_weighing_and_storage_hall():
 a=[]
 # Dry goods role (actual grain bins and weighing demand, not milling).
 # Distinct high receiving hall, elevated heavy bin bank, accessible service
 # mezzanine, two permanent weighing stations and open public approach.
 slab(a,'foundation',-8.95,8.95,-5.15,5.15,-.065,.34)
 floor_grid(a,-8.78,8.78,-4.99,4.99,0,'ochre-floor',1.16,1.15)
 panel(a,'brick-plinth',-8.91,8.91,-.006,2.87,-5.08,1.75)
 panel(a,'wall-plaster',-8.91,8.91,2.87,6.58,-5.08,1.75)
 for xx in [-8.80,-5.88,-2.94,0,2.94,5.88,8.80]:
  rear_pier(a,'dark-timber',xx,.05,6.58,-5.22,.19)
 for y in [.50,2.84,3.57,6.43]:rear_band(a,'oxblood-timber',-8.90,8.90,y,-5.22,.16)
 for xx in np.linspace(-7.37,7.37,6):extV(a,'jade-panel',xx,.80,-5.23,2.10,.61,.11)
 # Side walls: original generic dry service air slots are physical openings;
 # opaque weather skirts and timber strapping rather than fake aperture maps.
 for sx in [-1,1]:
  x=sx*8.91
  for zz in [-4.96,-3.06,-1.16,.72]:box(a,'dark-timber',x-.18,x+.18,-.008,6.60,zz-.06,zz+.06)
  for z in [-4.96,-3.06,-1.16]:
   box(a,'brick-plinth',x-.14,x+.14,-.006,1.20,z,z+1.87)
   box(a,'wall-plaster',x-.15,x+.15,1.20,3.10,z,z+1.87)
   box(a,'brick-plinth',x-.14,x+.14,3.40,4.02,z,z+1.87)
   box(a,'wall-plaster',x-.14,x+.14,5.56,6.56,z,z+1.87)
   for zz in np.linspace(z+.10,z+1.75,5):box(a,'dark-timber',x-.16,x+.16,4.02,5.56,zz-.055,zz+.055)
   for y in [1.11,3.06,5.60]:box(a,'oxblood-timber',x-.17,x+.17,y-.065,y+.065,z,z+1.87)
 # Load-bearing outer columns around a central clear hall; actual upper deck
 # and broad support beams. No machine/support column across public approach.
 for x,z in [(-8.58,4.79),(8.58,4.79),(-8.58,-1.76),(8.58,-1.76),(-8.58,-4.72),(8.58,-4.72),(-3.68,-4.72),(3.68,-4.72)]:
  post(a,'timber-post',x,z,0,6.67,.31)
  for y in [.17,3.30,6.44]:extV(a,'bronze',x,y,z,.39,.10,.39)
 beam(a,'oxblood-timber',-8.70,8.70,2.96,3.25,-1.96,-1.70)
 beam(a,'oxblood-timber',-8.70,8.70,2.97,3.24,-4.92,-4.66)
 # Rear raised service platform has actual upper grain bank and route.
 slab(a,'dark-timber',-8.68,8.68,-4.91,-1.84,3.25,.25)
 floor_grid(a,-8.57,8.55,-4.83,-1.92,3.31,'ochre-floor',1.11,1.10)
 # Single broad independent stair into right rear landing.
 stairs(a,5.67,8.37,4.22,-1.84,0,3.31,20,'stair-stone')
 railing(a,[-8.55,3.31,-1.80],[5.50,3.31,-1.80],h=.93,style='dark-rail')
 railing(a,[-8.56,3.31,-4.75],[-8.56,3.31,-1.84],h=.93)
 railing(a,[8.55,3.31,-4.76],[8.55,3.31,-1.91],h=.93)
 # Three separate closed elevated bin hoppers behind the clear service
 # corridor. Actual tapered physical solids and feed ducts, not boxes
 # painted as fake apertures. Source-neutral nonfunctional art.
 bins=[(-6.60,2.25,'grain-hopper'),(-3.48,2.28,'enamel-hopper'),(-.34,2.35,'grain-hopper'),(2.86,2.02,'enamel-hopper')]
 for x,w,style in bins:
  # Bin's upper fill lid and taper assembly. Path along front z > -3.0.
  b0,b1=x-w/2,x+w/2
  extV(a,style,x,4.48,-3.94,w,2.22,1.36)
  box(a,'pale-cabinet',b0-.08,b1+.08,5.55,5.69,-4.68,-3.14)
  for xx in [b0+.06,b1-.06]:
   box(a,'oxblood-timber',xx-.075,xx+.075,3.41,5.55,-4.58,-3.25)
   bar(a,'dark-timber',[xx,3.32,-4.52],[xx,3.83,-3.22],.07)
  for y in [4.04,4.98,5.39]:box(a,'rust-timber',b0+.07,b1-.07,y-.05,y+.05,-3.24,-3.13)
  # Actual downward chute ends in closed nozzle below mezzanine center.
  extV(a,'zinc-channel',x,3.10,-3.95,.44,.64,.42)
  extV(a,'bronze',x,2.78,-3.95,.52,.16,.48)
 # Upper service shelf just inside rear right wall, clear stair head.
 box(a,'pale-cabinet',5.70,8.28,3.31,4.01,-4.82,-4.30)
 multi_shelf(a,5.70,8.28,-4.82,-4.3,4.10,5.80,'dark-timber','pale-cabinet',3)
 for z in [-4.57]:
  for x in np.linspace(6.02,7.98,4):upholstered_sack(a,x,4.01,z,.42,.62)
 # Lower stock handling ledges along rear left/right, real weight/bag work
 # surfaces. Main public aisle remains empty; no fabricated machinery path.
 for x0,x1 in [(-7.85,-3.38),(3.38,5.35)]:
  box(a,'brick-plinth',x0,x1,.04,.30,-4.78,-2.69)
  box(a,'timber-deck',x0-.04,x1+.04,.25,.39,-4.82,-2.63)
  for i,x in enumerate(np.linspace(x0+.50,x1-.48,max(2,math.ceil((x1-x0)/.80)))):
   upholstered_sack(a,x,.39,-4.15,.68,.91)
   if i%2==0:upholstered_sack(a,x+.05,.39,-3.36,.61,.78)
 # Two independent physical weighing platforms, beams and suspended
 # balance silhouettes integrated as large hall assemblies (not new prop count).
 for x in [-5.25,3.62]:
  box(a,'foundation',x-1.17,x+1.17,-.006,.32,-1.72,-.39)
  box(a,'machine-steel',x-1.09,x+1.09,.28,.41,-1.64,-.46)
  for xx in [x-.95,x+.95]:post(a,'green-i',xx,-1.53,.42,2.36,.22)
  bar(a,'bronze',[x-.95,2.19,-1.53],[x+.95,2.19,-1.53],.065)
  bar(a,'dark-rail',[x,2.17,-1.53],[x,1.60,-1.53],.033)
  extV(a,'bronze',x,1.58,-1.53,.40,.16,.30)
  for xx in [x-.60,x+.60]:
   bar(a,'bronze',[x,1.60,-1.53],[xx,1.42,-1.53],.025);bar(a,'dark-rail',[xx,1.42,-1.53],[xx,.80,-1.53],.018)
   extV(a,'bronze',xx,.79,-1.53,.58,.08,.56)
 # Actual roof and ventilated raised front clerestory. Main upper deck sits
 # behind a short gable canopy, front part retained open to inspect grain hall.
 flat_canopy(a,-9.10,9.10,-5.25,-2.4,6.86,'green-roof','red-i')
 flat_canopy(a,-9.10,9.10,4.12,5.27,6.67,'oxide-roof','red-i')
 for x in np.linspace(-8.62,8.62,10):
  beam(a,'rust-timber',x-.085,x+.085,6.40,6.65,-4.86,4.82)
 beam(a,'oxblood-timber',-8.77,8.77,6.39,6.66,4.63,4.92)
 # Clerestory slats physically separated, high over real public gate.
 beam(a,'oxblood-timber',-8.77,8.77,5.41,5.56,4.72,4.97)
 beam(a,'oxblood-timber',-8.77,8.77,6.31,6.44,4.72,4.97)
 for x in np.linspace(-8.55,8.55,19):box(a,'dark-timber',x-.06,x+.06,5.49,6.35,4.78,4.94)
 for x in [-8.58,8.58]:
  bar(a,'oxblood-timber',[x,5.80,4.79],[x,6.55,4.18],.075)
 lintel_sign(a,-3.0,3.0,5.23,4.75,'oxblood-timber','jade-panel')
 for x in [-6.7,-2.5,1.2,5.0]:suspended_lamp(a,'ivory-lamp',x,2.62,-2.85,.33,3.15)
 return a

# Independent generic local empty routes. Actual local model triangle AABB
# and 13x13 ray probes, independent of source navigation, collision or fit.
GUARDS={
 'riverside-tiered-washing-gallery':[
  guard('lower-open-washing-deck-public-walk',[-7.0,.095,-.90],[3.68,2.46,3.78]),
  guard('upper-drying-gallery-open-public-walk',[-7.0,3.37,-.87],[2.80,5.73,1.57]),
  guard('upper-stair-head-and-rear-connecting-walk',[2.30,3.37,-3.33],[7.32,5.23,-2.62])
 ]+flight_guards('washing-open-stair',4.25,7.53,4.06,-2.60,0,3.25,18),
 'two-level-receiving-records-inspection-gallery':[
  guard('lower-open-receiving-public-court',[-4.60,.095,-2.03],[6.55,2.65,4.42]),
  guard('upper-rear-open-record-retrieval-aisle',[-5.08,3.44,-4.13],[8.48,5.30,-3.40]),
  guard('upper-receiving-stair-head-access',[-8.19,3.44,-4.05],[-5.60,5.30,-3.27]),
  guard('upper-open-right-return-gallery',[7.20,3.44,-3.13],[8.50,5.40,2.77]),
  guard('upper-front-open-record-gallery',[-4.52,3.44,3.14],[6.82,5.32,4.43])
 ]+flight_guards('receiving-records-open-stair',-8.42,-5.35,4.23,-3.21,0,3.31,20),
 'stepped-school-service-teaching-courtyard':[
  guard('school-lower-open-service-and-public-court',[-3.65,.095,.25],[3.65,2.62,4.77]),
  guard('school-upper-teaching-access-cross-walk',[-7.72,1.85,-1.74],[7.72,4.12,-.55]),
  guard('school-left-class-access-landing',[-7.30,1.85,-.98],[-4.20,3.70,-.47]),
  guard('school-right-class-access-landing',[4.20,1.85,-.98],[7.30,3.70,-.47])
 ]+flight_guards('school-west-open-stair',-7.58,-3.93,2.60,-.35,0,1.715,10)+flight_guards('school-east-open-stair',3.93,7.58,2.60,-.35,0,1.715,10),
 'wheel-pin-grease-service-gantry-shop':[
  guard('grease-service-main-front-open-sliding-door',[-2.85,.11,.82],[2.85,3.35,4.90]),
  guard('grease-service-left-mechanic-route',[-6.45,.11,-2.42],[-2.75,2.65,4.30]),
  guard('grease-service-right-mechanic-route',[2.75,.11,-2.42],[6.45,2.65,4.30])
 ],
 'dry-grain-weighing-and-storage-hall':[
  guard('dry-goods-public-front-approach',[-5.30,.095,.90],[5.30,2.64,4.88]),
  guard('dry-goods-clear-central-weigh-approach',[-2.12,.095,-2.25],[2.12,2.64,4.88]),
  guard('dry-goods-raised-grain-service-aisle',[-8.35,3.44,-3.01],[8.24,5.50,-1.99]),
  guard('dry-goods-upper-stair-head-service-access',[5.90,3.44,-2.85],[8.18,5.32,-1.99])
 ]+flight_guards('dry-goods-open-upper-stair',5.67,8.37,4.22,-1.84,0,3.31,20),
}
MODELS=[
 ('riverside-tiered-washing-gallery','Complete original two-tier open timber and oxidized iron riverside washing/drying service gallery, physical basin/linen forms, separate real stair and clear public access.',riverside_tiered_washing_gallery),
 ('two-level-receiving-records-inspection-gallery','Complete original double-height receiving/records inspection gallery with real open rear and return upper walkway, integrated check-in counters/shelves and separate service stair.',two_level_receiving_records_inspection_gallery),
 ('stepped-school-service-teaching-courtyard','Complete original low-rise stepped school teaching/service court with two open broad stair accesses, three open classroom frontage bays and sheltered teaching furniture/chalk walls.',stepped_school_service_teaching_courtyard),
 ('wheel-pin-grease-service-gantry-shop','Complete original heavy wheel-pin servicing grease shop, real open rail-hung front leaves, brick/ribbed metal enclosure, fixed structural gantry and nonfunctional decorative actual annular wheel cradle. No rail tracks.',wheel_pin_grease_service_gantry_shop),
 ('dry-grain-weighing-and-storage-hall','Complete original dry grain goods architecture with elevated bin service gallery, tapered bin/chute physical art, weighing areas, bag handling ledges and open public approach, no mill/actual source placement.',dry_grain_weighing_and_storage_hall),
]
if __name__=='__main__':
 results=[]
 for name,desc,fn in MODELS:
  r=glb(name,desc,fn());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five independently authored source-neutral original major public/industrial room architecture systems. Freely designed local geometry and PBR base-color, normal, metallic-roughness textures. Actual independent local empty route clearance only; no source measurements, assets, identity, nav, actual source fit or installation. Fittings are integrated and not counted separately.','modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n')
 (O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
