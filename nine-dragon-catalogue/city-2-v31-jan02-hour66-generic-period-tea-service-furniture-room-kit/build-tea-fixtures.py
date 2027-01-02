"""Independently authored traditional station-tea furnishings.
Generic asset-local dimensions/metres. No game source geometry, role IDs,
room positions, photos, placement transforms or source textures.
"""
from fixture_common import Mesh,mat,Mats
from pathlib import Path
from PIL import Image
import numpy as np,math,json,io
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
for n,b,k,r,m in [
 ('teak_heartwood',(.33,.19,.095),'wood',.55,0),('teak_rubbed_edges',(.49,.29,.13),'wood',.48,0),
 ('aged_dark_teak',(.22,.115,.058),'wood',.60,0),('satin_wood_panel',(.38,.21,.10),'wood',.50,0),
 ('dark_iron_lacquer',(.155,.17,.152),'metal',.54,.32),('burnished_iron',(.29,.30,.265),'metal',.48,.46),
 ('aged_polished_brass',(.67,.49,.23),'metal',.38,.65),('brass_dark_patina',(.36,.27,.13),'metal',.54,.62),
 ('brass_edge',(.77,.57,.27),'metal',.29,.83),('bakelite_handle',(.12,.072,.042),'wood',.35,0),
 ('bronze_fastener',(.43,.30,.13),'metal',.42,.70),('marble_cream',(.74,.72,.65),'ceramic',.29,0),
 ('marble_edge',(.57,.55,.49),'ceramic',.36,0),('glazed_sage',(.37,.49,.42),'ceramic',.27,0),('glazed_ivory',(.75,.73,.62),'ceramic',.26,0),('glazed_oxblood',(.46,.23,.18),'ceramic',.34,0),('glazed_ochre',(.60,.43,.23),'ceramic',.31,0),('tea_can_dark',(.24,.29,.24),'metal',.50,.35),('paper_tan',(.61,.48,.30),'paper',.79,0),('paper_dark_tea',(.32,.28,.19),'paper',.88,0),
]:mat(n,b,k,r,m)
def png(a):
 b=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(b,format='PNG',optimize=True);return b.getvalue()
def weathered_special():
 # Multiscale original brass tarnish and patina, with coherent directional
 # brushed surface and very subtle roughness proxy normal.
 N=384;y,x=np.indices((N,N),dtype=float)/N
 def field(seed,step):
  rng=np.random.default_rng(seed);a=rng.random((step,step));u=x*step;v=y*step;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t)
  return (1-s)*(1-t)*a[j%step,i%step]+s*(1-t)*a[j%step,(i+1)%step]+(1-s)*t*a[(j+1)%step,i%step]+s*t*a[(j+1)%step,(i+1)%step]
 p=field(89,7)*.63+field(91,23)*.30+field(92,81)*.07
 ox=np.clip((p-.51)*1.7,0,.40);brush=np.sin(x*math.tau*117+.2*np.sin(y*math.tau*7))*.013
 base=np.array([.71,.52,.27]);tarnish=np.array([.30,.24,.13]);rgb=base*(1-ox[...,None])+tarnish*ox[...,None];rgb+=brush[...,None]+(field(95,43)[...,None]-.5)*.027
 h=brush*.20+.012*(field(97,55)-.5);dy,dx=np.gradient(h);norm=np.stack([-dx*3,-dy*3,np.ones_like(dx)],-1);norm/=np.linalg.norm(norm,axis=-1,keepdims=True);Mats['aged_polished_brass']['textures']=(png(rgb),png(norm*.5+.5))
 # Marble veining, branching irregular seams with fine grey wisps. No source images.
 warp=field(199,7)*1.6+field(193,21)*.42
 vein=np.exp(-np.abs(np.sin(math.tau*(x*1.2+y*.60+warp*.56)))*14)
 fine=np.exp(-np.abs(np.sin(math.tau*(x*4.7-y*.82+warp*.63)))*72)
 clouds=field(194,9)-.5;rgb=np.array([.79,.76,.68])+clouds[...,None]*np.array([.10,.10,.12])-vein[...,None]*np.array([.29,.30,.29])-fine[...,None]*np.array([.05,.07,.08])
 Mats['marble_cream']['textures']=(png(rgb),png(np.dstack([np.ones_like(x)*.5,np.ones_like(x)*.5,np.ones_like(x)])))
 # Heavily handled wood retains grain and aged pale wear; mixed broad and
 # finer anisotropic fiber structure, one generated physically coherent
 # albedo per role. Avoid uniform orange varnish or sharp fake stripes.
 def aniso(seed,nx,ny):
  rng=np.random.default_rng(seed);a=rng.random((ny,nx));u=x*nx;v=y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t)
  return (1-s)*(1-t)*a[j%ny,i%nx]+s*(1-t)*a[j%ny,(i+1)%nx]+(1-s)*t*a[(j+1)%ny,i%nx]+s*t*a[(j+1)%ny,(i+1)%nx]
 coarse=aniso(411,13,3);fine=aniso(412,90,9);sliver=aniso(413,180,17)
 knots=field(414,6);stain=field(415,12)*.55+field(416,29)*.45
 grain=(coarse*.62+fine*.28+sliver*.10-.5)
 scrape=np.clip((aniso(419,120,12)-.77)*3.0,0,1)*np.clip((knots-.30)*.9,0,.6)
 for m,b in [('teak_heartwood',[.43,.28,.15]),('teak_rubbed_edges',[.49,.33,.19]),('aged_dark_teak',[.27,.18,.11]),('satin_wood_panel',[.39,.26,.16])]:
  b=np.array(b);old=np.array([.45,.40,.31]);faded=np.clip((stain-.40)*.95,0,.37)
  rgb=b*(1-faded[...,None])+old*faded[...,None]
  rgb*=1+.34*grain[...,None]-.13*(knots[...,None]-.5)
  rgb+=(scrape[...,None]*.16)*np.array([.90,.78,.59])
  h=grain*.09-scrape*.017;dy,dx=np.gradient(h);nm=np.stack([-dx*2,-dy*2,np.ones_like(dx)],-1);nm/=np.linalg.norm(nm,axis=-1,keepdims=True)
  Mats[m]['textures']=(png(rgb),png(nm*.5+.5))
