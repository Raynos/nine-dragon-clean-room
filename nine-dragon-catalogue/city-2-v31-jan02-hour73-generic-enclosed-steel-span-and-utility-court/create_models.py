"""Two independent local architecture assemblies; no original source positioning or gameplay."""
from pathlib import Path
import json,math,numpy as np
import geometry_material_base as g
D=Path(__file__).resolve().parent;Mesh=g.Mesh;beam=g.beam
for q in [
 ('sheet_core',[.20,.29,.28],'iron',.90,.22),('sheet_teal',[.24,.47,.41],'corrugated',.87,.15),('sheet_olive',[.46,.47,.28],'corrugated',.86,.16),('sheet_oxide',[.54,.27,.17],'corrugated',.91,.12),('sheet_verde',[.30,.37,.32],'iron',.89,.18),('sheet_brass',[.63,.48,.27],'iron',.82,.24),('sheet_cream',[.68,.59,.42],'corrugated',.92,.12),('sheet_rust',[.41,.20,.12],'iron',.91,.15),('sheet_dark',[.18,.24,.225],'iron',.89,.23),
 ('court_floor',[.58,.53,.42],'shotcrete',.96,0),('court_patch',[.48,.48,.36],'shotcrete',.96,0),('court_coping',[.54,.47,.33],'shaft_mineral',.94,0),('court_support',[.39,.33,.25],'rainwall',.94,0),('court_red',[.67,.17,.09],'wood',.88,0),('court_white',[.78,.72,.54],'wood',.89,0),('court_blue',[.20,.36,.53],'wood',.89,0),('court_iron',[.14,.26,.21],'iron',.87,.25),('court_wire',[.43,.49,.42],'iron',.83,.22),('court_pipe',[.34,.45,.37],'iron',.87,.21),('court_pipe_dark',[.23,.30,.26],'iron',.89,.22),('court_wood',[.63,.46,.28],'wood',.88,0),('court_oldwood',[.46,.33,.21],'wood',.91,0),('court_line_blue',[.16,.26,.48],'stone',.94,0),('court_line_red',[.58,.20,.12],'stone',.95,0)]:g.material(*q)
def box(m,ma,x0,x1,y0,y1,z0,z1):
 if x1>x0 and y1>y0 and z1>z0:m.box(ma,[x0,y0,z0],[x1,y1,z1])
def xprism(m,ma,x0,x1,yz):
 g.band_poly(m,ma,np.array([[x0,y,z]for y,z in yz]),[x1-x0,0,0])
def mass():
 m=Mesh();L=47.75;X=L/2
 # 4.2m deep chamfered closed oval-section steel box structure.
 yz=[(-2.05,-1.75),(-1.48,-2.45),(1.4,-2.45),(2.05,-1.7),(2.05,1.7),(1.4,2.45),(-1.48,2.45),(-2.05,1.75)]
 xprism(m,'sheet_core',-X,X,yz)
 # Wide solid sheets, proud overlapping seams; integrated bottom chord and weather-protected shoulder.
 palette=['sheet_teal','sheet_teal','sheet_olive','sheet_teal','sheet_verde','sheet_verde','sheet_teal','sheet_cream','sheet_olive','sheet_teal','sheet_teal','sheet_verde']
 for j in range(12):
  a=-X+.35+(L-.7)*j/12;b=-X+.35+(L-.7)*(j+1)/12;ma=palette[j]
  for e in [-1,1]:
   def F(mat,x0,x1,y0,y1,z0,z1):
    z0,z1=sorted((e*z0,e*z1));box(m,mat,x0,x1,y0,y1,z0,z1)
   F(ma,a+.035,b-.035,-1.38,1.34,2.45,2.495)
   # Broad recessed rust/dark structural belt, individual paired longitudinal panels, repair plates.
   F('sheet_verde',a+.16,b-.14,-1.14,-.74,2.495,2.53)
   F('sheet_cream' if j%4==2 else 'sheet_olive',a+.12,b-.12,.85,1.16,2.495,2.522)
   if j in [2,5,8,11]:
    F('sheet_oxide',a+.43,a+1.26,-.66,.38,2.497,2.57)
    F('sheet_rust',a+.49,a+1.2,-.59,-.49,2.57,2.588)
   if j in [1,4,7,10]:
    # breathing louver panel: dimensional ribs, black recess backing.
    F('sheet_dark',a+.55,b-.48,-.46,.51,2.496,2.57)
    for k in range(6):
     y=-.36+k*.15;F('sheet_verde',a+.62,b-.55,y,y+.055,2.57,2.645)
   # shoulder and bottom belt covers; diagonal steel folded face ex panel.
   for k in [0,1]:
    y0,z0,y1,z1=((-1.48,2.45,-2.05,1.75),(1.4,2.45,2.05,1.7))[k]
    xprism(m,ma if k else 'sheet_rust',a+.03,b-.03,[(y0,e*z0),(y1,e*z1),(y1+(.09 if k else -.09),e*z1),(y0,e*(z0+.09))])
  # Top exposed metal deck sheets and dark ridge seams; no pretending it is a route.
  box(m,ma,a+.03,b-.03,2.052,2.095,-1.69,1.69)
  for z in [-1.55,0,1.55]:box(m,'sheet_verde',a+.05,b-.05,2.095,2.15,z-.028,z+.028)
 # Transverse structural hoop straps across complete section. Underbelly box bearing and end shoes.
 for x in np.linspace(-X+.35,X-.35,13):
  x=float(x);outer=[(y*1.026,z*1.018)for y,z in yz]
  for k in range(len(yz)):
   a=yz[k];b=yz[(k+1)%len(yz)];c=outer[(k+1)%len(yz)];d=outer[k]
   xprism(m,'sheet_dark',x-.06,x+.06,[a,b,c,d])
  for e in [-1,1]:
   for y in [-1.28,1.26]:m.rod('sheet_brass',[x,y,e*2.53],[x,y,e*2.63],.064,8)
 for x in [-X+1.6,X-1.6]:
  box(m,'sheet_dark',x-1.52,x+1.52,-2.28,-2.05,-1.82,1.82)
  box(m,'sheet_rust',x-1.16,x+1.16,-2.43,-2.28,-1.58,1.58)
 for x in [-X,X]:
  e=1 if x>0 else -1
  for z in [-1.12,1.12]:
   box(m,'sheet_rust',min(x,x+e*.10),max(x,x+e*.10),-1.49,1.44,z-.15,z+.15)
 return m
