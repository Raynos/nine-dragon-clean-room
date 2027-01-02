"""Independent historic workshop/home furniture art in generic local metres.
No source geometry, atlas, fixture identities, room coordinates or placements.
"""
from pathlib import Path
import numpy as np,math,json,random,io
from PIL import Image
from fixture_common import Mesh,mat,Mats
P=Path(__file__).resolve().parent;O=P/'models';O.mkdir(exist_ok=True)
for n,b,k,r,m in [
 ('workshop_aged_steel',(.24,.27,.245),'metal',.60,.50),('blackened_iron',(.14,.17,.16),'metal',.57,.42),('rubbed_steel_edges',(.35,.38,.35),'metal',.48,.68),('oxidized_drawer_enamel',(.30,.35,.33),'enamel',.63,.25),
 ('aged_elm_bench',(.44,.28,.15),'wood',.57,0),('worn_elm_edge',(.35,.23,.14),'wood',.58,0),('dark_elm',(.27,.17,.09),'wood',.59,0),('wood_desk_walnut',(.39,.24,.13),'wood',.55,0),('wood_polished_trim',(.47,.30,.17),'wood',.49,0),
 ('graphite_test_mat',(.22,.24,.21),'leather',.86,0),('dark_insulating_panel',(.19,.21,.19),'enamel',.75,0),('outlet_trim',(.32,.30,.25),'metal',.62,.42),('rubbed_brass',(.61,.45,.22),'metal',.49,.66),('paper_label',(.68,.63,.49),'paper',.87,0),
 ('mattress_ticking',(.72,.72,.66),'burlap',.87,0),('piping_cream',(.70,.67,.57),'burlap',.87,0),('pillow_twill',(.77,.73,.64),'burlap',.85,0),('blanket_moss',(.34,.40,.35),'burlap',.91,0),('blanket_border',(.48,.51,.41),'burlap',.90,0)
]:mat(n,b,k,r,m)
def png(a):
 b=io.BytesIO();Image.fromarray(np.clip(np.rint(a*255),0,255).astype('u1')).save(b,format='PNG',optimize=True);return b.getvalue()
