"""Matched offline native-model views of an existing New Tower roof strip.
Same context meshes, same shadows, no representation as in-engine imagery.
The candidate is native Shape mesh data, decoded to material averages. Stock is
real pin joinMesh over coarse roof rows passing the native far thickness test.
"""
import bpy, math, json, sys, os
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[sys.argv.index('--')+1])
out=Path(sys.argv[sys.argv.index('--')+2])
out.mkdir(exist_ok=True)
def xyz(v):return (v[0],-v[2],v[1])
def aim(o,to):o.rotation_euler=(Vector(to)-o.location).to_track_quat('-Z','Y').to_euler()
def setup():
 bpy.ops.wm.read_factory_settings(use_empty=True)
 sc=bpy.context.scene
 sc.render.engine='CYCLES';sc.cycles.samples=int(os.environ.get('ROOF_SAMPLES','72'));sc.cycles.adaptive_threshold=.03
 # No external GPU or actual game shader. Soft sky plus directional sunlight
 # reproduce useful material and silhouette contrast consistently in both arms.
 sc.cycles.use_denoising=False;sc.render.resolution_x=1200;sc.render.resolution_y=768;sc.render.resolution_percentage=100
 sc.view_settings.view_transform='AgX';sc.view_settings.exposure=.1
 sc.world=bpy.data.worlds.new('sky');sc.world.use_nodes=True
 bg=sc.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.34,.46,.65,1);bg.inputs[1].default_value=.42
 sun=bpy.data.lights.new('Late afternoon sun','SUN');sun.energy=3.1;sun.color=(1,.79,.61);sun.angle=.035
 o=bpy.data.objects.new('Late afternoon sun',sun);sc.collection.objects.link(o);o.location=(18,-26,38);aim(o,(0,0,0))
 return sc
def getmat(cache,c,w,s):
 key=tuple(round(v,3) for v in (*c,w,s))
 if key in cache:return cache[key]
 mat=bpy.data.materials.new(str(key));mat.use_nodes=True
 n=mat.node_tree.nodes.get('Principled BSDF')
 n.inputs['Base Color'].default_value=(*c[:3],1);n.inputs['Roughness'].default_value=.86-.52*w/255;n.inputs['Metallic'].default_value=s/255
 cache[key]=mat;return mat
def import_mesh(sc,name,d,cache):
 pos,idx,norm=d['pos'],d['index'],d['norm']; c,surf,w=d['color'],d['surf'],d['wet']
 faces=[idx[i:i+3] for i in range(0,len(idx),3)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata([xyz(pos[i:i+3]) for i in range(0,len(pos),3)],[],faces);mesh.update()
 for f in mesh.polygons:f.use_smooth=True
 mesh.normals_split_custom_set_from_vertices([xyz(norm[i:i+3]) for i in range(0,len(norm),3)])
 ob=bpy.data.objects.new(name,mesh);sc.collection.objects.link(ob)
 ids={}
 for f,ix in zip(mesh.polygons,faces):
  j=ix[0];co=c[j*4:j*4+4];w0=w[j];metal=surf[j*4+3];key=(tuple(round(q,3) for q in co),w0,metal)
  if key not in ids:ids[key]=len(ids);mesh.materials.append(getmat(cache,co,w0,metal))
  f.material_index=ids[key]
 return ob
def data(name):return json.loads((root/(name+'.json')).read_text())
# Validate all 5 standalone GLB files via actual Blender import. GLTF Y up
# converts to Blender Z up, so report both native/glTF and Blender bounds.
results=[]
for path in sorted(out.glob('*.glb')):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(path))
 obs=[o for o in bpy.context.scene.objects if o.type=='MESH']
 pts=[o.matrix_world @ Vector(v) for o in obs for v in o.bound_box]
 lo=[min(x[i] for x in pts) for i in range(3)];hi=[max(x[i] for x in pts) for i in range(3)]
 d=data(path.stem);want=d['bounds'];back=[[lo[0],lo[2],-hi[1]],[hi[0],hi[2],-lo[1]]]
 count=0
 for o in obs:o.data.calc_loop_triangles();count+=len(o.data.loop_triangles)
 assert count==len(d['index'])//3,(path,count)
 assert max(abs(a-b) for v,w in zip(want,back) for a,b in zip(v,w))<2e-4,(path,want,back)
 results.append(dict(file=path.name,triangle_count=count,bounds=back,mesh_objects=len(obs)))
(out/'glb-validation.json').write_text(json.dumps(results,indent=2)+'\n')
ctx=data('context');st=data('stock');bg=data('unchanged');new=data('upgrades')
# The actual roof strip is ~33m across. All locations below are relative
# to [94,465,127]. These are **inspection cameras**, not claimed game poses.
views={
 'roof-overview':((25,19,33),(0,.4,-2),43),
 'roof-crossview':((-27,13,30),(-1,.65,-3),43),
 'roof-far':((68,32,75),(1,-1,-4),29)
}
for label,(eye,to,lens) in views.items():
 if label not in os.environ.get('ROOF_VIEWS',','.join(views.keys())).split(','):continue
 for version in ('stock','candidate'):
  if version not in os.environ.get('ROOF_VERSIONS','stock,candidate').split(','):continue
  sc=setup();cache={};import_mesh(sc,'Existing New Tower support geometry',ctx,cache)
  if version=='stock':import_mesh(sc,'Existing coarse roof rows',st,cache)
  else:
   import_mesh(sc,'Unchanged coarse roof rows',bg,cache)
   import_mesh(sc,'Proposed roof midmodels',new,cache)
  bpy.ops.object.camera_add(location=xyz(eye));cam=bpy.context.object;aim(cam,xyz(to));cam.data.lens=lens;cam.data.clip_end=1000;sc.camera=cam
  sc.render.filepath=str(root/(label+'-'+version+'.png'));bpy.ops.render.render(write_still=True)
