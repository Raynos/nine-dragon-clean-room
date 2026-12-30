"""Offline stock native far box + nominal mask PBR proxy versus exact native trial shape.
Matched source Market eye, re-aimed crop and fixed lighting. Not a live game screenshot."""
import bpy,math,sys,pathlib,json,gzip,collections
from mathutils import Vector, Quaternion
root=pathlib.Path(sys.argv[sys.argv.index('--')+1]);out=pathlib.Path(sys.argv[sys.argv.index('--')+2]);out.mkdir(parents=True,exist_ok=True)
planes='planes' in sys.argv[sys.argv.index('--')+3:];d=json.load(gzip.open(root/'source-native.json.gz'));nom=json.load(open(root/'nominal-mask.json'));n=json.load(gzip.open(root/('far-planes.json.gz' if planes else 'native-scene.json.gz')))
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=48;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.04;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=1;s.cycles.use_denoising=False
s.render.resolution_x=1100;s.render.resolution_y=1420;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.threads_mode='FIXED';s.render.threads=3;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=bpy.data.worlds.new('Source proxy cloudy sky');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.33,.42,.55,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.62
ORIGIN=(-224.882,277.45,115.494)
def R(p):return (p[0]-ORIGIN[0],-(p[2]-ORIGIN[2]),p[1]-ORIGIN[1])
def orient(o,p):o.rotation_euler=(Vector(R(p))-o.location).to_track_quat('-Z','Y').to_euler()
materials={}
def mat(key,rgb,rough=.8,emit=0,noise=True):
 if key in materials:return materials[key]
 m=bpy.data.materials.new(str(key));m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Emission Color'].default_value=(*rgb,1);bs.inputs['Emission Strength'].default_value=emit
 if noise:
  tx=n.new('ShaderNodeTexNoise');tx.inputs['Scale'].default_value=1.9;tx.inputs['Detail'].default_value=3.;tx.inputs['Roughness'].default_value=.75
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.07;ramp.color_ramp.elements[1].position=.93;ramp.color_ramp.elements[0].color=(*(v*.75 for v in rgb),1);ramp.color_ramp.elements[1].color=(*(min(.94,v*1.24) for v in rgb),1)
  tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Object'],tx.inputs['Vector']);l.new(tx.outputs['Fac'],ramp.inputs['Fac']);l.new(ramp.outputs['Color'],bs.inputs['Base Color'])
 materials[key]=m;return m
def emit_mesh(name,verts,faces,mi,ms):
 if not faces:return None
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 for m in ms:mesh.materials.append(m)
 for p,i in zip(mesh.polygons,mi):p.material_index=i
 ob=bpy.data.objects.new(name,mesh);s.collection.objects.link(ob);return ob
