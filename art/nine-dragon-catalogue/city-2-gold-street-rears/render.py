"""Isolated native Shape fixture comparison; no district visibility or actual gameplay."""
import json, bpy, math
from pathlib import Path
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False
s.render.resolution_x=720;s.render.resolution_y=450;s.render.resolution_percentage=100
s.render.threads_mode='FIXED';s.render.threads=6
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.21,.25,.31,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.45
s.view_settings.view_transform='AgX'
def R(p): return (p[0]+167,-p[2]-100,p[1]-345)
def V(p):return (p[0],-p[2],p[1])
def material():
 m=bpy.data.materials.new('Scan means and source vertex tint');m.use_nodes=True
 n=m.node_tree.nodes;attr=n.new('ShaderNodeVertexColor');attr.layer_name='C'
 m.node_tree.links.new(attr.outputs['Color'],n.get('Principled BSDF').inputs['Base Color'])
 n.get('Principled BSDF').inputs['Roughness'].default_value=.72
 return m
mat=material()
def chunk(a,n):return [a[i:i+n] for i in range(0,len(a),n)]
def wnd(v):
 b=tuple(v.get('colour') or [.92,.69,.44]);q=min(1,v['lit']*.67)
 m=bpy.data.materials.new('Pane proxy');m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=tuple((1-q)*k+q*b[i]*.52 for i,k in enumerate([.035,.051,.062]))+(1,)
 p.inputs['Emission Color'].default_value=(*b,1);p.inputs['Emission Strength'].default_value=q*.40
 return m
def make(arm):
 pack=json.loads(Path(f'{arm}-shapes.json').read_text()); names=[]
 for f in pack['trial']:
  attr=lambda k:chunk(f['attrs'][k]['array'],f['attrs'][k]['stride'])
  p=attr('position')
  m=bpy.data.meshes.new(str(f['seed'])); m.from_pydata([R(v) for v in p],[],chunk(f['index'],3));m.update()
  col=m.color_attributes.new(name='C',type='FLOAT_COLOR',domain='POINT')
  for t,v,u in zip(col.data,attr('aTint'),attr('aSurf')):
   scan=pack['scans'][u[0]]['mean'] if u[0]!=255 else [1,1,1]
   t.color=[min(1,scan[i]*(v[i]/127.5)) for i in range(3)]+[1]
  m.normals_split_custom_set_from_vertices([V([n/127 for n in a[:3]]) for a in attr('normal')])
  for poly in m.polygons:poly.use_smooth=True
  obj=bpy.data.objects.new(str(f['seed']),m);s.collection.objects.link(obj);m.materials.append(mat);names.append(obj)
  for pane in f['panes']:
   u=Vector(pane['right'])*pane['wide'];v=Vector(pane['up'])*pane['tall'];o=Vector(pane['at'])
   n=bpy.data.meshes.new('source opening')
   n.from_pydata([R(t) for t in [o,o+u,o+u+v,o+v]],[],[(0,1,2,3)])
   n.materials.append(wnd(pane));ob=bpy.data.objects.new('pane proxy',n);s.collection.objects.link(ob);names.append(ob)
 return names
stock,on=make('stock'),make('on')
def orient(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
sun=bpy.data.lights.new('Raking dusk key','SUN');sun.energy=1.8;sun.angle=.13;sun.color=(1,.86,.72)
light=bpy.data.objects.new('Raking dusk key',sun);s.collection.objects.link(light);light.location=(-12,-6,6);orient(light,(0,0,-2))
d=bpy.data.cameras.new('Fixed camera');c=bpy.data.objects.new('Fixed camera',d);s.collection.objects.link(c);s.camera=c
for i,(pos,focus,lens) in enumerate([((-24,23,12),(0,-.8,2),47),((-30,4,5),(-.1,-.2,3),50)]):
 c.location=pos;orient(c,focus);d.lens=lens
 for label,visible,hide in [('stock',stock,on),('trial',on,stock)]:
  for o in visible:o.hide_render=False
  for o in hide:o.hide_render=True
  s.render.filepath=str(Path(f'{label}-{i}.png').resolve())
  bpy.ops.render.render(write_still=True)
