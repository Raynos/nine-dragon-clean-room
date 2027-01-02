from geometry_material_base import *
from pathlib import Path
D=Path(__file__).resolve().parent
for q in [
('ivory_limewash',[.60,.58,.50],'limestone',.91,0),('darkroom_board',[.45,.265,.17],'wood',.87,0),('darkroom_joint',[.21,.13,.095],'wood',.94,0),('darkroom_ribbed_metal',[.43,.37,.32],'corrugated',.78,.44),('darkroom_rib_edge',[.51,.425,.35],'iron',.79,.37),('darkroom_floor',[.32,.255,.23],'shotcrete',.94,0),('low_ceramic_green',[.265,.42,.395],'glazed_tile',.67,.0),('red_ceramic',[.56,.23,.16],'glazed_tile',.73,0),('dark_tile',[.345,.37,.34],'glazed_tile',.82,.0),('floor_wood',[.51,.355,.20],'wood',.91,0),('wood_rich',[.40,.25,.125],'wood',.81,0),('wood_lacquer',[.52,.245,.12],'wood',.60,.0),('dark_wood',[.23,.15,.085],'wood',.9,.0),('steel_brushed',[.51,.56,.55],'iron',.47,.78),('iron_black',[.25,.285,.26],'iron',.72,.55),('bronze_worn',[.54,.40,.19],'iron',.57,.71),('enamel_ivory',[.80,.77,.65],'glazed_tile',.45,.04),('aged_paper',[.80,.72,.48],'cloth',.91,.0),('print_silver',[.4,.42,.41],'stone',.81,.0),('print_cream',[.78,.75,.61],'cloth',.92,0),('curtain_rust',[.58,.19,.14],'cloth',.95,0),('curtain_jade',[.20,.39,.30],'cloth',.95,0),('curtain_ochre',[.72,.48,.18],'cloth',.9,0),('safelight_glass',[.88,.13,.065],'glass',.3,.08),('amber_bulb',[1,.74,.38],'glass',.25,.02),('stage_lantern',[.84,.41,.14],'cloth',.7,.0),('glass_brown',[.46,.24,.115],'glass',.38,.12),('chemical_green',[.28,.46,.28],'glass',.38,.05),('darkroom_liquid',[.27,.21,.18],'water',.33,.0),('photo_black',[.16,.16,.14],'cloth',.94,.0),('print_ash',[.57,.58,.55],'stone',.91,0),('print_midtone',[.31,.32,.30],'stone',.91,0),('paper_blue',[.37,.48,.53],'cloth',.92,.0),('woven_basket',[.58,.43,.235],'cloth',.9,0),('chalk_line',[.66,.65,.49],'stone',.92,0)
]:material(*q)

def box(m,ma,x,y,z,w,h,d):
 m.box(ma,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2])
def bar(m,ma,x0,y0,z0,x1,y1,z1,r=.015,n=8):
 m.rod(ma,[x0,y0,z0],[x1,y1,z1],r,n)
def footing(m,ma,x,z,y,r,h):
 m.rod(ma,[x,y,z],[x,y+h,z],r,16)
