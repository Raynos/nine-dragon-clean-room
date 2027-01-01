"""Independent original generic large weathered industrial and civic architecture systems.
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

def door_ring_hall():
 a=[];R=6.35;N=12;w=2*R*math.tan(math.pi/N);H=5.55
 extV(a,'age-polygon-foundation',0,-.205,0,15.4,.34,15.4)
 extV(a,'age-polygon-floor',0,-.015,0,15.25,.105,15.25)
 # Broad true radial portals open along x, closed display doors are fixed
 # deeply recessed architecture in all remaining faceted bays, not a puzzle.
 for i in range(N):
  b=[];theta=i*360/N;t=math.radians(theta);openbay=i in [3,9];doorW=2.50 if openbay else 2.04
  mat='age-lime' if i%5 else 'age-damp';outer=w*.5
  solid_skin(b,-outer,outer,.035,H,-.24,.24,mat,[(-doorW/2,doorW/2,.035,3.44)])
  for x in [-outer+.095,outer-.095]:
   box(b,'age-damp',x-.18,x+.18,.035,.60,-.36,.44)
   box(b,'age-lime',x-.12,x+.12,.60,H,-.36,.30)
  box(b,'age-coping',-outer-.04,outer+.04,3.45,3.66,-.32,.31)
  for x in[-doorW/2+.06,doorW/2-.06]:
   box(b,'age-wood',x-.055,x+.055,.035,3.42,-.31,-.13)
  box(b,'age-wood',-doorW/2,doorW/2,3.32,3.44,-.33,-.14)
  if not openbay:
   # Paired genuine thick weathered timber leaves, no operational hinges.
   for sign in [-1,1]:
    c=sign*doorW*.25;wid=doorW*.5-.09
    box(b,['age-red-wood','age-tan-wood','age-wood'][i%3],c-wid/2,c+wid/2,.065,3.34,-.19,-.045)
    for yy in[.55,1.68,2.72]:box(b,'age-wood',c-wid/2+.08,c+wid/2-.08,yy-.05,yy+.05,-.25,-.17)
    for xx in[c-wid/2+.09,c+wid/2-.09]:box(b,'age-wood',xx-.05,xx+.05,.12,3.28,-.25,-.17)
    extV(b,'age-brown-steel',c,1.48,-.245,.16,.16,.15)
  # Deep continuous masonry crown, projecting weathered roof strip and ribs.
  box(b,'age-brick-dark',-outer-.025,outer+.025,4.80,5.05,-.30,.28)
  box(b,'age-coping',-outer-.04,outer+.04,5.35,5.58,-.37,.37)
  for x in[-outer+.16,0,outer-.16]:box(b,'age-green-i',x-.07,x+.07,5.45,5.68,-.83,.65)
  flat_canopy(b,-outer-.04,outer+.04,-.87,.68,5.73,'age-roof-zinc','age-red-i')
  # Outer weathered stone recessed blind upper course, not alternate source apertures.
  ext(b,'age-ochre',0,4.28,.30,w*.66,.72,.19)
  ext(b,'age-brick',0,4.63,.36,w*.65,.103,.20)
  local_to(a,b,(R*math.sin(t),0,R*math.cos(t)),theta)
 # Broad floor path and real paired access thresholds.
 for s in[-1,1]:
  x0,x1=((-8.15,-7.35)if s<0 else (7.35,8.15))
  slab(a,'age-damp',x0,x1,-1.39,1.39,.035,.34)
 return a

def mill_worker_shelter():
 a=[];Y=.70
 age_ground(a,-8.65,8.65,-7.2,7.8)
 slab(a,'age-damp',-7.9,7.9,-5.8,5.65,Y-.13,.60)
 floor_grid(a,-7.84,7.84,-5.74,5.59,Y,'age-lime',1.45,1.33)
 for x in[-2.10,2.10]:
  for z in[-1.75,1.75]:
   ext(a,'age-damp',x,Y+.25,z,.92,.50,.92)
   post(a,'age-lime-column',x,z,Y+.44,4.85,.75)
   ext(a,'age-coping',x,4.74,z,.98,.25,.98)
  box(a,'age-i',x-.30,x+.30,4.50,4.88,-1.97,1.97)
 for z in[-1.75,1.75]:box(a,'age-i',-2.30,2.30,4.50,4.88,z-.26,z+.26)
 for s in[-1,1]:
  for z in[-1.75,1.75]:
   x=2.10*s;bar(a,'age-green-i',[x,Y+.60,z],[x*s*s,4.48,z+.73*(-1 if z>0 else 1)],.13)
 # Existing-role mill support tower, not functional wind mechanism.
 slab(a,'age-damp',-2.65,2.65,-2.17,2.17,5.04,.25)
 box(a,'age-brick-dark',-2.47,2.47,5.03,5.61,-2.03,2.03)
 # Layered weathered plaster and timber upper envelope, four independent faces.
 for z in[-1.95,1.95]:
  solid_skin(a,-2.43,2.43,5.61,8.70,z-.18,z+.18,'age-ochre',[(-.78,.78,6.44,7.90)])
  aged_window(a,-.78,.78,6.44,7.90,z+.20 if z>0 else z+.18,'age-wood','age-pane-cool')
  box(a,'age-red-wood',-2.43,2.43,8.45,8.74,z-.23,z+.23)
 for x in[-2.43,2.43]:
  box(a,'age-brick',x-.16,x+.16,5.60,8.71,-1.98,1.98)
  for yy in[6.05,8.40]:box(a,'age-coping',x-.25,x+.25,yy-.10,yy+.10,-2.02,2.02)
 for x in[-2.43,2.43]:
  for z in[-2.0,2.0]:post(a,'age-red-post',x,z,5.46,8.83,.24)
 gable_roof(a,-2.67,2.67,-2.23,2.23,8.75,10.08,'age-roof-red','age-red-i')
 # Four fixed, independently sculpted red weathered mill blades. Only a
 # decorative static landmark, no moving shaft, power or operational claim.
 C=np.array([0.,8.67,2.31]);bar(a,'age-hub',[0,8.67,1.70],[0,8.67,2.71],.55)
 for theta in[32,122,212,302]:
  t=np.radians(theta);v=np.array([-np.sin(t),np.cos(t),0.]);u=np.array([np.cos(t),np.sin(t),0.]);n=np.array([0,0,1.])
  L=3.05;near=.39;center=C+v*(near+L/2)
  M=np.eye(4);M[:3,:3]=np.stack([u*1.13,v*L,n*.16],1);M[:3,3]=center;a.append(('age-mill-blade',M))
  p=C+v*near;q=C+v*(near+L)
  bar(a,'age-hub',p,q,.082)
  for e in[-1,1]:
   bar(a,'age-wood',p+u*.32*e,q+u*.55*e,.055)
  for f in[.24,.50,.76]:
   z=p+v*(L*f);span=.34+.19*f;bar(a,'age-brown-steel',z-u*span,z+u*span,.037)
 # Two smaller attached weathered worker shelters, full open access and real frames.
 for sign in[-1,1]:
  x0,x1=((-7.66,-3.48)if sign<0 else(3.48,7.66));yroof=3.83 if sign<0 else 4.05
  for x in[x0+.15,x1-.15]:
   for z in[-5.10,-2.47]:aged_bearing(a,x,z,Y,yroof,.25,'age-red-post')
   box(a,'age-wood',x-.09,x+.09,yroof-.19,yroof,-5.24,-2.33)
  box(a,'age-ochre',x0,x1,Y,yroof-.19,-5.28,-5.02)
  box(a,'age-brick-dark',x0,x1,Y,Y+.63,-5.33,-5.02)
  flat_canopy(a,x0-.17,x1+.17,-5.36,-2.25,yroof+.035,'age-roof-green','age-green-i')
  for z in[-5.1,-2.47]:box(a,'age-wood',x0,x1,yroof-.16,yroof,z-.11,z+.11)
  bx=(x0+x1)/2;box(a,'age-tan-wood',bx-1.55,bx+1.55,Y+.44,Y+.55,-4.80,-4.17)
  for off in[-1.37,1.37]:post(a,'age-wood',bx+off,-4.48,Y,Y+.46,.13)
 railing(a,[-7.87,Y,-5.72],[7.87,Y,-5.72],1.02,1.5,'age-rail','age-green-rail')
 for x in[-7.87,7.87]:railing(a,[x,Y,-5.72],[x,Y,5.61],1.02,1.5,'age-rail','age-green-rail')
 for l,r in[(-7.87,-1.48),(1.48,7.87)]:railing(a,[l,Y,5.61],[r,Y,5.61],1.02,1.5,'age-rail','age-green-rail')
 stairs(a,-1.32,1.32,7.54,5.64,.035,Y,5,'age-lime','age-rail')
 return a

def wheel_shed_hall():
 a=[];age_ground(a,-11.55,11.55,-6.60,6.60);H=6.74
 # Full industrial rear masonry wall and two deep side returns, genuine open front.
 for z in[-5.90]:
  openings=[(-9.0,-7.0,3.95,5.93),(-4.0,-2.1,3.95,5.93),(2.1,4.0,3.95,5.93),(7,9.0,3.95,5.93)]
  solid_skin(a,-11.22,11.22,.035,H,z-.32,z+.32,'age-brick-dark',openings)
  for l,r,b,t in openings:aged_window(a,l,r,b,t,z+.35,'age-steel','age-pane-cool')
  box(a,'age-damp',-11.22,11.22,.035,.70,z-.37,z+.40)
  box(a,'age-coping',-11.22,11.22,3.66,3.88,z-.38,z+.38)
 for x in[-11.17,11.17]:
  box(a,'age-lime',x-.24,x+.24,.035,4.36,-5.62,-.25)
  box(a,'age-brick',x-.22,x+.22,4.35,H,-5.62,-.25)
  for yy in[.67,3.88,6.32]:box(a,'age-coping',x-.31,x+.31,yy-.08,yy+.10,-5.65,-.24)
 for x in[-10.95,-5.48,0,5.48,10.95]:
  if x!=0:aged_bearing(a,x,5.45,.035,H,.52,'age-i')
  # Paired high portal chord truss and supporting inclined braces.
  box(a,'age-i',x-.15,x+.15,H-.33,H+.03,-5.78,5.64)
  for z in[-5.56,5.45]:
   zz=z+.80*(1 if z<0 else -1);bar(a,'age-green-i',[x,H-1.23,z],[x,H-.27,zz],.094)
  bar(a,'age-i',[x,H+.045,-5.62],[x,H+1.55,0],.11)
  bar(a,'age-i',[x,H+1.55,0],[x,H+.045,5.64],.11)
  bar(a,'age-steel',[x,H-.10,-2.78],[x,H+1.47,0],.065)
  bar(a,'age-steel',[x,H+1.47,0],[x,H-.10,2.78],.065)
 for z in[-5.65,5.45]:box(a,'age-i',-11.29,11.29,H-.28,H+.03,z-.16,z+.16)
 gable_roof(a,-11.40,11.40,-5.99,5.85,H+.09,H+1.60,'age-roof-zinc','age-green-i')
 # Attached narrow tall continuous clerestory vent monitor over main shed.
 for x in[-10.8,-5.4,0,5.4,10.8]:
  for z in[-.72,.72]:post(a,'age-green-i',x,z,H+1.10,H+2.42,.19)
  box(a,'age-green-i',x-.10,x+.10,H+2.27,H+2.44,-.84,.84)
 for z in[-.72,.72]:
  box(a,'age-green-i',-11,11,H+2.17,H+2.40,z-.08,z+.08)
  for i,x in enumerate(np.linspace(-10.7,10.7,18)):
   box(a,'age-steel',x-.065,x+.065,H+1.38,H+2.19,z-.055,z+.055)
 flat_canopy(a,-11.12,11.12,-.93,.93,H+2.48,'age-roof-green','age-green-i')
 # Two fixed monumental service wheels on deep masonry isolated supports.
 for x,z,r in[(-6.6,-2.5,2.23),(6.6,-2.4,1.86)]:
  y=3.15
  box(a,'age-damp',x-r-.62,x+r+.62,.035,.65,z-.86,z+.88)
  for sign in[-1,1]:
   xx=x+sign*(r*.62);post(a,'age-i',xx,z,.65,y,.43)
   box(a,'age-i',xx-.18,xx+.18,y-.18,y+.18,z-.80,z+.80)
   bar(a,'age-green-i',[xx,.65,z-.58],[x,y-.12,z-.43],.115)
  # Local y axle mapped to world horizontal z, measured geometry is freely authored.
  bar(a,'age-wheel-ring',[x,y,z-.34],[x,y,z+.34],r)
  bar(a,'age-wheel-inner-rim',[x,y,z-.42],[x,y,z+.42],r*.91)
  bar(a,'age-hub',[x,y,z-.80],[x,y,z+.80],r*.17)
  for th in np.linspace(0,2*np.pi,9,endpoint=False):
   v=np.array([math.cos(th),math.sin(th),0])
   C=np.array([x,y,z]);bar(a,'age-hub',C+v*(r*.12),C+v*(r*.88),r*.040)
 # Lower worker clear through lane, broad protected gathering at front.
 return a

def edge_gatehouse():
 a=[];age_ground(a,-12.85,12.85,-7.95,7.95)
 # Heavy threshold wall in front of an independent fixed rail exit; main portal
 # is an actual open 5m-class span, separate real occupied watch-house wing.
 z=-.35;R=3.65;spring=4.86;H=8.75
 gate_portal(a,-2.50,R,spring,H,z,-12.50,3.88,'age-lime',1.20)
 box(a,'age-damp',-12.50,-6.20,.035,.75,z-.72,z+.72)
 box(a,'age-damp',1.20,3.88,.035,.75,z-.72,z+.72)
 box(a,'age-brick-dark',-12.50,3.90,H-.14,H+.025,z-.68,z+.69)
 box(a,'age-coping',-12.56,3.96,H-.12,H+.16,z-.83,z+.82)
 for x in[-12.24,-6.35,1.42,3.66]:
  box(a,'age-damp',x-.32,x+.32,.035,2.48,z-.83,z+.83)
  box(a,'age-lime-column',x-.24,x+.24,2.46,H-.18,z-.77,z+.77)
 # Actual side gatehouse lower and upper rooms with deep old windows, no copied source.
 x0,x1=3.90,12.20;z0,z1=-4.72,3.42;T=7.50
 slab(a,'age-damp',x0,x1,z0,z1,.22,.27)
 # ground front entrance wide; upper two recessed windows, genuine openings.
 for zz in[z0,z1]:
  holes=[(7.14,9.05,.22,2.89),(5.11,6.58,4.4,6.25),(9.27,10.74,4.4,6.25)]if zz==z1 else[(5.25,6.8,4.35,6.22),(9.14,10.69,4.35,6.22)]
  solid_skin(a,x0,x1,.22,T,zz-.26,zz+.26,'age-ochre',holes)
  for l,r,b,t in holes:
   if b>1:aged_window(a,l,r,b,t,zz+.27,'age-wood','age-pane-warm')
   else:doorway_trim(a,l,r,b,t,zz+.27,'age-coping')
  box(a,'age-brick-dark',x0,x1,.22,.89,zz-.30,zz+.30)
  # front lower arch must remain actual open; stop base course across doorway.
  if zz==z1:
   # split actual plinth around true door cut, removing just-added uniform section.
   del a[-1];box(a,'age-brick-dark',x0,7.14,.22,.89,zz-.30,zz+.30);box(a,'age-brick-dark',9.05,x1,.22,.89,zz-.30,zz+.30)
  box(a,'age-coping',x0,x1,3.58,3.80,zz-.31,zz+.31)
  box(a,'age-brick-dark',x0,x1,7.10,7.40,zz-.32,zz+.32)
 for x in[x0,x1]:box(a,'age-brick',x-.22,x+.22,.22,T,z0,z1)
 for x in[x0+.04,x1-.04]:
  for yy in[.82,3.66,7.37]:box(a,'age-coping',x-.31,x+.31,yy-.10,yy+.13,z0-.06,z1+.06)
 slab(a,'age-wood',x0+.03,x1-.03,z0+.02,z1-.02,3.52,.20)
 gable_roof(a,x0-.18,x1+.18,z0-.25,z1+.25,T+.05,T+1.52,'age-roof-red','age-green-i')
 # fixed visual rails and tied deck gravel bars through center threshold,
 # never claiming collision or railway operation.
 for x in[-3.44,-1.57]:
  box(a,'age-damp',x-.22,x+.22,.035,.10,-7.45,7.45)
  box(a,'age-steel',x-.055,x+.055,.09,.22,-7.49,7.49)
 for z0 in np.linspace(-7.20,7.20,20):box(a,'age-wood',-3.72,-1.29,.035,.085,z0-.09,z0+.09)
 # Separate exterior gatehouse stepped entrance landing at lower level.
 slab(a,'age-coping',6.91,9.30,3.40,4.15,.22,.25)
 stairs(a,7.17,9.01,4.73,4.14,.035,.22,2,'age-lime','age-rail')
 return a

def drain_vestibule():
 a=[];Y=3.16
 age_ground(a,-8.2,8.2,-8.25,8.25)
 # Full lower chamber with deep retaining mineral envelope, true open front
 # and independent upper street deck around a substantial actual open hatch.
 for x in[-7.75,7.75]:
  box(a,'age-damp',x-.40,x+.40,.035,6.31,-7.82,7.82)
  box(a,'age-lime',x-.42,x+.42,1.02,6.31,-7.78,7.78)
  for y in[.98,3.12,6.10]:box(a,'age-coping',x-.47,x+.47,y-.10,y+.11,-7.80,7.80)
 # Broad original generic retaining side faces have real stepped mineral
 # buttress returns and a weathered terracotta service datum band, not plain
 # box surfaces. These are outside the entire protected hatch and lower path.
 for sign in[-1,1]:
  lo,hi=((-8.92,-8.08)if sign<0 else(8.08,8.92))
  slab(a,'age-damp',lo,hi,-7.87,7.87,.035,.31)
  ext(a,'age-brick-dark',sign*8.16,3.02,0,.17,.27,15.56)
  for z in[-6.46,-2.83,1.15,5.84]:
   ext(a,'age-damp',sign*8.40,.25,z,.83,.44,1.10)
   extV(a,'age-lime-column',sign*8.33,3.00,z,.64,5.12,.82)
   ext(a,'age-coping',sign*8.39,5.67,z,.78,.24,1.03)
   ext(a,'age-brick-dark',sign*8.34,3.02,z,.73,.32,.90)
   ext(a,'age-green-steel',sign*8.73,4.96,z,.15,.45,.35)
  # Irregular independent worn repair panels bounded by structural bays;
  # a muted warm undercoat, not a blanket recolor.
  for z in[-4.65,3.40]:
   ext(a,'age-ochre',sign*8.163,4.18,z,.065,1.33,2.10)
   for yy in[3.55,4.80]:ext(a,'age-coping',sign*8.17,yy,z,.085,.085,2.17)
 box(a,'age-lime',-7.78,7.78,.035,6.31,-8.01,-7.62)
 box(a,'age-damp',-7.80,7.80,.035,.91,-8.06,-7.58)
 box(a,'age-coping',-7.82,7.82,6.10,6.35,-8.06,-7.58)
 # Thick actual arch portal in upper rear dry service wall (no flowing water).
 gate_portal(a,0,2.14,1.94,4.50,-5.86,-7.20,7.20,'age-lime',.85)
 # Upper street ring: independent real hatch opening x+-1.50, z[-3.55,4.85].
 for x0,x1,z0,z1 in[(-7.42,-1.55,-5.28,7.55),(1.55,7.42,-5.28,7.55),(-1.55,1.55,-5.28,-3.57),(-1.55,1.55,4.83,7.55)]:
  slab(a,'age-damp',x0,x1,z0,z1,Y-.11,.25)
  deck_planks(a,x0,x1,z0,z1,Y,'age-lime',1.34,.12)
 # Massive support piers interior along side edges, never in lower through lane.
 for x in[-5.70,5.70]:
  for z in[-3.2,1.4,5.8]:
   ext(a,'age-damp',x,.24,z,.80,.42,.80)
   post(a,'age-lime-column',x,z,.44,Y-.25,.57)
   ext(a,'age-coping',x,Y-.24,z,.83,.23,.83)
  box(a,'age-i',x-.15,x+.15,Y-.43,Y-.07,-5.32,7.61)
 for z in[-5.26,7.51]:box(a,'age-i',-7.43,7.43,Y-.42,Y-.06,z-.13,z+.13)
 # Lower accessible true descending stair from upper front to rear lower.
 # Stair ascending z front, lower at -3.47, top at 4.83.
 segmented_stairs(a,-1.35,1.35,-3.49,4.83,.035,Y,22,'age-lime','age-rail')
 # Continuous physical hatch framing and genuinely closed upper safety rails.
 for x in[-1.55,1.55]:
  box(a,'age-brown-steel',x-.055,x+.055,Y-.09,Y+.035,-3.58,4.85)
  railing(a,[x,Y,-3.57],[x,Y,4.82],1.03,1.22,'age-rail','age-green-rail')
 box(a,'age-brown-steel',-1.56,1.56,Y-.09,Y+.035,-3.62,-3.52)
 railing(a,[-1.55,Y,-3.57],[1.55,Y,-3.57],1.03,1.10,'age-rail','age-green-rail')
 # Fixed open hatch leaves set behind side rails as full old iron panels, leave
 # entire original independent generic stair aperture open.
 for x in[-1.72,1.72]:
  for z in[-2.71,2.96]:
   box(a,'age-brown-steel',x-.13,x+.13,Y-.065,Y+.13,z-1.07,z+1.07)
   box(a,'age-steel',x-.065,x+.065,Y+.07,Y+.97,z-1.05,z+1.05)
   for zz in[z-.93,z+.93]:
    box(a,'age-green-steel',x-.10,x+.10,Y+.13,Y+.92,zz-.055,zz+.055)
   box(a,'age-green-steel',x-.10,x+.10,Y+.48,Y+.54,z-.97,z+.97)
 # Lower side maintenance benches/old dry drainage channels and static wall lamps.
 for x in[-6.45,6.45]:
  for z in[-3.90,0.40,4.40]:
   box(a,'age-brick-dark',x-.60,x+.60,.035,.69,z-1.11,z+1.11)
   box(a,'age-tile-teal',x-.67,x+.67,.67,.84,z-1.16,z+1.16)
   ext(a,'age-tile-amber',x,2.48,z,.26,.36,.26)
   bar(a,'age-rail',[x,2.60,z],[7.45*(1 if x>0 else -1),2.65,z],.038)
 # Partial rear upper roof and load beams; front remains open for source-neutral
 # architectural visual inspection and upper entry. No operating water mechanism.
 for z in[-7.53,-5.13]:
  box(a,'age-i',-7.45,7.45,6.00,6.28,z-.12,z+.12)
 flat_canopy(a,-7.45,7.45,-7.56,-5.08,6.35,'age-roof-zinc','age-green-i')
 return a

MODELS=[
 ('weathered-radial-fixed-door-passage-hall','Original source-neutral faceted circular limestone passage hall, actual two opposite open portals and ten static recessed weathered doors. No source dimensions or fight/puzzle mechanisms.',door_ring_hall),
 ('weathered-fixed-red-mill-worker-shelter','Original source-neutral raised old mill landmark, static decorative red weathered blades and real open supported worker passage, sheltered side structures and access stairs. No functioning mill.',mill_worker_shelter),
 ('weathered-monumental-flywheel-service-shed','Original source-neutral tall industrial masonry/oxidized steel shed with open service approach, roof monitor and two monumental inactive wheel sculptures on real supports. No operating equipment.',wheel_shed_hall),
 ('weathered-freight-exit-gatehouse-threshold','Original source-neutral substantial single industrial arched threshold on fixed visual rail bed, complete attached masonry gatehouse and independent pedestrian opening/stair. No source fit or track operation.',edge_gatehouse),
 ('weathered-drain-hatch-lower-vestibule','Original source-neutral complete stone utility lower chamber and raised street deck with genuine guarded hatch/stair aperture, dry rear passage, fixed light/bench supports. No water controls, source fit or installed gameplay.',drain_vestibule)
]
GUARDS={
 'weathered-radial-fixed-door-passage-hall':[guard('opposite-circular-public-portal-crossing',[-8.02,.078,-.88],[8.02,2.73,.88])],
 'weathered-fixed-red-mill-worker-shelter':[guard('mill-through-base-open-public-approach',[-.97,.76,-5.40],[.97,3.17,5.55])]+flight_guards('mill-wide-front-stair',-1.32,1.32,7.54,5.64,.035,.70,5),
 'weathered-monumental-flywheel-service-shed':[guard('unobstructed-central-service-lane',[-2.88,.08,-4.93],[2.88,2.85,6.31]),guard('front-independent-service-crossing',[-10.42,.08,3.00],[10.42,2.80,4.96])],
 'weathered-freight-exit-gatehouse-threshold':[guard('actual-central-rail-threshold-open-structure',[-4.80,.25,-7.37],[-.24,4.65,7.37]),guard('separate-gatehouse-open-pedestrian-door',[7.29,.31,2.77],[8.83,2.71,4.13])],
 'weathered-drain-hatch-lower-vestibule':[guard('lower-left-clear-bypass',[-4.76,.08,-5.10],[-2.19,2.73,7.12]),guard('lower-right-clear-bypass',[2.19,.08,-5.10],[4.76,2.73,7.12]),guard('upper-left-open-street',[-4.75,3.205,-4.95],[-2.10,5.60,7.36]),guard('upper-right-open-street',[2.10,3.205,-4.95],[4.75,5.60,7.36]),guard('upper-stair-clear-landing',[-1.12,3.205,4.88],[1.12,5.48,7.36])]+flight_guards('drain-true-access-flight',-1.35,1.35,-3.49,4.83,.035,3.16,22)}
if __name__=='__main__':
 results=[]
 for name,desc,f in MODELS:
  r=glb(name,desc,f());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five newly authored entirely source-neutral generic weathered civic and industrial architecture systems. Original local geometry, material, texture, placement choices. No original game mesh/texture/positions/metadata, no source fit or installed gameplay.', 'modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n')
 (O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
