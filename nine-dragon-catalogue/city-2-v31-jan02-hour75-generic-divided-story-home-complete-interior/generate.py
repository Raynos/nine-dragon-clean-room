"""Independent complete lived-in divided-room interior, local metres only."""
import math,json,numpy as np
from generic_mesh import Model,OUT,MAT,export,unit
from geometry import B,loop,rod,lathe,curved_tube,sphere
MAT.update({
'aged-celadon-limewash':((1,1,1),.90,0,'celadon-lime-old'),
'aged-celadon-limewash-damp':((.83,.86,.81),.93,0,'celadon-lime-old'),
'dark-lacquer-timber':((.20,.10,.063),.85,0,'long-timber-v2'),
'worn-old-floor-a':((.27,.17,.094),.90,0,'long-timber-v2'),
'worn-old-floor-b':((.235,.145,.075),.89,0,'long-timber-v2'),
'worn-old-floor-c':((.32,.215,.125),.90,0,'long-timber-v2'),
'dark-floor-gaps':((.09,.065,.043),.92,0,'wood'),
'old-dark-ceiling':((.17,.114,.073),.92,0,'long-timber-v2'),
'old-paint-division':((.025,.021,.019),.91,0,'wood'),
'luminous-thin-underfloor-blue':((.11,.29,.49),.85,0,'canvas'),
'warm-timber-furniture':((.27,.136,.061),.76,0,'long-timber-v2'),
'old-wardrobe-panel':((.24,.111,.052),.84,0,'long-timber-v2'),
'old-wardrobe-edge':((.19,.101,.053),.83,0,'long-timber-v2'),
'old-cane-wicker':((.36,.237,.108),.91,0,'reed-mat'),
'old-brushed-iron':((.23,.25,.22),.77,.76,'metal'),
'old-stove-dark-iron':((.051,.06,.055),.86,.62,'oxidized-cast-wheel'),
'old-tin-lamp':((.36,.37,.32),.72,.62,'oxidized-plate'),
'old-brass-fitting':((.42,.29,.11),.72,.68,'metal'),
'old-white-enamel':((.68,.66,.52),.53,.06,'ceramic'),
'old-warm-sheet':((.49,.45,.36),.94,0,'old-woven-cloth'),
'old-pillow-cotton':((.65,.61,.51),.92,0,'old-woven-cloth'),
'old-red-blanket':((.30,.087,.069),.92,0,'old-woven-cloth'),
'old-red-runner':((.25,.058,.047),.95,0,'reed-mat'),
'old-worn-runner-border':((.40,.28,.125),.90,0,'reed-mat'),
'old-warm-beige-curtain':((.50,.40,.28),.96,0,'old-woven-cloth'),
'old-green-cloth-tie':((.14,.22,.15),.93,0,'old-woven-cloth'),
'old-mirror-reflective':((.42,.47,.45),.28,.72,'glass'),
'luminous-amber-bulb':((.91,.51,.16),.65,0,'canvas'),
'old-extinguished-bulb':((.22,.23,.20),.77,0,'glass'),
'old-cloth-mattress':((.47,.40,.28),.93,0,'old-woven-cloth'),
'old-red-coated-metal':((.26,.053,.035),.74,.28,'coach-paint-v2'),
'old-black-kettle':((.18,.19,.17),.65,.70,'oxidized-cast-wheel'),
'old-green-tin':((.16,.25,.17),.73,.4,'coach-paint-v2'),
})

