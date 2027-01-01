import bpy,math,json,pathlib,sys
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[1];M=root/'models';Q=root/'model-source';R=root/'model-renders';R.mkdir(exist_ok=True)
asset=json.load(open(M/'model-validation.json'))['assets']
def setup():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for m in bpy.data.meshes:
  if m.users==0:bpy.data.meshes.remove(m)
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.use_denoising=False;s.render.resolution_x=450;s.render.resolution_y=310;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.film_transparent=False
 s.render.threads_mode='FIXED';s.render.threads=4
 s.world.color=(.25,.26,.28)
 s.view_settings.view_transform='AgX'
 return s
def xyz(a):return (a[0],-a[2],a[1])
def mat_floor():
 m=bpy.data.materials.new('model stage');m.diffuse_color=(.14,.16,.17,1);return m
def add_floor(scale):
 bpy.ops.mesh.primitive_plane_add(size=scale*7,location=(0,0,-.025));bpy.context.object.data.materials.append(mat_floor())
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,where,power,size,c):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=c;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=where;aim(o,(0,0,.7));return o
def camera(scale,center):
 # matched orthographic same view for stock and candidate; models kept in exact metres.
 D=bpy.data.cameras.new('inspection');D.type='ORTHO';D.ortho_scale=scale
 o=bpy.data.objects.new('inspection',D);bpy.context.collection.objects.link(o);o.location=Vector(center)+Vector((4.2,-6.0,4.0))*2;aim(o,center);bpy.context.scene.camera=o
def stock_obj(name):
 j=json.load(open(Q/(name+'-stock.json')));v=[xyz(j['pos'][i:i+3])for i in range(0,len(j['pos']),3)];f=[j['index'][i:i+3]for i in range(0,len(j['index']),3)]
 mesh=bpy.data.meshes.new('stock source');mesh.from_pydata(v,[],f);mesh.update()
 ob=bpy.data.objects.new('stock source',mesh);bpy.context.collection.objects.link(ob)
 col=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
 for i,c in enumerate(col.data):
  a=j['color'][i*4:i*4+4];c.color=((a[0]/255)**2.2,(a[1]/255)**2.2,(a[2]/255)**2.2,1)
 m=bpy.data.materials.new('Original palette');m.use_nodes=True;nd=m.node_tree.nodes.new('ShaderNodeVertexColor');nd.layer_name='Color';bs=m.node_tree.nodes.get('Principled BSDF');m.node_tree.links.new(nd.outputs['Color'],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.87;mesh.materials.append(m)
 return ob
def bounds_objs(obs):
 points=[]
 for o in obs:
  if o.type!='MESH':continue
  for x in o.bound_box:points.append(o.matrix_world@Vector(x))
 return ([min(v[k]for v in points)for k in range(3)],[max(v[k]for v in points)for k in range(3)])
results=[]
for a in asset:
 name=pathlib.Path(a['file']).stem;lo,hi=a['sourceEnvelope']['min'],a['sourceEnvelope']['max'];ctr=xyz([(x+y)/2 for x,y in zip(lo,hi)]);dims=[y-x for x,y in zip(lo,hi)];size=max(dims)*1.48
 for mode in ['stock','candidate']:
  s=setup()
  if mode=='stock':obs=[stock_obj(name)]
  else:
   before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(M/a['file']));obs=[o for o in bpy.data.objects if o not in before and o.type=='MESH'];assert obs
   tris=sum(len(o.data.polygons)for o in obs);assert tris==a['candidateTriangles'],(name,tris,a['candidateTriangles'])
   bb=bounds_objs(obs);expected=([a['localBounds']['min'][0],-a['localBounds']['max'][2],a['localBounds']['min'][1]],[a['localBounds']['max'][0],-a['localBounds']['min'][2],a['localBounds']['max'][1]])
   delta=max(abs(v-w)for p,q in zip(bb,expected)for v,w in zip(p,q));assert delta<1e-5,(name,bb,expected,delta)
   results.append({'file':a['file'],'importedTriangles':tris,'axisMappedBounds':bb,'maxBoundsDeltaM':delta})
  add_floor(size);camera(size,ctr)
  light('key',(4,-4,7),1400,6,(1.0,.88,.74));light('fill',(-5,-2,4),900,5,(.72,.84,1));light('rim',(1,5,6),1700,4,(.87,.95,1))
  s.render.filepath=str(R/(name+'-'+mode+'.png'));bpy.ops.render.render(write_still=True)
 json.dump(results,open(R/'blender-import-validation.json','w'),indent=2)
