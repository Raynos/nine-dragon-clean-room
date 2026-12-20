"""Original procedural Nine Dragon worker flat; Blender 4.x; metres, +Z up.
Run: blender -b -t 2 --python build.py -- --render
No externally downloaded geometry or images. Export optional via --glb."""
import bpy, math, random, os, sys
from mathutils import Vector
from math import sin,cos,pi
random.seed(884)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def mat(n,c,rough=.7,metal=0,grain=0,stretch=(1,1,1),scale=8,bump=.014):
 m=bpy.data.materials.new(n); m.diffuse_color=(*c,1);m.use_nodes=True
 nd=m.node_tree.nodes; lk=m.node_tree.links; p=nd.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if grain:
  coord=nd.new('ShaderNodeTexCoord'); mapping=nd.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY'; mapping.inputs[1].default_value=stretch
  lk.new(coord.outputs['Object'],mapping.inputs[0]);no=nd.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=scale;no.inputs['Detail'].default_value=3;lk.new(mapping.outputs[0],no.inputs['Vector'])
  ramp=nd.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position=.2;ramp.color_ramp.elements[0].color=(*(v*(1-grain) for v in c),1);ramp.color_ramp.elements[1].position=.8;ramp.color_ramp.elements[1].color=(*(min(1,v*(1+grain)) for v in c),1)
  lk.new(no.outputs['Fac'],ramp.inputs[0]);lk.new(ramp.outputs[0],p.inputs['Base Color']);bn=nd.new('ShaderNodeBump');bn.inputs['Strength'].default_value=.28;bn.inputs['Distance'].default_value=bump;lk.new(no.outputs['Fac'],bn.inputs['Height']);lk.new(bn.outputs['Normal'],p.inputs['Normal'])
 return m
wood=mat('oiled aged ash',(0.23,.117,.052),.63,0,.40,(.4,18,6),8,.012)
woodlight=mat('brown lacquer rubbed edges',(.38,.21,.092),.53,0,.28,(.5,20,6),12,.006)
dark=mat('oxidised iron',(.045,.052,.048),.48,.68,.28,(1,1,1),35,.005)
wall=mat('warm old plaster',(.46,.43,.35),.94,0,.19,(1,1,1),4,.025)
jade=mat('faded jade paint',(.15,.26,.22),.85,0,.35,(1,1,1),4,.013)
fabric=mat('woven linen',(.65,.57,.43),.86,0,.16,(1,1,1),165,.0015)
blue=mat('indigo quilt',(.045,.10,.16),.88,0,.28,(1,1,1),120,.0015)
teal=mat('workwear green',(.085,.23,.18),.81,0,.24,(1,1,1),100,.0015)
red=mat('brick piping',(.37,.09,.045),.7,0,.2)
paper=mat('old paper',(.72,.61,.38),.8,0,.15)
white=mat('enamel cream',(.73,.69,.54),.38,0,.14)
metal=mat('brushed metal',(.34,.36,.33),.31,.8,.2,(12,1,5),24,.003)
rubber=mat('black rubber',(.026,.028,.027),.88)
cobalt=mat('ceramic cobalt',(.03,.14,.21),.3)
green=mat('jade ceramic',(.12,.32,.24),.35)
floor=mat('worn linoleum',(.24,.225,.16),.82,0,.3,(1,1,1),6,.012)
tile=mat('small cream ceramic tiles',(.55,.50,.36),.56,0,.13)
black=mat('charcoal',(.023,.028,.025),.73)
orange=mat('orange painted enamel',(.62,.22,.06),.53,0,.17)
def finish(o,n,m,bevel=0):
 o.name=n;o.data.materials.append(m)
 if bevel:
  b=o.modifiers.new('small radius tooling','BEVEL');b.width=bevel;b.segments=2; b.affect='EDGES'
  o.modifiers.new('weighted normals','WEIGHTED_NORMAL')
 return o
def box(n,x,y,z,a,b,c,m,bev=.007):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.dimensions=(a,b,c);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,n,m,bev)
def cyl(n,x,y,z,r,h,m,r2=None,segments=24):
 bpy.ops.mesh.primitive_cone_add(vertices=segments,radius1=r,radius2=r if r2 is None else r2,depth=h,location=(x,y,z));o=finish(bpy.context.object,n,m,.002);return o
def rod(n,a,b,r,m):
 d=Vector(b)-Vector(a);o=cyl(n,*((Vector(a)+Vector(b))/2),r,d.length,m,segments=12);o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def ring(n,x,y,z,r,t,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=36,minor_segments=8,location=(x,y,z),rotation=rot);return finish(bpy.context.object,n,m)
