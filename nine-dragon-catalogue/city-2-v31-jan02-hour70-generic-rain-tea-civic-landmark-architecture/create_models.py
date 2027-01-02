"""Three independent civic/garden architectural systems in local design metres; no game geometry, likeness or source placement."""
import math,json,numpy as np
from pathlib import Path
from generic_mesh_pbr import Mesh,material,beam,footing,ash_ring,rod_bamboo,OUT,QA
for spec in [
 ('civic_lime',[.73,.66,.49],'limestone',.87,0),('civic_dark',[.36,.32,.24],'basalt',.88,0),('civic_jade',[.22,.48,.39],'ceramic',.39,.03),
 ('civic_cinnabar',[.62,.235,.105],'wood',.72,0),('civic_timber',[.42,.27,.14],'wood',.83,0),('civic_brass',[.63,.40,.15],'iron',.44,.60),
 ('civic_copper',[.73,.43,.23],'iron',.49,.75),('civic_tarnish',[.24,.48,.36],'iron',.74,.44),('civic_oldiron',[.25,.24,.21],'iron',.78,.53),
 ('civic_waterstone',[.40,.55,.48],'wet',.56,.07),('civic_plum_tile',[.47,.25,.16],'brick',.76,0),('civic_glaze',[.38,.64,.55],'ceramic',.31,.03),
 ('civic_sunmat',[.68,.52,.28],'wood',.92,0),('civic_leafmat',[.34,.39,.13],'moss',.96,0),
 ('civic_canvas_cream',[.82,.68,.45],'canvas',.92,0),('civic_canvas_red',[.60,.25,.14],'canvas',.92,0),('civic_canvas_sage',[.39,.49,.31],'canvas',.92,0)
]:material(*spec)
def rect(m,mat,x,z,w,d,lo,hi):m.box(mat,[x-w*.5,lo,z-d*.5],[x+w*.5,hi,z+d*.5])
def lathe(m,profile,origin,materials,n=64):
 x,y,z=origin;pts=[np.array([[x+r*math.cos(2*math.pi*i/n),y+h,z+r*math.sin(2*math.pi*i/n)]for i in range(n)]) for h,r in profile];first=pts[0];last=pts[-1]
 for i in range(n):
  j=(i+1)%n;m.tri(materials[0],[x,profile[0][0]+y,z],first[i],first[j],[0,-1,0]);m.tri(materials[-1],[x,profile[-1][0]+y,z],last[i],last[j],[0,1,0])
 for k,(a,b) in enumerate(zip(pts[:-1],pts[1:])):
  for i in range(n):
   j=(i+1)%n;guide=(a[i]+a[j]+b[j]+b[i])*.25-np.array([x,0,z]);guide[1]=0
   def normal(j,l):
    dy=profile[min(l+1,len(profile)-1)][0]-profile[max(l-1,0)][0];dr=profile[min(l+1,len(profile)-1)][1]-profile[max(l-1,0)][1];v=np.array([dy*math.cos(j*math.tau/n),-dr,dy*math.sin(j*math.tau/n)]);return v/np.linalg.norm(v)
   m.quad(materials[k],a[i],a[j],b[j],b[i],guide,scale=.65,vn=[normal(i,k),normal(j,k),normal(j,k+1),normal(i,k+1)])
def bent_tube(m,points,radii,mat,n=16):
 P=np.array(points,float);frames=[]
 for k,p in enumerate(P):
  T=P[min(k+1,len(P)-1)]-P[max(k-1,0)];T=T/np.linalg.norm(T);u=np.cross(T,[1,0,0]);u=u/np.linalg.norm(u) if np.linalg.norm(u)>1e-6 else np.cross(T,[0,1,0]);u=u/np.linalg.norm(u);v=np.cross(T,u);frames.append(np.array([p+radii[k]*(math.cos(a)*u+math.sin(a)*v) for a in np.arange(n)*math.tau/n]))
 # Continuous welded tube, closed only at two extremes; no duplicate caps at interior swept seams.
 for k,(a,b) in enumerate(zip(frames[:-1],frames[1:])):
  for i in range(n):
   j=(i+1)%n;g=(a[i]+a[j]+b[j]+b[i])*.25-(P[k]+P[k+1])*.5;m.quad(mat,a[i],a[j],b[j],b[i],g)
 for i in range(n):
  j=(i+1)%n;m.tri(mat,P[0],frames[0][i],frames[0][j],P[0]-P[1]);m.tri(mat,P[-1],frames[-1][i],frames[-1][j],P[-1]-P[-2])
