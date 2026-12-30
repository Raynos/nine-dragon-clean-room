"""Isolated asset preview from native Shape output; not the game shader."""
import bpy, json, math, sys
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[sys.argv.index('--')+1])
def xyz(a): return (a[0], -a[2], a[1])
def aim(o, at): o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
for name in ('stock-opening','bamboo-opening','stock-pouring','bamboo-pouring','stock-final','bamboo-final'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=128; sc.cycles.use_denoising=False;sc.cycles.adaptive_threshold=.015
    sc.render.resolution_x=1100; sc.render.resolution_y=688; sc.render.resolution_percentage=100
    sc.world=bpy.data.worlds.new('Ambient')
    sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.21,.24,.27,1); sc.world.node_tree.nodes['Background'].inputs[1].default_value=.26
    sc.view_settings.view_transform='AgX';sc.view_settings.exposure=-.45
    mats={}
    def mat(key):
        if key in mats:return mats[key]
        r,g,b,w,kind,glow,m=key
        c=(r*2/255,g*2/255,b*2/255)
        if kind!=255: c=tuple(a*.43 for a in c) # scan approximation, deliberately not the game material
        out=bpy.data.materials.new(str(key));out.use_nodes=True
        n=out.node_tree.nodes.get('Principled BSDF')
        n.inputs['Base Color'].default_value=(*c,1)
        n.inputs['Roughness'].default_value=.57-.48*w/255
        n.inputs['Metallic'].default_value=m/255
        if glow: n.inputs['Emission Color'].default_value=(*c,1); n.inputs['Emission Strength'].default_value=2.5*glow/255
        mats[key]=out; return out
    for k,d in json.loads((root/(name+'.json')).read_text()).items():
        ps=d['pos']; ii=d['idx']; cols=d['tint']; surf=d['surf']
        faces=[ii[j:j+3] for j in range(0,len(ii),3)]
        mesh=bpy.data.meshes.new(k)
        mesh.from_pydata([xyz([ps[j+l]+d['offset'][l] for l in range(3)]) for j in range(0,len(ps),3)],[],faces);mesh.update()
        for poly in mesh.polygons: poly.use_smooth=True
        ns=d["norm"];mesh.normals_split_custom_set_from_vertices([xyz(ns[j:j+3]) for j in range(0,len(ns),3)])
        ob=bpy.data.objects.new(k,mesh);sc.collection.objects.link(ob); ids={}
        for f,face in zip(mesh.polygons,faces):
            idx=face[0]*4; key=(*cols[idx:idx+4],surf[idx],surf[idx+2],surf[idx+3])
            if key not in ids: ids[key]=len(ids);ob.data.materials.append(mat(key))
            f.material_index=ids[key]
    bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,-.002))
    floor=bpy.data.materials.new('Neutral studio base');floor.use_nodes=True;floor.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.035,.038,.04,1);floor.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.82;bpy.context.object.data.materials.append(floor)
    def light(name,at,energy,size,color):
        d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color
        o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=at;aim(o,(0,0,.12))
    light('soft key',(-.38,-.62,.86),58,.85,(1,.86,.69))
    light('rim',(.35,.48,.78),48,.65,(.66,.78,1))
    fit=json.loads((root.parent/'publish'/'fit.json').read_text())
    q=next(a for a in fit['rows'] if a['w']==1440)
    # Opening and pouring use the authored camera. Final is an explicitly separate inspection angle.
    eye=q['eye']; target=q['target']; fov=q['fov']
    if name.endswith('pouring'): eye=[.15,.24,.36]; target=[0,.116,.05]; fov=28
    if name.endswith('final'): eye=[.48,.66,.86]; target=[.0,.08,.0]; fov=43
    bpy.ops.object.camera_add(location=xyz(eye));cam=bpy.context.object;aim(cam,xyz(target))
    cam.data.sensor_fit='VERTICAL'; cam.data.angle_y=math.radians(fov); cam.data.clip_start=.05;sc.camera=cam
    sc.render.filepath=str(root/(name+'.png'));bpy.ops.render.render(write_still=True)