def curve(n,pts,r,m):
 cu=bpy.data.curves.new(n,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=2;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for v,p in zip(sp.bezier_points,pts):v.co=p;v.handle_left_type='AUTO';v.handle_right_type='AUTO'
 o=bpy.data.objects.new(n,cu);bpy.context.collection.objects.link(o);o.data.materials.append(m);return o
def grid(n,location,xrange,yrange,fn,m,nx=38,ny=48,solid=.012):
 vs=[];fs=[]
 for j in range(ny+1):
  v=j/ny
  for i in range(nx+1):
   u=i/nx;vs.append((location[0]+xrange[0]+u*(xrange[1]-xrange[0]),location[1]+yrange[0]+v*(yrange[1]-yrange[0]),location[2]+fn(u,v)))
 for j in range(ny):
  for i in range(nx):
   a=j*(nx+1)+i;fs.append((a,a+1,a+nx+2,a+nx+1))
 me=bpy.data.meshes.new(n); me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o);o.data.materials.append(m)
 for p in me.polygons:p.use_smooth=True
 if solid:
  mo=o.modifiers.new('cloth thickness','SOLIDIFY');mo.thickness=solid
 return o
seen=set()
def group_now(name):
 for obj in bpy.data.objects:
  if obj.name not in seen:
   obj['asset_module']=name
   seen.add(obj.name)
# walls, 3.4 x 4.0m, 2.65m ceiling; actual narrow rear window
box('subfloor',0,0,-.075,3.4,4,.15,floor)
for j in range(10):
 for i in range(8):
  x=-1.49+i*.425;y=-1.8+j*.4
  box('linoleum square',x,y,.002,.422,.397,.014,mat('floor tile '+str(i+8*j),tuple(k*random.uniform(.91,1.09) for k in (.23,.22,.17)),.84),.001)
box('wall west',-1.75,0,1.32,.10,4.1,2.65,wall)
box('wall east',1.75,0,1.32,.10,4.1,2.65,wall)
box('rear wall lower',0,2.05,.49,3.5,.12,.98,jade)
box('rear window header',0,2.05,2.39,3.5,.12,.52,wall)
box('rear left pier',-1.30,2.05,1.555,.9,.12,1.15,wall)
box('rear right pier',1.30,2.05,1.555,.9,.12,1.15,wall)
box('ceiling soffit',0,0,2.70,3.5,4.14,.10,wall)
for x in (-1.08,1.08):box('front wall',x,-2.05,1.32,1.24,.10,2.65,wall)
box('front doorway lintel',0,-2.05,2.42,.92,.10,.48,wall)
for x in (-.48,.48):box('door jamb',x,-1.99,1.11,.055,.045,2.22,wood)
box('lintel trim',0,-1.99,2.22,1.02,.05,.06,wood)
for x in (-1.68,1.68):box('painted skirting',x,0,.065,.045,4,.13,dark)
box('back sill',0,1.99,.98,1.84,.30,.075,woodlight)
for x in (-.86,0,.86):box('window vertical sash',x,2.03,1.54,.055,.14,1.14,dark)
for z in (1.0,1.55,2.10):box('sash rail',0,2.03,z,1.79,.12,.052,dark)
# open louvred wing on right, with slatted surface
for k in range(13):
 o=box('vent shutter blade',.66,2.02,1.04+k*.079,.38,.035,.058,jade,.002);o.rotation_euler.x=.33
# overhead pipe and electrical conduit
rod('ceiling conduit',(-1.61,-1.9,2.46),(-1.61,1.95,2.46),.015,metal)
rod('service riser',(1.61,1.88,.14),(1.61,1.88,2.65),.032,dark)
for z in [.35,1.1,1.85,2.45]:ring('pipe clamp',1.61,1.88,z,.040,.008,metal)
group_now('shell')
# bed against west wall x=-1.01 y=.51
for x in (-1.52,-.54):
 for y in (-.62,1.49):box('bed square legs',x,y,.26,.08,.08,.52,wood)
