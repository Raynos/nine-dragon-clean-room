"""Render actual native New Tower packed mesh, using CPU material approximation; not the game renderer."""
import bpy,json,sys,math
from pathlib import Path
from mathutils import Vector
src=Path(sys.argv[sys.argv.index('--')+1]);atlas=Path(sys.argv[sys.argv.index('--')+2]);out=Path(sys.argv[sys.argv.index('--')+3])
out.mkdir(exist_ok=True,parents=True)
d=json.loads(src.read_text());uvmap={(x['row'],x['face']):x['uv'] for x in json.loads((atlas/'uv.json').read_text())}
def v(xyz):return (xyz[0],-xyz[2],xyz[1])
def aim(o,at):o.rotation_euler=(Vector(v(at))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=96;sc.cycles.use_denoising=False;sc.cycles.adaptive_threshold=.025;sc.cycles.max_bounces=2;sc.cycles.diffuse_bounces=1;sc.cycles.glossy_bounces=1
sc.render.resolution_x=1200;sc.render.resolution_y=750;sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new('Dusk studio');sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.12,.16,.23,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.5
sc.view_settings.view_transform='AgX';sc.view_settings.exposure=-.25
# Native vertices and quads; explicit own-face atlas.
verts=[];polys=[];fdata=[]
for f in d['faces']:
 i=len(verts);verts.extend([v(p) for p in f['pos']]);polys.append((i,i+1,i+2,i+3));fdata.append(f)
mesh=bpy.data.meshes.new('Native packed ring');mesh.from_pydata(verts,[],polys);mesh.update()
o=bpy.data.objects.new('Owner2700 packed box quads',mesh);sc.collection.objects.link(o)
uv=mesh.uv_layers.new(name='Native outward atlas')
m=bpy.data.materials.new('Outer face material approximation');m.use_nodes=True
nt=m.node_tree;p=nt.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.83;p.inputs['Emission Strength'].default_value=3
def tex(name):
 a=nt.nodes.new('ShaderNodeTexImage');a.image=bpy.data.images.load(str(atlas/(name+'.png')));a.image.colorspace_settings.name='Non-Color';a.interpolation='Linear';return a
base=tex('stock-color');em=tex('stock-emission');nt.links.new(base.outputs['Color'],p.inputs['Base Color']);nt.links.new(em.outputs['Color'],p.inputs['Emission Color'])
mesh.materials.append(m)
mats={};mat_data={}
for f in fdata:
 key=f['tint'];if_outer=(f['row'],f['face']) in uvmap
 if not if_outer and key not in mats:
  ma=bpy.data.materials.new('native palette '+str(key));ma.use_nodes=True
  rgb=d['palette'][key] if key<len(d['palette']) else 0x777777
  c=tuple(min(.85,((rgb>>a)&255)**2/255**2*1.2) for a in (16,8,0))
  mn=ma.node_tree.nodes.get('Principled BSDF');mn.inputs['Base Color'].default_value=(*c,1);mn.inputs['Roughness'].default_value=.9
  mats[key]=len(mesh.materials);mesh.materials.append(ma)
for poly,f in zip(mesh.polygons,fdata):
 coords=uvmap.get((f['row'],f['face']))
 poly.material_index=0 if coords else mats[f['tint']]
 if coords:
  for i,li in enumerate(poly.loop_indices):uv.data[li].uv=coords[i]
def sun(name,direction,energy,color):
 x=bpy.data.lights.new(name,'SUN');x.energy=energy;x.angle=.15;x.color=color
 ob=bpy.data.objects.new(name,x);sc.collection.objects.link(ob)
 ob.location=v(direction);aim(ob,[120,355,140])
sun('Evening key',[-220,680,-110],1.3,(1,.79,.61))
sun('Sky fill',[390,510,300],.32,(.64,.79,1))
camd=bpy.data.cameras.new('Native ring inspection');cam=bpy.data.objects.new('Native ring inspection',camd);sc.collection.objects.link(cam);sc.camera=cam
camd.sensor_fit='VERTICAL';camd.clip_start=.2;camd.clip_end=1200
# First is source-derived camera estimate, not recovered pose. Second and third are explicitly inspection lenses.
cameras=[('beyond4',[-3.581,280.265,-5.097],[46,266.35,80.66],52),
 ('overview',[-65,397,-115],[120,355,140],44),
 ('reverse',[290,405,370],[120,358,140],46)]
for name,eye,target,lens in cameras:
 cam.location=v(eye);aim(cam,target);camd.angle_y=math.radians(lens)
 for arm in ('stock','both'):
  if arm=='stock':base.image=bpy.data.images.get('stock-color.png');em.image=bpy.data.images.get('stock-emission.png')
  else:
   base.image=bpy.data.images.get('stone-color.png') or bpy.data.images.load(str(atlas/'stone-color.png'));base.image.colorspace_settings.name='Non-Color'
   em.image=bpy.data.images.get('lamps-emission.png') or bpy.data.images.load(str(atlas/'lamps-emission.png'));em.image.colorspace_settings.name='Non-Color'
  sc.render.filepath=str(out/f'{name}-{arm}.png');bpy.ops.render.render(write_still=True)
