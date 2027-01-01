"""Matched offline native-geometry review, NOT gameplay or final game lighting."""
import bpy,sys,json,math,pathlib
from mathutils import Vector
root=pathlib.Path(sys.argv[sys.argv.index('--')+1]);wide='wide' in sys.argv[sys.argv.index('--')+2:];backed='backed' in sys.argv[sys.argv.index('--')+2:];ctx=json.loads((root/('bridge-full-context.json' if wide else 'bridge-context.json')).read_text());native=json.loads((root/('native-backed.json' if backed else 'native-models.json')).read_text())
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.adaptive_threshold=.06;scene.cycles.use_denoising=False
scene.render.resolution_x=1300;scene.render.resolution_y=760;scene.render.resolution_percentage=100
scene.render.threads_mode='FIXED';scene.render.threads=4
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.1
world=bpy.data.worlds.new('Slate blue daylight');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.28,.37,.52,1);world.node_tree.nodes['Background'].inputs[1].default_value=.42
def R(p):return (p[0]-180,136-p[2],p[1]-247)
def orient(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
materials={}
def mat(tint,kind):
 key=(tint,kind)
 if key in materials:return materials[key]
 c=ctx['palette'][tint];rgb=tuple(max(.012,((c>>off&255)/255.)**2.2) for off in [16,8,0])
 m=bpy.data.materials.new('Palette %d / paint %d'%key);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links
 bs=n.get('Principled BSDF');bs.inputs['Roughness'].default_value=.83 if kind!=38 else .59;bs.inputs['Metallic'].default_value=.35 if kind==38 else 0
 tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=2.7;tex.inputs['Detail'].default_value=2.;tex.inputs['Roughness'].default_value=.68
 r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.18;r.color_ramp.elements[1].position=.82;r.color_ramp.elements[0].color=(*(v*.78 for v in rgb),1);r.color_ramp.elements[1].color=(*(min(.94,v*1.27) for v in rgb),1)
 tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Generated'],tex.inputs['Vector']);l.new(tex.outputs['Fac'],r.inputs['Fac']);l.new(r.outputs['Color'],bs.inputs['Base Color']);materials[key]=m;return m
def meshobj(name,verts,faces,keys):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 index={}
 for poly,k in zip(mesh.polygons,keys):
  if k not in index:index[k]=len(index);mesh.materials.append(mat(*k))
  poly.material_index=index[k]
 o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);return o
# Native packed FAR boxes only. Adjacent context is identical in both frames.
def stockgroup(rows,name):
 verts=[];faces=[];keys=[]
 for r in rows:
  x,y,z=r['center'];hx,hy,hz=r['half'];q=r['rot'];c=1-2*q['y']**2;si=2*q['y']*q['w']
  if not r['far']:continue
  base=len(verts)
  for ix,iy,iz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
   a=ix*hx;b=iz*hz;verts.append(R((x+c*a+si*b,y+iy*hy,z-si*a+c*b)))
  faces.extend([[base+j for j in f] for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])
  paint=r['paint'] or {'tint':0,'as':0};keys.extend([(paint['tint'],paint['as'])]*6)
 return meshobj(name,verts,faces,keys)
target=next(r['nth'] for r in ctx['rawBridge'] if r.get('of')=='310')
stockgroup([x for x in ctx['context'] if x['row']!=target],'Unchanged native packed far context')
stock=stockgroup([x for x in ctx['context'] if x['row']==target],'Original far bridge row '+str(target))
p=native['candidate'];pos=p['pos'];at=p['at'];norm=p['nrm'];paint=p['paint'];idx=p['idx']
verts=[R(tuple(at[k]+pos[i+k] for k in range(3))) for i in range(0,len(pos),3)]
faces=[idx[i:i+3] for i in range(0,len(idx),3)]
keys=[(paint[f[0]*3],norm[f[0]*4+3]&127) for f in faces];# kind is Int8 packed, strip high bit
trial=meshobj('Source-near reconstruction: far-only candidate',verts,faces,keys)
sun=bpy.data.lights.new('Morning raking sun','SUN');sun.energy=2.1;sun.angle=.24;sun.color=(1,.79,.61);o=bpy.data.objects.new('sun',sun);scene.collection.objects.link(o);o.location=R((145,315,217));orient(o,R((180,247,136)))
rim=bpy.data.lights.new('Cool sky fill','SUN');rim.energy=.65;rim.angle=.35;rim.color=(.69,.83,1);o=bpy.data.objects.new('rim',rim);scene.collection.objects.link(o);o.location=R((236,286,112));orient(o,R((180,247,136)))
area=bpy.data.lights.new('Diffuse sky bounce','AREA');area.energy=10000;area.shape='DISK';area.size=28;area.color=(.77,.85,1);o=bpy.data.objects.new('bounce',area);scene.collection.objects.link(o);o.location=R((181,228,172));orient(o,R((181,248,136)))
d=bpy.data.cameras.new('Fixed art review camera');cam=bpy.data.objects.new('Camera',d);scene.collection.objects.link(cam);scene.camera=cam;d.sensor_fit='VERTICAL';d.clip_start=.1;d.clip_end=800
# A fixed cutaway review lens looking upward from the seaward side. Not a claim of accessible position.
def shot(name,eye,look,fov):
 cam.location=R(eye);orient(cam,R(look));d.angle_y=math.radians(fov)
 for label,show in [('stock',False),('trial',True)]:
  stock.hide_render=show;trial.hide_render=not show;scene.render.filepath=str((root/(name+'-'+('backed' if show and backed else label)+'.png')).resolve())
  if not pathlib.Path(scene.render.filepath).exists():bpy.ops.render.render(write_still=True)
if wide:
 shot('03-cross-district',(182,203,242),(183,248,136),58)
else:
 shot('01-bridge',(183,226,181),(184,248,136),34)
 if not backed:shot('02-distance',(182,203,242),(183,248,136),20)
