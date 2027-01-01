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

# Five newly authored independent architecture systems. Familiar texture/profile
# techniques are reused but all local assemblies and architectural forms are new.
for k,v in {
'frost-mineral-pale':((.63,.77,.78),.42,.0,'ceramic'),
'cold-sea-glass-mineral':((.22,.52,.61),.45,.0,'ceramic'),
'cold-ice-dark-mineral':((.23,.40,.47),.53,.0,'ceramic'),
'gold-leaf-aged':((.69,.42,.105),.52,.65,'brass'),
'lantern-amber-paper':((.76,.43,.18),.84,.0,'paper'),
'lantern-jade-paper':((.31,.61,.38),.83,.0,'paper'),
'lantern-rose-paper':((.71,.25,.22),.83,.0,'paper'),
'mould-fireclay':((.39,.31,.25),.95,.0,'sandstone'),
'raw-canvas-dyed':((.49,.37,.24),.92,.0,'canvas'),
}.items(): MATS[k]=v
for k,m in [('ice-frost','frost-mineral-pale'),('ice-mint','cold-sea-glass-mineral'),('ice-dark','cold-ice-dark-mineral'),('gold-panel','gold-leaf-aged'),('clay-mould','mould-fireclay'),('canvas-bale','raw-canvas-dyed')]:sty(k,m,chamfered(.065))
for i,(k,m) in enumerate([('cage-amber','lantern-amber-paper'),('cage-jade','lantern-jade-paper'),('cage-rose','lantern-rose-paper')]):
 t=Mesh();t.tube_profile([(-.5,.28),(-.42,.44),(-.25,.5),(.25,.5),(.42,.44),(.5,.28)],12);sty(k,m,t)
sty('cage-ring','worn-bronze-brass',annular_rim(20,.5,.42));sty('mould-annular','mould-fireclay',annular_rim(24,.5,.28))
sty('mould-square','mould-fireclay',channel());sty('cold-pipe','cold-ice-dark-mineral',barrel());sty('cold-joint','weathered-zinc-steel',barrel())
def big_floor(a,x0,x1,z0,z1,mat='cream-floor'):
 slab(a,'foundation',x0,x1,z0,z1,-.02,.34);floor_grid(a,x0+.06,x1-.06,z0+.06,z1-.06,.035,mat,1.2,1.2)
def back_shell(a,x0,x1,z,y0,y1,style='wall-plaster',frame='red-post',plinth='brick-plinth'):
 box(a,plinth,x0,x1,y0,y0+.72,z-.16,z+.16);wall_panels(a,x0,x1,y0+.67,y1,z-.13,z+.13,style,1.7)
 for x in np.linspace(x0+.14,x1-.14,5):
  post(a,frame,float(x),z+.09,y0,y1,.23)
 box(a,frame,x0,x1,y1-.16,y1+.03,z-.18,z+.18)
def side_shell(a,x,z0,z1,y0,y1,style='wall-plaster',frame='red-post'):
 box(a,'brick-plinth',x-.13,x+.13,y0,y0+.65,z0,z1)
 for i in range(4):
  a0=z0+(z1-z0)*i/4;a1=z0+(z1-z0)*(i+1)/4
  box(a,style,x-.12,x+.12,y0+.62,y1-.08,a0+.075,a1-.075)
 for z in np.linspace(z0,z1,5):post(a,frame,x,float(z),y0,y1,.25)
 box(a,frame,x-.16,x+.16,y1-.20,y1+.035,z0,z1)
def raised_table(a,x,z,w,d,style='dark-timber',top='rust-timber',y=.90):
 ext(a,top,x,y,z,w,.15,d)
 for dx in[-w*.40,w*.40]:
  for dz in[-d*.38,d*.38]:post(a,style,x+dx,z+dz,.035,y-.07,.17)
 for dz in[-d*.38,d*.38]:box(a,style,x-w*.42,x+w*.42,y-.38,y-.30,z+dz-.075,z+dz+.075)
def roof_posts(a,xs,z,y,h=4.7,mat='red-post'):
 for x in xs:post(a,mat,x,z,y,h,.35)
 box(a,'red-i',min(xs)-.2,max(xs)+.2,h-.29,h+.02,z-.18,z+.18)