def room(m,w,d,h,floor,lower,upper,doorx=0):
 # actual reusable closed shell and real front access. Exterior back and sides maintained.
 box(m,floor,0,-.12,0,w+.19,.12,d+.19);box(m,'ivory_limewash' if upper=='darkroom_board' else upper,0,h,0,w+.20,.14,d+.20)
 for x,ww in [(-w/2-.055,.11),(w/2+.055,.11)]:
  box(m,lower,x,0,0,ww,1.05,d+.10);box(m,upper,x,1.05,0,ww,h-1.05,d+.10)
 box(m,lower,0,0,-d/2-.055,w,.105+1.0,.11);box(m,upper,0,1.105,-d/2-.055,w,h-1.105,.11)
 dw=1.12;dh=2.13;z=d/2+.055;a=-w/2;b=doorx-dw/2;c=doorx+dw/2;e=w/2
 for u,v in [(a,b),(c,e)]:
  box(m,lower,(u+v)/2,0,z,v-u,1.05,.11);box(m,upper,(u+v)/2,1.05,z,v-u,h-1.05,.11)
 box(m,upper,doorx,dh,z,dw,h-dh,.11)
 for u in [b-.035,c+.035]:box(m,'dark_wood',u,0,z,.075,dh+.04,.20)
 box(m,'wood_rich',doorx,dh-.03,z,dw+.15,.10,.20);box(m,'bronze_worn',doorx,.006,d/2,dw-.07,.025,.19)
 # Skirting and rails, never across the portal.
 for x in [-w/2+.055,w/2-.055]:
  box(m,'dark_wood',x,0,0,.08,.09,d);box(m,'wood_rich',x,1.04,0,.07,.035,d)
 box(m,'dark_wood',0,0,-d/2+.04,w,.09,.08);box(m,'wood_rich',0,1.04,-d/2+.04,w,.035,.07)
 for u,v in [(a,b),(c,e)]:
  box(m,'dark_wood',(u+v)/2,0,d/2-.045,v-u,.09,.08);box(m,'wood_rich',(u+v)/2,1.04,d/2-.045,v-u,.035,.07)
 if upper=='darkroom_board':
  # Real horizontal timber lapped joints and lower vertical corrugated iron.
  for yy in np.arange(1.22,h-.045,.265):
   for side in [-1,1]:box(m,'darkroom_joint',side*(w/2-.009),float(yy),0,.025,.018,d-.04)
   box(m,'darkroom_joint',0,float(yy),-d/2+.009,w-.04,.018,.025)
   for u,v in [(a,b),(c,e)]:box(m,'darkroom_joint',(u+v)/2,float(yy),d/2-.009,v-u,.018,.025)
  for z0 in np.arange(-d/2+.075,d/2-.04,.115):
   for side in [-1,1]:box(m,'darkroom_rib_edge',side*(w/2-.011),.085,float(z0),.025,.93,.037)
  for x0 in np.arange(-w/2+.075,w/2-.04,.115):
   box(m,'darkroom_rib_edge',float(x0),.085,-d/2+.011,.037,.93,.025)
   if x0<b-.04 or x0>c+.04:box(m,'darkroom_rib_edge',float(x0),.085,d/2-.011,.037,.93,.025)
 # ceiling ribs support, lights fixed to ceiling.
 for z0 in np.linspace(-d/2+.25,d/2-.25,5):box(m,'wood_rich',0,h-.065,z0,w,.065,.085)
def table(m,x,z,w,d,top=.88,ma='wood_rich',leg='dark_wood'):
 box(m,ma,x,top-.065,z,w,.065,d)
 for a in [-1,1]:
  for b in [-1,1]:box(m,leg,x+a*(w/2-.09),0,z+b*(d/2-.09),.065,top-.06,.065)
 for z0 in [z-d/2+.08,z+d/2-.08]:box(m,leg,x,.18,z0,w-.17,.05,.065)
def bench(m,x,z,w,d,h=.43):
 table(m,x,z,w,d,h,'wood_lacquer','dark_wood')
def lamp(m,x,z,h,low,red=False):
 bar(m,'iron_black',x,h,z,x,low+.18,z,.014)
 footing(m,'bronze_worn',x,z,low+.12,.12,.055);footing(m,'iron_black',x,z,low+.07,.14,.055)
 footing(m,'safelight_glass' if red else 'amber_bulb',x,z,low,.10,.09)
def tray(m,x,y,z,w,d,ma='enamel_ivory',liquid=True):
 box(m,ma,x,y,z,w,.022,d)
 for q in [-1,1]:
  box(m,ma,x+q*(w/2-.012),y+.019,z,.024,.075,d);box(m,ma,x,y+.019,z+q*(d/2-.012),w-.034,.075,.024)
 if liquid:box(m,'darkroom_liquid',x,y+.025,z,w-.055,.008,d-.055)
def bottle(m,x,y,z,h=.21,r=.038,ma='glass_brown'):
 footing(m,ma,x,z,y,r,h*.75);m.rod(ma,[x,y+h*.75,z],[x,y+h*.85,z],r,12,r*.50);footing(m,ma,x,z,y+h*.85,r*.50,h*.15);footing(m,'bronze_worn',x,z,y+h,r*.53,.022);footing(m,'aged_paper',x,z,y+h*.20,r*1.02,h*.24)
def photo(m,x,y,z,w,h,index=0):
 # closed matte paper plus hand-built abstract monochrome photograph in shallow relief. No imported content.
 box(m,'print_cream',x,y,z,w,h,.005);box(m,'print_silver',x,y+.018,z+.005,w-.018,h-.036,.004)
 b=w-.037;u=h-.045
 # Closed geometric abstract monochrome door/portrait compositions; variation of architecture and window exposure.
 box(m,'print_ash',x,y+.028,z+.009,b,u,.002)
 dx=(index%3-1)*.018;ww=b*(.48+.07*(index%4));hh=u*(.69+.05*(index%3))
 box(m,'print_midtone',x+dx,y+.034,z+.011,ww,hh,.003)
 box(m,'photo_black',x+dx,y+.036,z+.014,ww*.68,hh*.91,.003)
 box(m,'print_ash',x+dx,y+.040,z+.017,ww*.49,hh*.86,.002)
 for k in [-1,1]:box(m,'print_cream',x+dx+k*ww*.14,y+.047,z+.019,ww*.035,hh*.72,.002)
 if index%3:
  box(m,'photo_black',x+dx,y+.044,z+.021,ww*.18,hh*.42,.003);footing(m,'print_silver',x+dx,z+.025,y+.044+hh*.43,ww*.055,hh*.095)
 box(m,'photo_black',x+dx,y+.035,z+.021,ww*.64,.008,.003)
