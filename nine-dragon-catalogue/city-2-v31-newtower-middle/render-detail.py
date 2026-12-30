"""Actual representative source-face geometry, stock/candidate at equal contact-sheet placements.
This is a standalone model review, not a world layout or a gameplay capture."""
import bpy,pathlib,sys,json,gzip,math,os
from mathutils import Vector
import numpy as np
P=pathlib.Path(sys.argv[sys.argv.index('--')+1]);W=pathlib.Path(sys.argv[sys.argv.index('--')+2]);reps=json.load(open(P/'representatives.json'));rs=json.load(gzip.open(P/'placements.json.gz'))
for i,r in enumerate(reps):
 if os.environ.get('ND2_DETAIL_INDEX') is not None and i!=int(os.environ['ND2_DETAIL_INDEX']):continue
 a=next(q for q in rs if q['source']==r['source'] and q['design']==r['design']);idx=a['id']
 bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.adaptive_threshold=.015;scene.cycles.use_denoising=False;scene.cycles.max_bounces=3
 scene.render.threads_mode='FIXED';scene.render.threads=2;scene.render.resolution_x=1100;scene.render.resolution_y=620;scene.render.resolution_percentage=100
 scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.2;scene.world=bpy.data.worlds.new('soft studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.075,.09,.13,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.8
 C=np.array(a['corners']);N=np.array(a['normal']);A=C[1]-C[0];B=C[3]-C[0];L=np.linalg.norm(A);H=np.linalg.norm(B);A/=L;B/=H
 def present(v,off):v=np.asarray(v)-C[0];return (float(v@A)+off,float(-v@N),float(H-v@B))
 def material(key):
  m=bpy.data.materials.new(key);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Roughness'].default_value=.82
  tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str((W/f'detail-{idx}-{key}.png').resolve()));tex.interpolation='Closest';l.new(tex.outputs['Color'],bs.inputs['Base Color']);return m
 def mesh(name,V,F,U,off,key):
  m=bpy.data.meshes.new(name);m.from_pydata([present(v,off) for v in V],[],F);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);m.materials.append(material(key));uv=m.uv_layers.new(name='source proxy UV')
  for f in m.polygons:
   for j in f.loop_indices:
    u,v=U[m.loops[j].vertex_index];uv.data[j].uv=(u,1-v)
  return o
 # Actual source corner order, preserved original size. All five geometry profiles inspect local source axes.
 fu=[[0,1,2],[0,2,3]]
 if np.dot(np.cross(C[1]-C[0],C[3]-C[0]),N)<0:fu=[f[::-1] for f in fu]
 mesh('Native source plane',C,fu,[[0,0],[1,0],[1,1],[0,1]],0,'stock')
 mesh('Actual inset geometry',a['vertices'],a['triangles'],a['uv'],L+1.2,'trial')
 # Orthographic camera true grazing angle, both sides identically lit and projected.
 center=Vector((L+.6,0,H*.5));camera=bpy.data.cameras.new('inspection camera');ob=bpy.data.objects.new('inspection camera',camera);scene.collection.objects.link(ob);scene.camera=ob;ob.location=center+Vector((13,-28,5));ob.rotation_euler=(center-ob.location).to_track_quat('-Z','Y').to_euler();camera.type='ORTHO';camera.ortho_scale=max(2*L+2.6,H*1.78+1)
 def light(name,loc,energy,size):
  ld=bpy.data.lights.new(name,'AREA');ld.energy=energy;ld.shape='DISK';ld.size=size;lo=bpy.data.objects.new(name,ld);scene.collection.objects.link(lo);lo.location=Vector(loc);lo.rotation_euler=(center-lo.location).to_track_quat('-Z','Y').to_euler()
 light('grazing warm key',(-2,-8,H+3),2100,6);light('cool fill',(L*2,-11,H*.2),1300,10)
 scene.render.image_settings.file_format='PNG';scene.render.filepath=str((W/f'detail-pair-{i}.png').resolve());bpy.ops.render.render(write_still=True)
 print('Rendered exact source profile pair',r['design'],flush=True)
