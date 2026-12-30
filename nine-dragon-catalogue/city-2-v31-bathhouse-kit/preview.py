"""CPU render of actual native room/card meshes with decoded game color/height/roughness scans.
Cutaway preview only, not a game renderer capture."""
import bpy,json,math,sys,hashlib
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[sys.argv.index('--')+1])
selected=sys.argv[sys.argv.index('--')+2:] or ['stock-the-well','cedar-the-well','stock-foundry','cedar-foundry']
def xyz(a):return (a[0],-a[2],a[1])
def aim(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
for name in selected:
 original=(root/(name+'.json')).read_bytes();data=json.loads(original)
 print('INPUT',name,hashlib.sha256(original).hexdigest(),sum(len(x['idx'])//3 for x in data['contents'].values()),flush=True)
 bpy.ops.wm.read_factory_settings(use_empty=True)
 sc=bpy.context.scene; sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=88;sc.cycles.adaptive_threshold=.03;sc.cycles.use_denoising=False
 sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=3;sc.cycles.glossy_bounces=2;sc.render.resolution_x=960;sc.render.resolution_y=704;sc.render.resolution_percentage=100
 sc.world=bpy.data.worlds.new('Ambient');sc.world.use_nodes=True
 sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.27,.36,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.38
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.05
 mats={}; images={}
 def img(scan,kind):
    key=scan+'-'+kind
    if key not in images:
      im=bpy.data.images.load(str(root/'scans'/(scan+'.'+kind+'.png')),check_existing=True)
      im.colorspace_settings.name='sRGB' if kind=='colour' else 'Non-Color'
      im.alpha_mode='CHANNEL_PACKED';images[key]=im
    return images[key]
 def mat(key):
    if key in mats:return mats[key]
    r,g,b,wet,layer,grime,glow,metal=key
    tint=(r*2/255,g*2/255,b*2/255)
    out=bpy.data.materials.new(str(key));out.use_nodes=True
    tree=out.node_tree;n=tree.nodes.get('Principled BSDF');L=tree.links;N=tree.nodes
    n.inputs['Metallic'].default_value=metal/255
    if layer==255:
      n.inputs['Base Color'].default_value=(*tint,1)
      n.inputs['Roughness'].default_value=.76-.64*(wet/255)
    else:
      scan=data['scans'][layer]
      tex=N.new('ShaderNodeTexImage');tex.image=img(scan['id'],'colour');tex.extension='REPEAT';tex.interpolation='Linear'
      relief=N.new('ShaderNodeTexImage');relief.image=img(scan['id'],'relief');relief.extension='REPEAT'
      UV=N.new('ShaderNodeTexCoord');L.new(UV.outputs['UV'],tex.inputs['Vector']);L.new(UV.outputs['UV'],relief.inputs['Vector'])
      mult=N.new('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1
      L.new(tex.outputs['Color'],mult.inputs[1]);mult.inputs[2].default_value=(*tint,1);L.new(mult.outputs[0],n.inputs['Base Color'])
      sep=N.new('ShaderNodeSeparateColor');L.new(relief.outputs['Color'],sep.inputs[0])
      rough=N.new('ShaderNodeMath');rough.operation='MULTIPLY_ADD';L.new(sep.outputs['Blue'],rough.inputs[0]);rough.inputs[1].default_value=1-wet/255*.70;rough.inputs[2].default_value=.06*(wet/255);L.new(rough.outputs[0],n.inputs['Roughness'])
      bump=N.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.006 if scan['kind'] in ['wood','tile','metal'] else .010
      L.new(tex.outputs['Alpha'],bump.inputs['Height']);L.new(bump.outputs[0],n.inputs['Normal'])
    if glow:n.inputs['Emission Color'].default_value=(*tint,1);n.inputs['Emission Strength'].default_value=2.5*glow/255
    mats[key]=out;return out
 # Camera approaches from the open front and one exterior side, thus hide that
 # near wall just as the source game drops walls for the dollhouse view.
 mirror=any(a in name for a in ['dyers-hall','foundry'])
 omitted='shell-right' if mirror else 'shell-left'
 for k,d in data['contents'].items():
    if k==omitted or k.endswith('long mirror'):continue # wall mount belongs to omitted near-side wall in chosen scenes
    ps=d['pos'];ii=d['idx'];cols=d['tint'];surf=d['surf'];ns=d['norm'];uv=d['uv']
    faces=[ii[j:j+3] for j in range(0,len(ii),3)]
    mesh=bpy.data.meshes.new(k);mesh.from_pydata([xyz(ps[j:j+3]) for j in range(0,len(ps),3)],[],faces);mesh.update()
    for poly in mesh.polygons:poly.use_smooth=True
    mesh.normals_split_custom_set_from_vertices([xyz(ns[j:j+3]) for j in range(0,len(ns),3)])
    uvl=mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:
      i=loop.vertex_index*2;uvl.data[loop.index].uv=(uv[i],1-uv[i+1])
    ob=bpy.data.objects.new(k,mesh);sc.collection.objects.link(ob);ids={}
    for f,face in zip(mesh.polygons,faces):
      i=face[0]*4;key=(*cols[i:i+4],surf[i],surf[i+1],surf[i+2],surf[i+3])
      if key not in ids:ids[key]=len(ids);ob.data.materials.append(mat(key))
      f.material_index=ids[key]
 # Neutral underlay prevents an infinite thin floor from visually floating. Source
 # room floor, walls and all native furniture still occupy the exact same coordinates.
 w,d,h=data['size'];bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.105))
 ob=bpy.context.object;ob.name='studio plinth (preview only)';ob.scale=(w,d,.15)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 bevel=ob.modifiers.new('studio plinth edge','BEVEL');bevel.width=.014;bevel.segments=2
 floor=bpy.data.materials.new('studio base');floor.use_nodes=True;nf=floor.node_tree.nodes.get('Principled BSDF');nf.inputs['Base Color'].default_value=(.033,.04,.055,1);nf.inputs['Roughness'].default_value=.75;ob.data.materials.append(floor)
 def area(name,at,energy,size,color,target):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color
    o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=at;aim(o,target)
 area('Soft exterior key',(-3 if not mirror else 3,-3.2,5.5),470,4.2,(1,.86,.7),(0,0,.8))
 area('Cool room fill',(3 if not mirror else -3,-1,4.6),320,4,(.64,.79,1),(0,0,.7))
 area('Overhead',(.0,1.4,4.4),260,2.4,(1,.9,.79),(0,0,0))
 for i,l in enumerate(data['lamps']):
    d=bpy.data.lights.new('Source room lamp ' + str(i),'POINT');d.energy=l['power']*5.0;d.color=l['colour'];d.shadow_soft_size=.12
    ob=bpy.data.objects.new(d.name,d);sc.collection.objects.link(ob);ob.location=xyz(l['at'])
 eye=(4.58,3.6,5.38) if mirror else (-4.58,3.6,5.38)
 bpy.ops.object.camera_add(location=xyz(eye));cam=bpy.context.object;aim(cam,xyz((0,1.05,0)));cam.data.type='ORTHO';cam.data.ortho_scale=6.8;sc.camera=cam
 sc.render.filepath=str(root/(name+'.png'));bpy.ops.render.render(write_still=True)