def icecourt():
 a=[];big_floor(a,-9.3,9.3,-6,6,'cream-floor')
 # The raised loading platform is a complete paved architecture with cold
 # colour blocks and weathered wood support. Main through lane remains open.
 back_shell(a,-9.05,9.05,-5.73,.035,4.65,'blue-panel','blue-i','gray-stone')
 for side in[-1,1]:
  x0,x1=((-8.95,-3.25)if side<0 else(3.25,8.95))
  slab(a,'gray-stone',x0,x1,-5.53,-2.35,.43,.43)
  floor_grid(a,x0+.08,x1-.08,-5.45,-2.39,.48,'cream-floor',.95,1.02)
  # actual staggered block stack, all closed, restrained independent shapes.
  for iz,z in enumerate([-4.84,-3.88]):
   for ix,x in enumerate(np.linspace(x0+.65,x1-.65,5)):
    for lev in range(2+(ix+iz)%2):
     k=['ice-mint','ice-frost','ice-dark'][(ix+iz+lev)%3]
     extV(a,k,float(x)+(0.04 if lev%2 else 0),.76+lev*.56,z,.9,.56,.84)
  for z in [-1.08,2.8]:
   raised_table(a,(x0+x1)/2,z,3.08,1.25,'carbon-i','gray-stone',.87)
   extV(a,'ice-frost',(x0+x1)/2-.56,1.18,z,1.08,.46,.83)
   extV(a,'ice-mint',(x0+x1)/2+.63,1.13,z,.72,.36,.68)
  # Separate side cold header structure, fixed decorative industrial profile.
  post(a,'blue-i',(x0+x1)/2,-5.44,.48,4.35,.32)
  bar(a,'cold-pipe',[x0+.35,3.75,-5.33],[x1-.35,3.75,-5.33],.13)
  for x in(x0+.48,x1-.48):
   bar(a,'cold-pipe',[x,3.75,-5.33],[x,1.18,-5.33],.11)
   extV(a,'cold-joint',x,2.80,-5.33,.38,.24,.38)
   extV(a,'blue-iron',x,1.05,-5.32,.6,.33,.46)
  # sloped side shelter leaves centre actually open to daylight.
  roof_posts(a,[x0+.1,x1-.1],-2.4,.48,4.6,'blue-i')
  flat_canopy(a,x0,x1,-5.8,-2.22,4.64,'weather-roof','blue-i')
  railing(a,[x0+.10,.48,-2.43],[x1-.10,.48,-2.43],h=.65,postPitch=1.6,style='blue-iron')
 # Long upper insulated return lintel, central through doorway remains real.
 box(a,'blue-i',-9.15,9.15,4.47,4.71,-5.47,-5.11)
 for x in[-2.55,2.55]:post(a,'gray-stone',x,-5.40,.035,4.55,.31)
 lintel_sign(a,-2.3,2.3,4.14,-5.36,'blue-iron','cream-wall-tile')
 for x in [-7.7,-4.7,4.7,7.7]:suspended_lamp(a,'ivory-lamp',x,3.83,-2.45,.35,4.52)
 return a
def cage_assembly(a,x,top,z,r,style):
 h=.80 if r<.48 else 1.03;bot=top-h
 extV(a,style,x,(bot+top)/2,z,r*1.22,h*.72,r*1.22)
 for y in [bot+.10,bot+h*.45,top-.09]:extV(a,'cage-ring',x,y,z,r*2,.065,r*2)
 for j in range(10):
  t=j*math.tau/10;xx=x+r*.455*2*math.cos(t);zz=z+r*.455*2*math.sin(t)
  bar(a,'bronze-rail',[xx,bot+.10,zz],[xx,top-.09,zz],.014)
 extV(a,'bronze',x,bot+.025,z,r*.46,.11,r*.46)
 extV(a,'bronze',x,top-.025,z,r*.49,.12,r*.49)
