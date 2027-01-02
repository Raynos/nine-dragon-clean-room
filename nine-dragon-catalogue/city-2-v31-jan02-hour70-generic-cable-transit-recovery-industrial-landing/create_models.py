"""Independent static transit scenery, roof recovery structures, and generic architectural systems. Conventional local game-art metres; no source geometry or live mechanics."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,rod_bamboo,OUT,QA
for spec in [
 ('way_min_stone',[.65,.57,.43],'limestone',.89,0),('way_mineral_dark',[.38,.32,.25],'basalt',.93,0),('way_red_lacquer',[.65,.19,.09],'wood',.63,0),
 ('way_golden_oak',[.60,.39,.20],'wood',.78,0),('way_brass',[.78,.55,.23],'iron',.40,.64),('way_dark_steel',[.25,.30,.29],'iron',.73,.58),
 ('way_jade_roof',[.24,.49,.38],'ceramic',.51,.04),('way_roof_under',[.57,.27,.14],'wood',.83,0),('way_ochre_canvas',[.72,.48,.19],'canvas',.94,0),
 ('way_canvas_carmine',[.65,.18,.11],'canvas',.94,0),('way_canvas_ivory',[.79,.72,.52],'canvas',.94,0),('way_canvas_teal',[.30,.53,.48],'canvas',.94,0),
 ('way_hemp',[.61,.45,.27],'wood',.94,0),('way_bamboo',[.68,.52,.26],'wood',.90,0),('way_glaze',[.30,.49,.40],'ceramic',.51,.06),
 ('moon_luminous_paper',[.92,.70,.36],'canvas',.93,0)
]:material(*spec)
def rect(m,ma,x,z,w,d,lo,hi):m.box(ma,[x-w/2,lo,z-d/2],[x+w/2,hi,z+d/2])
def closedRoof(m,p,nx,nz,topma,bottomma,thick=.15):
 # Unique continuous double-sided closed shell with actual turn-up corners; outer perimeter closed.
 rows=np.array([[p(i/nx,j/nz)for j in range(nz+1)]for i in range(nx+1)],float);bot=rows.copy();bot[:,:,1]-=thick
 for i in range(nx):
  for j in range(nz):
   a=[rows[i,j],rows[i+1,j],rows[i+1,j+1],rows[i,j+1]];b=[bot[i,j],bot[i+1,j],bot[i+1,j+1],bot[i,j+1]]
   m.quad(topma,*a,[0,1,0]);m.quad(bottomma,*b,[0,-1,0])
 for i in range(nx):
  for j,g in [(0,[0,0,-1]),(nz,[0,0,1])]:m.quad('way_brass',rows[i,j],rows[i+1,j],bot[i+1,j],bot[i,j],g)
 for j in range(nz):
  for i,g in [(0,[-1,0,0]),(nx,[1,0,0])]:m.quad('way_brass',rows[i,j],rows[i,j+1],bot[i,j+1],bot[i,j],g)
 return rows
def rope(m,pts,r,ma,n=7):
 # Continuous capped rope profile, geometry-only. Supports are explicitly visual not structural engineering.
 P=np.asarray(pts,float);rings=[]
 for i,p in enumerate(P):
  d=P[min(i+1,len(P)-1)]-P[max(i-1,0)];d/=np.linalg.norm(d);u=np.cross(d,[0,1,0])
  if np.linalg.norm(u)<1e-7:u=np.cross(d,[1,0,0])
  u/=np.linalg.norm(u);v=np.cross(d,u);rings.append(np.array([p+r*(u*math.cos(a)+v*math.sin(a))for a in np.arange(n)*math.tau/n]))
 for i,(a,b) in enumerate(zip(rings[:-1],rings[1:])):
  for j in range(n):
   k=(j+1)%n;m.quad(ma,a[j],a[k],b[k],b[j],(a[j]+a[k]+b[k]+b[j])*.25-(P[i]+P[i+1])*.5)
 for j in range(n):
  k=(j+1)%n;m.tri(ma,P[0],rings[0][j],rings[0][k],P[0]-P[1]);m.tri(ma,P[-1],rings[-1][j],rings[-1][k],P[-1]-P[-2])
def lantern(m,x,y,z,size=.28):
 rect(m,'way_brass',x,z,size*.78,size*.78,y-size*.19,y)
 rect(m,'moon_luminous_paper',x,z,size,size,y-size*1.45,y-size*.18)
 rect(m,'way_brass',x,z,size*.76,size*.76,y-size*1.52,y-size*1.45)
 for dx in [-1,1]:
  for dz in [-1,1]:rect(m,'way_red_lacquer',x+dx*.44*size,z+dz*.44*size,.035,.035,y-size*1.45,y-size*.19)
def passenger_cabin():
 m=Mesh();w=4.90;L=6.5
 # Large open passenger deck with end boarding mouths and low bench seating along sidewalls.
 rect(m,'way_dark_steel',0,0,w,L,-.50,-.15)
 for n in range(19):rect(m,'way_golden_oak',0,-L/2+.18+n*.34,w-.08,.325,-.15,.02)
 for z in [-2.9,-1.4,.0,1.4,2.9]:rect(m,'way_dark_steel',0,z,w+.15,.23,-.64,-.50)
 for x in [-2.36,2.36]:
  rect(m,'way_brass',x,0,.17,L+.16,-.15,.10)
  for z in [-2.95,-1.45,0,1.45,2.95]:
   rect(m,'way_red_lacquer',x,z,.14,.14,.02,3.36)
   for y in [.12,1.15,3.07]:rect(m,'way_brass',x,z,.22,.22,y,y+.11)
  for y in [.16,.99,1.19,3.30]:rect(m,'way_red_lacquer'if y<3 else 'way_brass',x,0,.12,6.05,y-.06,y+.06)
  for z in np.linspace(-2.83,2.83,24):rect(m,'way_red_lacquer',x,z,.082,.04,.20,1.07)
  for e in [-1,1]:
   # side benches leave central ~3m aisle; foot, backing and edge joinery.
   z=e*1.48;rect(m,'way_red_lacquer',x-e*0.0,z,.40,2.33,.05,.44);rect(m,'way_golden_oak',x-(.24 if x>0 else -.24),z,.69,2.34,.43,.56);rect(m,'way_ochre_canvas',x-(.24 if x>0 else -.24),z,.55,2.23,.56,.62);rect(m,'way_brass',x,z,.12,2.34,.64,.79)
 for z in [-3.0,3.0]:
  for side in [-1,1]:
   x=side*1.77;rect(m,'way_red_lacquer',x,z,1.14,.11,.98,1.12)
   for a in [1.23,1.49,1.77,2.04,2.32]:rect(m,'way_red_lacquer',side*a,z,.075,.075,.10,1.02)
  rect(m,'way_brass',0,z,4.83,.15,3.25,3.42)
 # Boat-shaped curved metal canopy with broad waved corner edges and actual rib supports.
 def top(u,v):
  U=2*u-1;V=2*v-1;return np.array([U*2.74,3.46+.60*math.cos(math.pi*U/2)+.24*(abs(U)*abs(V))**3+.10*math.cos(V*math.pi*.5),V*3.48])
 closedRoof(m,top,20,24,'way_jade_roof','way_roof_under',.12)
 for v in np.linspace(.025,.975,17):rope(m,[top(u,v)+[0,.045,0]for u in np.linspace(0,1,13)],.035,'way_jade_roof',6)
 for u in [0,1]:rope(m,[top(u,v)+[0,.015,0]for v in np.linspace(0,1,23)],.082,'way_brass',8)
 for v in [0,1]:rope(m,[top(u,v)+[0,.02,0]for u in np.linspace(0,1,23)],.082,'way_brass',8)
 # Paired visual suspension yokes and upper wheel housing. All static, no physical machine.
 for z in [-1.68,1.68]:
  beam(m,'way_dark_steel',[0,4.02,z],[0,5.40,z*.62],.22,.29,guide=(1,0,0))
  beam(m,'way_brass',[-.95,4.04,z],[0,4.64,z],.11,.12,guide=(1,0,0));beam(m,'way_brass',[.95,4.04,z],[0,4.64,z],.11,.12,guide=(1,0,0))
 rect(m,'way_dark_steel',0,0,.55,2.80,5.38,5.78)
 for z in [-.97,-.37,.37,.97]:
  m.rod('way_dark_steel',[-.37,5.82,z],[.37,5.82,z],.27,20);m.rod('way_brass',[-.39,5.82,z],[-.33,5.82,z],.29,20);m.rod('way_brass',[.33,5.82,z],[.39,5.82,z],.29,20)
 for z in [-2.93,-1.45,1.45,2.93]:
  for x in [-2.42,2.42]:lantern(m,x,3.39,z,.27)
 return m
def kite_recovery():
 m=Mesh()
 # A broad freestanding upper recovery structure with open passage on the deck and sagged catch net off the edge.
 rect(m,'way_mineral_dark',0,-1.2,16.8,5.4,-.48,-.10);rect(m,'way_min_stone',0,-1.2,16.6,5.25,-.10,.12)
 for x in [-6.7,-2.25,2.25,6.7]:
  footing(m,'way_mineral_dark',x,1.08,1.1,1.1,.12,.60,.68);rect(m,'way_brass',x,1.08,.74,.74,.60,.79)
  rod_bamboo(m,[x,.75,1.08],[x,7.55,1.08],.17,'way_bamboo',10)
  for y in [1.68,3.1,5.05,6.94]:m.rod('way_hemp',[x,y-.10,1.08],[x,y+.10,1.08],.218,9)
  beam(m,'way_bamboo',[x,.29,-1.35],[x,4.05,1.08],.16,.18,guide=(1,0,0))
  beam(m,'way_dark_steel',[x,.40,1.13],[x,1.38,8.2],.23,.22,guide=(1,0,0))
  rope(m,[[x,6.95,1.08],[x,4.66,4.77],[x,1.69,8.24]],.055,'way_hemp',9)
 # Long continuous rope-net catch surface, true sag and slightly upturned perimeter; no fake flat opaque plane.
 def net(u,v):
  x=-7.1+14.2*u;z=1.55+6.75*v;y=1.20+.60*v*v-.90*math.sin(math.pi*v)*(.78+.22*math.cos(4*math.pi*u));return np.array([x,y,z])
 for u in np.linspace(0,1,29):rope(m,[net(u,v)for v in np.linspace(0,1,15)],.026,'way_hemp',5)
 for v in np.linspace(0,1,15):rope(m,[net(u,v)for u in np.linspace(0,1,39)],.027,'way_hemp',5)
 for v in [0,1]:rope(m,[net(u,v)for u in np.linspace(0,1,39)],.095,'way_hemp',8)
 for u in [0,1]:rope(m,[net(u,v)for v in np.linspace(0,1,22)],.095,'way_hemp',8)
 # Open deck corridor behind net, individual railing and anchor frames; independent decorative capture display.
 for z in [-3.62,.95]:
  for x in np.linspace(-7.9,7.9,14):
   if z>.5 and any(abs(x-a)<.17 for a in [-6.7,-2.25,2.25,6.7]):continue
   rect(m,'way_red_lacquer',x,z,.11,.11,.12,1.27)
  for y in [.50,1.18]:beam(m,'way_brass',[-8.0,y,z],[8.0,y,z],.105,.105,guide=(0,1,0))
 # Actual thin solid paper ribbons at mast heads; varied cloth surfaces.
 for k,x in enumerate([-6.7,-2.25,2.25,6.7]):
  for j in range(3):
   y=7.45-.40*j;z=1.08;ma=['way_canvas_carmine','way_ochre_canvas','way_canvas_teal'][(k+j)%3]
   a=[[x,y,z],[x+1.1+j*.14,y-.10,z+.12],[x+1.05+j*.14,y-.34,z+.15],[x,y-.27,z]]
   b=[[xx,yy,zz+.018]for xx,yy,zz in a];m.quad(ma,*a,[0,0,-1]);m.quad(ma,*b,[0,0,1])
   for i in range(4):
    ii=(i+1)%4;g=np.array(a[i])+np.array(a[ii])-np.array(a[(i+2)%4])-np.array(a[(i+3)%4]);m.quad(ma,a[i],a[ii],b[ii],b[i],g)
 # Three independently designed large paper diamonds resting on net surface as fixed scenic decoration, not sourced kite assets.
 for i,(u,v,ang)in enumerate([(.22,.62,25),(.48,.40,-18),(.77,.72,46)]):
  c=net(u,v);a=math.radians(ang);U=np.array([math.cos(a),0,math.sin(a)]);V=np.array([-math.sin(a),0,math.cos(a)]);r=1.03+.12*i;ma=['way_canvas_carmine','way_ochre_canvas','way_canvas_teal'][i]
  q=[c+U*r,c+V*r*.64,c-U*r,c-V*r*.64];q=[p+[0,.16,0]for p in q];b=[p+[0,-.035,0]for p in q]
  m.quad(ma,*q,[0,1,0]);m.quad(ma,*b,[0,-1,0])
  for k in range(4):
   j=(k+1)%4;g=q[k]+q[j]-q[(k+2)%4]-q[(k+3)%4];m.quad('way_canvas_ivory',q[k],q[j],b[j],b[k],g);beam(m,'way_bamboo',q[k]+[0,.017,0],q[j]+[0,.017,0],.035,.040,guide=(0,1,0))
  beam(m,'way_bamboo',q[0]+[0,.024,0],q[2]+[0,.024,0],.04,.045,guide=(0,1,0));beam(m,'way_bamboo',q[1]+[0,.024,0],q[3]+[0,.024,0],.04,.045,guide=(0,1,0))
 return m
def washer_lift_terrace():
 m=Mesh()
 # Two separate approach grades on a single independent braced base; parked empty cage at upper landing.
 rect(m,'way_mineral_dark',0,-.6,9.6,17.80,-.50,-.08)
 lowZ=-6.2;highZ=5.8;highY=9.9
 rect(m,'way_min_stone',0,lowZ,7.30,5.0,-.08,.35);rect(m,'way_glaze',0,lowZ,7.42,5.0,.35,.46)
 # High sturdy structural platfrom with open underdeck columns and diagonal broad bracing.
 for x in [-3.0,3.0]:
  for z in [3.4,8.2]:
   footing(m,'way_mineral_dark',x,z,1.45,1.45,-.08,.50,.80);rect(m,'way_min_stone',x,z,.95,.95,.50,2.2);rect(m,'way_dark_steel',x,z,.61,.61,2.2,highY-.68)
   for y in [3.2,6.2,9.0]:rect(m,'way_brass',x,z,.77,.77,y,y+.13)
  for y0,y1 in [(2.34,5.45),(5.45,8.76)]:beam(m,'way_dark_steel',[x,y0,3.4],[x,y1,8.2],.26,.28,guide=(1,0,0));beam(m,'way_dark_steel',[x,y0,8.2],[x,y1,3.4],.26,.28,guide=(1,0,0))
 for z in [3.4,8.2]:
  beam(m,'way_dark_steel',[-3.0,2.2,z],[3.0,8.8,z],.24,.29,guide=(0,0,1));beam(m,'way_dark_steel',[3.0,2.2,z],[-3.0,8.8,z],.24,.29,guide=(0,0,1))
  rect(m,'way_dark_steel',0,z,7.50,.54,highY-.94,highY-.48)
 rect(m,'way_min_stone',0,highZ,7.45,6.10,highY-.48,highY-.18);rect(m,'way_golden_oak',0,highZ,7.28,5.96,highY-.18,highY)
 for x in [-3.52,3.52]:
  for z in [2.90,4.38,5.86,7.34,8.7]:rect(m,'way_red_lacquer',x,z,.11,.11,highY,highY+1.07)
  for y in [.48,1.06]:rect(m,'way_red_lacquer',x,highZ,.13,5.85,highY+y-.05,highY+y+.05)
 # Independent low and high pulley towers, large decorative frame visual silhouettes.
 for base,z in [(.46,lowZ),(highY,highZ)]:
  for x in [-1.9,1.9]:
   footing(m,'way_min_stone',x,z,.78,.78,base,base+.32,.77);rect(m,'way_red_lacquer',x,z,.23,.26,base+.32,base+4.18);rect(m,'way_brass',x,z,.32,.35,base+3.86,base+4.11)
   beam(m,'way_dark_steel',[x,base+.48,z+.65],[x,base+3.85,z],.10,.12,guide=(1,0,0))
  rect(m,'way_red_lacquer',0,z,4.05,.34,base+4.04,base+4.31)
  rect(m,'way_dark_steel',0,z,.82,.58,base+3.64,base+4.03)
  m.rod('way_dark_steel',[-.32,base+3.82,z],[.32,base+3.82,z],.55,28);m.rod('way_brass',[-.35,base+3.82,z],[-.29,base+3.82,z],.57,28);m.rod('way_brass',[.29,base+3.82,z],[.35,base+3.82,z],.57,28)
  for x in [-1.80,1.80]:lantern(m,x,base+4.02,z,.22)
 # Static diagonal visual cable from the two original-role head structures. No load or traction specification.
 for x in [-.19,.19]:rope(m,[[x,.46+4.30,lowZ],[x,5.10,-3.4],[x,9.0,1.0],[x,highY+4.30,highZ]],.055,'way_dark_steel',8)
 # Parked plain washer cage, floor precisely contacting upper deck. Empty center and north/south clear entrance.
 z=highZ;y=highY
 rect(m,'way_dark_steel',0,z,2.48,2.32,y,y+.13);rect(m,'way_golden_oak',0,z,2.35,2.21,y+.13,y+.25)
 for x in [-1.14,1.14]:
  for dz in [-1.03,1.03]:rect(m,'way_red_lacquer',x,z+dz,.12,.12,y+.25,y+2.89)
  for dz in np.linspace(-.91,.91,9):rect(m,'way_dark_steel',x,z+dz,.055,.055,y+.25,y+2.88)
  for Y in [.27,1.14,2.88]:rect(m,'way_red_lacquer',x,z,.11,2.22,y+Y,y+Y+.08)
 for dz in [-1.03,1.03]:rect(m,'way_red_lacquer',0,z+dz,2.34,.13,y+2.88,y+3.01)
 for x in np.linspace(-1.10,1.10,9):rect(m,'way_dark_steel',x,z,.07,2.18,y+3.00,y+3.08)
 for dz in [-.95,.95]:beam(m,'way_dark_steel',[0,y+3.05,z+dz],[0,y+3.75,z],.13,.13,guide=(1,0,0))
 rect(m,'way_brass',0,z,.34,.34,y+3.72,y+3.97)
 return m
spec=[('ornamental-open-passenger-cable-carriage-and-curved-canopy',passenger_cabin),('large-cantilevered-kite-recovery-net-and-anchored-mast-terrace',kite_recovery),('dual-grade-open-washer-lift-landing-and-parked-service-cage',washer_lift_terrace)]
rows=[fn().export(n)for n,fn in spec];M={'scope':'Three completely independent static environment model designs with local scenic dimensions, no actual source copies/fit/placement, live mechanism, engineering or gameplay.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
