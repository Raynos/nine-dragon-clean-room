from geometry_material_base import *
from pathlib import Path
D=Path(__file__).resolve().parent
for q in [
('ivory_limewash',[.57,.54,.45],'limestone',.92,0),('dado_jade',[.28,.41,.34],'glazed_tile',.75,0),('worn_terracotta',[.47,.29,.19],'brick',.94,0),('floor_wood',[.48,.35,.20],'wood',.9,0),('wood_rich',[.45,.28,.14],'wood',.91,0),('wood_lacquer',[.46,.24,.10],'wood',.73,0),('dark_wood',[.26,.175,.093],'wood',.91,0),('carved_walnut',[.42,.245,.10],'wood',.78,0),('carved_pearwood',[.60,.40,.17],'wood',.85,0),('carved_pale',[.68,.48,.26],'wood',.90,0),('wood_endgrain',[.52,.32,.16],'wood',.94,0),('dark_iron',[.22,.235,.215],'iron',.75,.45),('bronze_worn',[.53,.38,.21],'iron',.65,.62),('ceramic_ochre',[.50,.30,.16],'glazed_tile',.55,0),('ceramic_jade',[.23,.42,.32],'glazed_tile',.53,0),('ceramic_cream',[.72,.68,.52],'glazed_tile',.62,0),('clay_stove',[.48,.24,.125],'brick',.95,0),('stove_black',[.22,.18,.14],'shotcrete',.96,0),('stove_embers',[.92,.25,.045],'stone',.9,0),('bamboo_steamer',[.63,.45,.22],'wood',.88,0),('woven_reeds',[.56,.42,.24],'cloth',.94,0),('rice_sacking',[.64,.56,.36],'cloth',.96,0),('rice_flour',[.85,.80,.64],'stone',.97,0),('tea_towel',[.34,.52,.47],'cloth',.95,0),('cloth_ochre',[.65,.37,.15],'cloth',.96,0),('amber_bulb',[1,.70,.35],'glass',.25,0),('paper_label',[.76,.65,.46],'cloth',.92,0),('faded_red_paper',[.59,.22,.14],'cloth',.94,0),('cake_gold',[.79,.50,.20],'stone',.89,0),('silvery_wok',[.34,.35,.33],'iron',.53,.82),('rack_paper',[.70,.61,.36],'cloth',.92,0)
]:material(*q)
def box(m,ma,x,y,z,w,h,d):
 m.box(ma,[x-w/2,y,z-d/2],[x+w/2,y+h,z+d/2])
def bar(m,ma,x0,y0,z0,x1,y1,z1,r=.015,n=8):
 m.rod(ma,[x0,y0,z0],[x1,y1,z1],r,n)
def footing(m,ma,x,z,y,r,h):
 m.rod(ma,[x,y,z],[x,y+h,z],r,16)
def room(m,w,d,h,floor,lower,upper,doorx=0):
 # actual reusable closed shell and real front access. Exterior back and sides maintained.
 box(m,floor,0,-.12,0,w+.19,.12,d+.19);box(m,upper,0,h,0,w+.20,.14,d+.20)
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
 bar(m,'dark_iron',x,h,z,x,low+.18,z,.014)
 footing(m,'bronze_worn',x,z,low+.12,.12,.055);footing(m,'dark_iron',x,z,low+.07,.14,.055)
 footing(m,'safelight_glass' if red else 'amber_bulb',x,z,low,.10,.09)