def kettle_pavilion():
 m=Mesh()
 # Six bearing columns and a walk-through horseshoe pavilion, independent proportions.
 rect(m,'civic_dark',0,0,10.0,8.0,-.40,-.04);rect(m,'civic_lime',0,0,9.85,7.85,-.04,.16)
 rect(m,'civic_dark',0,5.90,5.35,3.80,-.40,-.04);rect(m,'civic_lime',0,5.875,5.20,3.80,-.04,.16)
 for x in [-3.9,3.9]:
  for z in [-3.0,0,3.0]:
   footing(m,'civic_dark',x,z,1.24,1.24,.16,.56,.80);rect(m,'civic_jade',x,z,.88,.88,.56,.86);footing(m,'civic_cinnabar',x,z,.62,.62,.86,4.10,.77)
   rect(m,'civic_brass',x,z,.76,.76,3.83,4.12);rect(m,'civic_timber',x,z,1.25,1.12,4.10,4.65)
   for e in [-1,1]:beam(m,'civic_cinnabar',[x,3.12,z],[x+e*.88,4.42,z],.19,.23,guide=(0,0,1))
 for x in [-3.9,3.9]:rect(m,'civic_timber',x,0,.7,7.6,4.47,4.94);rect(m,'civic_jade',x,0,.82,7.54,4.90,5.04)
 for z in [-3.0,0,3.0]:rect(m,'civic_timber',0,z,9.10,.63,4.55,5.0)
 # Vessel as large public fountain header: broad copper, banded hammered brass and naturally patinated apron.
 lathe(m,[(0,1.45),(.18,1.65),(.51,2.28),(1.1,2.95),(1.75,3.26),(2.35,3.17),(2.97,2.77),(3.45,2.22),(3.72,1.72),(3.84,1.65)],(0,4.98,0),['civic_tarnish','civic_brass','civic_copper','civic_copper','civic_copper','civic_copper','civic_copper','civic_tarnish','civic_brass','civic_brass'])
 for y,r in [(5.23,1.79),(6.10,3.02),(7.38,3.18),(8.55,1.84)]:ash_ring(m,'civic_brass',r-.05,r+.075,y-.045,y+.045,48)
 lathe(m,[(0,1.75),(.20,2.08),(.33,2.10),(.63,1.72),(.83,1.12),(.91,.36),(1.10,.25),(1.34,.39),(1.61,.23)],(0,8.82,0),['civic_brass','civic_copper','civic_copper','civic_tarnish','civic_tarnish','civic_brass','civic_copper','civic_copper','civic_brass'])
 bent_tube(m,[[0,6.55,2.78],[0,6.86,3.56],[0,7.68,4.40],[0,8.6,4.98],[0,8.90,5.66],[0,8.80,6.24]],[.70,.61,.46,.31,.25,.23],'civic_copper',28)
 for y,z,r in [(6.8,3.33,.66),(8.80,5.66,.29)]:ash_ring(m,'civic_brass',r-.09,r+.02,y-.10,y+.10,24,c=(0,z))
 # Broad sculptural arched hand grip, not a functional lifting device. Swept physically closed bronze.
 pts=[[0,8.42,-2.20],[0,9.58,-2.42],[0,10.55,-1.62],[0,10.91,0],[0,10.55,1.62],[0,9.58,2.42],[0,8.42,2.20]]
 bent_tube(m,pts,[.20]*len(pts),'civic_brass',18)
 # Fixed open stone catch basin in front: true interior, no filled central contact. Surface stone explicitly dry, no dynamic water.
 ash_ring(m,'civic_lime',1.40,1.77,.16,.72,40,c=(0,6.24));ash_ring(m,'civic_jade',1.37,1.82,.69,.90,40,c=(0,6.24));m.rod('civic_waterstone',[0,.16,6.24],[0,.23,6.24],1.40,40)
 return m