v=[];f=[];mi=[];ml=[];mk={};ctx=0
def put(r):
 global ctx
 hx,hy,hz=r['half'];i=len(v);q=r['rot'];q=Quaternion((q['w'],q['x'],q['y'],q['z']));c=Vector(r['center'])
 for x,y,z in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
  if r['hull']:
   j=((x>0)+2*(y>0)+4*(z>0))*3;p=r['hull'][j:j+3]
  else:p=(hx*x,hy*y,hz*z)
  v.append(R(q@Vector(p)+c))
 f.extend(tuple(i+a for a in face) for face in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
 p=r['paint'] or {'as':0,'tint':0};code=d['palette'][p['tint']];rgb=tuple(max(.045,min(.93,((code>>off&255)/255.)**2*1.10)) for off in [16,8,0]);key=(p['tint'],p['as'])
 if key not in mk:mk[key]=len(ml);ml.append(mat(('stock',*key),rgb,.82))
 mi.extend([mk[key]]*6);ctx+=1
for r in d['rows']:
 if not r['far'] or r['inside']:continue
 if r['piece']=='21879' or math.hypot(r['center'][0]-ORIGIN[0],r['center'][2]-ORIGIN[2])<45:put(r)
emit_mesh('Exact current packed far geometry — local context',v,f,mi,ml)
# Stock nominal panes remain identical in both renders. These are planar PBR approximations of
# the current source mask (not the actual game shader). No additional openings or apartment scenes.
v=[];f=[];mi=[];ml=[mat('reveal',(.055,.062,.06),.82,noise=False),mat('dark window',(.021,.031,.044),.46,noise=False),mat('shutter',(.11,.19,.15),.8,noise=False),mat('warm window',(.42,.24,.085),.52,.30,False),mat('cool window',(.15,.25,.36),.55,.20,False),mat('frame',(.10,.12,.11),.76,noise=False),mat('painted opaque rail',(.24,.26,.24),.74,noise=False)]
for ff in d['targets'][0]['fronts']:
 a=math.radians(ff['turn']);ca,si=math.cos(a),math.sin(a);ax,ay,az=ff['at']
 def rect(x0,y0,x1,y1,z,k):
  if x1<=x0 or y1<=y0:return
  i=len(v);v.extend(R((ax+ca*x+si*z,ay+y,az-si*x+ca*z)) for x,y in [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]);f.append((i,i+1,i+2,i+3));mi.append(k)
 for q in nom[ff['id']]['windows']:
  l,b,r,t=q['rect'];w=r-l;h=t-b;kind=q['kind'];lit=q['behind']['lit'];hue=q['behind']['hue'];e=min(.075,w*.12,h*.12)
  rect(l,b,r,t,.006,0);rect(l+e,b+e,r-e,t-e,.011,2 if kind=='shutters' else 3 if lit>.5 and hue[0]>.8 else 4 if lit>.5 else 1)
  if kind=='wide':
   for a0 in (1/3,2/3):rect(l+w*a0-.025,b+e,l+w*a0+.025,t-e,.013,5)
  elif kind=='barred':
   for a0 in (1/4,2/4,3/4):rect(l+w*a0-.025,b+e,l+w*a0+.025,t-e,.013,5)
  elif kind=='balcony':rect(l,b,r,b+h*.32,.014,6)
emit_mesh('Stock packed nominal aperture proxy',v,f,mi,ml)
# Render exact Shape emitted triangle geometry, using native tint bytes as PBR proxy.
v=[];f=[];mi=[];ml=[];mk={}
for r in n['rows']:
 start=len(v);pos=r['position'];tint=r['tint'];ind=r['index']
 for i in range(0,len(pos),3):v.append(R(pos[i:i+3]))
 for a,b,c in zip(ind[0::3],ind[1::3],ind[2::3]):
  key=tuple(tint[a*4:a*4+4]);f.append((start+a,start+b,start+c))
  if key not in mk:
   rgb=tuple(min(.93,max(.025,x/127.5)) for x in key[:3]);mk[key]=len(ml);ml.append(mat(('candidate',key),rgb,.78))
  mi.append(mk[key])
trial=emit_mesh('Exact source-native candidate — 268 fitted relief modules',v,f,mi,ml)
for name,power,col,pos in [('warm lateral key',2.3,(1,.82,.65),(-180,340,55)),('cool reflected daylight',.30,(.62,.77,1),(-160,315,195))]:
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=col;l.angle=.13;o=bpy.data.objects.new(name,l);s.collection.objects.link(o);o.location=R(pos);orient(o,ORIGIN)
ca=bpy.data.cameras.new('Actual Market eye, re-aimed 18° crop');cam=bpy.data.objects.new('Source camera',ca);s.collection.objects.link(cam);s.camera=cam;ca.sensor_fit='VERTICAL';ca.angle=math.radians(18.5);ca.clip_start=.05;ca.clip_end=600;cam.location=R((5.6,228.6,87.4));orient(cam,ORIGIN)
for name,enable in ([('planes',True)] if planes else [('stock',False),('trial',True)]):
 trial.hide_render=not enable;s.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
print('Source context far boxes',ctx,'exact candidate triangles',len(n['rows'][0]['index'])//3)