def birdarcade():
 a=[];big_floor(a,-8.9,8.9,-5.55,5.55,'ochre-floor')
 # Old city roof bearing stage: lower mineral plinth and raised central
 # public walkway, two flanking contest terraces and roofline arcade.
 back_shell(a,-8.66,8.66,-5.24,.035,4.85,'wall-plaster','red-post','jade-panel')
 for side in[-1,1]:
  x0,x1=((-8.65,-3.05)if side<0 else(3.05,8.65))
  slab(a,'foundation',x0,x1,-4.98,-.60,.43,.43)
  deck_planks(a,x0+.04,x1-.04,-4.96,-.62,.46,'timber-deck',.53,.10)
  for x in [x0+.25,x1-.25]:post(a,'red-post',x,-4.73,.46,5.05,.36)
  for x in[x0+.25,x1-.25]:post(a,'red-post',x,-.88,.46,5.05,.36)
  flat_canopy(a,x0,x1,-5.2,-.58,5.12,'green-roof','red-i')
  for q in[-3.6,-2.0]:
   raised_table(a,(x0+x1)/2,q,2.90,1.05,'oxblood-timber','rust-timber',.85)
   # actual abstract judge display panels, no sourced symbols.
   extV(a,'record-paper',(x0+x1)/2,.96,q,1.45,.05,.7)
  # step access along front, no central bottleneck.
  stairs(a,x0+.35,x1-.35,.86,-.62,.035,.46,3,'stair-stone','green-rail',True)
  railing(a,[x0+.11,.46,-.63],[x0+.28,.46,-.63],h=.8,postPitch=1.2)
 for x in[-7.9,7.9]:
  for z in[-.4,3.7]:post(a,'red-post',x,z,.035,5.05,.37)
 for iz,z in enumerate([-4.1,-1.65,1.1,3.70]):
  # Long open suspension across actual entire route, vertical free clearance.
  box(a,'red-i',-8.08,8.08,4.68,4.96,z-.12,z+.12)
  for x in[-6.12,-3.9,0,3.9,6.12]:
   radius=.43 if x else .60;top=4.55 if x else 4.65
   bar(a,'bronze-rail',[x,4.74,z],[x,top-.03,z],.024)
   cage_assembly(a,x,top,z,radius,('cage-amber','cage-jade','cage-rose')[(iz+int(abs(x)))%3])
 # Full end contest gallery entrance through open central route.
 for x in(-7.9,7.9):box(a,'red-i',x-.14,x+.14,4.69,4.99,-5.14,3.92)
 lintel_sign(a,-2.8,2.8,4.90,3.70,'red-post','gold-panel')
 return a
def gildyard():
 a=[];big_floor(a,-8.35,8.35,-5.9,5.9,'ochre-floor')
 back_shell(a,-8.15,8.15,-5.63,.035,5.2,'wall-plaster','oxblood-timber','brick-plinth')
 for x in[-8.10,8.10]:side_shell(a,x,-5.52,1.92,.035,4.38,'wall-plaster','oxblood-timber')
 # Rear tall glazed-look solid gold-leaf decorative pattern leaves; fixed
 # workshop screens, deliberately opaque no fictitious glass.
 for ix,x in enumerate([-6.7,-4.4,-2.2,0,2.2,4.4,6.7]):
  for k in range(3):
   y=1.05+k*1.10
   extV(a,'oxblood-timber',x,y,-5.45,1.91,.98,.14)
   extV(a,'gold-panel',x,y,-5.345,1.65,.77,.095)
   for s in[-1,1]:extV(a,'bronze',x+s*.73,y,-5.27,.034,.78,.045)
 for side in[-1,1]:
  lo,hi=((-7.95,-3.35)if side<0 else(3.35,7.95))
  # U-shaped side wings roof, two large actual craft worktable stations.
  roof_posts(a,[lo+.10,hi-.10],2.35,.035,4.40,'red-post')
  flat_canopy(a,lo,hi,-5.55,2.50,4.43,'oxide-roof','red-i')
  for z in[-3.45,.5]:
   cx=(lo+hi)/2;raised_table(a,cx,z,3.02,1.45,'dark-timber','rust-timber',.87)
   for j in[-1,0,1]:
    extV(a,'gold-panel',cx+j*.85,.99,z,.60,.065,.76)
   for j in[-1,1]:extV(a,'bronze',cx+j*1.04,1.15,z-.49,.35,.21,.33)
  for z in[-2.45,1.65]:seat_bench(a,lo+.3,hi-.3,z,z+.40,.46,'oxblood-timber')
  # wind screen slats beside continuous roof, genuine open gap.
  for z in np.linspace(-5.1,1.65,11):extV(a,'oxblood-timber',lo-.02 if side<0 else hi+.02,2.70,float(z),.13,2.08,.14)
 for x in[-5.5,5.5]:suspended_lamp(a,'bronze-lamp',x,3.82,1.80,.42,4.43)
 roof_posts(a,[-8.17,-3.12,3.12,8.17],-3.86,.035,5.03,'red-post')
 flat_canopy(a,-8.20,8.20,-5.78,-3.66,5.15,'green-roof','red-i')
 lintel_sign(a,-2.6,2.6,4.84,-3.75,'oxblood-timber','gold-panel')
 return a