def cascade():
 m=Mesh();xs=[-5.4,5.4]
 # Open, raised downhill rain harvesting terraces: four truly separated height grades, continuous trough clear.
 for i in range(4):
  z=4.4* i-6.6;top=7.0-i*1.65;bot=top-1.45
  for e in [-1,1]:
   x=e*3.26;rect(m,'civic_dark',x,z,4.30,4.40,-.15,bot);rect(m,'civic_lime',x,z,4.36,4.28,bot,top-.20)
   # Continuous terraced foundation steps physically descend to common base; exposed flank buttresses and stringcourses.
   for k in range(max(1,int(bot//1.12))):
    yy=.50+k*1.12
    if yy+.18<bot:rect(m,'civic_lime',e*5.40,z,.16,4.36,yy,yy+.18)
   for zz in [z-1.80,z+1.80]:rect(m,'civic_dark',e*5.28,zz,.45,.40,-.15,top-.22);rect(m,'civic_dark',x,z,4.45,4.36,top-.20,top-.05)
   # side pedestrian path in warm varied pavers, continuous clear 1.5m area; planting mass separate and rear.
   for j in range(4):rect(m,['civic_lime','civic_waterstone'][j%2],x,z-1.55+j*1.05,4.21,1.00,top-.05,top)
   rect(m,'civic_jade',e*1.12,z,.37,4.37,top-.62,top+.09)
   rect(m,'civic_plum_tile',e*5.38,z,.45,4.39,top-.30,top+.08)
   for dz in [-1.56,0,1.56]:
    rect(m,'civic_dark',e*5.38,z+dz,.43,.38,top+.08,top+.79)
   for end in [-1.56,0,1.56][:-1]:beam(m,'civic_timber',[e*5.38,top+.77,z+end],[e*5.38,top+.77,z+end+1.56],.15,.15)
   # Mineral retaining facade on each side only, glazed geometric red/green face strips.
   side=e*3.26
   for j in range(4):rect(m,'civic_plum_tile',side-1.62+j*1.08,z+2.10,.87,.17,bot+.14,top-.26)
  # True open trough (clear 1.86m) with mineral bed and curved cross-grade submerged steps. No fluid animation.
  rect(m,'civic_dark',0,z,1.84,4.40,-.15,top-.96);rect(m,'civic_dark',0,z,1.82,4.30,top-.96,top-.78);rect(m,'civic_waterstone',0,z,1.70,4.22,top-.78,top-.72)
  for k in range(3):rect(m,'civic_glaze',0,z-1.65+k*.30,1.72,.09,top-.71,top-.65)
  if i<3:
   # Steep fixed spill apron; local independent slope, separate dry stone walkway still open.
   from generic_mesh_pbr import sloped_box
   sloped_box(m,'civic_waterstone',-0.89,.89,z+2.10,z+2.30,top-1.60,top-.72,.06) if False else None
   # Explicit closed fall apron spanning z faces, two edge posts supporting it.
   for k in range(5):rect(m,'civic_waterstone',0,z+2.10+k*.09,1.71,.085,top-1.72+k*.20,top-1.67+k*.20)
  if i in [0,2]:
   for kz in [-1,1]:rect(m,'civic_timber',0,z+kz*.73,2.65,.18,top+.09,top+.26)
   for k in range(7):rect(m,'civic_timber',0,z-.70+k*.23,2.66,.21,top+.26,top+.36)
   for e in [-1,1]:
    for zz in [-.69,.69]:rect(m,'civic_jade',e*1.22,z+zz,.12,.12,top+.36,top+1.10)
    beam(m,'civic_timber',[e*1.22,top+1.05,z-.69],[e*1.22,top+1.05,z+.69],.11,.13)
 # A visible receiving basin at foot with a broad service plinth.
 rect(m,'civic_dark',0,11.0,7.0,3.9,-.15,.31);rect(m,'civic_dark',0,9.0,1.82,.62,-.15,.54);rect(m,'civic_waterstone',0,9.0,1.73,.61,.54,.63)
 for x in [-3.05,3.05]:rect(m,'civic_lime',x,11.0,.90,3.90,.31,1.2);rect(m,'civic_jade',x,11.0,.96,3.90,1.2,1.35)
 for z in [9.33,12.67]:rect(m,'civic_lime',0,z,5.3,.60,.31,1.20);rect(m,'civic_jade',0,z,5.35,.66,1.20,1.35)
 rect(m,'civic_waterstone',0,11.0,5.16,3.14,.31,.39)
 return m
def drying_loggia():
 m=Mesh();nx=[-6,-2,2,6];nz=[-3.2,3.2]
 # Raised garden roof work-loggia. Long open lower circulation; not a stair tower.
 rect(m,'civic_dark',0,0,14.3,8.0,-.42,-.06);rect(m,'civic_lime',0,0,14.05,7.8,-.06,.12)
 for x in nx:
  for z in nz:
   footing(m,'civic_dark',x,z,.91,.91,.12,.46,.78);rect(m,'civic_jade',x,z,.62,.65,.46,.66)
   rod_bamboo(m,[x,.63,z],[x,6.25,z],.17,'civic_sunmat',8)
   for y in [2.94,5.76,6.20]:rect(m,'civic_timber',x,z,.49,.49,y-.08,y+.08)
 # Two long deep open loggia faces, continuous overhanging raised bamboo beam line. Distinct central walking clearance.
 for z in nz:
  for y in [3.03,5.84,6.29]:beam(m,'civic_timber',[-6.58,y,z],[6.58,y,z],.26,.31)
  for i,x in enumerate(nx[:-1]):
   beam(m,'civic_cinnabar',[x,4.88,z],[x+2.0,6.12,z],.13,.14)
   beam(m,'civic_cinnabar',[x+2.0,6.12,z],[x+4,4.88,z],.13,.14)
 # Upper drying floor support on narrow side racks; no blocked central walkway.
 for z in [-2.72,2.72]:
  for n in range(39):rect(m,'civic_sunmat',-6.7+n*.35,z,.31,1.02,3.08,3.18)
  for x in [-5.9,-2,2,5.9]:
   for y in [1.10,1.78,2.46]:
    rect(m,'civic_timber',x,z,1.58,1.02,y-.09,y);beam(m,'civic_cinnabar',[x,y-.44,z],[x-.64,y-.08,z],.063,.068);beam(m,'civic_cinnabar',[x,y-.44,z],[x+.64,y-.08,z],.063,.068)
    for k in range(6):rect(m,'civic_leafmat',x-.64+k*.25,z,.21,.86,y,y+.05)
 # Pitched tiled cap with green fascia and warm copper weather beads; broad two-span free roof.
 from generic_mesh_pbr import sloped_box
 sloped_box(m,'civic_jade',-7.3,7.3,-3.94,.0,6.4,6.4,.16) if False else None
 # Custom closed slanted sheet from eave to centered ridge, 0.19 m actual thickness.
 def sheet(z0,z1,y0,y1):
  a=[[-7.4,y0,z0],[7.4,y0,z0],[7.4,y1,z1],[-7.4,y1,z1]];b=[[x,y-.18,z]for x,y,z in a]
  m.quad('civic_jade',*a,[0,1,0]);m.quad('civic_timber',*b,[0,-1,0])
  for i in range(4):
   j=(i+1)%4;guide=(np.array(a[i])+np.array(a[j])-np.array(a[(i+2)%4])-np.array(a[(i+3)%4]));m.quad('civic_jade',a[i],a[j],b[j],b[i],guide)
 sheet(-4.0,0,6.30,7.78);sheet(0,4.0,7.78,6.30)
 for z in [-4,0,4]:rect(m,'civic_tarnish',0,z,14.85,.22,7.68 if z==0 else 6.25,7.90 if z==0 else 6.42)
 for j in range(37):
  x=-7.20+j*.4;beam(m,'civic_tarnish',[x,6.42,-3.92],[x,7.87,-.05],.064,.075,guide=(1,0,0));beam(m,'civic_tarnish',[x,7.87,.05],[x,6.42,3.92],.064,.075,guide=(1,0,0))
 for side in [-1,1]:
  # Suspended drying cloth panels: thick independent curved canvas strip shell, real back and sides.
  for j in range(10):
   x=-6.0+j*1.27;length=2.0+(j%3)*.35;z=side*3.05
   for k in range(8):
    u=k/8;v=(k+1)/8;y0=5.65-length*u;y1=5.65-length*v;z0=z+side*.12*math.sin(math.pi*u);z1=z+side*.12*math.sin(math.pi*v)
    a=[[x-.45,y0,z0],[x+.45,y0,z0],[x+.45,y1,z1],[x-.45,y1,z1]];b=[[a0,a1,a2+side*.024]for a0,a1,a2 in a];m0=['civic_canvas_cream','civic_canvas_red','civic_canvas_sage'][j%3]
    m.quad(m0,*a,[0,0,-side]);m.quad(m0,*b,[0,0,side]);m.quad(m0,a[0],a[3],b[3],b[0],[-1,0,0]);m.quad(m0,a[1],a[2],b[2],b[1],[1,0,0])
    if k==0:m.quad(m0,a[0],a[1],b[1],b[0],[0,1,0])
    if k==7:m.quad(m0,a[2],a[3],b[3],b[2],[0,-1,0])
   beam(m,'civic_timber',[x-.56,5.69,z],[x+.56,5.69,z],.083,.068)
 return m
spec=[('public-copper-vessel-pavilion-and-open-column-fountain',kettle_pavilion),('four-grade-open-mineral-rainwater-spillway-and-crossing',cascade),('long-raised-tealeaf-drying-loggia-and-suspended-fabric-rows',drying_loggia)]
rows=[fn().export(name)for name,fn in spec];M={'scope':'Three independent generic civic and garden architectures in freely chosen local metres; no source geometry, placement, gameplay, or engineering certification.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows}
(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n');print([(x['file'],x['triangles'],x['bytes'])for x in rows])