def boxr(m,role,x0,x1,y0,y1,z0,z1,mat,b=0):B(m,role,((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(x1-x0,y1-y0,z1-z0),mat,b)
def slab_cloth(m,role,x0,x1,z0,z1,y,h,mat,phase=0):
 # Continuous folded cloth surface and closed thickness; irregular curved folds in three dimensions.
 xs=np.linspace(x0,x1,17);zs=np.linspace(z0,z1,13);rings=[]
 def top(x,z):
  u=(x-x0)/(x1-x0);v=(z-z0)/(z1-z0);return y+.014*math.sin(u*math.tau*2.4+math.sin(v*5)+phase)*(.2+.8*math.sin(v*math.pi))+.012*math.cos(v*math.tau*2+2*u+phase)-.043*(abs(u-.5)*2)**6
 for x in xs:rings.append([(x,top(x,z),z)for z in zs]+[(x,top(x,z)-h,z)for z in zs[::-1]])
 loop(m,role,rings,mat)
def pillow(m,x,y,z):
 # Soft rectangular pillow with rounded closed contour, asymmetric fabric ridge.
 rings=[]
 for i in range(11):
  u=i/10;xx=x+(u-.5)*.39;sc=.35+.65*math.sin(math.pi*u)**.55;r=[]
  for k in range(20):
   a=k*math.tau/20;r.append([xx,y+.065*sc*math.sin(a)*(1+.06*math.sin(u*11)),z+.29*sc*math.cos(a)])
  rings.append(r)
 loop(m,'rounded cotton pillow with pressed fabric ridge',rings,'old-pillow-cotton')
def chair(m,x,z,deg):
 a=math.radians(deg);c=math.cos(a);s=math.sin(a);W='warm-timber-furniture';K='old-cane-wicker'
 def p(dx,y,dz):return(x+dx*c-dz*s,y,z+dx*s+dz*c)
 for sx in [-1,1]:
  for sz in [-1,1]:rod(m,'chair turned splayed cane legs',p(sx*.22,.035,sz*.20),p(sx*.18,.47,sz*.16),.026,W,10)
 B(m,'cane chair rounded rim seat',p(0,.47,0),(.43,.064,.43),W,.06,a)
 B(m,'cane chair weathered inset wicker seat',p(0,.507,0),(.365,.014,.365),K,.045,a)
 for e in [-1,1]:
  curved_tube(m,'chair curved continuous back rail',[p(e*.19,.47,.17),p(e*.19,.72,.21),p(e*.17,.89,.23)],.028,W,10)
  rod(m,'chair side diagonal stretcher',p(e*.19,.15,-.16),p(e*.19,.21,.16),.018,W,8)
 curved_tube(m,'chair curved crest rail',[p(-.17,.89,.23),p(0,.923,.255),p(.17,.89,.23)],.026,W,12)
 for k in range(9):
  q=(k-4)*.035;rod(m,'individual chair back cane reed',p(q,.54,.185),p(q,.88+.02*math.cos(k*.5),.231),.011,K,6)
 for k in range(4):
  y=.58+k*.074;rod(m,'chair horizontal braided back cane',p(-.166,y,.192+(y-.54)*.13),p(.166,y,.192+(y-.54)*.13),.011,K,6)
def cup(m,c,mat='old-white-enamel',r=.036):
 lathe(m,'open ceramic teacup vessel wall',c,[(0,r*.72),(0,r*.91),(.012,r),(.071,r*1.14),(.075,r*1.12),(.075,r*.96),(.018,r*.74),(.013,r*.69)],mat,18,'y',0,True)
 lathe(m,'ceramic cup closed small bottom',c,[(.004,r*.72),(.015,r*.72)],mat,18)
def kettle(m,x,y,z):
 M='old-black-kettle';lathe(m,'closed aged rounded kettle body',(x,y,z),[(0,.07),(.018,.105),(.075,.116),(.142,.104),(.16,.075),(.17,.062)],M,24)
 lathe(m,'closed kettle lid and button',(x,y,z),[(.173,.078),(.18,.077),(.192,.055),(.193,.022),(.215,.021)],M,20)
 curved_tube(m,'curved hollow-look kettle spout',[(x+.08,y+.075,z),(x+.154,y+.12,z),(x+.208,y+.187,z)],.014,M,12)
 curved_tube(m,'kettle rounded wooden carrying handle',[(x-.083,y+.14,z),(x-.062,y+.28,z),(x+.058,y+.28,z),(x+.081,y+.16,z)],.018,'dark-lacquer-timber',10)
def lamp(m,x,z,low,lit):
 rod(m,'thin hanging lamp cord',(x,2.99,z),(x,low+.16,z),.009,'old-stove-dark-iron',8)
 lathe(m,'spun open tin lamp shade',(x,low,z),[(.08,.15),(.06,.158),(.055,.147),(.119,.083),(.16,.071),(.167,.067),(.157,.058),(.095,.078)],'old-tin-lamp',32,'y',0,True)
 sphere(m,'round lamp bulb physical housing',(x,low+.03,z),.045,.065,.045,'luminous-amber-bulb' if lit else 'old-extinguished-bulb',12)

def room():
 m=Model('complete-painted-division-timber-home-interior-with-upright-and-made-bed');rng=np.random.default_rng(304)
 X0=-2.;X1=4.16;Z0=-3.15;Z1=3.15;Y=3.;Pl='aged-celadon-limewash';Pd='aged-celadon-limewash-damp';W='dark-lacquer-timber'
 # Interior-only enclosure, no upper floors or external house envelope. Exact floor/clear door and window apertures.
 boxr(m,'closed party wall with old limewashed inner surface',-2,-1.90,0,3,Z0+.16,Z1-.16,Pl)
 boxr(m,'closed east interior plaster wall',X1-.16,X1,0,3,Z0+.16,Z1-.16,Pl)
 boxr(m,'closed south interior plaster wall',X0,X1,0,3,Z1-.16,Z1,Pd)
 for xa,xb,lo,hi in [(X0,-1.325,0,3),(-1.325,-.075,2.3,3),(-.075,1.3,0,3),(1.3,2.9,0,.95),(1.3,2.9,2.15,3),(2.9,X1,0,3)]:
  boxr(m,'closed north interior plaster wall field',xa,xb,lo,hi,Z0,Z0+.16,Pl)
 # Floor base and individually offset plank end joints, real narrow closed underboard gaps.
 boxr(m,'closed timber floor bearing underlay',-1.9,4.0,-.15,-.016,-2.99,2.99,'dark-floor-gaps')
 for row in range(29):
  z0=-2.99+row*.2062;z1=min(z0+.199,2.99);x=-1.89
  while x<3.991:
   last=min(3.99,x+float(rng.uniform(1.03,2.18)));mid=(x+last)/2;mat=['worn-old-floor-a','worn-old-floor-b','worn-old-floor-c'][int(rng.choice(3,p=[.51,.31,.18]))]
   if last-x>.03:boxr(m,'individual laid timber floorboard',x,last,-.014,.030,z0,z1,mat,.003)
   x=last+.009
 # Deliberate sparse perpendicular coloured hairline luminous inserts, no uninterrupted path.
 for row in range(2,28,2):
  z=-2.99+row*.2062+.201
  for k in range(2):
   x=-1.6+(k*2.5)+(row*7%7)*.03;length=.53+(row%4)*.13;boxr(m,'thin underfloor coloured light seam insert',x,x+length,-.011,.008,z,z+.005,'luminous-thin-underfloor-blue')
 # Exactly open door/window clear interior, frame sits outside each opening.
 for center,w,low,high in [(-.7,1.25,0,2.3),(2.1,1.6,.95,2.15)]:
  for e in [-1,1]:B(m,'dark aged timber opening jamb',(center+e*(w/2+.039),(high+low)/2,-3.05),(.07,high-low,.218),W,.008)
  B(m,'dark aged timber lintel',(center,high+.039,-3.047),(w,.07,.225),W,.006)
  if low>0:B(m,'deep timber window sill',(center,low-.039,-3.033),(w+.13,.07,.30),W,.006)
 # Base shoes and overhead closed internal ceiling, thick rafters exposed below.
 for x in [-1.875,3.975]:B(m,'aged dark skirting',(x,.09,0),(.05,.12,5.94),W,.003)
 B(m,'rear wall low dark skirting',(1.05,.091,2.97),(5.88,.12,.048),W,.002)
 for a,b in [(-1.9,-1.325),(-.075,4)]:B(m,'front wall skirting avoiding doorway',((a+b)/2,.09,-2.97),(b-a,.12,.044),W,.003)
 boxr(m,'closed dark timber interior ceiling panel',X0,X1,3,3.125,Z0,Z1,'old-dark-ceiling')
 for x in [-.98,1.89]:B(m,'old dark overhead structural rafter',(x,2.92,0),(.12,.16,5.96),W,.006)
 # Painted division and the static folded runner, drawn above floor only.
 boxr(m,'painted worn black division line',-1.89,3.99,.031,.035,1.625,1.675,'old-paint-division')
 def rugTop(x,z):
  u=(x+1.325)/1.15;v=(z+.12)/2.27;return .051+.0032*math.sin(u*math.tau*2.4+math.sin(v*5)+2)*(.3+.7*math.sin(v*math.pi))+.0027*math.cos(v*math.tau*2+2*u+2)
 def rugStrip(xa,xb,material,height,role):
  rings=[]
  for xx in np.linspace(xa,xb,17 if xb-xa>.1 else 2):
   top=[(xx,rugTop(xx,z)+height,z)for z in np.linspace(-.12,2.15,13)];rings.append(top+[(x,y-.015,z)for x,y,z in top[::-1]])
  loop(m,role,rings,material)
 rugStrip(-1.325,-.175,'old-red-runner',0,'continuous supported woven runner folded surface')
 for x in [-1.276,-.224]:rugStrip(x-.015,x+.015,'old-worn-runner-border',.002,'runner woven pale border follows fabric folds')
 B(m,'shared family hardwood table top',(1.76,.7375,-.55),(1.,.045,.84),'warm-timber-furniture',.022)
 for dx in [-.44,.44]:
  for dz in [-.36,.36]:B(m,'shared table squared hardwood tapered leg',(1.76+dx,.371,-.55+dz),(.057,.682,.057),W,.006)
 for dx in [-.439,.439]:B(m,'table apron support rail',(1.76+dx,.651,-.55),(.048,.12,.72),W,.006)
 for x,z,deg in [(1.02,-.62,80),(2.5,-.5,275),(1.8,.2,185),(2.45,.42,-34)]:chair(m,x,z,deg)
 for x,z in [(1.55,-.5),(1.65,-.62),(1.53,-.70)]:cup(m,(x,.7605,z))
 lathe(m,'small dark teapot',(1.94,.76,-.51),[(0,.05),(.018,.088),(.085,.093),(.14,.047),(.146,.04)],'old-white-enamel',20)
 # Kitchen working board and small stove/cooker, exact left front area.
 B(m,'kitchen narrow hardwood worktop',(-1.6,.755,-2.2),(.56,.05,1.5),'warm-timber-furniture',.012)
 for z in [-2.9,-1.5]:B(m,'kitchen board support end panel',(-1.60,.379,z),(.49,.698,.071),W,.005)
 B(m,'kitchen lower shelf',(-1.60,.354,-2.2),(.53,.032,1.35),W,.005)
 B(m,'small gas stove enamel housing',(-1.55,.840,-2.35),(.41,.12,.51),'old-red-coated-metal',.025)
 for z in [-2.46,-2.24]:
  lathe(m,'gas stove concentric burner ring',(-1.55,.906,z),[(0,.064),(0,.082),(.021,.082),(.021,.064)],'old-stove-dark-iron',18,'y',0,True)
  for k in range(4):
   a=k*math.tau/4;rod(m,'gas stove cast pot support',( -1.55+.07*math.cos(a),.925,z+.07*math.sin(a)),(-1.55+.105*math.cos(a),.925,z+.105*math.sin(a)),.013,'old-stove-dark-iron',6)
 lathe(m,'rounded rice cooker enamel pot',(-1.6,.78,-1.75),[(0,.095),(.018,.117),(.15,.113),(.19,.091)],'old-white-enamel',24)
 lathe(m,'rice cooker domed lid',(-1.6,.78,-1.75),[(.195,.116),(.216,.083),(.224,.025)],'old-tin-lamp',24)
 B(m,'wall kitchen shelf slab',(-1.76,1.60,-2.35),(.25,.044,1.04),'warm-timber-furniture',.006)
 for z in [-2.78,-1.92]:m.beam('angled wall shelf support',(-1.89,1.42,z),(-1.67,1.58,z),.032,.035,W)
 for i,z in enumerate([-2.69,-2.45,-2.21,-1.99]):lathe(m,'kitchen enamel storage and tea tin',(-1.75,1.623,z),[(0,.063),(.008,.067),(.19+i*.018,.065),(.2+i*.018,.055)],['old-green-tin','old-white-enamel','old-red-coated-metal','old-white-enamel'][i],20)
 # Horizontal bed with true separate frame, curved rails, soft mattress and draped cover.
 x=2.98;z=-2.42;M='old-brushed-iron'
 for e in [-1,1]:
  curved_tube(m,'rounded tubular made bed end frame',[(x+e*.98,.033,z-.50),(x+e*.98,.74,z-.50),(x+e*.98,.86,z-.43),(x+e*.98,.86,z+.43),(x+e*.98,.74,z+.50),(x+e*.98,.033,z+.50)],.021,M,10)
  rod(m,'bed intermediate end frame rail',(x+e*.98,.61,z-.48),(x+e*.98,.61,z+.48),.015,M,8)
  for k in range(7):q=(k-3)*.125;rod(m,'bed end frame thin vertical rail',(x+e*.98,.32,z+q),(x+e*.98,.82,z+q),.011,M,8)
 B(m,'bed closed wooden sprung mattress support',(x,.279,z),(1.96,.041,.98),W,.014)
 B(m,'made bed soft cotton covered mattress',(x,.38,z),(1.91,.16,.974),'old-cloth-mattress',.08)
 slab_cloth(m,'draped old red cover with shallow soft folds',x-.57,x+.96,z-.48,z+.48,.503,.027,'old-red-blanket',1.6)
 pillow(m,x-.77,.506,z)
 # His upright narrow stowed bed, ties and exposed feet, not a second chair or repeated mattress count.
 B(m,'upright bed vertical timber frame',(-1.85,.99,2.45),(.065,1.92,.88),W,.017)
 B(m,'upright bed aged sheet padded mattress',(-1.73,1.005,2.45),(.18,1.84,.84),'old-warm-sheet',.052)
 for y in [.50,1.35]:B(m,'tight tied darker fabric band across upright bed',(-1.621,y,2.45),(.025,.042,.86),'old-green-cloth-tie',.001)
 for z in [2.07,2.83]:
  for y in [.15,1.82]:B(m,'upright stowed bed projecting feet',(-1.67,y,z),(.36,.048,.055),W,.004)
 # Tall wardrobe, separate drawer lips and handles, bedside chest, alarm clock.
 B(m,'wardrobe closed aged timber cabinet',(3.68,.825,.55),(.58,1.65,1.12),'old-wardrobe-panel',.022)
 for e in [-1,1]:
  zz=.55+e*.268;B(m,'wardrobe recessed framed door panel',(3.381,.83,zz),(.046,1.46,.503),'old-wardrobe-edge',.012);B(m,'wardrobe raised inner panel',(3.347,.835,zz),(.026,1.325,.426),'old-wardrobe-panel',.009)
  for yy in [.58,1.04]:rod(m,'aged wardrobe bronze door hinge',(3.32,yy,zz+e*.22),(3.32,yy+.075,zz+e*.22),.011,'old-brass-fitting',8)
  curved_tube(m,'wardrobe two-peg curved brass pull',[(3.333,.79,.55+e*.072),(3.30,.79,.55+e*.072),(3.30,.91,.55+e*.072),(3.333,.91,.55+e*.072)],.01,'old-brass-fitting',10)
 B(m,'wardrobe molded crown',(3.68,1.648,.55),(.64,.06,1.18),'old-wardrobe-edge',.012)
 B(m,'small bedside chest closed timber carcass',(3.70,.22,-.42),(.44,.44,.54),'old-wardrobe-panel',.014)
 for y in [.13,.30]:
  B(m,'bedside furniture framed drawer',(3.463,y,-.42),(.029,.135,.44),'old-wardrobe-edge',.005);rod(m,'bedside small brass pull',(3.442,y,-.48),(3.442,y,-.36),.012,'old-brass-fitting',8)
 lathe(m,'closed bedside circular alarm clock case',(3.7,.55,-.42),[(-.034,.095),(.034,.095)],'old-tin-lamp',24,'z',math.pi/2)
 lathe(m,'recessed alarm clock pale face',(3.654,.55,-.42),[(0,.079),(.006,.079)],'old-white-enamel',24,'z',-math.pi/2)
 for i in range(12):a=i*math.tau/12;rod(m,'alarm clock subtle raised tick',(3.645,.55+.065*math.cos(a),-.42+.065*math.sin(a)),(3.642,.55+.065*math.cos(a),-.42+.065*math.sin(a)),.0045,'old-stove-dark-iron',5)
 # Thin curtain pulled to sides, leaves the majority of physical window opening open.
 for e in [-1,1]:
  rings=[]
  for k in range(19):
   xx=2.1+e*(.47+k*.019);q=-2.865+.032*math.sin(k*math.tau/5)
   rings.append([(xx,1.12,q),(xx,2.13,q),(xx,2.13,q-.011),(xx,1.12,q-.011)])
  loop(m,'thin hanging folded window curtain panel',rings,'old-warm-beige-curtain')
 rod(m,'dark curtain suspension rod',(1.20,2.24,-2.895),(3.,2.24,-2.895),.019,'old-brushed-iron',12)
 # Plastered party wall mirror with worn timber and physical reflectant inset.
 B(m,'narrow wall mirror dark timber frame',(-1.877,1.47,-.43),(.045,.70,.46),'old-wardrobe-edge',.009)
 B(m,'inset pale worn mirror glass',(-1.849,1.47,-.43),(.012,.62,.38),'old-mirror-reflective',.004)
 lamp(m,1.5,2.3,2.20,True);lamp(m,1.76,-.55,2.03,False)
 B(m,'small amber door lamp housing',(.18,2.17,-2.89),(.12,.246,.13),'luminous-amber-bulb',.022)
 kettle(m,.35,.031,1.65)
 return m

if __name__=='__main__':
 row=export(room());(OUT.parent/'authoring-receipt.json').write_text(json.dumps([row],indent=2)+'\n');print(row['file'],row['triangles'],row['components'],row['bytes'],row['bounds'],flush=True)