def mouldshed():
 a=[];big_floor(a,-9.30,9.30,-6,6,'ochre-floor')
 back_shell(a,-9.07,9.07,-5.75,.035,5.24,'gray-stone','carbon-i','brick-plinth')
 for x in(-9.06,9.06):side_shell(a,x,-5.60,5.42,.035,4.56,'brick-plinth','carbon-i')
 # Broad rear sawtooth roofing and massive industrial open-pillared front.
 for z0,z1,lo,hi in [(-5.80,-3.82,4.71,5.82),(-3.67,-1.72,4.76,5.93),(-1.58,.34,4.75,5.88)]:
  vv=np.array([0,hi-lo,z1-z0]);L=np.linalg.norm(vv);vv/=L
  for i in range(17):
   x0=-9.12+18.24*i/17;x1=-9.12+18.24*(i+1)/17
   a.append(('weather-roof',sheet_matrix([(x0+x1)/2,(lo+hi)/2,(z0+z1)/2],[1,0,0],vv,x1-x0-.02,L,.15)))
  box(a,'red-i',-9.12,9.12,lo-.17,lo,z0-.07,z0+.07)
  box(a,'red-i',-9.12,9.12,hi-.19,hi,z1-.08,z1+.08)
  for x in[-8.87,-3.15,3.15,8.87]:
   post(a,'carbon-i',x,z0+.06,.035,lo,.31);post(a,'carbon-i',x,z1-.05,.035,hi,.31)
 # high front canopy on side wings only; central open front bay.
 for side in[-1,1]:
  lo,hi=((-9.04,-3.03)if side<0 else(3.03,9.04))
  roof_posts(a,[lo+.18,hi-.18],5.13,.035,4.64,'carbon-i')
  flat_canopy(a,lo,hi,.30,5.33,4.68,'oxide-roof','red-i')
  # actual large closed casting-pattern receptacles, no operative furnace.
  for z in[-3.4,-.44,2.65]:
   cx=(lo+hi)/2;raised_table(a,cx,z,4.85,1.58,'carbon-i','gray-stone',1.0)
   for j,dx in enumerate([-1.48,0,1.48]):
    if j%2:extV(a,'mould-square',cx+dx,1.28,z,1.10,.46,1.05)
    else:extV(a,'mould-annular',cx+dx,1.28,z,1.25,.48,1.25)
   for j in[-1,1]:extV(a,'clay-mould',cx+j*1.87,.28,z, .61,.49,.57)
  # masonry return rack with large blank blocks.
  multi_shelf(a,lo+.23,hi-.23,-5.19,-4.30,.08,2.66,'carbon-i','gray-stone',2)
  for y in [.38,1.64,2.93]:
   for x in np.linspace(lo+.55,hi-.55,7):extV(a,'clay-mould',float(x),y,-4.75,.56,.55,.66)
 box(a,'red-i',-9.12,9.12,4.46,4.70,5.03,5.27)
 lintel_sign(a,-2.68,2.68,4.31,5.17,'carbon-i','oxide-red')
 return a
def curtains():
 a=[];big_floor(a,-9.25,9.25,-6.0,6.0,'cream-floor')
 back_shell(a,-9.03,9.03,-5.73,.035,6.78,'wall-plaster','red-post','jade-panel')
 for x in[-9.02,9.02]:side_shell(a,x,-5.6,-1.9,.035,6.65,'wall-plaster','oxblood-timber')
 # Independent raised rear textile-rail loft with open upper walkway. Full
 # lower fabric-working floor and actual stair at left, not laundry tiers.
 deck_planks(a,-8.88,8.88,-5.56,-2.21,3.42,'timber-deck',.57,.15)
 for x in[-8.79,-5.52,-2.8,2.8,5.6,8.79]:
  post(a,'red-post',x,-2.29,.035,3.43,.31);post(a,'red-post',x,-5.46,.035,6.55,.27)
 box(a,'red-i',-8.92,8.92,3.15,3.39,-2.39,-2.2)
 box(a,'red-i',-8.92,8.92,3.15,3.39,-5.56,-5.35)
 for xa,xb in[(-5.12,8.70)]:railing(a,[xa,3.42,-2.21],[xb,3.42,-2.21],h=.92,postPitch=1.3,style='green-rail',top='bronze-rail')
 stairs(a,-8.72,-5.36,4.70,-2.24,.035,3.42,20,'stair-timber','green-rail',True)
 # colored pleated curtain rails on actual back loft, leaves hung and
 # attached to a fixed structure, central working aisle itself empty.
 for x in[-8.45,-5.30,-2.2,.9,4.0,7.1]:post(a,'oxblood-timber',x,-4.88,3.42,6.45,.20)
 for z in[-4.92,-4.42]:bar(a,'bronze-rail',[-8.66,6.33,z],[8.76,6.33,z],.063)
 for j,x in enumerate(np.linspace(-7.2,7.2,7)):
  k=['lndry-red','lndry-ochre','lndry-moss','lndry-ivory','lndry-blue'][j%5];clothes(a,k,float(x),6.33,-4.75,1.88,2.45,.65)
  extV(a,'bronze',float(x),6.37,-4.77,.21,.14,.19)
 # Right-side lower pleating benches with nonfunctional roll/spool art.
 for x,z in[(4.9,2.5),(4.9,-.20),(7.55,2.5),(7.55,-.20)]:
  raised_table(a,x,z,1.85,1.75,'dark-timber','rust-timber',.88)
  extV(a,'canvas-bale',x,.99,z,1.18,.13,1.22)
  for dx in[-.53,.53]:a.append(('dark-drum',rod_matrix([x+dx,1.08,z-.57],[x+dx,1.08,z+.57],.14)))
  for k in [-1,1]:extV(a,'record-paper',x+k*.34,1.06,z+.35,.38,.05,.48)
 # right wall tall stacked frame/side return, wide open front working bay.
 roof_posts(a,[-8.88,-5.22,3.02,8.88],5.37,.035,6.50,'red-post')
 for x in[-8.88,-5.22,3.02,8.88]:
  bar(a,'red-i',[x,6.45,-5.55],[x,6.45,5.37],.12)
 flat_canopy(a,-9,9,-5.66,-3.38,6.64,'green-roof','red-i')
 flat_canopy(a,3.05,9,-3.35,5.51,6.57,'oxide-roof','red-i')
 box(a,'red-i',-9.05,9.05,6.27,6.49,5.24,5.49)
 lintel_sign(a,-2.68,2.68,6.14,5.43,'oxblood-timber','canvas-bale')
 for x,z in[(4.9,2.50),(7.55,-.20)]:suspended_lamp(a,'ivory-lamp',x,3.84,z,.48,6.59)
 return a
