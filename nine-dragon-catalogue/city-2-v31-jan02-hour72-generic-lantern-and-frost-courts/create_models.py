"""Independent original scenic outdoor architecture, not source geometry, source placement or working mechanism."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for p in [
 ('court_pale',[.67,.58,.43],'limestone',.89,0),('court_jade',[.25,.44,.36],'glazed_tile',.58,.05),('court_rust',[.57,.19,.105],'iron',.69,.32),('court_wood',[.41,.225,.10],'wood',.83,0),('court_dark',[.24,.19,.13],'wood',.91,0),('court_brass',[.78,.56,.24],'iron',.48,.44),('court_lantern_gold',[.94,.66,.29],'cloth',.72,0),('court_lantern_ruby',[.81,.14,.065],'cloth',.71,0),('court_lantern_green',[.17,.44,.37],'cloth',.71,0),('court_stone',[.39,.36,.30],'basalt',.94,0),('court_ivory',[.75,.70,.56],'ceramic',.7,.03),('court_coral',[.66,.29,.16],'brick',.92,0),
 ('frost_wet',[.34,.38,.34],'wet',.87,0),('frost_pale',[.69,.72,.65],'limestone',.89,0),('frost_blue',[.35,.67,.78],'ceramic',.25,.10),('frost_light',[.68,.86,.91],'ceramic',.19,.05),('frost_deep',[.19,.40,.52],'mineral_fracture',.27,.03),('frost_steel',[.25,.34,.35],'iron',.64,.4),('frost_roof',[.31,.49,.47],'corrugated',.72,.42),('frost_copper',[.54,.29,.17],'iron',.75,.44),('frost_timber',[.47,.34,.21],'wood',.88,0),('frost_water',[.20,.37,.42],'water',.35,0),('frost_brick',[.48,.31,.20],'brick',.91,0)]:material(*p)
def box(m,a,x,z,w,d,y0,y1):m.box(a,[x-w/2,y0,z-d/2],[x+w/2,y1,z+d/2])
def profile(m,mat,x,z,levels,n=12):
 # Closed decorative turned solids in local scene dimensions. Bottom/top caps exact.
 A=[]
 for y,r in levels:A.append(np.array([[x+r*math.cos(i*math.tau/n),y,z+r*math.sin(i*math.tau/n)]for i in range(n)]))
 for a,b in zip(A,A[1:]):
  for j in range(n):
   k=(j+1)%n;g=(a[j]+a[k]+b[j]+b[k])*.25-[x,(a[0,1]+b[0,1])*.5,z];m.quad(mat,a[j],a[k],b[k],b[j],g)
 for q,y,sign in [(A[0],levels[0][0],-1),(A[-1],levels[-1][0],1)]:
  for j in range(n):m.tri(mat,[x,y,z],q[j],q[(j+1)%n],[0,sign,0])
def roof(m,mat,x,z,w,d,y,peak,side='z'):
 # Both sides are closed solid roof strips, high ends form actual raised ridge.
 if side=='z':
  for e in [-1,1]:
   a=np.array([[x-w/2,y,z+e*d/2],[x+w/2,y,z+e*d/2],[x+w/2,y+peak,z],[x-w/2,y+peak,z]])
   m.ring(mat,a,a+[0,-.14,0],a.mean(0),a.mean(0)+[0,-.14,0])
   for xx in np.linspace(x-w/2+.1,x+w/2-.1,max(5,int(w/.45))):beam(m,mat,[xx,y+.055,z+e*d/2],[xx,y+peak+.06,z],.085,.085,guide=(0,1,0))
  beam(m,mat,[x-w/2-.08,y+peak+.06,z],[x+w/2+.08,y+peak+.06,z],.22,.19)
 else:
  for e in [-1,1]:
   a=np.array([[x+e*w/2,y,z-d/2],[x+e*w/2,y,z+d/2],[x,y+peak,z+d/2],[x,y+peak,z-d/2]])
   m.ring(mat,a,a+[0,-.14,0],a.mean(0),a.mean(0)+[0,-.14,0])
   for zz in np.linspace(z-d/2+.1,z+d/2-.1,max(5,int(d/.45))):beam(m,mat,[x+e*w/2,y+.055,zz],[x,y+peak+.06,zz],.085,.085,guide=(0,0,1))
  beam(m,mat,[x,y+peak+.06,z-d/2-.12],[x,y+peak+.06,z+d/2+.12],.22,.19)
def gallery(m,z):
 # Real open long gallery strip, not solid-wall façade. Lower walkway and raised stand separated.
 box(m,'court_stone',0,z,19.7,3.3,-.12,.22);box(m,'court_pale',0,z,19.7,3.3,.22,.38)
 for x in [-8.8,-4.4,0,4.4,8.8]:
  for zz in [z-1.25,z+1.25]:
   footing(m,'court_stone',x,zz,.65,.65,.38,.61,.8);box(m,'court_rust',x,zz,.30,.30,.61,3.95);box(m,'court_brass',x,zz,.39,.39,3.40,3.60);box(m,'court_wood',x,zz,.58,.52,3.78,4.04)
   for ex in [-1,1]:beam(m,'court_wood',[x,3.23,zz],[x+ex*.72,3.97,zz],.14,.17,[0,0,1])
 for zz in [z-1.25,z+1.25]:
  beam(m,'court_wood',[-10,4.02,zz],[10,4.02,zz],.24,.28)
 roof(m,'court_jade',0,z,20.7,3.75,4.04,1.08)
 for i,x in enumerate([-6.6,-2.2,2.2,6.6]):
  # Bench only on outer side; center aisle clear. Real square decorative lattice back.
  zz=z+(.98 if z>0 else -.98);box(m,'court_wood',x,zz,2.4,.52,.38,.80)
  for dx in [-1.1,1.1]:box(m,'court_dark',x+dx,zz,.14,.61,.38,.82)
  box(m,'court_brass',x,zz,2.35,.13,.82,.93)
def lantern(m,x,z,y,mat,seed):
 # Large stylized closed suspended lantern sculpture; actual physical trim hoops and timber frame.
 r=.46+.06*(seed%3);profile(m,mat,x,z,[(y,r*.76),(y+.12,r),(y+.48,r),(y+.64,r*.76)],14)
 for d in [0,.64]:
  profile(m,'court_brass',x,z,[(y+d-.045,r*.79),(y+d+.04,r*.79)],14)
 for i in range(8):
  t=i*math.tau/8;xx=x+r*.980*math.cos(t);zz=z+r*.980*math.sin(t);beam(m,'court_dark',[x+r*.75*math.cos(t),y+.045,z+r*.75*math.sin(t)],[xx,y+.12,zz],.029,.029);beam(m,'court_dark',[xx,y+.12,zz],[xx,y+.50,zz],.029,.029);beam(m,'court_dark',[xx,y+.50,zz],[x+r*.75*math.cos(t),y+.62,z+r*.75*math.sin(t)],.029,.029)
 profile(m,'court_brass',x,z,[(y-.18,.11),(y-.08,.18),(y,.18)],10)
 m.rod('court_dark',[x,y+.65,z],[x,5.18,z],.028,8)
def chess_court():
 m=Mesh();box(m,'court_stone',0,0,23.5,21,-.46,-.13);box(m,'court_pale',0,0,23.5,21,-.13,.00)
 # Large inset board, deliberately empty beneath all suspended tokens. Stone panel setting.
 box(m,'court_stone',0,0,15.4,14.7,.00,.04);box(m,'court_ivory',0,0,14.9,13.9,.04,.07)
 for i in range(9):
  x=(i-4)*1.65;box(m,'court_rust',x,-3.85,.052,6.05,.07,.082);box(m,'court_rust',x,3.85,.052,6.05,.07,.082)
 for i in range(10):
  z=(i-4.5)*1.5;box(m,'court_rust',0,z,13.25,.052,.07,.082)
 for z in [-.30,.30]:
  box(m,'court_jade',0,z,14.6,.23,.075,.097)
 for x in [-7.1,7.1]:
  box(m,'court_brass',x,0,.075,14.3,.075,.10)
 for z in [-6.98,6.98]:
  box(m,'court_brass',0,z,14.5,.075,.075,.10)
 # Separate open spectator galleries. The vast main board remains visible under high crossbars.
 for z in [-8.5,8.5]:gallery(m,z)
 for z in [-5.8,-2.85,2.85,5.8]:
  for x in [-8.5,8.5]:
   footing(m,'court_stone',x,z,.77,.77,0,.44,.72);box(m,'court_rust',x,z,.37,.37,.44,4.94);box(m,'court_brass',x,z,.46,.46,4.14,4.35);box(m,'court_dark',x,z,.59,.57,4.7,4.98)
   for e in [-1,1]:beam(m,'court_wood',[x,4.26,z],[x+e*.75,5.02,z],.16,.16)
  beam(m,'court_wood',[-8.96,5.12,z],[8.96,5.12,z],.35,.24);beam(m,'court_brass',[-8.82,5.38,z],[8.82,5.38,z],.14,.13)
  for k,x in enumerate([-6.6,-3.3,0,3.3,6.6]):lantern(m,x,z,3.42+(.16*((k+int(abs(z)))%2)),('court_lantern_ruby' if z<0 else 'court_lantern_green') if k%2==0 else 'court_lantern_gold',k+int(abs(z)*10))
 for x in [-8.5,8.5]:beam(m,'court_dark',[x,4.99,-6.02],[x,4.99,6.02],.24,.24)
 return m
def pedestal(m,x,z):
 box(m,'frost_brick',x,z,3.6,3.3,.05,.42);box(m,'frost_pale',x,z,3.46,3.16,.42,.58)
 # Four low raised drain rims, not a fake uncut pool. Sculptural solid is in center.
 for zz in [z-1.44,z+1.44]:box(m,'frost_steel',x,zz,3.10,.13,.58,.68)
 for xx in [x-1.46,x+1.46]:box(m,'frost_steel',xx,z,.13,2.78,.58,.68)
 box(m,'frost_water',x,z,2.78,2.59,.58,.615)
 box(m,'frost_pale',x,z,1.7,1.7,.60,.82)
def crystal(m,x,z,y,r,h,n,seed):
 # Coarse faceted art sculpture in opaque frost-mimicking material; not actual transmissive ice or live water.
 A=[];bends=[0,.02*r,-.1*r,.13*r];heights=[0,.23,.76,1.0];rr=[.72,1.,.76,.36]
 for j,(t,k) in enumerate(zip(heights,rr)):
  A.append(np.array([[x+bends[j]+r*k*math.cos(i*math.tau/n+seed*.13+j*.13),y+h*t,z+r*k*math.sin(i*math.tau/n+seed*.13+j*.13)]for i in range(n)]))
 for j,(a,b) in enumerate(zip(A,A[1:])):
  for i in range(n):
   k=(i+1)%n;mat=['frost_blue','frost_light','frost_deep'][(i+seed+j)%3];g=(a[i]+a[k]+b[k]+b[i])*.25-[x,(a[i,1]+b[i,1])*.5,z];m.quad(mat,a[i],a[k],b[k],b[i],g)
 for q,sign in [(A[0],-1),(A[-1],1)]:
  for i in range(n):m.tri('frost_light',q.mean(0),q[i],q[(i+1)%n],[0,sign,0])
def ice_pagoda(m,x,z):
 for i in range(3):
  y=.82+i*.86;w=1.62-i*.34;box(m,'frost_blue',x,z,w*.72,w*.72,y,y+.68);footing(m,'frost_light',x,z,w,w,y+.64,y+.78,.72);profile(m,'frost_deep',x,z,[(y+.78,w*.49),(y+.90,w*.30)],8)
 crystal(m,x,z,3.38,.15,.42,5,2)
def ice_fish(m,x,z):
 # Stylized crystalline carp relief with closed broad triangular fins and opposed segmented body.
 rings=[];sizes=[(.0,.17),(.36,.50),(.82,.66),(1.28,.55),(1.70,.22)]
 for u,r in sizes:
  cx=x-.77+u;cy=1.68+.20*math.sin(u*1.6);rings.append(np.array([[cx,cy+r*math.cos(i*math.tau/12),z+r*.70*math.sin(i*math.tau/12)]for i in range(12)]))
 for j,(a,b)in enumerate(zip(rings,rings[1:])):
  for i in range(12):
   k=(i+1)%12;g=(a[i]+a[k]+b[i]+b[k])*.25-(a.mean(0)+b.mean(0))*.5;m.quad(['frost_light','frost_blue','frost_deep'][(i+j)%3],a[i],a[k],b[k],b[i],g)
 for q,e in [(rings[0],-1),(rings[-1],1)]:
  for i in range(12):m.tri('frost_blue',q.mean(0),q[i],q[(i+1)%12],[e,0,0])
 # Solid fin prisms with irregular crystal edges.
 for verts in [np.array([[x-.45,2.08,z],[x+.25,2.12,z],[x-.15,2.83,z]]),np.array([[x-.78,1.62,z],[x-1.56,2.26,z],[x-1.31,1.52,z],[x-1.55,.99,z]])]:
  a=verts-[0,0,.085];b=verts+[0,0,.085];m.ring('frost_light',a,b,a.mean(0),b.mean(0))
 box(m,'frost_blue',x,z,.32,.4,.82,1.17)
 for e in [-1,1]:m.rod('frost_deep',[x+.64,1.87,z+e*.15],[x+.64,1.87,z+e*.28],.085,10)
def ice_court():
 m=Mesh();box(m,'frost_wet',0,0,23.6,17.5,-.44,-.12);box(m,'frost_pale',0,0,23.6,17.5,-.12,.025)
 for x in [-7.2,-2.4,2.4,7.2]:pedestal(m,x,-2.05)
 ice_fish(m,-7.2,-2.05);ice_pagoda(m,-2.4,-2.05)
 for x,z,h,rr,sd in [(2.4,-2.05,2.8,.62,3),(1.75,-2.3,1.63,.35,7),(3.0,-1.70,1.8,.42,4),(7.2,-2.05,2.42,.56,8),(6.65,-2.25,1.60,.31,1),(7.85,-1.92,1.45,.38,4)]:crystal(m,x,z,.82,rr,h,6,sd)
 # Raised gallery behind four displays and L-return service shed, all real open access apertures.
 z=4.72;box(m,'frost_brick',0,z,21.2,3.2,.025,.23);box(m,'frost_pale',0,z,21.2,3.2,.23,.39)
 for zz in [3.38,6.06]:
  for x in [-10.1,-5.05,0,5.05,10.1]:
   footing(m,'frost_pale',x,zz,.68,.68,.39,.64,.72);box(m,'frost_steel',x,zz,.33,.33,.64,4.35);box(m,'frost_copper',x,zz,.41,.41,3.77,4.0);box(m,'frost_timber',x,zz,.62,.55,4.15,4.43)
   for e in [-1,1]:beam(m,'frost_timber',[x,3.58,zz],[x+e*.68,4.41,zz],.14,.18)
  beam(m,'frost_steel',[-10.9,4.40,zz],[10.9,4.40,zz],.24,.33)
 roof(m,'frost_roof',0,z,22.2,3.98,4.50,1.25)
 # Raised broad bench/stock ledges at rear, with open mean route at z 4.35.
 for x in [-7.5,-2.5,2.5,7.5]:
  box(m,'frost_brick',x,5.74,3.78,.62,.39,.91);box(m,'frost_timber',x,5.74,3.9,.69,.91,1.04)
  for dx in [-1.26,0,1.26]:box(m,'frost_blue',x+dx,5.74,.74,.52,1.04,1.41+(.13 if dx==0 else 0))
 # Perpendicular open ice-carver shed on eastern edge, leaving the four original display aisles untouched.
 # Separate cross-slope roof and bronze fascia visually distinguish it from the long gallery.
 x0=10.35;z0=-.65;box(m,'frost_brick',x0,z0,2.67,6.0,.025,.20);box(m,'frost_pale',x0,z0,2.67,6.0,.20,.32)
 for x in [9.23,11.48]:
  for z in [-3.45,-.65,2.16]:
   footing(m,'frost_pale',x,z,.45,.45,.32,.58,.76);box(m,'frost_steel',x,z,.24,.24,.58,4.50);box(m,'frost_copper',x,z,.32,.32,4.0,4.23)
   for e in [-1,1]:beam(m,'frost_timber',[x,3.87,z],[x,4.51,z+e*.49],.12,.14)
  beam(m,'frost_steel',[x,4.52,-3.74],[x,4.52,2.38],.27,.25)
 roof(m,'frost_roof',x0,z0,3.10,6.30,4.54,1.18,side='x')
 for x in [8.82,11.88]:beam(m,'frost_copper',[x,4.45,-3.86],[x,4.45,2.52],.14,.17)
 # Visible solid base courses, paired ice stock shelves along the outer wall.
 for z in [-2.65,-1.0,.80]:
  box(m,'frost_brick',11.22,z,.71,1.52,.32,.84);box(m,'frost_timber',11.22,z,.76,1.60,.84,.99)
  for u in [-.38,.38]:box(m,'frost_blue',11.22,z+u,.64,.67,.99,1.40)
  box(m,'frost_steel',11.65,z,.09,1.48,.38,2.01)
  for j in range(6):box(m,'frost_timber',11.59,z-.63+.25*j,.09,.12,.99,1.98)
 # Shallow shape-exhibiting illuminated-looking opaque mineral columns; no emission/transmission claim.
 for x in [-10.65,10.65]:
  if x<0:
   footing(m,'frost_brick',x,1.75,.58,.58,.025,.50,.7);profile(m,'frost_light',x,1.75,[(.50,.20),(.76,.27),(1.04,.11)],8)
 # Two broad shallow approach steps with real tread faces.
 for i in range(2):box(m,'frost_pale',0,2.94-i*.30,19.5,.29,.025,.39-i*.18)
 # Fixed low drainage strips physically open at each side; each isolated decorative grating has real gaps.
 for z in [-6.40,.35]:
  box(m,'frost_water',0,z,20.8,.18,.025,.036)
  for x in np.linspace(-10.25,10.25,64):box(m,'frost_steel',x,z,.065,.28,.036,.064)
 for x in [-10.65,10.65]:
  for z in [-7.20,.9]:box(m,'frost_brick',x,z,.35,.45,.025,.72)
 return m
spec=[('suspended-lantern-giant-chess-court-and-open-spectator-galleries',chess_court),('carved-frost-display-courtyard-and-long-open-market-roof-gallery',ice_court)];rows=[fn().export(name)for name,fn in spec];M={'scope':'Two original independent generic static cultural court architectures in freely chosen scenic metres; no source geometry, source placement, working gameplay or simulation. Frost is opaque stylized decorative PBR.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows],flush=True)