def bespoke():
 N=384;Y,X=np.indices((N,N),dtype=float)/N
 def smooth(seed,nx,ny):
  rng=np.random.default_rng(seed);a=rng.random((ny,nx));u=X*nx;v=Y*ny;i=u.astype(int);j=v.astype(int);s=u-i;t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t);return (1-s)*(1-t)*a[j%ny,i%nx]+s*(1-t)*a[j%ny,(i+1)%nx]+(1-s)*t*a[(j+1)%ny,i%nx]+s*t*a[(j+1)%ny,(i+1)%nx]
 def maps(rgb,h,scale=2):
  dy,dx=np.gradient(h);nm=np.stack([-dx*scale,-dy*scale,np.ones_like(dx)],-1);nm/=np.linalg.norm(nm,axis=-1,keepdims=True);return png(rgb),png(nm*.5+.5)
 broad=smooth(41,9,3);fine=smooth(42,83,6);stain=smooth(43,17,13);scratch=np.clip((smooth(44,135,8)-.75)*3,0,1)*np.clip((stain-.30)*1.8,0,.6);grain=(broad*.58+fine*.42-.5)
 for m,b in [('aged_elm_bench',[.49,.36,.22]),('worn_elm_edge',[.43,.31,.18]),('dark_elm',[.30,.21,.13]),('wood_desk_walnut',[.43,.31,.19]),('wood_polished_trim',[.51,.39,.25])]:
  b=np.array(b);fade=np.clip((stain-.45)*.65,0,.27);rgb=b*(1-fade[...,None])+np.array([.51,.45,.35])*fade[...,None];rgb*=1+.40*grain[...,None]-.21*(stain[...,None]-.5);rgb+=scratch[...,None]*np.array([.12,.105,.085]);Mats[m]['textures']=maps(rgb,grain*.09-scratch*.019)
 oxide=smooth(81,29,19);chip=np.clip((oxide-.73)*2.8,0,.66)*np.clip(smooth(82,8,8)*1.7-.5,0,1);brush=.012*np.sin(X*math.tau*83+.2*np.sin(Y*math.tau*7))
 for m,b in [('workshop_aged_steel',[.31,.35,.32]),('blackened_iron',[.20,.24,.21]),('rubbed_steel_edges',[.44,.48,.43]),('oxidized_drawer_enamel',[.33,.40,.36])]:
  b=np.array(b);rgb=b*(1-chip[...,None])+np.array([.35,.23,.13])*chip[...,None];rgb+=(brush+.06*(oxide-.5))[...,None];Mats[m]['textures']=maps(rgb,brush*.06+chip*.02)
 # Fine woven ticking: faded steel-blue narrow paired lines on off-white.
 # UV is normalized across the fitted mattress, not a decal of existing art.
 warp=.012*np.sin(math.tau*X*177);weft=.011*np.sin(math.tau*Y*183);wear=smooth(71,11,9)
 f=np.mod(Y*7.0,1);stripe=((f>.43)&(f<.57))|((f>.37)&(f<.40))|((f>.60)&(f<.63));rgb=np.where(stripe[...,None],np.array([.38,.48,.51]),np.array([.75,.74,.68]));rgb+=(warp+weft+.075*(wear-.5))[...,None];Mats['mattress_ticking']['textures']=maps(rgb,warp+weft)
 for m,b in [('pillow_twill',[.75,.70,.59]),('piping_cream',[.67,.63,.53]),('blanket_moss',[.38,.43,.35]),('blanket_border',[.52,.53,.42])]:
  b=np.array(b);rgb=b+(warp+weft+.09*(wear-.5))[...,None];Mats[m]['textures']=maps(rgb,warp+weft)
bespoke()
# Original independent worktop texture with flush inset wear mat. The
# material-specific top triangles retain their original geometric support plane.
def inset_material(name,wood,rect):
 N=768;Y,X=np.mgrid[0:N,0:N].astype(float);Y/=N;X/=N
 def read(p):return np.asarray(Image.open(io.BytesIO(p)).resize((N,N),Image.Resampling.BICUBIC)).astype(float)/255
 rgb=read(Mats[wood]['textures'][0]);normal=read(Mats[wood]['textures'][1]);rug=read(Mats['graphite_test_mat']['textures'][0]);rugN=read(Mats['graphite_test_mat']['textures'][1])
 u0,v0,u1,v1=rect;x=np.maximum(np.maximum(u0-X,X-u1),0);y=np.maximum(np.maximum(v0-Y,Y-v1),0);r=.023;cx=np.clip(X,u0+r,u1-r);cy=np.clip(Y,v0+r,v1-r);sd=np.sqrt((X-cx)**2+(Y-cy)**2)-r
 mask=np.clip(.5-sd*N,0,1);rim=(sd<-.004)&(sd>-.012);line=(sd<-.013)&(sd>-.016)
 rug=np.clip(rug*.91+rim[...,None]*.055+line[...,None]*.035,0,1)
 rgb=rgb*(1-mask[...,None])+rug*mask[...,None];normal=normal*(1-mask[...,None])+rugN*mask[...,None]
 Mats[name]={'base':[1,1,1],'rough':.72,'metal':0,'textures':(png(rgb),png(normal))}
inset_material('elm_top_with_flush_rubber_work_mat','aged_elm_bench',(.46,.23,.83,.78))
inset_material('walnut_top_with_flush_leather_blotter','wood_desk_walnut',(.19,.18,.77,.81))
def inset_top(s,old,new,top,x0,z0,x1,z1):
 q=s.parts[old];out=[[],[],[]];ins=[[],[],[]]
 for i in range(0,len(q[0]),3):
  ps=np.array(q[0][i:i+3]);ns=q[1][i:i+3];uv=q[2][i:i+3]
  if np.max(abs(ps[:,1]-top))<1e-8:
   nu=np.column_stack([(ps[:,0]-x0)/(x1-x0),(ps[:,2]-z0)/(z1-z0)])
   ins[0].extend(ps.tolist());ins[1].extend(ns);ins[2].extend(nu.tolist())
  else:
   out[0].extend(ps.tolist());out[1].extend(ns);out[2].extend(uv)
 s.parts[old]=out;s.parts[new]=ins;assert len(ins[0])>0
