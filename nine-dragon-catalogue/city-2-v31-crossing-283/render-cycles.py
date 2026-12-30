"""Offline PBR matched source geometry inspection only. Current exact source colors, shared lighting; no real game shader."""
import bpy,numpy as np,pathlib,sys,math,time,json
from mathutils import Vector
W=pathlib.Path(sys.argv[sys.argv.index('--')+1]);P=pathlib.Path(sys.argv[sys.argv.index('--')+2])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=36;scene.cycles.adaptive_threshold=.025;scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=2;scene.cycles.glossy_bounces=2;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=2;scene.render.resolution_x=1280;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.1
scene.world=bpy.data.worlds.new('Source model environment');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.53,.68,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
def xyz(p):return (float(p[0]-70),float(-(p[2]-60)),float(p[1]-290))
sun=bpy.data.lights.new('Common daylight','SUN');sun.energy=2.2;sun.angle=math.radians(8);ob=bpy.data.objects.new('Common daylight',sun);scene.collection.objects.link(ob);ob.rotation_euler=Vector((-0.55,-0.45,-0.70)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Native same-eye inspection lens');cam.sensor_fit='VERTICAL';cam.angle_y=math.radians(25);cam.clip_start=.1;cam.clip_end=1600;o=bpy.data.objects.new('Native same-eye inspection lens',cam);scene.collection.objects.link(o);o.location=xyz([70,290,60]);o.rotation_euler=(Vector(xyz([36,307,-53]))-o.location).to_track_quat('-Z','Y').to_euler();scene.camera=o
def mat(name,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF')
 c=n.new('ShaderNodeVertexColor');c.layer_name='nativePalette';l.new(c.outputs['Color'],bs.inputs['Base Color']);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;return m
contextM=mat('common native source palette',.05,.80);steel=mat('common crossing steel palette',.52,.59)
def mesh(prefix,name,material):
 pos=np.fromfile(W/(prefix+'-pos.bin'),'<f4').reshape(-1,3);col=np.fromfile(W/(prefix+'-rgba.bin'),'<f4').reshape(-1,4);idx=np.fromfile(W/(prefix+'-idx.bin'),'<u4').reshape(-1,3)
 assert len(pos)==len(col) and len(pos)
 # Current full union-frustum native geometry, recentered for precision.
 pos=pos-np.array([70,290,60],np.float32);pos=pos[:,[0,2,1]];pos[:,1]*=-1
 me=bpy.data.meshes.new(name);me.vertices.add(len(pos));me.vertices.foreach_set('co',np.ascontiguousarray(pos).ravel());me.loops.add(idx.size);me.loops.foreach_set('vertex_index',idx.ravel().astype(np.int32));me.polygons.add(len(idx));me.polygons.foreach_set('loop_start',np.arange(len(idx),dtype=np.int32)*3);me.polygons.foreach_set('loop_total',np.full(len(idx),3,np.int32));me.update(calc_edges=True)
 color=me.color_attributes.new(name='nativePalette',type='FLOAT_COLOR',domain='POINT');color.data.foreach_set('color',np.ascontiguousarray(col).ravel())
 me.materials.append(material);o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);return o
context=mesh('context','current untouched native source context',contextM);stock=mesh('stock-target','stock target pieces',steel);candidate=mesh('lean/candidate','lean target pieces',steel);report=[]
for name,hideStock in [('stock',False),('lean',True)]:
 stock.hide_render=hideStock;candidate.hide_render=not hideStock;scene.render.image_settings.file_format='PNG';scene.render.filepath=str((W/('cycles-'+name+'.png')).resolve())
 start=time.time();bpy.ops.render.render(write_still=True);report.append({'arm':name,'seconds':time.time()-start})
(P/'cycles-receipt.json').write_text(json.dumps({'resolution':[1280,800],'samples':36,'sameEye':[70,290,60],'reaimedAt':[36,307,-53],'fov':25,'scope':'Offline Cycles render-only comparison, identical union-frustum actual native source context and common PBR color lighting. Not actual game renderer or shader; reaimed inspection, no live gameplay.','arms':report},indent=2)+'\n')