box('bed frame',-1.03,.44,.40,1.10,2.19,.17,woodlight)
box('headboard',-1.03,1.53,.74,1.12,.075,.66,wood)
for x in (-1.47,-1.23,-.99,-.75,-.55):box('headboard inset',x,1.48,.82,.018,.017,.28,woodlight,.002)
box('mattress fabric piping',-1.03,.44,.59,1.01,2.05,.23,fabric,.07)
# rolling duvet with larger hanging drape, broad tension waves (overhang east/front)
grid('quilt continuous drape',(-1.02,.36,.73),(-.54,.59),(-1.05,.70),lambda u,v:.065+.027*sin(u*19+v*5)+.016*sin(v*24-u*3)-.30*max(0,(u-.87)/.13)**1.2-.18*max(0,(.075-v)/.075),blue)
for i in range(1,6):
 u=i/6;pts=[]
 for j in range(21):
  v=j/20;z=.73+.066+.027*sin(u*19+v*5)+.016*sin(v*24-u*3)-.30*max(0,(u-.87)/.13)**1.2-.18*max(0,(.075-v)/.075);pts.append((-1.02-.54+1.13*u,.36-1.05+1.75*v,z))
 curve('quilt stitched channel',pts,.0025,woodlight)
# pillowed shape, sewn seam
grid('pillow linen loft',(-1.04,1.165,.715),(-.44,.44),(-.27,.27),lambda u,v:.035+.17*(sin(pi*u)*sin(pi*v))**.55+.009*sin(19*u)*sin(pi*v),fabric,nx=32,ny=25)
for x in (-1.51,-.55):box('pillow underside',x,1.17,.74,.015,.55,.032,fabric,.006)
# crate under bed
box('underbed folded storage',-.98,-.31,.18,.65,.53,.30,jade)
for i in range(3):box('crate rib',-.98,-.59,.10+i*.075,.60,.025,.022,dark)
group_now('bunk')
# desk, right rear
box('worktable top',1.00,1.50,.79,1.22,.67,.065,woodlight,.015)
for x in (.43,1.55):
 for y in (1.22,1.79):box('desk leg',x,y,.395,.07,.07,.77,wood)
box('drawer carcass',1.40,1.50,.53,.42,.55,.45,wood)
for z in (.38,.53,.68):
 box('desk drawer front',1.40,1.207,z,.40,.035,.125,woodlight)
 rod('desk pull',(1.31,1.176,z),(1.48,1.176,z),.013,metal)
# stool chair w tapered legs 
box('chair seat',.89,.87,.46,.43,.43,.065,woodlight,.025)
for x in (.72,1.06):
 for y in (.70,1.04):rod('chair tapered steel leg',(x,y,.435),(x+(.72-x)*-.12,y,.04),.023,dark)
for x in (.72,1.06):rod('chair back frame',(x,.71,.46),(x,.66,.87),.023,dark)
box('chair curved back',.89,.66,.79,.41,.057,.20,woodlight,.022)
# upper shelves
for z in (1.31,1.69,2.05):box('shelf plank',1.53,1.36,z,.33,.99,.045,woodlight)
for y in (.90,1.82):
 box('vertical shelf bracket',1.53,y,1.70,.35,.035,.78,wood)
for z in (1.34,1.72):
 for i in range(8):
  h=.13+random.random()*.13;y=.94+i*.095;m=random.choice([orange,red,jade,blue,paper]);
  box('bound book',1.53,y,z+h/2,.22,.077,h,m,.005)
  box('book spine paper label',1.35,y,z+h*.55,.006,.052,.052,paper,.001)
for y in (1.02,1.28,1.54):
 cyl('tea storage can',1.54,y,2.16,.072,.17,jade,segments=24);cyl('tin lid',1.54,y,2.255,.077,.018,metal)
# desk radio 
box('shortwave radio housing',1.36,1.55,.91,.34,.18,.18,dark,.022)
box('radio speaker inset',1.29,1.45,.91,.18,.016,.12,black)
for i in range(8):box('radio ventilation slot',1.21+i*.023,1.438,.915,.008,.008,.09,metal,.001)
box('radio dial',1.43,1.437,.95,.11,.012,.038,paper)
for x in (1.40,1.48):
 o=cyl('radio dial knobs',x,1.426,.88,.023,.024,metal);o.rotation_euler.x=pi/2