def box(s,m,x0,y0,z0,x1,y1,z1,e=.01):s.box(m,(x0,y0,z0),(x1,y1,z1),e)
def rod(s,m,a,b,r=.012,N=16):s.rod(m,a,b,r,N)
def lathe(s,m,x,z,profile,N=32):s.lathe(m,x,z,profile,N)
def curve(s,m,pts,r=.012,N=12):
 # Parallel-transported cross-section (including truly closed piping loops).
 # Avoid the singular flip that a fixed cross-axis would introduce when a
 # drawer pull turns toward the viewer.
 pts=np.asarray(pts,float);closed=np.linalg.norm(pts[0]-pts[-1])<1e-8
 if closed:pts=pts[:-1]
 count=len(pts);rings=[];nr=[];last=None
 for i,c in enumerate(pts):
  t=pts[(i+1)%count if closed else min(i+1,count-1)]-pts[(i-1)%count if closed else max(i-1,0)];t/=np.linalg.norm(t)
  if last is None:
   ref=np.eye(3)[int(np.argmin(abs(t)))];q=np.cross(t,ref);q/=np.linalg.norm(q)
  else:
   q=last-t*np.dot(last,t)
   if np.linalg.norm(q)<.01:
    ref=np.eye(3)[int(np.argmin(abs(t)))];q=np.cross(t,ref)
   q/=np.linalg.norm(q)
  last=q;v=np.cross(t,q);n=np.array([q*math.cos(k*math.tau/N)+v*math.sin(k*math.tau/N)for k in range(N)]);nr.append(n);rings.append(c+r*n)
 def smoothtri(a,b,c,n):
  n=np.array(n);face=np.cross(b-a,c-a);face/=max(np.linalg.norm(face),1e-12)
  if face@n.mean(0)<0:b,c=c,b;n=n[[0,2,1]];face=-face
  # At a sharp tightly swept seam retain outward face normal instead of
  # a flipped corner interpolation. Topology remains exact.
  for i in range(3):
   if face@n[i]<.12:n[i]=face
  s.tri(m,a,b,c,n)
 for k in range(count if closed else count-1):
  kk=(k+1)%count
  for j in range(N):
   jj=(j+1)%N
   smoothtri(rings[k][j],rings[k][jj],rings[kk][jj],[nr[k][j],nr[k][jj],nr[kk][jj]])
   smoothtri(rings[k][j],rings[kk][jj],rings[kk][j],[nr[k][j],nr[kk][jj],nr[kk][j]])
 if not closed:
  s.triangulate_ring(m,rings[0],pts[0]-pts[1]);s.triangulate_ring(m,rings[-1],pts[-1]-pts[-2])