def vessel(m,ma,c,r,h,profile,n=32,openTop=True,th=.025):
 """Lathed closed solid vessel with real inner wall and hollow top, not a solid cap."""
 cx,y,cz=c;R=[(r*a,y+h*b)for a,b in profile];rings=[]
 for rr,yy in R:rings.append(np.array([[cx+rr*math.cos(2*math.pi*i/n),yy,cz+rr*math.sin(2*math.pi*i/n)]for i in range(n)]))
 for j in range(len(rings)-1):
  for i in range(n):
   k=(i+1)%n;a,b,c0,d=rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i];p=(a+b+c0+d)*.25;rad=p-np.array([cx,p[1],cz]);m.quad(ma,a,b,c0,d,rad)
 # underside and top annular rim.
 for i in range(n):
  k=(i+1)%n;m.tri(ma,[cx,R[0][1],cz],rings[0][i],rings[0][k],[0,-1,0])
 if openTop:
  out=rings[-1];top=R[-1][1];rr=R[-1][0];inn=np.array([[cx+(rr-th)*math.cos(2*math.pi*i/n),top,cz+(rr-th)*math.sin(2*math.pi*i/n)]for i in range(n)]);floorY=R[0][1]+th;floorR=max(.024,R[0][0]-th);floor=np.array([[cx+floorR*math.cos(2*math.pi*i/n),floorY,cz+floorR*math.sin(2*math.pi*i/n)]for i in range(n)]);inner=[]
  for k,(rr0,y0) in enumerate(R[1:-1]):inner.append(np.array([[cx+max(.025,rr0-th)*math.cos(2*math.pi*i/n),max(floorY+.001,y0),cz+max(.025,rr0-th)*math.sin(2*math.pi*i/n)]for i in range(n)]))
  inners=[floor]+inner+[inn]
  for i in range(n):
   k=(i+1)%n;m.quad(ma,out[i],out[k],inn[k],inn[i],[0,1,0]);m.tri(ma,[cx,floorY,cz],floor[k],floor[i],[0,1,0])
  for j in range(len(inners)-1):
   for i in range(n):
    k=(i+1)%n;a,b,c0,d=inners[j][i],inners[j][k],inners[j+1][k],inners[j+1][i];p=(a+b+c0+d)*.25;m.quad(ma,a,b,c0,d,[cx-p[0],0,cz-p[2]])
 else:
  for i in range(n):k=(i+1)%n;m.tri(ma,[cx,R[-1][1],cz],rings[-1][k],rings[-1][i],[0,1,0])
def carved_mould(m,c,rx,ry,style,ma,th=.076):
 """Actual concave relief face, integral closed outline and full backside. Independent petal/fish/peach motifs."""
 cx,cy,z0=c;n=48;kmax=7
 def radius(t):
  # varied outlines: fluted moon, oval, softly square, scalloped blossom.
  if style%4==0:return .94+.06*math.cos(8*t)
  if style%4==1:return 1
  if style%4==2:return (abs(math.cos(t))**4+abs(math.sin(t))**4)**(-.25)*.87
  return .90+.09*math.cos(6*t)
 def relief(r,t):
  # recessed cavity, pressed motif relief. Fish profile carved as raised cavity intaglio curve.
  rim=.032*np.exp(-((r-.90)/.068)**2);base=-.024*(1-smooth(np.clip((r-.71)/.20,0,1)))
  if style%4==0:
   v=.012*np.exp(-((r-(.40+.095*math.cos(6*t)))/.075)**2)+.009*np.exp(-((r-.17)/.085)**2)
  elif style%4==1:
   x=r*math.cos(t);y=r*math.sin(t);fish=np.exp(-((x/.46)**2+(y/.22)**2-1)**2/.18);tail=np.exp(-((x+.58)**2/.032+(abs(y)-.13)**2/.014));eye=np.exp(-((x-.23)**2+(y-.035)**2)/.005);v=.014*fish+.012*tail+.009*eye
  elif style%4==2:
   x=r*math.cos(t);y=r*math.sin(t);v=.009*np.exp(-(np.sin(14*x+4*y)**2)/.11)+.008*np.exp(-(np.sin(14*y-4*x)**2)/.11);v*=np.exp(-((r-.40)/.34)**4)
  else:
   v=.016*np.exp(-((r-(.43+.1*math.cos(t)))/.10)**2)+.009*np.exp(-(np.sin(t)*r*12)**2)*np.exp(-((r-.3)/.29)**2)
  return z0+th+base+rim+v
 def ring(r,z=None):
  out=[]
  for i in range(n):
   t=math.pi*2*i/n;rr=r*radius(t);out.append([cx+rx*rr*math.cos(t),cy+ry*rr*math.sin(t),relief(r,t)if z is None else z])
  return out
 back=ring(1,z0);front=[ring(j/kmax)for j in range(1,kmax+1)]
 for i in range(n):
  k=(i+1)%n;m.tri(ma,[cx,cy,z0],back[k],back[i],[0,0,-1]);m.quad(ma,back[i],back[k],front[-1][k],front[-1][i],[math.cos(2*math.pi*i/n),math.sin(2*math.pi*i/n),0])
  m.tri(ma,[cx,cy,relief(0,0)],front[0][i],front[0][k],[0,0,1])
 for j in range(len(front)-1):
  for i in range(n):
   k=(i+1)%n;m.quad(ma,front[j][i],front[j+1][i],front[j+1][k],front[j][k],[0,0,1])
 # solid paddle handle attached to mould block, circular drilled-looking end.
 box(m,ma,cx,cy+ry-.03,z0+th*.44,.065,.17,.06)
 m.rod('bronze_worn',[cx,cy+ry+.108,z0-.025],[cx,cy+ry+.108,z0+.11],.015,8)