rod('radio aerial',(1.51,1.61,.99),(1.62,1.73,1.27),.006,metal)
# folded journal and pencils
for i in range(4):box('exercise book',.71,1.57,.84+i*.03,.23,.31,.022,[blue,paper,red,jade][i],.004)
box('open notebook left',.68,1.30,.842,.19,.23,.016,paper,.003)
box('open notebook right',.88,1.30,.842,.19,.23,.016,paper,.003)
for j in range(10):box('notebook ruled line',.875,1.205+j*.018,.851,.14,.001,.0006,wood)
rod('pencil',(.83,1.20,.863),(.94,1.35,.863),.004,orange)
# electric fan: cage and blades, actual depth 
box('fan base',1.22,1.74,.855,.24,.19,.04,metal,.028)
rod('fan stand',(1.22,1.74,.88),(1.22,1.74,1.135),.028,dark)
for R in (.18,.154,.123,.092):
 ring('fan wire guard',1.22,1.695,1.18,R,.0035,metal,(pi/2,0,0))
for i in range(16):
 a=i*pi/8;rod('radial cage spoke',(1.22,1.69,1.18),(1.22+.18*cos(a),1.695,1.18+.18*sin(a)),.003,metal)
o=cyl('fan central hub',1.22,1.67,1.18,.035,.032,white);o.rotation_euler.x=pi/2
for i in range(3):
 a=2*pi*i/3
 o=box('fan blade',1.22+.085*cos(a),1.724,1.18+.085*sin(a),.145,.015,.065,jade,.025);o.rotation_euler.y=-a+.3
group_now('study')
# narrow kitchenette right near, running along east wall
box('kitchen worktop',1.38,-.73,.89,.59,1.62,.07,woodlight,.012)
box('kitchen cabinet',1.42,-.73,.43,.51,1.55,.80,jade)
for y in (-1.31,-.84,-.37):
 box('panelled cabinet door',1.145,y,.42,.035,.44,.66,jade)
 rod('cabinet vertical pull',(1.115,y-.14,.44),(1.115,y-.14,.60),.011,metal)
for j in range(6):
 for i in range(5):box('kitchen splash tile',1.687,-1.46+j*.25,.98+i*.15,.018,.24,.145,tile,.004)
# raised enamel sink basin: recessed dark center bordered metal
box('sink shadow recess',1.37,-.20,.928,.44,.40,.016,dark,.015)
for x in (1.15,1.58):box('sink long rim',x,-.20,.94,.036,.43,.035,metal,.008)
for y in (-.41,.01):box('sink short rim',1.37,y,.94,.45,.036,.035,metal,.008)
curve('gooseneck tap',[(1.61,-.2,.95),(1.61,-.2,1.13),(1.53,-.2,1.20),(1.40,-.2,1.17)],.016,metal)
box('portable cooking hob',1.37,-1.20,.955,.43,.52,.08,black,.024)
for y in (-1.33,-1.07):
 ring('burner concentric support',1.37,y,1.008,.095,.008,metal)
 for a in range(4):rod('burner grate',(1.37+.042*cos(a*pi/2),y+.042*sin(a*pi/2),1.018),(1.37+.11*cos(a*pi/2),y+.11*sin(a*pi/2),1.018),.010,dark)
cyl('tea kettle belly',1.37,-1.31,1.09,.108,.16,metal,.082)
cyl('tea kettle lid',1.37,-1.31,1.18,.085,.014,metal)
cyl('kettle knob',1.37,-1.31,1.196,.026,.018,black)
curve('tea kettle handle',[(1.30,-1.31,1.19),(1.31,-1.32,1.31),(1.43,-1.32,1.31),(1.45,-1.31,1.19)],.015,black)
curve('kettle spout',[(1.28,-1.31,1.10),(1.22,-1.31,1.13),(1.20,-1.31,1.21)],.024,metal)
for y in (-.86,-.72):
 cyl('ceramic tea cup',1.44,y,.974,.044,.078,cobalt,.05);cyl('tea dark surface',1.44,y,1.013,.038,.002,wood);ring('tea cup lip',1.44,y,1.017,.048,.004,white)
group_now('kitchenette')
# fabric curtains as geometric hanging folds, window width 1.8m
def curtain(cx,w,y,z,height,material):
 vs=[];fs=[];N=40;M=26
 for j in range(M+1):
  v=j/M
  for i in range(N+1):
   u=i/N;vs.append((cx+w*(u-.5)*(1+.08*v),y+.038*sin(u*10*pi)+.014*sin(v*7+u*19),z-height*v+.025*sin(u*7)*v))
 for j in range(M):
  for i in range(N):
   a=j*(N+1)+i;fs.append((a,a+1,a+N+2,a+N+1))
 me=bpy.data.meshes.new('curtain');me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new('folded hanging cloth',me);bpy.context.collection.objects.link(o);o.data.materials.append(material);mo=o.modifiers.new('cloth hem','SOLIDIFY');mo.thickness=.004
 for p in me.polygons:p.use_smooth=True
