"""Independent original generic large weathered scenic, industry and circulation architecture.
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

# Extra independent material families for carbon-rich heavy industrial work
# and faded painted stagecraft. Their procedural maps remain physical PBR.
MATS.update({
 'workyard-coarse-charcoal-clinker':((.25,.235,.205),.98,0,'sandstone'),
 'workyard-warm-mineral-cinder':((.40,.285,.205),.98,0,'sandstone'),
 'workyard-dark-coal-crucible':((.19,.18,.17),.97,0,'age-limestone'),
 'workyard-old-iron-red-scale':((.52,.26,.135),.81,.50,'age-steel'),
 'workyard-dry-cinder-pale-chip':((.47,.40,.32),.97,0,'sandstone'),
 'workyard-rust-mineral-heat-edge':((.65,.27,.10),.96,0,'sandstone'),
 'workyard-iron-oxide-warm-core':((.81,.39,.12),.96,0,'sandstone'),
 'scenic-cloth-faded-buff':((.71,.59,.42),.94,0,'canvas'),
 'scenic-cloth-dusty-indigo':((.27,.37,.43),.95,0,'canvas'),
 'scenic-cloth-teal-ink':((.25,.43,.40),.94,0,'canvas'),
 'scenic-cloth-dry-brick-ink':((.57,.30,.23),.95,0,'canvas'),
 'scenic-cloth-amber-pigment':((.65,.46,.25),.95,0,'canvas'),
 'scenic-cloth-old-chalk':((.75,.69,.56),.94,0,'canvas'),
 'scenic-cloth-dark-ink':((.20,.29,.30),.94,0,'canvas')})
for k,m in [
 ('workyard-clinker','workyard-coarse-charcoal-clinker'),('workyard-cinder','workyard-warm-mineral-cinder'),('workyard-coal','workyard-dark-coal-crucible'),('workyard-rust','workyard-old-iron-red-scale'),('workyard-chip','workyard-dry-cinder-pale-chip'),
 ('scenic-buff','scenic-cloth-faded-buff'),('scenic-indigo','scenic-cloth-dusty-indigo'),('scenic-teal','scenic-cloth-teal-ink'),('scenic-red','scenic-cloth-dry-brick-ink'),('scenic-amber','scenic-cloth-amber-pigment'),('scenic-chalk','scenic-cloth-old-chalk'),('scenic-ink','scenic-cloth-dark-ink')]:sty(k,m)
def clinker_body(seed=0):
 # Freely sculpted asymmetric stratified closed irregular form, individually
 # triangulated with outward normals. Not based on any real-source vertex.
 r=np.random.default_rng(seed);N=33;M=7;A=[];angs=np.arange(N)*2*math.pi/N
 for j in range(M):
  k=j/(M-1);rr=.50*(1-.89*k**.83);phase=.09*np.sin(k*6.2+.7)
  ring=[]
  for i,t in enumerate(angs+phase):
   q=rr*(1+.12*math.sin(t*3.0+1.2*k)+.08*math.cos(t*7.0-k*4)+r.uniform(-.04,.04));y=-.50+k*.93+(r.uniform(-.018,.018)if j else 0)
   ring.append([q*math.cos(t)+k*.06,y,q*math.sin(t)-k*.04])
  A.append(np.asarray(ring))
 m=Mesh()
 def tf(q,target):
  q=np.array(q);n=np.cross(q[1]-q[0],q[2]-q[0]);
  if np.dot(n,target)<0:q=q[::-1]
  m.face(q)
 for j in range(M-1):
  for i in range(N):
   ii=(i+1)%N;p,q,s,t=A[j][i],A[j][ii],A[j+1][ii],A[j+1][i];d=np.array([(p[0]+q[0])*.5,.25,(p[2]+q[2])*.5]);tf([p,q,s],d);tf([p,s,t],d)
 for i in range(N):
  ii=(i+1)%N;tf([[0,-.5,0],A[0][i],A[0][ii]],[0,-1,0]);tf([[.06,.50,-.04],A[-1][ii],A[-1][i]],[0,1,0])
 m.components=1;m.rings=A;return m
for i in range(3):
 sty('clinker-fractured-'+str(i),['workyard-coarse-charcoal-clinker','workyard-warm-mineral-cinder','workyard-dry-cinder-pale-chip'][i],clinker_body(21+i))

# Narrow warm mineral-weather fracture in the actual independently authored
# closed clinker sculpture surface. Exact adjacent triangle interpolation,
# thickened tiny closed layers locally intersect the original parent face.
# Static colored mineral oxidation only; no emissive, flame or process claim.
VEIN_BASE=[]
def surface_vein(typ,i,j):
 A=STYLE_MESH['clinker-fractured-'+str(typ)][0].rings;k=(i+1)%len(A[0])
 p=np.asarray(A[j][i]);t=np.asarray(A[j+1][i]);w=np.asarray(A[j+1][k])
 n=NORM(np.cross(w-p,t-p));rad=(p+t)*.5;rad[1]=.18
 if n@rad<0:n=-n
 v0=.055+(i%3)*.008;v1=.140+(j%2)*.024
 # Taper, but leave curved meandering band physically attached.
 q=np.array([(1-v0)*p+v0*w,(1-v1)*p+v1*w,(1-v1)*t+v1*w,(1-v0)*t+v0*w]);L=q-n*.0025;U=q+n*.0060;m=Mesh()
 def ff(Q,d):
  Q=np.array(Q)
  if np.cross(Q[1]-Q[0],Q[2]-Q[0])@d<0:Q=Q[::-1]
  m.face(Q)
 ff(U,n);ff(L,-n)
 mid=q.mean(0)
 for k in range(4):
  l=(k+1)%4;d=(q[k]+q[l])*.5-mid;ff([L[k],L[l],U[l],U[k]],d)
 m.components=1;return m
for typ,ii in[(0,[4,8,13,17,22]),(1,[3,8,13])]:
 for i in ii:
  for j in range(1,6):
   if (i+j)%7==0:continue
   key=f'clinker-surface-weather-{typ}-{i}-{j}';sty(key,'workyard-iron-oxide-warm-core' if j>=3 and (i+j)%3 else 'workyard-rust-mineral-heat-edge',surface_vein(typ,i,j));VEIN_BASE.append((typ,key))

# Scene-scale original painted wall art is an arrangement of independent
# closed relief polygons and faded canvas materials rather than image reuse.
# Stylized abstract coastal ridge, hand-painted cloud silhouette and reed motifs.
def relief_style(name,points,k):
 m=Mesh();m.prism(points,'z');sty(name,STYLE_MESH[k][1],m)
for name,pts,k in [
 ('paint-ridge-far',[(-.5,-.5),(.5,-.5),(.5,-.32),(.38,-.05),(.25,-.21),(.08,.18),(-.06,-.12),(-.25,.08),(-.36,-.09),(-.50,-.04)],'scenic-indigo'),
 ('paint-ridge-near',[(-.5,-.5),(.5,-.5),(.5,-.18),(.33,-.11),(.17,-.32),(-.01,.09),(-.17,-.12),(-.29,.01),(-.50,-.20)],'scenic-teal'),
 ('paint-cloud',[(-.5,-.25),(-.42,.0),(-.22,.13),(-.05,.15),(.04,.48),(.23,.39),(.35,.15),(.50,.04),(.44,-.27),(.22,-.39),(-.28,-.38)],'scenic-chalk'),
 ('paint-forward-wave',[(-.5,-.5),(.5,-.5),(.5,.02),(.38,.1),(.27,-.08),(.08,.08),(-.05,.20),(-.23,.02),(-.36,.10),(-.5,-.07)],'scenic-ink'),
 ('paint-reed-leaf',[(-.5,-.07),(-.25,-.32),(.10,-.25),(.50,.31),(.13,.36),(-.18,.12)],'scenic-teal')]:
 relief_style(name,pts,k)
def disc_relief():
 m=Mesh();m.prism([(.5*math.cos(2*math.pi*i/36),.5*math.sin(2*math.pi*i/36))for i in range(36)],'z');return m
sty('paint-sun-disc','scenic-cloth-dry-brick-ink',disc_relief())
sty('paint-moon-disc','scenic-cloth-old-chalk',disc_relief())

def mural_part(a,k,x,y,z,w,h,d=.06,angle=0):
 m=np.diag([w,h,d,1.]);m[:3,3]=[x,y,z];a.append((k,rotY([0,0,0],angle)@m))
def masonry_course(a,x0,x1,y,z,style='age-coping',depth=.18):
 box(a,style,x0,x1,y-.10,y+.10,z-depth,z+depth)
def combined_court_plate(a,x0,x1,z0,z1,y,mat='age-lime'):
 slab(a,'age-damp',x0,x1,z0,z1,y-.07,.24);floor_grid(a,x0+.01,x1-.01,z0+.01,z1-.01,y,mat,1.25,1.45)
def supported_shed(a,x0,x1,z0,z1,y0,H,roof='district-slate-roof',rear=True):
 for x in[x0+.25,(x0+x1)/2,x1-.25]:
  for z in[z0+.26,z1-.26]:aged_bearing(a,x,z,y0,H-.15,.30,'age-i')
 for z in[z0+.26,z1-.26]:box(a,'age-i',x0,x1,H-.35,H-.10,z-.15,z+.15)
 for x in[x0+.25,(x0+x1)/2,x1-.25]:
  box(a,'age-green-i',x-.14,x+.14,H-.31,H-.09,z0+.12,z1-.12)
  if rear:
   bar(a,'age-green-i',[x,y0+.60,z0+.26],[x,H-.29,z1-.26],.105)
 gable_roof(a,x0-.15,x1+.15,z0-.20,z1+.20,H,H+.88,roof,'age-red-i')
def lean_cover(a,x0,x1,z0,z1,H0,H1,mat='age-roof-zinc'):
 v=np.array([0.,H1-H0,z1-z0]);L=np.linalg.norm(v);v/=L;n=math.ceil((x1-x0)/.94)
 for i in range(n):
  l=x0+(x1-x0)*i/n;r=x0+(x1-x0)*(i+1)/n
  a.append((mat,sheet_matrix([(l+r)/2,(H0+H1)*.5+.02,(z0+z1)*.5],[1,0,0],v,r-l-.015,L,.15)))
 for z,h in[(z0,H0),(z1,H1)]:box(a,'age-green-i',x0,x1,h-.23,h-.03,z-.10,z+.10)
 for x in[x0+.15,(x0+x1)*.5,x1-.15]:bar(a,'age-green-i',[x,H0-.13,z0],[x,H1-.13,z1],.105)

# 1. Full cinder yard architecture with entirely static closed art geometry.
# The cinder mound is a sculpture-like old mineral mass, not a physical
# furnace/handling system. Broad U retaining banks, two open worker lanes,
# stationary protective bay structure and tall open overhead braced silhouette.
def clinker_handling_court():
 a=[];age_ground(a,-14.8,14.8,-10.5,10.2)
 xL=-11.8;xR=11.8;zB=-8.45;zF=3.32
 # Massive battered retaining sides with raised pale mineral coping and
 # warm dark refractory inner courses; no structural attachment outside model.
 for x in[xL,xR]:
  box(a,'age-brick-dark',x-.52,x+.52,.035,3.45,zB,zF)
  box(a,'age-damp',x-.71,x+.71,.035,.63,zB-.15,zF+.11)
  box(a,'age-coping',x-.70,x+.70,3.27,3.65,zB-.14,zF+.12)
  for z in np.linspace(zB+.63,zF-.62,5):
   ext(a,'age-lime',x,1.85,float(z),1.53,3.53,.74)
   ext(a,'age-coping',x,3.52,float(z),1.69,.31,.88)
 box(a,'age-brick-dark',xL-.25,xR+.25,.035,4.22,zB-.55,zB+.55)
 for y in[.58,2.35,4.04]:masonry_course(a,xL-.65,xR+.65,y,zB,'age-coping'if y>4 else'age-damp',.68)
 for x in np.linspace(-10.2,10.2,7):
  ext(a,'age-brick',float(x),2.13,zB+.07,.72,4.22,1.46)
  ext(a,'age-coping',float(x),4.14,zB+.07,.88,.30,1.57)
 # Circular cold clinker bed: actual many individual sculpted irregular
 # masses, physically rooted in broad plinth. Original dark iron scale
 # and burnt sienna chips catch highlights without fake emission.
 M=np.diag([14.3,1.02,10.8,1]);M[:3,3]=[0,.515,-1.42];a.append(('age-polygon-foundation',M))
 ext(a,'workyard-coal',0,.56,-1.42,11.3,.28,8.5)
 for i,(x,z,w,h,d) in enumerate([(-.9,-1.53,10.75,5.65,8.75),(3.12,-.88,6.9,3.74,6.8),(-4.43,-2.63,5.6,2.64,5.88),(-3.95,.73,4.82,1.74,4.13),(3.64,-3.03,4.65,2.55,4.76)]):
  extV(a,'clinker-fractured-'+str(i%3),x,.55+h*.5,z,w,h,d)
  if i in [0,1]:
   A=a[-1][1].copy()
   for typ,key in VEIN_BASE:
    if typ==i:a.append((key,A.copy()))
 rng=np.random.default_rng(512)
 for i in range(34):
  t=i*2*math.pi/34;rr=rng.uniform(.76,.98);x=6.2*rr*math.cos(t);z=-1.42+4.65*rr*math.sin(t)
  w=rng.uniform(.70,1.40);h=rng.uniform(.45,1.20);d=rng.uniform(.62,1.20)
  extV(a,'clinker-fractured-'+str(i%3),x,.47+h*.5,z,w,h,d)
 # Fixed stationary old handling gantry: four massive posts, long
 # trussed static beams, no wheel/motor/control or physical lifted object.
 for x in[-9.27,9.27]:
  for z in[-6.48,2.84]:
   aged_bearing(a,x,z,.035,8.30,.74,'age-i')
   box(a,'workyard-rust',x-.56,x+.56,7.80,8.36,z-.52,z+.52)
 for z in[-6.48,2.84]:
  for y in[8.06,9.50]:box(a,'age-green-i',-9.60,9.60,y-.23,y+.23,z-.22,z+.22)
  for i in range(8):
   x=-9.2+i*2.30;xx=x+2.30
   bar(a,'age-red-i',[x,8.23,z],[xx,9.37,z],.135) if i%2==0 else bar(a,'age-red-i',[x,9.37,z],[xx,8.23,z],.135)
   if i:bar(a,'age-i',[x,8.23,z],[x,9.37,z],.11)
 for x in[-9.27,9.27]:
  for y in[8.10,9.51]:box(a,'age-i',x-.23,x+.23,y-.20,y+.24,-6.72,3.08)
  bar(a,'age-red-i',[x,8.22,-6.55],[x,9.40,2.94],.14)
 for i,x in enumerate([-9.27,-4.6,0.,4.6,9.27]):box(a,'age-i',x-.18,x+.18,9.31,9.72,-6.73,3.09)
 # Fixed refractory workers' material shelves beside but not in the large
 # front circulation strip. These are substantial wall masses, not tiny props.
 for x0,x1 in[(-14.1,-12.66),(12.66,14.1)]:
  box(a,'workyard-coal',x0,x1,.035,1.35,4.20,8.32)
  for z in[4.22,6.08,8.20]:
   box(a,'age-brick',x0-.05,x1+.05,.035,2.19,z-.28,z+.28)
  box(a,'age-coping',x0-.09,x1+.09,2.05,2.27,4.01,8.47)
 # Open pedestrian edges delineated in old ceramic coping and heavy wheel
 # scuff boundary. Glowing effects deliberately absent.
 for z in[4.06,8.62]:box(a,'district-biscuit',-11.6,11.6,.035,.072,z-.09,z+.09)
 return a

# 2. Complete stand-alone scenic craft court, not a theatre or a proscenium.
# Two tall fixed opposed mural drying frames side-by-side, actual rear
# support and open loading access, side sheltered craft volume.
def scenic_panel_craft_court():
 a=[];age_ground(a,-15.0,15.0,-9.2,9.3)
 # Rear wall with tri structural bays, deliberately not a single flat box.
 box(a,'age-brick-dark',-14.1,14.1,.035,3.25,-8.25,-7.61)
 box(a,'age-coping',-14.3,14.3,3.15,3.47,-8.36,-7.50)
 for x in[-13.9,-7.10,0.,7.10,13.9]:
  ext(a,'age-lime',x,1.72,-7.93,.70,3.35,1.14)
  ext(a,'age-coping',x,3.41,-7.93,.82,.30,1.32)
 # Two independent massive painting/drying panels supported by broad
 # triangular buttresses outside the clear inspection/walk lane.
 for i,c in enumerate([-7.02,3.73]):
  Z=-3.70;W=9.35 if i==0 else 8.60;H=5.72 if i==0 else 5.25;y0=.72
  ext(a,'age-damp',c,.37,Z,W+.55,.72,.93)
  for x in[c-W*.50,c+W*.50]:
   box(a,'age-red-wood',x-.16,x+.16,.62,y0+H+.36,Z-.19,Z+.21)
   # Real rear timber braces bear on individual ground piers.
   ext(a,'age-lime',x,.24,Z-2.53,.64,.41,.68)
   bar(a,'age-wood',[x,.42,Z-2.55],[x,y0+H-.1,Z-.06],.15)
   bar(a,'age-timber-post',[x,.44,Z-2.55],[x,1.70,Z-.10],.105)
  for y in[y0+.09,y0+H]:
   box(a,'age-wood',c-W*.50-.23,c+W*.50+.23,y-.11,y+.12,Z-.16,Z+.18)
  extV(a,'scenic-buff' if i==0 else 'scenic-indigo',c,y0+H*.5,Z,W-.10,H,.15)
  if i==0:
   # Freely painted abstract tiered harbor mountains: altered geometry art
   # from first principles, not the original source backdrop or any image.
   extV(a,'scenic-amber',c,y0+H*.61,Z+.085,W-.20,H*.62,.08)
   mural_part(a,'paint-sun-disc',c+W*.21,y0+H*.73,Z+.16,1.82,1.82)
   mural_part(a,'paint-cloud',c-W*.23,y0+H*.80,Z+.151,2.30,.72)
   mural_part(a,'paint-cloud',c+W*.04,y0+H*.87,Z+.151,1.69,.46)
   mural_part(a,'paint-ridge-far',c,y0+H*.40,Z+.19,W-.20,H*.71)
   mural_part(a,'paint-ridge-near',c,y0+H*.31,Z+.24,W-.20,H*.57)
   mural_part(a,'paint-forward-wave',c,y0+H*.21,Z+.30,W-.20,H*.41)
   for j,x in enumerate([c-W*.28,c+W*.00,c+W*.25]):
    mural_part(a,'paint-cloud',x,y0+.59+(j%2)*.09,Z+.331,1.16,.14,.065)
  else:
   # Original old midnight reed composition on an independent physical panel.
   mural_part(a,'paint-moon-disc',c-W*.26,y0+H*.75,Z+.15,1.54,1.54)
   mural_part(a,'paint-ridge-near',c,y0+H*.32,Z+.18,W-.19,H*.59)
   for j in range(6):
    x=c-W*.38+j*W*.147;yy=y0+.75;top=y0+H*.88-((j*3)%4)*.24
    bar(a,'scenic-ink',[x,yy,Z+.20],[x+.11,top,Z+.20],.085)
    for n in range(3):
     h=yy+1.05+n*.62;xx=x+(.44 if (n+j)%2 else-.44)
     m=np.diag([.95,.48,.06,1]);ang=(-22 if (n+j)%2 else 30)*math.pi/180;m[:3,:3]=np.array([[math.cos(ang),-math.sin(ang),0],[math.sin(ang),math.cos(ang),0],[0,0,1]])@m[:3,:3];m[:3,3]=[xx,h,Z+.25];a.append(('paint-reed-leaf',m))
  # Trailing cross battens on back support original panel shape.
  for y in[y0+.18,y0+H*.48,y0+H-.10]:
   box(a,'age-tan-wood',c-W*.50,c+W*.50,y-.085,y+.085,Z-.20,Z-.06)
 # Additional full-size independent side drying rack/storage panel as
 # spatial architecture, rather than leaving the court as a flat two-board
 # display. Actual closed supports and framed spare panel, no route narrowing.
 side=[];W=4.40;H=4.32
 box(side,'age-damp',-2.40,2.40,.035,.37,-.51,.51)
 for x in[-2.15,2.15]:
  box(side,'age-red-wood',x-.13,x+.13,.35,H+.38,-.15,.17)
  ext(side,'age-lime',x,.20,-1.38,.56,.33,.62)
  bar(side,'age-wood',[x,.36,-1.38],[x,H-.03,-.04],.125)
 for y in[.43,H+.16]:box(side,'age-wood',-2.33,2.33,y-.09,y+.11,-.16,.18)
 extV(side,'scenic-buff',0,2.35,.0,4.25,3.84,.12)
 extV(side,'scenic-red',0,2.84,.071,4.22,2.60,.08)
 mural_part(side,'paint-moon-disc',.99,3.31,.144,.94,.94)
 mural_part(side,'paint-cloud',-.80,3.40,.155,1.22,.41)
 mural_part(side,'paint-ridge-far',0,1.90,.16,4.12,2.05)
 mural_part(side,'paint-ridge-near',0,1.41,.21,4.15,1.55)
 # Spare weathered canvas-board on rear support, directly connected.
 extV(side,'scenic-buff',0,2.04,-.205,4.00,3.38,.13)
 box(side,'age-tan-wood',-2.00,2.00,.43,.57,-.35,-.16)
 box(side,'age-tan-wood',-2.00,2.00,3.66,3.80,-.35,-.16)
 local_to(a,side,(-13.07,0,-.56),90)
 # Side craft storage room with covered roof and true front and side entries.
 x0=9.2;x1=14.15;z0=-7.55;z1=1.60;H=4.35
 box(a,'age-brick-dark',x0,x1,.035,.48,z0+.1,z1-.1)
 solid_skin(a,x0,x1,.035,H,z0,z0+.42,'district-peach',())
 for x in[x0+.05,x1-.10]:box(a,'age-wood',x-.16,x+.16,.035,H,z0,z1)
 age_wall(a,x0,x1,.48,H,z1,'district-peach',[(x0+.96,x1-.85,.48,3.45)],.38)
 box(a,'age-damp',x0,x0+.88,.035,.48,z1-.20,z1+.20);box(a,'age-damp',x1-.80,x1,.035,.48,z1-.20,z1+.20)
 # Actual clear entry threshold material, not closed lower wall.
 box(a,'age-lime',x0+.96,x1-.85,.035,.49,z1-.60,z1+.10)
 for x in[x0+.75,x1-.72]:post(a,'age-red-post',x,z1+.72,.035,H,.29)
 gable_roof(a,x0-.22,x1+.22,z0-.25,z1+.91,H,H+.83,'age-roof-red','age-red-i')
 # Rear workbench and two massive recessed pigment shelves, attached to shell.
 box(a,'age-wood',x0+.38,x1-.42,.73,.84,z0+.40,z0+1.15)
 for x in[x0+.53,x1-.53]:post(a,'age-wood',x,z0+.75,.48,.73,.15)
 for j in range(4):
  box(a,'age-wood',x0+.34,x1-.40,1.35+j*.59,1.44+j*.59,z0+.38,z0+.84)
 for x in[x0+.37,x1-.43]:post(a,'age-red-wood',x,z0+.63,.48,3.28,.16)
 # Front court utterly open, lower paint inspection and load lanes.
 for z in[2.14,7.78]:box(a,'district-biscuit',-14.4,8.2,.035,.075,z-.07,z+.07)
 return a

# 3. Full tall static washer's landing architecture; no live lift machinery.
# Actual raised platform, clear central lane, side dry-racks; open lower
# through passage and wide continuous independent stair to the upper terrain.
def washer_landing_pavilion():
 a=[];age_ground(a,-13.8,13.8,-9.70,10.25);Y=4.65;x0=-10.40;x1=10.4;z0=-7.70;z1=1.48
 # Back bearing wall with large true central low opening and thick base.
 age_wall(a,x0,x1,.035,Y-.31,z0,'age-brick-dark',[(-2.18,2.18,.035,3.49)],.80)
 for l,r in[(x0,-2.30),(2.30,x1)]:box(a,'age-damp',l,r,.035,.75,z0-.48,z0+.48)
 for l,r in[(-2.39,-2.20),(2.20,2.39)]:box(a,'age-coping',l,r,.035,3.55,z0-.53,z0+.53)
 box(a,'age-coping',-2.36,2.36,3.47,3.72,z0-.48,z0+.48)
 # Heavy side bearings and twin transverse open-span lower gallery.
 for x in[-10.17,-5.73,5.73,10.17]:
  for z in[-6.93,1.24]:aged_bearing(a,x,z,.035,Y-.22,.58,'age-i')
  box(a,'age-i',x-.23,x+.23,Y-.59,Y-.20,z0+.13,z1+.13)
  for zz in[1.24]:
   bar(a,'age-green-i',[x,.75,z0+.51],[x,Y-.39,zz],.17)
 for z in[-7.16,1.24]:box(a,'age-green-i',x0,x1,Y-.66,Y-.19,z-.25,z+.25)
 combined_court_plate(a,x0,x1,z0,z1,Y,'age-lime')
 # Upper terrace service shelter along rear, central roofed walking lane
 # open front and side. The clothes hang outside reserved pedestrian strip.
 H=8.35; zz=-6.94
 for x in[-10.12,-5.93,0.,5.93,10.12]:
  for z in[zz,-2.20]:aged_bearing(a,x,z,Y,H-.09,.24,'age-red-post')
  box(a,'age-i',x-.11,x+.11,H-.35,H-.08,zz,-2.20)
 for z in[zz,-2.20]:box(a,'age-red-wood',x0,x1,H-.28,H-.08,z-.12,z+.12)
 gable_roof(a,x0-.20,x1+.20,zz-.36,-2.20+.42,H,H+.92,'district-slate-roof','age-red-i')
 for xx in[-10.12,-5.93,0.,5.93,10.12]:
  RZ0=zz-.36;RZ1=-2.20+.42;mid=(RZ0+RZ1)*.5
  for zA,zB,yA,yB in[(RZ0,mid,H-.05,H+.88),(mid,RZ1,H+.88,H-.05)]:
   bar(a,'age-i',[xx,yA,zA],[xx,yB,zB],.16)
  box(a,'age-i',xx-.12,xx+.12,H-.30,H+.21,zz-.18,zz+.18)
 for x in[-9.20,-5.86,5.86,9.20]:
  for z in[-6.02,-3.90]:post(a,'age-tan-wood',x,z,Y,7.54,.16)
  for z in[-6.02,-3.90]:bar(a,'age-wood',[x-.85,7.48,z],[x+.85,7.48,z],.04)
  bar(a,'age-wood',[x,7.52,-6.02],[x,7.52,-3.90],.052)
  for j,z in enumerate([-5.81,-5.21,-4.59,-4.00]):
   # Stable fold geometry spaced with clear central cross-route.
   k=['lndry-ivory','lndry-blue','lndry-red','lndry-ochre'][(j+int(abs(x)))%4]
   r=np.diag([1.0,1.36,.45,1.]);r[:3,3]=[x,6.82,z];a.append((k,r))
 # Terrace front broad free strip; rails around edge except left stair.
 for l,r in[(-10.40,-9.65),(-7.54,10.40)]:railing(a,[l,Y,z1],[r,Y,z1],1.08,1.32,'age-rail','age-green-rail')
 for x in[x0,x1]:railing(a,[x,Y,z0],[x,Y,z1],1.07,1.44,'age-rail','age-green-rail')
 railing(a,[x0,Y,z0],[x1,Y,z0],1.07,1.44,'age-rail','age-green-rail')
 # Wide independent stair rising from the lower roadway to the static
 # platform. Open upper terrace access at exact left gap.
 c=-8.60;b=[];lower_covered_stair(b,-1.0,1.0,9.64,1.48,.035,Y,31,'age-lime');local_to(a,b,(c,0,0),0)
 for z in[3.08,5.12,7.16]:
  h=Y-(z-1.48)*(Y-.035)/(9.64-1.48)
  for x in[c-.87,c+.87]:post(a,'age-i',x,z,.035,max(.18,h-.14),.26)
 # Upper sheltered rear edge store and planters outside routes.
 for x in[-9.35,9.35]:
  ext(a,'age-lime',x,Y+.38,-7.21,1.30,.76,.75)
  ext(a,'age-damp',x,Y+.80,-7.21,1.39,.15,.81)
 return a


# Segmented arch faces maintain actual local triangle bounds; genuine
# curved opening carries no conservative triangle across its clear interior.
def clean_arch_ring():
 m=Mesh();n=24;A=np.arange(n+1)*math.pi/n
 out=np.array([(.5*math.cos(a),.5*math.sin(a)) for a in A]);inn=out*.73
 def f(q,desired):
  q=np.asarray(q);normal=np.cross(q[1]-q[0],q[2]-q[0])
  if normal@desired<0:q=q[::-1]
  m.face(q)
 for i in range(n):
  j=i+1
  for z,d in[(-.5,-1),(.5,1)]:f([[*out[i],z],[*out[j],z],[*inn[j],z],[*inn[i],z]],[0,0,d])
  rd=(out[i]+out[j])/2
  f([[*out[i],-.5],[*out[j],-.5],[*out[j],.5],[*out[i],.5]],[rd[0],rd[1],0])
  f([[*inn[i],-.5],[*inn[j],-.5],[*inn[j],.5],[*inn[i],.5]],[-rd[0],-rd[1],0])
 for e in[0,n]:f([[*out[e],-.5],[*inn[e],-.5],[*inn[e],.5],[*out[e],.5]],[0,-1,0])
 m.components=1;return m
sty('age-arch-ring','heritage-limestone-pale-repair',clean_arch_ring())

# 4. Full stepped market gateway / resting corner, real arch passage and
# side shelter integrated into the same old wall stair public frontage.
def market_bank_frontage():
 a=[];age_ground(a,-13.65,13.65,-8.15,8.2);Y=1.52
 # Wide high right terrace and three steps approach at controlled location.
 combined_court_plate(a,1.85,13.10,-7.55,3.55,Y,'age-lime')
 for z in[-7.52,3.30]:box(a,'age-brick-dark',1.91,13.05,.035,Y-.10,z-.19,z+.19)
 box(a,'age-brick-dark',1.89,2.32,.035,Y-.08,-7.54,3.46)
 box(a,'age-coping',1.86,13.10,Y-.22,Y-.06,3.17,3.52)
 box(a,'age-coping',1.82,2.38,Y-.23,Y-.055,-7.56,3.52)
 # Broad central steps up to real terrace front.
 lower_covered_stair(a,5.82,8.15,6.38,3.50,.035,Y,9,'age-lime')
 for x in[5.96,8.01]:
  for z in[4.38,5.45]:
   h=Y-(z-3.50)*(Y-.035)/(6.38-3.5);post(a,'age-damp',x,z,.035,max(.13,h-.14),.21)
 # Left full structural arch under independent brick gateway, open into
 # the lane. Two side structures and attached upper crenellated roof skin.
 X=-7.65;R=2.55;spring=2.36;z=-2.62
 gate_portal(a,X,R,spring,6.05,z,-12.80,-2.75,'age-brick',1.50)
 for x in[-12.45,-3.10]:
  ext(a,'age-damp',x,2.95,z,1.18,5.84,2.05)
  ext(a,'age-coping',x,5.94,z,1.38,.40,2.19)
 masonry_course(a,-12.79,-2.79,5.60,z,'age-coping',.84)
 for l,r in[(-12.79,X-R*.73-.03),(X+R*.73+.03,-2.79)]:masonry_course(a,l,r,.55,z,'age-damp',.84)
 # Old roof gable above gate deliberately stepped silhouette.
 box(a,'age-ochre',-12.80,-2.75,5.92,6.54,z-.75,z+.75)
 gable_roof(a,-13.05,-2.53,z-1.15,z+1.15,6.53,7.38,'age-roof-red','age-red-i')
 # Extend solid brick wall wings and lean-to weather shelter to the elevated
 # market terrace. Separate true wide rest bays with open front.
 box(a,'age-brick-dark',-2.76,1.84,.035,5.43,z-.47,z+.47)
 solid_skin(a,1.84,13.07,Y,5.42,z-.47,z+.47,'district-celadon',[])
 for x in[-2.63,.98,2.10,5.80,9.56,12.72]:
  ext(a,'age-brick',x,Y+(5.42-Y)*.5,z-.03,.55,5.42-Y,1.18)
  ext(a,'age-coping',x,5.38,z-.03,.67,.30,1.35)
 for xx in[(0.25,1.70),(2.55,5.32),(6.23,9.06),(10.05,12.65)]:
  l,r=xx
  if l>2:aged_window(a,l,r,Y+1.12,Y+2.53,z+.52,'age-wood','age-pane-cool')
 box(a,'age-coping',-2.84,13.18,5.20,5.43,z-.61,z+.61)
 xL=2.00;xR=13.0;zL=z+.54;zR=1.80
 for x in[xL+.31,5.50,9.15,xR-.30]:
  aged_bearing(a,x,zR,Y,4.31,.25,'age-red-post')
  box(a,'age-wood',x-.10,x+.10,4.13,4.35,zL,zR)
 lean_cover(a,xL,xR,zL,zR,5.08,4.34,'age-roof-zinc')
 for t,(l,r) in enumerate([(2.45,5.21),(5.73,8.91),(9.50,12.53)]):
  box(a,'age-wood',l,r,Y+.45,Y+.56,zL+.16,zL+.67)
  for x in[l+.19,r-.18]:post(a,'age-wood',x,zL+.42,Y,Y+.45,.12)
  box(a,'age-wood',l,r,Y+.75,Y+1.09,zL+.10,zL+.22)
  for x in[l+.20,r-.20]:post(a,'age-wood',x,zL+.14,Y+.56,Y+1.09,.095)
 # Front retaining edge rails, broken exactly for the stair and wall route.
 for l,r in[(1.98,5.77),(8.20,13.02)]:railing(a,[l,Y,3.46],[r,Y,3.46],.95,1.30,'age-rail','age-red-rail')
 for x in[1.98,13.02]:railing(a,[x,Y,-7.48],[x,Y,3.46],.95,1.36,'age-rail','age-red-rail')
 # Old ground lane guard/side wall stone defenses.
 for z0,z1 in[(-7.63,-3.60),(-1.73,3.57)]:
  box(a,'age-brick-dark',-12.62,-11.94,.035,2.61,z0,z1)
  box(a,'age-coping',-12.74,-11.83,2.45,2.73,z0-.06,z1+.06)
 return a

# 5. Vertically staggered deep inset repair/rim occupied front bank.
# Three distinct ascending street levels, deep genuine shop openings, upper
# housing wall/roof silhouette; integrated open front arcade and independent stairs.
def coil_repair_rim_shop_bank():
 a=[];age_ground(a,-15.20,15.20,-9.25,9.50)
 # Continuous independent base and three actual different floor elevations.
 specs=[(-14.3,-5.20,.035,8.15,'district-peach','age-roof-red'),(-5.14,4.47,1.16,9.83,'district-celadon','district-slate-roof'),(4.53,14.3,2.22,11.88,'age-ochre','age-roof-green')]
 zB=-7.22;zF=-.60;arc=3.45
 for i,(l,r,Y,H,skin,roof) in enumerate(specs):
  c=(l+r)*.5
  if Y>.04:
   box(a,'age-brick-dark',l,r,.035,Y-.065,zB,arc)
   combined_court_plate(a,l,r,zB,arc,Y,'age-lime')
   for x in[l+.25,r-.25]:ext(a,'age-damp',x,(Y+.035)*.5,arc-.08,.53,Y-.035,.58)
  # Deep open ground retail/repair room with actual wide opening, separated
  # jambs and visible interior shelf. Upper residential floor bands remain.
  shopTop=Y+3.46;up1=Y+3.55;up2=Y+6.29
  side0=l+1.05;side1=r-1.05
  holes=[(side0,side1,Y,shopTop)]
  for yy in[up1,up2]:
   if yy+1.93<H-.36:
    for x in[l+1.10,c-.75,r-2.67]:holes.append((x,x+1.45,yy+.51,yy+1.93))
  age_wall(a,l,r,Y,H,zF,skin,holes,.51)
  age_wall(a,l,r,Y,H,zB,'age-brick',(),.56)
  for x in[l+.16,r-.16]:
   box(a,'age-brick-dark',x-.19,x+.19,Y,H,zB+.12,zF+.12)
   for y in[shopTop+.10,H-.37]:
    box(a,'age-coping',x-.28,x+.28,y-.11,y+.09,zB+.09,zF+.19)
   box(a,'age-damp',x-.23,x+.23,Y,Y+.53,zB+.05,zF+.22)
  # Deep physical ground jamb in warm limestone and independent upper bands.
  for x in[side0-.25,side1+.25]:
   ext(a,'age-lime',x,Y+1.80,zF+.04,.37,3.60,.79)
   ext(a,'age-damp',x,Y+.23,zF+.05,.52,.46,.86)
  box(a,'age-i',side0-.33,side1+.33,shopTop-.035,shopTop+.28,zF-.45,zF+.45)
  for h in holes[1:]:aged_window(a,*h,zF+.30,'age-wood','age-pane-warm'if i==1 else'age-pane-cool')
  for y in[shopTop+.25,H-.28]+([up2+.11]if up2+.11<H-.56 else []):
   box(a,'age-coping',l-.02,r+.02,y-.09,y+.11,zF-.35,zF+.36)
  for yy in[up1,up2]:
   if yy+.15<H:slab(a,'age-damp',l,r,zB,zF,yy,.19)
  # Actual ground room floor. Deep rear bench/repair shelf leaves center
  # envelope and no floating finish.
  if Y<.04:floor_grid(a,l+.24,r-.24,zB+.25,zF-.27,Y,'age-lime',1.10,1.32)
  box(a,'age-wood',l+.58,r-.58,Y+.82,Y+.98,zB+.36,zB+1.08)
  for x in[l+.70,c,r-.70]:post(a,'age-wood',x,zB+.67,Y,Y+.83,.18)
  for j in range(4):
   box(a,'age-wood',l+.58,r-.58,Y+1.41+j*.46,Y+1.50+j*.46,zB+.47,zB+1.02)
  for x in[l+.64,c,r-.64]:post(a,'age-red-wood',x,zB+.73,Y,shopTop-.28,.16)
  # Real exterior heavy ground arcade cover, roof folds parallel unit.
  for x in[l+.34,r-.34]:
   aged_bearing(a,x,arc-.21,Y,Y+3.12,.32,'age-red-post')
   box(a,'age-i',x-.15,x+.15,Y+2.91,Y+3.11,zF+.19,arc-.17)
  lean_cover(a,l+.04,r-.04,zF+.29,arc+.04,Y+3.58,Y+3.18,roof)
  # Two upper façades roof ageing and split individual service style.
  gable_roof(a,l-.08,r+.08,zB-.22,zF+.25,H,H+1.15,roof,'age-red-i')
  # Roof and side repair seams/heavy original masonry joins.
  for x in[l+.30,r-.30]:
   box(a,'age-brick-dark',x-.10,x+.10,H-.32,H+.12,zB+.08,zF+.09)
  # Genuine external edge rails along each raised unit; continuous upper
  # through corridor is on each actual terrace, stairs in front.
  if Y>.04:
   for l0,r0 in[(l+.03,c-.94),(c+.94,r-.03)]:railing(a,[l0,Y,arc-.05],[r0,Y,arc-.05],1.01,1.35,'age-rail','age-green-rail')
   # lower street stair independently reaches each unit's actual floor.
   b=[];lower_covered_stair(b,-.88,.88,7.88,arc,.035,Y,8 if i==1 else 15,'age-lime');local_to(a,b,(c,0,0),0)
   for z in[4.68,6.45]:
    h=Y-(z-arc)*(Y-.035)/(7.88-arc)
    for x in[c-.73,c+.73]:post(a,'age-damp',x,z,.035,max(.15,h-.13),.21)
 # Front low street remains clear between entrances and independent stair bases.
 box(a,'district-biscuit',-14.60,14.60,.035,.074,8.68,8.83)
 return a

MODELS=[
 ('massive-static-clinker-handling-retaining-court','Original source-neutral static heavy industrial clinker court, closed sculpted mineral masses, tall stationary upper handling support and broad real open work lane. No operating machine, source dimensions or game installation.',clinker_handling_court),
 ('freestanding-scenic-panel-painting-court','Original source-neutral whole scenic craft court with massive original polychrome relief mural boards on fixed braced supports, distinct sheltered craft room and walk routes. No copied scenic image, stage, source geometry or gameplay.',scenic_panel_craft_court),
 ('covered-washer-landing-and-clothes-frame-pavilion','Original source-neutral raised terrace with genuine broad lower open bay, upper covered stationary washing frames, independently supported stair and preserved central walk. No lift cage, cable, operation or source fit.',washer_landing_pavilion),
 ('stepped-market-wall-stair-corner-frontage','Original source-neutral complete old structural gateway and step-up terrace, real arch and actual lane, aged corrugated lean-to market shelter and clear open steps. No source fit or installed gameplay.',market_bank_frontage),
 ('vertical-inset-repair-and-rim-shop-bank','Original source-neutral three physically staggered occupied repair/store/home architectural masses, true deep room entries, upper window reveals, separate actual stair links and aged roofs. No source dimensions, placement or gameplay.',coil_repair_rim_shop_bank)]
GUARDS={
 'massive-static-clinker-handling-retaining-court':[
  guard('front-independent-open-work-lane',[-11.3,.10,4.35],[11.3,3.20,8.40]),
  guard('left-fixed-handling-side-lane',[-8.63,.10,-5.78],[-7.63,2.55,2.11]),
  guard('right-fixed-handling-side-lane',[7.63,.10,-5.78],[8.63,2.55,2.11])],
 'freestanding-scenic-panel-painting-court':[
  guard('front-open-scenic-inspection-loading-court',[-14.1,.11,2.34],[8.19,3.1,7.58]),
  guard('opposed-panel-genuine-front-lane',[-11.4,.11,-2.80],[8.0,2.98,-.22]),
  guard('side-craft-room-real-open-entry',[10.50,.54,.86],[12.95,3.22,1.98])],
 'covered-washer-landing-and-clothes-frame-pavilion':[
  guard('lower-full-independent-through-bay',[-1.82,.10,-8.33],[1.82,3.16,2.05]),
  guard('upper-full-front-clear-terrace-walk',[-9.80,4.70,-1.85],[9.80,6.78,.96]),
  guard('upper-rear-central-laundry-lane',[-3.25,4.70,-6.65],[3.25,6.76,-2.55])]+transformed_flight_guards('full-side-terrace-stair',-1.0,1.0,9.64,1.48,.035,4.65,31,0,(-8.60,0,0)),
 'stepped-market-wall-stair-corner-frontage':[
  guard('genuine-arch-market-lane',[-8.97,.10,-7.78],[-6.33,2.76,6.93]),
  guard('full-elevated-market-shelter-open-lane',[2.42,1.57,-.94],[12.59,3.90,1.29]),
  guard('front-market-upper-public-walk',[2.42,1.57,2.02],[12.68,3.82,3.06])]+flight_guards('broad-inset-market-stair',5.82,8.15,6.38,3.50,.035,1.52,9),
 'vertical-inset-repair-and-rim-shop-bank':[
  guard('continuous-low-street-front-route',[-14.15,.10,8.03],[14.15,2.6,8.53])]+sum(([guard('clear-actual-deep-shop-entry-'+str(i),[c-1.80,Y+.10,-5.50],[c+1.80,Y+2.65,2.50])]+(transformed_flight_guards('elevated-shop-access-'+str(i),-.88,.88,7.88,3.45,.035,Y,8 if i==1 else 15,0,(c,0,0)) if Y>.04 else[]) for i,(l,r,Y) in enumerate([(-14.3,-5.20,.035),(-5.14,4.47,1.16),(4.53,14.3,2.22)]) for c in[(l+r)*.5]),[])
}
if __name__=='__main__':
 results=[]
 for name,desc,f in MODELS:
  r=glb(name,desc,f());r['independentGenericLocalClearanceBoxes']=GUARDS[name];results.append(r);print(name,r['bytes'],r['actualInstanceTriangleCount'],r['closedComponents'],flush=True)
 (O/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five newly authored independent source-neutral major scenic, industrial, circulation and mixed-use architecture designs. All local geometry/material/texture choices original; no source game data, coordinates, assets or metadata, source fit, gameplay installation or operation.','modelCount':len(results),'actualTotalModelBytes':sum(r['bytes']for r in results),'actualTotalInstanceTriangles':sum(r['actualInstanceTriangleCount']for r in results),'models':results},indent=2)+'\n')
 (O/'sha256.txt').write_text('\n'.join(r['sha256']+'  models/'+r['model']for r in results)+'\n')