MODELS=[
 ('ice-market-cold-pipe-block-workcourt','Original open ice-market cold block staging/loading and decorative cold-header work court; complete two-sided sheltered work banks and central through route.',icecourt),
 ('raised-bird-lantern-contest-arcade','Original whole raised market structure with twin contest terraces and over-street suspended colored lantern/cage arcade; actual stairs and clear pedestrian lane.',birdarcade),
 ('gold-leaf-guild-wind-screen-workcourt','Original open gilding craft work court with U-shaped covered wings, raised gold leaf screen wall and actual side workshop furnishings.',gildyard),
 ('sawtooth-mould-pattern-sorting-shed','Original industrial sorting shed with sawtooth weather skin, sheltered pattern receptacle arrays, fixed nonfunctional manufacturing art, and central open passage.',mouldshed),
 ('curtain-runner-pleating-and-folding-loft','Original large textile pleating workshop and curtain-runner loft, independent stairs, folded hanging cloth geometry and open upper/lower circuits.',curtains)
]
GUARDS={
'ice-market-cold-pipe-block-workcourt':[guard('ice-yard-full-open-central-aisle',[-2.8,.10,-4.80],[2.8,2.50,5.35]),guard('ice-yard-front-public-crossing',[-8.6,.10,4.55],[8.6,2.35,5.45])],
'raised-bird-lantern-contest-arcade':[guard('bird-contest-central-through-lane',[-2.50,.10,-4.65],[2.50,2.52,4.82]),guard('bird-roof-front-crossing',[-7.0,.10,4.35],[7.0,2.50,5.2])],
'gold-leaf-guild-wind-screen-workcourt':[guard('gilding-central-clear-court',[-2.72,.10,-4.72],[2.72,2.50,5.35]),guard('gilding-front-open-entry',[-7.35,.10,3.18],[7.35,2.4,5.30])],
'sawtooth-mould-pattern-sorting-shed':[guard('mould-shed-public-through-aisle',[-2.62,.10,-5.10],[2.62,2.55,5.56]),guard('mould-shed-front-clear-load-landing',[-2.74,.10,3.8],[2.74,3.15,5.58])],
'curtain-runner-pleating-and-folding-loft':[guard('curtain-open-lower-working-crossing',[-2.76,.10,-1.80],[2.76,2.48,5.10]),guard('curtain-upper-retrieval-walk',[-4.9,3.50,-3.45],[8.45,5.40,-2.46])]+flight_guards('left-textile-loft-stair',-8.72,-5.36,4.70,-2.24,.035,3.42,20)
}
if __name__=='__main__':
 results=[]
 for name,desc,f in MODELS:
  r=glb(name,desc,f());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five new independently authored freely dimensioned source-neutral complete civic and industrial architectural trade-workcourt systems. Generated PBR base-color normal metallic-roughness; no copied source asset, role identity, placement, route or game fit.','modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n')
 (O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
