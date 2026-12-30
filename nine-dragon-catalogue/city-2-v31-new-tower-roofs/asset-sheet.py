"""A supplementary contact sheet of the actual five imported GLB meshes."""
import bpy,sys
from pathlib import Path
from mathutils import Vector
src=Path(sys.argv[sys.argv.index('--')+1])
dst=Path(sys.argv[sys.argv.index('--')+2])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=56;scene.cycles.adaptive_threshold=.028
scene.cycles.use_denoising=False;scene.render.resolution_x=1480;scene.render.resolution_y=680;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.25
scene.world=bpy.data.worlds.new('ambient');scene.world.use_nodes=True
n=scene.world.node_tree.nodes['Background'];n.inputs[0].default_value=(.26,.34,.45,1);n.inputs[1].default_value=.42
models=[('tank',-11),('tanks',-7),('hut',-1.8),('two-huts',4.5),('pavilion',11.4)]
for name,x in models:
 old=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(src/(name+'.glb')))
 objs=[o for o in scene.objects if o not in old]
 # One source mesh in each GLB. Preserve all transforms/geometry, arrange only for display.
 for o in objs:
  if o.parent not in objs:o.location.x+=x
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.006))
m=bpy.data.materials.new('neutral display base');m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(.11,.12,.125,1);n.inputs['Roughness'].default_value=.88;bpy.context.object.data.materials.append(m)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,pos,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;aim(o,(0,0,1.8))
light('broad key',(-8,-13,20),6400,18,(1,.81,.62))
light('sky fill',(10,12,16),7100,16,(.62,.8,1))
light('front fill',(0,-16,10),2400,15,(.9,.94,1))
bpy.ops.object.camera_add(location=(0,-36,15));cam=bpy.context.object;aim(cam,(0,0,2.1));cam.data.type='ORTHO';cam.data.ortho_scale=31.5;scene.camera=cam
scene.render.filepath=str(dst);bpy.ops.render.render(write_still=True)