def court():
 m=Mesh();W=13.4;L=23.4;A=W/2;B=L/2
 box(m,'court_support',-A,A,-.45,-.22,-B,B)
 for i,x in enumerate(np.arange(-A,A,1.38)):
  for j,z in enumerate(np.arange(-B,B,1.61)):
   x=float(x);z=float(z);box(m,'court_patch' if (i*5+j*7)%23==3 else 'court_floor',x+.008,min(x+1.37,A)-.002,-.22,0,z+.008,min(z+1.60,B)-.002)
 # The deck's own structural edge is below the game surface.
 for e in [-1,1]:
  box(m,'court_coping',-A-.07,A+.07,-.44,-.12,e*B-.08,e*B+.08)
  box(m,'court_coping',e*A-.08,e*A+.08,-.44,-.12,-B,B)
 C=np.array([-2.43,2.12]);along=np.array([.643,.766]);across=np.array([-.766,.643])
 axis0=np.array([C[0],1.,C[1]]);axisv=np.array([along[0],.085,along[1]]);axisv/=np.linalg.norm(axisv)
 def wire(ma,a,b,r,n):
  a=np.asarray(a,float);b=np.asarray(b,float);v=b-a;d=a-axis0;u=d-axisv*np.dot(d,axisv);w=v-axisv*np.dot(v,axisv);A=np.dot(w,w);B=2*np.dot(u,w);C0=np.dot(u,u)-(.91+r)**2;disc=B*B-4*A*C0
  if A<1e-14 or disc<=0:m.rod(ma,a,b,r,n);return
  l=(-B-math.sqrt(disc))/(2*A);h=(-B+math.sqrt(disc))/(2*A)
  if h<=0 or l>=1:m.rod(ma,a,b,r,n);return
  if l>.012:m.rod(ma,a,a+v*min(l,1),r,n)
  if h<.988:m.rod(ma,a+v*max(h,0),b,r,n)
 def net(a,b,board=False):
  a=np.array(a);b=np.array(b);d=b-a;l=np.linalg.norm(d);d=d/l;nn=np.array([d[1],-d[0]])
  def at(t,y):q=a+d*t;return [q[0],y,q[1]]
  for t in np.linspace(0,l,max(1,round(l/4))+1):
   m.rod('court_iron',at(t,-.38),at(t,5.80),.063,8)
   q=a+d*t;m.rod('court_iron',[q[0],-.05,q[1]],[q[0],.14,q[1]],.11,8)
  for y in [1.18,5.80]:m.rod('court_iron',at(0,y),at(l,y),.033,7)
  for y in np.arange(1.52,5.71,.36):wire('court_wire',at(0,float(y)),at(l,float(y)),.012,5)
  for t in np.linspace(0,l,max(2,round(l/.36))+1)[1:-1]:wire('court_wire',at(float(t),1.18),at(float(t),5.80),.012,5)
  if board:
   def ply(ma,t0,t1,h0,h1,deep):
    p=a+d*t0; q=a+d*t1;P=np.array([[p[0]-nn[0]*deep,h0,p[1]-nn[1]*deep],[q[0]-nn[0]*deep,h0,q[1]-nn[1]*deep],[q[0]-nn[0]*deep,h1,q[1]-nn[1]*deep],[p[0]-nn[0]*deep,h1,p[1]-nn[1]*deep]]);g.band_poly(m,ma,P,[nn[0]*deep*2,0,nn[1]*deep*2])
   for t in np.arange(0,l,.48):
    ply('court_red',float(t)+.004,min(float(t)+.475,l),-.38,.30,.065);ply('court_white',float(t)+.004,min(float(t)+.475,l),.30,1.06,.053)
   ply('court_blue',0,l,1.06,1.12,.085)
 for x,gap in [(-A,(15.9,18.3)),(A,(10.75,12.7))]:
  if x<0:
   net([x,-B],[x,-B+10.6]);net([x,-B+10.6],[x,-B+gap[0]],True);net([x,-B+gap[1]],[x,B],True)
  else:net([x,-B],[x,-B+gap[0]]);net([x,-B+gap[1]],[x,B])
 for z in [-B,B]:net([-A,z],[A,z])
 # Floor paint is physical 8mm thin opaque extrusion with closed edges.
 def stripe(ma,a,b,w=.10):
  a=np.array(a);b=np.array(b);d=b-a;d=d/np.linalg.norm(d);n=np.array([d[1],-d[0]])*w/2;poly=[a+n,b+n,b-n,a-n];g.band_poly(m,ma,np.array([[p[0],.003,p[1]]for p in poly]),[0,.008,0])
 stripe('court_line_red',[-A+.3,0],[A-.3,0])
 for k in [-1,1]:
  stripe('court_line_blue',[-3,k*8],[3,k*8])
  for x in [-3,3]:stripe('court_line_blue',[x,k*8],[x,k*11.3])
 for i in range(40):
  a=i*2*math.pi/40;b=(i+1)*2*math.pi/40;stripe('court_line_red',[2.05*math.cos(a),2.05*math.sin(a)],[2.05*math.cos(b),2.05*math.sin(b)])
 # Diagonal utility pipe and central timber crossover stile; source fittings are not claimed.
 C=np.array([-2.43,2.12]);along=np.array([.643,.766]);across=np.array([-.766,.643])
 def p(a,b,y):q=C+along*a+across*b;return [q[0],y,q[1]]
 for a,b in [(-7.0,-2.2),(-2.2,1.6),(1.6,5.6),(5.6,9.3),(9.3,12.8)]:m.rod('court_pipe',p(a,0,1+.085*a),p(b,0,1+.085*b),.8,22)
 for a in [-7.0,-2.2,1.6,5.6,9.3,12.8]:
  m.rod('court_pipe_dark',p(a-.085,0,1+.085*a),p(a+.085,0,1+.085*a),.87,22)
  for k in range(12):
   th=k*math.pi/6;u=across*.83*math.cos(th);q=C+along*a+u;Y=1+.085*a+.83*math.sin(th);m.rod('court_iron',[q[0]-along[0]*.11,Y,q[1]-along[1]*.11],[q[0]+along[0]*.11,Y,q[1]+along[1]*.11],.038,6)
 def tread(a,b,h):
  for i,t in enumerate(np.arange(a,b,.238)):
   t=float(t);v=min(t+.225,b)
   if v-t>.02:
    P=[p(-.95,t,h-.056),p(.95,t,h-.056),p(.95,v,h-.056),p(-.95,v,h-.056)];g.band_poly(m,'court_wood' if i%3 else 'court_oldwood',np.array(P),[0,.056,0])
 tread(-.95,.95,1.96)
 for s in [-1,1]:
  for i in range(6):
   a=.95+i*.3;b=a+.3;h=1.96-1.96*(i+1)/7;tread(*sorted([s*a,s*b]),h)
  for a in [-.91,.91]:
   m.rod('court_red',p(a,s*.95,1.80),p(a,s*2.75,.06),.06,8)
   m.rod('court_iron',p(a,s*.92,0),p(a,s*.92,1.80),.06,8)
 for a in [-.98,.98]:
  for b in [-.95,0,.95]:m.rod('court_iron',p(a,b,1.74),p(a,b,2.96),.04,7)
  for h in [2.46,2.96]:m.rod('court_red' if h>2.8 else 'court_iron',p(a,-.95,h),p(a,.95,h),.042,7)
  for s in [-1,1]:
   m.rod('court_red',p(a,s*.95,2.96),p(a,s*2.75,1.05),.037,7);m.rod('court_iron',p(a,s*2.75,0),p(a,s*2.75,1.05),.039,7)
 return m
spec=[('long-folded-steel-enclosed-structural-mass-with-panelled-shoulders-and-bearing-shoes',mass),('large-rock-court-with-tricolour-boards-wire-perimeter-and-diagonal-pipe-crossover',court)]
rows=[fun().export(n)for n,fun in spec];out={'scope':'Two independent generic architecture assemblies. No original source fit or gameplay installation.','distinctDesignFamilies':len(rows),'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(D/'manifest.json').write_text(json.dumps(out,indent=2)+'\n');(D/'pbr-material-repeat-validation.json').write_text(json.dumps(g.QA,indent=2)+'\n');print([(r['file'],r['triangles'],r['bytes'])for r in rows])
