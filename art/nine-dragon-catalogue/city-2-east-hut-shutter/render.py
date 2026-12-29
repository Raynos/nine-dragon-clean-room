"""Isolated native mesh comparison, not a screenshot or a game shader match."""
import bpy,json,sys
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[-1]).resolve()
all=json.loads((root/'models.json').read_text())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=84;s.cycles.use_denoising=False
s.render.resolution_x=750;s.render.resolution_y=470;s.render.resolution_percentage=100
s.render.threads_mode='FIXED';s.render.threads=6
s.world.color=(.21,.21,.21);s.view_settings.view_transform='AgX'
def mat(name,c,attr=False):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;k=n.get('Principled BSDF')
 k.inputs['Base Color'].default_value=(*c,1);k.inputs['Roughness'].default_value=.88
 if attr:
  t=n.new('ShaderNodeVertexColor');t.layer_name='T';m.node_tree.links.new(t.outputs['Color'],k.inputs['Base Color'])
 return m
def obj(n,data,m):
 p=data['p'];idx=data['i'];v=[(p[i],-p[i+2],p[i+1]) for i in range(0,len(p),3)]
 me=bpy.data.meshes.new(n);me.from_pydata(v,[],[idx[i:i+3] for i in range(0,len(idx),3)]);me.update();o=bpy.data.objects.new(n,me);s.collection.objects.link(o);me.materials.append(m)
 if 'c' in data:
  a=me.color_attributes.new(name='T',type='FLOAT_COLOR',domain='POINT')
  for k,c in zip(a.data,data['c']):k.color=(*[min(.95,max(.014,x)) for x in c],1.)
 return o
native=mat('Mean scan colors',(.5,.5,.5),True)
body=obj('same structural boxes',all['solid'],mat('Approx. stock concrete',(.26,.219,.171)))
old=obj('stock detail',all['stock'],native);new=obj('trial detail',all['trial'],native)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.006));bpy.context.object.data.materials.append(mat('QA ground',(.108,.121,.13)))
def orient(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(n,pos,target,power,size,col):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.size=size;d.color=col
 o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=pos;orient(o,target)
lamp('Warm soft main',(-5,1.8,6),(0,0,1.3),1050,4.5,(1,.83,.62))
lamp('Cool fill',(-2,-6,3),(0,0,1.3),450,5,(.62,.80,1))
lamp('Roof rim',(3,1,5),(0,0,1.3),520,3,(1,.70,.46))
d=bpy.data.cameras.new('QA camera');c=bpy.data.objects.new('QA camera',d);s.collection.objects.link(c);s.camera=c
for j,(pos,target,lens) in enumerate([((-7.4,2.8,2.4),(0,0,1.7),52),((-6.3,-5.8,2.8),(-.10,0,1.65),60)]):
 c.location=pos;orient(c,target);d.lens=lens
 for variant in ('stock','trial'):
  old.hide_render=variant!='stock';new.hide_render=variant!='trial'
  s.render.filepath=str(root/f'{variant}-{j}.png');bpy.ops.render.render(write_still=True)
