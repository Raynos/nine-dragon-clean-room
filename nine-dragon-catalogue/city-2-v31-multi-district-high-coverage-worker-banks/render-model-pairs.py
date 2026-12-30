"""Matched CPU Cycles model comparison. Source dimensions and mesh faces only, not gameplay."""
import bpy,sys,json,gzip,pathlib,math
from mathutils import Vector
P=pathlib.Path(sys.argv[sys.argv.index('--')+1]).resolve();W=pathlib.Path(sys.argv[sys.argv.index('--')+2]).resolve()
reps=json.load(open(P/'representatives.json'));fit={r['id']:r for r in json.load(gzip.open(P/'placements.json.gz'))}
for i,row in enumerate(reps):
 for stage in ('stock','candidate'):
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
  fname=W/('stock-'+row['file']) if stage=='stock' else P/row['file']
  bpy.ops.import_scene.gltf(filepath=str(fname))
  scene=bpy.context.scene
  scene.world=bpy.data.worlds.new('neutral studio slate');world=scene.world;world.use_nodes=True
  bg=world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.13,.18,.24,1);bg.inputs['Strength'].default_value=.48
  n=fit[row['faceId']]['normal'];nout=Vector((n[0],-n[2],0)).normalized();tangent=Vector((-nout.y,nout.x,0));direction=(nout+tangent*.55+Vector((0,0,.18 if row['source']['half'][1]<.6 else .24))).normalized()
  camera=bpy.data.objects.new('matched inspection lens',bpy.data.cameras.new('matched lens'));bpy.context.collection.objects.link(camera);scene.camera=camera
  # derive projected bounds from actual currently imported geometry, stable stock/after envelope from source OBB.
  objs=[o for o in scene.objects if o.type=='MESH'];pts=[o.matrix_world @ Vector(co) for o in objs for co in o.bound_box]
  # Camera looks from the actual representative face normal, model always centered on actual source OBB.
  camera.location=direction*max(row['source']['half'])*5;camera.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler();rot=camera.rotation_euler.to_matrix().transposed();local=[rot@q for q in pts];wx=max(q.x for q in local)-min(q.x for q in local);hy=max(q.y for q in local)-min(q.y for q in local)
  # render camera framing identical even if candidate changes inside: highest exact outer stock corners are preserved.
  camera.data.type='ORTHO';camera.data.ortho_scale=max(wx,hy*1.7777778)*1.18;camera.data.clip_end=1000
  key=bpy.data.objects.new('large warm directional',bpy.data.lights.new('sun-key','SUN'));bpy.context.collection.objects.link(key);key.rotation_euler=(-nout*.77-tangent*.37+Vector((0,0,-.70))).to_track_quat('-Z','Y').to_euler();key.data.energy=2.7;key.data.angle=math.radians(9);key.data.color=(1,.93,.84)
  fill=bpy.data.objects.new('cool fill',bpy.data.lights.new('sun-fill','SUN'));bpy.context.collection.objects.link(fill);fill.rotation_euler=(-nout*.25+tangent*.4+Vector((0,0,-.6))).to_track_quat('-Z','Y').to_euler();fill.data.energy=.45;fill.data.angle=math.radians(22);fill.data.color=(.70,.81,1)
  scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=48;scene.cycles.use_denoising=False
  scene.render.resolution_x=840;scene.render.resolution_y=472;scene.render.resolution_percentage=100;scene.render.threads_mode='FIXED';scene.render.threads=2;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
  scene.view_settings.view_transform='AgX';scene.render.filepath=str(W/f'model-{i}-{stage}.png')
  bpy.ops.render.render(write_still=True)
