"""Current source-native coarse geometry ray context, not gameplay."""
import bpy,sys,json,gzip,math
import numpy as np
from pathlib import Path
from mathutils import Vector
P=Path(sys.argv[sys.argv.index('--')+1]); d=json.load(open(P/'route-render-manifest.json'));R=d['route']; eye=R['eyes']; origin=np.array(eye,dtype=np.float32)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=32;S.cycles.use_denoising=False;S.render.resolution_x=1280;S.render.resolution_y=800;S.render.resolution_percentage=100;S.render.image_settings.file_format='PNG';S.render.threads_mode='FIXED';S.render.threads=3
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.30,.38,.48,1);S.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.65
def C(p):return (p[0]-eye[0],-(p[2]-eye[2]),p[1]-eye[1])
mat=bpy.data.materials.new('Native packed palette, offline proxy');mat.use_nodes=True;nodes=mat.node_tree.nodes;attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='packed';b=nodes['Principled BSDF'];mat.node_tree.links.new(attr.outputs['Color'],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.86
def obj(name,pos,ix,rgba):
 m=bpy.data.meshes.new(name);m.vertices.add(len(pos));m.vertices.foreach_set('co',pos.ravel());m.loops.add(ix.size);m.loops.foreach_set('vertex_index',ix.ravel());m.polygons.add(len(ix));m.polygons.foreach_set('loop_start',np.arange(0,ix.size,3,dtype=np.int32));m.polygons.foreach_set('loop_total',np.full(len(ix),3,dtype=np.int32));m.update(calc_edges=True);m.materials.append(mat)
 ca=m.color_attributes.new(name='packed',type='FLOAT_COLOR',domain='POINT');ca.data.foreach_set('color',rgba.ravel())
 o=bpy.data.objects.new(name,m);S.collection.objects.link(o);return o
def native(prefix):
 pos=np.fromfile(P/(prefix+'-pos.bin'),dtype=np.float32).reshape(-1,3);pos=(pos-origin)[:,[0,2,1]];pos[:,1]*=-1
 ix=np.fromfile(P/(prefix+'-idx.bin'),dtype=np.uint32).reshape(-1,3);rgba=np.fromfile(P/(prefix+'-rgba.bin'),dtype=np.float32).reshape(-1,4)
 return obj(prefix,pos,ix,rgba)
stock=native('route-stock');new=native('route-trial')
# Same stock tower opening-mask projection in both arms; no synthetic city embellishment.

source=json.load(gzip.open(sys.argv[sys.argv.index('--')+2]));verts=[];faces=[];colors=[]
for f in source['targets'][0]['fronts']:
 x,y,z=f['at'];a=math.radians(f['turn']);c=math.cos(a);s=math.sin(a)
 def at(u,v,depth=.004):return C([x+u*c+s*depth,y+v,z-u*s+c*depth])
 for w in f['nominalWindows']:
  l,b,r,t=w['rect'];lit=w['light'];hue=w['hue'];n=len(verts)
  verts.extend([at(l,b),at(r,b),at(r,t),at(l,t)]);faces.extend([(n,n+1,n+2),(n,n+2,n+3)]);colors.extend([(.021+hue[0]*lit*.18,.021+hue[1]*lit*.18,.021+hue[2]*lit*.18,1)]*4)
window=obj('Stock nominal painted aperture proxy on exact target faces',np.array(verts,dtype=np.float32),np.array(faces,dtype=np.uint32),np.array(colors,dtype=np.float32))
def orient(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def sun(name,power,col,p,t):
 l=bpy.data.lights.new(name,'SUN');l.energy=power;l.color=col;l.angle=.08;o=bpy.data.objects.new(name,l);S.collection.objects.link(o);o.location=p;orient(o,t)
sun('Matched late daylight',2.7,(1,.87,.72),(80,-100,120),(0,0,0));sun('Matched sky fill',.50,(.55,.72,1),(-50,100,75),(0,0,0))
cam=bpy.data.cameras.new('Current source route exact lens');o=bpy.data.objects.new(cam.name,cam);S.collection.objects.link(o);S.camera=o;cam.sensor_fit='VERTICAL';cam.angle_y=math.radians(R['fov']);cam.clip_start=.1;cam.clip_end=2400;o.location=C(eye);orient(o,C(R['target']))
for name,enable in [('route-stock',False),('route-trial',True)]:
 new.hide_render=not enable;S.render.filepath=str(P/(name+'.png'));bpy.ops.render.render(write_still=True)
