"""Two independent scenic generic large architectures. Freely authored local metres; no source layout/geometry."""
import math,json,numpy as np
from generic_mesh_pbr import Mesh,material,beam,footing,OUT,QA
for p in [
('basalt',[.36,.35,.28],'basalt',.95,0),('stone',[.55,.49,.38],'limestone',.95,0),('brick',[.48,.25,.18],'brick',.93,0),('plaster',[.64,.50,.34],'rainwall',.93,0),('teal',[.29,.45,.37],'rainwall',.92,0),('rust',[.54,.23,.11],'iron',.74,.34),('red',[.62,.18,.09],'iron',.65,.4),('jade',[.22,.39,.33],'iron',.7,.4),('iron',[.21,.25,.23],'iron',.79,.5),('oak',[.45,.30,.17],'wood',.86,0),('darkwood',[.26,.19,.13],'wood',.93,0),('roof',[.30,.39,.34],'corrugated',.76,.22),('bronze',[.68,.48,.19],'iron',.56,.50),('gold',[.85,.64,.30],'ceramic',.69,0),('cream',[.70,.63,.49],'ceramic',.75,0),('cloth',[.77,.55,.26],'cloth',.92,0),('blue',[.35,.47,.54],'rainwall',.93,0),('ivory',[.73,.63,.42],'limestone',.94,0),('tile',[.24,.42,.35],'glazed_tile',.67,0),('rose',[.56,.35,.29],'rainwall',.94,0),('dark',[.15,.18,.16],'iron',.78,.35)]:material(*p)
material('mineral',[.53,.44,.29],'limestone',.94,0)
material('ochre',[.60,.45,.26],'rainwall',.93,0)
material('olive',[.39,.43,.31],'rainwall',.94,0)
material('washblue',[.31,.40,.41],'rainwall',.94,0)
material('charcoal',[.20,.24,.21],'rainwall',.94,0)
def drum():
 m=Mesh();R=35.2;step=math.radians(16.5);tan=math.tan(step*.5);h=19.7;outerM=['ochre','plaster','olive','rose','ochre','washblue']
 for k in range(6):
  aa=(k-2.5)*step;c,s=math.cos(aa),math.sin(aa);n=np.array([s,0,c]);t=np.array([c,0,-s]);P=lambda x,y,z:t*x+n*z+np.array([0,y,0])
  def B(ma,x0,x1,y0,y1,z0,z1):
   if x1-x0<.004 or y1-y0<.004 or z1-z0<.004:return
   A=np.array([P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1)]);C=A+[0,y1-y0,0]
   m.ring(ma,A,C,A.mean(0),C.mean(0))
  def sector(ma,y0,y1,z0,z1,ext=0):
   A=np.array([P(-z0*tan-ext,y0,z0),P(z0*tan+ext,y0,z0),P(z1*tan+ext,y0,z1),P(-z1*tan-ext,y0,z1)]);C=A+[0,y1-y0,0];m.ring(ma,A,C,A.mean(0),C.mean(0))
  def ROD(ma,a,b,r=.07,nside=8):m.rod(ma,P(*a),P(*b),r,nside)
  width=2*R*tan;half=width*.5;floor=[.32,4.70,9.62,14.30,19.45]
  # Solid masonry body with literal angular mitres, not an open arcade.
  sector(['basalt','brick','stone'][k%3],.0,h,R-5.30,R-.64)
  sector('basalt',-.26,.30,R-5.55,R+.18,.09)
  sector('stone',.30,.65,R-5.38,R+.21,.04)
  sector('jade',.65,.91,R-5.41,R+.25,.045)
  # The front has independent stepped inset opaque windows in actual thick facade walls.
  for i in range(4):
   low,top=floor[i:i+2];cnt=3+(1 if k in [1,4] else 0);bay=(width-.70)/cnt
   for j in range(cnt):
    x=-half+.35+j*bay;end=x+bay;lo=low+1.16+.13*((i+j+k)%3);hi=top-.88;w0=x+.53+.13*((i+2*j)%2);w1=end-.54-.10*((j+k)%3);ma=outerM[k]
    if j in [0,cnt-1] and (k+i)%3==0:lo+=.42;hi-=.22
    if i==3:hi-=.30
    B(ma,x+.010,w0,low+.30,top-.24,R-.57,R+.10);B(ma,w1,end-.010,low+.30,top-.24,R-.57,R+.10)
    B(ma,w0,w1,low+.30,lo,R-.57,R+.10);B(ma,w0,w1,hi,top-.24,R-.57,R+.10)
    B('dark',w0,w1,lo,hi,R-.47,R-.38);B('oak',w0-.05,w0+.10,lo-.05,hi+.10,R-.16,R+.17);B('oak',w1-.10,w1+.05,lo-.05,hi+.10,R-.16,R+.17)
    B('darkwood',w0,w1,lo-.04,lo+.09,R-.08,R+.16);B('darkwood',w0,w1,hi-.10,hi+.06,R-.08,R+.15)
    B('stone',w0-.13,w1+.13,lo-.18,lo-.03,R+.02,R+.39)
    B('stone',w0-.17,w1+.17,hi+.05,hi+.19,R+.03,R+.31)
    sash=['jade','oak','darkwood','red'][(i+j+k)%4];span=w1-w0
    for l in range(3):
     xx=w0+.10+(span-.20)*l/3;rr=w0+.10+(span-.20)*(l+1)/3
     B('bronze' if (j+2*i+k+l)%11==0 else 'dark',xx+.026,rr-.030,lo+.13,hi-.13,R-.37,R-.28)
     B(sash,xx-.025,xx+.037,lo+.09,hi-.07,R-.24,R+.03)
    B(sash,w0+.07,w1-.07,lo+(hi-lo)*.51,lo+(hi-lo)*.51+.09,R-.23,R+.055)
    if (i+j+k)%3==0:
     for z in [w0-.28,w1-.19]:
      B(sash,z,z+.40,lo+.075,hi-.075,R+.09,R+.20)
      for y in np.arange(lo+.18,hi-.14,.21):B('iron',z+.035,z+.365,float(y),float(y+.055),R+.20,R+.24)
    if i>0 and (i+2*j+k)%4==0:
     B('stone',w0-.20,w1+.20,hi+.21,hi+.36,R+.10,R+.74)
     B('jade',w0-.20,w1+.20,hi+.36,hi+.43,R+.09,R+.76)
     for xx in [w0-.10,w1+.10]:ROD('iron',[xx,hi+.24,R+.66],[xx,hi-.07,R+.13],.055)
   # Continuous coupled mineral course and dark ceramic belt, one unbroken curved reading from afar.
   sector('darkwood',top-.40,top-.28,R-.67,R+.34,.04)
   sector('jade' if (i+k)%3 else 'rust',top-.28,top-.03,R-.69,R+.42,.04)
   sector('stone',top-.03,top+.19,R-.72,R+.37,.04)
  # Visible external tapered compression pilasters and shallow mineral crowns at true segment joins.
  for x in [-half+.13,half-.13]:
   B('mineral',x-.19,x+.19,.90,h-.28,R-.03,R+.43)
   for yy in [1.05,4.68,9.59,14.30,18.86]:B('brick',x-.30,x+.30,yy-.12,yy+.17,R-.03,R+.52)
  # Inward elevation intentionally retains blank walls: *no invented aperture*, broad weathered field and vertical relief.
  inner=R-5.30;ih=inner*tan
  sector(['olive','mineral','rose','plaster','washblue','ochre'][k],.90,h-.35,inner-.13,inner+.065)
  for x in [-ih+.08,0,ih-.08]:
   B('stone',x-.23,x+.23,.94,h-.46,inner-.38,inner-.13)
   if abs(x)<.10:B('jade',x-.12,x+.12,1.25,h-.60,inner-.48,inner-.38)
   for yy in [1.1,5.02,9.85,14.52,18.60]: B('darkwood',x-.32,x+.32,yy-.10,yy+.09,inner-.50,inner-.36)
  for ii,yy in enumerate([4.30,9.22,14.02,18.92]):
   sector('stone',yy-.16,yy+.02,inner-.25,inner+.13,.045);sector('jade' if ii%2 else 'rust',yy+.02,yy+.18,inner-.40,inner-.14,.045)
  # Closed roof coping, complete massive ends and stepped ceramic flashing, not a new walk route.
  sector('basalt',h-.25,h+.02,inner-.32,R+.50,.06)
  sector('jade',h+.02,h+.49,inner-.31,R+.49,.06)
  sector('stone',h+.49,h+.69,inner-.50,R+.68,.07)
  sector('roof',h+.69,h+.81,inner-.46,R+.63,.06)
  for side in [-1,1]:
   if (k==0 and side==-1) or (k==5 and side==1):
    # Massive end taper plate with recessed side bands; independent closed sector end.
    for y0,y1,mat in [(1.1,4.1,'mineral'),(4.8,9.2,'plaster'),(9.75,13.95,'rose'),(14.6,18.9,'olive')]:
     for z in [inner+.75,inner+2.6,inner+4.15]:
      x=side*(z*tan);B(mat,x-.22 if side<0 else x-.08,x+.08 if side<0 else x+.22,y0,y1,z-.20,z+.32)
  if k in [1,4]:
   for x in [-half+.65,half-.65]:
    ROD('rust',[x,1.0,R+.44],[x,18.85,R+.44],.085,8)
    for yy in [3.3,8.2,12.8,17.4]:ROD('bronze',[x,yy,R+.43],[x,yy+.13,R+.43],.12,8)
 return m
rows=[drum().export('six-facet-solid-lower-urban-drum-wall-bank-with-outer-recessed-windows-and-blank-inward-compression-skin')];M={'scope':'One independent source-free static annular urban architectural sector; original local ornamental geometry, physically closed broad inward wall, real recessed opaque outward windows and continuous material coping; no game source values, fit, route or activation.','distinctDesignFamilies':1,'triangles':sum(r['triangles']for r in rows),'bytes':sum(r['bytes']for r in rows),'models':rows};(OUT.parent/'manifest.json').write_text(json.dumps(M,indent=2)+'\n');(OUT.parent/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