def workbench():
 s=Mesh()
 # steel rectangular tube frame, real side/gusset braces and feet.
 for x in (-1.275,1.275):
  for z in (-.277,.277):
   box(s,'workshop_aged_steel',x-.032,.014,z-.032,x+.032,.887,z+.032,.010)
   box(s,'blackened_iron',x-.052,0,z-.052,x+.052,.027,z+.052,.008)
   box(s,'rubbed_steel_edges',x-.034,.847,z-.034,x+.034,.885,z+.034,.006)
  for y in (.132,.843):
   box(s,'workshop_aged_steel',x-.030,y-.025,-.280,x+.030,y+.025,.280,.008)
  # original open side frame now physically braced with long tapered rod.
  rod(s,'blackened_iron',[x,.175,-.25],[x,.814,.25],.024,16)
  for y,z in ((.17,-.245),(.815,.245)):
   box(s,'rubbed_steel_edges',x-.039,y-.040,z-.030,x+.039,y+.040,z+.030,.009)
 for z in (-.275,.275):
  box(s,'workshop_aged_steel',-1.28,.81,z-.028,1.28,.883,z+.028,.007)
  box(s,'workshop_aged_steel',-1.28,.105,z-.026,1.28,.166,z+.026,.007)
 # continuous thick worn work surface. Real geometry top is exactly .958m
 # before private local fit, with continuous footprint for retained tools.
 box(s,'worn_elm_edge',-1.36,.881,-.359,1.36,.920,.359,.018)
 box(s,'aged_elm_bench',-1.355,.918,-.354,1.355,.958,.354,.017)
 inset_top(s,'aged_elm_bench','elm_top_with_flush_rubber_work_mat',.958,-1.355,-.354,1.355,.354)
 # Independent period under-edge electrical outlet face, inert model only.
 box(s,'blackened_iron',.34,.754,.293,.73,.836,.324,.008)
 box(s,'outlet_trim',.352,.767,.324,.718,.824,.333,.006)
 for xx in (.408,.489,.570,.651):
  box(s,'dark_insulating_panel',xx-.024,.778,.333,xx+.024,.813,.340,.005)
  for dx in (-.008,.008):box(s,'blackened_iron',xx+dx-.003,.788,.340,xx+dx+.003,.801,.343,.001)
  box(s,'blackened_iron',xx-.003,.780,.3405,xx+.003,.786,.343,.001)
 # broad lower shelf, independent physical board, open right-leg space.
 box(s,'aged_elm_bench',-.50,.155,-.256,1.26,.190,.256,.009)
 box(s,'dark_elm',-.50,.139,.247,1.26,.169,.278,.006)
 # inset left drawer bank: separate genuine frame and drawer fronts with
 # recessed steel pulls, label index and small fasteners.
 l,r=-1.215,-.535;z0,z1=-.255,.255
 box(s,'blackened_iron',l,.14,z0,r,.802,z1-.017,.012)
 for x in (l,r):
  box(s,'workshop_aged_steel',x-.016,.142,z0-.008,x+.016,.800,z1+.005,.005)
 for j in range(4):
  y=.155+j*.157;top=y+.143
  box(s,'oxidized_drawer_enamel',l+.027,y,z1-.012,r-.027,top,z1+.034,.010)
  box(s,'rubbed_steel_edges',l+.052,top-.012,z1+.029,r-.052,top-.002,z1+.042,.003)
  x=(l+r)/2+.05;yy=(y+top)/2
  curve(s,'blackened_iron',[(x-.080,yy,z1+.039),(x-.082,yy,z1+.062),(x-.063,yy,z1+.078),(x+.063,yy,z1+.078),(x+.082,yy,z1+.062),(x+.080,yy,z1+.039)],.009,14)
  # framed blank writable metal label rather than source-copied text.
  box(s,'rubbed_steel_edges',l+.068,yy-.027,z1+.036,l+.207,yy+.027,z1+.043,.004)
  box(s,'paper_label',l+.080,yy-.019,z1+.043,l+.195,yy+.019,z1+.047,.002)
  for u in (l+.04,r-.04):
   lathe(s,'blackened_iron',u,z1+.025,[(top-.024,.006),(top-.019,.008)],12)
 # lower cross ties and equipment fixing brackets sit under stock tabletop.
 for x in (-.47,.37,1.19):
  box(s,'rubbed_steel_edges',x-.022,.783,.245,x+.022,.839,.285,.005)
 return s
def disk_leg(s,x,z):
 # turned wooden baluster: stable mortised square top flows into taper.
 lathe(s,'wood_desk_walnut',x,z,[(0,.033),(.025,.045),(.05,.043),(.09,.030),(.19,.025),(.32,.029),(.44,.037),(.52,.041),(.58,.029),(.64,.036),(.69,.041)],32)
