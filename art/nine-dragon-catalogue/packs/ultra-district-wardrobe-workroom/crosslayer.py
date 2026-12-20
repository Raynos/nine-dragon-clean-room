"""Proofs re-import the runtime garment .glb, separately attach a neutral fit form for photos only."""
import bpy,sys,math,json,hashlib
from pathlib import Path
from mathutils import Vector
R=Path(__file__).resolve().parent
P=json.loads((R/'patterns.json').read_text())
def active(rig,clip):
 tracks=rig.animation_data.nla_tracks;act=None
 for tr in tracks:
  tr.mute=True
  for st in tr.strips:
   if st.action and (tr.name.lower()==clip or st.action.name.lower()==clip or st.action.name.lower().startswith(clip+'_')):act=st.action
 if act is None:act=next((a for a in bpy.data.actions if a.name.lower()==clip or a.name.lower().startswith(clip+'_')),None)
 assert act is not None,(clip,[t.name for t in tracks],[a.name for a in bpy.data.actions]);rig.animation_data.action=act;return act
def sample(o):
 dep=bpy.context.evaluated_depsgraph_get();ev=o.evaluated_get(dep);mesh=ev.to_mesh();pts=[tuple(ev.matrix_world @ mesh.vertices[j].co) for j in range(0,len(mesh.vertices),max(1,len(mesh.vertices)//37))];ev.to_mesh_clear();return pts

def load(path):
 old=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(path));o=set(bpy.context.scene.objects)-old;rig=next(ob for ob in o if ob.type=='ARMATURE')
 for ob in list(o):
  if ob.type=='MESH' and not ob.modifiers and ob.name.startswith('Icosphere'):ob.hide_render=True;o.remove(ob)
 return rig,o,[ob for ob in o if ob.type=='MESH']
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def freeze(rig,t,cl):
 ac=active(rig,cl);s=bpy.context.scene;fr=ac.frame_range[0]+t*(ac.frame_range[1]-ac.frame_range[0]);s.frame_set(int(fr),subframe=fr%1);basis={b.name:b.matrix_basis.copy() for b in rig.pose.bones};rig.animation_data_clear()
 for b in rig.pose.bones:b.matrix_basis=basis[b.name]
 bpy.context.view_layer.update()

title='06-stacked-pair';scale=2.1;cy=1.39;cz=1.09;proof=[]
if True:
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=18;s.cycles.use_denoising=False;s.cycles.max_bounces=3;s.cycles.sample_clamp_indirect=1.;s.render.threads_mode='FIXED';s.render.threads=2
 s.render.resolution_x=1380 if title=='01-four-patterns' else 1060;s.render.resolution_y=545 if title=='01-four-patterns' else 720;s.render.resolution_percentage=100
 s.world=bpy.data.worlds.new('Seamless studio');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.43,.49,.49,1);bg.inputs['Strength'].default_value=.58;s.view_settings.view_transform='AgX'

 for ids,x,cl,t,angle in [(['cotton-shirt','market-apron'],-.47,'idle',.52,-.32),(['folded-sleeve-blouse','market-apron'],.47,'walk',.21,.34)]:
  root=bpy.data.objects.new('Wardrobe outfit display',None);s.collection.objects.link(root);shared=None;maxerr=0;count=0
  for path in [R/'models'/(i+'.glb') for i in ids]+[R/'base/photographic-tailors-form.glb']:
   rig,objs,meshes=load(path)
   if shared is None:
    shared=rig
    for o in objs:
     if o.parent not in objs:o.parent=root
   else:
    assert set(shared.data.bones.keys())==set(rig.data.bones.keys()) and len(shared.data.bones)==53
    for b in rig.data.bones:maxerr=max(maxerr,max(abs(xx-yy)for rn,rr in zip(b.matrix_local,shared.data.bones[b.name].matrix_local)for xx,yy in zip(rn,rr)))
    for m in meshes:
     w=m.matrix_world.copy();m.parent=shared;m.matrix_world=w
     for md in m.modifiers:
      if md.type=='ARMATURE':md.object=shared
     count+=1
    bpy.data.objects.remove(rig,do_unlink=True)
  assert maxerr<.000001
  freeze(shared,t,cl);root.location.x=x;root.rotation_euler.z=angle
  proof.append({'garments':ids,'presentation':'same actual armature instance after rebinding, unmodified standalone GLBs','action':cl,'phase':t,'identicalRestJointCount':53,'maximumRestMatrixElementDifference':maxerr,'includedWearableHashes':{i:hashlib.sha256((R/'models'/(i+'.glb')).read_bytes()).hexdigest()for i in ids}})
 (R/'cross-layer-evidence.json').write_text(json.dumps(proof,indent=2)+'\n')
 bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,.608));floor=bpy.context.object;mat=bpy.data.materials.new('Warm linen studio');mat.diffuse_color=(.35,.32,.27,1);floor.data.materials.append(mat)
 def light(pos,en,col,size):
  bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=en;o.data.color=col;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,1))
 light((-2.4,-3.7,4.25),365,(1,.88,.79),3.2);light((2.0,-2.29,2.5),135,(.78,.88,1),2.7);light((1.5,2.6,3),335,(1,.83,.66),2.4)

 bpy.ops.object.camera_add(location=(0,-4.55,cy));o=bpy.context.object;o.data.type='ORTHO';o.data.ortho_scale=scale;aim(o,(0,0,cz));s.camera=o;s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=94;s.render.filepath=str(R/'proof'/(title+'.raw.jpg'));bpy.ops.render.render(write_still=True)