weathered_special()
def box(s,m,x0,y0,z0,x1,y1,z1,e=.01):s.box(m,(x0,y0,z0),(x1,y1,z1),e)
def lathe(s,m,x,z,prof,N=48):
 # Smooth normal field across adjacent profile slopes, rings are closed and
 # UV wraps follow the circumferential direction instead of flat projection.
 p=np.asarray(prof,float);rings=[];norm=[]
 for k,(y,r)in enumerate(p):
  angle=np.arange(N)*math.tau/N
  a=np.stack([x+r*np.cos(angle),np.ones(N)*y,z+r*np.sin(angle)],1);rings.append(a)
  delta=p[min(k+1,len(p)-1)]-p[max(k-1,0)]
  nn=np.stack([np.cos(angle)*delta[0],np.ones(N)*-delta[1],np.sin(angle)*delta[0]],1);nn/=np.maximum(np.linalg.norm(nn,axis=1)[:,None],1e-12);norm.append(nn)
 for k in range(len(p)-1):
  for j in range(N):
   jj=(j+1)%N;u=j/N;v=(j+1)/N;y0=(p[k,0]-p[0,0])*.86;y1=(p[k+1,0]-p[0,0])*.86
   a,b,c,d=rings[k][j],rings[k+1][j],rings[k+1][jj],rings[k][jj]
   s.tri(m,a,b,c,[norm[k][j],norm[k+1][j],norm[k+1][jj]],[(u,y0),(u,y1),(v,y1)])
   s.tri(m,a,c,d,[norm[k][j],norm[k+1][jj],norm[k][jj]],[(u,y0),(v,y1),(v,y0)])
 s.triangulate_ring(m,rings[0],(0,-1,0));s.triangulate_ring(m,rings[-1],(0,1,0))
def tube(s,m,pts,r=.012,N=12):
 pts=np.asarray(pts,float);rings=[];nr=[]
 for i,c in enumerate(pts):
  t=pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)];t/=np.linalg.norm(t)
  q=np.cross(t,[0,0,1]);q=q/np.linalg.norm(q) if np.linalg.norm(q)>.001 else np.cross(t,[0,1,0]);q/=np.linalg.norm(q);v=np.cross(t,q)
  n=np.array([q*math.cos(k*math.tau/N)+v*math.sin(k*math.tau/N)for k in range(N)]);nr.append(n);rings.append(c+r*n)
 for k in range(len(pts)-1):
  for j in range(N):
   jj=(j+1)%N
   s.tri(m,rings[k][j],rings[k][jj],rings[k+1][jj],[nr[k][j],nr[k][jj],nr[k+1][jj]])
   s.tri(m,rings[k][j],rings[k+1][jj],rings[k+1][j],[nr[k][j],nr[k+1][jj],nr[k+1][j]])
 s.triangulate_ring(m,rings[0],pts[0]-pts[1]);s.triangulate_ring(m,rings[-1],pts[-1]-pts[-2])