def desk():
 s=Mesh()
 for x in (-.523,.523):
  for z in (-.260,.260):disk_leg(s,x,z)
 for z in (-.268,.268):box(s,'dark_elm',-.566,.658,z-.033,.566,.739,z+.033,.010)
 for x in (-.548,.548):box(s,'dark_elm',x-.026,.660,-.27,x+.026,.737,.27,.010)
 # left knee opening and right bank of three physically shaped drawers.
 box(s,'wood_desk_walnut',-.569,.677,-.266,.569,.742,.254,.010)
 box(s,'dark_elm',.076,.205,-.247,.485,.654,.238,.009)
 for x in (.076,.485):
  box(s,'wood_desk_walnut',x-.012,.211,-.245,x+.012,.656,.253,.006)
 for j in range(3):
  y=.220+j*.141;top=y+.132;cy=(y+top)*.5
  box(s,'wood_desk_walnut',.086,y,.238,.476,top,.267,.009)
  box(s,'wood_polished_trim',.095,y+.010,.266,.467,top-.010,.276,.004)
  box(s,'dark_elm',.109,y+.019,.275,.453,top-.019,.284,.004)
  box(s,'rubbed_brass',.123,cy-.018,.284,.184,cy+.018,.288,.003)
  box(s,'paper_label',.129,cy-.013,.288,.178,cy+.013,.291,.002)
  c=.362;curve(s,'rubbed_brass',[(c-.041,cy,.285),(c-.044,cy,.300),(c-.033,cy,.315),(c+.033,cy,.315),(c+.044,cy,.300),(c+.041,cy,.285)],.007,12)
 for z in (-.250,.250):box(s,'dark_elm',-.48,.183,z-.020,.060,.225,z+.020,.009)
 box(s,'wood_polished_trim',-.609,.739,-.336,.609,.770,.336,.014)
 box(s,'wood_desk_walnut',-.604,.767,-.330,.604,.812,.330,.017)
 inset_top(s,'wood_desk_walnut','walnut_top_with_flush_leather_blotter',.812,-.604,-.330,.604,.330)
 return s
def soft_box(s,m,cx,cz,w,d,y0,y1,corner=.08,wrinkle=.01,kind='mattress',nx=24,nz=14):
 # Closed softly rounded rectangular volume, full top/bottom grid with
 # progressively rounded plan corners and continuous perimeter. The top
 # is physically shaped, not painted wrinkles. Positive vertex normals use
 # actual smooth local analytic gradient for the upper surface.
 def plan(u,v):
  xx=(u*2-1);zz=(v*2-1);# rounded rectangular footprint via corner easing
  return cx+xx*w*.5*math.sqrt(1-.12*zz*zz),cz+zz*d*.5*math.sqrt(1-.12*xx*xx)
 def zheight(u,v,top):
  edge=min(u,v,1-u,1-v);swell=min(1,edge*7)
  r=wrinkle*(math.sin(u*22+v*8)*.36+math.sin(v*27+u*4)*.28+math.sin(u*16-v*14)*.21)*swell
  if kind=='pillow':r+=.031*math.sin(math.pi*u)*math.sin(math.pi*v)-.021*math.exp(-((u-.52)**2+(v-.50)**2)*18)
  if top:return y1-(1-swell)*corner*.19+r
  return y0+(1-swell)*corner*.12
 def vert(u,v,top):
  x,z=plan(u,v);return np.array([x,zheight(u,v,top),z])
 def normal(u,v,top):
  e=.0001;a=vert(max(0,u-e),v,top);b=vert(min(1,u+e),v,top);c=vert(u,max(0,v-e),top);d2=vert(u,min(1,v+e),top);n=np.cross(d2-c,b-a);n/=max(np.linalg.norm(n),1e-12);return n if top else -n
 for top in (True,False):
  for i in range(nx):
   for j in range(nz):
    uv=[(i/nx,j/nz),((i+1)/nx,j/nz),((i+1)/nx,(j+1)/nz),(i/nx,(j+1)/nz)]
    p=[vert(*q,top)for q in uv];n=[normal(*q,top)for q in uv]
    s.tri(m,p[0],p[3],p[2],[n[0],n[3],n[2]],[uv[0],uv[3],uv[2]])
    s.tri(m,p[0],p[2],p[1],[n[0],n[2],n[1]],[uv[0],uv[2],uv[1]])
 perimeter=[(i/nx,0)for i in range(nx)]+[(1,j/nz)for j in range(nz)]+[(1-i/nx,1)for i in range(nx)]+[(0,1-j/nz)for j in range(nz)]
 for i,p in enumerate(perimeter):
  q=perimeter[(i+1)%len(perimeter)];a=vert(*p,False);b=vert(*p,True);c=vert(*q,True);d2=vert(*q,False)
  s.quad(m,a,b,c,d2,np.array([(a[0]+c[0])*.5-cx,0,(a[2]+c[2])*.5-cz]))
 return perimeter,vert