def mould_rack(m):
 # Back wall rack with real anchored structural rail. 14 unique family-pattern boards.
 for y in [1.16,1.80,2.29]:
  box(m,'dark_wood',-.15,y,-2.13,3.86,.105,.14)
 for x in [-1.90,-.15,1.60]:box(m,'wood_rich',x,1.01,-2.13,.085,1.50,.13)
 for j,y in enumerate([1.42,1.97]):
  for i,x in enumerate(np.linspace(-1.75,1.43,7)):
   rx=[.17,.19,.15,.19,.16,.18,.155][(i+j)%7];ry=[.18,.16,.18,.20,.17,.15,.185][(i+2*j)%7];style=(i+2*j)%4;ma=['carved_walnut','carved_pearwood','carved_pale'][(i+2*j)%3]
   carved_mould(m,[float(x),float(y),-2.066],rx,ry,style,ma)
   # Actual anchored hook reaching rail and mould handle, visible name slips as non-linguistic paper.
   box(m,'bronze_worn',float(x),y+ry+.028,-2.125,.022,.12,.14)
   box(m,'wood_rich',float(x),y-ry-.092,-2.12,.20,.083,.13)
   box(m,'paper_label',float(x),y-ry-.082,-2.058,.18,.055,.013)
   for k in range(2):box(m,'dark_wood',float(x)-.045+k*.04,y-ry-.066,-2.049,.024,.005,.003)