curtain(-.78,.42,1.88,2.23,1.21,blue);curtain(.83,.23,1.88,2.23,1.21,fabric)
rod('window curtain rod',(-1.07,1.87,2.25),(1.06,1.87,2.25),.018,dark)
# hung towels, hook and cloth
for i in range(3):box('wall timber pegrail',-1.685,-.87,1.82,.04,.72,.12,wood)
for y in (-1.13,-.86,-.6):rod('clothes pegs',(-1.65,y,1.83),(-1.55,y,1.87),.012,metal)
for i,m in enumerate([teal,fabric]):
 vs=[];fs=[]
 for j in range(20):
  for k in range(20):
   u=k/19;v=j/19;vs.append((-1.56+.025*cos(u*8*pi)+.055*v,-1.18+i*.46+u*.37,1.84-v*.66+.01*sin(u*7)))
 for j in range(19):
  for k in range(19):
   a=j*20+k;fs.append((a,a+1,a+21,a+20))
 me=bpy.data.meshes.new('towel');me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new('drying worker towel',me);bpy.context.collection.objects.link(o);o.data.materials.append(m)
 for p in me.polygons:p.use_smooth=True
group_now('service')
# sightline outside: actual modeled adjacent narrow opposite facade, pipe & window & wires; 4m from window
box('exterior opposing building',0,5.5,3.2,6,.30,6.5,jade)
for z in (.5,2.3,4.1):
 for x in (-2.0,0,2.0):
  box('opposite wall recess',x,5.30,z,1.25,.08,1.02,dark,.012)
  for k in range(5):box('opposite shutter slats',x,5.23,z-.4+k*.20,1.18,.04,.07,metal,.002)
for x in (-2.8,2.8):rod('outside drain pipe',(x,5.16,.0),(x,5.16,6.1),.06,dark)
for j in range(3):curve('hanging utility cables',[(-4,3.5,2.6+j*.18),(0,3.5,2.4+j*.18),(4,3.5,2.6+j*.18)],.009,dark)
group_now('window-near')
# Small authored possessions, wall dressing, plausible wear.
# Printed landscape postcard, timetable card with ruled grid; built with colored geometry (no external image).
box('photo frame',-1.665,.52,1.55,.035,.45,.34,woodlight,.003)
box('photo backing',-1.642,.52,1.55,.010,.40,.295,paper,.001)
box('photo painted sky',-1.633,.52,1.60,.006,.365,.19,blue,.001)
box('photo green foreground',-1.63,.52,1.462,.007,.365,.084,jade,.001)
for i in range(5):
 yy=.38+i*.066
 box('photo distant building',-1.628,yy,1.52,.006,.045,.065+(i%3)*.021,white,.001)
# wall calendar near desk and taped paper schedule
box('calendar',1.688,.40,1.52,.015,.32,.42,paper,.005)
box('calendar red top',1.678,.40,1.70,.009,.30,.05,red,.001)
for i in range(6):
 box('calendar row',1.678,.40,1.40+i*.047,.008,.29,.002,wood,.001)
for i in range(7):
 box('calendar column',1.678,.268+i*.044,1.52,.008,.002,.24,wood,.001)
# Sparse burnished fastener and outlet details.
for z in (.42,1.20,1.97):
 box('painted cable raceway bracket',-1.65,1.90,z,.06,.036,.12,metal)
box('dual electrical wall outlet',1.675,1.19,.96,.015,.13,.08,white,.008)
for y in (1.16,1.22):
 for z in (.945,.973):box('outlet socket',1.665,y,z,.008,.013,.019,black,.001)
curve('radio power lead',[(1.51,1.63,.90),(1.61,1.67,.82),(1.66,1.42,.90),(1.665,1.19,.945)],.004,black)
# Rug thin woven surface, irregular embroidery stripes in separate materials
box('woven bedside floor mat',-.22,.0,.023,.48,1.46,.024,teal,.008)
for j in range(21):
 y=-.68+j*.067
 box('woven reed stripe',-.22,y,.037,.44,.015,.003,woodlight if j%7==0 else blue,.001)
# Scuffed baseboard paint chips, low-profile patches at foot contact height
for i in range(18):
 y=random.uniform(-1.8,1.8); z=random.uniform(.04,.18)
 box('small wall paint rub',-1.693,y,z,.004,random.uniform(.012,.08),random.uniform(.006,.024),woodlight,.001)