def pail(m,x,y,z,r=.15,h=.25):
 n=24;th=.013;A=[];B=[];C=[];D=[]
 for k in range(n):
  a=k*math.pi*2/n;c,s=math.cos(a),math.sin(a)
  A.append([x+(r-.025)*c,y,z+(r-.025)*s]);B.append([x+r*c,y+h,z+r*s]);C.append([x+(r-th)*c,y+h,z+(r-th)*s]);D.append([x+(r-.025-th)*c,y+th,z+(r-.025-th)*s])
 for k in range(n):
  i=(k+1)%n;a=k*math.pi*2/n;guide=[math.cos(a),0,math.sin(a)]
  m.quad('enamel_ivory',A[k],A[i],B[i],B[k],guide);m.quad('enamel_ivory',B[k],B[i],C[i],C[k],[0,1,0]);m.quad('enamel_ivory',C[k],C[i],D[i],D[k],[-guide[0],0,-guide[2]])
  m.tri('enamel_ivory',[x,y,z],A[k],A[i],[0,-1,0]);m.tri('enamel_ivory',[x,y+th,z],D[i],D[k],[0,1,0])

def darkroom():
 m=Mesh();w,d,h=4.12,3.68,2.72;room(m,w,d,h,'darkroom_floor','darkroom_ribbed_metal','darkroom_board',-.55)
 # Front circulation is unobstructed; work is against rear and side walls. Two distinct workstations: wet tray bench and enlarger.
 table(m,-.45,-1.13,2.5,.76,.88,'steel_brushed','iron_black')
 box(m,'steel_brushed',-.45,.13,-1.13,2.16,.045,.64)
 pail(m,-.76,.175,-1.05,.17,.26);pail(m,-.31,.175,-1.05,.21,.32)
 for x in [-1.28,-.60,.07]:tray(m,x,.88,-1.13,.55,.49)
 for x in [.53,.70,.87]:bottle(m,x,.88,-1.27,.21,.034,'chemical_green' if x>.7 else 'glass_brown')
 table(m,1.54,-.35,.82,1.22,.88,'steel_brushed','iron_black')
 tray(m,1.54,.88,-.50,.65,.60,'enamel_ivory',False)
 # faucet connected to steel bench, curved elbow; exposed wall supply and return.
 bar(m,'steel_brushed',1.84,.89,-.77,1.84,1.10,-.77,.018);bar(m,'steel_brushed',1.84,1.10,-.77,1.65,1.10,-.77,.018);bar(m,'steel_brushed',1.65,1.10,-.77,1.65,1.04,-.77,.018)
 bar(m,'bronze_worn',1.54,.03,-.52,1.54,.75,-.52,.038);bar(m,'bronze_worn',1.54,.18,-.52,2.01,.18,-.52,.031)
 table(m,-1.57,.16,.85,1.05,.78,'wood_rich','dark_wood')
 # Enlarger optical head in cast case, mounted on anchored column; lens and bellows.
 box(m,'iron_black',-1.57,.78,.31,.62,.05,.65);bar(m,'steel_brushed',-1.85,.82,.31,-1.85,1.68,.31,.036,12);box(m,'iron_black',-1.70,1.52,.31,.35,.24,.27);box(m,'dark_wood',-1.53,1.39,.31,.16,.13,.18)
 for y in np.linspace(1.30,1.39,5):box(m,'photo_black',-1.53,y,.31,.22,.015,.21)
 footing(m,'steel_brushed',-1.53,.31,1.26,.07,.06);box(m,'aged_paper',-1.53,.840,.31,.28,.004,.31)
 # narrow negative/film drying lines and independent pinned photographs hung over rear station.
 for y,z,num in [(1.68,-1.61,8),(2.10,-.95,7)]:
  bar(m,'bronze_worn',-w/2-.035,y,z,w/2+.035,y,z,.007,6)
  for i,x in enumerate(np.linspace(-1.57,1.62,num)):
   photo(m,float(x),y-.26,z,.23,.235,i);box(m,'dark_wood',float(x),y-.026,z+.006,.026,.045,.027)
 # narrow shelves and bottles sidewall. Actual shelf support contacts wall and content rests on boards.
 for y in [1.29,1.74,2.16]:
  box(m,'dark_wood',-1.94,y,-.94,.31,.055,1.50)
  for z in [-1.58,-.33]:box(m,'iron_black',-1.95,y-.11,z,.29,.12,.035)
  for i,z in enumerate(np.linspace(-1.48,-.39,7)):bottle(m,-1.86,y+.055,float(z),.16+.035*(i%3),.031,'chemical_green' if i%3==0 else 'glass_brown')
 # Floor cabinet kept outside walkway.
 box(m,'wood_rich',1.55,0,1.30,.77,.66,.65);box(m,'wood_lacquer',1.55,.66,1.30,.84,.045,.71)
 for x in [1.35,1.75]:box(m,'dark_wood',x,.09,.965,.36,.49,.035);footing(m,'bronze_worn',x,.937,.32,.022,.055)
 lamp(m,-.45,-1.10,h,2.13,True);lamp(m,.75,.30,h,2.29,True)
 bar(m,'iron_black',.08,h,-.63,.08,2.09,-.63,.013)
 footing(m,'bronze_worn',.08,-.63,2.045,.035,.05)
 m.sphere('safelight_glass',[.08,1.995,-.63],[.064,.072,.064],np.random.default_rng(31),n=16,rows=9,rough=.00)

 return m

