"""Isolated asset preview from native Shape output; not the game shader."""
import bpy, json, math, sys
from pathlib import Path
from mathutils import Vector
root=Path(sys.argv[sys.argv.index('--')+1])
def xyz(a): return (a[0], -a[2], a[1])
def aim(o, at): o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
for name in ('cast',):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=36; sc.cycles.use_denoising=False
    sc.render.resolution_x=640; sc.render.resolution_y=400; sc.render.resolution_percentage=100
    sc.world=bpy.data.worlds.new('Ambient')
    sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.30,.34,.43,1); sc.world.node_tree.nodes['Background'].inputs[1].default_value=.26
    sc.view_settings.view_transform='AgX'
    mats={}
    def mat(key):
        if key in mats:return mats[key]
        r,g,b,w,kind,m=key
        c=(r*2/255,g*2/255,b*2/255)
        if kind!=255: c=tuple(a*.28 for a in c) # scan approximation, deliberately not the game material
        out=bpy.data.materials.new(str(key));out.use_nodes=True
        n=out.node_tree.nodes.get('Principled BSDF')
        n.inputs['Base Color'].default_value=(*c,1)
        n.inputs['Roughness'].default_value=.64-.36*w/255
        n.inputs['Metallic'].default_value=m/255
        mats[key]=out; return out
    for k,d in json.loads((root/(name+'.json')).read_text()).items():
        ps=d['pos']; ii=d['idx']; cols=d['tint']; surf=d['surf']
        faces=[ii[j:j+3] for j in range(0,len(ii),3)]
        mesh=bpy.data.meshes.new(k)
        mesh.from_pydata([xyz([ps[j+l]+d['offset'][l] for l in range(3)]) for j in range(0,len(ps),3)],[],faces);mesh.update()
        ob=bpy.data.objects.new(k,mesh);sc.collection.objects.link(ob); ids={}
        for f,face in zip(mesh.polygons,faces):
            idx=face[0]*4; key=(*cols[idx:idx+4],surf[idx],surf[idx+3])
            if key not in ids: ids[key]=len(ids);ob.data.materials.append(mat(key))
            f.material_index=ids[key]
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.021))
    desk=bpy.context.object; desk.dimensions=(.68,.69,.04);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    desk.data.materials.append(mat((31,22,16,65,255,0)))
    def light(name,at,energy,size,color):
        d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color
        o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=at;aim(o,(0,0,.095))
    light('soft key',(-.38,-.48,.62),20,.58,(1,.84,.67))
    light('rim',(.27,.36,.56),26,.38,(.64,.78,1))
    fit=json.loads((root.parent/'publish'/'fit.json').read_text())
    q=next(a for a in fit['rows'] if a['w']==1440 and a['t']==.7)
    bpy.ops.object.camera_add(location=xyz(q['eye']));cam=bpy.context.object;aim(cam,xyz(q['target']))
    cam.data.sensor_fit='VERTICAL'; cam.data.angle_y=math.radians(q['fov']); cam.data.clip_start=.05;sc.camera=cam
    sc.render.filepath=str(root/(name+'.png'));bpy.ops.render.render(write_still=True)