def counter():
 s=Mesh()
 # Broad solid top with edge moulding, separated solid wood panels and
 # mortise-and-tenon-style frame. Front panel sits physically in rebate, not
 # a colored flat cube; all rear storage faces detailed within envelope.
 for x in (-.70,.70):
  for z in (-.22,.22):
   box(s,'aged_dark_teak',x-.058,0,z-.055,x+.058,.80,z+.055,.012)
 box(s,'teak_heartwood',-.76,.085,-.28,.76,.15,.28,.011)
 box(s,'teak_heartwood',-.76,.77,-.28,.76,.88,.28,.012)
 for l,r in ((-.77,-.69),(.69,.77)):
  box(s,'teak_heartwood',l,.15,-.28,r,.77,.28,.009)
 box(s,'aged_dark_teak',-.68,.145,-.27,.68,.775,-.23,.007)
 # Front structural rail grid and contiguous backing; deep positive relief.
 box(s,'aged_dark_teak',-.69,.15,.212,.69,.77,.238,.004)
 for x in (-.69,-.237,.237,.69):
  box(s,'teak_heartwood',x-.029,.148,.235,x+.029,.773,.295,.007)
 for y in (.15,.75):
  box(s,'teak_heartwood',-.69,y-.024,.245,.69,y+.024,.297,.008)
 for x0,x1 in ((-.656,-.270),(-.204,.204),(.270,.656)):
  box(s,'satin_wood_panel',x0,.187,.245,x1,.713,.270,.010)
  # Rounded four-piece raised ogee stile around recessed center.
  for u in (x0+.016,x1-.016):
   box(s,'teak_rubbed_edges',u-.009,.205,.269,u+.009,.695,.290,.004)
  for y in (.205,.695):
   box(s,'teak_rubbed_edges',x0+.025,y-.010,.271,x1-.025,y+.010,.291,.004)
  box(s,'teak_heartwood',x0+.038,.232,.268,x1-.038,.668,.286,.009)
 # Rear joinery and three functional-looking drawers, integral wooden pulls.
 for j in range(3):
  a=-.66+j*.443;b=a+.415
  for y in (.22,.49):
   box(s,'teak_heartwood',a,y,-.296,b,y+.22,-.267,.009)
   box(s,'aged_dark_teak',a+.135,y+.08,-.316,b-.135,y+.123,-.291,.008)
 # Rich edge profile, top worn wood with slight stepped layers.
 box(s,'aged_dark_teak',-.788,.88,-.306,.788,.923,.304,.014)
 box(s,'teak_rubbed_edges',-.80,.921,-.315,.80,.953,.314,.012)
 box(s,'teak_heartwood',-.79,.949,-.302,.79,1.00,.303,.018)
 for x in (-.70,.70):
  for z in (-.22,.22):
   for zz in (z-.03,z+.03):
    lathe(s,'bronze_fastener',x,zz,[(.797,.010),(.806,.011),(.81,.008)],12)
 return s
def urn():
 s=Mesh()
 # Stable urn foot, swept antique brass body, cast shoulder and removable lid.
 lathe(s,'brass_dark_patina',0,0,[(0,.105),(.014,.136),(.035,.157),(.055,.157),(.072,.136),(.085,.123)],64)
 lathe(s,'aged_polished_brass',0,0,[(.082,.121),(.105,.143),(.132,.159),(.17,.171),(.215,.179),(.265,.184),(.34,.185),(.42,.182),(.51,.178),(.56,.168),(.598,.149),(.622,.137),(.647,.139)],64)
 for y,r in ((.101,.143),(.174,.172),(.562,.17),(.639,.147)):
  lathe(s,'brass_edge',0,0,[(y-.006,r-.003),(y,r+.005),(y+.007,r-.001)],64)
 lathe(s,'brass_dark_patina',0,0,[(.648,.129),(.658,.166),(.669,.189),(.680,.190),(.695,.177),(.714,.151),(.735,.111),(.749,.063),(.754,.035)],64)
 lathe(s,'bakelite_handle',0,0,[(.753,.027),(.761,.034),(.770,.038),(.783,.032),(.789,.020)],48)
 # High-quality swept arched handles and root castings on both sides.
 for side in (-1,1):
  for y in (.255,.477):
   lathe(s,'brass_dark_patina',side*.180,0,[(y-.028,.028),(y+.025,.028)],32)
  pts=[]
  for k in range(19):
   t=k/18;pts.append((side*(.181+.057*math.sin(math.pi*t)),.255+.222*t,0))
  tube(s,'aged_polished_brass',pts,.014,16)
 # Brass cast tap with downward spout, round valve stem and dark insulated tip.
 tube(s,'brass_edge',[(0,.270,.165),(0,.270,.197),(0,.262,.225),(0,.245,.244),(0,.224,.244)],.014,20)
 lathe(s,'brass_dark_patina',0,.205,[(.269,.014),(.280,.017),(.300,.015),(.315,.010)],24)
 tube(s,'bakelite_handle',[(-.040,.313,.205),(0,.313,.205),(.04,.313,.205)],.010,14)
 return s