def bunk():
 s=Mesh()
 # Period tube-steel bed end frames and slatted rail, visibly true empty
 # space below. Existing bed footprint remains within generic 1.86x.80m.
 for x in (-.895,.895):
  for z in (-.36,.36):
   rod(s,'blackened_iron',[x,.009,z],[x,.588,z],.025,20)
   lathe(s,'rubbed_steel_edges',x,z,[(0,.030),(.017,.032),(.026,.026)],24)
   lathe(s,'rubbed_steel_edges',x,z,[(.582,.027),(.598,.030),(.615,.017)],24)
  curve(s,'blackened_iron',[(x,.445,-.36),(x,.528,-.36),(x,.572,-.315),(x,.572,.315),(x,.528,.36),(x,.445,.36)],.026,20)
  rod(s,'blackened_iron',[x,.222,-.36],[x,.222,.36],.022,18)
 for z in (-.36,.36):
  rod(s,'blackened_iron',[-.895,.222,z],[.895,.222,z],.026,18)
  rod(s,'workshop_aged_steel',[-.895,.273,z],[.895,.273,z],.018,16)
 for x in np.linspace(-.82,.82,9):box(s,'dark_elm',x-.040,.228,-.353,x+.040,.259,.353,.008)
 # Full ticking mattress, softly bulging edges and tiny stitch-like piping.
 perimeter,vert=soft_box(s,'mattress_ticking',0,0,1.76,.735,.258,.448,.085,.009,'mattress',32,20)
 for ytop in (False,True):
  pts=[vert(*q,ytop)for q in perimeter];pts.append(pts[0]);curve(s,'piping_cream',pts,.006,8)
 # Pillow softer and settled into the head. Fabric wrinkle geometry slight.
 soft_box(s,'pillow_twill',-.56,0,.48,.59,.434,.540,.10,.022,'pillow',20,20)
 # Folded wool blanket at foot, visible seam and two rounded fabric layers.
 soft_box(s,'blanket_moss',.46,0,.76,.65,.442,.494,.065,.013,'blanket',24,18)
 soft_box(s,'blanket_border',.785,0,.12,.64,.479,.507,.035,.006,'blanket',8,18)
 return s
models=[]
for fn,name in [(workbench,'aged-radio-workbench-with-formed-drawer-bank'),(desk,'mortised-walnut-writing-desk'),(bunk,'cushioned-iron-bunk-with-folded-ticking-and-blanket')]:
 m=fn();r=m.export(O/(name+'.glb'),name);r['designFamily']=name;models.append(r);print(r['file'],r['triangles'],r['bytes'],flush=True)
(P/'generic-model-manifest.json').write_text(json.dumps({'scope':'Three independent generic historic workshop/home furniture designs; no source fit or room geometry.','models':models},indent=2)+'\n')
