"""Blender CPU ray-traced evidence of current actual native groups 10 and 198. 
No surrounding world, no gameplay, no imagined replacement buildings; stock/candidate camera/light identical."""
import bpy,sys,json,gzip,math,pathlib,numpy as np
from mathutils import Vector
P=pathlib.Path(sys.argv[sys.argv.index('--')+1]).resolve();W=pathlib.Path(sys.argv[sys.argv.index('--')+2]).resolve()
D=json.load(gzip.open(P/'current-native-10-198.json.gz'));S={x['piece']:x for x in json.load(gzip.open(P/'candidate-scene.json.gz'))}
def c(n):return [((n>>k)&255)/255**1 for k in (16,8,0)]
def color(n):return [(((n>>k)&255)/255)**2 for k in (16,8,0)]
def mat(name,col,steel=False):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=.63 if steel else .84;bs.inputs['Metallic'].default_value=.47 if steel else 0
 return m
def mesh(name,V,T,M,C,steel=False):
 b=bpy.data.meshes.new(name);b.from_pydata([(a,-c,b) for a,b,c in V],[],T);b.update();o=bpy.data.objects.new(name,b);bpy.context.collection.objects.link(o)
 for j,k in enumerate(C):b.materials.append(mat(name+'-'+str(j),k,steel))
 for poly,m in zip(b.polygons,M):poly.material_index=m
 return o
def set_camera(scene,center,direction,scale):
 camera=bpy.data.objects.new('same comparison lens',bpy.data.cameras.new('lens'));bpy.context.collection.objects.link(camera);scene.camera=camera
 camera.location=center+direction.normalized()*scale*2.4;camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=scale;camera.data.clip_end=1000
def area(name,center,offset,energy,size,color):
 o=bpy.data.objects.new(name,bpy.data.lights.new(name,'AREA'));bpy.context.collection.objects.link(o);o.location=center+Vector(offset);o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler();o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color
for group in ('10','198'):
 rr=[x for x in D['rows'] if x['group']==group];V=np.concatenate([np.array(x['nativeMesh']['pos']).reshape(-1,3) for x in rr]);low=V.min(axis=0);high=V.max(axis=0);center=Vector((low+high)/2);height=high[1]-low[1]
 for stage in ('stock','candidate'):
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
  bpy.context.scene.world=bpy.data.worlds.new('steel-blue studio look');w=bpy.context.scene.world;w.use_nodes=True;bg=w.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.29,.37,.47,1);bg.inputs['Strength'].default_value=.32
  scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=128;scene.cycles.use_denoising=False
  scene.render.resolution_x=1000;scene.render.resolution_y=1200;scene.render.resolution_percentage=100;scene.render.threads_mode='FIXED';scene.render.threads=4;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
  scene.view_settings.view_transform='AgX'
  # Recenter scene to avoid far world coordinate shadow precision; axes unchanged.
  for r in rr:
   steel=r['paint']['as']==19; can=S.get(r['piece'])
   if can and stage=='candidate':v=(np.array(can['V'])-np.array(center)).tolist();mesh(r['piece'],v,can['T'],can['M'],can['colors'],steel)
   else:
    v=(np.array(r['nativeMesh']['pos']).reshape(-1,3)-np.array(center)).tolist();t=np.array(r['nativeMesh']['idx']).reshape(-1,3).tolist();mesh(r['piece'],v,t,[0]*len(t),[color(D['palette'][r['paint']['tint']])],steel)
  p=Vector((0,0,0)); set_camera(scene,p,Vector((-1,-.72,-.10)),height*1.15)
  # directional key plus soft sky; geometry orientation is preserved
  key=bpy.data.objects.new('sun',bpy.data.lights.new('key','SUN'));bpy.context.collection.objects.link(key);key.rotation_euler=Vector((.48,.38,-.70)).to_track_quat('-Z','Y').to_euler();key.data.energy=2.6;key.data.angle=math.radians(8);key.data.color=(1,.91,.78)
  fill=bpy.data.objects.new('sky fill',bpy.data.lights.new('sky fill','SUN'));bpy.context.collection.objects.link(fill);fill.rotation_euler=Vector((-.6,-.62,-.4)).to_track_quat('-Z','Y').to_euler();fill.data.energy=.55;fill.data.angle=math.radians(25);fill.data.color=(.66,.78,1)
  scene.render.filepath=str(W/('isolated-'+group+'-'+stage+'.png'))
  bpy.ops.render.render(write_still=True)