def table():
 s=Mesh()
 # Swept cast pedestal and three tapered feet, classic cafe bistro silhouette.
 for k in range(3):
  a=k*math.tau/3;u=lambda r:(math.cos(a)*r,math.sin(a)*r)
  pts=[(*u(.05),),(*u(.16),),(*u(.27),),(*u(.36),)]
  tube(s,'dark_iron_lacquer',[(pts[0][0],.15,pts[0][1]),(pts[1][0],.12,pts[1][1]),(pts[2][0],.06,pts[2][1]),(pts[3][0],.026,pts[3][1])],.033,18)
  x,z=u(.36);lathe(s,'burnished_iron',x,z,[(0,.037),(.012,.042),(.025,.038)],24)
 lathe(s,'dark_iron_lacquer',0,0,[(.045,.075),(.075,.102),(.107,.102),(.151,.078),(.192,.054),(.235,.042),(.30,.042),(.36,.047),(.405,.052),(.458,.042),(.52,.041),(.57,.054),(.62,.074),(.657,.11),(.685,.12)],64)
 for y,r in ((.105,.095),(.17,.077),(.60,.07),(.664,.112)):
  lathe(s,'burnished_iron',0,0,[(y-.008,r-.004),(y,r),(y+.007,r-.003)],48)
 lathe(s,'dark_iron_lacquer',0,0,[(.686,.21),(.701,.23),(.710,.25)],64)
 # True smoothly rounded marble edge; independent veining on top, material
 # PBR uses tangent subtle color variation rather than hard painted bands.
 lathe(s,'marble_edge',0,0,[(.706,.411),(.711,.433),(.723,.447),(.735,.45),(.747,.445)],96)
 lathe(s,'marble_cream',0,0,[(.746,.445),(.75,.438)],96)
 return s
def stool():
 s=Mesh()
 # Four gently splayed turned timber legs, each custom swept curve,
 # practical crossed rails, subtly rounded wooden seat.
 for ax in (-1,1):
  for az in (-1,1):
   tube(s,'teak_heartwood',[(ax*.124,.007,az*.124),(ax*.125,.06,az*.125),(ax*.112,.19,az*.112),(ax*.096,.34,az*.096),(ax*.094,.397,az*.094)],.025,18)
 for ax in (-1,1):
  tube(s,'aged_dark_teak',[(ax*.11,.168,-.112),(ax*.11,.168,.112)],.012,12)
 for az in (-1,1):
  tube(s,'aged_dark_teak',[(-.112,.192,az*.11),(.112,.192,az*.11)],.012,12)
 lathe(s,'aged_dark_teak',0,0,[(.37,.123),(.381,.139),(.400,.147)],48)
 lathe(s,'teak_heartwood',0,0,[(.398,.150),(.406,.166),(.418,.174),(.435,.174),(.445,.162),(.45,.148)],64)
 return s
