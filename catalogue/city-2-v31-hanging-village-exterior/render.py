"""Matched offline native-model views of existing Hanging Village housing surfaces.
Same context meshes, same shadows, no representation as in-engine imagery.
The candidate is native Shape mesh data, decoded to material averages. Stock is
real pin joinMesh over matched coarse house rows passing the native far thickness test.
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
 sc.render.engine='CYCLES';sc.cycles.samples=int(os.environ.get('HANGING_SAMPLES','72'));sc.cycles.adaptive_threshold=.025
 # No external GPU or actual game shader. Soft sky plus directional sunlight
 # reproduce useful material and silhouette contrast consistently in both arms.
 sc.cycles.use_denoising=False;sc.render.resolution_x=int(os.environ.get('HANGING_X','1350'));sc.render.resolution_y=int(os.environ.get('HANGING_Y','900'));sc.render.resolution_percentage=100
 sc.view_settings.view_transform='AgX';sc.view_settings.exposure=.1
 sc.world=bpy.data.worlds.new('sky');sc.world.use_nodes=True
 bg=sc.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.34,.46,.65,1);bg.inputs[1].default_value=.60
 sun=bpy.data.lights.new('Late afternoon sun','SUN');sun.energy=2.8;sun.color=(1,.87,.73);sun.angle=.042
 o=bpy.data.objects.new('Late afternoon sun',sun);sc.collection.objects.link(o);o.location=(35,-25,48);aim(o,(0,0,0))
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
for path in sorted(out.glob('*.glb')) if os.environ.get('HANGING_VALIDATE','1')=='1' else []:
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
if results:(out/'glb-validation.json').write_text(json.dumps(results,indent=2)+'\n')
ctx=data('context');st=data('stock');mid=data('candidate');far=data('far-candidate')
# Deck/underfloor silhouette from the existing cliff location. Measured cliff
# is held identical in both versions; no neighboring city or game lighting.
views={
 'overview':((94,5,5),(0,0,0),43),
 'undercliff':((43,-24,23),(0,-8,22),39),
}
for label,(eye,to,lens) in views.items():
 if label not in os.environ.get('HANGING_VIEWS','overview').split(','):continue
 for version in ('stock','far','mid'):
  if version not in os.environ.get('HANGING_VERSIONS','stock,far').split(','):continue
  sc=setup();cache={};cliff=import_mesh(sc,'Shared measured cliff reference geometry',ctx,cache)
  # Same broad weathering in both comparisons; not the shipped rock atlas.
  for mat in cliff.data.materials:
   n=mat.node_tree.nodes;links=mat.node_tree.links;p=n.get('Principled BSDF');tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=1.25;tex.inputs['Detail'].default_value=3;coord=n.new('ShaderNodeTexCoord');links.new(coord.outputs['Object'],tex.inputs['Vector']);
   ramp=n.new('ShaderNodeValToRGB');a,b=ramp.color_ramp.elements; a.position=.16;a.color=(.12,.115,.105,1);b.position=.85;b.color=(.4,.38,.33,1);links.new(tex.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs[0],p.inputs['Base Color']);
   bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.36;links.new(tex.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs[0],p.inputs['Normal'])
  if version=='stock':import_mesh(sc,'Original far-eligible packed house geometry',st,cache)
  elif version=='far':import_mesh(sc,'Proposed lower-fidelity native far surface modules',far,cache)
  else:import_mesh(sc,'Proposed higher-fidelity native middle surface modules',mid,cache)
  bpy.ops.object.camera_add(location=xyz(eye));cam=bpy.context.object;aim(cam,xyz(to));cam.data.lens=lens;cam.data.clip_end=1000;sc.camera=cam
  sc.render.filepath=str(root/(label+'-'+version+'.png'));bpy.ops.render.render(write_still=True)