group_now('dressing')
# lighting and actual views
world=bpy.context.scene.world;world.use_nodes=True;w=world.node_tree.nodes.get('Background');w.inputs[0].default_value=(.19,.28,.37,1);w.inputs[1].default_value=.35
def area(n,pos,power,size,color,target):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=n;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('window cool dawn',(-.2,2.6,2.1),380,1.15,(.54,.76,1),(0,0,.7))
area('aged warm ceiling lamp',(0,.1,2.48),85,1.05,(1,.67,.37),(0,0,0))
area('front doorway soft bounce',(0,-2.1,1.9),85,1.5,(.95,.83,.64),(0,1,1))
# lampshade, ceiling pendant
cyl('pendant enamel shade',0,0,2.40,.19,.14,white,.07)
rod('lamp cable',(0,0,2.47),(0,0,2.66),.012,dark)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.resolution_x=1440;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG';scene.render.image_settings.quality=94;scene.render.threads_mode='FIXED';scene.render.threads=2
scene.view_settings.view_transform='AgX'
def camera(pos,target,lens):
 bpy.ops.object.camera_add(location=pos);o=bpy.context.object;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.lens=lens;scene.camera=o
out=os.path.dirname(os.path.abspath(__file__))
if '--glb' in sys.argv or '--modules' in sys.argv:
 # intentionally source materials in editable Blender script; mesh export is transport preview only.
 bpy.ops.object.select_all(action='DESELECT')
 for o in bpy.data.objects:
  if o.type in {'MESH','CURVE'}:o.select_set(True)
 # Freeze material base colors for portable PBR and batch meshes by material. Keep the editable procedural shader in source.
 bpy.ops.object.convert(target='MESH')
 batches={}
 floorMats=[m for m in bpy.data.materials if m.name.startswith('floor tile ')][:6]
 for o in list(bpy.context.selected_objects):
  if o.type!='MESH' or not o.data.materials:continue
  m=o.data.materials[0]
  if m.name.startswith('floor tile '):
   idx=min(range(len(floorMats)),key=lambda i:sum((m.diffuse_color[k]-floorMats[i].diffuse_color[k])**2 for k in range(3)))
   m=floorMats[idx];o.data.materials[0]=m
  batches.setdefault((o.get('asset_module','shell'),m.name),[]).append(o)
 for (section,n),objs in batches.items():
  bpy.ops.object.select_all(action='DESELECT')
  for o in objs:o.select_set(True)
  bpy.context.view_layer.objects.active=objs[0]
  if len(objs)>1:bpy.ops.object.join()
  bpy.context.object.name=section+':'+n
  m=bpy.context.object.data.materials[0];nt=m.node_tree;pr=nt.nodes.get('Principled BSDF')
  for k in ('Base Color','Normal'):
   for link in list(pr.inputs[k].links):nt.links.remove(link)
  pr.inputs['Base Color'].default_value=m.diffuse_color
 bpy.ops.object.select_all(action='DESELECT')
 for o in bpy.data.objects:
  if o.type=='MESH':o.select_set(True)
 if '--glb' in sys.argv:
  bpy.ops.export_scene.gltf(filepath=out+'/worker-flat-v2.glb',export_format='GLB',use_selection=True,export_apply=True)
 if '--modules' in sys.argv:
  os.makedirs(out+'/modules',exist_ok=True)
  for section in sorted({x[0] for x in batches}):
   bpy.ops.object.select_all(action='DESELECT')
   for o in bpy.data.objects:
    if o.type=='MESH' and o.name.startswith(section+':'):o.select_set(True)
   bpy.ops.export_scene.gltf(filepath=out+'/modules/'+section+'.glb',export_format='GLB',use_selection=True,export_apply=True)
if '--preview' in sys.argv:
 scene.render.engine='CYCLES'
 scene.cycles.samples=24
 camera((0,-1.93,1.57),(0,1.05,1.05),22)
 scene.render.filepath=out+'/04-ceiling-v2.jpg';bpy.ops.render.render(write_still=True)
if '--render' in sys.argv:
 for name,pos,target,lens in [('01-doorway-v2',(0,-1.93,1.57),(0,1.05,1.05),22),('02-desk',(-.42,-.23,1.38),(1.11,1.33,1.27),25),('03-bed',(.75,.95,1.65),(-1.0,.12,.85),22)]:
  camera(pos,target,lens);scene.render.filepath=out+'/'+name+'.jpg';bpy.ops.render.render(write_still=True)
