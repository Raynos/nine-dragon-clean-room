"""Render the three shipped GLBs under a matched studio lens, not the game."""
from pathlib import Path
from mathutils import Vector
import bpy, sys
p=Path(sys.argv[-1]).resolve()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=96;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=6;s.render.resolution_x=1300;s.render.resolution_y=690;s.render.resolution_percentage=100
s.world.color=(.21,.21,.21);s.view_settings.view_transform='AgX'
for x,name in [(-.8,'folded-paper'),(0,'hex-service'),(.8,'ribbed-bell')]:
 old=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(p/(name+'.glb')))
 a=set(bpy.data.objects)-old
 for obj in a:
  if not obj.parent or obj.parent not in a: obj.location.x+=x
 assert len([o for o in a if o.type=='MESH'])==4
def orient(obj,look):obj.rotation_euler=(Vector(look)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(pos,look,size,energy,col):
 d=bpy.data.lights.new('Studio area','AREA');d.energy=energy;d.size=size;d.color=col
 o=bpy.data.objects.new('Studio area',d);s.collection.objects.link(o);o.location=pos;orient(o,look)
light((-2,-3,2),(0,0,-.45),4,410,(1,.81,.65))
light((.4,2,1),(0,0,-.45),3,420,(.66,.78,1))
light((2,-1,.5),(0,0,-.45),2,200,(1,.92,.72))
d=bpy.data.cameras.new('Studio');c=bpy.data.objects.new('Studio',d);s.collection.objects.link(c);s.camera=c
c.location=(.10,-4,0.01);orient(c,(0,0,-.48));d.type='ORTHO';d.ortho_scale=2.82
s.render.filepath=str(p.parent/'studio.png');bpy.ops.render.render(write_still=True)