def bench():
 s=Mesh()
 # Visible rear returns, old iron side frames and actual separate wooden slats;
 # no solid cube. Curved side frame, tapered legs, rounded slat edges.
 for xx in (-.706,.706):
  tube(s,'dark_iron_lacquer',[(xx,.015,.191),(xx,.15,.177),(xx,.37,.164),(xx,.405,.15),(xx,.43,.07),(xx,.45,-.154),(xx,.54,-.187),(xx,.69,-.18),(xx,.78,-.169)],.028,16)
  tube(s,'dark_iron_lacquer',[(xx,.015,-.18),(xx,.18,-.162),(xx,.34,-.15),(xx,.405,-.08)],.027,16)
  tube(s,'burnished_iron',[(xx,.27,-.16),(xx,.27,.175)],.018,14)
  for z in (-.18,.191):
   box(s,'dark_iron_lacquer',xx-.034,0,z-.035,xx+.034,.025,z+.035,.007)
 # broad frame rails under seat and back
 for z in (-.16,.153):box(s,'aged_dark_teak',-.75,.37,z-.031,.75,.413,z+.031,.009)
 for j in range(5):
  z=-.184+j*.081
  box(s,'teak_heartwood',-.80,.413,z-.035,.80,.455,z+.035,.014)
 for y in (.558,.652,.744):
  z=-.18+(y-.60)*.07
  box(s,'teak_heartwood',-.80,y-.036,z-.034,.80,y+.036,z+.03,.012)
 for x in (-.70,.70):
  for z in (-.184,-.103,-.022,.059,.14):
   lathe(s,'bronze_fastener',x,z,[(.454,.009),(.459,.011),(.463,.006)],14)
 return s
def shelf():
 s=Mesh()
 # Two supported timber shelves and a shaped carved frame, with physically
 # individual thrown ceramic tea jars and fitted lids. Full wall assembly.
 for x in (-.385,.385):
  box(s,'aged_dark_teak',x-.035,0,-.12,x+.035,.44,-.075,.010)
  box(s,'teak_heartwood',x-.026,.022,-.085,x+.026,.205,.060,.009)
 for y in (.025,.25):
  box(s,'teak_heartwood',-.45,y,-.116,.45,y+.032,.116,.013)
  box(s,'teak_rubbed_edges',-.451,y+.005,.098,.451,y+.037,.12,.006)
 # Behind rail braces plus side returns; no arbitrary solid shelf back.
 for y in (.05,.275):
  box(s,'aged_dark_teak',-.44,y,-.119,.44,y+.039,-.078,.005)
 # Lower shelf contains tea packet cases and glazed storage canisters.
 for x,w,h,mat in [(-.31,.115,.127,'paper_tan'),(-.18,.09,.148,'paper_dark_tea'),(-.067,.12,.115,'paper_tan')]:
  box(s,mat,x-w*.5,.057,-.061,x+w*.5,.057+h,.052,.005)
  box(s,'teak_rubbed_edges',x-w*.36,.075,.052,x+w*.36,.092,.057,.003)
 for x,mat in ((.075,'glazed_sage'),(.205,'glazed_ochre'),(.333,'glazed_ivory')):
  r=.048
  lathe(s,mat,x,.02,[(.057,r*.62),(.064,r*.8),(.086,r),(.136,r*.96),(.169,r*.78),(.178,r*.62)],36)
  lathe(s,'tea_can_dark',x,.02,[(.176,r*.68),(.184,r*.72),(.192,r*.62)],36)
 # Upper display: asymmetric silhouettes, belly and shoulder curves, slight
 # color variation, actual lids. Shared standard generic wall rack.
 for j,(x,mat,r,h) in enumerate([(-.324,'glazed_sage',.054,.146),(-.188,'glazed_ivory',.054,.172),(-.05,'glazed_oxblood',.052,.134),(.095,'glazed_ochre',.054,.154),(.23,'glazed_ivory',.047,.146),(.344,'glazed_sage',.045,.124)]):
  y=.285
  lathe(s,mat,x,.015,[(y,r*.68),(y+.012,r*.90),(y+h*.31,r),(y+h*.68,r*.97),(y+h*.90,r*.74),(y+h,r*.63)],40)
  lathe(s,'tea_can_dark',x,.015,[(y+h-.002,r*.67),(y+h+.009,r*.72),(y+h+.018,r*.58)],40)
 return s
models=[]
for fn,name in [(counter,'recessed-joinery-period-timber-service-counter'),(urn,'swept-aged-brass-tea-urn'),(table,'marbled-pedestal-cafe-table'),(stool,'rounded-splayed-timber-stool'),(bench,'old-timber-slat-iron-frame-settle'),(shelf,'supported-tea-ceramic-shelf-assembly')]:
 m=fn();r=m.export(O/(name+'.glb'),name);r['designFamily']=name;models.append(r);print(r['file'],r['triangles'],r['bytes'],flush=True)
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Five independent generic fixture designs; no source fit or room geometry.','models':models},indent=2)+'\n')