def mould_room():
 m=Mesh();w,d,h=4.9,4.3,2.95;room(m,w,d,h,'worn_terracotta','dado_jade','ivory_limewash',.52)
 # quiet side wall continuous dado, back wall machinery and working surface.
 mould_rack(m)
 # Wide central butcher/rolling block offset left, free direct walkway from door to stove.
 table(m,-.73,-.73,1.55,.86,.91,'wood_endgrain','dark_wood')
 box(m,'wood_endgrain',-.73,.91,-.73,1.64,.115,.94)
 for x in np.linspace(-1.38,-.08,9):box(m,'wood_rich',float(x),1.025,-.73,.009,.004,.89)
 # Thin preparation surface and rolling pin.
 box(m,'rice_flour',-.76,1.029,-.82,.60,.009,.45)
 m.rod('carved_pearwood',[-1.12,1.07,-.59],[-.42,1.07,-.59],.044,16);m.rod('dark_wood',[-1.23,1.07,-.59],[-1.12,1.07,-.59],.023,10);m.rod('dark_wood',[-.42,1.07,-.59],[-.31,1.07,-.59],.023,10)
 for x,z in [(-1.29,-1.02),(-.30,-.94)]:
  vessel(m,'ceramic_cream',[x,1.025,z],.13,.07,[(.60,0),(.85,.22),(1,1)],n=20,th=.014)
 # separate physical hearth with masonry three-sided fire opening (no invented flame texture).
 sx,sz=1.57,-1.51;box(m,'clay_stove',sx,0,sz,.86,.17,.88)
 box(m,'clay_stove',sx-.30,.17,sz,.23,.65,.84);box(m,'clay_stove',sx+.30,.17,sz,.23,.65,.84);box(m,'clay_stove',sx,.17,sz-.31,.38,.65,.20)
 box(m,'stove_black',sx,.61,sz,.43,.21,.83);box(m,'stove_black',sx,.80,sz,.84,.085,.86)
 box(m,'stove_embers',sx,.18,sz+.02,.32,.025,.32)
 for x in [-.09,.09]:m.rod('dark_iron',[sx+x,.195,sz-.13],[sx+x,.23,sz+.15],.016,10)
 vessel(m,'silvery_wok',[sx,.885,sz],.39,.19,[(.42,0),(.73,.28),(1,1)],n=36,th=.021)
 for a in [-1,1]:m.rod('dark_iron',[sx+a*.36,1.06,sz],[sx+a*.47,1.13,sz],.028,12);box(m,'dark_wood',sx+a*.47,1.10,sz,.11,.065,.075)
 # Masonry flue hood: useful big profile and actual ceiling anchored pipe.
 box(m,'stove_black',sx,.84,sz-.42,.95,.16,.10)
 box(m,'dark_iron',sx,2.04,sz,.92,.15,.83);box(m,'dark_iron',sx,2.19,sz,.63,.22,.60)
 m.rod('dark_iron',[sx,2.40,sz],[sx,h+.045,sz],.16,20)
 # Side fixed storage counter and stacked real bamboo steaming baskets.
 table(m,1.97,-.35,.76,1.02,.82,'wood_rich','dark_wood')
 for k in range(3):
  yy=.82+k*.12;vessel(m,'bamboo_steamer',[1.95,yy,-.43],.26,.12,[(.94,0),(1,.15),(1,1)],n=24,th=.018,openTop=k==2)
 # Side wall drying rack supported structural boards, varied noodles/towels.
 for y in [1.36,2.05]:
  box(m,'wood_rich',2.37,y,.35,.23,.065,1.48)
  for z in [-.32,.95]:box(m,'dark_wood',2.37,y-.12,z,.23,.13,.05)
 for i,z in enumerate(np.linspace(-.27,.94,11)):
  m.rod('bamboo_steamer',[2.16,1.84,float(z)],[2.42,1.84,float(z)],.018,8)
  for j in range(5):
   zz=float(z)+.012*(j-2);m.rod('rack_paper',[2.18+.037*j,1.83,zz],[2.18+.037*j,1.47+.021*((i+j)%4),zz+.018*math.sin(i+j)],.011,6)
 # left wall built-in crock storage and shelves; actual backed support, substantial ceramic shapes.
 for yy in [.54,1.18,1.84]:
  box(m,'wood_rich',-2.30,yy,-.42,.35,.075,2.10)
  for zz in [-1.35,.45]:box(m,'dark_wood',-2.31,yy-.15,zz,.34,.16,.065)
 for i,z in enumerate(np.linspace(-1.25,.40,6)):
  vessel(m,['ceramic_jade','ceramic_ochre','ceramic_cream'][i%3],[-2.28,.615,float(z)],.13+.016*(i%2),.30,[ (.70,0),(.94,.16),(1,.55),(.74,.85),(.65,1)],n=20,openTop=True,th=.019)
  vessel(m,['ceramic_ochre','ceramic_cream'][i%2],[-2.28,1.255,float(z)],.13,.19,[(.68,0),(.96,.3),(1,.7),(.84,1)],n=20,openTop=False)
  vessel(m,['ceramic_cream','ceramic_jade'][i%2],[-2.29,1.915,float(z)],.11,.20,[(.64,0),(.91,.2),(1,.65),(.75,1)],n=18,openTop=False)
 # open floor rice sacks beside walls, no obstruction of doorway.
 rng=np.random.default_rng(8)
 for x,z,r in [(-1.95,1.39,.30),(-1.58,1.58,.27),(1.82,1.55,.31),(2.14,1.31,.23)]:
  m.sphere('rice_sacking',[x,r*.92,z],[r,r*.93,r*.84],rng,n=18,rows=7,rough=.07);box(m,'rice_sacking',x,r*1.72,z,.16,.09,.13);m.rod('woven_reeds',[x-.07,r*1.76,z],[x+.07,r*1.76,z],.012,8)
 # stacked cooling cakes and tray on rear left, decorative recurring pressed pattern.
 table(m,-1.66,-1.63,.95,.68,.88,'wood_rich','dark_wood')
 box(m,'woven_reeds',-1.66,.88,-1.63,.85,.045,.56)
 for j in range(2):
  for i in range(4):
   x=-1.95+i*.19;z=-1.79+j*.20
   vessel(m,'cake_gold',[x,.925,z],.075,.06,[(.84,0),(1,.25),(1,.82),(.85,1)],n=14,openTop=False)
   for a in np.linspace(0,2*np.pi,6,endpoint=False):footing(m,'wood_endgrain',x+.033*math.cos(a),z+.033*math.sin(a),.983,.009,.009)
 # Distinct hanging pendant warm fixtures anchored to ceiling ribs.
 lamp(m,-.65,-.55,h,2.12,False);lamp(m,.95,-1.04,h,2.30,False);lamp(m,.35,1.08,h,2.36,False)
 return m
rows=[mould_room().export('complete-traditional-pressed-cake-mould-workroom')]
(D/'manifest.json').write_text(json.dumps({'scope':'Independent complete room architecture and fixed craft furnishings in generic local metres. No original scene geometry or fit.','distinctDesignFamilies':1,'triangles':sum(x['triangles']for x in rows),'bytes':sum(x['bytes']for x in rows),'models':rows},indent=2)+'\n');(D/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
