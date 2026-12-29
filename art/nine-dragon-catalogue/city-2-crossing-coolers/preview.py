"""Inspect the actual exported GLBs, not an in-engine screenshot."""
from pathlib import Path
from mathutils import Vector
import bpy, sys
p=Path(sys.argv[-1]).resolve()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=72;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=6;s.render.resolution_x=1320;s.render.resolution_y=680;s.render.resolution_percentage=100
s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=86
s.world.color=(.31,.31,.31);s.view_settings.view_transform='AgX'
for x,name in [(-2.2,'crossing-coolers-near'),(2.2,'crossing-coolers-mid')]:
 old=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(p/(name+'.glb')))
 a=set(bpy.data.objects)-old
 for o in a:
  if o.parent not in a:o.location.x+=x
 assert len([o for o in a if o.type=='MESH'])==6
bpy.ops.mesh.primitive_plane_add(size=200)
ground=bpy.context.object
mat=bpy.data.materials.new('Studio floor');mat.diffuse_color=(.084,.104,.12,1);ground.data.materials.append(mat)
def aim(o,target):
 o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(at,target,size,energy,c):
 d=bpy.data.lights.new('Studio light','AREA');d.size=size;d.energy=energy;d.color=c
 o=bpy.data.objects.new('Studio light',d);s.collection.objects.link(o);o.location=at;aim(o,target)
light((-2,-4,6),(0,0,.55),5,1450,(1,.86,.68))
light((.7,3,4),(0,0,.45),6,1700,(.62,.75,1))
light((4,-2,2),(0,0,.55),5,440,(.82,.9,1))
d=bpy.data.cameras.new('Same lens');c=bpy.data.objects.new('Same lens',d);s.collection.objects.link(c);s.camera=c
c.location=(1.5,-9,4)
aim(c,(0,0,.45));d.type='ORTHO';d.ortho_scale=9
s.render.filepath=str(p/'studio.webp')
bpy.ops.render.render(write_still=True)