def shadowroom():
 m=Mesh();w,d,h=4.8,4.65,2.90;room(m,w,d,h,'floor_wood','ivory_limewash','ivory_limewash',.05)
 # Low rear stage, screen integrated into room with side posts and hanging curtains.
 stageZ=-1.64;box(m,'dark_wood',0,0,stageZ,3.95,.22,1.08);box(m,'wood_lacquer',0,.22,stageZ,4.05,.055,1.14)
 for x in [-1.83,1.83]:box(m,'wood_lacquer',x,.27,-1.30,.18,2.31,.20);box(m,'bronze_worn',x,.28,-1.30,.25,.12,.26);box(m,'bronze_worn',x,2.45,-1.30,.25,.13,.26)
 box(m,'wood_lacquer',0,2.46,-1.30,3.84,.17,.23)
 box(m,'dark_wood',0,2.61,-1.30,3.98,.045,.27)
 for x in np.linspace(-1.55,1.55,13):footing(m,'bronze_worn',float(x),-1.176,2.485,.023,.095)
 # Deliberate warm screen not a glowing light plane; fabric stretched inside outer carved frame.
 box(m,'dark_wood',0,.62,-1.35,2.84,.10,.18);box(m,'dark_wood',0,2.27,-1.35,2.84,.10,.18)
 for x in [-1.40,1.40]:box(m,'dark_wood',x,.62,-1.35,.10,1.75,.18)
 box(m,'aged_paper',0,.72,-1.31,2.70,1.53,.035)
 # Side curtains made of dense cloth fold strips with actual relief.
 for sign in [-1,1]:
  for i in range(17):
   x=sign*(1.43+i*.035);zz=-1.23+.035*math.sin(i*1.9)
   box(m,'curtain_rust',x,.30,zz,.039,2.13,.033)
  box(m,'wood_lacquer',sign*1.75,2.39,-1.23,.70,.095,.145)
  bar(m,'bronze_worn',sign*1.38,2.39,-1.21,sign*2.04,2.39,-1.21,.016)
  bar(m,'curtain_ochre',sign*1.43,1.37,-1.19,sign*2.01,1.42,-1.17,.014)
 # Hand-cut bird silhouettes, carved from colored paper and mounted to slender shadow rods.
 def bird(x,y,flip):
  def thick(poly,ma='photo_black'):
   q=np.array([[x+flip*a,y+b]for a,b in poly],float)
   # polygon ear clipping for a genuine closed cut paper boundary, robust for concave silhouettes.
   area=np.sum(q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1));q=q if area>0 else q[::-1];live=list(range(len(q)));tris=[]
   def cross(a,b,c):return np.cross(b-a,c-a)
   def inside(p,a,b,c):return min(cross(a,b,p),cross(b,c,p),cross(c,a,p))>=-1e-9
   while len(live)>3:
    ok=False
    for k,i in enumerate(live):
     j=live[k-1];l=live[(k+1)%len(live)];a,b,c=q[j],q[i],q[l]
     if cross(a,b,c)<=1e-9 or any(inside(q[t],a,b,c)for t in live if t not in [j,i,l]):continue
     tris.append((j,i,l));live.pop(k);ok=True;break
    assert ok,poly
   tris.append(tuple(live));A=np.c_[q,np.full(len(q),-1.278)];B=np.c_[q,np.full(len(q),-1.266)]
   for i,j,k in tris:m.tri(ma,A[i],A[j],A[k],[0,0,-1]);m.tri(ma,B[i],B[j],B[k],[0,0,1])
   for i in range(len(q)):
    j=(i+1)%len(q);v=q[j]-q[i];m.quad(ma,A[i],A[j],B[j],B[i],[v[1],-v[0],0])
  thick([(-.27,-.02),(-.18,.03),(-.03,.06),(.105,.08),(.17,.14),(.23,.12),(.27,.09),(.34,.065),(.26,.04),(.22,.01),(.12,-.06),(-.04,-.08),(-.18,-.04),(-.31,-.10),(-.25,-.035)])
  thick([(-.13,.02),(-.25,.16),(-.42,.28),(-.36,.16),(-.44,.19),(-.34,.10),(-.42,.10),(-.28,.04),(-.32,.01),(-.18,-.025),(-.06,-.035),(.015,.02)])
  thick([(-.04,.055),(.06,.19),(.27,.31),(.20,.17),(.29,.19),(.18,.10),(.23,.11),(.13,.04),(.09,-.015)])
  thick([(-.22,-.02),(-.39,-.08),(-.48,-.12),(-.40,-.045),(-.49,-.01),(-.35,.012),(-.24,.02)])
  bar(m,'dark_wood',x,y-.075,-1.260,x-.10*flip,.69,-1.260,.009)
 bird(-.55,1.58,1);bird(.51,1.78,-1)
 # Artisan carved low stools and benches; central aisle kept clear.
 for x in [-.78,.77]:
  for z in [-.04,.82,1.55]:bench(m,x,z,.53,.47,.40)
 for x in [-2.08,2.08]:
  bench(m,x,.68,.42,2.1,.45)
  for z in [-.19,.49,1.15]:box(m,'wood_lacquer',x,.46,z,.39,.12,.58)
 # Story and instrument rack along right rear, woven baskets and storage shelf.
 for s in [-1,1]:
  x=2.25*s
  for yy in [1.42,2.05]:
   box(m,'wood_rich',x,yy,-.62,.38,.055,1.12)
   for z in [-1.09,-.16]:box(m,'dark_wood',x,yy-.12,z,.35,.12,.045)
   for i,z in enumerate(np.linspace(-1.04,-.18,5)):
    z=float(z)
    if i%3==0:
     box(m,'woven_basket',x,yy+.055,z,.30,.17,.15);box(m,'wood_rich',x,yy+.225,z,.31,.028,.16)
    elif i%3==1:footing(m,'curtain_jade',x,z,yy+.055,.063,.20)
    else:
     for k in range(3):bar(m,'aged_paper',x-.11,yy+.092+k*.035,z,x+.11,yy+.092+k*.035,z,.025,10)
 # side hung fabric and geometric paper wall art, softly worn tile-like screen.
 for i,x in enumerate([-1.80,-1.16,1.10,1.78]):
  box(m,'wood_rich',x,1.15,2.25,.36,.53,.045);box(m,'aged_paper',x,1.18,2.221,.30,.45,.008)
  box(m,'paper_blue' if i%2 else 'curtain_ochre',x,1.22,2.209,.16,.22,.008)
 # ceiling lanterns over rear stage and audience; actual mounts.
 for x,z,y in [(-1.15,-.70,2.14),(1.15,-.70,2.14),(0,1.05,2.28)]:
  bar(m,'bronze_worn',x,h,z,x,y+.31,z,.014)
  footing(m,'stage_lantern',x,z,y,.145,.31)
  footing(m,'wood_lacquer',x,z,y-.025,.15,.032);footing(m,'wood_lacquer',x,z,y+.29,.15,.032)
  for t in range(12):
   a=t*math.pi/6;bar(m,'bronze_worn',x+math.cos(a)*.149,y,z+math.sin(a)*.149,x+math.cos(a)*.149,y+.31,z+math.sin(a)*.149,.006)
 return m

models=[darkroom().export('complete-red-safelight-photographic-workroom'),shadowroom().export('complete-domestic-shadow-puppet-theatre-room')]
(D/'manifest.json').write_text(json.dumps({'scope':'Independent local complete indoor architecture and fixed furniture, no original scene geometry or fitted placement. Two genuinely distinct complete models.','distinctDesignFamilies':len(models),'triangles':sum(x['triangles']for x in models),'bytes':sum(x['bytes']for x in models),'models':models},indent=2)+'\n')
(D/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
